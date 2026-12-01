import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    // Next 16.3 caches Turbopack output in .next/cache, which Netlify restores
    // between deploys. A stale cached globals.css shipped new JavaScript with old
    // styles (the money receipt dialog had no CSS), so always compile fresh.
    turbopackFileSystemCacheForBuild: false,
    // The dev cache also kept serving an old globals.css after edits.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
