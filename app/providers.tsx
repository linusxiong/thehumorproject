"use client";

import { RouterProvider, ToastProvider } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { htmlLang, useLocale, type Messages } from "./locale";

const en = { skip: "Skip to main content" };

const messages: Messages<typeof en> = {
  en,
  es: { skip: "Saltar al contenido principal" },
  zh: { skip: "跳到主要内容" },
};

// Let HeroUI links and menu items use Next.js client-side navigation.
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = htmlLang[locale];
  }, [locale]);
  return (
    <RouterProvider navigate={(path) => router.push(path)}>
      {/* The first Tab stop on every page jumps past the header and admin navigation to <main id="main">, which
          every shell renders. It stays visually hidden until it has focus, then shows at the top left without
          shifting the page. */}
      <a href="#main"
        className="fixed top-3 left-3 z-50 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-lg outline-2 outline-offset-2 outline-focus [&:not(:focus-within,:active)]:sr-only">
        {messages[locale].skip}
      </a>
      {children}
      <ToastProvider />
    </RouterProvider>
  );
}
