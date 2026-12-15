"use client";
// Super Admin › Resumen (/dashboard) (14/01/2027, maqueta «Super Admin ordenado» aprobada por el dueño). Antes /dashboard
// solo mandaba a /dashboard/empresas; Empresas sigue igual en Clientes (menú y accesos rápidos de abajo).
// Indicadores SOLO de endpoints que ya existían (si uno falla, muestra «—», no inventa):
//   - Empresas activas: el directorio de /dashboard/empresas (GET /empresas, misma caché) con estado «Activo».
//   - Seguimientos de hoy: GET /checador/ventas/hoy (vencidos + de hoy), el mismo de Ventas › Prospectos › Hoy.
//   - Facturas por cobrar: GET /stripe/dashboard-financiero (saldo pendiente + vencido), el de Cobranza › Facturación.
//   - Comisiones por pagar: GET /checador/partners (suma de «por pagar»), el de Ventas › Partners.
// Debajo, una tarjeta por grupo del menú (src/components/Sidebar/menuSuperAdmin.js) con accesos rápidos.
import Link from "next/link";
import useSWR from "swr";
import axios from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { lector } from "@/lib/ventas/api";
import { estadoAutenticador } from "@/lib/autenticador/api";
import { COMPANY_DIRECTORY_KEY, loadCompanyDirectory } from "@/app/dashboard/empresas/directorioEmpresas";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { menuGroupsAdmin } from "@/components/Sidebar/menuSuperAdmin";

const TARJETA = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";
const SWR = { shouldRetryOnError: false, revalidateOnFocus: false };
const dinero = (n) => Number(n || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
const numero = (n) => Number(n || 0).toLocaleString("es-MX");

// Mismo cargador que /dashboard/empresas: comparten la llave y la caché.
const cargarDirectorio = () => loadCompanyDirectory(async (url) => (await axios.get(url, { timeout: 15000 })).data);

function Indicador({ titulo, valor, detalle, href, cargando, error, id }) {
  return (
    <Link href={href} className={`${TARJETA} block transition-colors hover:border-[#2563eb]/40 hover:bg-slate-50`} data-kpi={id}>
      <span className="block text-[13px] text-slate-600">{titulo}</span>
      <b className="mt-0.5 block text-[22px] font-bold leading-tight tabular-nums text-slate-900" data-kpi-valor="">
        {cargando ? "…" : error ? "—" : valor}
      </b>
      <span className="mt-0.5 block text-[12.5px] text-slate-500">{error ? "No disponible por ahora" : cargando ? "Consultando…" : detalle}</span>
    </Link>
  );
}

export default function ResumenSuperAdmin() {
  const empresas = useSWR(COMPANY_DIRECTORY_KEY, cargarDirectorio, { ...SWR, dedupingInterval: 15000 });
  const hoy = useSWR("/checador/ventas/hoy", lector, SWR);
  const finanzas = useSWR("/stripe/dashboard-financiero", fetcherWithToken, SWR);
  const partners = useSWR("/checador/partners", lector, SWR);
  const autenticador = useSWR("/auth/autenticador", estadoAutenticador, SWR);

  const activas = (empresas.data?.data ?? []).filter((e) => e.estado === "Activo").length;
  const total = empresas.data?.total ?? 0;
  const seguimientos = hoy.data?.items?.length ?? 0;
  const resumen = finanzas.data?.resumen ?? {};
  const porCobrarFacturas = Number(resumen.facturas_pendientes || 0) + Number(resumen.facturas_vencidas || 0);
  const lista = partners.data?.partners ?? [];
  const comisiones = lista.reduce((a, p) => a + Number(p.por_pagar || 0), 0);
  const conComision = lista.filter((p) => Number(p.por_pagar || 0) > 0).length;

  const grupos = menuGroupsAdmin.filter((g) => g.group !== "Resumen");
  const autenticadorActivo = autenticador.data?.disponible && autenticador.data?.activo;

  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-vista="resumen-super-admin">
      <EncabezadoPagina titulo="Resumen" descripcion="Lo que pide tu atención hoy" />

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Indicador id="empresas" titulo="Empresas activas" href="/dashboard/empresas" cargando={empresas.isLoading} error={empresas.error}
          valor={numero(activas)} detalle={`de ${numero(total)} registradas`} />
        <Indicador id="seguimientos" titulo="Seguimientos de hoy" href="/dashboard/prospectos?vista=hoy" cargando={hoy.isLoading} error={hoy.error}
          valor={numero(seguimientos)} detalle={hoy.data?.vencidos ? `${numero(hoy.data.vencidos)} vencidos` : "Ventas › Prospectos"} />
        <Indicador id="facturas" titulo="Facturas por cobrar" href="/dashboard/facturacion" cargando={finanzas.isLoading} error={finanzas.error}
          valor={dinero(resumen.saldo_pendiente)} detalle={`${numero(porCobrarFacturas)} ${porCobrarFacturas === 1 ? "factura" : "facturas"} · ${numero(resumen.facturas_vencidas)} vencidas`} />
        <Indicador id="comisiones" titulo="Comisiones por pagar" href="/dashboard/partners" cargando={partners.isLoading} error={partners.error}
          valor={dinero(comisiones)} detalle={`${numero(conComision)} ${conComision === 1 ? "partner" : "partners"}`} />
      </section>

      <section aria-label="Accesos rápidos" className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {grupos.map((g) => (
          <div key={g.group} className={TARJETA} data-grupo-resumen={g.group}>
            <h2 className="mb-2 flex items-center gap-2 text-[14.5px] font-bold text-slate-900">
              <span className="grid size-7 place-items-center rounded-lg bg-[#eaf1ff] text-[#2563eb]"><g.groupIcon className="size-4" aria-hidden="true" /></span>
              {g.group}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {g.items.map((it) => (
                <Link key={it.url} href={it.url} title={it.title}
                  className="inline-flex min-h-8 items-center rounded-full bg-[#eaf1ff] px-3 text-[12.5px] font-semibold text-[#1d4ed8] hover:bg-[#dbe6ff]">
                  {it.corto ?? it.title}
                </Link>
              ))}
              {g.group === "Sistema" && autenticadorActivo ? <span className={etiqueta("exito")} data-autenticador-activo="">Autenticador activo</span> : null}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
