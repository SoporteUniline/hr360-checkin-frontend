"use client";

// Organigrama (OT-005 · R1): panel «Diseñar». El estilo se guarda por empresa (PUT /checador/organigrama/diseno);
// la persona elegida se puede mover con «Reporta a» (la otra forma, además de arrastrar; sirve en teléfono).
const TARJETAS = [["foto", "Foto grande"], ["compacta", "Compacta"], ["fotos", "Solo fotos"]];

export default function PanelDiseno({ diseno, alCambiar, estado, elegida, personas, alPedirCambio }) {
  const opciones = elegida ? personas.filter((p) => p.id !== elegida.id) : [];
  const marcar = (clave) => (e) => alCambiar({ ...diseno, mostrar: { ...diseno.mostrar, [clave]: e.target.checked } });
  return (
    <aside className="space-y-5 rounded-2xl border border-gray-200 bg-white p-4 lg:w-72 lg:flex-none" aria-label="Diseño del organigrama" data-panel-diseno>
      <div>
        <h2 className="text-base font-semibold text-slate-900">Diseño</h2>
        <p className="text-[13px] text-slate-500">Cómo se ve el organigrama de esta empresa.</p>
        {estado ? <p role="status" className="mt-1 text-[13px] text-slate-500" data-estado-diseno>{estado}</p> : null}
      </div>
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-slate-600">Tarjeta</legend>
        <div className="inline-flex flex-wrap gap-1 rounded-[10px] bg-[#e8ebf3] p-1">
          {TARJETAS.map(([id, texto]) => (
            <button key={id} type="button" aria-pressed={diseno.tarjeta === id} onClick={() => alCambiar({ ...diseno, tarjeta: id })}
              className={`min-h-9 rounded-lg px-3 text-sm ${diseno.tarjeta === id ? "bg-white font-semibold text-slate-900 shadow-sm" : "text-slate-600"}`}>
              {texto}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block text-[13px] font-semibold text-slate-600">
        Color por
        <select className="mt-1 block h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-base font-normal text-slate-900 sm:text-sm"
          value={diseno.color} onChange={(e) => alCambiar({ ...diseno, color: e.target.value })}>
          <option value="depto">Departamento</option>
          <option value="unidad">Unidad de negocio</option>
        </select>
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-[13px] font-semibold text-slate-600">Mostrar</legend>
        {[["depto", "Departamento"], ["unidad", "Unidad de negocio"], ["vacantes", "Vacantes abiertas"]].map(([clave, texto]) => (
          <label key={clave} className="flex min-h-9 items-center gap-2 text-sm text-slate-800">
            <input type="checkbox" className="h-[18px] w-[18px] accent-[#2563eb]" checked={diseno.mostrar[clave]} onChange={marcar(clave)} />
            {texto}
          </label>
        ))}
      </fieldset>
      <div>
        <h3 className="mb-1 text-[13px] font-semibold text-slate-600">Cambiar a quién reporta</h3>
        {elegida ? (
          <label className="block text-sm text-slate-800">
            <b className="block">{elegida.nombre}</b>
            <span className="mt-2 block text-[13px] text-slate-600">Reporta a</span>
            <select data-reporta-a className="mt-1 block h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-base sm:text-sm"
              value={elegida.jefe != null && personas.some((p) => p.id === elegida.jefe) ? String(elegida.jefe) : ""}
              onChange={(e) => alPedirCambio(elegida, e.target.value ? personas.find((p) => p.id === Number(e.target.value)) : null)}>
              <option value="">Nadie (queda hasta arriba)</option>
              {opciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.puesto ? ` · ${p.puesto}` : ""}</option>)}
            </select>
          </label>
        ) : (
          <p className="text-[13px] text-slate-500">Toca una tarjeta, o arrastra una persona sobre otra para que le reporte.</p>
        )}
      </div>
    </aside>
  );
}
