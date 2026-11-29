"use client";

// Dar de alta una unidad de negocio, un puesto, un departamento o un estado civil SIN SALIR de la ficha del empleado
// (29/11/2026, estilo ADAMIA; el mismo patrón que el contrato: VENTANA CHICA de un campo). Lo capturado en la ficha no
// se toca (vive en react-hook-form) y, al guardar, el nombre nuevo queda elegido en su campo.
import { useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import { CampoFormulario, VentanaChica } from "@/components/formulario";
import { prepararFocoCampo } from "@/lib/formulario/focoCampo.mjs";
import { CATALOGOS_EMPLEADO, crearEnCatalogoEmpleado } from "./catalogosEmpleado";

const mensajeDe = (e) => e?.response?.data?.error || e?.response?.data?.message || "No se pudo guardar. Intenta de nuevo.";

/**
 * alta: { tipo, texto, idCampo } o null (cerrada). contexto: { idEmpresa, idSucursal } (el catálogo es por empresa; los
 * departamentos, por unidad). alCerrar(); alCreado(tipo, nombre).
 */
export default function VentanaAltaCatalogoEmpleado({ alta, contexto, empresa = "", alCerrar, alCreado }) {
  const { enqueueSnackbar } = useSnackbar();
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const cat = alta ? CATALOGOS_EMPLEADO[alta.tipo] : null;

  useEffect(() => {
    if (!alta) return;
    setNombre(alta.texto ?? "");
    setError("");
  }, [alta]);

  const guardar = async () => {
    // El foco vuelve al campo de la ficha cuando la ventana se cierra, si la persona no se movió (INC-012).
    const enfocar = prepararFocoCampo();
    const limpio = nombre.trim().replace(/\s+/g, " ");
    if (!limpio) return setError("Escribe el nombre.");
    setGuardando(true);
    try {
      const r = await crearEnCatalogoEmpleado(alta.tipo, contexto, limpio);
      enqueueSnackbar(r.yaExistia ? `«${r.nombre}» ya existía en el catálogo y quedó elegido.` : cat.creado(r.nombre), { variant: r.yaExistia ? "info" : "success" });
      alCreado(alta.tipo, r.nombre);
      alCerrar();
      enfocar(alta.idCampo);
    } catch (e) {
      setError(e?.response?.status === 403 ? "No tienes permiso para agregar al catálogo." : mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica
      abierta={Boolean(alta)}
      alCambiar={(v) => (v ? null : alCerrar())}
      titulo={cat?.titulo ?? ""}
      descripcion={cat ? `${cat.descripcion}${empresa ? ` Empresa: ${empresa}.` : ""}` : null}
      alGuardar={guardar}
      guardando={guardando}
      deshabilitado={!nombre.trim()}
    >
      <CampoFormulario id="alta-catalogo-empleado" etiqueta={cat?.etiqueta ?? "Nombre"} obligatorio error={error || null}>
        {(p) => <input {...p} value={nombre} onChange={(e) => { setNombre(e.target.value); setError(""); }} autoFocus autoComplete="off" />}
      </CampoFormulario>
    </VentanaChica>
  );
}
