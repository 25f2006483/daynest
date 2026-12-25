/**
 * The account holds the chosen theme. A copy is kept in the browser only so the
 * first paint doesn't flash, and so signed-out pages look the same as last time.
 */
export type Theme = "light" | "dark" | "system";
const CACHE = "daynest-theme";

export const isDark = (theme: Theme): boolean =>
  theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);

/** Applies the theme now and, for "system", follows the device. Returns a cleanup. */
export function applyTheme(theme: Theme): () => void {
  const paint = () => document.documentElement.classList.toggle("dark", isDark(theme));
  paint();
  localStorage.setItem(CACHE, theme);
  const media = matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", paint);
  return () => media.removeEventListener("change", paint);
}
