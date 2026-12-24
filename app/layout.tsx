import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Saathi | Website Leads",
  description: "Local businesses ke website leads dhoondho aur follow up manage karo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}
