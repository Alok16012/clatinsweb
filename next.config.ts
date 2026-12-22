import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      // Admin screens and customer invoices/quotations must never show up in search.
      ...["/admin/:path*", "/d/:path*"].map((source) => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      })),
    ];
  },
};

export default nextConfig;
