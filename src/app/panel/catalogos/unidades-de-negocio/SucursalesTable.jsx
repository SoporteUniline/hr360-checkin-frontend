"use client";

// Tabla de unidades de negocio, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md; referencia:
// permisos/PermisosTable.jsx). Una tarjeta (TARJETA_TABLA) con BarraTabla arriba (10/50/100 y «1–10 de N», antes
// TablePagination abajo) y la tabla: una línea por unidad (logotipo chico + nombre, Empresa con «Todas»), Editar y
// Eliminar con AccionesFila en la columna fija de la derecha. Misma consulta paginada del servidor de siempre.
import useSWR from "swr";
import { useEffect, useState } from "react";
import { Building2, Inbox } from "lucide-react";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";

export default function SucursalesTable({
  id_empresa,
  filter,
  swrKey,
  onEdit,
  onDelete,
  onTotalChange,
  onLoad,
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const key = `${swrKey}&page=${page}&limit=${limit}`;
  const { data, error, isLoading } = useSWR(key, fetcherWithToken, swr_config);
  const conEmpresa = id_empresa === "all";

  useEffect(() => {
    if (data?.total && onTotalChange) {
      onTotalChange(data.total);
    }
  }, [data?.total, onTotalChange]);

  const sucursales = data?.sucursales || [];
  useEffect(() => {
    if (onLoad) {
      onLoad(sucursales);
    }
  }, [sucursales]);

  let cuerpo;
  if (isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando unidades de negocio…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar unidades de negocio</p>;
  } else if (sucursales.length === 0) {
    cuerpo = (
      <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
        <p className="m-0 text-[13px] text-slate-500">No se encontraron unidades de negocio.</p>
      </div>
    );
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-unidades>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Unidad de negocio</th>
              {conEmpresa ? <th scope="col" className={TH}>Empresa</th> : null}
              <th scope="col" className={`${TH} w-full`} aria-hidden="true" />
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {sucursales.map((suc) => (
              <tr key={suc.id_unidad} className={FILA} data-unidad={suc.id_unidad}>
                <td className={CELDA_NOMBRE}>
                  <span className="flex items-center gap-2.5">
                    <Avatar className="h-7 w-7 rounded-lg border border-gray-200 bg-gray-50">
                      <AvatarImage src={suc.logotipo} alt={suc.nombre} className="object-contain p-0.5" />
                      <AvatarFallback className="rounded-lg bg-emerald-50 text-emerald-600">
                        <Building2 className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    {suc.nombre}
                  </span>
                </td>
                {conEmpresa ? <td>{suc.empresa_nombre || <span className={VACIO}>N/A</span>}</td> : null}
                <td />
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[
                    { accion: "editar", onClick: () => onEdit(suc, sucursales) },
                    { accion: "eliminar", onClick: () => onDelete(suc.id_unidad, key) },
                  ]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className={TARJETA_TABLA} aria-label="Unidades de negocio">
      <BarraTabla page={page} limit={limit} total={Number(data?.total ?? 0)} onPageChange={setPage} onLimitChange={setLimit} />
      {cuerpo}
    </section>
  );
}
