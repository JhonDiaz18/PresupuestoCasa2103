import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gastos de la Casa",
  applicationName: "Gastos de la Casa",
  description: "Gastos compartidos del hogar: quién pagó, presupuesto y quién le debe a quién.",
  // iPhone: al agregarla a la pantalla de inicio se abre como app, sin la barra de Safari.
  appleWebApp: { capable: true, title: "Gastos Casa", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Deja usar env(safe-area-inset-*) en celulares con muesca o barra de gestos.
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: extensiones del navegador (p. ej. LanguageTool) agregan
    // atributos a <html> y React avisaría de una diferencia que no es un error de la app.
    <html lang="es" suppressHydrationWarning className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
