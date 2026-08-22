import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ColdCall CRM",
  description: "Cold-calling CRM to book meetings and sell your CRM/ERP",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas font-sans text-ink-900 antialiased">{children}</body>
    </html>
  );
}
