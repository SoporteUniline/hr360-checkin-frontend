"use client";

// Cupones › Nuevo / Editar (03/12/2026, maqueta aprobada «Precios ADAMIA», pantalla 4). Elige qué da, cuánto dura y
// quién lo puede usar. Backend: POST/PUT /checador/cupones (solo Admin; hr360-checkin-backend/docs/precios-adamia.md).
// Los cupones de siempre (precio por empleado, N meses, solo empresas nuevas) se siguen creando igual.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import axiosInstance from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import CampoFormulario, { EstiloCampos } from "@/components/formulario/CampoFormulario";
import { Nota } from "@/components/formulario/PiezasFormulario";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { Switch } from "@/components/ui/switch";
import LoadingTable from "@/components/LoadingTable";
import { MODULOS } from "@/lib/modulos/catalogo.mjs";
import { loadCompanyDirectory } from "@/app/dashboard/empresas/directorioEmpresas";
import { dinero, ejemploCupon, validarCupon } from "@/lib/precios/precios.mjs";

const TIPOS = [
  { value: "precio_por_empleado", titulo: "Precio por empleado", ayuda: "Ej. $10 por persona" },
  { value: "porcentaje", titulo: "% de descuento", ayuda: "Sobre el total del mes" },
  { value: "meses_gratis", titulo: "Meses gratis", ayuda: "No se cobra nada" },
  { value: "monto_fijo", titulo: "Monto fijo", ayuda: "Ej. $500 menos" },
];
const DURACIONES = [
  { value: "1", titulo: "1 mes" },
  { value: "n", titulo: "Varios meses", ayuda: "Ej. 3" },
  { value: "una_factura", titulo: "Una factura" },
  { value: "siempre", titulo: "Para siempre" },
];
const VACIO = { codigo: "", tipo: "precio_por_empleado", valor: "", duracion: "meses", meses_duracion: "1", aplica_a: "base_modulos", modulo: "",
  para: "nuevas", id_empresa: "", usos_maximos: "", fecha_limite: "", mostrar_en_web: false, descripcion: "", activo: true };
const OPCIONALES = MODULOS.filter((m) => !m.base);
const errorDe = (e, d) => e?.response?.data?.message || d;

function deCupon(c) {
  return {
    codigo: c.codigo, tipo: c.tipo || "precio_por_empleado",
    valor: c.tipo && c.tipo !== "precio_por_empleado" ? String(c.valor ?? "") : String(c.precio_por_empleado ?? ""),
    duracion: c.duracion || "meses", meses_duracion: String(c.meses_duracion ?? 1),
    aplica_a: c.aplica_a || "base", modulo: c.modulo || "", para: c.para || "nuevas", id_empresa: c.id_empresa ? String(c.id_empresa) : "",
    usos_maximos: c.usos_maximos ? String(c.usos_maximos) : "", fecha_limite: c.fecha_limite || "", mostrar_en_web: Boolean(c.mostrar_en_web),
    descripcion: c.descripcion || "", activo: Boolean(c.activo),
  };
}

