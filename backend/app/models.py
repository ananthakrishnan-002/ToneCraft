from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    gender = Column(String(20), default="women")
    season = Column(String(30), default="Autumn")
    sub_season = Column(String(50), default="Soft Autumn")
    undertone = Column(String(30), default="Warm-Neutral")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    closet_items = relationship("ClosetItem", back_populates="owner", cascade="all, delete-orphan")
    outfits = relationship("Outfit", back_populates="owner", cascade="all, delete-orphan")
    trips = relationship("Trip", back_populates="owner", cascade="all, delete-orphan")
    timeline_logs = relationship("TimelineLog", back_populates="owner", cascade="all, delete-orphan")


class ClosetItem(Base):
    __tablename__ = "closet_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)
    color_hex = Column(String(16), nullable=False)
    occasion = Column(String(50), default="Casual")
    gender = Column(String(20), default="unisex")
    local_asset_ref = Column(String(120), nullable=True)

    owner = relationship("User", back_populates="closet_items")


class Outfit(Base):
    __tablename__ = "outfits"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(150), nullable=False)
    occasion = Column(String(50), default="Everyday")
    item_ids_json = Column(Text, default="[]")
    harmony_score = Column(Integer, default=90)

    owner = relationship("User", back_populates="outfits")


class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    destination = Column(String(150), nullable=False)
    dates = Column(String(100), nullable=False)
    climate = Column(String(100), nullable=False)
    season = Column(String(30), nullable=False)
    palette_hexes_json = Column(Text, default="[]")
    notes = Column(Text, nullable=True)

    owner = relationship("User", back_populates="trips")
    packing_list = relationship("TripItem", back_populates="trip", cascade="all, delete-orphan")


class TripItem(Base):
    __tablename__ = "trip_items"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id"), nullable=False)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)
    color_hex = Column(String(16), nullable=False)
    packed = Column(Boolean, default=False)

    trip = relationship("Trip", back_populates="packing_list")


class TimelineLog(Base):
    __tablename__ = "timeline_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(150), nullable=False)
    note = Column(Text, nullable=False)
    season_tag = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    owner = relationship("User", back_populates="timeline_logs")