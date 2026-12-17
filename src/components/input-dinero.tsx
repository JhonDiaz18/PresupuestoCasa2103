"use client";

import { useState } from "react";

const miles = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

function formatear(digitos: string) {
  return digitos ? miles.format(Number(digitos)) : "";
}

type Props = {
  name: string;
  defaultValue?: number | string | null;
  id?: string;
  required?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
  /** Avisa los dígitos cada vez que cambia el valor. */
  onCambio?: (digitos: string) => void;
};

/**
 * Campo de dinero en COP: abre el teclado numérico del celular y muestra
 * separadores de miles mientras se escribe ("1.250.000"). Envía solo dígitos.
 */
export function InputDinero({ name, defaultValue, className = "", onCambio, ...rest }: Props) {
  const inicial = defaultValue ? String(Math.round(Number(defaultValue))) : "";
  const [digitos, setDigitos] = useState(inicial);

  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500">
        $
      </span>
      <input
        {...rest}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={formatear(digitos)}
        onChange={(e) => {
          const nuevos = e.target.value.replace(/\D/g, "").slice(0, 12);
          setDigitos(nuevos);
          onCambio?.(nuevos);
        }}
        className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-7 text-base tabular-nums outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
      />
      <input type="hidden" name={name} value={digitos} />
    </div>
  );
}
