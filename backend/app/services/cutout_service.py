from __future__ import annotations

import io
import logging
import os
import threading
from dataclasses import dataclass
from typing import Optional

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

logger = logging.getLogger(__name__)

# Override via env var if needed (e.g., birefnet-general, isnet-general-use)
MODEL_NAME = (
    os.getenv("TONECRAFT_REMBG_MODEL", "birefnet-general-lite").strip()
    or "birefnet-general-lite"
)
INPUT_MAX_DIM = 1024
MAX_OUTPUT_WIDTH = 1024
MAX_OUTPUT_HEIGHT = 800

# Stricter alpha cleanup to drop low-contrast bedsheet haze while keeping soft edges
ALPHA_LOW_CUT = 145.0
ALPHA_HIGH_CUT = 220.0
MASK_ACTIVE_THRESHOLD = 40.0  # ~157 raw alpha before cleanup
OPENING_ITERATIONS = 2
EDGE_DILATE_ITERATIONS = 2
MAX_HOLE_AREA_RATIO = 0.005  # fill tiny false holes up to 0.5% of garment area

ALPHA_BBOX_THRESHOLD = 16
CROP_PADDING_PX = 6
MIN_SUBJECT_AREA_RATIO = 0.01

_session = None
_session_lock = threading.Lock()


@dataclass(frozen=True)
class CutoutResult:
    data: bytes
    extension: str
    media_type: str
    is_cutout: bool
    warning: Optional[str] = None


def _get_session():
    """Lazy-load and cache the rembg session once per process."""
    global _session
    if _session is None:
        with _session_lock:
            if _session is None:
                from rembg import new_session

                logger.info("Loading rembg model: %s", MODEL_NAME)
                _session = new_session(MODEL_NAME)
    return _session


def _decode_and_prepare(image_bytes: bytes) -> Image.Image:
    """Validate image bytes, fix EXIF orientation, normalize mode, and pre-scale."""
    with Image.open(io.BytesIO(image_bytes)) as src:
        img = ImageOps.exif_transpose(src)
        has_alpha = img.mode in ("RGBA", "LA", "PA") or (
            img.mode == "P" and "transparency" in img.info
        )
        normalized = img.convert("RGBA" if has_alpha else "RGB").copy()

    normalized.thumbnail((INPUT_MAX_DIM, INPUT_MAX_DIM), Image.Resampling.LANCZOS)
    return normalized


def _encode_webp(img: Image.Image, quality: int) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=4)
    return buf.getvalue()


def _clean_alpha_channel(cutout: Image.Image) -> Image.Image:
    """
    Strip semi-transparent background fog, detach thin wisps touching the garment,
    keep the largest connected silhouette, and patch tiny enclosed pinholes.
    """
    arr = np.array(cutout.convert("RGBA"), dtype=np.uint8)
    alpha_f = arr[:, :, 3].astype(np.float32)

    cleaned = (
        np.clip(
            (alpha_f - ALPHA_LOW_CUT) / (ALPHA_HIGH_CUT - ALPHA_LOW_CUT),
            0.0,
            1.0,
        )
        * 255.0
    )

    mask = cleaned > MASK_ACTIVE_THRESHOLD
    if not mask.any():
        raise ValueError("Background removal produced an empty mask after cleanup.")

    # Break thin bridges connecting nearby shadows/patterns to the garment
    opened = ndimage.binary_opening(mask, iterations=OPENING_ITERATIONS)
    if opened.any():
        mask = opened

    # Keep only the single largest connected blob (the garment itself)
    labels, num_features = ndimage.label(mask)
    if num_features == 0:
        raise ValueError("No garment region remained after alpha cleanup.")

    counts = np.bincount(labels.ravel())
    counts[0] = 0
    main_mask = labels == int(counts.argmax())

    main_area = int(main_mask.sum())
    if (main_area / max(1, main_mask.size)) < MIN_SUBJECT_AREA_RATIO:
        raise ValueError("Background removal removed too much of the image.")

    # Fill tiny enclosed false holes (e.g., white spots mistaken for background)
    filled = ndimage.binary_fill_holes(main_mask)
    holes = filled & (~main_mask)
    small_hole_mask = np.zeros_like(main_mask)
    if holes.any():
        hole_labels, n_holes = ndimage.label(holes)
        hole_counts = np.bincount(hole_labels.ravel())
        max_hole_px = max(20, int(main_area * MAX_HOLE_AREA_RATIO))
        for lbl in range(1, n_holes + 1):
            if hole_counts[lbl] <= max_hole_px:
                small_hole_mask[hole_labels == lbl] = True

    # Keep a tight ring around the silhouette for smooth anti-aliased edges
    keep_region = ndimage.binary_dilation(main_mask, iterations=EDGE_DILATE_ITERATIONS)
    final_alpha = np.where(keep_region, cleaned, 0.0)
    if small_hole_mask.any():
        final_alpha[small_hole_mask] = 255.0

    arr[:, :, 3] = np.clip(np.rint(final_alpha), 0, 255).astype(np.uint8)
    return Image.fromarray(arr)


