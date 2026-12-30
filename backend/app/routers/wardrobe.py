import json
import re
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ClosetItem, Outfit, TimelineLog, Trip, TripItem, User
from ..schemas import (
    ClosetItemCreate,
    ClosetItemOut,
    GarmentColorExtractionResponse,
    GarmentColorScoreRequest,
    GarmentColorScoreResponse,
    OutfitCreate,
    OutfitOut,
    TimelineCreate,
    TimelineOut,
    TripCreate,
    TripDayOutfitsUpdate,
    TripOut,
    TripUpdate,
    WardrobeGapAnalysisResponse,
    WardrobeGapRequest,
)
from ..security import get_current_user
from ..services.cutout_service import process_garment_image
from ..services.garment_engine import (
    analyze_wardrobe_gaps,
    extract_garment_colors,
    score_hex_against_season,
)

router = APIRouter(prefix="/api", tags=["Wardrobe & Studio"])

MAX_GARMENT_BYTES = 8 * 1024 * 1024  # 8 MB guard
ALLOWED_GARMENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}

# .../backend/app/routers/wardrobe.py -> parents[2] is .../backend
UPLOADS_ROOT = Path(__file__).resolve().parents[2] / "uploads"
_SERVER_REF_PREFIX = "server:closet/"
_ASSET_FILENAME_RE = re.compile(r"^[a-f0-9]{32}__(cut|orig)\.(webp|png|jpe?g)$")
_ASSET_MEDIA_TYPES = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}


class CutoutUploadResponse(BaseModel):
    local_asset_ref: str
    is_cutout: bool
    warning: Optional[str] = None
    media_type: str


def _resolve_user_asset_path(
    user_id: int, local_asset_ref: Optional[str]
) -> Optional[Path]:
    if not local_asset_ref or not local_asset_ref.startswith(_SERVER_REF_PREFIX):
        return None
    filename = local_asset_ref[len(_SERVER_REF_PREFIX) :]
    if not _ASSET_FILENAME_RE.fullmatch(filename):
        return None
    user_dir = (UPLOADS_ROOT / "closet" / str(user_id)).resolve()
    candidate = (user_dir / filename).resolve()
    if not candidate.is_relative_to(user_dir):
        return None
    return candidate


def _validate_closet_asset_ref(
    user_id: int, local_asset_ref: Optional[str]
) -> Optional[str]:
    if local_asset_ref is None or local_asset_ref.strip() == "":
        return None
    asset_path = _resolve_user_asset_path(user_id, local_asset_ref)
    if asset_path is None or not asset_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or missing garment asset reference.",
        )
    return local_asset_ref


def _delete_user_asset_file(user_id: int, local_asset_ref: Optional[str]) -> None:
    asset_path = _resolve_user_asset_path(user_id, local_asset_ref)
    if asset_path is None:
        return
    try:
        asset_path.unlink(missing_ok=True)
    except OSError:
        pass


def _parse_int_list(raw: Optional[str]) -> List[int]:
    try:
        data = json.loads(raw or "[]")
        if not isinstance(data, list):
            return []
        return [
            int(x) for x in data if isinstance(x, int) and not isinstance(x, bool)
        ]
    except (TypeError, ValueError):
        return []


