
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ODDSCOPE | Sports Intelligence",
  description:
    "See beyond the odds. Intelligent football predictions and sports analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
