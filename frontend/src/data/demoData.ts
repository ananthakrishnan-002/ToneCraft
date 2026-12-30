import {
  ClosetItem,
  GenderSuggestion,
  Outfit,
  RackItem,
  Season,
  SeasonProfile,
  TimelineItem,
  TripPlan,
  UserProfile,
} from '../types';

// Editorial & studio photography assets used across public and dashboard views
export const STUDIO_IMAGES = {
  heroEditorial:
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
  womenPortrait:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
  menPortrait:
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
  tryOnWomenModel:
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
  tryOnMenModel:
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80',
  closetShowcase:
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
};

// 4 editorial looks shown on Login/Register when "Women" is selected
export const WOMENS_LOOKBOOK_GALLERY = [
  {
    id: 'w-look-1',
    title: 'Soft Autumn Tailoring',
    caption: 'Warm camel blazer & cream silk camisole',
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'w-look-2',
    title: 'Muted Violet Evening',
    caption: 'Draped satin midi in dusty lavender',
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'w-look-3',
    title: 'Warm Ivory Resort',
    caption: 'Linen co-ord set for sunlit travel',
    imageUrl:
      'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'w-look-4',
    title: 'Espresso Knit Capsule',
    caption: 'Fine merino knit & tailored trousers',
    imageUrl:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80',
  },
];

// 5 curated menswear looks shown on Login/Register when "Men" is selected
export const MENS_LOOKBOOK_GALLERY = [
  {
    id: 'm-look-1',
    title: 'Oatmeal Linen Overshirt',
    caption: 'Warm neutral layering for daily wear',
    imageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'm-look-2',
    title: 'Deep Olive Smart Casual',
    caption: 'Structured overshirt & pleated chinos',
    imageUrl:
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'm-look-3',
    title: 'Espresso Wool Topcoat',
    caption: 'High-harmony Autumn outerwear',
    imageUrl:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'm-look-4',
    title: 'Charcoal & Ecru Suiting',
    caption: 'Refined evening tailoring without harsh contrast',
    imageUrl:
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'm-look-5',
    title: 'Terracotta Knit Polo',
    caption: 'Warm earthy undertone accent piece',
    imageUrl:
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
  },
];

