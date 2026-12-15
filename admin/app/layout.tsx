import type { Metadata } from "next";
import logo from "./public/logo.jpeg";
import "./globals.css";

export const metadata: Metadata = {
  title: "Food Delivery Admin",
  description: "Food Delivery administration dashboard",
  icons: {
    icon: logo.src,
    apple: logo.src,
  },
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
