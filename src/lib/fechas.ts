// Fechas y periodos. El "periodo" de un mes es siempre su primer día: "2027-01-01".
// Ojo: hoyBogota() lee la hora actual; en Server Components hay que llamarla
// después de un await io() (o de createClient(), que ya lo hace).

const ZONA = "America/Bogota";

/** Fecha de hoy en Bogotá, "YYYY-MM-DD". */
export function hoyBogota(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
}

/** "2027-01-15" → "2027-01-01" */
export function periodoDe(fecha: string): string {
  return `${fecha.slice(0, 7)}-01`;
}

/** Valida "?mes=2027-01" y devuelve su periodo; si no es válido, el mes actual. */
export function periodoDesdeParam(mes: string | string[] | undefined, hoy: string): string {
  const valor = Array.isArray(mes) ? mes[0] : mes;
  if (valor && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) return `${valor}-01`;
  return periodoDe(hoy);
}

/** Suma (o resta) meses a un periodo. */
export function sumarMeses(periodo: string, n: number): string {
  const [a, m] = periodo.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  return `${anio}-${String(mes).padStart(2, "0")}-01`;
}

/** "2027-01-01" → "2027-01" (para la URL). */
export function paramDePeriodo(periodo: string): string {
  return periodo.slice(0, 7);
}

/** Último día del mes de un periodo, "YYYY-MM-DD". */
export function ultimoDiaDelMes(periodo: string): string {
  const [a, m] = periodo.split("-").map(Number);
  const dia = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return `${periodo.slice(0, 7)}-${String(dia).padStart(2, "0")}`;
}
