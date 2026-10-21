import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@zion/theme"],
  serverExternalPackages: ["firebase-admin"],
  async redirects() {
    return [
      { source: "/trivia-sets", destination: "/trivia", permanent: false },
      { source: "/trivia-sets/:id", destination: "/trivia/:id", permanent: false },
    ];
  },
};

export default nextConfig;
