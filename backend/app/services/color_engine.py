import io
import math
from typing import Dict, List, Tuple
import cv2
import numpy as np
from PIL import Image, ImageOps

# Empirical starting thresholds — calibrate against 5-10 daylight test portraits
CALIBRATION = {
    "max_dim": 320,                 # keeps per-request RAM low (~1 MB)
    "min_dim": 32,
    "warm_hue_deg": 59.0,           # h_ab above -> Warm lean
    "cool_hue_deg": 52.0,           # h_ab below -> Cool lean
    "clear_chroma": 21.0,           # C* above -> clearer/brighter tone
    "soft_chroma": 15.0,            # C* below -> muted/soft tone
    "high_contrast_dl": 52.0,       # P95 - P10 luminance spread
    "low_contrast_dl": 34.0,
    "min_good_l": 26.0,
    "max_good_l": 86.0,
    "max_cast_b": 16.0,             # border color-cast heuristic
}

SUB_SEASON_PALETTES: Dict[str, Dict[str, List[str]]] = {
    "Light Spring":  {"family": "Spring", "rec": ["#F5D0A9", "#E88D67", "#F2C14E", "#7DCFB6", "#5FA8D3", "#FAF3E0"], "avoid": ["#1A1A1A", "#4A0E4E", "#3B3B4F"], "metals": ["Light Gold", "Champagne", "Rose Gold"]},
    "Warm Spring":   {"family": "Spring", "rec": ["#E76F51", "#F4A261", "#E9C46A", "#2A9D8F", "#6B8E23", "#FDF0D5"], "avoid": ["#000000", "#8E9AAF", "#5E2B57"], "metals": ["Yellow Gold", "Warm Brass"]},
    "Bright Spring": {"family": "Spring", "rec": ["#FF595E", "#FFCA3A", "#00BBF9", "#00A896", "#FF924C", "#F8F4E3"], "avoid": ["#8B7D6B", "#5C5D67", "#9C8978"], "metals": ["Bright Gold", "Polished Rose Gold"]},
    "Light Summer":  {"family": "Summer", "rec": ["#B8C0FF", "#A9DEF9", "#D8A7B1", "#95B8D1", "#E2ECE9", "#6D7A8C"], "avoid": ["#D35400", "#3D2B1F", "#E6B800"], "metals": ["Silver", "White Gold", "Platinum"]},
    "Cool Summer":   {"family": "Summer", "rec": ["#5C7AEA", "#7F95D1", "#B56576", "#3D5A80", "#98C1D9", "#EDE7F6"], "avoid": ["#CC5500", "#C89F2B", "#6B4423"], "metals": ["Cool Silver", "Brushed Platinum"]},
    "Soft Summer":   {"family": "Summer", "rec": ["#8D99AE", "#A288A6", "#6C8E8C", "#B08998", "#5E6E78", "#E6E4E9"], "avoid": ["#FF4500", "#FFD700", "#111111"], "metals": ["Pewter", "Matte Silver", "Rose Silver"]},
    "Soft Autumn":   {"family": "Autumn", "rec": ["#A3B18A", "#B96B52", "#D4A373", "#6B705C", "#CB997E", "#EFE5DC"], "avoid": ["#FF00FF", "#00FFFF", "#0D0D0D"], "metals": ["Antique Brass", "Soft Gold", "Bronze"]},
    "Warm Autumn":   {"family": "Autumn", "rec": ["#9C4A1A", "#C87D2F", "#556B2F", "#8A3324", "#D9A05B", "#F2E2C4"], "avoid": ["#C0C0C0", "#E0BBE4", "#1F3B73"], "metals": ["Yellow Gold", "Copper", "Bronze"]},
    "Deep Autumn":   {"family": "Autumn", "rec": ["#5C2C16", "#8B3A2B", "#3E4E3C", "#B5651D", "#264653", "#E9D8A6"], "avoid": ["#F4C2C2", "#B5D8EB", "#D3D3D3"], "metals": ["Burnished Gold", "Antique Copper"]},
    "Bright Winter": {"family": "Winter", "rec": ["#003049", "#D62828", "#00A6A6", "#6A0572", "#FFFFFF", "#1D1D1D"], "avoid": ["#C2B280", "#C49A6C", "#8A9A5B"], "metals": ["Polished Silver", "White Gold"]},
    "Cool Winter":   {"family": "Winter", "rec": ["#1B263B", "#3A0CA3", "#C9184A", "#0077B6", "#F1FAEE", "#495057"], "avoid": ["#D2691E", "#BDB76B", "#E6B800"], "metals": ["Silver", "Platinum", "Chrome"]},
    "Deep Winter":   {"family": "Winter", "rec": ["#0B132B", "#5E1632", "#1C5D5E", "#3B28CC", "#F8F9FA", "#343A40"], "avoid": ["#F5DEB3", "#E9967A", "#C9B458"], "metals": ["Dark Silver", "Platinum", "White Gold"]},
}


