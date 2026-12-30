import type { Metadata, Viewport } from "next";
import { PwaController } from "@/components/pwa/pwa-controller";
import { appPath } from "@/lib/app-paths";
import "./globals.css";
import "./reader.css";

export const metadata: Metadata = {
  title: "Clube da Meia-Noite",
  description: "Sua estante pessoal, metas de leitura e clubes privados.",
  applicationName: "Clube da Meia-Noite",
  manifest: appPath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Meia-Noite",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: appPath("/favicon.svg"),
    shortcut: appPath("/favicon.svg"),
    apple: appPath("/icons/apple-touch-icon.png"),
  },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#070c17",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}<PwaController /></body>
    </html>
  );
}
