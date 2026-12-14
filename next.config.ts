import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The artist CV is a page now; the earlier link from the Haystack form goes there too.
      { source: "/artistcv", destination: "/cv", permanent: false },
      { source: "/press-kit", destination: "/press", permanent: false },
    ];
  },
};

export default nextConfig;