// Complete 4-Season Color Profiles
export const SEASON_PROFILES: Record<Season, SeasonProfile> = {
  Spring: {
    season: 'Spring',
    subSeason: 'Warm Spring',
    undertone: 'Warm',
    contrast: 'Medium',
    description:
      'Warm, sunlit, and clear. Spring coloring comes alive in fresh coral, golden honey, warm ivory, and lively aqua rather than heavy darks.',
    recommendedColors: [
      { name: 'Warm Ivory', hex: '#F8F3E6', role: 'Base Neutral' },
      { name: 'Apricot Glow', hex: '#F6B27A', role: 'Face Framer' },
      { name: 'Tomato Coral', hex: '#F26B5B', role: 'Statement' },
      { name: 'Golden Honey', hex: '#E6B33D', role: 'Warm Accent' },
      { name: 'Fresh Sage', hex: '#88B87E', role: 'Daywear' },
      { name: 'Warm Aqua', hex: '#4CB5AB', role: 'Pop Color' },
      { name: 'Light Camel', hex: '#C99E67', role: 'Tailoring' },
      { name: 'Warm Navy', hex: '#2F4562', role: 'Dark Anchor' },
    ],
    avoidColors: [
      { name: 'Stark Black', hex: '#111111', avoid: true },
      { name: 'Icy Grey', hex: '#C7CDD4', avoid: true },
      { name: 'Cool Magenta', hex: '#B8296B', avoid: true },
      { name: 'Charcoal Ash', hex: '#4A4E54', avoid: true },
    ],
    metals: ['Brushed Yellow Gold', 'Champagne Gold', 'Warm Rose Gold'],
    stylingTips: [
      'Swap pure optic white for warm ivory or cream near your face.',
      'Pair camel tailoring with coral or warm aqua tops for balanced clarity.',
      'Use warm navy instead of jet black for formal trousers and blazers.',
    ],
  },
  Summer: {
    season: 'Summer',
    subSeason: 'Soft Summer',
    undertone: 'Cool',
    contrast: 'Low',
    description:
      'Cool, gentle, and softly blended. Summer shines in dusty rose, slate blue, soft lavender, and powdery neutrals without harsh saturation.',
    recommendedColors: [
      { name: 'Soft Alabaster', hex: '#F2F0F4', role: 'Base Neutral' },
      { name: 'Dusty Rose', hex: '#C996A1', role: 'Face Framer' },
      { name: 'Muted Lavender', hex: '#9D8EC7', role: 'Signature' },
      { name: 'Slate Blue', hex: '#637FA3', role: 'Tailoring' },
      { name: 'Smoky Teal', hex: '#548285', role: 'Accent' },
      { name: 'Dove Grey', hex: '#9FA4AE', role: 'Soft Neutral' },
      { name: 'Plum Berry', hex: '#7A5472', role: 'Evening' },
      { name: 'Soft Navy', hex: '#3B4A66', role: 'Dark Anchor' },
    ],
    avoidColors: [
      { name: 'Burnt Orange', hex: '#CC5500', avoid: true },
      { name: 'Mustard Yellow', hex: '#D4A017', avoid: true },
      { name: 'Neon Lime', hex: '#9EE038', avoid: true },
      { name: 'Jet Black', hex: '#0F0F12', avoid: true },
    ],
    metals: ['Brushed Silver', 'Platinum', 'White Gold'],
    stylingTips: [
      'Choose tone-on-tone monochromatic outfits for effortless elegance.',
      'Soft charcoal and dusty navy ground outfits better than harsh black.',
      'Matte fabrics like washed linen, cashmere, and brushed cotton flatter soft chroma.',
    ],
  },
  Autumn: {
    season: 'Autumn',
    subSeason: 'Soft Autumn',
    undertone: 'Warm',
    contrast: 'Medium',
    description:
      'Rich, earthy, and grounded. Autumn glows in warm terracotta, olive moss, roasted espresso, and muted violet-plum depth.',
    recommendedColors: [
      { name: 'Warm Cream', hex: '#F3ECE0', role: 'Base Neutral' },
      { name: 'Toasted Camel', hex: '#B98E62', role: 'Tailoring' },
      { name: 'Terracotta Rust', hex: '#B55B3A', role: 'Signature' },
      { name: 'Olive Moss', hex: '#6D7A47', role: 'Everyday' },
      { name: 'Muted Violet', hex: '#8570B5', role: 'Accent' },
      { name: 'Ochre Gold', hex: '#C79338', role: 'Warmth' },
      { name: 'Deep Teal', hex: '#2D5E60', role: 'Rich Pop' },
      { name: 'Roasted Espresso', hex: '#4A3224', role: 'Dark Anchor' },
    ],
    avoidColors: [
      { name: 'Icy Pastel Pink', hex: '#F5C6DC', avoid: true },
      { name: 'Electric Blue', hex: '#1E5BFF', avoid: true },
      { name: 'Stark Optic White', hex: '#FFFFFF', avoid: true },
      { name: 'Cool Silver Grey', hex: '#B8BFC9', avoid: true },
    ],
    metals: ['Antique Gold', 'Warm Brass', 'Bronze'],
    stylingTips: [
      'Anchor outfits with espresso brown, olive, or camel instead of cool grey.',
      'Layer rich textures—suede, ribbed merino, raw silk, and structured twill.',
      'Pair terracotta or ochre knits with warm cream trousers for instant polish.',
    ],
  },
  Winter: {
    season: 'Winter',
    subSeason: 'Cool Winter',
    undertone: 'Cool',
    contrast: 'High',
    description:
      'Crisp, high-contrast, and vivid. Winter commands true black, optic white, royal cobalt, emerald, and deep burgundy with precision.',
    recommendedColors: [
      { name: 'Optic White', hex: '#FAFAFA', role: 'Crisp Base' },
      { name: 'Obsidian Black', hex: '#1B1B1F', role: 'Dark Anchor' },
      { name: 'Royal Cobalt', hex: '#234FA3', role: 'Signature' },
      { name: 'Emerald Pine', hex: '#176B53', role: 'Jewel Tone' },
      { name: 'Crimson Berry', hex: '#A81D46', role: 'Statement' },
      { name: 'Icy Lavender', hex: '#D9D2F0', role: 'Light Accent' },
      { name: 'Midnight Navy', hex: '#182848', role: 'Suiting' },
      { name: 'Cool Charcoal', hex: '#393D47', role: 'Neutral' },
    ],
    avoidColors: [
      { name: 'Warm Beige', hex: '#D8C3A5', avoid: true },
      { name: 'Pumpkin Orange', hex: '#D96B27', avoid: true },
      { name: 'Golden Mustard', hex: '#C99A2E', avoid: true },
      { name: 'Earthy Olive', hex: '#6B7042', avoid: true },
    ],
    metals: ['Polished Silver', 'White Gold', 'Rhodium'],
    stylingTips: [
      'Lean into sharp light-dark contrast—crisp white paired with midnight navy or black.',
      'Choose saturated jewel tones over dusty or muddy earth shades.',
      'Sleek finishes like poplin cotton, fine wool, and satin sharpen your look.',
    ],
  },
};

