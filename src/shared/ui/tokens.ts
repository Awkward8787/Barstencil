export interface ThemeTokens {
  bg0: string;
  bg1: string;
  bg2: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentInk: string;
  danger: string;
  dangerInk: string;
  ok: string;
  okInk: string;
  focus: string;
}

export const themes: Record<"dark" | "light", ThemeTokens> = {
  dark: {
    bg0: "#12100e",
    bg1: "#1c1915",
    bg2: "#2a261f",
    ink: "#f6f1e8",
    muted: "#d5c9b8",
    line: "#433c33",
    accent: "#e0a44a",
    accentInk: "#1a1408",
    danger: "#9d342c",
    dangerInk: "#fff6f4",
    ok: "#2c6a43",
    okInk: "#f3fff6",
    focus: "#f0c27a",
  },
  light: {
    bg0: "#f6f1e8",
    bg1: "#fffdf8",
    bg2: "#e6ddd0",
    ink: "#1b1713",
    muted: "#4e463c",
    line: "#d4c8b6",
    accent: "#8a5710",
    accentInk: "#fff8ee",
    danger: "#8e2f28",
    dangerInk: "#fff7f5",
    ok: "#1d5c34",
    okInk: "#f3fff6",
    focus: "#8a5710",
  },
};

export const schemeColors: Record<string, { bg: string; ink: string }> = {
  A: { bg: "#f0c27a", ink: "#1a140a" },
  B: { bg: "#9fd0c3", ink: "#10221c" },
  C: { bg: "#f0b4be", ink: "#2a1218" },
  D: { bg: "#b7c7e6", ink: "#121826" },
  E: { bg: "#e2c2a4", ink: "#24180f" },
  F: { bg: "#d5c4f2", ink: "#1c1430" },
  G: { bg: "#c9d7a8", ink: "#1b2410" },
  H: { bg: "#f3d0a2", ink: "#2a1c0c" },
  "·": { bg: "#d9d0c4", ink: "#2a241c" },
};

export function schemeColor(letter: string): { bg: string; ink: string } {
  return schemeColors[letter] ?? schemeColors.H ?? { bg: "#f0c27a", ink: "#1a140a" };
}

export function applyTheme(theme: "dark" | "light"): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  const tokens = themes[theme];
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(`--${key}`, value);
  }
}
