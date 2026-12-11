export interface ThemeDefinition {
  id: string;
  label: string;
  vars: {
    bg: string;
    surface: string;
    text: string;
    accent: string;
  };
}

export const THEMES: Record<string, ThemeDefinition> = {
  "obsidian-gold": {
    id: "obsidian-gold",
    label: "Obsidian Gold",
    vars: {
      bg: "#0a0a0d",
      surface: "#15151b",
      text: "#f5f0e6",
      accent: "#d4af37",
    },
  },
  "electric-midnight": {
    id: "electric-midnight",
    label: "Electric Midnight",
    vars: {
      bg: "#0b1020",
      surface: "#141b31",
      text: "#e8edf7",
      accent: "#4f8cff",
    },
  },
  "titanium-light": {
    id: "titanium-light",
    label: "Titanium Light",
    vars: {
      bg: "#f4f5f7",
      surface: "#ffffff",
      text: "#1a1d23",
      accent: "#2563eb",
    },
  },
};

export const DEFAULT_THEME: ThemeDefinition = THEMES["electric-midnight"];

export function getTheme(themeId?: string | null): ThemeDefinition {
  if (themeId && THEMES[themeId]) return THEMES[themeId];
  return DEFAULT_THEME;
}

export function themeCssVars(themeId?: string | null): Record<string, string> {
  const theme = getTheme(themeId);
  return {
    "--bg": theme.vars.bg,
    "--surface": theme.vars.surface,
    "--text": theme.vars.text,
    "--accent": theme.vars.accent,
  };
}
