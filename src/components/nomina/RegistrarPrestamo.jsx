"use client";

// Registrar un préstamo desde RH (Nómina R2). Queda aprobado y se envía el acuerdo para que la persona lo firme en
// Mi espacio; mientras no firme, no se descuenta. Antes de guardar se piden al backend el plan y los avisos (simular).
// (27/11/2026, aprobado por el dueño) Es una PÁGINA (/panel/nomina/prestamos/nuevo), no una ventana
// (docs/vistas-de-detalle.md, regla 7). El dato principal es «¿En cuántos pagos?» con la palabra del periodo de la
// persona («6 quincenas»); la opción «Prefiero poner cuánto por nómina» es el modo de antes. Guardar y Cancelar siempre a
// la vista (barra fija en celular) y aviso si sales con cambios sin guardar.
// (01/12/2026, estándar de editar; docs/estandar-editar.md) «← Préstamos / Nuevo», una sección plana y la barra blanca
// pegada abajo con «Cancelar» y «Registrar y enviar a firma» (36 px).
// (01/12/2026, homologación de formularios, parte 2) Grilla de 3 columnas (1 en celular) sin renglones a medias, campos
// «en línea» (también el de la persona, antes de 17 px y 48 px): Persona (2) | Monto ; ¿En cuántos pagos? | Motivo (2)
// (con varias empresas: Empresa | Persona (2) ; Monto | Pagos | Motivo). El plan calculado y los errores, a lo ancho.
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { useGuardiaSalida } from "@/components/cambios/CambiosPendientes";
import { BarraAccionesFormulario, CampoFormulario, EncabezadoFormulario, Lista, Nota, PaginaFormulario, SeccionFormulario } from "@/components/formulario";
import { mensajeError, useEmpresaNomina } from "./comun";
import SelectorEmpleado from "./SelectorEmpleado";
import { CamposPlan, ResumenSimulacion, cuerpoPlan, useSimulacionPrestamo } from "./PlanPrestamo";

const ANCHO = "md:col-span-3";

const VACIO = { id_empleado: "", monto: "", modo: "pagos", num_pagos: "", abono: "", motivo: "" };
const LISTA = "/panel/nomina/prestamos";

