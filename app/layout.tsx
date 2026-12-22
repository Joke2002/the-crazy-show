import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = { title: "THE CRAZY SHOW", description: "Аудиторияны жарган мини-оюн шоусу. QR кодду сканерле да, ойно.", icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1a1030" };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="ky"><body>{children}</body></html>; }
