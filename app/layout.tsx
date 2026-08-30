import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MDM — The Living Atelier",
  description:
    "A parent-led, multimodal STEM research prototype where children draw, explore, explain, and revise.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
