"use client";
import { createContext, useContext } from "react";
import { CONTACT } from "@/lib/contact";
export type Contacts = { [K in keyof typeof CONTACT]: string };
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