# --- Virtual Closet ---
@router.get("/closet", response_model=List[ClosetItemOut])
def get_closet_items(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(ClosetItem).filter(ClosetItem.user_id == current_user.id).all()


@router.post("/closet", response_model=ClosetItemOut, status_code=status.HTTP_201_CREATED)
def add_closet_item(
    payload: ClosetItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validated_ref = _validate_closet_asset_ref(current_user.id, payload.local_asset_ref)
    new_item = ClosetItem(
        user_id=current_user.id,
        name=payload.name.strip(),
        category=payload.category,
        color_hex=payload.color_hex,
        occasion=payload.occasion,
        gender=payload.gender,
        local_asset_ref=validated_ref,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item


@router.delete("/closet/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_closet_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ClosetItem)
        .filter(ClosetItem.id == item_id, ClosetItem.user_id == current_user.id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Closet item not found.")

    asset_ref = item.local_asset_ref
    owner_id = item.user_id
    db.delete(item)
    db.commit()
    _delete_user_asset_file(owner_id, asset_ref)


@router.post("/closet/cutout", response_model=CutoutUploadResponse)
async def upload_and_cutout_garment(
    image: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    content_type = (image.content_type or "").lower()
    if content_type not in ALLOWED_GARMENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP garment photo.",
        )

    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(image_bytes) > MAX_GARMENT_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Garment photo exceeds the 8 MB limit.",
        )

    try:
        result = await run_in_threadpool(process_garment_image, image_bytes)
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not read this image file. Upload a valid JPG, PNG, or WebP photo.",
        )

    ext = result.extension.lstrip(".").lower()
    if ext == "jpeg":
        ext = "jpg"
    if ext not in {"webp", "png", "jpg"}:
        ext = "webp"

    tag = "cut" if result.is_cutout else "orig"
    filename = f"{uuid.uuid4().hex}__{tag}.{ext}"
    user_dir = (UPLOADS_ROOT / "closet" / str(current_user.id)).resolve()
    user_dir.mkdir(parents=True, exist_ok=True)
    dest_path = (user_dir / filename).resolve()
    if not dest_path.is_relative_to(user_dir):
        raise HTTPException(status_code=400, detail="Invalid upload path.")

    dest_path.write_bytes(result.data)

    return CutoutUploadResponse(
        local_asset_ref=f"{_SERVER_REF_PREFIX}{filename}",
        is_cutout=result.is_cutout,
        warning=result.warning,
        media_type=_ASSET_MEDIA_TYPES.get(f".{ext}", result.media_type),
    )


@router.get("/closet/assets/{item_id}")
def get_closet_item_asset(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ClosetItem)
        .filter(ClosetItem.id == item_id, ClosetItem.user_id == current_user.id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Closet item not found.")

    asset_path = _resolve_user_asset_path(current_user.id, item.local_asset_ref)
    if asset_path is None or not asset_path.is_file():
        raise HTTPException(status_code=404, detail="Garment image not found on server.")

    media_type = _ASSET_MEDIA_TYPES.get(
        asset_path.suffix.lower(), "application/octet-stream"
    )
    return FileResponse(
        path=asset_path,
        media_type=media_type,
        headers={
            "Cache-Control": "no-store, must-revalidate",
            "X-Content-Type-Options": "nosniff",
        },
    )


# --- Garment Color Extraction & Season Gap Analysis ---
@router.post("/closet/extract-color", response_model=GarmentColorExtractionResponse)
async def extract_garment_color_route(
    image: UploadFile = File(...),
    k: int = Query(4, ge=1, le=6),
    current_user: User = Depends(get_current_user),
):
    content_type = (image.content_type or "").lower()
    if content_type not in ALLOWED_GARMENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP garment photo.",
        )

    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(image_bytes) > MAX_GARMENT_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Garment photo exceeds the 8 MB limit.",
        )

    try:
        return await run_in_threadpool(extract_garment_colors, image_bytes, k=k)
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not extract garment colors from this image.",
        )


@router.post("/closet/score-color", response_model=GarmentColorScoreResponse)
def score_garment_color_route(
    payload: GarmentColorScoreRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        return score_hex_against_season(
            payload.color_hex,
            payload.sub_season or current_user.sub_season,
            payload.season or current_user.season,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/closet/gap-analysis", response_model=WardrobeGapAnalysisResponse)
def get_wardrobe_gap_analysis(
    sub_season: Optional[str] = None,
    season: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(ClosetItem).filter(ClosetItem.user_id == current_user.id).all()
    items = [
        {
            "id": row.id,
            "name": row.name,
            "category": row.category,
            "color_hex": row.color_hex,
        }
        for row in rows
    ]
    return analyze_wardrobe_gaps(
        items,
        sub_season or current_user.sub_season,
        season or current_user.season,
    )


@router.post("/closet/gap-analysis", response_model=WardrobeGapAnalysisResponse)
def run_wardrobe_gap_analysis_for_items(
    payload: WardrobeGapRequest,
    current_user: User = Depends(get_current_user),
):
    items = [item.model_dump() for item in payload.items]
    return analyze_wardrobe_gaps(
        items,
        payload.sub_season or current_user.sub_season,
        payload.season or current_user.season,
    )


# --- Saved Outfits ---
@router.get("/outfits", response_model=List[OutfitOut])
def get_saved_outfits(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(Outfit).filter(Outfit.user_id == current_user.id).all()
    return [
        OutfitOut(
            id=row.id,
            name=row.name,
            occasion=row.occasion,
            item_ids=_parse_int_list(row.item_ids_json),
            harmony_score=row.harmony_score,
        )
        for row in rows
    ]


@router.post("/outfits", response_model=OutfitOut, status_code=status.HTTP_201_CREATED)
def save_outfit(
    payload: OutfitCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    unique_ids = list(dict.fromkeys(payload.item_ids))
    if unique_ids:
        owned_ids = {
            row.id
            for row in db.query(ClosetItem.id)
            .filter(ClosetItem.user_id == current_user.id, ClosetItem.id.in_(unique_ids))
            .all()
        }
        missing = [item_id for item_id in unique_ids if item_id not in owned_ids]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected closet items do not exist.",
            )

    new_outfit = Outfit(
        user_id=current_user.id,
        name=payload.name.strip(),
        occasion=payload.occasion,
        item_ids_json=json.dumps(unique_ids),
        harmony_score=payload.harmony_score,
    )
    db.add(new_outfit)
    db.commit()
    db.refresh(new_outfit)

    return OutfitOut(
        id=new_outfit.id,
        name=new_outfit.name,
        occasion=new_outfit.occasion,
        item_ids=unique_ids,
        harmony_score=new_outfit.harmony_score,
    )


# --- Trip Planner ---
def _parse_json_list(raw: Optional[str]) -> List[str]:
    try:
        data = json.loads(raw or "[]")
        return data if isinstance(data, list) else []
    except (TypeError, ValueError):
        return []


def _parse_day_outfits(raw: Optional[str]) -> Dict[str, Any]:
    try:
        data = json.loads(raw or "{}")
        return data if isinstance(data, dict) else {}
    except (TypeError, ValueError):
        return {}


def _serialize_trip(trip: Trip) -> TripOut:
    return TripOut(
        id=trip.id,
        destination=trip.destination,
        dates=trip.dates,
        climate=trip.climate,
        season=trip.season,
        palette_hexes=_parse_json_list(trip.palette_hexes_json),
        notes=trip.notes,
        packing_list=trip.packing_list,
        day_outfits=_parse_day_outfits(trip.day_outfits_json),
    )


@router.get("/trips", response_model=List[TripOut])
def get_trips(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trips = (
        db.query(Trip)
        .filter(Trip.user_id == current_user.id)
        .order_by(Trip.id.desc())
        .all()
    )
    return [_serialize_trip(trip) for trip in trips]


@router.post("/trips", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: TripCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_trip = Trip(
        user_id=current_user.id,
        destination=payload.destination.strip(),
        dates=payload.dates,
        climate=payload.climate,
        season=payload.season,
        palette_hexes_json=json.dumps(payload.palette_hexes),
        notes=payload.notes,
        day_outfits_json=json.dumps(payload.day_outfits),
    )

    for item in payload.packing_list:
        packing_item = TripItem(
            name=item.name,
            category=item.category,
            color_hex=item.color_hex,
            packed=item.packed,
        )
        new_trip.packing_list.append(packing_item)

    db.add(new_trip)
    db.commit()
    db.refresh(new_trip)
    return _serialize_trip(new_trip)


@router.patch("/trips/{trip_id}", response_model=TripOut)
def update_trip(
    trip_id: int,
    payload: TripUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trip = (
        db.query(Trip)
        .filter(Trip.id == trip_id, Trip.user_id == current_user.id)
        .first()
    )
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    if payload.destination is not None:
        trip.destination = payload.destination.strip()
    if payload.dates is not None:
        trip.dates = payload.dates.strip()
    if payload.climate is not None:
        trip.climate = payload.climate.strip()
    if payload.season is not None:
        trip.season = payload.season.strip()
    if payload.palette_hexes is not None:
        trip.palette_hexes_json = json.dumps(payload.palette_hexes)
    if payload.notes is not None:
        trip.notes = payload.notes
    if payload.day_outfits is not None:
        trip.day_outfits_json = json.dumps(payload.day_outfits)

    db.commit()
    db.refresh(trip)
    return _serialize_trip(trip)


@router.put("/trips/{trip_id}/day-outfits")
def save_trip_day_outfits(
    trip_id: int,
    payload: TripDayOutfitsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trip = (
        db.query(Trip)
        .filter(Trip.id == trip_id, Trip.user_id == current_user.id)
        .first()
    )
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    trip.day_outfits_json = json.dumps(payload.day_outfits)
    db.commit()
    return {"id": trip.id, "day_outfits": payload.day_outfits}


@router.delete("/trips/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(
    trip_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trip = (
        db.query(Trip)
        .filter(Trip.id == trip_id, Trip.user_id == current_user.id)
        .first()
    )
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    db.delete(trip)
    db.commit()


@router.patch("/trips/items/{item_id}/toggle")
def toggle_trip_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(TripItem)
        .join(Trip)
        .filter(TripItem.id == item_id, Trip.user_id == current_user.id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Packing item not found.")

    item.packed = not item.packed
    db.commit()
    return {"id": item.id, "packed": item.packed}


# --- Style Timeline ---
@router.get("/timeline", response_model=List[TimelineOut])
def get_timeline_logs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(TimelineLog)
        .filter(TimelineLog.user_id == current_user.id)
        .order_by(TimelineLog.created_at.desc())
        .all()
    )


@router.post("/timeline", response_model=TimelineOut, status_code=status.HTTP_201_CREATED)
def add_timeline_log(
    payload: TimelineCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_log = TimelineLog(
        user_id=current_user.id,
        title=payload.title.strip(),
        note=payload.note.strip(),
        season_tag=payload.season_tag,
    )
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    return new_log
