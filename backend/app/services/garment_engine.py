import io
import math
import re
from typing import Dict, List, Optional, Tuple
import cv2
import numpy as np
from PIL import Image, ImageOps
from .color_engine import (
    SUB_SEASON_PALETTES,
    bgr_to_cielab,
    delta_e_76,
    hex_to_lab,
    lab_to_hex,
    numpy_kmeans,
)

GARMENT_CONFIG = {
    "max_dim": 200,               # keeps GrabCut + K-Means fast (~<2 MB RAM)
    "min_dim": 32,
    "neutral_chroma_max": 12.0,   # C* below -> neutral/basic shade
    "palette_cover_de": 24.0,     # delta_E_76 threshold for "covered" swatch
    "avoid_penalty_de": 18.0,     # delta_E_76 threshold to penalize avoid shades
}

SEASON_FALLBACK_SUB: Dict[str, str] = {
    "spring": "Warm Spring",
    "summer": "Soft Summer",
    "autumn": "Warm Autumn",
    "winter": "Cool Winter",
}

DEFAULT_CATEGORY_TARGETS: Dict[str, int] = {
    "Tops": 4,
    "Bottoms": 2,
    "Outerwear": 1,
    "Shoes": 1,
}

# Lightweight lookup for human-readable clothing color labels
_NAMED_SWATCHES_HEX: List[Tuple[str, str]] = [
    ("Black", "#161616"),
    ("Charcoal", "#3A3D42"),
    ("Gray", "#7F848A"),
    ("Light Gray", "#C8CCD0"),
    ("White", "#F4F4F2"),
    ("Cream", "#F1E9D2"),
    ("Beige", "#D6C2A3"),
    ("Camel", "#B88E62"),
    ("Brown", "#63412C"),
    ("Espresso", "#3D261C"),
    ("Navy", "#1D2A44"),
    ("Royal Blue", "#264B96"),
    ("Sky Blue", "#8AB8DC"),
    ("Teal", "#217A7E"),
    ("Mint", "#8BCBB7"),
    ("Forest Green", "#2D4F39"),
    ("Olive", "#667048"),
    ("Sage", "#9BA98B"),
    ("Mustard", "#C99A2E"),
    ("Gold", "#E0B94F"),
    ("Coral", "#E57A66"),
    ("Terracotta", "#B56045"),
    ("Burgundy", "#6D2332"),
    ("Red", "#B8292F"),
    ("Dusty Rose", "#BA8792"),
    ("Blush", "#E5BAC0"),
    ("Lavender", "#A594C8"),
    ("Plum", "#5B3256"),
]

_NAMED_SWATCHES_LAB: List[Tuple[str, Tuple[float, float, float]]] = [
    (name, hex_to_lab(hx)) for name, hx in _NAMED_SWATCHES_HEX
]


def normalize_hex(hex_color: str) -> str:
    """Validates and normalizes #RGB or #RRGGBB to uppercase #RRGGBB."""
    clean = (hex_color or "").strip().lstrip("#")
    if re.fullmatch(r"[0-9A-Fa-f]{3}", clean):
        clean = "".join(ch * 2 for ch in clean)
    if not re.fullmatch(r"[0-9A-Fa-f]{6}", clean):
        raise ValueError(f"Invalid hex color: {hex_color!r}")
    return f"#{clean.upper()}"


def resolve_sub_season(sub_season: Optional[str], season: Optional[str] = None) -> str:
    """Maps user sub_season/season strings safely onto a key in SUB_SEASON_PALETTES."""
    raw_sub = (sub_season or "").strip()
    if raw_sub in SUB_SEASON_PALETTES:
        return raw_sub

    lower_map = {k.lower(): k for k in SUB_SEASON_PALETTES}
    if raw_sub.lower() in lower_map:
        return lower_map[raw_sub.lower()]

    # Partial match (e.g., "True Autumn" or "Soft Autumn (Warm)")
    for key in SUB_SEASON_PALETTES:
        if key.lower() in raw_sub.lower():
            return key

    raw_season = (season or "").strip().lower()
    if raw_season in SEASON_FALLBACK_SUB:
        return SEASON_FALLBACK_SUB[raw_season]

    for s_name, fallback in SEASON_FALLBACK_SUB.items():
        if s_name in raw_sub.lower() or s_name in raw_season:
            return fallback

    return "Soft Autumn"


