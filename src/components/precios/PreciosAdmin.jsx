"use client";

// Dashboard › Precios (03/12/2026, maqueta aprobada «Precios ADAMIA», pantalla 1). Una sola lista de precios: la usan la
// facturación, Contratar plan, el cotizador y la página /precios. Backend: GET/PUT /checador/precios (solo Admin de
// ADAMIA; hr360-checkin-backend/docs/precios-adamia.md).
// - Precio por empleado activo y archivado con «Vigente desde» (nunca antes de hoy): guardar agrega una versión; las
//   facturas pasadas no cambian y las empresas con precio especial conservan el suyo.
// - Módulos: Incluido / Por empleado / Fijo al mes, precio, si se muestra en la web y cuántas empresas lo usan.
// - Historial: versiones de la lista y quién cambió qué.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { ArrowRight, History, Save } from "lucide-react";
import axiosInstance from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import CampoFormulario, { EstiloCampos } from "@/components/formulario/CampoFormulario";
import { Nota } from "@/components/formulario/PiezasFormulario";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_NOMBRE, FILA, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import TablaEstandar from "@/components/precios/TablaEstandar";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import LoadingTable from "@/components/LoadingTable";
import { dinero, fechaCorta, textoCobro } from "@/lib/precios/precios.mjs";

const RUTA = "/checador/precios";
const COBROS = [
  { value: "incluido", label: "Incluido" },
  { value: "por_empleado", label: "Por empleado" },
  { value: "fijo_mensual", label: "Fijo al mes" },
];
const errorDe = (e, d) => e?.response?.data?.message || e?.response?.data?.error || d;
const CONTROL_TABLA = "h-8 rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none";

