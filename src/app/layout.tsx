import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

// [2026-06-08] Why: Wikiclaw rebrand. Changed: app title + favicon.
export const metadata: Metadata = {
  title: "Wikiclaw: AI Codebase Q&A",
  description:
    "Ask questions about any GitHub repository. Compare RAG and agentic search side by side.",
  icons: { icon: "/wikiclaw-logo.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body
        className={inter.className}
        suppressHydrationWarning
      >
        <NuqsAdapter>{children}</NuqsAdapter>
        <Toaster />
      </body>
    </html>
  );
}
