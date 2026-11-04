import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    /* The API and its media stay on the Express server. Proxying keeps the
       browser on one origin, so the session cookie is first-party. */
    return [
      { source: "/api/:path*", destination: "http://localhost:4000/api/:path*" },
      { source: "/media/:path*", destination: "http://localhost:4000/media/:path*" },
    ];
  },
};

export default nextConfig;
