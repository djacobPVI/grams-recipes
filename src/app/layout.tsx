import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Grandma's Recipes",
  description: "Your family's handwritten recipes, saved and cookable.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="border-b border-black/10">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="font-serif text-2xl font-bold">
              Grandma&rsquo;s Recipes
            </Link>
            <Link
              href="/recipes/new"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
            >
              Add a recipe
            </Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
