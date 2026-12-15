"use client";
// Gestión de personal → Nuevos ingresos (maqueta 1, aprobada 27/12/2026). Tablero de quienes están por entrar: resumen,
// avance de cada persona (datos, documentos, firma, rostro) y su siguiente paso. RH invita a mano (DialogoInvitar) o la
// persona aparece sola al marcarla «Contratado» en Reclutamiento. Backend: GET /checador/induccion/procesos.
// ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina (empresa e «Invitar») →
// AvisoFicha si falta plantilla → ResumenFranja (antes 4 tarjetas de números) → TARJETA_TABLA con BarraTabla arriba
// (10/50/100 y paginación, en el cliente) y una línea por persona (Puesto y Sucursal en columnas propias, «Siguiente
// paso» como enlace y AccionesFila fija a la derecha). Teléfono: una tarjeta por persona, como antes (sin scroll lateral).
import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { RUTA_PLANTILLAS, RUTA_TABLERO, API, TONO_CHIP, chipsAvance, fechaCorta, origenTexto } from "@/lib/induccion/induccion.mjs";
import { Avatar, AvisoError, ChipsAvance, get, opcionesSwr, botonPrimario, botonSecundario } from "./comun";
import DialogoInvitar from "./DialogoInvitar";

const TONO_SIGUIENTE = { corregir: "text-red-700", en_proceso: "text-amber-800", revisar: "text-amber-800", sin_abrir: "text-slate-600", alta: "text-green-700", dar_alta: "text-slate-900" };

// Siguiente paso. `compacto`: en la tabla de escritorio, un enlace de 13 px (sin botón de 40 px que haga alta la fila).
function Siguiente({ p, compacto = false }) {
  const href = `${RUTA_TABLERO}/${p.id}`;
  if (compacto) {
    const azul = "text-[13px] font-semibold text-[#2563EB] hover:underline";
    if (p.siguiente?.clave === "dar_alta") return <Link href={href} className={azul}>Revisar y dar de alta</Link>;
    if (p.siguiente?.clave === "revisar") return <Link href={href} className={azul}>{p.siguiente.texto}</Link>;
    if (p.estado === "alta") return <Link href={href} className={azul}>Ver checklist →</Link>;
    if (p.siguiente?.clave === "sin_abrir") return <Link href={href} className={azul}>Reenviar por WhatsApp</Link>;
    return <Link href={href} className={`text-[13px] font-medium hover:underline ${TONO_SIGUIENTE[p.siguiente?.clave] ?? "text-slate-700"}`}>{p.siguiente?.texto}</Link>;
  }
  if (p.siguiente?.clave === "dar_alta") return <Link href={href} className={`${botonPrimario} min-h-10 px-3 text-[13px]`}>Revisar y dar de alta</Link>;
  if (p.siguiente?.clave === "revisar") return <Link href={href} className={`${botonSecundario} min-h-10 px-3 text-[13px]`}>{p.siguiente.texto}</Link>;
  if (p.estado === "alta") return <Link href={href} className="inline-flex min-h-11 items-center text-[13px] font-bold text-[#2563EB] hover:underline">Ver checklist →</Link>;
  if (p.siguiente?.clave === "sin_abrir") return <Link href={href} className={`${botonSecundario} min-h-10 px-3 text-[13px]`}>Reenviar por WhatsApp</Link>;
  return <Link href={href} className={`inline-flex min-h-11 items-center text-[13px] font-medium hover:underline ${TONO_SIGUIENTE[p.siguiente?.clave] ?? "text-slate-700"}`}>{p.siguiente?.texto}</Link>;
}

function Avance({ p }) {
  if (p.estado === "alta") {
    return <span className="text-sm text-slate-700">Expediente completo · checklist del primer día {p.checklist.hechas}/{p.checklist.total}</span>;
  }
  return <ChipsAvance avance={p.avance} sinAbrir={!p.abierto && p.estado === "invitado"} />;
}

