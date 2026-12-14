import "server-only";
import { getMessages, type Locale, type Messages } from "@/lib/i18n";
import { publicContent, localized } from "./public";
import { CONTACT } from "@/lib/contact";
export async function cmsMessages(locale: Locale): Promise<Messages> {
  const messages = structuredClone(getMessages(locale));
  const { documents } = await publicContent();
  for (const doc of documents.filter(
    (d) => d.kind === "translation" && d.published,
  )) {
    for (const [key, value] of Object.entries(
      localized(doc, locale).texts || {},
    )) {
      const parts = key.split(".");
      if (
        parts.some((p) => ["__proto__", "prototype", "constructor"].includes(p))
      )
        continue;
      let target: Record<string, unknown> = messages as unknown as Record<
        string,
        unknown
      >;
      for (const part of parts.slice(0, -1)) {
        if (!target[part] || typeof target[part] !== "object") {
          target = {};
          break;
        }
        target = target[part] as Record<string, unknown>;
      }
      const last = parts.at(-1)!;
      if (typeof target[last] === "string") target[last] = value;
    }
  }
  return messages;
}
export async function cmsContacts(locale: Locale) {
  const { documents } = await publicContent();
  const doc = documents.find(
    (d) => d.kind === "settings" && d.slug === "contacts" && d.published,
  );
  return doc ? localized(doc, locale).contact || CONTACT : CONTACT;
}
