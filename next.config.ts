import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
const legacyKassaHost = process.env.KASSA_LEGACY_HOST?.trim();

const nextConfig: NextConfig = {
  turbopack: {
    root: appRoot,
  },
  output: "standalone",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';" },
        ],
      },
    ];
  },
  async redirects() {
    if (!appUrl || !legacyKassaHost) return [];
    return [
      {
        source: "/",
        has: [{ type: "host", value: legacyKassaHost }],
        destination: `${appUrl}/kassa`,
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: legacyKassaHost }],
        destination: `${appUrl}/kassa/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