// Opción grande tipo radio (las 4 de «Qué da» y las de «Cuánto dura»).
function Opciones({ nombre, opciones, valor, onElegir, columnas = 4 }) {
  return (
    <div role="radiogroup" aria-label={nombre} className={`grid gap-2 ${columnas === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2"}`}>
      {opciones.map((o) => {
        const activa = o.value === valor;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={activa} data-opcion={o.value} onClick={() => onElegir(o.value)}
            className={`min-h-[52px] rounded-xl border px-3 py-2.5 text-left text-[13px] transition-colors ${activa ? "border-2 border-[#2563eb] bg-blue-50/60" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
            <b className="block text-slate-900">{o.titulo}</b>
            {o.ayuda ? <span className="text-slate-700">{o.ayuda}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export default function FormularioCupon({ id = null }) {
  const router = useRouter();
  const lista = useSWR(id ? "/checador/cupones" : null, fetcherWithToken);
  const publico = useSWR("/checador/precios/publico", fetcherWithToken);
  const empresas = useSWR("cupones:empresas", () => loadCompanyDirectory((url) => axiosInstance.get(url, { headers: { Authorization: `Bearer ${Cookies.get("token")}` } }).then((r) => r.data)));
  const existente = useMemo(() => (Array.isArray(lista.data) ? lista.data.find((c) => Number(c.id) === Number(id)) : null), [lista.data, id]);
  const [f, setF] = useState(id ? null : VACIO);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => { if (id && existente && !f) setF(deCupon(existente)); }, [id, existente, f]);

  if (id && (lista.isLoading || (!f && existente))) return <LoadingTable rows={6} />;
  if (id && !existente && !lista.isLoading) return <AvisoFicha tono="error">No se encontró el cupón.</AvisoFicha>;

  const precioActivo = Number(publico.data?.precio_activo) || 60;
  const ej = ejemploCupon(f, { empleados: 22, precioActivo });
  const poner = (cambio) => setF((x) => ({ ...x, ...cambio }));
  const duracionVista = f.duracion === "meses" ? (Number(f.meses_duracion) > 1 || f.meses_duracion === "" ? "n" : "1") : f.duracion;
  const empresasOpciones = (empresas.data?.data ?? []).map((e) => ({ value: String(e.id_empresa), label: e.nombre_empresa }));

  const guardar = async () => {
    const v = validarCupon(f);
    setError(v.error ?? null);
    if (v.error) return;
    setGuardando(true);
    try {
      const headers = { Authorization: `Bearer ${Cookies.get("token")}` };
      if (id) await axiosInstance.put(`/checador/cupones/${id}`, v.datos, { headers });
      else await axiosInstance.post("/checador/cupones", v.datos, { headers });
      enqueueSnackbar(id ? "Cupón actualizado." : "Cupón creado.", { variant: "success" });
      router.push("/dashboard/cupones");
    } catch (e) {
      setError(errorDe(e, "No se pudo guardar el cupón."));
    } finally {
      setGuardando(false);
    }
  };

  const etiquetaValor = { precio_por_empleado: "Precio por empleado activo", porcentaje: "Porcentaje de descuento", monto_fijo: "Monto de descuento", meses_gratis: null }[f.tipo];

  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-pagina="cupon-formulario">
      <EncabezadoPagina
        ruta={[{ texto: "Cupones", href: "/dashboard/cupones" }, { texto: id ? f.codigo : "Nuevo" }]}
        titulo={id ? "Editar cupón" : "Nuevo cupón"}
        descripcion="Elige qué da, cuánto dura y quién lo puede usar."
      />
      {id && existente?.usos > 0 ? <Nota>Este cupón ya se usó {existente.usos} {existente.usos === 1 ? "vez" : "veces"}: los cambios solo aplican a quien lo use desde ahora.</Nota> : null}

      <EstiloCampos variante="linea">
        <SeccionFicha primera titulo="Qué da">
          <Opciones nombre="Qué da" opciones={TIPOS} valor={f.tipo} onElegir={(tipo) => poner({ tipo, valor: "", aplica_a: tipo === "precio_por_empleado" ? "base" : f.aplica_a === "base" && tipo !== "precio_por_empleado" ? "base_modulos" : f.aplica_a })} />
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoFormulario id="cupon-codigo" etiqueta="Código" obligatorio ayuda="Letras y números, sin espacios">
              {(p) => <input {...p} value={f.codigo} maxLength={50} autoComplete="off" onChange={(e) => poner({ codigo: e.target.value.toUpperCase().replace(/\s+/g, "") })} />}
            </CampoFormulario>
            {etiquetaValor ? (
              <CampoFormulario id="cupon-valor" etiqueta={etiquetaValor} obligatorio ayuda={f.tipo === "porcentaje" ? "% (1 a 100)" : "MXN"}>
                {(p) => <input {...p} inputMode="decimal" value={f.valor} onChange={(e) => poner({ valor: e.target.value })} />}
              </CampoFormulario>
            ) : <div className="hidden lg:block" />}
            <CampoFormulario id="cupon-aplica" etiqueta="Aplica a">
              {(p) => f.tipo === "precio_por_empleado"
                ? <select {...p} value="base" disabled><option value="base">Precio base (empleado activo)</option></select>
                : (
                  <select {...p} value={f.aplica_a} onChange={(e) => poner({ aplica_a: e.target.value })}>
                    <option value="base">Precio base</option>
                    <option value="base_modulos">Precio base y módulos</option>
                    <option value="modulo">Un módulo</option>
                  </select>
                )}
            </CampoFormulario>
            {f.aplica_a === "modulo" && f.tipo !== "precio_por_empleado" ? (
              <CampoFormulario id="cupon-modulo" etiqueta="Módulo" obligatorio>
                {(p) => (
                  <select {...p} value={f.modulo} onChange={(e) => poner({ modulo: e.target.value })}>
                    <option value="">Elige el módulo</option>
                    {OPCIONALES.map((m) => <option key={m.clave} value={m.clave}>{m.nombre}</option>)}
                  </select>
                )}
              </CampoFormulario>
            ) : null}
          </div>
        </SeccionFicha>

        <SeccionFicha titulo="Cuánto dura">
          <Opciones nombre="Cuánto dura" opciones={DURACIONES} valor={duracionVista}
            onElegir={(v) => poner(v === "1" ? { duracion: "meses", meses_duracion: "1" } : v === "n" ? { duracion: "meses", meses_duracion: Number(f.meses_duracion) > 1 ? f.meses_duracion : "3" } : { duracion: v })} />
          {duracionVista === "n" ? (
            <div className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              <CampoFormulario id="cupon-meses" etiqueta="Meses" obligatorio>
                {(p) => <input {...p} inputMode="numeric" value={f.meses_duracion} onChange={(e) => poner({ meses_duracion: e.target.value.replace(/\D/g, "") })} />}
              </CampoFormulario>
            </div>
          ) : null}
        </SeccionFicha>

        <SeccionFicha titulo="Quién lo puede usar">
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoFormulario id="cupon-para" etiqueta="Empresas">
              {(p) => (
                <select {...p} value={f.para} onChange={(e) => poner({ para: e.target.value, mostrar_en_web: e.target.value === "empresa" ? false : f.mostrar_en_web })}>
                  <option value="nuevas">Solo nuevas (al contratar)</option>
                  <option value="todas">Todas</option>
                  <option value="empresa">Una empresa</option>
                </select>
              )}
            </CampoFormulario>
            <CampoFormulario id="cupon-usos" etiqueta="Usos máximos" ayuda="Vacío = sin límite">
              {(p) => <input {...p} inputMode="numeric" value={f.usos_maximos} onChange={(e) => poner({ usos_maximos: e.target.value.replace(/\D/g, "") })} />}
            </CampoFormulario>
            <CampoFormulario id="cupon-limite" etiqueta="Se puede usar hasta" ayuda="Vacío = sin fecha">
              {(p) => <input {...p} type="date" value={f.fecha_limite} onChange={(e) => poner({ fecha_limite: e.target.value })} />}
            </CampoFormulario>
            {f.para === "empresa" ? (
              <CampoFormulario id="cupon-empresa" etiqueta="Empresa" obligatorio className="sm:col-span-2 lg:col-span-3">
                {(p) => (
                  <select {...p} value={f.id_empresa} onChange={(e) => poner({ id_empresa: e.target.value })}>
                    <option value="">{empresas.isLoading ? "Cargando empresas…" : "Elige la empresa"}</option>
                    {empresasOpciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                )}
              </CampoFormulario>
            ) : null}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
            <label className="inline-flex items-center gap-2.5 font-semibold text-slate-900">
              <Switch checked={f.mostrar_en_web} disabled={f.para === "empresa"} onCheckedChange={(v) => poner({ mostrar_en_web: v })} data-campo="mostrar-en-web" />
              Mostrar en la página /precios
            </label>
            <label className="inline-flex items-center gap-2.5 font-semibold text-slate-900">
              <Switch checked={f.activo} onCheckedChange={(v) => poner({ activo: v })} data-campo="activo" />
              {f.activo ? "Activo" : "Pausado"}
            </label>
          </div>
        </SeccionFicha>
      </EstiloCampos>

      <p className="m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-900" data-ejemplo-cupon>
        Ejemplo con {ej.empleados} empleados: pagan <b>{dinero(ej.paga)}</b> {ej.cuando} en lugar de {dinero(ej.normal)}. {ej.despues}
      </p>
      {error ? <AvisoFicha tono="error">{error}</AvisoFicha> : null}

      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white py-3">
        <BotonTexto variante="secundario" href="/dashboard/cupones">Cancelar</BotonTexto>
        <BotonTexto variante="primario" onClick={guardar} disabled={guardando} data-accion="guardar-cupon">{guardando ? "Guardando…" : id ? "Guardar cambios" : "Crear cupón"}</BotonTexto>
      </div>
    </div>
  );
}
