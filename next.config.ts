import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["firebase-admin"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.syscom.mx", pathname: "/**" },
      { protocol: "https", hostname: "ftp3.syscom.mx", pathname: "/**" },
      { protocol: "https", hostname: "ftp4.syscom.mx", pathname: "/**" },
    ],
  },
  env: {
    NEXT_PUBLIC_PAYPAL_CLIENT_ID:
      process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? process.env.PAYPAL_CLIENT_ID ?? "",
  },
};

export default nextConfig;
