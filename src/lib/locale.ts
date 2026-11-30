import { useSyncExternalStore } from "react";

export type Locale = "zh-CN" | "en";

const STORAGE_KEY = "lueyu:locale";

let current: Locale = "zh-CN";
const listeners = new Set<() => void>();

function readInitialLocale(): Locale {
  if (typeof window === "undefined") return "zh-CN";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "zh-CN") return stored;
  } catch {
    // Ignore storage errors
  }
  return "zh-CN";
}

function applyLocale(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

export function initLocale(): void {
  current = readInitialLocale();
  applyLocale(current);
}

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale): void {
  if (locale !== "zh-CN" && locale !== "en") return;
  if (current === locale) return;
  current = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
  applyLocale(locale);
  for (const listener of listeners) listener();
}

export function toggleLocale(): void {
  setLocale(current === "zh-CN" ? "en" : "zh-CN");
}

function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getLocale, () => "zh-CN");
}
