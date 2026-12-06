// Built-in catalog data for the shell: visual themes (UI palettes), campaign chapters and the 220-level
// campaign fallback used when public/levels.json can't be fetched. Mirrors sim/artworks.go and sim/mandala.go;
// scripts/check-contracts.mjs (Check #6) fails on any drift. Keep this file import-free so Node can load it.

export interface PearlColorInfo {
  name: string;
  hiHex: string;
  hex: string;
  loHex: string;
}

export interface VisualThemeDef {
  id: number;
  name: string;
  shortName: string;
  tagline: string;
  swatchGradient: string;
  accent: string;
  colors: readonly PearlColorInfo[];
}

// ACES-calibrated miniature 3D pearl stops matching sim/artworks.go ThemePalettes + raytrace.wgsl 1-to-1!
export const VISUAL_THEMES: readonly VisualThemeDef[] = [
  {
    id: 0,
    name: 'Jewel Atelier',
    shortName: 'Jewel',
    tagline: 'Sunlit gemstones on slate-walnut',
    swatchGradient: 'linear-gradient(135deg, #ed263e, #eee120, #268fed)',
    accent: '#f5a623',
    colors: [
      { name: 'Scarlet Ruby', hiHex: '#f3babe', hex: '#ed263e', loHex: '#c80814' },
      { name: 'Royal Cobalt', hiHex: '#bad0f3', hex: '#268fed', loHex: '#0846ca' },
      { name: 'Emerald Jade', hiHex: '#b8eecd', hex: '#20e380', loHex: '#04b33a' },
      { name: 'Sunbeam Gold', hiHex: '#f4edb8', hex: '#eee120', loHex: '#ccaf04' },
      { name: 'Vivid Amethyst', hiHex: '#e5bef3', hex: '#cf3eed', loHex: '#8f14ca' },
      { name: 'Aqua Cyan', hiHex: '#b8f0f2', hex: '#1ee7ec', loHex: '#02bcc6' },
    ],
  },
  {
    id: 1,
    name: 'Cyber Arcade',
    shortName: 'Neon',
    tagline: 'Electric synthwave grid & glowing orbs',
    swatchGradient: 'linear-gradient(135deg, #ed26c2, #1ee9ed, #a6ed26)',
    accent: '#0aebff',
    colors: [
      { name: 'Hot Magenta', hiHex: '#f4bae1', hex: '#ed26c2', loHex: '#c80779' },
      { name: 'Electric Cyan', hiHex: '#b8f2f4', hex: '#1ee9ed', loHex: '#02bec8' },
      { name: 'Acid Lime', hiHex: '#d8f4ba', hex: '#a6ed26', loHex: '#58c807' },
      { name: 'Laser Amber', hiHex: '#f4e6b8', hex: '#edd01e', loHex: '#c88d02' },
      { name: 'Ultraviolet', hiHex: '#e2c0f4', hex: '#c644ed', loHex: '#7e16c8' },
      { name: 'Flame Red', hiHex: '#f4c0bb', hex: '#ed442a', loHex: '#c8160a' },
    ],
  },
  {
    id: 2,
    name: 'Pop Studio',
    shortName: 'Pop Art',
    tagline: 'Bold comic ink & vivid primaries',
    swatchGradient: 'linear-gradient(135deg, #e9292e, #eae21e, #257ce9)',
    accent: '#ffd60a',
    colors: [
      { name: 'Pop Red', hiHex: '#ee797c', hex: '#e9292e', loHex: '#d40c0f' },
      { name: 'Royal Blue', hiHex: '#77a9ee', hex: '#257ce9', loHex: '#094ad4' },
      { name: 'Pop Green', hiHex: '#73e7b6', hex: '#20df91', loHex: '#04c25e' },
      { name: 'Comic Yellow', hiHex: '#efe972', hex: '#eae21e', loHex: '#d6c702' },
      { name: 'Hot Magenta', hiHex: '#ee7fe1', hex: '#e833d7', loHex: '#d213b5' },
      { name: 'Vivid Orange', hiHex: '#efbd72', hex: '#ea9e1e', loHex: '#d66b02' },
    ],
  },
  {
    id: 3,
    name: 'Cathedral Glass',
    shortName: 'Prism',
    tagline: 'Glowing stained-glass prisms & caustics',
    swatchGradient: 'linear-gradient(135deg, #eb2652, #ce43eb, #2aaaeb)',
    accent: '#d99bff',
    colors: [
      { name: 'Crimson Rose', hiHex: '#f3bac3', hex: '#eb2652', loHex: '#c80820' },
      { name: 'Cathedral Sapphire', hiHex: '#bbd9f3', hex: '#2aaaeb', loHex: '#0a64ca' },
      { name: 'Viridian Emerald', hiHex: '#b8efd8', hex: '#20e3a4', loHex: '#04b95e' },
      { name: 'Sun Gold', hiHex: '#f4ecb8', hex: '#ecdd20', loHex: '#ccac04' },
      { name: 'Royal Violet', hiHex: '#e6c0f3', hex: '#ce43eb', loHex: '#9318ca' },
      { name: 'Pearl White', hiHex: '#f2f3f4', hex: '#e9ebec', loHex: '#c6c9cc' },
    ],
  },
  {
    id: 4,
    name: 'Winter Advent',
    shortName: 'Advent',
    tagline: 'Evergreen velvet, fairy lights & holiday baubles',
    swatchGradient: 'linear-gradient(135deg, #e81b35, #f4d218, #14c868)',
    accent: '#f5cc45',
    colors: [
      { name: 'Holly Crimson', hiHex: '#f4bac4', hex: '#e81b35', loHex: '#b8061a' },
      { name: 'Evergreen Pine', hiHex: '#b6ecd0', hex: '#14c868', loHex: '#048f3e' },
      { name: 'Tinsel Gold', hiHex: '#f6eeb8', hex: '#f4d218', loHex: '#c49604' },
      { name: 'Glacier Ice', hiHex: '#bcf0f8', hex: '#20d6f4', loHex: '#049ec4' },
      { name: 'Sugarplum Berry', hiHex: '#e6bff4', hex: '#c83eed', loHex: '#8a14c2' },
      { name: 'Snowflake Ivory', hiHex: '#ffffff', hex: '#eef3f8', loHex: '#c4ceda' },
    ],
  },
] as const;