export default function RegistrarPrestamo() {
  const router = useRouter();
  const params = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina(Number(params.get("empresa")) || null);
  const [f, setF] = useState(VACIO);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const plan = cuerpoPlan(f);
  const simulacion = useSimulacionPrestamo("/checador/nomina/prestamos", f.id_empleado && plan ? { id_empleado: Number(f.id_empleado), ...plan } : null);
  // La palabra del periodo («quincenas») se recuerda por persona: no se pierde al cambiar de modo o borrar un campo.
  const [periodos, setPeriodos] = useState({});
  const delPlan = simulacion.info?.plan?.periodo_pago;
  useEffect(() => {
    if (delPlan && f.id_empleado) setPeriodos((p) => (p[f.id_empleado] === delPlan ? p : { ...p, [f.id_empleado]: delPlan }));
  }, [delPlan, f.id_empleado]);
  const periodo = delPlan ?? periodos[f.id_empleado] ?? null;
  // No se marca «sin cambios» al guardar: la guardia haría back() a la vez que la navegación (ver FormularioContrato).
  const variasEmpresas = empresa.empresas.length > 1;
  const sucio = Boolean(f.id_empleado || f.monto || f.num_pagos || f.abono || f.motivo);

  const guardar = async () => {
    if (guardando) return { ok: false };
    if (!f.id_empleado || !plan) {
      setError(!f.id_empleado ? "Elige a la persona." : f.modo === "abono" ? "Escribe el monto y el abono." : "Escribe el monto y en cuántos pagos (un número entero, 1 o más).");
      return { ok: false };
    }
    setGuardando(true);
    setError("");
    try {
      const r = await axios.post("/checador/nomina/prestamos", { id_empleado: Number(f.id_empleado), ...plan, motivo: f.motivo });
      return { ok: true, datos: r.data };
    } catch (err) {
      setError(mensajeError(err, "No se pudo registrar el préstamo."));
      return { ok: false };
    } finally {
      setGuardando(false);
    }
  };
  const confirmarSalida = useGuardiaSalida({ hayCambios: sucio, guardar: async () => (await guardar()).ok });
  // Mientras hay cambios, la guardia deja una entrada extra en el historial: se reemplaza en lugar de agregar otra.
  const ir = (ruta) => (window.history.state?.__cambiosPendientes ? router.replace(ruta) : router.push(ruta));
  const alGuardar = async (e) => {
    e?.preventDefault?.();
    const r = await guardar();
    if (!r.ok) return;
    enqueueSnackbar(r.datos.aviso_acuerdo ?? "Préstamo registrado. Se envió el acuerdo para que lo firme en Mi espacio.", { variant: r.datos.aviso_acuerdo ? "warning" : "success" });
    ir(`${LISTA}/${r.datos.id}`);
  };
  const cancelar = () => confirmarSalida(({ reemplazar } = {}) => (reemplazar ? router.replace(LISTA) : router.push(LISTA)), { navega: true });

  return (
    <PaginaFormulario
      data-formulario-prestamo
      encabezado={<EncabezadoFormulario volver={{ href: LISTA, texto: "Préstamos" }} migas="Nuevo" titulo="Registrar préstamo"
        subtitulo="Sin intereses. La persona firma el acuerdo en Mi espacio y desde la siguiente nómina se descuenta." />}
      barra={<BarraAccionesFormulario etiqueta="Guardar o cancelar"
        cancelar={{ onClick: cancelar, deshabilitado: guardando }}
        principal={{ texto: guardando ? "Guardando…" : "Registrar y enviar a firma", type: "submit", form: "formulario-prestamo", cargando: guardando }} />}
    >
      <form id="formulario-prestamo" onSubmit={alGuardar} noValidate aria-label="Registrar préstamo">
        <SeccionFormulario titulo="Préstamo" descripcion="A quién, cuánto y en cuántos pagos se descuenta." columnas={1} className="md:grid-cols-3">
          {variasEmpresas ? (
            <CampoFormulario id="prestamo-empresa" etiqueta="Empresa">
              {(p) => <Lista {...p} opciones={empresa.empresas.map((e) => ({ value: String(e.id), label: e.nombre }))} valor={String(empresa.idEmpresa ?? "")}
                onCambio={(v) => { empresa.setIdEmpresa(Number(v)); setF({ ...f, id_empleado: "" }); }} />}
            </CampoFormulario>
          ) : null}
          {empresa.idEmpresa
            ? <SelectorEmpleado idEmpresa={empresa.idEmpresa} value={f.id_empleado} onChange={(v) => setF({ ...f, id_empleado: v })} requerido linea className="md:col-span-2" />
            : <div className="md:col-span-2" />}
          <CampoFormulario id="prestamo-monto" etiqueta="Monto prestado">
            {(p) => (
              <span className="relative block" data-monto-pesos>
                <span aria-hidden="true" className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[13px] text-slate-500">$</span>
                <input {...p} className={`${p.className} !pl-6`} inputMode="decimal" type="number" min="0.01" step="0.01" required value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} />
              </span>
            )}
          </CampoFormulario>
          <CamposPlan valor={f} onCambio={(v) => setF({ ...f, ...v })} periodo={periodo} idBase="rh-prestamo" estandar />
          <CampoFormulario id="prestamo-motivo" etiqueta="Motivo (opcional)" className={variasEmpresas ? "" : "md:col-span-2"}>
            {(p) => <input {...p} maxLength={300} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} />}
          </CampoFormulario>
          {!f.id_empleado && plan ? <Nota className={ANCHO}>Elige a la persona para ver en qué periodo se le paga y el calendario de descuentos.</Nota> : null}
          <ResumenSimulacion simulacion={simulacion} onUsarPagos={(n) => setF({ ...f, modo: "pagos", num_pagos: String(n) })} estandar className={ANCHO} />
          {error ? <p role="alert" className={`m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-900 ${ANCHO}`}>{error}</p> : null}
        </SeccionFormulario>
      </form>
    </PaginaFormulario>
  );
}
