const path = require('path');
const { buildInfo } = require('./scripts/build-info.js');
const appRoot = __dirname;
/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: appRoot },
  output: 'standalone',
  env: buildInfo(),
  poweredByHeader: false,
  async headers() {
    return [{
      // «Ҳамшира — анамнез» дастури ҳамшира кабинетида iframe да очилади — фақат шу сайт ичида (SAMEORIGIN).
      source: '/hamshira-ilova',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
        },
      ],
    }, {
      source: '/((?!hamshira-ilova$).*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-XSS-Protection', value: '1; mode=block' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
        // Skriptlarni cheklamaydigan, lekin clickjacking, <base> va plagin hujumlarini yopadigan CSP.
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
        },
      ],
    }];
  },
  async redirects() {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '');
    const legacyKassaHost = process.env.KASSA_LEGACY_HOST?.trim();
    if (!appUrl || !legacyKassaHost) return [];
    return [
      {
        source: '/',
        has: [{ type: 'host', value: legacyKassaHost }],
        destination: `${appUrl}/kassa`,
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: legacyKassaHost }],
        destination: `${appUrl}/kassa/:path*`,
        permanent: true,
      },
    ];
  },
};
module.exports = nextConfig;
