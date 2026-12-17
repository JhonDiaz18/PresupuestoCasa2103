export function EsqueletoFormulario() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-label="Cargando">
      <div className="h-12 rounded-2xl bg-slate-200" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="h-11 rounded-xl bg-slate-200" />
        </div>
      ))}
      <div className="h-12 rounded-2xl bg-slate-200" />
    </div>
  );
}
