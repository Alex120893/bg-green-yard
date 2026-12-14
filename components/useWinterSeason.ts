"use client";

import { useAppearance } from "./CmsContactContext";
import { useSyncExternalStore } from "react";
import { isWinterSeason } from "@/lib/winter-season";

function subscribe(onChange: () => void) {
  // Also update tabs left open over a season boundary, without a new deployment.
  const interval = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getSnapshot = () => isWinterSeason();
// Keep SSR and initial hydration identical, including cached/static pages.
const getServerSnapshot = () => false;

export function useWinterSeason() {
  const automatic = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const { season } = useAppearance();
  return season === "winter" ? true : season === "off" ? false : automatic;
}
