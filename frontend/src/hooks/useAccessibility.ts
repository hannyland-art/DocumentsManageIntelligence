import { useState, useEffect, useCallback } from "react";
import type { FontSize } from "@/types";

const STORAGE_KEY = "docbrief-accessibility";

interface StoredState {
  fontSize: FontSize;
  highContrast: boolean;
}

const DEFAULT_STATE: StoredState = {
  fontSize: "normal",
  highContrast: false,
};

function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      fontSize:
        parsed.fontSize === "large" || parsed.fontSize === "xl"
          ? parsed.fontSize
          : "normal",
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveState(state: StoredState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyClasses(fontSize: FontSize, highContrast: boolean): void {
  const root = document.documentElement;
  root.classList.remove("font-large", "font-xl", "high-contrast");
  if (fontSize === "large") root.classList.add("font-large");
  if (fontSize === "xl") root.classList.add("font-xl");
  if (highContrast) root.classList.add("high-contrast");
}

export function useAccessibility() {
  const [state, setState] = useState<StoredState>(loadState);

  useEffect(() => {
    applyClasses(state.fontSize, state.highContrast);
  }, [state.fontSize, state.highContrast]);

  const toggleFontSize = useCallback(() => {
    setState((prev) => {
      const next: FontSize =
        prev.fontSize === "normal"
          ? "large"
          : prev.fontSize === "large"
            ? "xl"
            : "normal";
      const nextState = { ...prev, fontSize: next };
      saveState(nextState);
      return nextState;
    });
  }, []);

  const toggleHighContrast = useCallback(() => {
    setState((prev) => {
      const nextState = { ...prev, highContrast: !prev.highContrast };
      saveState(nextState);
      return nextState;
    });
  }, []);

  return {
    fontSize: state.fontSize,
    highContrast: state.highContrast,
    toggleFontSize,
    toggleHighContrast,
  };
}
