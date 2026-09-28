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
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
