import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Typeform — Make every question count",
  description: "Create thoughtful forms and turn answers into understanding.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
