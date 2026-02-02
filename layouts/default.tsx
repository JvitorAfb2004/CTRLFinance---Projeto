import type { ReactNode } from "react";

import { Head } from "./head";

import { ManagementGate } from "@/components/management-gate";
import { Navbar } from "@/components/navbar";

export default function DefaultLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <Head />
      <Navbar />
      <ManagementGate />
      <main className="container mx-auto flex-grow px-4 pt-8 pb-10 md:px-6">
        <div className="mx-auto w-full max-w-7xl rounded-[22px] bg-content1 px-4 py-8 md:px-6 min-h-[70vh]">
          {children}
        </div>
      </main>
      <footer className="w-full border-t border-default-200 py-4">
        <div className="container mx-auto max-w-6xl px-6 text-xs text-default-500">
          Feito por{" "}
          <a
            className="font-semibold text-foreground"
            href="https://joaovitorafb.site"
            rel="noreferrer"
            target="_blank"
          >
            JVITOR
          </a>
        </div>
      </footer>
    </div>
  );
}
