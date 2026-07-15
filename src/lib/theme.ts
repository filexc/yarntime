import type { ThemeMode } from "./types";

export const THEME_KEY = "yarntime-theme";

/** Status-bar / notch chrome — matches page wash under the island. */
export const THEME_COLORS: Record<ThemeMode, string> = {
  light: "#faf7f1",
  dark: "#121612",
};

export function loadTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const raw = localStorage.getItem(THEME_KEY);
  return raw === "dark" ? "dark" : "light";
}

export function saveTheme(mode: ThemeMode): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(THEME_KEY, mode);
}

/** One meta without media — OS prefers-* tags lag behind an in-app toggle. */
function syncThemeColorMeta(color: string): void {
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((el) => el.remove());
  const meta = document.createElement("meta");
  meta.setAttribute("name", "theme-color");
  meta.setAttribute("content", color);
  document.head.prepend(meta);
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.colorScheme = mode;

  const color = THEME_COLORS[mode];
  document.documentElement.style.backgroundColor = color;
  if (document.body) {
    document.body.style.backgroundColor = color;
  }

  // Remove any leftover overlay from the previous island workaround
  document.getElementById("status-bar-theme-fill")?.remove();

  syncThemeColorMeta(color);
}
