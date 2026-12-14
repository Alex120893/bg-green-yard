import { readConfiguration } from "./configuration";
import {
  contactsSchema,
  socialSchema,
  hoursSchema,
  languagesSchema,
} from "./management-model";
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
  const textConfig = languagesSchema.safeParse(
    await readConfiguration("languages"),
  );
  if (textConfig.success)
    for (const [key, pair] of Object.entries(textConfig.data.texts)) {
      const parts = key.split(".");
      let target = messages as unknown as Record<string, unknown>;
      for (const part of parts.slice(0, -1)) {
        if (!target[part] || typeof target[part] !== "object") {
          target = {};
          break;
        }
        target = target[part] as Record<string, unknown>;
      }
      const last = parts.at(-1)!;
      if (typeof target[last] === "string") target[last] = pair[locale];
    }
  const hours = hoursSchema.safeParse(await readConfiguration("hours"));
  if (hours.success)
    messages.contact.hoursSchedule = hours.data.days.map((d) => ({
      day: locale === "bg" ? d.day_bg : d.day_en,
      hours: /^(closed|затворено)$/i.test(d.hours.trim())
        ? messages.contact.hoursClosed
        : d.hours,
    }));
  const contact = contactsSchema.safeParse(await readConfiguration("contacts"));
  if (contact.success && contact.data.address[locale])
    messages.footer.locationLine = contact.data.address[locale];
  return messages;
}
export async function cmsContacts(locale: Locale) {
  const { documents } = await publicContent();
  const doc = documents.find(
    (d) => d.kind === "settings" && d.slug === "contacts" && d.published,
  );
  const existing = doc ? localized(doc, locale).contact || CONTACT : CONTACT;
  const contact = contactsSchema.safeParse(await readConfiguration("contacts"));
  const social = socialSchema.safeParse(await readConfiguration("social"));
  return {
    ...existing,
    ...(contact.success
      ? {
          email: contact.data.email,
          phoneDisplay: contact.data.phoneDisplay,
          phoneTel: contact.data.phoneTel,
        }
      : {}),
    ...(social.success ? social.data : {}),
  };
}
