import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kaveri AI", short_name: "Kaveri", start_url: "/app", display: "standalone",
    background_color: "#ffffff", theme_color: "#0c5c41",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
