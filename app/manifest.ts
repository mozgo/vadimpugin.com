import type { MetadataRoute } from "next";

// the engraved mark (Dec 23, Vadim: the favicon is the engraving logo, not a photograph)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vadim Pugin",
    short_name: "Vadim Pugin",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
