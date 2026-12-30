from typing import Any, Dict, Optional


SEASON_EYEWEAR_PALETTE: Dict[str, Dict[str, Any]] = {
    "warm": {
        "frame_materials": ["Warm Tortoiseshell", "Brushed Gold", "Bronze", "Olive Acetate"],
        "lens_tints": [
            {"name": "Amber Brown", "hex": "#6B4423"},
            {"name": "Classic G-15 Green", "hex": "#2E3B32"},
            {"name": "Warm Sepia Gradient", "hex": "#8C6239"},
        ],
        "reason": "Warm skin undertones generally harmonize with golden metals, tortoiseshell, and brown/green lenses.",
    },
    "cool": {
        "frame_materials": ["Matte Black", "Gunmetal", "Brushed Silver", "Crystal Grey Acetate"],
        "lens_tints": [
            {"name": "Smoke Grey", "hex": "#4A4E54"},
            {"name": "Cool Slate Tint", "hex": "#3B4252"},
            {"name": "Silver Mirror", "hex": "#9AA0A6"},
        ],
        "reason": "Cool undertones typically look sharpest against silver/gunmetal hardware and neutral grey lenses.",
    },
}

FACE_SHAPE_CATALOG: Dict[str, Dict[str, Any]] = {
    "oval": {
        "summary": "Balanced proportions with gently rounded jawline and forehead.",
        "sunglasses": [
            {
                "id": "wayfarer",
                "title": "Classic Wayfarer",
                "image_url": "/eyewear/wayfarer.webp",
                "reason": "Maintains natural facial symmetry while adding crisp brow-line structure.",
            },
            {
                "id": "aviator",
                "title": "Teardrop Aviator",
                "image_url": "/eyewear/aviator.webp",
                "reason": "Follows the natural curve of the cheekbones without overwhelming the mid-face.",
            },
            {
                "id": "browline",
                "title": "Clubmaster Browline",
                "image_url": "/eyewear/clubmaster.webp",
                "reason": "Highlights the upper brow line for a tailored, editorial look.",
            },
        ],
        "haircuts": [
            {
                "id": "textured-quiff",
                "title": "Textured Quiff + Mid Taper",
                "beard": "Light Stubble or Short Boxed Beard",
                "barber_note": "Ask for a mid taper fade on the sides with 2.5-3 inches of scissor-textured volume on top.",
                "image_url": "/haircuts/textured-quiff.webp",
                "reason": "Balanced ratios let you wear upward volume without elongating the face.",
            },
            {
                "id": "classic-side-part",
                "title": "Modern Side Part",
                "beard": "Clean Shaven or Neat Stubble",
                "barber_note": "Scissor-cut taper on back and sides with a natural, soft part.",
                "image_url": "/haircuts/side-part.webp",
                "reason": "Enhances natural symmetry for smart-casual and formal outfits.",
            },
        ],
    },
    "round": {
        "summary": "Soft, curved jawline with similar face length and cheekbone width.",
        "sunglasses": [
            {
                "id": "rectangular",
                "title": "Structured Rectangular",
                "image_url": "/eyewear/rectangular.webp",
                "reason": "Sharp horizontal and vertical angles add definition and make the face appear longer.",
            },
            {
                "id": "wayfarer",
                "title": "Angular Wayfarer",
                "image_url": "/eyewear/wayfarer.webp",
                "reason": "Crisp corners contrast against softer cheek and jaw curves.",
            },
            {
                "id": "geometric",
                "title": "Geometric Square",
                "image_url": "/eyewear/geometric.webp",
                "reason": "Bold brow bar creates strong upper-face structure.",
            },
        ],
        "haircuts": [
            {
                "id": "high-fade-quiff",
                "title": "High Fade + Voluminous Quiff",
                "beard": "Angular Short Beard (sharper chin lines)",
                "barber_note": "Keep sides tight (high skin/0.5 fade) and leave height on top to elongate the silhouette.",
                "image_url": "/haircuts/high-fade-quiff.webp",
                "reason": "Tight sides and vertical height create an elongating, sharper profile.",
            },
            {
                "id": "textured-crop-height",
                "title": "Textured Crop with Lift",
                "beard": "Defined Jawline Stubble",
                "barber_note": "Low-to-mid fade with choppy vertical texture styled upward at the front.",
                "image_url": "/haircuts/textured-crop.webp",
                "reason": "Adds structured angles without adding width at the temples.",
            },
        ],
    },
    "square": {
        "summary": "Strong, angular jawline and broad forehead of similar width.",
        "sunglasses": [
            {
                "id": "aviator",
                "title": "Classic Aviator",
                "image_url": "/eyewear/aviator.webp",
                "reason": "Curved teardrop lenses soften a strong, angular jawline.",
            },
            {
                "id": "round-metal",
                "title": "Round Wireframe",
                "image_url": "/eyewear/round-metal.webp",
                "reason": "Circular rims contrast cleanly with sharp jaw corners.",
            },
            {
                "id": "oval-frame",
                "title": "Soft Oval Acetate",
                "image_url": "/eyewear/oval.webp",
                "reason": "Rounded edges balance prominent cheekbones and jaw angles.",
            },
        ],
        "haircuts": [
            {
                "id": "textured-fringe",
                "title": "Textured Fringe + Tapered Sides",
                "beard": "Short Rounded Beard",
                "barber_note": "Keep natural scissor texture on the sides and a soft, slightly forward fringe.",
                "image_url": "/haircuts/textured-fringe.webp",
                "reason": "Softens sharp forehead and jaw corners while keeping a modern silhouette.",
            },
            {
                "id": "side-swept-crop",
                "title": "Side-Swept Scissor Crop",
                "beard": "Even 3mm Designer Stubble",
                "barber_note": "All-over scissor cut with tapered neckline; avoid harsh high box fades.",
                "image_url": "/haircuts/side-swept.webp",
                "reason": "Natural movement complements strong bone structure without looking boxy.",
            },
        ],
    },
    "oblong": {
        "summary": "Face length noticeably greater than cheekbone width with straight cheek lines.",
        "sunglasses": [
            {
                "id": "oversized-aviator",
                "title": "Wide Navigator / Aviator",
                "image_url": "/eyewear/aviator.webp",
                "reason": "Taller lens height breaks up vertical length and adds horizontal balance.",
            },
            {
                "id": "wayfarer",
                "title": "Full-Rim Wayfarer",
                "image_url": "/eyewear/wayfarer.webp",
                "reason": "Strong horizontal brow line widens the mid-face visually.",
            },
        ],
        "haircuts": [
            {
                "id": "side-swept-fringe",
                "title": "Side-Swept Fringe (Low Volume)",
                "beard": "Fuller Sides, Shorter Chin",
                "barber_note": "Leave length on the sides (scissor taper) and sweep the front across the forehead.",
                "image_url": "/haircuts/side-swept.webp",
                "reason": "Reduces apparent forehead height and adds width at the sides.",
            },
            {
                "id": "classic-scissor-crop",
                "title": "Medium Scissor Crop",
                "beard": "Full Boxed Beard (trimmed short under chin)",
                "barber_note": "Avoid high fades or tall pompadours; keep balanced fullness at the temples.",
                "image_url": "/haircuts/textured-crop.webp",
                "reason": "Keeps proportions grounded and balanced.",
            },
        ],
    },
    "heart": {
        "summary": "Wider forehead and cheekbones tapering down to a narrower, pointed chin.",
        "sunglasses": [
            {
                "id": "round-metal",
                "title": "Light Round Wireframe",
                "image_url": "/eyewear/round-metal.webp",
                "reason": "Thin metal rims avoid adding extra visual weight to the upper face.",
            },
            {
                "id": "aviator",
                "title": "Slim Aviator",
                "image_url": "/eyewear/aviator.webp",
                "reason": "Lower lens taper mirrors and softens a narrower chin.",
            },
        ],
        "haircuts": [
            {
                "id": "medium-side-part",
                "title": "Medium Side Part + Fuller Jaw Beard",
                "beard": "Fuller Chin & Jawline Beard",
                "barber_note": "Keep medium length on top swept softly to the side; avoid ultra-short sides.",
                "image_url": "/haircuts/side-part.webp",
                "reason": "Softens temple width while a fuller beard adds balanced structure to the lower face.",
            },
            {
                "id": "textured-fringe",
                "title": "Soft Textured Fringe",
                "beard": "Medium Stubble / Beard",
                "barber_note": "Light layering across the forehead with a low taper.",
                "image_url": "/haircuts/textured-fringe.webp",
                "reason": "Minimizes forehead width for effortless balance.",
            },
        ],
    },
    "diamond": {
        "summary": "Prominent cheekbones with a narrower forehead and tapered chin.",
        "sunglasses": [
            {
                "id": "browline",
                "title": "Clubmaster Browline",
                "image_url": "/eyewear/clubmaster.webp",
                "reason": "Adds visual width along the brow to balance prominent cheekbones.",
            },
            {
                "id": "oval-frame",
                "title": "Curved Oval Frame",
                "image_url": "/eyewear/oval.webp",
                "reason": "Softens sharp cheekbone angles without extending past the temples.",
            },
        ],
        "haircuts": [
            {
                "id": "textured-fringe",
                "title": "Textured Fringe + Low Taper",
                "beard": "Light Stubble or Full Chin Beard",
                "barber_note": "Keep fringe fullness at the forehead and a clean low taper around the ears.",
                "image_url": "/haircuts/textured-fringe.webp",
                "reason": "Adds width across a narrower forehead and highlights strong cheekbones.",
            },
            {
                "id": "textured-quiff",
                "title": "Messy Textured Quiff",
                "beard": "Short Beard",
                "barber_note": "Loose, matte-finish volume on top with soft scissor-tapered sides.",
                "image_url": "/haircuts/textured-quiff.webp",
                "reason": "Creates balanced upper-face fullness.",
            },
        ],
    },
}


