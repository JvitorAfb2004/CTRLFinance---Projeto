const isDev = process.env.NODE_ENV === "development";
const withPWA = isDev ? (config) => config : require("next-pwa")({ dest: "public" });

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = withPWA(nextConfig);
