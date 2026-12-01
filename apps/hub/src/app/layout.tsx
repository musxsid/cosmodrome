import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cosmodrome — Living 3D Spatial OS",
  description:
    "Multi-domain 3D portfolio, adaptive game audio, and Go Zero-Trust microservices architecture.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
