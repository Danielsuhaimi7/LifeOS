import { useEffect, useSyncExternalStore } from "react";
import { getPreferences, subscribePreferences } from "./preferences";

export function usePreferences() {
  return useSyncExternalStore(subscribePreferences, getPreferences);
}
export function usePreferenceTheme() {
  const preferences = usePreferences();
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = preferences.theme === "system" ? (media.matches ? "dark" : "light") : preferences.theme;
      document.documentElement.dataset.theme = theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#17211c" : "#f7f8f5");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preferences.theme]);
  return preferences;
}
