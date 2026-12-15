import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/cv",
        destination: "/Vadim_Pugin_CV.pdf",
        permanent: false,
      },
      {
        source: "/walledgarden",
        destination: "/walled-garden",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      // The Walled Garden is a static WebGL piece kept in public/walled-garden.
      {
        source: "/walled-garden",
        destination: "/walled-garden/index.html",
      },
    ];
  },
};

export default nextConfig;
