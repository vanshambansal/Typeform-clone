import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import localFont from "next/font/local";

const inter = localFont({
  src: "../../public/fonts/inter-variable.ttf",
  variable: "--font-form",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Typeform — Make every question count",
  description: "Create thoughtful forms and turn answers into understanding.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