export interface ChapterDef {
  id: number;
  roman: string;
  name: string;
  shortName: string;
  themeId: number;
  subtitle: string;
  startIndex: number;
  count: number;
}

export const CHAPTERS: readonly ChapterDef[] = [
  { id: 0, roman: 'I', name: 'Jewel Atelier', shortName: 'Jewel', themeId: 0, subtitle: 'Sunlit gemstones & artisan brooches', startIndex: 0, count: 55 },
  { id: 1, roman: 'II', name: 'Cyber Arcade', shortName: 'Neon', themeId: 1, subtitle: 'Electric synthwave grids & pulses', startIndex: 55, count: 55 },
  { id: 2, roman: 'III', name: 'Pop Studio', shortName: 'Pop', themeId: 2, subtitle: 'Bold Warhol primaries & comic ink', startIndex: 110, count: 55 },
  { id: 3, roman: 'IV', name: 'Cathedral Glass', shortName: 'Prism', themeId: 3, subtitle: 'Grand rose windows & glowing glass', startIndex: 165, count: 55 },
] as const;

export function getThemePalette(themeIndex: number): readonly PearlColorInfo[] {
  return (VISUAL_THEMES[themeIndex] ?? VISUAL_THEMES[0]).colors;
}

/** Matches sim.ThemeForDaily(dateKey) deterministically across the 4 core worlds for UI badges. */
export function getDailyThemeForDateKey(dateKey: number): VisualThemeDef {
  let h = ((dateKey >>> 0) ^ 0x5a17c3d1) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return VISUAL_THEMES[h % 4] ?? VISUAL_THEMES[0];
}

export interface CuratedLevelDef {
  id: number;
  chapter: number;
  theme: number;
  name: string;
  grid: string;
  pearls: number;
  difficulty: number;
  noBlockers: boolean;
  maxHearts: number;
  maxRainbows: number;
  maxHidden: number;
  maxLocked: number;
  boardShape: number;
  colors: readonly number[];
}