def load_bgr_resized(image_bytes: bytes, max_dim: int = CALIBRATION["max_dim"]) -> np.ndarray:
    """Safely decodes bytes, fixes phone EXIF rotation, and downscales to max_dim."""
    pil_img = Image.open(io.BytesIO(image_bytes))
    pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
    if pil_img.width < CALIBRATION["min_dim"] or pil_img.height < CALIBRATION["min_dim"]:
        raise ValueError("Portrait image is too small (minimum 32x32 pixels).")
    pil_img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    rgb = np.asarray(pil_img, dtype=np.uint8)
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)


def bgr_to_cielab(bgr: np.ndarray) -> np.ndarray:
    """Converts uint8 BGR image to CIELAB scale: L*[0..100], a*[-128..127], b*[-128..127]."""
    lab_u8 = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab = np.empty_like(lab_u8)
    lab[..., 0] = lab_u8[..., 0] * (100.0 / 255.0)
    lab[..., 1] = lab_u8[..., 1] - 128.0
    lab[..., 2] = lab_u8[..., 2] - 128.0
    return lab


def lab_to_hex(l_star: float, a_star: float, b_star: float) -> str:
    """Converts a single CIELAB triple back to #RRGGBB for UI display."""
    pixel = np.array(
        [[[np.clip(l_star * 2.55, 0, 255), np.clip(a_star + 128.0, 0, 255), np.clip(b_star + 128.0, 0, 255)]]],
        dtype=np.float32,
    ).round().astype(np.uint8)
    rgb = cv2.cvtColor(pixel, cv2.COLOR_LAB2RGB)[0, 0]
    return f"#{int(rgb[0]):02X}{int(rgb[1]):02X}{int(rgb[2]):02X}"


def delta_e_76(lab1: Tuple[float, float, float], lab2: Tuple[float, float, float]) -> float:
    """Euclidean color distance in CIELAB space (reused by Priority 2)."""
    return math.sqrt(sum((c1 - c2) ** 2 for c1, c2 in zip(lab1, lab2)))


def hex_to_lab(hex_color: str) -> Tuple[float, float, float]:
    h = hex_color.lstrip("#")
    rgb = np.array([[[int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)]]], dtype=np.uint8)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    lab = bgr_to_cielab(bgr)[0, 0]
    return (float(lab[0]), float(lab[1]), float(lab[2]))


def numpy_kmeans(pixels: np.ndarray, k: int = 4, iters: int = 12, max_samples: int = 2500) -> Tuple[np.ndarray, np.ndarray]:
    """Lightweight pure-NumPy K-Means (no scikit-learn needed). Returns (centers, counts)."""
    pts = pixels.astype(np.float32)
    rng = np.random.default_rng(42)
    if len(pts) > max_samples:
        idx = rng.choice(len(pts), size=max_samples, replace=False)
        pts = pts[idx]
    if len(pts) <= k:
        return pts, np.ones(len(pts), dtype=np.int32)

    centers = pts[rng.choice(len(pts), size=k, replace=False)].copy()
    labels = np.zeros(len(pts), dtype=np.int32)

    for _ in range(iters):
        dists = np.linalg.norm(pts[:, None, :] - centers[None, :, :], axis=2)
        labels = np.argmin(dists, axis=1)
        new_centers = centers.copy()
        for ci in range(k):
            mask = labels == ci
            if np.any(mask):
                new_centers[ci] = pts[mask].mean(axis=0)
        if np.allclose(new_centers, centers, atol=0.25):
            break
        centers = new_centers

    counts = np.bincount(labels, minlength=k)
    order = np.argsort(counts)[::-1]
    return centers[order], counts[order]


