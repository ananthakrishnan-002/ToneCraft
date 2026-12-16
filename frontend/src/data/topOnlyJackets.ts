export type JacketStyle =
  | 'blazer'
  | 'moto'
  | 'bomber'
  | 'overshirt'
  | 'denim'
  | 'trench'
  | 'cardigan';

export interface TopOnlyJacket {
  id: string;
  name: string;
  style: JacketStyle;
  gender: 'men' | 'women';
  colorName: string;
  colorHex: string;
  subSeason: string;
  imageUrl: string;
}

function darkenHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) - amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) - amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) - amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function lightenHex(hex: string, amount: number): string {
  return darkenHex(hex, -amount);
}

function buildTopOnlyJacketSvg(
  style: JacketStyle,
  baseHex: string,
  accentHex?: string
): string {
  const dark = darkenHex(baseHex, 28);
  const darker = darkenHex(baseHex, 48);
  const light = lightenHex(baseHex, 22);
  const hardware = accentHex || '#D4AF37';

  // Common upper-body torso + sleeves silhouette (collar at y=28, hem at y=405)
  const torsoAndSleeves = `
    <defs>
      <linearGradient id="fabricGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${light}" />
        <stop offset="45%" stop-color="${baseHex}" />
        <stop offset="100%" stop-color="${dark}" />
      </linearGradient>
      <linearGradient id="sleeveGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${baseHex}" />
        <stop offset="100%" stop-color="${darker}" />
      </linearGradient>
    </defs>

    <!-- Left & Right Sleeves -->
    <path d="M98,62 L34,255 C30,268 38,278 52,280 L84,284 L112,145 Z" fill="url(#sleeveGrad)" stroke="${darker}" stroke-width="2" />
    <path d="M322,62 L386,255 C390,268 382,278 368,280 L336,284 L308,145 Z" fill="url(#sleeveGrad)" stroke="${darker}" stroke-width="2" />

    <!-- Main Jacket Body (Top Only: Collar to Hip) -->
    <path d="M150,32 Q210,48 270,32 L324,62 L310,398 Q210,410 110,398 L96,62 Z" fill="url(#fabricGrad)" stroke="${darker}" stroke-width="2.5" />

    <!-- Subtle Shoulder & Armhole Seams -->
    <path d="M112,64 Q122,135 112,195" fill="none" stroke="${darker}" stroke-width="1.8" opacity="0.65" />
    <path d="M308,64 Q298,135 308,195" fill="none" stroke="${darker}" stroke-width="1.8" opacity="0.65" />
  `;

  let styleDetails = '';

  if (style === 'blazer' || style === 'trench') {
    styleDetails = `
      <!-- Inner V-neck opening -->
      <polygon points="164,34 210,192 256,34" fill="#1F242D" opacity="0.18" />
      <!-- Notched Lapels -->
      <polygon points="154,32 182,36 210,194 166,144 176,118 156,108" fill="${light}" stroke="${darker}" stroke-width="2" />
      <polygon points="266,32 238,36 210,194 254,144 244,118 264,108" fill="${light}" stroke="${darker}" stroke-width="2" />
      <!-- Center Front Placket & Buttons -->
      <line x1="210" y1="194" x2="210" y2="402" stroke="${darker}" stroke-width="2.2" />
      <circle cx="210" cy="222" r="5.5" fill="${hardware}" stroke="${darker}" stroke-width="1.2" />
      <circle cx="210" cy="276" r="5.5" fill="${hardware}" stroke="${darker}" stroke-width="1.2" />
      <!-- Welt & Flap Pockets -->
      <rect x="134" y="286" width="54" height="12" rx="3" fill="${dark}" stroke="${darker}" stroke-width="1.5" />
      <rect x="232" y="286" width="54" height="12" rx="3" fill="${dark}" stroke="${darker}" stroke-width="1.5" />
      <line x1="236" y1="138" x2="274" y2="144" stroke="${darker}" stroke-width="2.5" />
    `;
  } else if (style === 'moto') {
    styleDetails = `
      <!-- Asymmetrical Biker Collar & Lapels -->
      <polygon points="152,32 195,44 228,175 162,140" fill="${light}" stroke="${darker}" stroke-width="2" />
      <polygon points="268,32 225,44 212,135 268,125" fill="${light}" stroke="${darker}" stroke-width="2" />
      <!-- Diagonal Metallic Zipper -->
      <line x1="226" y1="125" x2="192" y2="398" stroke="${hardware}" stroke-width="4" stroke-dasharray="5,3" />
      <line x1="142" y1="240" x2="180" y2="276" stroke="${hardware}" stroke-width="3" />
      <line x1="278" y1="240" x2="240" y2="276" stroke="${hardware}" stroke-width="3" />
      <!-- Shoulder Epaulettes -->
      <rect x="112" y="54" width="38" height="11" rx="4" transform="rotate(-16 112 54)" fill="${dark}" stroke="${darker}" stroke-width="1.5" />
      <rect x="272" y="44" width="38" height="11" rx="4" transform="rotate(16 272 44)" fill="${dark}" stroke="${darker}" stroke-width="1.5" />
    `;
  } else if (style === 'bomber' || style === 'cardigan') {
    styleDetails = `
      <!-- Ribbed Baseball / Cardigan Collar -->
      <path d="M154,32 Q210,74 266,32 L256,52 Q210,92 164,52 Z" fill="${darker}" />
      <!-- Center Zipper -->
      <line x1="210" y1="72" x2="210" y2="396" stroke="${hardware}" stroke-width="3.5" stroke-dasharray="4,3" />
      <!-- Ribbed Waistband Hem -->
      <path d="M111,374 Q210,384 309,374 L310,398 Q210,410 110,398 Z" fill="${darker}" />
      <!-- Slanted Side Pockets -->
      <line x1="138" y1="272" x2="168" y2="328" stroke="${darker}" stroke-width="3" stroke-linecap="round" />
      <line x1="282" y1="272" x2="252" y2="328" stroke="${darker}" stroke-width="3" stroke-linecap="round" />
    `;
  } else {
    // Overshirt & Denim Trucker Jacket
    styleDetails = `
      <!-- Fold-over Shirt Collar -->
      <polygon points="154,32 210,54 184,92 146,66" fill="${light}" stroke="${darker}" stroke-width="2" />
      <polygon points="266,32 210,54 236,92 274,66" fill="${light}" stroke="${darker}" stroke-width="2" />
      <!-- Center Button Placket -->
      <rect x="202" y="54" width="16" height="346" fill="${light}" opacity="0.35" stroke="${darker}" stroke-width="1.4" />
      <circle cx="210" cy="96" r="4.5" fill="${hardware}" />
      <circle cx="210" cy="154" r="4.5" fill="${hardware}" />
      <circle cx="210" cy="212" r="4.5" fill="${hardware}" />
      <circle cx="210" cy="270" r="4.5" fill="${hardware}" />
      <circle cx="210" cy="328" r="4.5" fill="${hardware}" />
      <!-- Dual Chest Patch Pockets -->
      <rect x="134" y="132" width="52" height="58" rx="4" fill="${dark}" opacity="0.45" stroke="${darker}" stroke-width="1.8" />
      <polygon points="134,132 186,132 160,152" fill="${light}" stroke="${darker}" stroke-width="1.6" />
      <rect x="234" y="132" width="52" height="58" rx="4" fill="${dark}" opacity="0.45" stroke="${darker}" stroke-width="1.8" />
      <polygon points="234,132 286,132 260,152" fill="${light}" stroke="${darker}" stroke-width="1.6" />
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="440" viewBox="0 0 420 440">${torsoAndSleeves}${styleDetails}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const TOP_ONLY_JACKETS: TopOnlyJacket[] = [
  {
    id: 'jkt-men-navy-blazer',
    name: 'Tailored Midnight Navy Blazer',
    style: 'blazer',
    gender: 'men',
    colorName: 'Midnight Navy',
    colorHex: '#23334B',
    subSeason: 'True Winter',
    imageUrl: buildTopOnlyJacketSvg('blazer', '#23334B', '#C9A96E'),
  },
  {
    id: 'jkt-men-olive-overshirt',
    name: 'Olive Utility Field Overshirt',
    style: 'overshirt',
    gender: 'men',
    colorName: 'Olive Moss',
    colorHex: '#556347',
    subSeason: 'Soft Autumn',
    imageUrl: buildTopOnlyJacketSvg('overshirt', '#556347', '#D6C7A9'),
  },
  {
    id: 'jkt-men-cognac-moto',
    name: 'Cognac Leather Moto Jacket',
    style: 'moto',
    gender: 'men',
    colorName: 'Warm Cognac',
    colorHex: '#8E4B2B',
    subSeason: 'Warm Autumn',
    imageUrl: buildTopOnlyJacketSvg('moto', '#8E4B2B', '#E2E8F0'),
  },
  {
    id: 'jkt-men-espresso-bomber',
    name: 'Espresso Suede Bomber Jacket',
    style: 'bomber',
    gender: 'men',
    colorName: 'Deep Espresso',
    colorHex: '#4A352B',
    subSeason: 'Deep Autumn',
    imageUrl: buildTopOnlyJacketSvg('bomber', '#4A352B', '#D4AF37'),
  },
  {
    id: 'jkt-men-indigo-denim',
    name: 'Vintage Indigo Trucker Jacket',
    style: 'denim',
    gender: 'men',
    colorName: 'Washed Indigo',
    colorHex: '#3B587A',
    subSeason: 'Cool Summer',
    imageUrl: buildTopOnlyJacketSvg('denim', '#3B587A', '#D9A05B'),
  },
  {
    id: 'jkt-men-camel-blazer',
    name: 'Toasted Camel Wool Blazer',
    style: 'blazer',
    gender: 'men',
    colorName: 'Toasted Camel',
    colorHex: '#B68A5C',
    subSeason: 'Soft Autumn',
    imageUrl: buildTopOnlyJacketSvg('blazer', '#B68A5C', '#4A352B'),
  },
  {
    id: 'jkt-women-ivory-blazer',
    name: 'Structured Cream Linen Blazer',
    style: 'blazer',
    gender: 'women',
    colorName: 'Warm Cream',
    colorHex: '#DFD5C5',
    subSeason: 'Soft Autumn',
    imageUrl: buildTopOnlyJacketSvg('blazer', '#DFD5C5', '#8C6D46'),
  },
  {
    id: 'jkt-women-sage-trench',
    name: 'Sage Cropped Trench Jacket',
    style: 'trench',
    gender: 'women',
    colorName: 'Muted Sage',
    colorHex: '#7D8F7B',
    subSeason: 'Soft Summer',
    imageUrl: buildTopOnlyJacketSvg('trench', '#7D8F7B', '#E5DEC9'),
  },
  {
    id: 'jkt-women-burgundy-moto',
    name: 'Merlot Cropped Moto Jacket',
    style: 'moto',
    gender: 'women',
    colorName: 'Deep Merlot',
    colorHex: '#6E2B38',
    subSeason: 'Deep Winter',
    imageUrl: buildTopOnlyJacketSvg('moto', '#6E2B38', '#F1F5F9'),
  },
  {
    id: 'jkt-women-taupe-cardigan',
    name: 'Oatmeal Cashmere Zip Cardigan',
    style: 'cardigan',
    gender: 'women',
    colorName: 'Soft Oatmeal',
    colorHex: '#C5B8A5',
    subSeason: 'Light Spring',
    imageUrl: buildTopOnlyJacketSvg('cardigan', '#C5B8A5', '#D4AF37'),
  },
];