// Compact tuple: [grid, pearls, colorCount, difficulty, noBlockers, maxH, maxR, max?, maxL, squareFunSlot]
const CAMPAIGN_LADDER_META: readonly (readonly [string, number, number, number, boolean, number, number, number, number, number])[] = [
  // T1 5x5
  ['5×5', 14, 3, 0, true, 0, 0, 0, 0, 0],
  ['5×5', 16, 3, 0, true, 2, 0, 0, 0, 0], // L02: ♥ Intro Showcase
  ['5×5', 19, 4, 1, false, 2, 0, 0, 0, 0],
  ['5×5', 21, 4, 2, false, 2, 0, 0, 0, 0],
  ['5×5', 23, 4, 3, false, 2, 0, 0, 0, 0],
  // T2 6x5
  ['6×5', 20, 3, 1, false, 1, 0, 0, 0, 0],
  ['6×5', 22, 4, 2, false, 2, 0, 0, 0, 0],
  ['6×5', 24, 4, 3, false, 2, 0, 0, 0, 0],
  ['6×5', 26, 5, 4, false, 2, 0, 0, 0, 0],
  ['6×5', 28, 5, 5, false, 2, 0, 0, 0, 0],
  // T3 6x6
  ['6×6', 22, 3, 1, false, 2, 0, 0, 0, 1],
  ['6×6', 20, 3, 1, false, 0, 2, 0, 0, 0], // L12: 🌈 Intro Showcase
  ['6×6', 28, 4, 3, false, 2, 1, 0, 0, 0],
  ['6×6', 31, 5, 4, false, 2, 1, 0, 0, 0],
  ['6×6', 34, 5, 5, false, 2, 1, 0, 0, 0],
  // T4 7x6
  ['7×6', 28, 4, 2, false, 2, 0, 0, 0, 0],
  ['7×6', 32, 4, 3, false, 2, 0, 0, 0, 0],
  ['7×6', 35, 5, 4, false, 2, 1, 0, 0, 0],
  ['7×6', 38, 5, 5, false, 2, 1, 0, 0, 0],
  ['7×6', 40, 6, 6, false, 2, 1, 0, 0, 0],
  // T5 7x7
  ['7×7', 24, 3, 2, false, 2, 0, 0, 0, 2],
  ['7×7', 28, 4, 1, false, 0, 0, 4, 0, 0], // L22: ? Intro Showcase
  ['7×7', 41, 5, 4, false, 2, 1, 2, 0, 0],
  ['7×7', 44, 6, 5, false, 2, 1, 2, 0, 0],
  ['7×7', 47, 6, 6, false, 2, 1, 3, 0, 0],
  // T6 8x6
  ['8×6', 34, 4, 3, false, 2, 0, 0, 0, 0],
  ['8×6', 37, 5, 4, false, 2, 0, 0, 0, 0],
  ['8×6', 40, 5, 5, false, 2, 1, 0, 0, 0],
  ['8×6', 43, 6, 6, false, 2, 1, 2, 0, 0],
  ['8×6', 46, 6, 7, false, 3, 1, 3, 0, 0],
  // T7 8x7
  ['8×7', 40, 4, 3, false, 2, 0, 0, 0, 0],
  ['8×7', 28, 3, 1, false, 0, 0, 0, 2, 0], // L32: 🔒 Intro Showcase
  ['8×7', 47, 5, 6, false, 2, 1, 0, 1, 0],
  ['8×7', 51, 6, 7, false, 2, 1, 3, 1, 0],
  ['8×7', 54, 6, 8, false, 3, 1, 3, 2, 0],
  // T8 8x8 Standard
  ['8×8', 32, 3, 2, false, 2, 0, 0, 0, 3],
  ['8×8', 48, 5, 5, false, 2, 0, 0, 0, 0],
  ['8×8', 52, 5, 6, false, 3, 1, 0, 0, 0],
  ['8×8', 55, 6, 7, false, 3, 1, 3, 1, 0],
  ['8×8', 58, 6, 8, false, 3, 2, 3, 2, 0],
  // T9 8x8 Expert
  ['8×8', 34, 3, 3, false, 2, 0, 0, 0, 4],
  ['8×8', 52, 5, 6, false, 3, 0, 0, 0, 0],
  ['8×8', 55, 6, 7, false, 3, 2, 0, 0, 0],
  ['8×8', 58, 6, 8, false, 3, 2, 4, 2, 0],
  ['8×8', 60, 6, 9, false, 3, 2, 4, 2, 0],
  // T10 8x8 Master
  ['8×8', 32, 3, 3, false, 3, 0, 0, 0, 5],
  ['8×8', 55, 5, 8, false, 3, 1, 0, 0, 0],
  ['8×8', 58, 6, 9, false, 3, 2, 3, 1, 0],
  ['8×8', 60, 6, 10, false, 3, 2, 4, 2, 0],
  ['8×8', 62, 6, 11, false, 3, 2, 4, 3, 0],
  // T11 8x8 Hardcore
  ['8×8', 60, 6, 12, false, 3, 1, 5, 4, 0],
  ['8×8', 61, 6, 13, false, 3, 1, 6, 4, 0],
  ['8×8', 62, 6, 14, false, 3, 1, 7, 5, 0],
  ['8×8', 63, 6, 15, false, 2, 0, 8, 5, 0],
  ['8×8', 64, 6, 16, false, 3, 0, 9, 6, 0],
];

