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
};

export default nextConfig;