// Default demo profiles for Women and Men
export const DEFAULT_WOMEN_USER: UserProfile = {
  id: 'demo-user-women',
  name: 'Elena Vance',
  email: 'elena.vance@tonecraft.studio',
  gender: 'women',
  season: 'Autumn',
  subSeason: 'Soft Autumn',
  undertone: 'Warm',
  skinDepth: 3,
  avatarUrl: STUDIO_IMAGES.womenPortrait,
  styleArchetypes: ['Editorial Minimalist', 'Warm Tailored', 'Capsule Chic'],
};

export const DEFAULT_MEN_USER: UserProfile = {
  id: 'demo-user-men',
  name: 'Julian Mercer',
  email: 'julian.mercer@tonecraft.studio',
  gender: 'men',
  season: 'Autumn',
  subSeason: 'Soft Autumn',
  undertone: 'Warm',
  skinDepth: 3,
  avatarUrl: STUDIO_IMAGES.menPortrait,
  styleArchetypes: ['Modern Tailored', 'Smart Casual', 'Earthy Minimalist'],
};

// Initial Virtual Closet garments
export const INITIAL_CLOSET_ITEMS: ClosetItem[] = [
  {
    id: 'closet-1',
    name: 'Toasted Camel Wool Blazer',
    category: 'Outerwear',
    colorName: 'Toasted Camel',
    colorHex: '#B98E62',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80',
    gender: 'unisex',
    wearCount: 14,
    notes: 'Structured single-breasted blazer that pairs with ivory and espresso.',
  },
  {
    id: 'closet-2',
    name: 'Warm Ivory Silk Blouse',
    category: 'Tops',
    colorName: 'Warm Ivory',
    colorHex: '#F3ECE0',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80',
    gender: 'women',
    wearCount: 11,
    notes: 'Soft drape for high-harmony layering under blazers.',
  },
  {
    id: 'closet-3',
    name: 'Espresso Pleated Trousers',
    category: 'Bottoms',
    colorName: 'Roasted Espresso',
    colorHex: '#4A3224',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=80',
    gender: 'unisex',
    wearCount: 16,
    notes: 'Tailored full-length trousers with warm depth.',
  },
  {
    id: 'closet-4',
    name: 'Muted Violet Satin Midi Dress',
    category: 'Dresses',
    colorName: 'Muted Violet',
    colorHex: '#8570B5',
    season: 'Autumn',
    occasion: 'Party',
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80',
    gender: 'women',
    wearCount: 6,
    notes: 'Signature ToneCraft evening silhouette.',
  },
  {
    id: 'closet-5',
    name: 'Olive Moss Field Overshirt',
    category: 'Outerwear',
    colorName: 'Olive Moss',
    colorHex: '#6D7A47',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=700&q=80',
    gender: 'men',
    wearCount: 13,
    notes: 'Brushed cotton twill overshirt for everyday layering.',
  },
  {
    id: 'closet-6',
    name: 'Terracotta Merino Crewneck',
    category: 'Tops',
    colorName: 'Terracotta Rust',
    colorHex: '#B55B3A',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80',
    gender: 'unisex',
    wearCount: 9,
    notes: 'Lightweight fine knit for transitional weather.',
  },
  {
    id: 'closet-7',
    name: 'Cognac Leather Penny Loafers',
    category: 'Shoes',
    colorName: 'Cognac Tan',
    colorHex: '#8E5230',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=700&q=80',
    gender: 'unisex',
    wearCount: 19,
    notes: 'Versatile warm leather footwear.',
  },
  {
    id: 'closet-8',
    name: 'Brushed Gold Sculpted Hoops & Belt',
    category: 'Accessories',
    colorName: 'Antique Gold',
    colorHex: '#C79338',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=80',
    gender: 'unisex',
    wearCount: 15,
    notes: 'Warm metallic finish aligned with Autumn undertones.',
  },
];