const SQUARE_FUN_SHAPES: readonly (readonly number[])[] = [
  [1, 5, 9, 13, 17],
  [2, 6, 10, 14, 18],
  [3, 7, 11, 15, 19],
  [4, 8, 12, 16, 20],
];

const CAMPAIGN_LEVEL_NAMES: readonly (readonly string[])[] = [
  [
    'Sunbeam Brooch', 'Jewel Heart', 'Dewdrop Ring', 'Amber Starlet', 'Royal Locket',
    'Golden Rays', 'Pearl Nautilus', 'Silk Moth', 'Emerald Clover', 'Honeycomb Pin',
    'Sweetheart Gem', 'Prism Rainbow', 'Sakura Bloom', 'Faceted Drop', 'Velvet Rosette',
    'Gilded Vortex', 'Sunburst Tiara', 'Crystal Hive', 'Monarch Crest', 'Sapphire Clover',
    'Carat Cut', 'Obsidian Veil', 'Crown Nova', 'Gold Filigree', 'Imperial Rose',
    'Topaz Lattice', 'Ruby Medallion', 'Solstice Fan', 'Jade Quatrefoil', 'Marquise Prism',
    'Swallowtail', 'Gilded Vault', 'Nautilus Gold', 'Starlight Crest', 'Duchess Window',
    'Jubilee Crown', 'Beryl Matrix', 'Radiant Brooch', 'Clover Diadem', 'Sovereign Rose',
    'Monarch Flutter', 'Diamond Pavé', 'Celestial Coil', 'Empress Heart', 'Garden Crown',
    'Eternal Loop', 'Emerald Vault', 'Astral Tiara', 'Regalia Crest', 'Grand Jewel Rose',
    'Crown Labyrinth', 'Obsidian Vault', 'Sovereign Lock', 'Alchemist Crucible', 'Eternal Diadem',
  ],
  [
    'Neon Spark', 'Pulse Heart', 'Bit Halo', 'Pixel Star', 'Arcade Ring',
    'Laser Beam', 'Turbo Spiral', 'Cyber Wing', 'Circuit Node', 'Hex Buffer',
    'Sector Six', 'Chroma Beam', 'Vector Nova', 'Neon Diamond', 'CRT Matrix',
    'Warp Vortex', 'Photon Array', 'Data Hive', 'Holo Drone', 'Quad Bus',
    'Lucky Seven', 'Dark Cipher', 'Hyper Star', 'Ion Helix', 'Mainframe Hub',
    'Mesh Grid', 'Power Heart', 'Radar Sweep', 'Logic Gate', 'Prism Vector',
    'Glitch Moth', 'Firewall Lock', 'Flux Coil', 'Star Drive', 'Cyber Portal',
    'Byte Eight', 'Hex Cluster', 'Laser Burst', 'Relay Cross', 'Core Reactor',
    'Arcade Sprite', 'Synth Rhombus', 'Overdrive Coil', 'Neon Vitality', 'Pulse Array',
    'Extra Life', 'Quantum Grid', 'Hypernova', 'Omega Circuit', 'Cyber Singularity',
    'Zero-Day Grid', 'Blackout Core', 'Cipher Firewall', 'Neural Deadlock', 'Singularity Prime',
  ],
  [
    'Pop Dot', 'Pop Heart', 'Comic Ring', 'Comic Star', 'Studio Badge',
    'Retro Sun', 'Swirl Ink', 'Pop Flutter', 'Four-Color Pop', 'Dot Matrix',
    'Pop Smile', 'Prism Pop', 'Boom Burst', 'Pop Diamond', 'Gallery Ring',
    'Vinyl Spin', 'Pow Rays', 'Halftone Hive', 'Paper Wings', 'Ink Clover',
    'Pop Monogram', 'Mystery Ink', 'Flash Star', 'Groovy Spiral', 'Poster Crown',
    'Screen Mesh', 'Crush Heart', 'Sun Splash', 'Mod Quatrefoil', 'Kite Cut',
    'Neon Monarch', 'Boxed Edition', 'Whirlpool Ink', 'Zing Burst', 'Mural Halo',
    'Zap Flash', 'Pixel Screen', 'Super Splash', 'Studio Cross', 'Gallery Center',
    'Supernova Pop', 'Mod Diamond', 'Hypno Swirl', 'Big Love Pop', 'Exhibition Bloom',
    'Pop Hello', 'Color Grid', 'Mega Boom', 'Iconic Frame', 'Grand Pop Burst',
    'Hard Edge', 'Double Ink', 'Vault Print', 'No Filter', 'Masterpiece 64',
  ],
  [
    'Candle Shard', 'Sacred Heart', 'Silver Lozenge', 'Vesper Star', 'Cloister Halo',
    'Morning Rays', 'Incense Coil', 'Dove Wings', 'Abbey Clover', 'Leadlight Hex',
    'Chapel Cross', 'Refraction', 'Aurora Star', 'Prism Diamond', 'Choir Rosette',
    'Bell Spiral', 'Solstice Nave', 'Glass Lattice', 'Cherub Crest', 'Transept Arch',
    'Golden Chalice', 'Veiled Glass', 'Benediction', 'Scroll Helix', 'North Window',
    'Crystalline', 'Rose Reliquary', 'Sunlit Choir', 'Gilded Trefoil', 'Mitre Gem',
    'Gabriel Wings', 'Cloister Seal', 'Vesper Spiral', 'Radiant Spire', 'South Rose',
    'Lantern Arch', 'Vault Matrix', 'Hymn Rays', 'Apse Tracery', 'Sapphire Nave',
    'Seraph Wings', 'Relic Prism', 'Chalice Swirl', 'Crimson Heart', 'Cathedral Crown',
    'Sanctuary Rose', 'Celestial Vault', 'Archangel Star', 'Dominion Cross', 'Grand Rose Window',
    'Iron Cloister', 'Nocturne Nave', 'Sixfold Seal', 'Labyrinth Spire', 'Opus Magnum',
  ],
];

