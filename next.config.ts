import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  images: {
    // Pictures uploaded from the admin panel.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
    minimumCacheTTL: 2678400,
  },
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

export default function config(phase: string) {
  // Pages are built from the database; without its keys the live site would show sample data.
  if (phase === PHASE_PRODUCTION_BUILD && process.env.NETLIFY && !(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on Netlify with the Builds scope.");
  }
  return nextConfig;
}
