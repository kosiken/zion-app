import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin"],
  async rewrites() {
    // Public devotional landing page (story-card QR codes point at /app).
    return [{ source: "/app", destination: "/app.html" }];
  },
  async redirects() {
    return [
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      { source: "/trivia-sets", destination: "/trivia", permanent: false },
      { source: "/trivia-sets/:id", destination: "/trivia/:id", permanent: false },
    ];
  },
  async headers() {
    // The mobile app downloads extra Bible translations from /bibles.
    return [
      {
        source: "/bibles/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=604800" },
        ],
      },
    ];
  },
};

export default nextConfig;
