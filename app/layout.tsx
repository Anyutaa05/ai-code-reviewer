import type { Metadata } from "next";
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
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Suspense fallback={<div className="h-[57px] border-b bg-white" />}>
          <Navbar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
