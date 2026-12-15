"use client";

// Estado y datos del formulario del contrato (27/11/2026, INC-CONTRATO-EDITAR-001). Lo usan la página de editar y la de
// alta (nuevo, duplicar, desde la ficha). Las reglas puras (cómo se llena, qué se valida, qué se manda) están en
// src/lib/contratos/formularioContrato.mjs y tienen pruebas (scripts/test-formulario-contrato.mjs). Antes todo vivía en
// ContratoDialog.jsx.
import { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import axios from "@/lib/axios";
import Cookies from "js-cookie";
import { contratosApi } from "@/lib/contratosApi";
import { calculosLftApi } from "@/lib/calculosLftApi";
import useSalarioMinimo from "../useSalarioMinimo";
import {
  formularioVacio, formularioDesdeContrato, formularioParaDuplicar, formularioDesdeFicha, validarFormulario, cuerpoDeAlta, cambiosDeEdicion,
  hayCambios, queSePuedeEditar, pestanaDe,
} from "@/lib/contratos/formularioContrato.mjs";
import {
  CAMPOS_JORNADA, jornadaDeFicha, aplicarJornada, avisoJornada, notaJornada, difiereDeJornada, fechasAntiguedad, leyDeRespuesta, textoVacacionesLey,
  revisarVacaciones, revisarSalarioMinimo,
} from "@/lib/contratos/condicionesContrato.mjs";
import { compararNombres } from "@/lib/ordenEmpleados.mjs";

const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const conToken = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
const nombreDe = (e) => [e.nombre, e.apellido_paterno, e.apellido_materno].filter(Boolean).join(" ");

// Personas y puestos de la empresa (para elegir a la persona, a su jefe y sugerir el puesto).
async function catalogoDeEmpresa(idEmpresa) {
  const [empleados, puestos] = await Promise.all([
    axios.get(`/checador/empleados/activos?empresa=${idEmpresa}&page=1&limit=1000`, conToken()).then((r) => (Array.isArray(r.data?.data) ? r.data.data : [])),
    axios.get(`/checador/empleados/puestos?empresa=${idEmpresa}`, conToken()).then((r) => (Array.isArray(r.data) ? r.data : [])).catch(() => []),
  ]);
  const nombrePuesto = new Map(puestos.map((p) => [String(p.id ?? p.id_puesto), p.nombre || p.nombre_puesto || ""]));
  return {
    empleados: empleados
      .map((e) => ({ id: String(e.id_empleado), nombre: nombreDe(e), puesto: nombrePuesto.get(String(e.id_puesto)) || e.puesto || "", departamento: e.departamento || "", fecha_ingreso: e.fecha_ingreso || null }))
      .sort((a, b) => compararNombres(a.nombre, b.nombre)),
    puestos: [...new Set(puestos.map((p) => p.nombre || p.nombre_puesto).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")),
  };
}

/**
 * modo: "editar" (id) | "nuevo" (duplicar: id del contrato a copiar; inicial: { id_empresa, id_empleado, salario_base,
 * periodicidad_pago } desde la ficha). empresas: las de la sesión.
 */
export default function useFormularioContrato({ modo, id = null, duplicar = null, inicial = null, empresas = [], elaboradoPor = null }) {
  const editar = modo === "editar";
  const idFuente = editar ? id : duplicar;
  const detalle = useSWR(idFuente ? ["contrato-detalle", String(idFuente)] : null, () => contratosApi.detalle(idFuente), { revalidateOnFocus: false });
  const contrato = detalle.data?.contrato ?? null;

  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(null);
  const [errores, setErrores] = useState([]);
  const [intentado, setIntentado] = useState(false);
  const llenado = useRef(false);
  const vacacionesTocadas = useRef(false);
  // (28/11/2026) Horas que RH escribió a mano: la jornada de la ficha nunca las pisa.
  const horasTocadas = useRef(new Set());
  const jornadaAplicadaA = useRef(null);

  // Llenar UNA vez (al llegar los datos); si después se vuelve a leer el contrato, lo capturado no se pisa.
  useEffect(() => {
    if (llenado.current) return;
    if (idFuente && !contrato) return;
    let f;
    if (editar) f = formularioDesdeContrato(contrato);
    else if (duplicar) f = formularioParaDuplicar(contrato, { hoy: hoy() });
    else if (inicial?.id_empleado) f = formularioDesdeFicha(inicial);
    else f = formularioVacio();
    llenado.current = true;
    setOriginal(f);
    setForm(f);
  }, [idFuente, contrato, editar, duplicar, inicial]);

  // Lo que el sistema llena solo (empresa única, vacaciones de ley) no cuenta como «cambio sin guardar».
  const autollenar = (campo, valor, cuando) => {
    setForm((f) => (f && cuando(f) ? { ...f, [campo]: valor } : f));
    setOriginal((o) => (o && cuando(o) ? { ...o, [campo]: valor } : o));
  };

  // Con una sola empresa, es esa (la sesión puede llegar después que el formulario).
  const unicaEmpresa = !editar && empresas.length === 1 ? String(empresas[0].id_empresa) : "";
  useEffect(() => {
    if (unicaEmpresa) autollenar("id_empresa", unicaEmpresa, (x) => !x.id_empresa);
  }, [unicaEmpresa, form?.id_empresa]);

  const idEmpresa = form?.id_empresa || "";
  const catalogo = useSWR(idEmpresa ? ["contrato-catalogo", idEmpresa] : null, () => catalogoDeEmpresa(idEmpresa), { revalidateOnFocus: false });
  const empleados = useMemo(() => catalogo.data?.empleados ?? [], [catalogo.data]);
  const persona = empleados.find((e) => e.id === form?.id_empleado) ?? null;

  // (28/11/2026) La ficha de la persona elegida: su jornada (horario semanal y turno) y su fecha de ingreso.
  const idPersona = form?.id_empleado || "";
  const ficha = useSWR(idPersona ? ["contrato-ficha", idPersona] : null, () => axios.get(`/checador/empleados/${idPersona}`, conToken()).then((r) => r.data), { revalidateOnFocus: false });
  const jornadaFicha = useMemo(() => jornadaDeFicha(ficha.data), [ficha.data]);
  // Contrato NUEVO (también desde la ficha): al llegar la ficha se llenan entrada, salida y comida con su jornada, sin
  // pisar lo que RH ya escribió. Al editar o duplicar se conservan las del contrato y solo se avisa si difieren.
  useEffect(() => {
    if (editar || duplicar || !jornadaFicha || !idPersona || jornadaAplicadaA.current === idPersona) return;
    jornadaAplicadaA.current = idPersona;
    setForm((f) => (f && f.id_empleado === idPersona ? aplicarJornada(f, jornadaFicha, horasTocadas.current) : f));
  }, [editar, duplicar, jornadaFicha, idPersona]);

  // Vacaciones de ley (art. 76, tabla 2023): las calcula el servidor (motor LFT) con la antigüedad de la persona, desde
  // su fecha de ingreso hasta el inicio del contrato (o hoy, si todavía no hay inicio). Ver condicionesContrato.mjs.
  const ingreso = String(ficha.data?.fecha_ingreso ?? persona?.fecha_ingreso ?? contrato?.fecha_ingreso ?? "").slice(0, 10) || null;
  const fechas = fechasAntiguedad({ ingreso, inicio: form?.fecha_inicio || null, hoy: hoy() });
  const esperarFicha = Boolean(idPersona) && ficha.isLoading;
  const ley = useSWR(fechas && !esperarFicha ? ["vacaciones-ley", fechas.desde, fechas.hasta] : null,
    () => calculosLftApi.vacacionesLey({ fechaIngreso: fechas.desde, fecha: fechas.hasta }), { revalidateOnFocus: false });
  const vacacionesLey = useMemo(() => leyDeRespuesta(ley.data), [ley.data]);
  // En un contrato nuevo se proponen mientras RH no cambie el campo (como antes).
  useEffect(() => {
    if (editar || !vacacionesLey || vacacionesTocadas.current) return;
    autollenar("dias_vacaciones", String(vacacionesLey.dias), (x) => String(x.dias_vacaciones) !== String(vacacionesLey.dias));
  }, [editar, vacacionesLey]);

  // Salario mínimo (la tabla del servidor y la zona de la empresa).
  const minimo = useSalarioMinimo(idEmpresa, form?.fecha_inicio || hoy());

  const cambiar = (campo, valor) => {
    if (campo === "dias_vacaciones") vacacionesTocadas.current = true;
    if (CAMPOS_JORNADA.includes(campo)) horasTocadas.current.add(campo);
    setForm((f) => {
      const nuevo = { ...f, [campo]: valor };
      if (campo === "id_empresa" && valor !== f.id_empresa) Object.assign(nuevo, { id_empleado: "", jefe_inmediato_id: "" });
      // Al elegir a la persona se sugiere su puesto y área de la ficha (solo si están vacíos).
      if (campo === "id_empleado") {
        const e = empleados.find((x) => x.id === valor);
        if (e) Object.assign(nuevo, { puesto: f.puesto || e.puesto, departamento: f.departamento || e.departamento });
      }
      return nuevo;
    });
  };

  const revisar = (f = form) => validarFormulario(f, { modo: editar ? "editar" : "nuevo", vacacionesLey: vacacionesLey?.dias ?? null, original: editar ? original : null });
  // Después del primer intento de guardar, los errores se actualizan mientras se corrige. (28/11/2026) El contrato va
  // en una sola hoja: ya no hay «Continuar» por paso; nada se marca en rojo hasta que se intenta guardar.
  useEffect(() => {
    if (form && intentado) setErrores(revisar(form));
  }, [form, intentado]); // eslint-disable-line react-hooks/exhaustive-deps

  // (28/11/2026, mockup v3) Lo que falta para poder guardar, con la MISMA revisión que «Guardar», pero sin marcar nada en
  // rojo: lo usan el panel «Resumen» (pastillas «Falta») y el índice de secciones (✓ o «Falta N»).
  const faltantes = useMemo(() => (form ? revisar(form) : []), [form, vacacionesLey, original]); // eslint-disable-line react-hooks/exhaustive-deps

  const permiso = editar && contrato ? queSePuedeEditar(contrato) : { editable: true, motivo: null };
  const sucio = Boolean(form && original && permiso.editable && hayCambios(original, form));

  /** Guarda. → { ok, id?, mensaje?, sinCambios?, pestana?, campo? } (no lanza). pestana: la sección del primer error. */
  const guardar = async () => {
    setIntentado(true);
    const errs = revisar(form);
    setErrores(errs);
    if (errs.length) return { ok: false, pestana: pestanaDe(errs[0].campo), campo: errs[0].campo, errores: errs };
    try {
      if (editar) {
        const cuerpo = cambiosDeEdicion(original, form);
        if (!Object.keys(cuerpo).length) return { ok: true, id, sinCambios: true };
        await contratosApi.actualizar(id, cuerpo);
        await detalle.mutate();
        return { ok: true, id };
      }
      // (No se marca «sin cambios» aquí: la pantalla navega enseguida; ver alGuardar en FormularioContrato.)
      const r = await contratosApi.crear(cuerpoDeAlta(form, { duplicaDe: duplicar, elaboradoPor }));
      return { ok: true, id: r?.id, folio: r?.folio, cerrados: r?.cerrados ?? [] };
    } catch (e) {
      return { ok: false, error: e };
    }
  };

  return {
    cargando: (idFuente && detalle.isLoading) || !form, error: detalle.error ?? null, datos: detalle.data ?? null, contrato, mutarDetalle: detalle.mutate,
    form, original, cambiar, errores, faltantes, guardar, sucio, permiso, empleados, puestos: catalogo.data?.puestos ?? [], cargandoPersonas: catalogo.isLoading,
    persona, vacacionesLey,
    // (28/11/2026) Lo que se llena o se revisa solo (condicionesContrato.mjs).
    jornadaFicha,
    notaJornada: jornadaFicha && form && !difiereDeJornada(form, jornadaFicha) ? notaJornada(jornadaFicha) : null,
    avisoJornada: form ? avisoJornada(form, jornadaFicha) : null,
    textoVacaciones: textoVacacionesLey(vacacionesLey, fechas),
    revisarVacaciones: form && form.tipo_contrato !== "prestacion_servicios" ? revisarVacaciones(form.dias_vacaciones, vacacionesLey) : null,
    revisarMinimo: form && !editar ? revisarSalarioMinimo({ salario: form.salario_base, periodicidad: form.periodicidad_pago, minimo }) : null,
    minimo,
  };
}
