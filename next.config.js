const isDev = process.env.NODE_ENV === "development";
const enablePWA = process.env.NEXT_PWA === "true" && !isDev;
let withPWA = (config) => config;

if (enablePWA) {
  try {
    withPWA = require("next-pwa")({ dest: "public" });
  } catch (err) {
    // Silencia falha de dependências do PWA durante o build.
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = withPWA(nextConfig);
