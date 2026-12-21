import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure node:sqlite works cleanly in server components / API routes
  serverExternalPackages: [],
};

export default nextConfig;
