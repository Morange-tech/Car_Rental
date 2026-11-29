import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";


/**
 * Content Security Policy — pragmatic first pass for a Next.js app that
 * inlines its bootstrap script and renders JSON-LD. The upgrade path to a
 * nonce-based `script-src` (removing 'unsafe-inline') is documented in
 * docs/SECURITY_CHECKLIST.md. Images stay permissive (https:) because the
 * fleet photography is served from a CDN.
 */
const csp = [
  "default-src 'self'",
  // "script-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline' ${isProd ? "" : "'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // "font-src 'self' data:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  "media-src 'self'",
  // "connect-src 'self'",
  `connect-src 'self' ${apiUrl} ${isProd ? "" : "ws: http://localhost:*"}`,
  "frame-src https://www.openstreetmap.org",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

  // .map((directive) => directive.replace(/\s+/g, " ").trim())
  //   .filter(Boolean)
  //   .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86_400,
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" }, // matches nginx client_max_body_size
    agentUpgrade: "security",
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Immutable build assets
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Sensitive surfaces are never cached
      { source: "/dashboard/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
