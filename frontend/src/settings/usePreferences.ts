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
      document.documentElement.dataset.theme = preferences.theme === "system" ? (media.matches ? "dark" : "light") : preferences.theme;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preferences.theme]);
  return preferences;
}
