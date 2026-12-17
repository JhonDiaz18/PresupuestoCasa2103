import Link from "next/link";

/** Título de pantalla con enlace para volver al mes. */
export function Encabezado({ titulo, volverA }: { titulo: string; volverA: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link
        href={volverA}
        aria-label="Volver al mes"
        className="flex size-10 items-center justify-center rounded-full text-2xl text-slate-600 active:bg-slate-200"
      >
        ←
      </Link>
      <h1 className="text-xl font-semibold">{titulo}</h1>
    </div>
  );
}
