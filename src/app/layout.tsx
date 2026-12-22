import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SecondChance — Give everyday objects a new life",
  description:
    "Snap a photo of an object to decide whether to transform, recycle, donate, or safely dispose of it—with step-by-step guidance.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2d7a53",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased selection:bg-mint selection:text-forest">
        {children}
      </body>
    </html>
  );
}
