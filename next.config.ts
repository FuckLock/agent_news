import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingExcludes: {
    "/*": [".data/**/*", ".codex/**/*", ".agents/**/*", "design-exports/**/*"],
  },
  reactStrictMode: true,
};

export default nextConfig;
