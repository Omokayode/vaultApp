import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Command Vault",
  description: "MongoDB-backed command storage for your shell commands",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
