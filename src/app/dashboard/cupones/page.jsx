"use client";

// Dashboard › Cupones (03/12/2026, maqueta aprobada «Precios ADAMIA», pantalla 3). Antes: solo «precio por empleado
// durante N meses» en una ventana. Ahora: qué da (precio por empleado, % de descuento, meses gratis, monto fijo), duración,
// para quién, usos (con límite), vence, estado (activo / pausado / vencido / agotado / usado), quién lo usó y cuánto
// descontó. Crear y editar en página (/dashboard/cupones/nuevo y /dashboard/cupones/[id]).
// Backend: /checador/cupones (solo Admin; hr360-checkin-backend/docs/precios-adamia.md). Los de siempre (LANZAMIENTO10)
// se leen como «precio por empleado» y siguen igual.
import { useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { Pause, Play, Plus, Users } from "lucide-react";
import axiosInstance from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import LoadingTable from "@/components/LoadingTable";
import { modulo as moduloCatalogo } from "@/lib/modulos/catalogo.mjs";
import { TEXTO_ESTADO_CUPON, TONO_ESTADO_CUPON, dinero, fechaCorta, textoBeneficio, textoDuracion, textoPara } from "@/lib/precios/precios.mjs";

const errorDe = (e, d) => e?.response?.data?.message || d;
const auth = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
const COLOR = { activo: "#16a34a", pausado: "#94a3b8", vencido: "#dc2626", agotado: "#d97706", usado: "#0284c7" };

export default function CuponesPage() {
  const { data, error, isLoading, mutate } = useSWR("/checador/cupones", fetcherWithToken);
  const [cambiando, setCambiando] = useState(null);
  const [usos, setUsos] = useState(null);

  if (isLoading) return <LoadingTable rows={5} />;
  if (error) return <AvisoFicha tono="error">Error al cargar los cupones.</AvisoFicha>;

  const cupones = Array.isArray(data) ? data : [];
  const estadoDe = (c) => c.estado ?? (c.activo ? "activo" : "pausado");
  const porEstado = (e) => cupones.filter((c) => estadoDe(c) === e).length;
  const descontado = cupones.reduce((s, c) => s + Number(c.monto_descontado || 0), 0);

  const alternar = async (c) => {
    setCambiando(c.id);
    try {
      await axiosInstance.patch(`/checador/cupones/${c.id}/estado`, { activo: !c.activo }, auth());
      enqueueSnackbar(c.activo ? `Cupón ${c.codigo} pausado.` : `Cupón ${c.codigo} activo.`, { variant: "success" });
      await mutate();
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudo cambiar el cupón."), { variant: "error" });
    } finally {
      setCambiando(null);
    }
  };

  const verUsos = async (c) => {
    setUsos({ cupon: c, cargando: true, filas: [] });
    try {
      const { data: r } = await axiosInstance.get(`/checador/cupones/${c.id}/usos`, auth());
      setUsos({ cupon: c, cargando: false, filas: r.usos ?? [] });
    } catch (e) {
      setUsos({ cupon: c, cargando: false, filas: [], error: errorDe(e, "No se pudo cargar quién lo usó.") });
    }
  };

  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-pagina="cupones">
      <EncabezadoPagina
        ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Cupones" }]}
        titulo="Cupones"
        descripcion="Descuentos para contratar o para empresas que ya usan ADAMIA."
        acciones={<BotonTexto variante="primario" Icono={Plus} href="/dashboard/cupones/nuevo" data-accion="nuevo-cupon">Nuevo cupón</BotonTexto>}
      />

      <ResumenFranja cifra={cupones.length} etiqueta={<>cupones<br />registrados</>} segmentos={[
        ...["activo", "pausado", "vencido", "agotado", "usado"].map((e) => ({ id: e, label: TEXTO_ESTADO_CUPON[e], n: porEstado(e), color: COLOR[e] })).filter((s) => s.n > 0 || s.id === "activo"),
        { id: "descontado", label: "Descontado", n: dinero(descontado), color: "#2563eb", enBarra: false },
      ]} />

      <div className={TARJETA_TABLA} role="region" aria-label="Cupones">
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" style={{ minWidth: 960 }}>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Código</th>
                <th scope="col" className={TH}>Qué da</th>
                <th scope="col" className={TH}>Duración</th>
                <th scope="col" className={TH}>Para</th>
                <th scope="col" className={`${TH} text-right`}>Usos</th>
                <th scope="col" className={`${TH} text-right`}>Descontado</th>
                <th scope="col" className={TH}>Vence</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {cupones.length === 0 ? (
                <tr><td colSpan={9} className={SIN_DATOS}>No hay cupones. Crea el primero con «Nuevo cupón».</td></tr>
              ) : cupones.map((c) => {
                const estado = estadoDe(c);
                return (
                  <tr key={c.id} className={FILA} data-cupon={c.codigo}>
                    <td className={CELDA_NOMBRE}><span className="font-mono">{c.codigo}</span></td>
                    <td>{textoBeneficio(c, moduloCatalogo(c.modulo)?.nombre)}{c.aplica_a === "base_modulos" ? <span className={SECUNDARIO}> · base y módulos</span> : null}</td>
                    <td>{textoDuracion(c)}</td>
                    <td>{textoPara(c)}</td>
                    <td className="text-right tabular-nums">{c.usos_maximos ? `${c.usos || 0} / ${c.usos_maximos}` : c.usos || 0}</td>
                    <td className="text-right tabular-nums">{Number(c.monto_descontado) ? dinero(c.monto_descontado) : <span className={SECUNDARIO}>—</span>}</td>
                    <td>{c.fecha_limite ? fechaCorta(c.fecha_limite) : <span className={SECUNDARIO}>Sin fecha</span>}</td>
                    <td className="whitespace-nowrap">
                      <EtiquetaEstado tono={TONO_ESTADO_CUPON[estado]}>{TEXTO_ESTADO_CUPON[estado] ?? estado}</EtiquetaEstado>
                      {c.mostrar_en_web ? <span className={`ml-1.5 ${SECUNDARIO}`}>· en la web</span> : null}
                    </td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[
                        { accion: "usos", etiqueta: "Quién lo usó", Icono: Users, tono: "azul", onClick: () => verUsos(c) },
                        { accion: "editar", etiqueta: "Editar", href: `/dashboard/cupones/${c.id}` },
                        { accion: c.activo ? "pausar" : "activar", etiqueta: c.activo ? "Pausar" : "Activar", Icono: c.activo ? Pause : Play, tono: c.activo ? "azul" : "verde", onClick: () => alternar(c), disabled: cambiando === c.id },
                      ]} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="m-0 text-[13px] text-slate-700">
        Cambiar un cupón solo afecta a quien lo use desde ahora: los que ya se aplicaron conservan su precio y duración.
        Un cupón se aplica encima del precio de la empresa (lista o precio especial).
      </p>

      <Dialog open={Boolean(usos)} onOpenChange={(v) => { if (!v) setUsos(null); }}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Quién usó {usos?.cupon?.codigo}</DialogTitle>
            <DialogDescription>Empresas, desde cuándo y cuánto les ha descontado en sus facturas.</DialogDescription>
          </DialogHeader>
          {usos?.cargando ? <p className="m-0 text-[13px]">Cargando…</p> : usos?.error ? <AvisoFicha tono="error">{usos.error}</AvisoFicha> : usos?.filas?.length ? (
            <div className={TARJETA_TABLA} data-usos>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse" style={{ minWidth: 520 }}>
                  <thead><tr className={FILA_ENCABEZADO}><th className={TH_NOMBRE}>Empresa</th><th className={TH}>Desde</th><th className={TH}>Hasta</th><th className={`${TH} text-right`}>Descontado</th></tr></thead>
                  <tbody>
                    {usos.filas.map((u, i) => (
                      <tr key={`${u.contratacion_id}-${i}`} className={FILA}>
                        <td className={CELDA_NOMBRE}>{u.nombre_empresa || `Contratación ${u.contratacion_id}`}</td>
                        <td>{fechaCorta(u.fecha_inicio)}</td>
                        <td>{u.fecha_fin ? fechaCorta(u.fecha_fin) : u.duracion === "una_factura" ? "Una factura" : "Siempre"}</td>
                        <td className="text-right tabular-nums">{dinero(u.monto_descontado)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : <p className="m-0 text-[13px] text-slate-700">Nadie lo ha usado todavía.</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