def _score_face_shapes(
    length_ratio: float,
    jaw_ratio: float,
    forehead_ratio: float,
    jaw_angle: float,
) -> Dict[str, float]:
    """
    Soft centroid/margin scoring for ambiguous MediaPipe captures (e.g., hair volume,
    camera tilt, or hairline offset on landmark 10).
    """
    cheek_dominance = max(0.0, 1.0 - max(jaw_ratio, forehead_ratio))
    jaw_taper = max(0.0, forehead_ratio - jaw_ratio)

    scores: Dict[str, float] = {
        "diamond": (
            (1.0 if jaw_ratio <= 0.82 else max(0.0, 1.0 - (jaw_ratio - 0.82) * 4.0)) * 0.35
            + (1.0 if forehead_ratio <= 0.89 else max(0.0, 1.0 - (forehead_ratio - 0.89) * 4.0)) * 0.25
            + (1.0 if jaw_angle <= 126.0 else max(0.0, 1.0 - (jaw_angle - 126.0) * 0.08)) * 0.20
            + min(0.20, cheek_dominance * 0.9 + jaw_taper * 0.4)
        ),
        "heart": (
            (1.0 if jaw_taper >= 0.11 else max(0.0, jaw_taper / 0.11)) * 0.55
            + (1.0 if jaw_angle < 118.0 else max(0.0, 1.0 - (jaw_angle - 118.0) * 0.08)) * 0.30
            + (1.0 if forehead_ratio >= 0.84 else 0.4) * 0.15
        ),
        "square": (
            (1.0 if jaw_ratio >= 0.83 else max(0.0, 1.0 - (0.83 - jaw_ratio) * 4.0)) * 0.40
            + (1.0 if abs(forehead_ratio - jaw_ratio) <= 0.07 else 0.3) * 0.25
            + (1.0 if jaw_angle >= 123.0 else 0.4) * 0.35
        ),
        "round": (
            (1.0 if length_ratio <= 1.24 else max(0.0, 1.0 - (length_ratio - 1.24) * 3.5)) * 0.50
            + (1.0 if jaw_angle >= 126.0 else 0.4) * 0.35
            + (1.0 if jaw_ratio >= 0.80 else 0.4) * 0.15
        ),
        "oblong": (
            (1.0 if length_ratio >= 1.44 else max(0.0, (length_ratio - 1.28) / 0.16)) * 0.65
            + (1.0 if jaw_ratio >= 0.78 else 0.25) * 0.35
        ),
        "oval": (
            (1.0 - min(1.0, abs(length_ratio - 1.35) * 2.5)) * 0.40
            + (1.0 - min(1.0, abs(jaw_ratio - 0.79) * 3.5)) * 0.35
            + (1.0 - min(1.0, abs(jaw_angle - 122.0) * 0.05)) * 0.25
        ),
    }
    return scores


