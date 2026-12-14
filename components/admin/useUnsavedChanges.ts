"use client";
import { useEffect, useRef } from "react";
// Single event shared by editors and internal section navigation. Only metadata
// about dirty state lives in memory; content is never persisted in browser storage.
export function useUnsavedChanges(dirty: boolean, message: string) {
  const current = useRef({ dirty, message });
  useEffect(() => {
    current.current = { dirty, message };
  }, [dirty, message]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (current.current.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const navigation = (e: Event) => {
      if (current.current.dirty && !window.confirm(current.current.message)) {
        e.preventDefault();
      }
    };
    const link = (e: MouseEvent) => {
      if (e.defaultPrevented || !(e.target instanceof Element)) return;
      const a = e.target.closest("a[href]") as HTMLAnchorElement | null;
      if (
        a &&
        a.target !== "_blank" &&
        !a.download &&
        current.current.dirty &&
        !window.confirm(current.current.message)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", leave);
    window.addEventListener("cms-before-navigate", navigation);
    document.addEventListener("click", link, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("cms-before-navigate", navigation);
      document.removeEventListener("click", link, true);
    };
  }, []);
}
export function allowAdminNavigation() {
  return window.dispatchEvent(
    new Event("cms-before-navigate", { cancelable: true }),
  );
}
