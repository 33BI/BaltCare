import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BaltCare",
    short_name: "BaltCare",
    description: "Find and book healthcare providers in Latvia, Lithuania and Estonia.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#f2f8fb",
    theme_color: "#073b56",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
    shortcuts: [
      { name: "Find a doctor", url: "/en/doctors" },
      { name: "My appointments", url: "/en/account/appointments" },
    ],
  };
}
