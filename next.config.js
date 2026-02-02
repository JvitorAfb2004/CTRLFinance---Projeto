const isDev = process.env.NODE_ENV === "development";
const enablePWA = process.env.NEXT_PWA === "true" && !isDev;
let withPWA = (config) => config;

if (enablePWA) {
  try {
    withPWA = require("next-pwa")({ dest: "public" });
  } catch (err) {
    console.warn("next-pwa desativado: dependências não disponíveis.");
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = withPWA(nextConfig);
