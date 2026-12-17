// Formatos de la interfaz (dinero COP sin decimales y fechas en español).

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const copConSigno = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

/** $ 50.000 */
export function formatoCOP(valor: number | string | null | undefined): string {
  return cop.format(Number(valor ?? 0));
}

/** +$ 50.000 / -$ 50.000 / $ 0 */
export function formatoSaldo(valor: number | string | null | undefined): string {
  return copConSigno.format(Math.round(Number(valor ?? 0)));
}

/** Convierte "2027-01-15" en una fecha UTC (sin corrimientos por zona horaria). */
function fechaUTC(iso: string): Date {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d ?? 1));
}

const nombreMesFmt = new Intl.DateTimeFormat("es-CO", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2027-01-01" → "Enero 2027" */
export function nombreMes(periodo: string): string {
  const texto = nombreMesFmt.format(fechaUTC(periodo)).replace(" de ", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const fechaCortaFmt = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2027-01-15" → "15 ene" */
export function fechaCorta(iso: string): string {
  return fechaCortaFmt.format(fechaUTC(iso)).replace(" de ", " ").replace(".", "");
}
