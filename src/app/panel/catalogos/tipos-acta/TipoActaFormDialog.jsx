"use client";

import { useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { cn } from "@/lib/utils";
import { CampoFormulario, CLASE_TEXTO_LARGO_LINEA, Lista, VentanaChica } from "@/components/formulario";
import { CLASIFICACIONES, GRAVEDADES, RUTA_TIPOS_ACTA, mensajeServidor, textoActas } from "./rutas";

// Crear o editar un tipo de acta administrativa: VENTANA CHICA (docs/sistema-diseno.md), igual que Puestos. Mismos campos y
// reglas que la ventana «+» del acta (src/components/NewTipoActaModal.jsx): nombre, descripción, clasificación (falta o
// sanción) y gravedad (leve o grave). Se crea en la empresa elegida en la lista.
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const VACIO = { nombre_tipo: "", descripcion: "", clasificacion: "falta", gravedad: "leve" };

export default function TipoActaFormDialog({ open, setOpen, tipo, idEmpresa, nombreEmpresa = "", tipos = [], alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [datos, setDatos] = useState(VACIO);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDatos(tipo ? {
      nombre_tipo: tipo.nombre_tipo ?? "",
      descripcion: tipo.descripcion ?? "",
      clasificacion: tipo.clasificacion || "falta",
      gravedad: tipo.gravedad || "leve",
    } : VACIO);
    setError("");
  }, [tipo, open]);

  const cambiar = (campo) => (valor) => { setDatos((d) => ({ ...d, [campo]: valor })); if (campo === "nombre_tipo") setError(""); };

  const guardar = async () => {
    const nombre = datos.nombre_tipo.trim();
    if (!nombre) return setError("Escribe el nombre del tipo de acta.");
    const repetido = tipos.some((t) => normal(t.nombre_tipo) === normal(nombre) && t.id_tipo_acta !== tipo?.id_tipo_acta);
    if (repetido) return setError("Ya existe un tipo de acta con ese nombre.");
    const cuerpo = { nombre_tipo: nombre, descripcion: datos.descripcion.trim(), clasificacion: datos.clasificacion, gravedad: datos.gravedad };

    setGuardando(true);
    try {
      if (tipo) {
        await axios.put(`${RUTA_TIPOS_ACTA}/${tipo.id_tipo_acta}`, { id_empresa: tipo.id_empresa, ...cuerpo });
        enqueueSnackbar("Tipo de acta actualizado correctamente", { variant: "success" });
      } else {
        await axios.post(`${RUTA_TIPOS_ACTA}/create`, { id_empresa: Number(idEmpresa), ...cuerpo });
        enqueueSnackbar("Tipo de acta creado correctamente", { variant: "success" });
      }
      await alGuardar?.();
      setOpen(false);
    } catch (err) {
      const mensaje = mensajeServidor(err, "No se pudo guardar el tipo de acta.");
      setError(mensaje);
      enqueueSnackbar(mensaje, { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const usadas = Number(tipo?.usadas) || 0;
  return (
    <VentanaChica
      abierta={open}
      alCambiar={setOpen}
      titulo={tipo ? "Editar tipo de acta" : "Nuevo tipo de acta"}
      descripcion={nombreEmpresa
        ? `Los tipos de acta se eligen al levantar un acta administrativa en ${nombreEmpresa}.`
        : "Los tipos de acta se eligen al levantar un acta administrativa."}
      alGuardar={guardar}
      guardando={guardando}
      deshabilitado={!datos.nombre_tipo.trim()}
    >
      <CampoFormulario id="tipo-acta-nombre" etiqueta="Nombre del tipo" obligatorio error={error || null}
        ayuda={usadas > 0 ? `Lo usan ${textoActas(usadas)}: verán el nombre nuevo.` : null}>
        {(p) => (
          <input {...p} placeholder="Ej.: Falta injustificada" value={datos.nombre_tipo} maxLength={120}
            onChange={(e) => cambiar("nombre_tipo")(e.target.value)} autoFocus />
        )}
      </CampoFormulario>
      <CampoFormulario id="tipo-acta-descripcion" etiqueta="Descripción">
        {(p) => (
          <textarea {...p} className={cn(p.className, CLASE_TEXTO_LARGO_LINEA)} rows={1} placeholder="Describe brevemente este tipo de acta"
            value={datos.descripcion} onChange={(e) => cambiar("descripcion")(e.target.value)} />
        )}
      </CampoFormulario>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="tipo-acta-clasificacion" etiqueta="Clasificación" obligatorio>
          {(p) => <Lista {...p} opciones={CLASIFICACIONES} valor={datos.clasificacion} onCambio={cambiar("clasificacion")} />}
        </CampoFormulario>
        <CampoFormulario id="tipo-acta-gravedad" etiqueta="Gravedad" obligatorio>
          {(p) => <Lista {...p} opciones={GRAVEDADES} valor={datos.gravedad} onCambio={cambiar("gravedad")} />}
        </CampoFormulario>
      </div>
    </VentanaChica>
  );
}
