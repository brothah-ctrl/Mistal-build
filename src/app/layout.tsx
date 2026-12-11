import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DOTHOST.CO — Build your storefront with AI",
  description:
    "Mistral-powered multi-tenant storefront builder for South Africa. Prompt to live .co.za site in minutes, order checkout on WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body>{children}</body>
    </html>
  );
}