def _trim_transparent_borders(cutout: Image.Image) -> Image.Image:
    """Crop empty transparent margins while preserving soft antialiased edges."""
    rgba = cutout.convert("RGBA")
    alpha = rgba.getchannel("A")
    bbox = alpha.point(lambda p: 255 if p > ALPHA_BBOX_THRESHOLD else 0).getbbox()
    if bbox is None:
        raise ValueError("Background removal produced an empty image.")

    crop_area = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
    total_area = max(1, rgba.width * rgba.height)
    if (crop_area / total_area) < MIN_SUBJECT_AREA_RATIO:
        raise ValueError("Background removal removed too much of the image.")

    left = max(0, bbox[0] - CROP_PADDING_PX)
    top = max(0, bbox[1] - CROP_PADDING_PX)
    right = min(rgba.width, bbox[2] + CROP_PADDING_PX)
    bottom = min(rgba.height, bbox[3] + CROP_PADDING_PX)
    return rgba.crop((left, top, right, bottom))


def process_garment_image(image_bytes: bytes) -> CutoutResult:
    """
    Remove garment background with birefnet-general-lite, clean alpha haze,
    trim borders, resize to <= 800 px tall, and encode WebP.
    Raises only if the uploaded bytes are not a valid image.
    Falls back to the original photo if background removal fails.
    """
    prepared = _decode_and_prepare(image_bytes)

    try:
        from rembg import remove

        input_buf = io.BytesIO()
        prepared.save(input_buf, format="PNG")
        raw_out = remove(input_buf.getvalue(), session=_get_session())

        with Image.open(io.BytesIO(raw_out)) as cutout_img:
            cleaned = _clean_alpha_channel(cutout_img)
            trimmed = _trim_transparent_borders(cleaned)

        trimmed.thumbnail((MAX_OUTPUT_WIDTH, MAX_OUTPUT_HEIGHT), Image.Resampling.LANCZOS)
        return CutoutResult(
            data=_encode_webp(trimmed, quality=88),
            extension="webp",
            media_type="image/webp",
            is_cutout=True,
        )
    except Exception as exc:
        logger.warning(
            "Garment cutout failed (model=%s); keeping original photo: %s",
            MODEL_NAME,
            exc,
        )
        fallback = prepared.copy()
        fallback.thumbnail((MAX_OUTPUT_WIDTH, MAX_OUTPUT_HEIGHT), Image.Resampling.LANCZOS)
        return CutoutResult(
            data=_encode_webp(fallback, quality=86),
            extension="webp",
            media_type="image/webp",
            is_cutout=False,
            warning="Background couldn't be removed cleanly, so your original photo was saved.",
        )
