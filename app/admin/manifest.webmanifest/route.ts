export function GET() {
  return Response.json(
    {
      id: "/admin",
      name: "BG GREEN YARD — Admin",
      short_name: "BG Admin",
      description: "Защищённое управление BG GREEN YARD / Защитено управление",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      background_color: "#f4f7f2",
      theme_color: "#16432d",
      lang: "ru",
      icons: [
        {
          src: "/admin-icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/admin-icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/admin-icons/maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
      shortcuts: [
        { name: "Заявки / Запитвания", url: "/admin?section=inquiries" },
        { name: "Галерея / Галерия", url: "/admin?section=gallery" },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
