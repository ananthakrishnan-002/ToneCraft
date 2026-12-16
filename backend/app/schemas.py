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

    class Config:
        from_attributes = True


class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    gender: Optional[str] = None
    season: Optional[str] = None
    sub_season: Optional[str] = None
    undertone: Optional[str] = None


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


class TripCreate(BaseModel):
    destination: str
    dates: str
    climate: str
    season: str
    palette_hexes: List[str] = []
    notes: Optional[str] = None
    packing_list: List[TripItemCreate] = []


class TripOut(BaseModel):
    id: int
    destination: str
    dates: str
    climate: str
    season: str
    palette_hexes: List[str]
    notes: Optional[str]
    packing_list: List[TripItemOut]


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