def nearest_color_name(lab: Tuple[float, float, float]) -> str:
    best_name = "Neutral"
    best_dist = float("inf")
    for name, ref_lab in _NAMED_SWATCHES_LAB:
        d = delta_e_76(lab, ref_lab)
        if d < best_dist:
            best_dist = d
            best_name = name
    return best_name


def _decode_and_segment(image_bytes: bytes) -> Tuple[np.ndarray, np.ndarray, str]:
    """Returns (bgr_image, bool_foreground_mask, segmentation_method)."""
    pil_img = Image.open(io.BytesIO(image_bytes))
    pil_img = ImageOps.exif_transpose(pil_img)

    if pil_img.width < GARMENT_CONFIG["min_dim"] or pil_img.height < GARMENT_CONFIG["min_dim"]:
        raise ValueError("Garment image is too small (minimum 32x32 pixels).")

    has_alpha = "A" in pil_img.getbands()
    pil_img = pil_img.convert("RGBA" if has_alpha else "RGB")
    pil_img.thumbnail(
        (GARMENT_CONFIG["max_dim"], GARMENT_CONFIG["max_dim"]),
        Image.Resampling.LANCZOS,
    )

    arr = np.asarray(pil_img, dtype=np.uint8)
    h, w = arr.shape[:2]

    # Case 1: PNG/WebP with transparent cutout background
    if has_alpha:
        alpha = arr[..., 3]
        transparent_ratio = float((alpha < 128).mean())
        if transparent_ratio >= 0.05:
            bgr = cv2.cvtColor(arr[..., :3], cv2.COLOR_RGB2BGR)
            fg_mask = alpha >= 180
            if float(fg_mask.mean()) >= 0.04:
                return bgr, fg_mask, "alpha_mask"

    rgb = arr[..., :3]
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    lab = bgr_to_cielab(bgr)

    # Case 2: Solid / clean background estimation from outer border strip
    margin = max(2, int(min(h, w) * 0.07))
    border_mask = np.zeros((h, w), dtype=bool)
    border_mask[:margin, :] = True
    border_mask[-margin:, :] = True
    border_mask[:, :margin] = True
    border_mask[:, -margin:] = True

    border_pixels = lab[border_mask]
    border_median = np.median(border_pixels, axis=0)
    border_dist = np.linalg.norm(lab - border_median[None, None, :], axis=2)

    border_p85 = float(np.percentile(border_dist[border_mask], 85))
    bg_thresh = float(np.clip(border_p85 + 4.0, 10.0, 24.0))
    dist_fg = border_dist > bg_thresh

    # Refine with lightweight GrabCut when both probable fg and bg pixels exist
    try:
        gc_mask = np.full((h, w), cv2.GC_PR_FGD, dtype=np.uint8)
        gc_mask[~dist_fg] = cv2.GC_PR_BGD

        # Mark outer thin frame as sure background only where color matches border
        thin = max(1, int(min(h, w) * 0.03))
        edge_frame = np.zeros((h, w), dtype=bool)
        edge_frame[:thin, :] = True
        edge_frame[-thin:, :] = True
        edge_frame[:, :thin] = True
        edge_frame[:, -thin:] = True
        gc_mask[edge_frame & (~dist_fg)] = cv2.GC_BGD

        # Seed center region as sure foreground only where it differs from border
        center_box = np.zeros((h, w), dtype=bool)
        center_box[int(h * 0.22):int(h * 0.78), int(w * 0.22):int(w * 0.78)] = True
        gc_mask[center_box & dist_fg] = cv2.GC_FGD

        has_bg = bool(np.any((gc_mask == cv2.GC_BGD) | (gc_mask == cv2.GC_PR_BGD)))
        has_fg = bool(np.any((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD)))

        if has_bg and has_fg:
            bgd_model = np.zeros((1, 65), dtype=np.float64)
            fgd_model = np.zeros((1, 65), dtype=np.float64)
            cv2.grabCut(bgr, gc_mask, None, bgd_model, fgd_model, 3, cv2.GC_INIT_WITH_MASK)
            gc_fg = (gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD)
            gc_ratio = float(gc_fg.mean())
            if 0.06 <= gc_ratio <= 0.96:
                return bgr, gc_fg, "grabcut_border"
    except Exception:
        pass

    # Fallback 1: border color distance mask
    dist_ratio = float(dist_fg.mean())
    if 0.06 <= dist_ratio <= 0.96:
        return bgr, dist_fg, "border_distance"

    # Fallback 2: center crop (e.g., zoomed-in fabric shot filling the entire frame)
    crop_mask = np.zeros((h, w), dtype=bool)
    crop_mask[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)] = True
    return bgr, crop_mask, "center_crop"