// Women's Outfit Rack (separate state from Men's Rack)
export const INITIAL_WOMENS_RACK: RackItem[] = [
  {
    id: 'wrack-1',
    name: 'Toasted Camel Wool Blazer',
    category: 'Outerwear',
    colorName: 'Toasted Camel',
    colorHex: '#B98E62',
    imageUrl:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80',
    gender: 'women',
    picked: true,
    source: 'closet',
    notes: 'Core office layering piece',
  },
  {
    id: 'wrack-2',
    name: 'Muted Violet Satin Midi Dress',
    category: 'Dresses',
    colorName: 'Muted Violet',
    colorHex: '#8570B5',
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80',
    gender: 'women',
    picked: true,
    source: 'closet',
    notes: 'Ready for dinner & gallery events',
  },
  {
    id: 'wrack-3',
    name: 'Warm Ivory Silk Blouse',
    category: 'Tops',
    colorName: 'Warm Ivory',
    colorHex: '#F3ECE0',
    imageUrl:
      'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80',
    gender: 'women',
    picked: false,
    source: 'closet',
  },
];

// Men's Outfit Rack — strictly menswear (zero dresses or women's blouses)
export const INITIAL_MENS_RACK: RackItem[] = [
  {
    id: 'mrack-1',
    name: 'Olive Moss Field Overshirt',
    category: 'Outerwear',
    colorName: 'Olive Moss',
    colorHex: '#6D7A47',
    imageUrl:
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=700&q=80',
    gender: 'men',
    picked: true,
    source: 'closet',
    notes: 'Everyday smart-casual overshirt',
  },
  {
    id: 'mrack-2',
    name: 'Terracotta Merino Knit Polo',
    category: 'Tops',
    colorName: 'Terracotta Rust',
    colorHex: '#B55B3A',
    imageUrl:
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80',
    gender: 'men',
    picked: true,
    source: 'curated',
    notes: 'Warm undertone knitwear for dinners & meetings',
  },
  {
    id: 'mrack-3',
    name: 'Espresso Tailored Wool Trousers',
    category: 'Bottoms',
    colorName: 'Roasted Espresso',
    colorHex: '#4A3224',
    imageUrl:
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=700&q=80',
    gender: 'men',
    picked: false,
    source: 'closet',
  },
];

