import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allows an isolated QA build (NEXT_DIST_DIR=.next-qa) without clobbering a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [65, 70, 72, 75, 80, 90],
    deviceSizes: [480, 640, 828, 1080, 1280, 1600, 1920, 2400],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    optimizePackageImports: ["@react-three/drei"],
  },
};

export default nextConfig;