const CAMPAIGN_PAL_ORDERS: readonly (readonly number[])[] = [
  [3, 5, 0, 4, 2, 1],
  [1, 0, 2, 3, 4, 5],
  [3, 0, 1, 4, 2, 5],
  [3, 5, 0, 1, 4, 2],
];

export const CURATED_LEVELS: readonly CuratedLevelDef[] = CAMPAIGN_LEVEL_NAMES.flatMap((names, ch) =>
  names.map((name, idx) => {
    const [grid, pearls, colorCount, difficulty, noBlockers, maxHearts, maxRainbows, maxHidden, maxLocked, sqFun] =
      CAMPAIGN_LADDER_META[idx];
    const pal = CAMPAIGN_PAL_ORDERS[ch];
    return {
      id: ch * 55 + idx,
      chapter: ch,
      theme: ch,
      name,
      grid,
      pearls,
      difficulty,
      noBlockers,
      maxHearts,
      maxRainbows,
      maxHidden,
      maxLocked,
      boardShape: sqFun > 0 ? SQUARE_FUN_SHAPES[ch][sqFun - 1] : 0,
      colors: [...pal.slice(0, colorCount)].sort((a, b) => a - b),
    };
  }),
);

export const CURATED_LEVEL_NAMES = CURATED_LEVELS.map((l) => l.name);
