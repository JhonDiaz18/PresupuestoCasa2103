import { z } from "zod";

/** "1.234.567" → 1234567 (COP sin decimales). Acepta 0. */
export const esquemaPesos = z
  .string()
  .transform((v) => (v.trim() === "" ? 0 : Number(v.replace(/\D/g, ""))))
  .refine((n) => Number.isFinite(n) && n >= 0, "Escribe un valor válido.")
  .refine((n) => n < 1e12, "El valor es demasiado grande.");

/** Porcentaje que asume quien pagó: "50", "33,33" → número entre 0 y 100. */
export const esquemaPorcentaje = z
  .string()
  .trim()
  .min(1, "Escribe el reparto.")
  .transform((v) => Number(v.replace(",", ".")))
  .refine((n) => Number.isFinite(n) && n >= 0 && n <= 100, "El reparto debe estar entre 0% y 100%.")
  .transform((n) => Math.round(n * 100) / 100);

/** Periodo "2027-01-01" (primer día del mes). */
export const esquemaPeriodo = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-01$/, "Mes inválido.");

/** Color "#a1b2c3". */
export const esquemaColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Elige un color válido.")
  .transform((c) => c.toLowerCase());