// Curated Suggestions across 2 Women's Pages and 2 Men's Pages
export const GENDER_SUGGESTIONS: GenderSuggestion[] = [
  // 1. Women's Daily Edit
  {
    id: 'sug-w-daily-1',
    title: 'Camel & Ivory Studio Set',
    subtitle: 'Relaxed tailoring for weekday creative sessions',
    pageKey: 'women-daily-edit',
    gender: 'women',
    category: 'Outerwear',
    colorName: 'Toasted Camel',
    colorHex: '#B98E62',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Warm camel softens sharp lapels while brightening golden undertones.',
    matchScore: 96,
  },
  {
    id: 'sug-w-daily-2',
    title: 'Oatmeal Ribbed Knit & Pleats',
    subtitle: 'Effortless daytime tonal layering',
    pageKey: 'women-daily-edit',
    gender: 'women',
    category: 'Tops',
    colorName: 'Warm Ivory',
    colorHex: '#F3ECE0',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Low-contrast cream-on-taupe keeps focus on facial features.',
    matchScore: 94,
  },
  {
    id: 'sug-w-daily-3',
    title: 'Terracotta Linen Trench',
    subtitle: 'Lightweight outer layer for crisp mornings',
    pageKey: 'women-daily-edit',
    gender: 'women',
    category: 'Outerwear',
    colorName: 'Terracotta Rust',
    colorHex: '#B55B3A',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Earthy rust brings instant warmth over neutral denim or ivory trousers.',
    matchScore: 93,
  },

  // 2. Women's Dresses & Evening
  {
    id: 'sug-w-occ-1',
    title: 'Muted Violet Draped Slip Dress',
    subtitle: 'Signature evening silhouette in soft lavender-plum',
    pageKey: 'women-occasion-edit',
    gender: 'women',
    category: 'Dresses',
    colorName: 'Muted Violet',
    colorHex: '#8570B5',
    season: 'Autumn',
    occasion: 'Party',
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Dusty violet flatters without overpowering soft chroma.',
    matchScore: 97,
  },
  {
    id: 'sug-w-occ-2',
    title: 'Champagne Silk Column Dress',
    subtitle: 'Luminous warm metallic sheen for formal dinners',
    pageKey: 'women-occasion-edit',
    gender: 'women',
    category: 'Dresses',
    colorName: 'Ochre Gold',
    colorHex: '#C79338',
    season: 'Spring',
    occasion: 'Party',
    imageUrl:
      'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Warm champagne reflects golden light onto the collarbone.',
    matchScore: 95,
  },
  {
    id: 'sug-w-occ-3',
    title: 'Deep Teal Wrap Midi Dress',
    subtitle: 'Jewel-adjacent warmth for gallery openings',
    pageKey: 'women-occasion-edit',
    gender: 'women',
    category: 'Dresses',
    colorName: 'Deep Teal',
    colorHex: '#2D5E60',
    season: 'Autumn',
    occasion: 'Party',
    imageUrl:
      'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Balanced blue-green undertone bridges warm and neutral complexions.',
    matchScore: 92,
  },

  // 3. Men's Daily Edit
  {
    id: 'sug-m-daily-1',
    title: 'Olive Moss Twill Overshirt',
    subtitle: 'Structured everyday layer over warm ecru tee',
    pageKey: 'men-daily-edit',
    gender: 'men',
    category: 'Outerwear',
    colorName: 'Olive Moss',
    colorHex: '#6D7A47',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Earthy olive anchors casual outfits far better than stark black.',
    matchScore: 96,
  },
  {
    id: 'sug-m-daily-2',
    title: 'Oatmeal Linen Resort Shirt',
    subtitle: 'Breathable warm neutral for daytime smart-casual',
    pageKey: 'men-daily-edit',
    gender: 'men',
    category: 'Tops',
    colorName: 'Warm Cream',
    colorHex: '#F3ECE0',
    season: 'Spring',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Unbleached linen texture harmonizes naturally with warm skin tones.',
    matchScore: 94,
  },
  {
    id: 'sug-m-daily-3',
    title: 'Terracotta Fine-Knit Polo',
    subtitle: 'Elevated knitwear with subtle retro collar',
    pageKey: 'men-daily-edit',
    gender: 'men',
    category: 'Tops',
    colorName: 'Terracotta Rust',
    colorHex: '#B55B3A',
    season: 'Autumn',
    occasion: 'Casual',
    imageUrl:
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Rich terracotta adds color near the face without high-gloss shine.',
    matchScore: 95,
  },

  // 4. Men's Formal & Travel
  {
    id: 'sug-m-form-1',
    title: 'Espresso Unstructured Blazer',
    subtitle: 'Soft-shoulder tailoring for executive & evening wear',
    pageKey: 'men-formal-edit',
    gender: 'men',
    category: 'Outerwear',
    colorName: 'Roasted Espresso',
    colorHex: '#4A3224',
    season: 'Autumn',
    occasion: 'Office',
    imageUrl:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Deep espresso delivers formal authority with warmer harmony than charcoal.',
    matchScore: 97,
  },
  {
    id: 'sug-m-form-2',
    title: 'Warm Navy & Sand Travel Suit',
    subtitle: 'Crease-resistant tailoring for flights and conferences',
    pageKey: 'men-formal-edit',
    gender: 'men',
    category: 'Bottoms',
    colorName: 'Warm Navy',
    colorHex: '#2F4562',
    season: 'Spring',
    occasion: 'Travel',
    imageUrl:
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Pairs effortlessly with cream shirts and cognac loafers.',
    matchScore: 95,
  },
  {
    id: 'sug-m-form-3',
    title: 'Cognac Suede Loafers & Weekender',
    subtitle: 'Coordinated leather accessories for seamless transit',
    pageKey: 'men-formal-edit',
    gender: 'men',
    category: 'Shoes',
    colorName: 'Cognac Tan',
    colorHex: '#8E5230',
    season: 'Autumn',
    occasion: 'Travel',
    imageUrl:
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    stylingNote: 'Matching belt and loafer tones pulls capsule travel outfits together.',
    matchScore: 93,
  },
];

