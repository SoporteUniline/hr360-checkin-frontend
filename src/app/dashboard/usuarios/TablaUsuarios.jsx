"use client";

import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { mutate } from "swr";
import axios from "@/lib/axios";
import { enqueueSnackbar } from "notistack";
import Cookies from "js-cookie";
import NuevoUsuario from "./NuevoUsuario";
import {
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA_CLIC,
  FILA_ENCABEZADO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  VACIO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

const status = { Activo: true, Inactivo: false };
const TONO_ESTADO = { Activo: "exito", Inactivo: "neutro", Nuevo: "info", Rechazado: "error" };

export default function TablaUsuarios({ data, setSelected, limit, page }) {
  return (
    <div className={TARJETA_TABLA}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th className={TH_NOMBRE}>Correo</th>
              <th className={TH}>Nombre</th>
              <th className={TH}>Teléfono</th>
              <th className={TH}>Estado</th>
              <th className={`${TH} text-center`}>Estatus</th>
              <th className={TH_ACCIONES}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {data?.length ? (
              data.map((item) => {
                const bloqueado = item.estado === "Rechazado";
                return (
                  <tr
                    key={item.id_usuario}
                    className={FILA_CLIC}
                    onClick={() => !bloqueado && setSelected(item.id_usuario)}
                  >
                    <td className={CELDA_NOMBRE}>{item?.correo || <span className={VACIO}>—</span>}</td>
                    <td>{item.nombre || <span className={VACIO}>—</span>}</td>
                    <td>{item.telefono || <span className={VACIO}>—</span>}</td>
                    <td><span className={etiqueta(TONO_ESTADO[item.estado] || "neutro")}>{item.estado || "—"}</span></td>
                    <td className="text-center" onClick={(e) => e.stopPropagation()}>
                      <EstatusSwitch item={item} limit={limit} page={page} />
                    </td>
                    <td className={CELDA_ACCIONES} onClick={(e) => e.stopPropagation()}>
                      {!bloqueado ? <NuevoUsuario editar values={item} limit={limit} page={page} /> : null}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan={6} className={SIN_DATOS}>No hay usuarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const EstatusSwitch = ({ item, limit, page }) => {
  const isActive = status[item.estado];
  const isNew = item.estado === "Nuevo";
  const [loading, setLoading] = useState(false);
  const token = Cookies.get("token");

  const handleChangeStatus = async () => {
    try {
      setLoading(true);
      await axios.put(
        `/users/cambiar-estado/${item.id_usuario}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      await mutate(`/users/user?page=${page}&limit=${limit}`);
      enqueueSnackbar("Se cambió el estado correctamente", { variant: "success" });
    } catch (error) {
      const errorMessage = error.response?.data?.error || "Error al cambiar estado";
      enqueueSnackbar(errorMessage, { variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return isNew ? null : (
    <Switch
      disabled={loading}
      checked={isActive}
      onClick={(e) => e.stopPropagation()}
      onCheckedChange={handleChangeStatus}
    />
  );
};
