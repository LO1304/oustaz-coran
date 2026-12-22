import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OustazCoran — Récitation & Hifz",
    short_name: "OustazCoran",
    description:
      "Apprenez et récitez le Coran (Kamil de Darou Minane, Warsh & Hafs) en un seul lien.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#047857",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
