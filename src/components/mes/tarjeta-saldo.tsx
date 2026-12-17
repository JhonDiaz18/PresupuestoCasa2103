import type { FilaResumen } from "@/lib/datos-mes";
import { formatoCOP } from "@/lib/formato";
import { BotonSaldar } from "./boton-saldar";

type Props = {
  resumen: FilaResumen[];
  miembroActualId: string;
  periodo: string;
  esMesActual: boolean;
};

/**
 * Saldo acumulado en lenguaje natural, desde el punto de vista de quien mira.
 * El valor viene tal cual de resumen_mes (saldo > 0: el otro le debe a esta persona).
 */
export function TarjetaSaldo({ resumen, miembroActualId, periodo, esMesActual }: Props) {
  const yo = resumen.find((f) => f.miembro_id === miembroActualId);
  const otro = resumen.find((f) => f.miembro_id !== miembroActualId);
  const saldo = Number(yo?.saldo_acumulado ?? 0);
  const enPaz = Math.round(Math.abs(saldo)) === 0;
  const valor = formatoCOP(Math.abs(saldo));

  let titulo: React.ReactNode;
  let subtitulo: string;
  let estilo: string;
  if (enPaz || !otro) {
    titulo = "Están a paz y salvo";
    subtitulo = "Nadie le debe nada a nadie.";
    estilo = "bg-teal-700";
  } else if (saldo > 0) {
    titulo = (
      <>
        {otro.nombre} te debe <span className="whitespace-nowrap">{valor}</span>
      </>
    );
    subtitulo = "Saldo acumulado hasta este mes.";
    estilo = "bg-emerald-700";
  } else {
    titulo = (
      <>
        Le debes <span className="whitespace-nowrap">{valor}</span> a {otro.nombre}
      </>
    );
    subtitulo = "Saldo acumulado hasta este mes.";
    estilo = "bg-rose-700";
  }

  // Quién paga el abono al saldar: el que debe.
  const deudor = saldo < 0 ? yo : otro;
  const acreedor = saldo < 0 ? otro : yo;

  return (
    <section className={`flex flex-col gap-4 rounded-3xl p-5 text-white shadow-sm ${estilo}`}>
      <div className="flex flex-col gap-1">
        <p className="text-2xl leading-tight font-semibold">{titulo}</p>
        <p className="text-sm text-white/80">{subtitulo}</p>
      </div>
      {!enPaz && otro && deudor && acreedor &&
        (esMesActual ? (
          <BotonSaldar
            periodo={periodo}
            descripcion={`${deudor.nombre} le paga ${valor} a ${acreedor.nombre}.`}
          />
        ) : (
          <p className="text-sm text-white/80">Para saldar cuentas, ve al mes actual.</p>
        ))}
    </section>
  );
}
