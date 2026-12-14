"use client";

import React, { useState } from "react";
import TablaUsuarios from "./TablaUsuarios";
import Filters from "./Filters";
import useSWR, { mutate } from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import LoadingTable from "@/components/LoadingTable";
import ErrorPage from "@/components/ErrorPage";
import NuevoUsuario from "./NuevoUsuario";
import DetalleUsuario from "./DetalleUsuario";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";

export default function Usuarios() {
  const limit = 10;
  const [page, setPage] = useState(1);
  const { data, error, isLoading } = useSWR(
    `/users/user?page=${page}&limit=${limit}`,
    fetcherWithToken,
    swr_config,
  );

  const [filter, setFilter] = useState({ search: "", status: "Todos" });
  const [selected, setSelected] = useState(null);

  const handleSetFilter = (newFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  const usuariosFiltrados = React.useMemo(() => {
    if (!data?.data) return [];
    return data.data.filter((item) => {
      const q = filter.search.toLowerCase();
      const nombreMatch = item.nombre?.toLowerCase()?.includes(q);
      const correoMatch = item.correo?.toLowerCase()?.includes(q);
      const estadoMatch = filter.status === "Todos" || item.estado === filter.status;
      return (nombreMatch || correoMatch) && estadoMatch;
    });
  }, [data?.data, filter]);

  const onPageChange = async (value) => {
    setPage(value);
    await mutate(`/users/user?page=${value}&limit=${limit}`);
  };

  if (selected) {
    return <DetalleUsuario userId={selected} setSelected={setSelected} />;
  }

  return (
    <div className="space-y-5" data-vista="usuarios" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Administra las cuentas con acceso al panel: altas, estado y edición."
        acciones={<NuevoUsuario limit={limit} page={page} />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Filters setFilter={handleSetFilter} />
      </div>

      {isLoading ? (
        <LoadingTable rows={10} />
      ) : error ? (
        <ErrorPage message={error?.message} />
      ) : (
        <>
          <TablaUsuarios data={usuariosFiltrados} setSelected={setSelected} limit={limit} page={page} />
          <BarraTabla page={page} limit={limit} total={data?.total || 0} onPageChange={onPageChange} />
        </>
      )}
    </div>
  );
}
