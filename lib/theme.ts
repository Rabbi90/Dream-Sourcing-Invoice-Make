export const themes = ["day", "dim", "dark"] as const;
export type Theme = typeof themes[number];
export const THEME_COOKIE = "dream-theme";
export const isTheme = (value: unknown): value is Theme => themes.includes(value as Theme);
