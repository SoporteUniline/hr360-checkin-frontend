"use client";

// Empresas › <empresa> › Precio especial (03/12/2026, maqueta aprobada «Precios ADAMIA», pantalla 2). Reemplaza la lista
// general solo para esta empresa: precio del empleado activo y archivado y de cada módulo (vacío = igual que la lista),
// vigencia (sin fecha fin = para siempre), motivo, aviso por correo al dueño, historial y aplicar un cupón.
// Backend: /checador/precios/empresas/:id (solo Admin; hr360-checkin-backend/docs/precios-adamia.md).
// Precedencia: el precio especial reemplaza la lista; un cupón se aplica encima.
import { useEffect, useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import axiosInstance from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import CampoFormulario, { EstiloCampos } from "@/components/formulario/CampoFormulario";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import { Nota } from "@/components/formulario/PiezasFormulario";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_NOMBRE, FILA, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import TablaEstandar from "@/components/precios/TablaEstandar";
import LoadingTable from "@/components/LoadingTable";
import { dinero, fechaCorta, textoBeneficio, textoCobro } from "@/lib/precios/precios.mjs";

const auth = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
const errorDe = (e, d) => e?.response?.data?.message || d;
const CONTROL_TABLA = "h-8 rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none";

function formularioDe(d) {
  const e = d.especial;
  return {
    precio_activo: e?.precio_activo != null ? String(e.precio_activo) : "",
    precio_archivado: e?.precio_archivado != null ? String(e.precio_archivado) : "",
    vigencia_inicio: e?.vigencia_inicio || d.periodo?.inicio || "",
    vigencia_fin: e?.vigencia_fin || "",
    motivo: e?.motivo || "",
    avisar: false,
    modulos: Object.fromEntries(d.modulos.map((m) => [m.clave, m.especial ? { cobro: m.especial.cobro, precio: String(m.especial.precio ?? "") } : { cobro: "", precio: "" }])),
  };
}

export default function PrecioEspecialEmpresa({ idEmpresa }) {
  const ruta = `/checador/precios/empresas/${idEmpresa}`;
  const { data, error, isLoading, mutate } = useSWR(ruta, fetcherWithToken);
  const [f, setF] = useState(null);
  const [errores, setErrores] = useState({});
  const [ocupado, setOcupado] = useState(false);
  const [codigo, setCodigo] = useState("");

  useEffect(() => { if (data && !f) setF(formularioDe(data)); }, [data, f]);

  if (isLoading || (data && !f)) return <LoadingTable rows={5} />;
  if (error || !data) return <AvisoFicha tono="error">{errorDe(error, "No se pudo cargar el precio de esta empresa.")}</AvisoFicha>;

  const listaA = data.lista.activo;
  const listaR = data.lista.archivado;
  const activo = f.precio_activo === "" ? listaA : Number(f.precio_activo);
  const archivado = f.precio_archivado === "" ? listaR : Number(f.precio_archivado);
  const vista = Number.isFinite(activo) && Number.isFinite(archivado)
    ? Math.round((data.empleados_activos * activo + data.empleados_archivados * archivado) * 100) / 100 : null;
  const poner = (c) => setF((x) => ({ ...x, ...c }));
  const ponerModulo = (clave, c) => setF((x) => ({ ...x, modulos: { ...x.modulos, [clave]: { ...x.modulos[clave], ...c } } }));

  const recargar = async (respuesta) => {
    await mutate(respuesta, { revalidate: false });
    setF(formularioDe(respuesta));
  };

  const guardar = async () => {
    const e = {};
    for (const [k, v] of [["precio_activo", f.precio_activo], ["precio_archivado", f.precio_archivado]]) {
      if (v !== "" && !(Number(v) >= 0)) e[k] = "Escribe un precio de $0 o más (vacío = el de la lista).";
    }
    if (!f.vigencia_inicio) e.vigencia_inicio = "Elige desde cuándo.";
    if (f.vigencia_fin && f.vigencia_fin < f.vigencia_inicio) e.vigencia_fin = "La fecha fin no puede ser antes del inicio.";
    if (!f.motivo.trim()) e.motivo = "Escribe el motivo (lo verás en el historial).";
    const modulos = {};
    for (const m of data.modulos) {
      const x = f.modulos[m.clave];
      if (!x?.cobro) continue;
      if (x.cobro !== "incluido" && !(Number(x.precio) >= 0 && x.precio !== "")) e[`modulo:${m.clave}`] = `${m.nombre}: escribe el precio.`;
      modulos[m.clave] = { cobro: x.cobro, precio: x.cobro === "incluido" ? 0 : Number(x.precio) };
    }
    if (f.precio_activo === "" && f.precio_archivado === "" && !Object.keys(modulos).length) e.general = "Cambia al menos un precio. Para usar la lista general, quita el precio especial.";
    setErrores(e);
    if (Object.keys(e).length) return;
    setOcupado(true);
    try {
      const { data: r } = await axiosInstance.put(ruta, {
        precio_activo: f.precio_activo === "" ? null : Number(f.precio_activo),
        precio_archivado: f.precio_archivado === "" ? null : Number(f.precio_archivado),
        vigencia_inicio: f.vigencia_inicio, vigencia_fin: f.vigencia_fin || null, motivo: f.motivo.trim(), modulos, avisar: f.avisar,
      }, auth());
      enqueueSnackbar(r.aviso === "programado" ? "Precio especial guardado. Le avisamos al dueño por correo." : "Precio especial guardado.", { variant: "success" });
      await recargar(r);
    } catch (err) {
      enqueueSnackbar(errorDe(err, "No se pudo guardar el precio especial."), { variant: "error" });
    } finally {
      setOcupado(false);
    }
  };

  const quitar = async () => {
    if (!window.confirm("¿Quitar el precio especial? Desde la siguiente factura paga la lista general.")) return;
    setOcupado(true);
    try {
      const { data: r } = await axiosInstance.delete(ruta, auth());
      enqueueSnackbar("Precio especial quitado.", { variant: "success" });
      await recargar(r);
    } catch (err) {
      enqueueSnackbar(errorDe(err, "No se pudo quitar el precio especial."), { variant: "error" });
    } finally {
      setOcupado(false);
    }
  };

  const aplicarCupon = async () => {
    if (!codigo.trim()) return;
    setOcupado(true);
    try {
      const { data: r } = await axiosInstance.post(`${ruta}/cupon`, { codigo: codigo.trim().toUpperCase() }, auth());
      enqueueSnackbar(r.message || "Cupón aplicado.", { variant: "success" });
      setCodigo("");
      await recargar(r);
    } catch (err) {
      enqueueSnackbar(errorDe(err, "No se pudo aplicar el cupón."), { variant: "error" });
    } finally {
      setOcupado(false);
    }
  };

  const nombre = data.empresa?.nombre || "esta empresa";
  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-precio-especial={idEmpresa}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="m-0 font-titulo text-[22px] font-bold text-slate-900">Precio especial · {nombre}</h2>
          <p className="mt-1 text-slate-700">Reemplaza la lista general solo para esta empresa. Un cupón se aplica encima.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.especial ? <BotonTexto variante="peligro" onClick={quitar} disabled={ocupado} data-accion="quitar-especial">Quitar precio especial</BotonTexto> : null}
          <BotonTexto variante="primario" onClick={guardar} disabled={ocupado || !data.migrada} data-accion="guardar-especial">Guardar</BotonTexto>
        </div>
      </div>

      {!data.migrada ? <AvisoFicha>Falta preparar la base de datos (migración 20270108_precios_adamia.sql): por ahora todas las empresas pagan la lista general.</AvisoFicha> : null}
      {data.especial && !data.vigente_hoy ? <Nota tono="aviso">El precio especial guardado no rige hoy (empieza el {fechaCorta(data.especial.vigencia_inicio)}{data.especial.vigencia_fin ? ` o terminó el ${fechaCorta(data.especial.vigencia_fin)}` : ""}).</Nota> : null}

      <FranjaDatos data-franja-especial datos={[
        { etiqueta: "Empleados activos", valor: data.empleados_activos, destacado: true },
        { etiqueta: "Archivados", valor: data.empleados_archivados, destacado: true },
        { etiqueta: "Con lista general", valor: `${dinero(data.mensual_lista)} / mes`, destacado: true, dato: "con-lista" },
        { etiqueta: "Con precio especial", valor: vista == null ? "—" : `${dinero(vista)} / mes`, destacado: true, dato: "con-especial" },
      ]} />

      <EstiloCampos variante="linea">
        <SeccionFicha primera titulo="Precio por empleado" subtitulo="Vacío = igual que la lista general.">
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoFormulario id="esp-activo" etiqueta="Empleado activo" ayuda={`MXN / mes · Lista general: ${dinero(listaA)}`} error={errores.precio_activo}>
              {(p) => <input {...p} inputMode="decimal" placeholder={String(listaA)} value={f.precio_activo} onChange={(e) => poner({ precio_activo: e.target.value })} />}
            </CampoFormulario>
            <CampoFormulario id="esp-archivado" etiqueta="Empleado archivado" ayuda={f.precio_archivado === "" ? "Igual que la lista" : `MXN / mes · Lista general: ${dinero(listaR)}`} error={errores.precio_archivado}>
              {(p) => <input {...p} inputMode="decimal" placeholder={String(listaR)} value={f.precio_archivado} onChange={(e) => poner({ precio_archivado: e.target.value })} />}
            </CampoFormulario>
            <div className="grid grid-cols-2 gap-x-4">
              <CampoFormulario id="esp-inicio" etiqueta="Vigencia: desde" error={errores.vigencia_inicio}>
                {(p) => <input {...p} type="date" value={f.vigencia_inicio} onChange={(e) => poner({ vigencia_inicio: e.target.value })} />}
              </CampoFormulario>
              <CampoFormulario id="esp-fin" etiqueta="Hasta" ayuda="Sin fecha fin = para siempre" error={errores.vigencia_fin}>
                {(p) => <input {...p} type="date" value={f.vigencia_fin} min={f.vigencia_inicio || undefined} onChange={(e) => poner({ vigencia_fin: e.target.value })} />}
              </CampoFormulario>
            </div>
            <CampoFormulario id="esp-motivo" etiqueta="Motivo" obligatorio error={errores.motivo} className="sm:col-span-2">
              {(p) => <input {...p} maxLength={300} placeholder="Ej. Cliente fundador · acuerdo anual firmado" value={f.motivo} onChange={(e) => poner({ motivo: e.target.value })} />}
            </CampoFormulario>
            <label className="flex items-center gap-2.5 self-end pb-2 font-semibold text-slate-900">
              <input type="checkbox" className="h-4 w-4 accent-[#2563eb]" checked={f.avisar} onChange={(e) => poner({ avisar: e.target.checked })} data-campo="avisar" />
              Avisar al cliente <span className="font-normal text-slate-700">(correo al dueño al guardar)</span>
            </label>
          </div>
          {errores.general ? <div className="mt-3"><AvisoFicha tono="error">{errores.general}</AvisoFicha></div> : null}
        </SeccionFicha>
      </EstiloCampos>

      <SeccionFicha titulo="Módulos de esta empresa" subtitulo="Precio de lista o especial. Solo se cobran los que tiene activos.">
        <TablaEstandar nombre="Módulos de la empresa" minimo={680} columnas={[{ titulo: "Módulo" }, { titulo: "Activo" }, { titulo: "Lista" }, { titulo: "Especial" }]}>
          {data.modulos.map((m) => {
            const x = f.modulos[m.clave];
            return (
              <tr key={m.clave} className={FILA} data-modulo-empresa={m.clave}>
                <td className={CELDA_NOMBRE}>{m.nombre}</td>
                <td><EtiquetaEstado tono={m.activo ? "exito" : "neutro"}>{m.activo ? "Sí" : "No"}</EtiquetaEstado></td>
                <td>{textoCobro(m.cobro_lista, m.precio_lista)}</td>
                <td>
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <select aria-label={`Precio especial de ${m.nombre}`} className={CONTROL_TABLA} value={x.cobro} onChange={(e) => ponerModulo(m.clave, { cobro: e.target.value })}>
                      <option value="">Igual que la lista</option>
                      <option value="incluido">Incluido ($0)</option>
                      <option value="por_empleado">Por empleado</option>
                      <option value="fijo_mensual">Fijo al mes</option>
                    </select>
                    {x.cobro === "por_empleado" || x.cobro === "fijo_mensual" ? (
                      <>$<input aria-label={`Precio especial de ${m.nombre} (monto)`} inputMode="decimal" className={`${CONTROL_TABLA} w-20 ${errores[`modulo:${m.clave}`] ? "border-red-500" : ""}`} value={x.precio} onChange={(e) => ponerModulo(m.clave, { precio: e.target.value })} /></>
                    ) : null}
                  </span>
                </td>
              </tr>
            );
          })}
        </TablaEstandar>
      </SeccionFicha>

      <SeccionFicha titulo="Cupón" subtitulo="Se aplica a su contratación, encima del precio que tenga (lista o especial). Uno vigente a la vez.">
        {data.cupones?.length ? (
          <ul className="m-0 mb-3 grid list-none gap-1.5 p-0" data-cupones-empresa>
            {data.cupones.map((c, i) => (
              <li key={`${c.codigo}-${i}`}><b className="font-mono text-slate-900">{c.codigo}</b> · {textoBeneficio(c)} · {fechaCorta(c.fecha_inicio)} → {c.fecha_fin ? fechaCorta(c.fecha_fin) : c.duracion === "una_factura" ? "una factura" : "siempre"}</li>
            ))}
          </ul>
        ) : <p className={`m-0 mb-3 ${SECUNDARIO}`}>Sin cupón.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Código del cupón" placeholder="Código del cupón" className="h-9 w-56 rounded-xl border border-slate-200 px-3 text-[13px] uppercase text-slate-900 focus:border-[#2563eb] focus:outline-none"
            value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/\s+/g, ""))} data-campo="codigo-cupon" />
          <BotonTexto onClick={aplicarCupon} disabled={ocupado || !codigo.trim() || !data.contratacion_id} data-accion="aplicar-cupon">Aplicar cupón</BotonTexto>
        </div>
      </SeccionFicha>

      <SeccionFicha titulo="Historial de precios">
        {data.historial?.length ? (
          <TablaEstandar nombre="Historial de precios" minimo={560} columnas={[{ titulo: "Fecha" }, { titulo: "Cambio" }, { titulo: "Quién" }]}>
            {data.historial.map((h) => (
              <tr key={h.id} className={FILA}>
                <td className={CELDA_NOMBRE}>{fechaCorta(h.creado_en)}</td>
                <td className="whitespace-normal">{h.detalle}</td>
                <td>{h.nombre_usuario || "Sistema"}</td>
              </tr>
            ))}
          </TablaEstandar>
        ) : <p className="m-0 text-slate-700">Sin cambios: paga la lista general.</p>}
      </SeccionFicha>
    </div>
  );
}
