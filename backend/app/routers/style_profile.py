import json
from typing import Dict, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..security import get_current_user
from ..services.style_profile_engine import build_unified_style_recommendations

router = APIRouter(prefix="/api/style-profile", tags=["Face & Grooming Studio"])


class FaceScanPayload(BaseModel):
    ratios: Dict[str, float] = Field(..., description="Stabilized MediaPipe ratios")
    hair_texture: Optional[str] = None
    save_to_profile: bool = True


@router.post("/analyze")
def analyze_face_geometry(
    payload: FaceScanPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = build_unified_style_recommendations(
        ratios=payload.ratios,
        sub_season=current_user.sub_season,
        season=current_user.season,
        hair_texture=payload.hair_texture,
    )

    if payload.save_to_profile:
        current_user.face_shape = result["face_shape"]
        current_user.face_shape_confidence = result["confidence"]
        current_user.face_ratios_json = json.dumps(payload.ratios)
        current_user.recommended_frames_json = json.dumps(
            [item["id"] for item in result["sunglasses"]]
        )
        if payload.hair_texture:
            current_user.hair_texture = payload.hair_texture
        db.commit()

    return result


@router.get("/profile")
def get_style_profile(
    current_user: User = Depends(get_current_user),
):
    if not current_user.face_shape or not current_user.face_ratios_json:
        return {"has_profile": False}

    ratios = json.loads(current_user.face_ratios_json)
    result = build_unified_style_recommendations(
        ratios=ratios,
        sub_season=current_user.sub_season,
        season=current_user.season,
        hair_texture=current_user.hair_texture,
    )
    result["has_profile"] = True
    return result
