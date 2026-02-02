import NextHead from "next/head";

import { siteConfig } from "@/config/site";

export const Head = () => {
  return (
    <NextHead>
      <title>{`${siteConfig.name} · Controle financeiro gratuito`}</title>
      <meta key="title" content={siteConfig.name} property="og:title" />
      <meta content={siteConfig.description} property="og:description" />
      <meta content={siteConfig.description} name="description" />
      <meta content="website" property="og:type" />
      <meta content="/logo.png" property="og:image" />
      <meta content="/logo.png" property="twitter:image" />
      <meta content="summary_large_image" name="twitter:card" />
      <meta content={siteConfig.name} name="twitter:title" />
      <meta content={siteConfig.description} name="twitter:description" />
      <meta content="CTRL Finance" name="application-name" />
      <meta
        content="controle financeiro, entradas, saídas, cartão, orçamento, gastos, finanças pessoais"
        name="keywords"
      />
      <meta content="#0b0b0b" name="theme-color" />
      <meta content="yes" name="apple-mobile-web-app-capable" />
      <meta content="yes" name="mobile-web-app-capable" />
      <meta content="CTRL Finance" name="apple-mobile-web-app-title" />
      <link href="/manifest.json" rel="manifest" />
      <link href="/icons/icon-192.png" rel="apple-touch-icon" />
      <meta
        key="viewport"
        content="viewport-fit=cover, width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0"
        name="viewport"
      />
      <link href="/favicon.ico" rel="icon" />
    </NextHead>
  );
};
