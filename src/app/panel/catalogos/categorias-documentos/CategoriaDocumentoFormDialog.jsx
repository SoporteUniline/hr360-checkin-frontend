"use client";

import { useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { CampoFormulario, VentanaChica } from "@/components/formulario";
import { RUTA_CATEGORIAS } from "./rutas";

// Crear o renombrar una categoría de documentos: VENTANA CHICA (docs/sistema-diseno.md), igual que Puestos. Se crea en la
// empresa elegida en la lista. El color se elige al azar de la misma paleta que usa «Nueva categoría» en la biblioteca.
const COLORES = ["#3b82f6", "#22c55e", "#f97316", "#8b5cf6", "#ef4444", "#06b6d4", "#eab308", "#ec4899"];
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export default function CategoriaDocumentoFormDialog({ open, setOpen, categoria, idEmpresa, nombreEmpresa = "", categorias = [], alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNombre(categoria?.nombre ?? "");
    setError("");
  }, [categoria, open]);

  const guardar = async () => {
    const limpio = nombre.trim();
    if (!limpio) return setError("Escribe el nombre de la categoría.");
    if (limpio.length > 120) return setError("El nombre admite hasta 120 caracteres.");
    const repetida = categorias.some((c) => normal(c.nombre) === normal(limpio) && c.id_categoria !== categoria?.id_categoria);
    if (repetida) return setError("Ya existe una categoría con ese nombre.");
    if (categoria && limpio === categoria.nombre) return setOpen(false);

    setGuardando(true);
    try {
      if (categoria) {
        await axios.put(`${RUTA_CATEGORIAS}/${categoria.id_categoria}`, { nombre: limpio });
        enqueueSnackbar("Categoría actualizada correctamente", { variant: "success" });
      } else {
        await axios.post(RUTA_CATEGORIAS, {
          id_empresa: Number(idEmpresa),
          nombre: limpio,
          color: COLORES[Math.floor(Math.random() * COLORES.length)],
        });
        enqueueSnackbar("Categoría creada correctamente", { variant: "success" });
      }
      await alGuardar?.();
      setOpen(false);
    } catch (err) {
      const mensaje = err?.response?.data?.error || "No se pudo guardar la categoría.";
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
      titulo={categoria ? "Editar categoría" : "Nueva categoría"}
      descripcion={nombreEmpresa
        ? `Las categorías ordenan la Biblioteca documental de ${nombreEmpresa}.`
        : "Las categorías ordenan la Biblioteca documental."}
      alGuardar={guardar}
      guardando={guardando}
      deshabilitado={!nombre.trim()}
    >
      <CampoFormulario id="categoria-nombre" etiqueta="Nombre de la categoría" obligatorio error={error || null}
        ayuda={categoria && Number(categoria.documentos) > 0 ? "Sus documentos se quedan en ella con el nombre nuevo." : null}>
        {(p) => (
          <input
            {...p}
            placeholder="Ej.: Políticas internas"
            value={nombre}
            maxLength={120}
            onChange={(e) => { setNombre(e.target.value); setError(""); }}
            autoFocus
          />
        )}
      </CampoFormulario>
    </VentanaChica>
  );
}
