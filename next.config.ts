import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

// Accepts the address with or without https:// and a slash at the end.
const given = (process.env.BACKEND_URL ?? "").trim().replace(/\/+$/, "");
const backendUrl = given && !/^https?:\/\//.test(given) ? `https://${given}` : given;

// The site is built without these, so it can be online before the API is. Until then src/proxy.ts answers for the API.
if (process.env.VERCEL) {
  if (!backendUrl) console.warn("\nBACKEND_URL is not set: signing in will not work. Add the Render address in Vercel, then deploy again.\n");
  if (!process.env.KAVERI_PROXY_SECRET) console.warn("\nKAVERI_PROXY_SECRET is not set: visitors will share one rate limit. Copy it from Render, then deploy again.\n");
}

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isProduction ? "" : "'unsafe-eval' "}https://accounts.google.com https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://*.razorpay.com",
  // Loopback lets a copy running on the owner's computer reach its own local tools.
  `connect-src 'self' https://accounts.google.com https://oauth2.googleapis.com https://www.googleapis.com https://api.razorpay.com https://lumberjack.razorpay.com${isProduction && process.env.VERCEL ? "" : " http://127.0.0.1:8000 ws:"}`,
  "frame-src https://accounts.google.com https://api.razorpay.com https://checkout.razorpay.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

const movedPages: Array<[from: string, to: string]> = [
  ["/index.html", "/"],
  ["/beta", "/signup"],
  ["/promo", "/"],
  ["/workspace", "/app"],
  ["/dashboard", "/app"],
  ["/studio", "/app/training"],
  ["/dev", "/app/training"],
  ["/v3", "/app/training"],
  ["/setup", "/learn"],
  ["/roadmap", "/about"],
  ["/learn/how-to-fine-tune-llm-without-gpu", "/learn/train-without-a-gpu"],
  ["/learn/fine-tune-on-your-own-data", "/learn/prepare-your-data"],
  ["/learn/kaveri-ai-vs-colab", "/learn/train-without-a-gpu"],
  ["/learn/kaveri-ai-vs-chatbase", "/learn"],
  ["/learn-vram-calculator.html", "/learn/vram-calculator"],
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: { optimizePackageImports: ["@phosphor-icons/react"] },
  // The browser only ever talks to this site. Requests under /api are passed to the backend,
  // which keeps sign-in cookies first-party and avoids cross-site rules.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl || "http://127.0.0.1:8000"}/api/:path*` }];
  },
  async redirects() {
    const moved = movedPages.flatMap(([source, destination]) =>
      source.endsWith(".html")
        ? [{ source, destination, permanent: true }]
        : [
            { source, destination, permanent: true },
            { source: `${source}.html`, destination, permanent: true },
          ],
    );
    return [...moved, { source: "/:page([a-z-]+).html", destination: "/:page", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/((?!api/).*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
