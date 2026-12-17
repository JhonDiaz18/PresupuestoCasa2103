// Plan de cuotas de un préstamo. Lo usan el formulario (vista previa) y el
// servidor (al crear las cuotas), así los dos muestran exactamente lo mismo.
import { periodoDe, sumarMeses, ultimoDiaDelMes } from "@/lib/fechas";

export const MAX_CUOTAS = 60;

export type Cuota = { numero: number; fecha: string; valor: number };

/**
 * Reparte el valor (pesos enteros) en `n` cuotas mensuales iguales. Lo que sobra
 * de la división va en la última. La primera cuota es el mismo mes del préstamo,
 * el mismo día (o el último día del mes si ese día no existe, como el 31).
 */
export function planDeCuotas(valor: number, n: number, fecha: string): Cuota[] {
  const total = Math.round(valor);
  if (!Number.isInteger(n) || n < 1 || total < n) return [];
  const base = Math.floor(total / n);
  const dia = Number(fecha.slice(8, 10));
  const inicio = periodoDe(fecha);

  return Array.from({ length: n }, (_, i) => {
    const periodo = sumarMeses(inicio, i);
    const ultimo = ultimoDiaDelMes(periodo);
    const fechaCuota = `${periodo.slice(0, 8)}${String(Math.min(dia, Number(ultimo.slice(8, 10)))).padStart(2, "0")}`;
    return {
      numero: i + 1,
      fecha: fechaCuota,
      valor: i === n - 1 ? total - base * (n - 1) : base,
    };
  });
}

/** "Cuota 2 de 6 · Préstamo para el carro" */
export function descripcionCuota(numero: number, total: number, descripcionPrestamo: string) {
  return `Cuota ${numero} de ${total} · ${descripcionPrestamo}`.slice(0, 120);
}
