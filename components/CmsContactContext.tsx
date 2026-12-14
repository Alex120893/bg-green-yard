"use client";
import { createContext, useContext } from "react";
import { CONTACT } from "@/lib/contact";
export type Contacts = { [K in keyof typeof CONTACT]: string } & {
  whatsapp?: string;
};
const ContactContext = createContext<Contacts>(CONTACT);
export function CmsContactProvider({
  value,
  children,
}: {
  value: Contacts;
  children: React.ReactNode;
}) {
  return (
    <ContactContext.Provider value={value}>{children}</ContactContext.Provider>
  );
}
export function useContacts() {
  return useContext(ContactContext);
}

export type Appearance = { logo: string; season: "auto" | "winter" | "off" };
const AppearanceContext = createContext<Appearance>({
  logo: "",
  season: "auto",
});
export function AppearanceProvider({
  value,
  children,
}: {
  value: Appearance;
  children: React.ReactNode;
}) {
  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}
export function useAppearance() {
  return useContext(AppearanceContext);
}