def extract_garment_colors(image_bytes: bytes, k: int = 4) -> Dict:
    """Extracts dominant garment colors in CIELAB space after background isolation."""
    safe_k = max(1, min(int(k), 6))
    bgr, fg_mask, method = _decode_and_segment(image_bytes)
    lab = bgr_to_cielab(bgr)

    fg_pixels = lab[fg_mask]
    if len(fg_pixels) < 20:
        fg_pixels = lab.reshape(-1, 3)
        method = "center_crop"

    centers, counts = numpy_kmeans(fg_pixels, k=safe_k, iters=12, max_samples=2200)
    valid = counts > 0
    centers = centers[valid]
    counts = counts[valid]
    total = int(counts.sum()) or 1

    clusters: List[Dict] = []
    for center, count in zip(centers, counts):
        l_val = float(center[0])
        a_val = float(center[1])
        b_val = float(center[2])
        chroma = math.sqrt((a_val ** 2) + (b_val ** 2))
        hx = lab_to_hex(l_val, a_val, b_val)
        clusters.append({
            "hex": hx,
            "name": nearest_color_name((l_val, a_val, b_val)),
            "percentage": round((int(count) / total) * 100.0, 1),
            "is_neutral": chroma < GARMENT_CONFIG["neutral_chroma_max"],
            "l_star": round(l_val, 2),
            "a_star": round(a_val, 2),
            "b_star": round(b_val, 2),
        })

    return {
        "dominant_hex": clusters[0]["hex"],
        "dominant_name": clusters[0]["name"],
        "colors": clusters,
        "segmentation_method": method,
        "foreground_ratio": round(float(fg_mask.mean()), 3),
    }


def score_hex_against_season(
    color_hex: str,
    sub_season: Optional[str],
    season: Optional[str] = None,
) -> Dict:
    """Scores a garment color against a sub-season palette using delta_E_76."""
    resolved_sub = resolve_sub_season(sub_season, season)
    palette = SUB_SEASON_PALETTES[resolved_sub]
    norm_hex = normalize_hex(color_hex)

    lab = hex_to_lab(norm_hex)
    chroma = math.sqrt((lab[1] ** 2) + (lab[2] ** 2))
    is_neutral = chroma < GARMENT_CONFIG["neutral_chroma_max"]

    rec_dists = [(hx, delta_e_76(lab, hex_to_lab(hx))) for hx in palette["rec"]]
    closest_rec_hex, min_rec_de = min(rec_dists, key=lambda pair: pair[1])

    avoid_dists = [(hx, delta_e_76(lab, hex_to_lab(hx))) for hx in palette["avoid"]]
    closest_avoid_hex, min_avoid_de = min(avoid_dists, key=lambda pair: pair[1])

    # Smooth distance-to-score curve (0 delta_E -> 100, ~37 delta_E -> 50)
    raw_score = 100.0 - (min_rec_de * 1.35)

    # Apply penalty when the garment sits closer to an "avoid" swatch than a recommended one
    avoid_thresh = GARMENT_CONFIG["avoid_penalty_de"]
    if min_avoid_de < avoid_thresh and min_avoid_de <= min_rec_de:
        penalty = ((avoid_thresh - min_avoid_de) / avoid_thresh) * 28.0
        raw_score -= penalty

    score = int(round(max(0.0, min(100.0, raw_score))))

    if score >= 78:
        verdict = "Excellent"
    elif score >= 58:
        verdict = "Good"
    elif score >= 40:
        verdict = "Neutral"
    else:
        verdict = "Avoid"

    return {
        "color_hex": norm_hex,
        "color_name": nearest_color_name(lab),
        "sub_season": resolved_sub,
        "score": score,
        "verdict": verdict,
        "delta_e_rec": round(float(min_rec_de), 2),
        "delta_e_avoid": round(float(min_avoid_de), 2),
        "closest_recommended_hex": closest_rec_hex,
        "closest_avoid_hex": closest_avoid_hex,
        "is_neutral": is_neutral,
        "chroma": round(float(chroma), 2),
        "lightness": round(float(lab[0]), 2),
    }


