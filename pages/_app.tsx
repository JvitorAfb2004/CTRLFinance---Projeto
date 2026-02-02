import type { AppProps } from "next/app";

import { HeroUIProvider } from "@heroui/system";
import { I18nProvider } from "@react-aria/i18n";
import { useRouter } from "next/router";
import { ThemeProvider } from "next-themes";

import { fontSans, fontMono } from "@/config/fonts";
import { AuthProvider } from "@/contexts/auth-context";
import { ManagementProvider } from "@/contexts/management-context";
import "@/styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  return (
    <HeroUIProvider navigate={router.push}>
      <I18nProvider locale="pt-BR">
        <ThemeProvider attribute="class" defaultTheme="light">
          <AuthProvider>
            <ManagementProvider>
              <Component {...pageProps} />
            </ManagementProvider>
          </AuthProvider>
        </ThemeProvider>
      </I18nProvider>
    </HeroUIProvider>
  );
}

export const fonts = {
  sans: fontSans.style.fontFamily,
  mono: fontMono.style.fontFamily,
};
