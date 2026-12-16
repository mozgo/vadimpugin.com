import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/cv",
        destination: "/Vadim_Pugin_CV.pdf",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      // The Walled Garden is a static WebGL piece kept in public/walled-garden.
      // Vadim's address for it is /walledgarden (Dec 16); /walled-garden opens the same page.
      {
        source: "/walledgarden",
        destination: "/walled-garden/index.html",
      },
      {
        source: "/walled-garden",
        destination: "/walled-garden/index.html",
      },
    ];
  },
};

export default nextConfig;
