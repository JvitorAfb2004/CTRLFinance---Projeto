import type { ReactNode } from "react";

import NextLink from "next/link";
import { Button } from "@heroui/button";

import { Head } from "./head";

import { useAuth } from "@/contexts/auth-context";

export default function LandingLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const ctaHref = user ? "/dashboard" : "/login";
  const ctaLabel = user ? "Dashboard" : "Entrar";

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Head />
      <header className="sticky top-6 z-20">
        <div className="container mx-auto flex max-w-6xl justify-center px-6">
          <div className="flex items-center gap-3 rounded-full border border-default-200 bg-content1/90 px-6 py-3 backdrop-blur">
            <NextLink className="text-sm font-semibold tracking-tight" href="/">
              CTRL Finance
            </NextLink>
            <Button
              as={NextLink}
              className="bg-foreground text-background"
              href={ctaHref}
              radius="full"
              size="sm"
            >
              {ctaLabel}
            </Button>
            {user ? (
              <Button radius="full" size="sm" variant="bordered" onPress={logout}>
                Sair
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="container mx-auto flex flex-col gap-20 px-6 pb-12 pt-24">
        {children}
      </main>

      <footer className="border-t border-default-200 py-8">
        <div className="container mx-auto flex max-w-6xl flex-col gap-2 px-6 text-xs text-default-500">
          <p>
            Feito por{" "}
            <a
              className="font-semibold text-foreground"
              href="https://joaovitorafb.site"
              rel="noreferrer"
              target="_blank"
            >
              João Vitor
            </a>
          </p>
          <p>CNPJ 51856846000169</p>
        </div>
      </footer>
    </div>
  );
}
