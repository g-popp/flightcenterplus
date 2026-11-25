import type { NextConfig } from "next";

// Für GitHub Pages wird statisch exportiert und unter /<repo> ausgeliefert.
const basePath = process.env.PAGES_BASE_PATH ?? "";
const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  // Cache Components (PPR) ist mit dem statischen Export nicht kombinierbar.
  cacheComponents: !isPages,
  ...(!isPages && { partialPrefetching: true }),
  ...(isPages && {
    output: "export",
    basePath,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
