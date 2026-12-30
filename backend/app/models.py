from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from .database import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    token_version = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    gender = Column(String(20), default="women")
    season = Column(String(30), default="Autumn")
    sub_season = Column(String(50), default="Soft Autumn")
    undertone = Column(String(30), default="Warm-Neutral")
    avatar_url = Column(Text, nullable=True)

    # Face geometry & eyewear profile (populated by /api/style-profile/analyze)
    face_shape = Column(String(32), nullable=True)
    face_shape_confidence = Column(Float, nullable=True)
    face_ratios_json = Column(Text, nullable=True)
    recommended_frames_json = Column(Text, nullable=True)
    hair_texture = Column(String(32), nullable=True)

    created_at = Column(DateTime, default=_utc_now, nullable=False)

    closet_items = relationship("ClosetItem", back_populates="owner", cascade="all, delete-orphan")
    outfits = relationship("Outfit", back_populates="owner", cascade="all, delete-orphan")
    trips = relationship("Trip", back_populates="owner", cascade="all, delete-orphan")
    timeline_logs = relationship("TimelineLog", back_populates="owner", cascade="all, delete-orphan")
    color_analyses = relationship("ColorAnalysisRecord", back_populates="owner", cascade="all, delete-orphan")


class ClosetItem(Base):
    __tablename__ = "closet_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)
    color_hex = Column(String(16), nullable=False)
    occasion = Column(String(50), default="Casual")
    gender = Column(String(20), default="unisex")
    local_asset_ref = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=_utc_now, nullable=False)

    owner = relationship("User", back_populates="closet_items")
    trip_items = relationship("TripItem", back_populates="closet_item")


class Outfit(Base):
    __tablename__ = "outfits"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    occasion = Column(String(50), default="Everyday")
    item_ids_json = Column(Text, default="[]")
    harmony_score = Column(Integer, default=90)
    created_at = Column(DateTime, default=_utc_now, nullable=False)

    owner = relationship("User", back_populates="outfits")


class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    destination = Column(String(150), nullable=False)
    dates = Column(String(100), nullable=False)
    climate = Column(String(100), nullable=False)
    season = Column(String(30), nullable=False)
    palette_hexes_json = Column(Text, default="[]")
    notes = Column(Text, nullable=True)
    day_outfits_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=_utc_now, nullable=False)

    owner = relationship("User", back_populates="trips")
    packing_list = relationship("TripItem", back_populates="trip", cascade="all, delete-orphan")


class TripItem(Base):
    __tablename__ = "trip_items"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    closet_item_id = Column(
        Integer, ForeignKey("closet_items.id", ondelete="SET NULL"), nullable=True, index=True
    )
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)
    color_hex = Column(String(16), nullable=False)
    packed = Column(Boolean, default=False, nullable=False)

    trip = relationship("Trip", back_populates="packing_list")
    closet_item = relationship("ClosetItem", back_populates="trip_items")


class TimelineLog(Base):
    __tablename__ = "timeline_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    note = Column(Text, nullable=False)
    season_tag = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=_utc_now, nullable=False)

    owner = relationship("User", back_populates="timeline_logs")


class ColorAnalysisRecord(Base):
    __tablename__ = "color_analysis_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=_utc_now, nullable=False)

    # Measured CIELAB / ITA values
    lab_l = Column(Float, nullable=False)
    lab_a = Column(Float, nullable=False)
    lab_b = Column(Float, nullable=False)
    ita_deg = Column(Float, nullable=False)
    hue_angle_deg = Column(Float, nullable=False)
    chroma = Column(Float, nullable=False)
    contrast_delta_l = Column(Float, nullable=False)

    # Classifications
    skin_depth = Column(String(30), nullable=False)
    undertone = Column(String(30), nullable=False)
    contrast_level = Column(String(20), nullable=False)
    chroma_level = Column(String(20), nullable=False)
    season = Column(String(30), nullable=False)
    sub_season = Column(String(50), nullable=False)
    confidence = Column(Float, nullable=False)

    # Diagnostic metadata
    skin_hex = Column(String(16), nullable=False)
    lighting_warning = Column(Text, default="[]")
    source = Column(String(30), default="cielab_ita")

    owner = relationship("User", back_populates="color_analyses")
