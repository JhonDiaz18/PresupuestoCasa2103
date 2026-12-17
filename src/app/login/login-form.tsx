"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { enviarCorreo, verificarCodigo, type EstadoLogin } from "./actions";

const ERRORES_URL: Record<string, string> = {
  enlace: "El enlace no es válido o ya venció. Pide uno nuevo.",
  "sin-codigo": "El enlace llegó incompleto. Pide uno nuevo.",
};

const inicial: EstadoLogin = { paso: "correo", email: "" };

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const errorUrl = searchParams.get("error");

  const [estadoCorreo, accionCorreo, enviando] = useActionState(enviarCorreo, inicial);
  // "descartado" guarda el envío que el usuario decidió dejar atrás ("usar otro correo").
  // Un envío nuevo devuelve un objeto distinto, así que vuelve a mostrar el paso del código.
  const [descartado, setDescartado] = useState<EstadoLogin | null>(null);
  const enPasoCodigo = estadoCorreo.paso === "codigo" && estadoCorreo !== descartado;

  if (enPasoCodigo) {
    return (
      <FormCodigo
        key={estadoCorreo.email}
        estadoInicial={estadoCorreo}
        next={next}
        onCambiarCorreo={() => setDescartado(estadoCorreo)}
      />
    );
  }

  const error =
    (estadoCorreo.paso === "correo" ? estadoCorreo.error : undefined) ??
    (errorUrl ? ERRORES_URL[errorUrl] ?? errorUrl : undefined);

  return (
    <form action={accionCorreo} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">Correo</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={estadoCorreo.email}
          placeholder="tu@correo.com"
          className="h-12 rounded-xl border border-slate-300 bg-white px-4 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
      </label>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      <button
        type="submit"
        disabled={enviando}
        className="h-12 rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
      >
        {enviando ? "Enviando…" : "Enviarme el enlace"}
      </button>
      <p className="text-center text-sm text-slate-500">
        Solo pueden entrar los correos registrados en la casa.
      </p>
    </form>
  );
}

function FormCodigo({
  estadoInicial,
  next,
  onCambiarCorreo,
}: {
  estadoInicial: EstadoLogin;
  next: string;
  onCambiarCorreo: () => void;
}) {
  const [estado, accion, verificando] = useActionState(verificarCodigo, estadoInicial);

  return (
    <form action={accion} className="flex flex-col gap-4">
      {estado.aviso && <Mensaje tipo="ok">{estado.aviso}</Mensaje>}
      <p className="text-slate-600">
        Abre el enlace del correo en este dispositivo, o escribe aquí el código que llegó.
      </p>
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">Código</span>
        <input
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          required
          autoFocus
          placeholder="123456"
          className="h-12 rounded-xl border border-slate-300 bg-white px-4 text-center text-xl tracking-[0.4em] outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
      </label>
      {estado.error && <Mensaje tipo="error">{estado.error}</Mensaje>}
      <button
        type="submit"
        disabled={verificando}
        className="h-12 rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
      >
        {verificando ? "Verificando…" : "Entrar"}
      </button>
      <button
        type="button"
        onClick={onCambiarCorreo}
        className="h-10 text-sm font-medium text-teal-700"
      >
        Usar otro correo o pedir un correo nuevo
      </button>
    </form>
  );
}

function Mensaje({ tipo, children }: { tipo: "ok" | "error"; children: React.ReactNode }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={
        tipo === "error"
          ? "rounded-xl bg-red-50 p-3 text-sm text-red-800"
          : "rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
      }
    >
      {children}
    </p>
  );
}
