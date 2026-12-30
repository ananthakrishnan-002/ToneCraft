import json
import logging
from typing import List
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import ColorAnalysisRecord, User
from ..schemas import ColorAnalysisHistoryItem, ColorAnalysisResponse
from ..security import get_current_user
from ..services.color_engine import analyze_portrait_bytes

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/analysis", tags=["Color Analysis"])

MAX_UPLOAD_BYTES = 8 * 1024 * 1024  # 8 MB guard
ALLOWED_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}


@router.post("/color", response_model=ColorAnalysisResponse)
async def run_color_analysis(
    portrait: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    content_type = (portrait.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP portrait image.",
        )

    image_bytes = await portrait.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Portrait exceeds the 8 MB limit.",
        )

    try:
        result = await run_in_threadpool(analyze_portrait_bytes, image_bytes)
    except Exception:
        logger.exception("Portrait color analysis failed for user_id=%s", current_user.id)
        raise HTTPException(
            status_code=422,
            detail="Could not analyze this portrait image. Try a clearer, well-lit photo.",
        )

    metrics = result["metrics"]
    lighting_messages = (result.get("lighting") or {}).get("messages") or []

    record = ColorAnalysisRecord(
        user_id=current_user.id,
        lab_l=metrics["l_star"],
        lab_a=metrics["a_star"],
        lab_b=metrics["b_star"],
        ita_deg=metrics["ita_deg"],
        hue_angle_deg=metrics["hue_angle_deg"],
        chroma=metrics["chroma"],
        contrast_delta_l=metrics["contrast_delta_l"],
        skin_depth=result["skin_depth"],
        undertone=result["undertone"],
        contrast_level=result["contrast_level"],
        chroma_level=result["chroma_level"],
        season=result["season"],
        sub_season=result["sub_season"],
        confidence=result["confidence"],
        skin_hex=metrics["skin_hex"],
        lighting_warning=json.dumps(lighting_messages),
        source="cielab_ita",
    )
    db.add(record)

    # Sync latest season profile onto User so Closet / Outfit / Trip pages stay aligned
    current_user.season = result["season"]
    current_user.sub_season = result["sub_season"]
    current_user.undertone = result["undertone"]

    db.commit()
    db.refresh(record)

    return {
        "record_id": record.id,
        **result,
        "created_at": record.created_at,
    }


@router.get("/history", response_model=List[ColorAnalysisHistoryItem])
def get_analysis_history(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    safe_limit = max(1, min(limit, 50))
    return (
        db.query(ColorAnalysisRecord)
        .filter(ColorAnalysisRecord.user_id == current_user.id)
        .order_by(ColorAnalysisRecord.created_at.desc())
        .limit(safe_limit)
        .all()
    )
