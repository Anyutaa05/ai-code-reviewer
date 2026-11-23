import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "AI Code Reviewer",
  description: "AI-аналіз коду: помилки, безпека, якість",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <Suspense fallback={<div className="h-[57px] border-b bg-white" />}>
          <Navbar />
        </Suspense>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-slate-200 px-6 py-6 text-center text-sm text-slate-400 print:hidden">
          © AI Code Reviewer •{" "}
          <Link href="/privacy" className="hover:underline">
            Політика приватності
          </Link>{" "}
          •{" "}
          <Link href="/terms" className="hover:underline">
            Умови
          </Link>
        </footer>
      </body>
    </html>
  );
}
