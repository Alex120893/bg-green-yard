"use client";
import { useEffect } from "react";
export function sendSiteEvent(
  name: "calculator_use" | "generate_lead" | "phone_click" | "contact_click",
  parameters: Record<string, string> = {},
) {
  const gtag = (
    window as Window & {
      gtag?: (
        command: string,
        name: string,
        params: Record<string, string>,
      ) => void;
    }
  ).gtag;
  gtag?.("event", name, parameters);
}
export function CmsAnalyticsEvents() {
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (!target) return;
      const href = target.getAttribute("href") || "";
      if (href.startsWith("tel:")) sendSiteEvent("phone_click");
      else if (
        href.startsWith("mailto:") ||
        /^\/(bg|en)\/contact(?:[?#]|$)/.test(href)
      )
        sendSiteEvent("contact_click");
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  return null;
}