// El mismo avance en UNA línea (tabla de escritorio): chips seguidos y una barra corta.
function AvanceLinea({ p }) {
  if (p.estado === "alta") {
    return <span>Expediente completo · checklist del primer día {p.checklist.hechas}/{p.checklist.total}</span>;
  }
  if (!p.abierto && p.estado === "invitado") {
    return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-semibold text-slate-600">Invitación enviada · sin abrir</span>;
  }
  const { chips, porcentaje } = chipsAvance(p.avance);
  return (
    <span className="inline-flex items-center gap-1.5">
      {chips.map((c) => <span key={c.clave} className={`rounded-full px-2 py-0.5 text-[13px] ${TONO_CHIP[c.tono]}`}>{c.texto}</span>)}
      <span role="progressbar" aria-label="Avance" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} className="ml-1 block h-1.5 w-16 rounded-full bg-slate-200">
        <span className={`block h-1.5 rounded-full ${porcentaje >= 100 ? "bg-green-600" : "bg-[#2563EB]"}`} style={{ width: `${porcentaje}%` }} />
      </span>
    </span>
  );
}

const nombre = (p) => [p.nombre, p.apellido_paterno].filter(Boolean).join(" ");
const puesto = (p) => [p.puesto, p.sucursal ? `Sucursal ${p.sucursal}` : null].filter(Boolean).join(" · ") || "—";

