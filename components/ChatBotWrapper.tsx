"use client";

import { usePathname } from "next/navigation";
import { ChatBot } from "./ChatBot";

export function ChatBotWrapper() {
  const path = usePathname();
  return path.startsWith("/admin") ? null : <ChatBot />;
}
