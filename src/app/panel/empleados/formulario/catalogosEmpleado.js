"use client";

// Catálogos de la ficha del empleado (29/11/2026, estilo ADAMIA: «toda lista que viene de un catálogo, con buscador y
// + Crear en ventana chica», el mismo patrón que el contrato: src/app/panel/contratos/formulario/catalogosContrato.js).
// Antes eran CreatableCombobox (shadcn) que buscaban en el servidor a cada letra y creaban sin preguntar.
// LO QUE SE GUARDA NO CAMBIA: la ficha sigue mandando el NOMBRE (texto) de la unidad de negocio, el puesto, el
// departamento y el estado civil, y las altas mandan exactamente lo mismo que antes:
//   puesto         POST /checador/puestos          { nombre, id_empresa }
//   sucursal       POST /checador/sucursales       { nombre, id_empresa }
//   departamento   POST /checador/departamentos    { nombre, id_empresa, id_sucursal }   (id_sucursal = la unidad elegida, como antes)
//   estado civil   POST /checador/estados-civiles  { nombre, id_empresa }
// Las listas se leen con los mismos parámetros que antes, sin el filtro por texto (el buscador filtra aquí, sin acentos).
// «+ Crear» solo se ofrece si la persona puede editar la pantalla de ese catálogo (nivelEnRuta); el servidor decide al final.
import { createContext, useContext } from "react";
import useSWR from "swr";
import axios from "@/lib/axios";
import { nivelEnRuta } from "@/lib/permisos/permisos.mjs";

const RUTA = process.env.NEXT_PUBLIC_RUTA_BACKEND;

export const CATALOGOS_EMPLEADO = {
  sucursal: {
    ruta: "/checador/sucursales", lista: "sucursales", nombre: (x) => x.nombre, pantalla: "/panel/catalogos/unidades-de-negocio",
    titulo: "Crear unidad de negocio", etiqueta: "Nombre de la unidad de negocio",
    descripcion: "Se agrega a las unidades de negocio de la empresa y queda elegida en esta ficha. Lo demás (logo, razón social) se completa en Catálogos.",
    creado: (n) => `Unidad de negocio «${n}» creada.`,
  },
  puesto: {
    ruta: "/checador/puestos", lista: "puestos", nombre: (x) => x.nombre_puesto || x.nombre, pantalla: "/panel/catalogos/puestos",
    titulo: "Crear puesto", etiqueta: "Nombre del puesto", descripcion: "Se agrega al catálogo de puestos de la empresa y queda elegido en esta ficha.",
    creado: (n) => `Puesto «${n}» creado.`,
  },
  departamento: {
    ruta: "/checador/departamentos", lista: "departamentos", nombre: (x) => x.nombre, pantalla: "/panel/catalogos/departamentos",
    titulo: "Crear departamento", etiqueta: "Nombre del departamento", descripcion: "Se agrega a los departamentos de la unidad de negocio elegida y queda elegido en esta ficha.",
    creado: (n) => `Departamento «${n}» creado.`,
  },
  estado_civil: {
    ruta: "/checador/estados-civiles", lista: "estados_civiles", nombre: (x) => x.nombre, pantalla: "/panel/catalogos/estado-civil",
    titulo: "Crear estado civil", etiqueta: "Estado civil", descripcion: "Se agrega a los estados civiles de la empresa y queda elegido en esta ficha.",
    creado: (n) => `Estado civil «${n}» creado.`,
  },
};

/** Parámetros de lectura y de alta de cada catálogo (los mismos que mandaba la ficha antes). */
const parametros = (tipo, { idEmpresa, idSucursal }) => (tipo === "departamento"
  ? { id_sucursal: idSucursal, id_empresa: idEmpresa }
  : { id_empresa: idEmpresa });

const nombres = (datos, cat) =>
  [...new Set((Array.isArray(datos?.[cat.lista]) ? datos[cat.lista] : []).map(cat.nombre).map((n) => String(n ?? "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es"));

export async function leerCatalogoEmpleado(tipo, contexto) {
  const cat = CATALOGOS_EMPLEADO[tipo];
  const { data } = await axios.get(`${RUTA}${cat.ruta}`, { params: parametros(tipo, contexto) });
  return nombres(data, cat);
}

/** Alta en el catálogo. → { nombre, yaExistia }. Un 409 elige el que ya existía (no se crea otro igual). */
export async function crearEnCatalogoEmpleado(tipo, contexto, nombre) {
  const cat = CATALOGOS_EMPLEADO[tipo];
  try {
    const { data } = await axios.post(`${RUTA}${cat.ruta}`, { nombre, ...parametros(tipo, contexto) });
    return { nombre: String(cat.nombre(data ?? {}) || nombre).trim(), yaExistia: false };
  } catch (e) {
    if (e?.response?.status !== 409) throw e;
    const lista = await leerCatalogoEmpleado(tipo, contexto).catch(() => []);
    const igual = lista.find((n) => n.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es"));
    return { nombre: igual ?? nombre, yaExistia: true };
  }
}

export const puedeCrearEnCatalogo = (tipo, permisosSesion) => nivelEnRuta(CATALOGOS_EMPLEADO[tipo].pantalla, permisosSesion) === "editar";

/** Nombres de un catálogo con SWR. Sin empresa (o, para departamentos, sin unidad) no se pide nada. */
export function useCatalogoEmpleado(tipo, contexto) {
  const listo = contexto.idEmpresa && (tipo !== "departamento" || contexto.idSucursal);
  const swr = useSWR(listo ? ["ficha-catalogo", tipo, String(contexto.idEmpresa), tipo === "departamento" ? String(contexto.idSucursal) : ""] : null,
    () => leerCatalogoEmpleado(tipo, contexto).catch(() => []), { revalidateOnFocus: false });
  return {
    nombres: swr.data ?? [],
    cargando: swr.isLoading,
    agregar: (nombre) => swr.mutate((lista = []) => (lista.includes(nombre) ? lista : [...lista, nombre].sort((a, b) => a.localeCompare(b, "es"))), { revalidate: true }),
  };
}

/**
 * La ficha abre la ventana de alta (VentanaAltaCatalogoEmpleado) FUERA de su <form>: una ventana es otro <form> y, dentro
 * del árbol de React, su «enviar» subiría al de la ficha y la guardaría. Las pestañas la piden con este contexto:
 * abrirAlta({ tipo, texto, campo }) → al guardar, el nombre queda en `campo` del formulario.
 */
export const AltaCatalogoContexto = createContext(null);
export const useAbrirAlta = () => useContext(AltaCatalogoContexto);
