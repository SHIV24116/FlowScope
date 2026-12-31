import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  transpilePackages: ["@flowscope/engine", "@flowscope/shared"],
};

export default nextConfig;
