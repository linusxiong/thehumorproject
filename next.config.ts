import type { NextConfig } from "next";

// Low-risk security headers sent with every response. The script policy (script-src with per-request nonces) is
// still to come: it needs a report-only trial first, so this CSP only covers framing, <base>, and plugins.
const securityHeaders = [
  // Pages may be framed only by this site (clickjacking protection); X-Frame-Options covers older browsers.
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'none'; object-src 'none'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Google sign-in is a full-page redirect, so no flow needs a cross-origin opener.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

// All Supabase and Claude access runs on the server; no settings are exposed to the browser.
const nextConfig: NextConfig = {
  // AVIF first for browsers that accept it (smaller than WebP for the brand art), WebP for the rest.
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // API responses are private JSON that no other site should embed, even as a no-cors subresource.
      { source: "/api/:path*", headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }] },
    ];
  },
};

export default nextConfig;