def analyze_wardrobe_gaps(
    items: List[Dict],
    sub_season: Optional[str],
    season: Optional[str] = None,
    category_targets: Optional[Dict[str, int]] = None,
) -> Dict:
    """Evaluates closet season harmony, palette coverage, and category gaps."""
    resolved_sub = resolve_sub_season(sub_season, season)
    palette = SUB_SEASON_PALETTES[resolved_sub]
    targets = category_targets or DEFAULT_CATEGORY_TARGETS

    scored_items: List[Dict] = []
    distribution = {"Excellent": 0, "Good": 0, "Neutral": 0, "Avoid": 0}
    category_counts: Dict[str, int] = {}
    neutral_count = 0

    for item in items:
        cat = (item.get("category") or "Other").strip() or "Other"
        category_counts[cat] = category_counts.get(cat, 0) + 1
        try:
            s = score_hex_against_season(item.get("color_hex", ""), resolved_sub, season)
        except ValueError:
            continue

        distribution[s["verdict"]] += 1
        if s["is_neutral"]:
            neutral_count += 1

        scored_items.append({
            "id": item.get("id"),
            "name": item.get("name", "Unnamed Item"),
            "category": cat,
            **s,
        })

    scored_count = len(scored_items)
    avg_score = (
        round(sum(x["score"] for x in scored_items) / scored_count, 1)
        if scored_count > 0
        else 0.0
    )
    neutral_ratio = round(neutral_count / scored_count, 3) if scored_count > 0 else 0.0

    # Check which recommended sub-season swatches are represented in the closet
    cover_thresh = GARMENT_CONFIG["palette_cover_de"]
    palette_coverage: List[Dict] = []
    missing_hexes: List[str] = []

    for rec_hex in palette["rec"]:
        rec_lab = hex_to_lab(rec_hex)
        best_item: Optional[Dict] = None
        best_de = float("inf")

        for item in scored_items:
            d = delta_e_76(rec_lab, hex_to_lab(item["color_hex"]))
            if d < best_de:
                best_de = d
                best_item = item

        covered = best_item is not None and best_de <= cover_thresh
        if not covered:
            missing_hexes.append(rec_hex)

        palette_coverage.append({
            "hex": rec_hex,
            "name": nearest_color_name(rec_lab),
            "covered": covered,
            "closest_delta_e": round(float(best_de), 2) if best_item is not None else None,
            "closest_item_id": best_item["id"] if best_item is not None else None,
            "closest_item_name": best_item["name"] if best_item is not None else None,
        })

    # Category balance against starter capsule targets (+ any extra user categories)
    all_cats = list(dict.fromkeys(list(targets.keys()) + list(category_counts.keys())))
    category_balance: List[Dict] = []
    deficit_cats: List[str] = []

    for cat in all_cats:
        cnt = category_counts.get(cat, 0)
        tgt = targets.get(cat, 0)
        deficit = max(0, tgt - cnt)
        if deficit > 0:
            deficit_cats.append(cat)
        category_balance.append({
            "category": cat,
            "count": cnt,
            "target": tgt,
            "deficit": deficit,
        })

    # Actionable recommendations
    suggestions: List[str] = []
    if scored_count == 0:
        suggestions.append(
            f"Add a few items to your closet to measure how closely they match {resolved_sub}."
        )
    else:
        if missing_hexes:
            sample = ", ".join(missing_hexes[:3])
            target_cat = deficit_cats[0] if deficit_cats else "Tops or Outerwear"
            suggestions.append(
                f"Missing {len(missing_hexes)} of {len(palette['rec'])} {resolved_sub} swatch tones ({sample}). Adding a piece in {target_cat} near those shades will boost cohesion."
            )
        if deficit_cats:
            suggestions.append(
                f"Category gaps vs. a starter capsule: {', '.join(deficit_cats)}."
            )
        if distribution["Avoid"] > 0:
            suggestions.append(
                f"{distribution['Avoid']} item(s) sit close to your 'limit' shades — wear them away from your face (bottoms or footwear) or layer with a top in your palette."
            )
        if scored_count >= 4 and neutral_ratio < 0.25:
            suggestions.append(
                "Your closet leans accent-heavy; adding 1–2 neutral anchor pieces can make mixing outfits easier."
            )
        if not suggestions:
            suggestions.append(
                f"Strong balance — your closet covers the {resolved_sub} palette and core categories well."
            )

    return {
        "season": palette["family"],
        "sub_season": resolved_sub,
        "best_metals": palette["metals"],
        "total_items": scored_count,
        "average_harmony_score": avg_score,
        "neutral_ratio": neutral_ratio,
        "distribution": distribution,
        "palette_coverage": palette_coverage,
        "missing_palette_hexes": missing_hexes,
        "category_balance": category_balance,
        "item_scores": scored_items,
        "suggestions": suggestions,
    }