function primeroDelMesSiguiente(hoy) {
  const [y, m] = String(hoy).slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

function formularioDe(datos) {
  return {
    activo: String(datos.vigente.activo),
    archivado: String(datos.vigente.archivado),
    vigente_desde: primeroDelMesSiguiente(datos.hoy),
    modulos: Object.fromEntries(datos.modulos.map((m) => [m.clave, { cobro: m.cobro, precio: m.cobro === "incluido" ? "" : String(m.precio), visible_web: m.visible_web }])),
  };
}


export default function PreciosAdmin() {
  const { data, error, isLoading, mutate } = useSWR(RUTA, fetcherWithToken);
  const [form, setForm] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [historial, setHistorial] = useState(false);

  useEffect(() => { if (data && !form) setForm(formularioDe(data)); }, [data, form]);

  const cambios = useMemo(() => {
    if (!data || !form) return 0;
    let n = 0;
    if (Number(form.activo) !== data.vigente.activo || Number(form.archivado) !== data.vigente.archivado) n += 1;
    for (const m of data.modulos) {
      const f = form.modulos[m.clave];
      if (!f) continue;
      if (f.cobro !== m.cobro || (f.cobro !== "incluido" && Number(f.precio) !== m.precio) || f.visible_web !== m.visible_web) n += 1;
    }
    return n;
  }, [data, form]);

  if (isLoading || (data && !form)) return <LoadingTable rows={6} />;
  if (error || !data) {
    return (
      <div className="space-y-5 text-[13px]">
        <EncabezadoPagina ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Precios" }]} titulo="Precios" />
        <AvisoFicha tono="error">No se pudieron cargar los precios. {errorDe(error, "")}</AvisoFicha>
      </div>
    );
  }

  const ponerModulo = (clave, cambio) => setForm((f) => ({ ...f, modulos: { ...f.modulos, [clave]: { ...f.modulos[clave], ...cambio } } }));

  const guardar = async () => {
    const e = {};
    const activo = Number(form.activo);
    const archivado = Number(form.archivado);
    if (form.activo === "" || !Number.isFinite(activo) || activo < 0) e.activo = "Escribe un precio de $0 o más.";
    if (form.archivado === "" || !Number.isFinite(archivado) || archivado < 0) e.archivado = "Escribe un precio de $0 o más.";
    if (!form.vigente_desde) e.vigente_desde = "Elige desde cuándo rige.";
    else if (form.vigente_desde < data.hoy) e.vigente_desde = "No puede ser antes de hoy: las facturas pasadas no cambian.";
    for (const m of data.modulos) {
      const f = form.modulos[m.clave];
      if (f.cobro !== "incluido" && !(Number(f.precio) > 0)) e[`modulo:${m.clave}`] = `${m.nombre}: escribe el precio.`;
    }
    setErrores(e);
    if (Object.keys(e).length) return;
    setGuardando(true);
    try {
      const token = Cookies.get("token");
      const { data: r } = await axiosInstance.put(RUTA, {
        precio_activo: activo, precio_archivado: archivado, vigente_desde: form.vigente_desde,
        modulos: data.modulos.map((m) => {
          const f = form.modulos[m.clave];
          return { clave: m.clave, cobro: f.cobro, precio: f.cobro === "incluido" ? 0 : Number(f.precio), visible_web: f.visible_web };
        }),
      }, { headers: { Authorization: `Bearer ${token}` } });
      enqueueSnackbar(r.cambios ? `Precios guardados. Rigen desde el ${fechaCorta(form.vigente_desde)}.` : "No hubo cambios.", { variant: "success" });
      const nuevo = await mutate();
      if (nuevo) setForm(formularioDe(nuevo));
    } catch (err) {
      enqueueSnackbar(errorDe(err, "No se pudieron guardar los precios."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const errorModulos = Object.entries(errores).filter(([k]) => k.startsWith("modulo:")).map(([, v]) => v);

  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-pagina="precios-admin">
      <EncabezadoPagina
        ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Precios" }]}
        titulo="Precios"
        descripcion="Una sola lista: la usan la facturación, Contratar plan, el cotizador y la página /precios."
        acciones={(
          <div className="flex flex-wrap gap-2">
            <BotonTexto Icono={History} onClick={() => setHistorial(true)} data-accion="historial">Ver historial</BotonTexto>
            <BotonTexto variante="primario" Icono={Save} onClick={guardar} disabled={guardando || !data.migrada} data-accion="guardar">
              {guardando ? "Guardando…" : "Guardar cambios"}
            </BotonTexto>
          </div>
        )}
      />

      {!data.migrada ? (
        <AvisoFicha>Falta preparar la base de datos (migraciones 20270108). Mientras tanto se cobran $60 por empleado activo y $15 por archivado, y ningún módulo tiene costo.</AvisoFicha>
      ) : null}
      <Nota data-aviso-precios>
        Los cambios aplican desde la fecha «Vigente desde» y en la siguiente factura. Las facturas pasadas no cambian. Empresas
        con precio especial conservan el suyo.
      </Nota>

      <EstiloCampos variante="linea">
        <SeccionFicha primera titulo="Precio por empleado" subtitulo="Lo que se cobra cada mes por persona." data-seccion="precio-empleado">
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoFormulario id="precio-activo" etiqueta="Empleado activo" ayuda="MXN / mes" error={errores.activo}>
              {(p) => <input {...p} inputMode="decimal" value={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.value })} disabled={!data.migrada} />}
            </CampoFormulario>
            <CampoFormulario id="precio-archivado" etiqueta="Empleado archivado (Inactivo o Baja)" ayuda="MXN / mes" error={errores.archivado}>
              {(p) => <input {...p} inputMode="decimal" value={form.archivado} onChange={(e) => setForm({ ...form, archivado: e.target.value })} disabled={!data.migrada} />}
            </CampoFormulario>
            <CampoFormulario id="vigente-desde" etiqueta="Vigente desde" error={errores.vigente_desde}
              ayuda={`Hoy rige: ${dinero(data.vigente.activo, { decimales: false })} y ${dinero(data.vigente.archivado, { decimales: false })}${data.vigente.vigente_desde && data.vigente.vigente_desde > "2000-01-01" ? ` desde ${fechaCorta(data.vigente.vigente_desde)}` : ""}`}>
              {(p) => <input {...p} type="date" min={data.hoy} value={form.vigente_desde} onChange={(e) => setForm({ ...form, vigente_desde: e.target.value })} disabled={!data.migrada} />}
            </CampoFormulario>
          </div>
          {data.programadas?.length ? (
            <p className="mt-3 text-[13px] text-slate-700" data-programadas>
              Programado: {data.programadas.map((v) => `${dinero(v.activo)} y ${dinero(v.archivado)} desde ${fechaCorta(v.vigente_desde)}`).join(" · ")}
            </p>
          ) : null}
        </SeccionFicha>
      </EstiloCampos>

      <SeccionFicha titulo="Módulos" subtitulo="Incluido en el precio base o con costo extra. Cada empresa ve los que tiene en Mi suscripción." data-seccion="modulos">
        {errorModulos.length ? <div className="mb-3"><AvisoFicha tono="error">{errorModulos.join(" ")}</AvisoFicha></div> : null}
        <TablaEstandar nombre="Módulos" minimo={760} columnas={[{ titulo: "Módulo" }, { titulo: "Cobro" }, { titulo: "Precio" }, { titulo: "Se muestra en la web" }, { titulo: "Empresas que lo usan", clase: "text-right" }]}>
          {data.modulos.map((m) => {
            const f = form.modulos[m.clave];
            return (
              <tr key={m.clave} className={FILA} data-modulo={m.clave}>
                <td className={CELDA_NOMBRE}>
                  {m.nombre}
                  {m.programado?.length ? <span className={`ml-2 font-normal ${SECUNDARIO}`}>· {m.programado.map((p) => `${textoCobro(p.cobro, p.precio)} desde ${fechaCorta(p.vigente_desde)}`).join(", ")}</span> : null}
                </td>
                <td>
                  <select aria-label={`Cobro de ${m.nombre}`} className={CONTROL_TABLA} value={f.cobro} disabled={!data.migrada}
                    onChange={(e) => ponerModulo(m.clave, { cobro: e.target.value, precio: e.target.value === "incluido" ? "" : f.precio })}>
                    {COBROS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </td>
                <td>
                  {f.cobro === "incluido" ? <span className={SECUNDARIO}>—</span> : (
                    <span className="inline-flex items-center gap-1.5">
                      $<input aria-label={`Precio de ${m.nombre}`} inputMode="decimal" className={`${CONTROL_TABLA} w-24 ${errores[`modulo:${m.clave}`] ? "border-red-500" : ""}`}
                        value={f.precio} onChange={(e) => ponerModulo(m.clave, { precio: e.target.value })} disabled={!data.migrada} />
                      <span className="text-slate-500">{f.cobro === "por_empleado" ? "/ empleado" : "/ mes"}</span>
                    </span>
                  )}
                </td>
                <td><Switch aria-label={`Mostrar ${m.nombre} en la web`} checked={f.visible_web} disabled={!data.migrada} onCheckedChange={(v) => ponerModulo(m.clave, { visible_web: v })} /></td>
                <td className="text-right tabular-nums">{m.empresas ?? <span className={SECUNDARIO}>—</span>}</td>
              </tr>
            );
          })}
        </TablaEstandar>
        <p className="mt-2 text-[13px] text-slate-700">Solo se cobra a las empresas que tienen el módulo activo. «Por empleado» se multiplica por sus empleados activos.</p>
      </SeccionFicha>

      <SeccionFicha titulo="Otros cobros" subtitulo="Se venden aparte y ya tienen su pantalla; aquí solo se ven." data-seccion="otros">
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {[["Timbre de nómina (CFDI)", "Dashboard › Timbres", "/dashboard/timbres"], ["Créditos de Adamia AI", "Dashboard › Créditos de Adamia AI", "/dashboard/creditos-ia"]].map(([t, r, href]) => (
            <li key={href}>
              <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:bg-slate-50">
                <span><b className="block text-slate-900">{t}</b><span className="text-slate-700">{r}</span></span>
                <ArrowRight className="h-4 w-4 text-[#2563eb]" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </SeccionFicha>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-white py-3" data-barra-precios>
        {cambios ? <span className="mr-auto text-[12.5px] font-semibold text-amber-700">Tienes {cambios === 1 ? "1 cambio" : `${cambios} cambios`} sin guardar</span> : null}
        <BotonTexto variante="secundario" onClick={() => { setForm(formularioDe(data)); setErrores({}); }} disabled={!cambios || guardando}>Descartar</BotonTexto>
        <BotonTexto variante="primario" Icono={Save} onClick={guardar} disabled={guardando || !data.migrada}>{guardando ? "Guardando…" : "Guardar cambios"}</BotonTexto>
      </div>

      <Dialog open={historial} onOpenChange={setHistorial}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Historial de precios</DialogTitle>
            <DialogDescription>Cada cambio de la lista es una versión nueva; las anteriores no se editan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-[13px]" data-historial>
            <TablaEstandar nombre="Versiones de la lista" minimo={520} columnas={[{ titulo: "Vigente desde" }, { titulo: "Activo", clase: "text-right" }, { titulo: "Archivado", clase: "text-right" }, { titulo: "Quién" }]}>
              {data.versiones.map((v) => (
                <tr key={v.id} className={FILA}>
                  <td className={CELDA_NOMBRE}>{v.vigente_desde > "2000-01-01" ? fechaCorta(v.vigente_desde) : "Desde siempre"}</td>
                  <td className="text-right tabular-nums">{dinero(v.activo)}</td>
                  <td className="text-right tabular-nums">{dinero(v.archivado)}</td>
                  <td>{v.creado_por_nombre || "Sistema"}</td>
                </tr>
              ))}
            </TablaEstandar>
            {data.bitacora?.length ? (
              <TablaEstandar nombre="Cambios" minimo={520} columnas={[{ titulo: "Fecha" }, { titulo: "Cambio" }, { titulo: "Quién" }]}>
                {data.bitacora.map((b) => (
                  <tr key={b.id} className={FILA}>
                    <td className={CELDA_NOMBRE}>{fechaCorta(b.creado_en)}</td>
                    <td className="whitespace-normal">{b.detalle}</td>
                    <td>{b.nombre_usuario || "Sistema"}</td>
                  </tr>
                ))}
              </TablaEstandar>
            ) : <p className="m-0 text-slate-700">Sin cambios todavía.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