def classify_face_shape(ratios: Dict[str, float]) -> tuple[str, float]:
    """
    Calibrated rule + cheekbone-dominance classifier for MediaPipe FaceLandmarker ratios.
    Evaluates diamond dominance before oblong fallback so tapered/cheekbone-prominent
    portraits are not misclassified as oval or oblong.
    """
    length_ratio = ratios.get("length_ratio", 1.32)
    jaw_ratio = ratios.get("jaw_ratio", 0.78)
    forehead_ratio = ratios.get("forehead_ratio", 0.84)
    jaw_angle = ratios.get("jaw_angle", 122.0)

    # 1. Heart: noticeably wider forehead than jaw with a sharper chin angle
    if forehead_ratio - jaw_ratio >= 0.11 and jaw_angle < 118.0:
        return "heart", 0.84

    # 2. Diamond: cheekbones dominate both forehead and jaw (tolerant to hair/angle)
    is_strict_diamond = forehead_ratio < 0.80 and jaw_ratio < 0.76
    is_prominent_diamond = (
        jaw_ratio <= 0.82
        and forehead_ratio <= 0.90
        and jaw_angle <= 126.5
        and length_ratio >= 1.25
    )
    if is_strict_diamond:
        return "diamond", 0.87
    if is_prominent_diamond:
        return "diamond", 0.83

    # 3. Round: shorter face with wide/soft jaw
    if length_ratio <= 1.24 and jaw_angle >= 126.0:
        return "round", 0.85

    # 4. Square: broad jaw & forehead with high jaw angle
    if (
        jaw_ratio >= 0.83
        and abs(forehead_ratio - jaw_ratio) <= 0.07
        and jaw_angle >= 123.0
    ):
        return "square", 0.84

    # 5. Oblong: genuinely long face without diamond jaw taper
    if length_ratio >= 1.46 and jaw_ratio >= 0.80:
        return "oblong", 0.84

    # 6. Margin-scored fallback for borderline portraits (prevents blind oval default)
    scores = _score_face_shapes(length_ratio, jaw_ratio, forehead_ratio, jaw_angle)
    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    best_shape, best_score = ranked[0]
    second_score = ranked[1][1] if len(ranked) > 1 else 0.0

    margin = max(0.0, best_score - second_score)
    confidence = round(min(0.88, max(0.72, 0.74 + margin * 0.45)), 2)
    return best_shape, confidence


