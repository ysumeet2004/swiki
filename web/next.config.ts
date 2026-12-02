import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Resumes are capped at 5 MB in the action; leave headroom for the multipart envelope.
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    // A stray package-lock.json in the home folder would otherwise be picked as the workspace root.
    root: path.resolve("."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
