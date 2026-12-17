import type { MetadataRoute } from "next";

// Manifiesto de la PWA: permite instalar la app en el celular ("Agregar a la pantalla de inicio").
// Se sirve en /manifest.webmanifest (el proxy lo deja pasar sin sesión, igual que /icons/).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gastos de la Casa",
    short_name: "Gastos Casa",
    description: "Gastos compartidos del hogar: quién pagó, presupuesto y quién le debe a quién.",
    lang: "es-CO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#0f766e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Nuevo movimiento",
        short_name: "Nuevo",
        url: "/movimientos/nuevo",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Presupuesto",
        url: "/presupuesto",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