// Multi-piece outfit combinations
export const INITIAL_OUTFITS: Outfit[] = [
  {
    id: 'outfit-1',
    name: 'Warm Atelier Executive',
    occasion: 'Office',
    season: 'Autumn',
    gender: 'unisex',
    items: [
      'Toasted Camel Wool Blazer',
      'Warm Ivory Silk Blouse',
      'Espresso Pleated Trousers',
      'Cognac Leather Penny Loafers',
    ],
    paletteHexes: ['#B98E62', '#F3ECE0', '#4A3224', '#8E5230'],
    harmonyScore: 96,
    saved: true,
    previewImageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80',
    note: 'Balanced light-to-dark warm progression ideal for presentations.',
  },
  {
    id: 'outfit-2',
    name: 'Gallery Evening Edit',
    occasion: 'Party',
    season: 'Autumn',
    gender: 'women',
    items: [
      'Muted Violet Satin Midi Dress',
      'Toasted Camel Wool Blazer',
      'Brushed Gold Sculpted Hoops & Belt',
    ],
    paletteHexes: ['#8570B5', '#B98E62', '#C79338'],
    harmonyScore: 94,
    saved: true,
    previewImageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
    note: 'Drape the camel blazer over shoulders for cool evening venues.',
  },
  {
    id: 'outfit-3',
    name: 'Weekend Olive & Terracotta',
    occasion: 'Casual',
    season: 'Autumn',
    gender: 'men',
    items: [
      'Olive Moss Field Overshirt',
      'Terracotta Merino Crewneck',
      'Espresso Pleated Trousers',
      'Cognac Leather Penny Loafers',
    ],
    paletteHexes: ['#6D7A47', '#B55B3A', '#4A3224', '#8E5230'],
    harmonyScore: 95,
    saved: false,
    previewImageUrl:
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=800&q=80',
    note: 'Complementary earth tones with rich fabric contrast.',
  },
  {
    id: 'outfit-4',
    name: 'Milan Transit Capsule',
    occasion: 'Travel',
    season: 'Spring',
    gender: 'unisex',
    items: [
      'Toasted Camel Wool Blazer',
      'Terracotta Merino Crewneck',
      'Espresso Pleated Trousers',
      'Cognac Leather Penny Loafers',
    ],
    paletteHexes: ['#B98E62', '#B55B3A', '#4A3224', '#8E5230'],
    harmonyScore: 92,
    saved: true,
    previewImageUrl:
      'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=800&q=80',
    note: 'Every piece mixes and matches across 3 days of travel.',
  },
];