export default function NuevosIngresos() {
  const empresa = useEmpresaNomina();
  const q = empresa.idEmpresa ? `?empresa=${empresa.idEmpresa}` : null;
  const tablero = useSWR(q ? `${API}/procesos${q}` : null, get, opcionesSwr);
  const plantillas = useSWR(q ? `${API}/plantillas${q}` : null, get, opcionesSwr);
  const [invitar, setInvitar] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  useEffect(() => { setPage(1); }, [empresa.idEmpresa]);
  const d = tablero.data;
  const hoy = d?.hoy;
  const sinPlantilla = plantillas.data && !plantillas.data.plantillas?.length;
  const procesos = d?.procesos ?? [];
  const pagina = procesos.slice((page - 1) * limit, page * limit);
  const cargando = tablero.isLoading || (!d && !tablero.error);

  // Antes 4 tarjetas de números. En la barra: En preingreso y Por revisar documentos; las otras dos, solo en la leyenda.
  const n = (v) => Number(v ?? 0);
  const segmentos = [
    { id: "preingreso", label: "En preingreso", n: n(d?.resumen?.preingreso), color: "#0ea5e9" },
    { id: "por_revisar", label: "Por revisar documentos", n: n(d?.resumen?.por_revisar), color: "#eab308" },
    { id: "entran_semana", label: "Entran esta semana", n: n(d?.resumen?.entran_semana), color: "#22c55e", enBarra: false },
    { id: "tareas_atrasadas", label: "Tareas del primer día atrasadas", n: n(d?.resumen?.tareas_atrasadas), color: "#ef4444", enBarra: false },
  ];

  return (
    <div className="space-y-5" data-pantalla="nuevos-ingresos" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Nuevos ingresos"
        descripcion="Cada persona contratada llena sus datos, sube documentos y firma desde su celular. Tú solo revisas."
        acciones={(
          <>
            <SelectorEmpresa {...empresa} />
            <Button onClick={() => setInvitar(true)} disabled={!empresa.idEmpresa || sinPlantilla} className="min-h-11 rounded-xl lg:min-h-9">
              <Plus aria-hidden="true" />Invitar a un nuevo ingreso
            </Button>
          </>
        )}
      />

      {sinPlantilla ? (
        <AvisoFicha accion={{ href: RUTA_PLANTILLAS, texto: "Configurar plantilla" }}>
          Para invitar, primero define tu plantilla de inducción: qué documentos pides, qué se firma y quién hace cada tarea. ADAMIA trae una sugerida para empezar.
        </AvisoFicha>
      ) : null}
      <AvisoError error={tablero.error} porDefecto="No se pudieron cargar los nuevos ingresos." />

      <ResumenFranja cifra={procesos.length} etiqueta={<>Personas<br />en proceso</>} segmentos={segmentos} cargando={cargando} />

      <section aria-label="Personas" className={TARJETA_TABLA} data-tabla-ingresos>
        <BarraTabla page={page} limit={limit} total={procesos.length} onPageChange={setPage} onLimitChange={setLimit} />
        {cargando ? <p role="status" className={SIN_DATOS}>Cargando nuevos ingresos…</p> : null}
        {d && !procesos.length ? (
          <p className={SIN_DATOS}>Aún no hay nuevos ingresos. Invita a alguien o márcalo como «Contratado» en Reclutamiento.</p>
        ) : null}

        {/* Escritorio: tabla estándar, una línea por persona. */}
        {pagina.length ? (
          <div className={`hidden lg:block ${DESPLAZA_TABLA}`}>
            <table className="w-full border-collapse" data-tabla-ingresos-estandar>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Persona</th>
                  <th scope="col" className={TH}>Origen</th>
                  <th scope="col" className={TH}>Puesto</th>
                  <th scope="col" className={TH}>Sucursal</th>
                  <th scope="col" className={TH}>Ingresa</th>
                  <th scope="col" className={TH}>Avance</th>
                  <th scope="col" className={TH}>Siguiente paso</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {pagina.map((p) => (
                  <tr key={p.id} data-proceso={p.id} className={`${FILA} ${p.siguiente?.clave === "dar_alta" ? "bg-amber-50/60 [&>td]:bg-amber-50/60" : ""}`}>
                    <td className={CELDA_NOMBRE}>
                      <Link href={`${RUTA_TABLERO}/${p.id}`} className="hover:text-[#2563EB] hover:underline">{nombre(p)}</Link>
                    </td>
                    <td className="text-slate-500">{origenTexto(p, hoy)}</td>
                    <td>{p.puesto || <span className={VACIO}>—</span>}</td>
                    <td>{p.sucursal ? `Sucursal ${p.sucursal}` : <span className={VACIO}>—</span>}</td>
                    <td>{fechaCorta(p.fecha_ingreso, hoy)}</td>
                    <td><AvanceLinea p={p} /></td>
                    <td><Siguiente p={p} compacto /></td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[{ accion: "ver", href: `${RUTA_TABLERO}/${p.id}` }]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Teléfono: una tarjeta por persona (como antes). */}
        <ul className="lg:hidden">
          {pagina.map((p) => (
            <li key={p.id} data-proceso={p.id}
              className={`grid gap-3 border-t border-slate-200 px-4 py-4 first:border-t-0 ${p.siguiente?.clave === "dar_alta" ? "bg-amber-50/60" : ""}`}>
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar persona={p} id={p.id} />
                <span className="min-w-0">
                  <Link href={`${RUTA_TABLERO}/${p.id}`} className="flex min-h-11 items-center truncate text-sm font-bold text-slate-900 hover:underline">{nombre(p)}</Link>
                  <span className="block text-[13px] text-slate-500">{origenTexto(p, hoy)}</span>
                </span>
              </span>
              <span className="text-sm text-slate-700"><span className="text-slate-500">Puesto: </span>{puesto(p)}</span>
              <span className="text-sm text-slate-700"><span className="text-slate-500">Ingresa: </span>{fechaCorta(p.fecha_ingreso, hoy)}</span>
              <Avance p={p} />
              <span><Siguiente p={p} /></span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-[13px] text-slate-500">
        Al marcar a un candidato como «Contratado» en Reclutamiento, aparece aquí solo y le llega la invitación por WhatsApp. RH revisa los documentos y con un clic queda dado de alta como empleado.
      </p>

      <DialogoInvitar abierto={invitar} alCerrar={() => setInvitar(false)} idEmpresa={empresa.idEmpresa}
        nombreEmpresa={empresa.empresas.find((e) => e.id === empresa.idEmpresa)?.nombre} alInvitar={() => tablero.mutate()} />
    </div>
  );
}
