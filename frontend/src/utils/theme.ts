import { ref } from "vue";

export type AppTheme = "light" | "dark";

const storageKey = "classdrive-theme";
const currentTheme = ref<AppTheme>("light");

function applyTheme(theme: AppTheme, persist = true) {
  currentTheme.value = theme;
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#1b2738" : "#f7f9fd");
    }
  }
  if (persist && typeof window !== "undefined") {
    window.localStorage.setItem(storageKey, theme);
  }
}

export function initializeTheme() {
  if (typeof window === "undefined") {
    return currentTheme.value;
  }
  const stored = window.localStorage.getItem(storageKey);
  if (stored === "dark" || stored === "light") {
    applyTheme(stored, false);
    return stored;
  }
  const prefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme: AppTheme = prefersDark ? "dark" : "light";
  applyTheme(theme, false);
  return theme;
}

export function toggleTheme() {
  applyTheme(currentTheme.value === "dark" ? "light" : "dark");
}

export function useTheme() {
  return {
    currentTheme,
    toggleTheme,
  };
}