// Sample Trip Plans for Trip Planner
export const INITIAL_TRIPS: TripPlan[] = [
  {
    id: 'trip-1',
    destination: 'Florence, Italy',
    startDate: '2026-10-18',
    endDate: '2026-10-23',
    climate: 'Crisp Autumn (14°C – 21°C)',
    activities: ['Gallery Walks', 'Client Dinner', 'Day Excursions'],
    items: [
      {
        id: 'titem-1',
        name: 'Toasted Camel Wool Blazer',
        category: 'Outerwear',
        colorHex: '#B98E62',
        packed: true,
      },
      {
        id: 'titem-2',
        name: 'Warm Ivory Silk Blouse',
        category: 'Tops',
        colorHex: '#F3ECE0',
        packed: true,
      },
      {
        id: 'titem-3',
        name: 'Espresso Pleated Trousers',
        category: 'Bottoms',
        colorHex: '#4A3224',
        packed: false,
      },
      {
        id: 'titem-4',
        name: 'Cognac Leather Penny Loafers',
        category: 'Shoes',
        colorHex: '#8E5230',
        packed: false,
      },
    ],
  },
  {
    id: 'trip-2',
    destination: 'Kyoto, Japan',
    startDate: '2026-11-04',
    endDate: '2026-11-10',
    climate: 'Cool Foliage Season (11°C – 18°C)',
    activities: ['Temple Visits', 'Architecture Tour', 'Tea Ceremony'],
    items: [
      {
        id: 'titem-5',
        name: 'Olive Moss Field Overshirt',
        category: 'Outerwear',
        colorHex: '#6D7A47',
        packed: true,
      },
      {
        id: 'titem-6',
        name: 'Terracotta Merino Crewneck',
        category: 'Tops',
        colorHex: '#B55B3A',
        packed: false,
      },
    ],
  },
];

// Chronological Activity Timeline
export const INITIAL_TIMELINE: TimelineItem[] = [
  {
    id: 'time-1',
    type: 'analysis',
    title: 'Seasonal Portrait Analysis Completed',
    description: 'Identified Soft Autumn undertone with medium contrast (94% confidence).',
    date: '2026-12-09',
    badge: 'Soft Autumn',
    accentHex: '#8570B5',
  },
  {
    id: 'time-2',
    type: 'outfit',
    title: 'Saved "Warm Atelier Executive" Look',
    description: '4-piece capsule combination scored 96% color harmony.',
    date: '2026-12-06',
    badge: '96% Match',
    accentHex: '#B98E62',
  },
  {
    id: 'time-3',
    type: 'closet',
    title: 'Added Terracotta Merino Crewneck',
    description: 'Synced with Virtual Closet and paired with 5 existing bottoms.',
    date: '2026-12-02',
    badge: 'Closet +1',
    accentHex: '#B55B3A',
  },
  {
    id: 'time-4',
    type: 'trip',
    title: 'Created Florence Capsule Packing List',
    description: 'Curated 4 mix-and-match garments for 5 days of autumn weather.',
    date: '2026-11-26',
    badge: 'Trip Plan',
    accentHex: '#6D7A47',
  },
];

// Simple Analytics datasets rendered via clean CSS bars in AnalyticsPage
export const MONTHLY_ACTIVITY_STATS = [
  { month: 'Jul', scans: 4, outfits: 7 },
  { month: 'Aug', scans: 6, outfits: 10 },
  { month: 'Sep', scans: 5, outfits: 12 },
  { month: 'Oct', scans: 8, outfits: 15 },
  { month: 'Nov', scans: 7, outfits: 18 },
  { month: 'Dec', scans: 9, outfits: 21 },
];

export const MOST_WORN_COLORS = [
  { name: 'Roasted Espresso', hex: '#4A3224', wears: 35 },
  { name: 'Toasted Camel', hex: '#B98E62', wears: 29 },
  { name: 'Warm Ivory', hex: '#E9E1D5', wears: 26 },
  { name: 'Olive Moss', hex: '#6D7A47', wears: 22 },
  { name: 'Muted Violet', hex: '#8570B5', wears: 18 },
  { name: 'Terracotta Rust', hex: '#B55B3A', wears: 15 },
];
