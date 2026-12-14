"use client";
import { useEffect, useEffectEvent } from "react";
export function usePreviewDialog(open: boolean, onClose: () => void) {
  const close = useEffectEvent(() => onClose());
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = document.querySelector<HTMLElement>("[data-preview-dialog]");
    root?.querySelector<HTMLElement>("button")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
        return;
      }
      if (event.key === "Tab" && root) {
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(
            "button:not(:disabled),select,iframe,a[href]",
          ),
        );
        if (event.shiftKey && document.activeElement === items[0]) {
          event.preventDefault();
          items.at(-1)?.focus();
        } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
          event.preventDefault();
          items[0]?.focus();
        }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key, true);
      previous?.focus();
    };
  }, [open]);
}
