"use client";

import { useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import { categoriasApi } from "@/lib/expedienteApi";
import { cn } from "@/lib/utils";
import { CampoFormulario, CLASE_TEXTO_LARGO_LINEA, VentanaChica } from "@/components/formulario";
import { COLOR_INICIAL, mensajeServidor } from "./rutas";

// Crear o editar una categoría del expediente del empleado: VENTANA CHICA. Mismos datos que «Configurar categorías» del
// expediente (PanelEmpleadoDocumentos.jsx): nombre, color y descripción. Las de sistema no se editan (el servidor no lo
// permite). Si el nombre parece prueba de embarazo o de VIH, el servidor avisa (art. 133 LFT) y se muestra el aviso.
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const VACIO = { nombre: "", descripcion: "", color: COLOR_INICIAL };

export default function CategoriaExpedienteFormDialog({ open, setOpen, categoria, idEmpresa, nombreEmpresa = "", categorias = [], alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [datos, setDatos] = useState(VACIO);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDatos(categoria
      ? { nombre: categoria.nombre ?? "", descripcion: categoria.descripcion ?? "", color: categoria.color || COLOR_INICIAL }
      : VACIO);
    setError("");
  }, [categoria, open]);

  const cambiar = (campo) => (e) => { setDatos((d) => ({ ...d, [campo]: e.target.value })); if (campo === "nombre") setError(""); };

  const guardar = async () => {
    const nombre = datos.nombre.trim();
    if (!nombre) return setError("Escribe el nombre de la categoría.");
    const repetida = categorias.some((c) => normal(c.nombre) === normal(nombre) && c.id !== categoria?.id);
    if (repetida) return setError("Ya existe una categoría con ese nombre.");
    const cuerpo = { nombre, descripcion: datos.descripcion.trim(), color: datos.color };

    setGuardando(true);
    try {
      let r;
      if (categoria) {
        r = await categoriasApi.actualizar(categoria.id, cuerpo);
      } else {
        // Al final de la lista (el orden se cambia con las flechas).
        const orden = categorias.reduce((max, c) => Math.max(max, Number(c.orden) || 0), 0) + 1;
        r = await categoriasApi.crear(idEmpresa, { ...cuerpo, orden });
      }
      if (r?.aviso) enqueueSnackbar(`${categoria ? "Categoría actualizada" : "Categoría creada"}. Atención: ${r.aviso}`, { variant: "warning" });
      else enqueueSnackbar(categoria ? "Categoría actualizada correctamente" : "Categoría creada correctamente", { variant: "success" });
      await alGuardar?.();
      setOpen(false);
    } catch (err) {
      const mensaje = mensajeServidor(err, "No se pudo guardar la categoría.");
      setError(mensaje);
      enqueueSnackbar(mensaje, { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica
      abierta={open}
      alCambiar={setOpen}
      titulo={categoria ? "Editar categoría del expediente" : "Nueva categoría del expediente"}
      descripcion={nombreEmpresa
        ? `Ordenan los documentos del expediente de cada empleado de ${nombreEmpresa}.`
        : "Ordenan los documentos del expediente de cada empleado."}
      alGuardar={guardar}
      guardando={guardando}
      deshabilitado={!datos.nombre.trim()}
    >
      <CampoFormulario id="cat-exp-nombre" etiqueta="Nombre de la categoría" obligatorio error={error || null}>
        {(p) => <input {...p} placeholder="Ej.: Permisos" value={datos.nombre} maxLength={100} onChange={cambiar("nombre")} autoFocus />}
      </CampoFormulario>
      <CampoFormulario id="cat-exp-descripcion" etiqueta="Descripción">
        {(p) => (
          <textarea {...p} className={cn(p.className, CLASE_TEXTO_LARGO_LINEA)} rows={1} placeholder="Qué documentos van aquí (opcional)"
            value={datos.descripcion} onChange={cambiar("descripcion")} />
        )}
      </CampoFormulario>
      <CampoFormulario id="cat-exp-color" etiqueta="Color" ayuda="Así se distingue la categoría en el expediente.">
        {(p) => (
          <input {...p} type="color" value={datos.color} onChange={cambiar("color")}
            className="h-9 w-16 cursor-pointer rounded-md border border-slate-200 bg-white p-0.5" />
        )}
      </CampoFormulario>
    </VentanaChica>
  );
}
