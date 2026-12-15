import React from "react";
import { Search } from "lucide-react";
import {
  BUSCADOR,
  BUSCADOR_CAMPO,
  BUSCADOR_ICONO,
  FILA_FILTROS,
} from "@/components/tabla/estandar/estilos";

const SELECT =
  "h-10 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-[13px] font-semibold text-slate-700 focus:border-[#2563eb] focus:outline-none";

export default function Filters({ setFilter }) {
  const handleChange = (e) => setFilter((st) => ({ ...st, status: e.target.value }));
  const handleSearchChange = (e) => setFilter((st) => ({ ...st, search: e.target.value }));

  return (
    <div className={`${FILA_FILTROS} flex-1`}>
      <div className={BUSCADOR}>
        <Search className={BUSCADOR_ICONO} />
        <input
          placeholder="Buscar por nombre o correo…"
          onChange={handleSearchChange}
          className={`${BUSCADOR_CAMPO} h-10 w-full rounded-xl border border-slate-200 text-base sm:text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none`}
        />
      </div>
      <select defaultValue="Todos" onChange={handleChange} className={SELECT}>
        <option value="Todos">Todos los estados</option>
        <option value="Activo">Activo</option>
        <option value="Inactivo">Inactivo</option>
      </select>
    </div>
  );
}
