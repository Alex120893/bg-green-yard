import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";
export const metadata: Metadata = {
  title: "Администрирование — BG GREEN YARD",
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BG Admin", statusBarStyle: "default" },
  icons: {
    icon: "/admin-icons/icon-192.png",
    apple: "/admin-icons/icon-192.png",
  },
};
export const dynamic = "force-dynamic";
export default function AdminPage() {
  return <AdminPanel />;
}