def _resolve_undertone_group(sub_season: Optional[str], season: Optional[str]) -> str:
    tag = f"{sub_season or ''} {season or ''}".lower()
    if any(k in tag for k in ("spring", "autumn", "warm", "golden")):
        return "warm"
    return "cool"


def _resolve_frame_size(inter_iris_ratio: float) -> str:
    if inter_iris_ratio < 0.43:
        return "Narrow (48-50 mm lens)"
    if inter_iris_ratio > 0.48:
        return "Wide (54-56 mm lens)"
    return "Medium (51-53 mm lens)"


def build_unified_style_recommendations(
    ratios: Dict[str, float],
    sub_season: Optional[str] = None,
    season: Optional[str] = None,
    hair_texture: Optional[str] = None,
) -> Dict[str, Any]:
    face_shape, confidence = classify_face_shape(ratios)
    catalog = FACE_SHAPE_CATALOG[face_shape]
    undertone = _resolve_undertone_group(sub_season, season)
    palette = SEASON_EYEWEAR_PALETTE[undertone]
    frame_size = _resolve_frame_size(ratios.get("inter_iris_ratio", 0.45))

    return {
        "face_shape": face_shape,
        "confidence": confidence,
        "summary": catalog["summary"],
        "frame_size_hint": frame_size,
        "undertone_group": undertone,
        "season_palette": palette,
        "sunglasses": catalog["sunglasses"],
        "haircuts": catalog["haircuts"],
        "hair_texture": hair_texture or "straight/wavy",
    }
