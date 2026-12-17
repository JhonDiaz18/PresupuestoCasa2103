import { Suspense } from "react";
import { ListaMovimientos } from "@/components/mes/lista-movimientos";
import { Pendientes } from "@/components/mes/pendientes";
import { PresupuestoMes } from "@/components/mes/presupuesto-mes";
import { ResumenPersonas } from "@/components/mes/resumen-personas";
import { SelectorMes } from "@/components/mes/selector-mes";
import { TarjetaSaldo } from "@/components/mes/tarjeta-saldo";
import { getMiembroActual } from "@/lib/auth";
import { cargarMes } from "@/lib/datos-mes";
import { hoyBogota, paramDePeriodo, periodoDe, periodoDesdeParam, sumarMeses } from "@/lib/fechas";
import { nombreMes } from "@/lib/formato";

// Pantalla "Mes actual" (o el mes elegido con ?mes=AAAA-MM).
export default function InicioPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<EsqueletoMes />}>
      <Mes searchParams={searchParams} />
    </Suspense>
  );
}

async function Mes({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { mes } = await searchParams;
  const miembro = await getMiembroActual();
  if (!miembro) return <SinVincular />;

  // hoyBogota() lee la hora: va después de getMiembroActual (que ya llamó a io()).
  const hoy = hoyBogota();
  const periodo = periodoDesdeParam(mes, hoy);
  const periodoActual = periodoDe(hoy);
  const esMesActual = periodo === periodoActual;

  const datos = await cargarMes(periodo);
  const pendientes = datos.movimientos.filter((m) => m.estado === "pendiente");
  const omitidos = datos.movimientos.filter((m) => m.estado === "omitido");
  const confirmados = datos.movimientos.filter((m) => m.estado === "confirmado");

  return (
    <div className="flex flex-col gap-6">
      <SelectorMes
        titulo={nombreMes(periodo)}
        anterior={paramDePeriodo(sumarMeses(periodo, -1))}
        siguiente={paramDePeriodo(sumarMeses(periodo, 1))}
        irAHoy={esMesActual ? null : paramDePeriodo(periodoActual)}
      />

      {datos.errores.length > 0 && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">Hubo problemas al cargar el mes:</p>
          <ul className="list-disc pl-5">
            {datos.errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <TarjetaSaldo
        resumen={datos.resumen}
        miembroActualId={miembro.id}
        periodo={periodo}
        esMesActual={esMesActual}
      />

      <Pendientes
        pendientes={pendientes}
        omitidos={omitidos}
        miembros={datos.miembros}
        miembroActualId={miembro.id}
      />

      <ResumenPersonas resumen={datos.resumen} />

      <PresupuestoMes filas={datos.presupuesto} />

      <ListaMovimientos movimientos={confirmados} miembros={datos.miembros} />
    </div>
  );
}

function SinVincular() {
  return (
    <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
      Iniciaste sesión, pero tu correo no está vinculado a ningún miembro de la casa. Revisa que el
      correo de la tabla <code>miembros</code> sea igual al de tu usuario.
    </p>
  );
}

function EsqueletoMes() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-label="Cargando el mes">
      <div className="mx-auto h-8 w-40 rounded-lg bg-slate-200" />
      <div className="h-32 rounded-3xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-44 rounded-2xl bg-slate-200" />
        <div className="h-44 rounded-2xl bg-slate-200" />
      </div>
      <div className="h-40 rounded-2xl bg-slate-200" />
    </div>
  );
}
