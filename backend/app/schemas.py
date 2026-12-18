from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Account & Profile Schemas ---
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    gender: str = "women"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserProfileOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    gender: str
    season: str
    sub_season: str
    undertone: str
    avatar_url: Optional[str] = None

    class Config:
        from_attributes = True


class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    gender: Optional[str] = None
    season: Optional[str] = None
    sub_season: Optional[str] = None
    undertone: Optional[str] = None
    avatar_url: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfileOut


# --- Closet Schemas ---
class ClosetItemCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    category: str
    color_hex: str
    occasion: str = "Casual"
    gender: str = "unisex"
    local_asset_ref: Optional[str] = None


class ClosetItemOut(ClosetItemCreate):
    id: int

    class Config:
        from_attributes = True


# --- Outfit Schemas ---
class OutfitCreate(BaseModel):
    name: str
    occasion: str = "Everyday"
    item_ids: List[int] = []
    harmony_score: int = 92


class OutfitOut(BaseModel):
    id: int
    name: str
    occasion: str
    item_ids: List[int]
    harmony_score: int


# --- Trip Planner Schemas ---
class TripItemCreate(BaseModel):
    name: str
    category: str
    color_hex: str
    packed: bool = False


class TripItemOut(TripItemCreate):
    id: int

    class Config:
        from_attributes = True


from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class TripCreate(BaseModel):
    destination: str
    dates: str
    climate: str
    season: str
    palette_hexes: List[str] = Field(default_factory=list)
    notes: Optional[str] = None
    packing_list: List[TripItemCreate] = Field(default_factory=list)
    day_outfits: Dict[str, Any] = Field(default_factory=dict)


class TripUpdate(BaseModel):
    destination: Optional[str] = None
    dates: Optional[str] = None
    climate: Optional[str] = None
    season: Optional[str] = None
    palette_hexes: Optional[List[str]] = None
    notes: Optional[str] = None
    day_outfits: Optional[Dict[str, Any]] = None


class TripDayOutfitsUpdate(BaseModel):
    day_outfits: Dict[str, Any] = Field(default_factory=dict)


class TripOut(BaseModel):
    id: int
    destination: str
    dates: str
    climate: str
    season: str
    palette_hexes: List[str]
    notes: Optional[str]
    packing_list: List[TripItemOut]
    day_outfits: Dict[str, Any] = Field(default_factory=dict)


# --- Style Timeline Schemas ---
class TimelineCreate(BaseModel):
    title: str
    note: str
    season_tag: str


class TimelineOut(TimelineCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- Color Analysis Schemas ---
class ColorMetrics(BaseModel):
    l_star: float
    a_star: float
    b_star: float
    ita_deg: float
    hue_angle_deg: float
    chroma: float
    contrast_delta_l: float
    skin_hex: str


class LightingCheck(BaseModel):
    status: str  # "good" | "warning"
    median_l: float
    cast_index: float
    messages: List[str]


class ColorAnalysisResponse(BaseModel):
    record_id: int
    season: str
    sub_season: str
    skin_depth: str
    undertone: str
    contrast_level: str
    chroma_level: str
    confidence: float
    metrics: ColorMetrics
    lighting: LightingCheck
    recommended_hexes: List[str]
    avoid_hexes: List[str]
    best_metals: List[str]
    created_at: datetime


class ColorAnalysisHistoryItem(BaseModel):
    id: int
    created_at: datetime
    season: str
    sub_season: str
    undertone: str
    ita_deg: float
    skin_hex: str
    contrast_level: str
    confidence: float

    class Config:
        from_attributes = True
# --- Garment Color Extraction & Gap Analysis Schemas ---
class ExtractedColorCluster(BaseModel):
    hex: str
    name: str
    percentage: float
    is_neutral: bool
    l_star: float
    a_star: float
    b_star: float


class GarmentColorExtractionResponse(BaseModel):
    dominant_hex: str
    dominant_name: str
    colors: List[ExtractedColorCluster]
    segmentation_method: str
    foreground_ratio: float


class GarmentColorScoreRequest(BaseModel):
    color_hex: str = Field(..., min_length=4, max_length=9)
    sub_season: Optional[str] = None
    season: Optional[str] = None


class GarmentColorScoreResponse(BaseModel):
    color_hex: str
    color_name: str
    sub_season: str
    score: int
    verdict: str
    delta_e_rec: float
    delta_e_avoid: float
    closest_recommended_hex: str
    closest_avoid_hex: str
    is_neutral: bool
    chroma: float
    lightness: float


class VerdictDistribution(BaseModel):
    Excellent: int
    Good: int
    Neutral: int
    Avoid: int


class PaletteCoverageItem(BaseModel):
    hex: str
    name: str
    covered: bool
    closest_delta_e: Optional[float] = None
    closest_item_id: int | str | None = None
    closest_item_name: Optional[str] = None


class CategoryBalanceItem(BaseModel):
    category: str
    count: int
    target: int
    deficit: int


class ScoredClosetItem(GarmentColorScoreResponse):
    id: int | str | None = None
    name: str
    category: str


class WardrobeGapItemInput(BaseModel):
    id: int | str | None = None
    name: str = "Unnamed Item"
    category: str = "Other"
    color_hex: str


class WardrobeGapRequest(BaseModel):
    items: List[WardrobeGapItemInput]
    sub_season: Optional[str] = None
    season: Optional[str] = None


class WardrobeGapAnalysisResponse(BaseModel):
    season: str
    sub_season: str
    best_metals: List[str]
    total_items: int
    average_harmony_score: float
    neutral_ratio: float
    distribution: VerdictDistribution
    palette_coverage: List[PaletteCoverageItem]
    missing_palette_hexes: List[str]
    category_balance: List[CategoryBalanceItem]
    item_scores: List[ScoredClosetItem]
    suggestions: List[str]
