import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// What a page of this site may load: only what the site itself serves. Pages are static, so Next's own
// inline scripts need 'unsafe-inline' (node_modules/next/dist/docs, "Content Security Policy", without nonces).
// Something from another address (a newsletter form, a video player) needs its own entry here.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The Walled Garden turns with the phone, so the motion sensors are not on this list.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/cv",
        destination: "/Vadim_Pugin_CV.pdf",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      // The Walled Garden is a static WebGL piece kept in public/walled-garden.
      // Vadim's address for it is /walledgarden (Dec 16); /walled-garden opens the same page.
      {
        source: "/walledgarden",
        destination: "/walled-garden/index.html",
      },
      {
        source: "/walled-garden",
        destination: "/walled-garden/index.html",
      },
    ];
  },
};

export default nextConfig;
