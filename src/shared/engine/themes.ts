export const THEME_IDS = [
  "street-economy",
  "romantic-vulnerability",
  "ambition-luxury",
  "heartbreak-trust",
  "cultural-commentary",
  "fashion-braggadocio",
  "regional-authenticity",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export interface Theme {
  id: ThemeId;
  label: string;
  summary: string;
  imagery: string[];
  hooks: string[];
}

export interface ImageChunk {
  text: string;
  syllables: number;
  themeId: ThemeId;
}

const THEMES: Theme[] = [
  {
    id: "street-economy",
    label: "Street economy",
    summary: "Rent, shifts, pawn slips, and the math of getting home. Concrete transactions, not slogans about the grind.",
    imagery: ["folded receipt", "pawn slip", "corner store", "empty fridge", "loose change", "bus pass"],
    hooks: ["folded receipt, pawn slip"],
  },
  {
    id: "romantic-vulnerability",
    label: "Romantic vulnerability",
    summary: "Unread texts, locked phones, and the pause before a reply. Desire and distrust in the same room.",
    imagery: ["unread text", "locked phone", "hotel sink", "late reply", "half truth", "your jacket", "say it plain"],
    hooks: ["don't reach, locked phone"],
  },
  {
    id: "ambition-luxury",
    label: "Ambition and luxury",
    summary: "Keys, oil, lobbies, and leased metal. The luxury is specific and a little uneasy.",
    imagery: ["new keys", "fresh oil", "quiet lobby", "leased coupe", "front desk", "spare key"],
    hooks: ["new keys, then fresh oil"],
  },
  {
    id: "heartbreak-trust",
    label: "Heartbreak and trust",
    summary: "Missed calls, cold pillows, and the room someone kept. Trust is a decision, not a metaphor.",
    imagery: ["cold pillow", "missed call", "old thread", "boxed ring", "last seen", "kept the room"],
    hooks: ["kept the room, cold pillow"],
  },
  {
    id: "cultural-commentary",
    label: "Cultural commentary",
    summary: "Courts, pews, witness stands, and the county line. Name the institution, then the person inside it.",
    imagery: ["name the witness", "county line", "witness stand", "sunday pew", "court date", "school board"],
    hooks: ["name the witness, county line"],
  },
  {
    id: "fashion-braggadocio",
    label: "Fashion and braggadocio",
    summary: "Hems, leather, pendants, and archive coats. The flex is a garment you can point at.",
    imagery: ["raw hem", "dyed leather", "silver pendant", "archive coat", "loose stitch", "leather coat"],
    hooks: ["raw hem, then dyed leather"],
  },
  {
    id: "regional-authenticity",
    label: "Regional authenticity",
    summary: "Porch lamps, truck beds, cut grass, and the road that names the parish or the frontage.",
    imagery: ["porch lamp", "cut grass", "truck bed", "whiskey glass", "work boots", "slow pour"],
    hooks: ["slow pour, truck bed"],
  },
];

const CHUNKS: ImageChunk[] = [
  { text: "rent due", syllables: 2, themeId: "street-economy" },
  { text: "bus pass", syllables: 2, themeId: "street-economy" },
  { text: "pawn slip", syllables: 2, themeId: "street-economy" },
  { text: "corner store", syllables: 3, themeId: "street-economy" },
  { text: "folded receipt", syllables: 4, themeId: "street-economy" },
  { text: "empty fridge", syllables: 3, themeId: "street-economy" },
  { text: "loose change", syllables: 2, themeId: "street-economy" },
  { text: "unread text", syllables: 3, themeId: "romantic-vulnerability" },
  { text: "your jacket", syllables: 3, themeId: "romantic-vulnerability" },
  { text: "locked phone", syllables: 3, themeId: "romantic-vulnerability" },
  { text: "hotel sink", syllables: 3, themeId: "romantic-vulnerability" },
  { text: "late reply", syllables: 3, themeId: "romantic-vulnerability" },
  { text: "half truth", syllables: 2, themeId: "romantic-vulnerability" },
  { text: "new keys", syllables: 2, themeId: "ambition-luxury" },
  { text: "quiet lobby", syllables: 3, themeId: "ambition-luxury" },
  { text: "leased coupe", syllables: 3, themeId: "ambition-luxury" },
  { text: "fresh oil", syllables: 2, themeId: "ambition-luxury" },
  { text: "front desk", syllables: 2, themeId: "ambition-luxury" },
  { text: "spare key", syllables: 2, themeId: "ambition-luxury" },
  { text: "cold pillow", syllables: 3, themeId: "heartbreak-trust" },
  { text: "missed call", syllables: 3, themeId: "heartbreak-trust" },
  { text: "old thread", syllables: 2, themeId: "heartbreak-trust" },
  { text: "boxed ring", syllables: 3, themeId: "heartbreak-trust" },
  { text: "last seen", syllables: 2, themeId: "heartbreak-trust" },
  { text: "county line", syllables: 3, themeId: "cultural-commentary" },
  { text: "school board", syllables: 2, themeId: "cultural-commentary" },
  { text: "witness stand", syllables: 3, themeId: "cultural-commentary" },
  { text: "sunday pew", syllables: 3, themeId: "cultural-commentary" },
  { text: "court date", syllables: 2, themeId: "cultural-commentary" },
  { text: "raw hem", syllables: 2, themeId: "fashion-braggadocio" },
  { text: "silver pendant", syllables: 4, themeId: "fashion-braggadocio" },
  { text: "archive coat", syllables: 3, themeId: "fashion-braggadocio" },
  { text: "dyed leather", syllables: 3, themeId: "fashion-braggadocio" },
  { text: "loose stitch", syllables: 2, themeId: "fashion-braggadocio" },
  { text: "leather coat", syllables: 3, themeId: "fashion-braggadocio" },
  { text: "porch lamp", syllables: 2, themeId: "regional-authenticity" },
  { text: "cut grass", syllables: 2, themeId: "regional-authenticity" },
  { text: "truck bed", syllables: 2, themeId: "regional-authenticity" },
  { text: "whiskey glass", syllables: 3, themeId: "regional-authenticity" },
  { text: "work boots", syllables: 2, themeId: "regional-authenticity" },
  { text: "slow pour", syllables: 2, themeId: "regional-authenticity" },
  { text: "frontage road", syllables: 3, themeId: "regional-authenticity" },
];

export function listThemes(): Theme[] {
  return THEMES.map((theme) => ({ ...theme, imagery: [...theme.imagery], hooks: [...theme.hooks] }));
}

export function getTheme(id: string): Theme {
  const found = THEMES.find((theme) => theme.id === id);
  if (!found) throw new Error(`Unknown theme: ${id}`);
  return { ...found, imagery: [...found.imagery], hooks: [...found.hooks] };
}

export function imageChunks(themeId?: string): ImageChunk[] {
  return CHUNKS.filter((chunk) => !themeId || chunk.themeId === themeId).map((chunk) => ({ ...chunk }));
}

export function themeHits(text: string, theme: Theme): string[] {
  const lower = text.toLowerCase();
  return theme.imagery.filter((image) => lower.includes(image.toLowerCase()));
}

export function themeAffinity(text: string, theme: Theme): number {
  const hits = themeHits(text, theme).length;
  if (hits === 0) return 0;
  return Math.min(1, hits / 3);
}

export function bestTheme(text: string, themes: Theme[] = listThemes()): { theme: Theme; affinity: number } {
  let winner = themes[0];
  if (!winner) throw new Error("No themes configured");
  let best = -1;
  for (const theme of themes) {
    const score = themeAffinity(text, theme);
    if (score > best) {
      best = score;
      winner = theme;
    }
  }
  return { theme: winner, affinity: best };
}