def _extract_skin_samples(bgr: np.ndarray, lab: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Samples left cheek, right cheek, and forehead inside the FaceOvalCropper frame."""
    h, w = bgr.shape[:2]
    ycrcb = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)

    roi_mask = np.zeros((h, w), dtype=np.uint8)
    roi_mask[int(0.46 * h):int(0.68 * h), int(0.24 * w):int(0.42 * w)] = 1  # left cheek
    roi_mask[int(0.46 * h):int(0.68 * h), int(0.58 * w):int(0.76 * w)] = 1  # right cheek
    roi_mask[int(0.22 * h):int(0.35 * h), int(0.36 * w):int(0.64 * w)] = 1  # forehead center

    cr = ycrcb[..., 1]
    cb = ycrcb[..., 2]
    l_ch = lab[..., 0]
    skin_mask = (roi_mask == 1) & (cr >= 133) & (cr <= 173) & (cb >= 77) & (cb <= 127) & (l_ch >= 16.0) & (l_ch <= 92.0)

    samples = lab[skin_mask]
    # Fallback for deep skin tones or strong lighting where YCrCb drops too many pixels
    if len(samples) < 80:
        fallback = lab[roi_mask == 1]
        if len(fallback) == 0:
            raise ValueError("Could not sample facial regions from the portrait.")
        p15, p85 = np.percentile(fallback[:, 0], [15, 85])
        trimmed = fallback[(fallback[:, 0] >= p15) & (fallback[:, 0] <= p85)]
        samples = trimmed if len(trimmed) > 0 else fallback

    # Trim specular glare and deep shadow outliers from final skin pixels
    p20, p85 = np.percentile(samples[:, 0], [20, 85])
    clean_samples = samples[(samples[:, 0] >= p20) & (samples[:, 0] <= p85)]
    if len(clean_samples) < 20:
        clean_samples = samples

    oval_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.ellipse(oval_mask, (w // 2, h // 2), (int(w * 0.42), int(h * 0.46)), 0, 0, 360, 1, -1)
    oval_pixels = lab[oval_mask == 1]
    if len(oval_pixels) == 0:
        oval_pixels = lab.reshape(-1, 3)

    return clean_samples, oval_pixels


def _classify_depth(ita_deg: float) -> str:
    if ita_deg > 55:
        return "Very Light"
    if ita_deg > 41:
        return "Light"
    if ita_deg > 28:
        return "Intermediate"
    if ita_deg > 10:
        return "Tan"
    if ita_deg > -30:
        return "Brown"
    return "Dark"


def _check_lighting(lab: np.ndarray, skin_median_l: float) -> Dict:
    """Checks exposure and border color cast without altering raw skin measurements."""
    h, w = lab.shape[:2]
    border_mask = np.ones((h, w), dtype=bool)
    border_mask[int(0.12 * h):int(0.88 * h), int(0.14 * w):int(0.86 * w)] = False
    border_pixels = lab[border_mask]

    messages: List[str] = []
    if skin_median_l < CALIBRATION["min_good_l"]:
        messages.append("Portrait looks underexposed — try brighter indirect daylight for steadier readings.")
    elif skin_median_l > CALIBRATION["max_good_l"]:
        messages.append("Highlights appear washed out — step back from direct flash or harsh sunlight.")

    cast_b = float(np.median(border_pixels[:, 2])) if len(border_pixels) > 0 else 0.0
    if abs(cast_b) > CALIBRATION["max_cast_b"]:
        tone_hint = "warm yellow indoor" if cast_b > 0 else "cool blue"
        messages.append(f"Strong {tone_hint} cast detected around the frame edges, which may shift undertone.")

    return {
        "status": "warning" if messages else "good",
        "median_l": round(skin_median_l, 2),
        "cast_index": round(cast_b, 2),
        "messages": messages,
    }


def _map_12_season(ita_deg: float, hue_deg: float, chroma: float, contrast_dl: float) -> Tuple[str, str, str, str, str, float]:
    if hue_deg >= CALIBRATION["warm_hue_deg"]:
        undertone = "Warm"
        is_warm = True
    elif hue_deg <= CALIBRATION["cool_hue_deg"]:
        undertone = "Cool"
        is_warm = False
    else:
        mid = (CALIBRATION["warm_hue_deg"] + CALIBRATION["cool_hue_deg"]) / 2.0
        is_warm = hue_deg >= mid
        undertone = "Neutral-Warm" if is_warm else "Neutral-Cool"

    if contrast_dl >= CALIBRATION["high_contrast_dl"]:
        contrast_level = "High"
    elif contrast_dl <= CALIBRATION["low_contrast_dl"]:
        contrast_level = "Low"
    else:
        contrast_level = "Medium"

    if chroma >= CALIBRATION["clear_chroma"]:
        chroma_level = "Clear"
    elif chroma <= CALIBRATION["soft_chroma"]:
        chroma_level = "Soft"
    else:
        chroma_level = "Moderate"

    is_light = ita_deg >= 38.0
    is_deep = ita_deg <= 16.0 or contrast_level == "High"

    if is_warm:
        if undertone == "Warm" and not is_deep:
            sub_season = "Warm Spring" if is_light or chroma_level == "Clear" else "Warm Autumn"
        elif is_light and contrast_level == "Low":
            sub_season = "Light Spring"
        elif chroma_level == "Clear" and contrast_level != "Low":
            sub_season = "Bright Spring"
        elif is_deep:
            sub_season = "Deep Autumn"
        else:
            sub_season = "Soft Autumn"
    else:
        if undertone == "Cool" and contrast_level != "Low":
            sub_season = "Cool Winter" if is_deep or chroma_level == "Clear" else "Cool Summer"
        elif is_light and contrast_level == "Low":
            sub_season = "Light Summer"
        elif chroma_level == "Clear" and contrast_level == "High":
            sub_season = "Bright Winter"
        elif is_deep:
            sub_season = "Deep Winter"
        else:
            sub_season = "Soft Summer"

    family = SUB_SEASON_PALETTES[sub_season]["family"]

    # Heuristic confidence based on distance from warm/cool boundary (0.58 - 0.92)
    boundary_dist = min(abs(hue_deg - CALIBRATION["warm_hue_deg"]), abs(hue_deg - CALIBRATION["cool_hue_deg"]))
    confidence = round(min(0.92, 0.58 + (boundary_dist * 0.04)), 2)

    return family, sub_season, undertone, contrast_level, chroma_level, confidence


def analyze_portrait_bytes(image_bytes: bytes) -> Dict:
    bgr = load_bgr_resized(image_bytes)
    lab = bgr_to_cielab(bgr)
    skin_samples, oval_pixels = _extract_skin_samples(bgr, lab)

    l_med = float(np.median(skin_samples[:, 0]))
    a_med = float(np.median(skin_samples[:, 1]))
    b_med = float(np.median(skin_samples[:, 2]))

    safe_b = b_med if abs(b_med) > 0.5 else (0.5 if b_med >= 0 else -0.5)
    ita_deg = math.degrees(math.atan((l_med - 50.0) / safe_b))
    hue_deg = math.degrees(math.atan2(b_med, a_med))
    chroma = math.sqrt((a_med ** 2) + (b_med ** 2))

    p10, p95 = np.percentile(oval_pixels[:, 0], [10, 95])
    contrast_dl = float(p95 - p10)

    skin_depth = _classify_depth(ita_deg)
    lighting = _check_lighting(lab, l_med)
    season, sub_season, undertone, contrast_level, chroma_level, confidence = _map_12_season(
        ita_deg, hue_deg, chroma, contrast_dl
    )

    if lighting["status"] == "warning":
        confidence = round(max(0.45, confidence - 0.12), 2)

    palette = SUB_SEASON_PALETTES[sub_season]
    return {
        "season": season,
        "sub_season": sub_season,
        "skin_depth": skin_depth,
        "undertone": undertone,
        "contrast_level": contrast_level,
        "chroma_level": chroma_level,
        "confidence": confidence,
        "metrics": {
            "l_star": round(l_med, 2),
            "a_star": round(a_med, 2),
            "b_star": round(b_med, 2),
            "ita_deg": round(ita_deg, 2),
            "hue_angle_deg": round(hue_deg, 2),
            "chroma": round(chroma, 2),
            "contrast_delta_l": round(contrast_dl, 2),
            "skin_hex": lab_to_hex(l_med, a_med, b_med),
        },
        "lighting": lighting,
        "recommended_hexes": palette["rec"],
        "avoid_hexes": palette["avoid"],
        "best_metals": palette["metals"],
    }
