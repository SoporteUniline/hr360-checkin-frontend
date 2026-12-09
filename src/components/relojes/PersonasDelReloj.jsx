"use client";
// «Personas del reloj» (16/01/2027, maqueta aprobada por el dueño, pestañas 2 y 3). Las personas que tiene registradas un
// reloj ZKTeco, tal como las mandó el reloj, comparadas por su número (PIN) con el «Código de empleado» de los empleados
// de LA EMPRESA DEL RELOJ: Nueva / Ya está / Revisar. Se eligen las que se crean como empleados (con «Seleccionar las N
// nuevas», buscador, filtro de situación y el departamento que se les pondrá) y se confirma. No se borra ni cambia nada
// en el reloj. Lista del estándar (docs/estandar-listas.md): encabezado → ResumenFranja → filtros → tabla con BarraTabla;
// renglones en celular. Reglas y textos: src/lib/relojes/traerReloj.mjs.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { CheckCircle2, RotateCcw, Search, UserPlus } from "lucide-react";
import axios from "@/lib/axios";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO,
  SELECT_FILTRO, TARJETA_TABLA, TH, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { fechaHoraDe } from "@/lib/relojes/relojes.mjs";
import {
  FILTROS_SITUACION, SITUACIONES, elegible, filtrarPersonasReloj, mensajeError, pinsNuevas, puedeTraer, resumenCreacion, revisarSeleccion,
  rutaPorCompletar, textoEmpleado, textoLectura, textoRegistro,
} from "@/lib/relojes/traerReloj.mjs";
import { BotonTraer, Esperando, useLecturaReloj } from "./TraerPersonas";

const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-900";
const CAMPO = "h-9 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-100";
const CASILLA = "h-4 w-4 cursor-pointer accent-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40";
const pedir = (url) => axios.get(url).then((r) => r.data);

function Situacion({ p }) {
  const s = SITUACIONES[p.situacion] ?? SITUACIONES.revisar;
  return <span className={etiqueta(s.tono)} data-situacion={p.situacion}>{s.texto}</span>;
}

/** Nombre a escribir cuando el reloj no trae uno (solo si está elegida). */
function NombreEscrito({ p, valor, onCambiar }) {
  return (
    <input type="text" value={valor} maxLength={60} onChange={(e) => onCambiar(p.pin, e.target.value)} placeholder="Escribe su nombre"
      aria-label={`Nombre para el número ${p.pin}`} data-nombre-pin={p.pin}
      className="h-8 w-56 max-w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-100" />
  );
}

/**
 * Props: id (del reloj ZKTeco), hrefLista (lista de relojes), hrefReloj (ficha del reloj), guia (URL de la guía).
 */
export default function PersonasDelReloj({ id, hrefLista, hrefReloj, guia }) {
  const router = useRouter();
  const lectura = useLecturaReloj(id);
  const d = lectura.datos;
  const [buscar, setBuscar] = useState("");
  const [situacion, setSituacion] = useState("todas");
  const [departamento, setDepartamento] = useState("");
  const [seleccion, setSeleccion] = useState(() => new Set());
  const [nombres, setNombres] = useState({});
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [confirmar, setConfirmar] = useState(false);
  const [creando, setCreando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const idEmpresa = d?.reloj?.id_empresa ?? null;
  const { data: deptos } = useSWR(idEmpresa ? `/checador/departamentos?id_empresa=${idEmpresa}` : null, pedir, { revalidateOnFocus: false, shouldRetryOnError: false });
  const departamentos = useMemo(() => [...new Set((deptos?.departamentos ?? []).map((x) => x.nombre).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [deptos]);

  const personas = useMemo(() => d?.personas ?? [], [d]);
  const filtradas = useMemo(() => filtrarPersonasReloj(personas, { buscar, situacion }), [personas, buscar, situacion]);
  const nuevas = useMemo(() => pinsNuevas(personas), [personas]);
  const pagina0 = Math.min(pagina, Math.max(1, Math.ceil(filtradas.length / porPagina)));
  const visibles = filtradas.slice((pagina0 - 1) * porPagina, pagina0 * porPagina);
  const elegidas = personas.filter((p) => seleccion.has(p.pin) && elegible(p));
  const revision = revisarSeleccion(personas, elegidas.map((p) => p.pin), nombres);
  const todasNuevas = nuevas.length > 0 && nuevas.every((pin) => seleccion.has(pin));

  const alternar = (pin) => setSeleccion((s) => {
    const n = new Set(s);
    if (n.has(pin)) n.delete(pin); else n.add(pin);
    return n;
  });
  const alternarNuevas = () => setSeleccion((s) => {
    const n = new Set(s);
    if (todasNuevas) nuevas.forEach((pin) => n.delete(pin)); else nuevas.forEach((pin) => n.add(pin));
    return n;
  });
  const escribir = (pin, valor) => setNombres((x) => ({ ...x, [pin]: valor }));
  const limpiar = () => { setBuscar(""); setSituacion("todas"); setPagina(1); };

  const crear = async () => {
    setConfirmar(false);
    setCreando(true);
    try {
      const pins = elegidas.map((p) => p.pin);
      const escritos = Object.fromEntries(pins.filter((pin) => String(nombres[pin] ?? "").trim()).map((pin) => [pin, nombres[pin].trim()]));
      const { data } = await axios.post(`/checador/dispositivos/${id}/usuarios-reloj/crear`, { pins, nombres: escritos, departamento: departamento || null });
      setResultado(data);
      setSeleccion(new Set());
      enqueueSnackbar(resumenCreacion(data), { variant: "success" });
      await lectura.recargar();
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudieron crear los empleados."), { variant: "error" });
    } finally {
      setCreando(false);
    }
  };

  if (lectura.error) {
    const texto = lectura.error?.response?.status === 404 ? "No encontramos ese reloj: quizá se eliminó." : mensajeError(lectura.error, "No se pudo cargar la lista del reloj.");
    return (
      <div className="w-full space-y-5 p-1" data-vista="personas-reloj">
        <EncabezadoPagina ruta={[{ texto: "Relojes checadores", href: hrefLista }, { texto: "Personas del reloj" }]} titulo="Personas del reloj" />
        <AvisoFicha tono="error" accion={{ texto: "Volver a intentar", onClick: () => lectura.recargar() }}>{texto}</AvisoFicha>
      </div>
    );
  }
  if (!d) return <p role="status" className="m-0 p-1 text-[13px] text-slate-700">Cargando la lista del reloj…</p>;

  const nombreReloj = d.reloj?.nombre || `Reloj ${d.reloj?.serie ?? ""}`;
  const t = textoLectura(d.lectura, d.resumen?.total ?? 0);
  const leido = d.lectura?.recibida_en || d.lectura?.terminada_en;
  const descripcion = d.migracion === false
    ? "Esta función todavía no está activa."
    : leido ? `Leído ${fechaHoraDe(leido)} · ${d.resumen.total === 1 ? "1 persona registrada" : `${d.resumen.total} personas registradas`} en el aparato` : "Todavía no se ha leído la lista de este reloj.";
  const p = puedeTraer(d);
  const n = elegidas.length;
  const r = d.resumen ?? { total: 0, nuevas: 0, ya_estan: 0, revisar: 0 };
  const alternarSituacion = (id2) => { setSituacion(situacion === id2 ? "todas" : id2); setPagina(1); };

  return (
    <div className="w-full space-y-5 p-1 text-[13px] text-slate-900" data-vista="personas-reloj">
      <EncabezadoPagina
        ruta={[{ texto: "Relojes checadores", href: hrefLista }, { texto: nombreReloj, href: hrefReloj }, { texto: "Personas del reloj" }]}
        titulo="Personas del reloj"
        descripcion={<span className="text-[13px] text-slate-700" data-leido>{descripcion}</span>}
        acciones={(
          <div className="flex flex-wrap items-center gap-2">
            <BotonTraer lectura={lectura} variante="secundario" />
            <BotonTexto variante="primario" Icono={UserPlus} disabled={!n || creando} onClick={() => setConfirmar(true)} data-crear>
              {creando ? "Creando…" : n === 0 ? "Crear empleados" : n === 1 ? "Crear 1 empleado" : `Crear ${n} empleados`}
            </BotonTexto>
          </div>
        )}
      />

      {d.migracion === false ? <AvisoFicha>Esta función todavía no está activa. Pide a soporte de ADAMIA que la active.</AvisoFicha> : null}
      {p.motivo === "sin_senal" ? <AvisoFicha accion={{ texto: "Ver la guía", href: guia }}><b>Conecta el reloj primero.</b> {p.ayuda}</AvisoFicha> : null}
      {t?.tono === "espera" ? <Esperando texto={t} /> : null}
      {t && ["aviso", "error"].includes(t.tono) ? <AvisoFicha tono={t.tono === "error" ? "error" : "aviso"}><b>{t.titulo}.</b> {t.detalle}</AvisoFicha> : null}

      {resultado ? (
        <div role="status" data-resultado-crear className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-white px-4 py-3">
          <span className="flex min-w-0 items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
            <span><b className="font-semibold">{resumenCreacion(resultado)}</b> <span className="text-slate-700">Ahora completa su información.</span></span>
          </span>
          <BotonTexto variante="primario" Icono={false} onClick={() => router.push(rutaPorCompletar(resultado.id_empresa ?? idEmpresa))}>Completar información</BotonTexto>
        </div>
      ) : null}

      <p className={NOTA}>ADAMIA compara el <b>número del reloj (PIN)</b> con el <b>código de checador</b> de los empleados de {d.reloj?.nombre_empresa || "la empresa del reloj"}. No se borra ni cambia nada en el reloj.</p>

      <ResumenFranja
        cifra={r.total}
        etiqueta={<>en el<br />reloj</>}
        segmentos={[
          { id: "nueva", dato: "nuevas", label: "Nuevas", n: r.nuevas, color: SITUACIONES.nueva.color, activo: situacion === "nueva", onClick: () => alternarSituacion("nueva") },
          { id: "ya_esta", dato: "ya_estan", label: "Ya están en ADAMIA", n: r.ya_estan, color: SITUACIONES.ya_esta.color, activo: situacion === "ya_esta", onClick: () => alternarSituacion("ya_esta") },
          { id: "revisar", dato: "revisar", label: "Revisar", n: r.revisar, color: SITUACIONES.revisar.color, activo: situacion === "revisar", onClick: () => alternarSituacion("revisar") },
        ]}
      />

      <div className={FILA_FILTROS}>
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <input type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} placeholder="Buscar nombre o número…"
            aria-label="Buscar nombre o número" className={`${CAMPO} w-full ${BUSCADOR_CAMPO}`} data-buscar />
        </div>
        <select value={situacion} onChange={(e) => { setSituacion(e.target.value); setPagina(1); }} aria-label="Situación" className={`${CAMPO} ${SELECT_FILTRO}`} data-filtro-situacion>
          {FILTROS_SITUACION.map((f) => <option key={f.id} value={f.id}>{f.texto}</option>)}
        </select>
        <select value={departamento} onChange={(e) => setDepartamento(e.target.value)} aria-label="Departamento al crear" className={`${CAMPO} ${SELECT_FILTRO}`} data-departamento>
          <option value="">Departamento al crear: Sin departamento</option>
          {departamentos.map((x) => <option key={x} value={x}>Departamento al crear: {x}</option>)}
        </select>
        <button type="button" onClick={limpiar} className={`inline-flex h-9 items-center gap-1.5 px-2 text-[13px] ${BOTON_LIMPIAR}`}><RotateCcw className="h-4 w-4" aria-hidden="true" />Limpiar</button>
      </div>

      <div className={TARJETA_TABLA}>
        <BarraTabla page={pagina0} limit={porPagina} total={filtradas.length} onPageChange={setPagina} onLimitChange={setPorPagina}
          izquierda={(
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-slate-700">
              <input type="checkbox" className={CASILLA} checked={todasNuevas} disabled={!nuevas.length} onChange={alternarNuevas} data-seleccionar-nuevas />
              {nuevas.length === 1 ? "Seleccionar la 1 nueva" : `Seleccionar las ${nuevas.length} nuevas`}
            </label>
          )} />
        {!filtradas.length ? (
          <p className="m-0 px-5 py-10 text-center text-[13px] text-slate-500" data-vacio>
            {personas.length ? "Nadie en este filtro." : d.lectura?.estado === "sin_leer" ? "Todavía no hay lista: usa «Traer personas del reloj»." : "El reloj no mandó personas."}
          </p>
        ) : (
          <>
            <ul className="m-0 list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Personas del reloj">
              {visibles.map((x) => (
                <li key={x.pin} data-renglon={x.pin} className="flex gap-3 px-4 py-3">
                  <input type="checkbox" className={`${CASILLA} mt-0.5`} checked={seleccion.has(x.pin)} disabled={!elegible(x)} onChange={() => alternar(x.pin)} aria-label={`Elegir ${x.nombre_propuesto ?? x.pin}`} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <b className="font-semibold">{x.nombre_reloj ?? <span className="italic text-slate-500">(sin nombre)</span>}</b><Situacion p={x} />
                    </span>
                    <span className="text-slate-700">Número <span className="font-mono">{x.pin}</span> · {textoRegistro(x.registro)}{x.administrador ? " · Administrador del reloj" : ""}</span>
                    <span className="text-slate-700">{textoEmpleado(x, nombres[x.pin] ?? "")}</span>
                    {x.motivo === "sin_nombre" && seleccion.has(x.pin) ? <NombreEscrito p={x} valor={nombres[x.pin] ?? ""} onCambiar={escribir} /> : null}
                  </div>
                </li>
              ))}
            </ul>
            <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
              <table className="w-full border-collapse" style={{ minWidth: 900 }} aria-label="Personas del reloj">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={`${TH} w-10`}><span className="sr-only">Elegir</span></th>
                    <th scope="col" className={TH}>Número (PIN)</th>
                    <th scope="col" className={TH_NOMBRE}>Nombre en el reloj</th>
                    <th scope="col" className={TH}>Registro en el reloj</th>
                    <th scope="col" className={TH}>Situación</th>
                    <th scope="col" className={TH}>Empleado en ADAMIA</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((x) => (
                    <tr key={x.pin} className={FILA} data-fila={x.pin}>
                      <td><input type="checkbox" className={CASILLA} checked={seleccion.has(x.pin)} disabled={!elegible(x)} onChange={() => alternar(x.pin)} aria-label={`Elegir ${x.nombre_propuesto ?? x.pin}`} /></td>
                      <td className="font-mono">{x.pin}</td>
                      <td className={CELDA_NOMBRE}>
                        {x.nombre_reloj ?? <span className="font-normal italic text-slate-500">(sin nombre)</span>}
                        {x.administrador ? <span className={`${etiqueta("violeta")} ml-2`} title="Administrador del reloj: se crea igual si lo eliges">Admin del reloj</span> : null}
                      </td>
                      <td className={SECUNDARIO}>{textoRegistro(x.registro)}</td>
                      <td><Situacion p={x} /></td>
                      <td className={x.situacion === "ya_esta" ? "" : SECUNDARIO}>
                        {x.motivo === "sin_nombre" && seleccion.has(x.pin)
                          ? <NombreEscrito p={x} valor={nombres[x.pin] ?? ""} onCambiar={escribir} />
                          : textoEmpleado(x, nombres[x.pin] ?? "")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      <p className="m-0 text-[12.5px] text-slate-700">Los nombres se pasan a mayúscula inicial («MARIA LOPEZ» → «Maria Lopez»; los acentos que no trae el reloj se agregan después en su ficha). Los administradores del reloj se marcan, pero se crean igual si los eliges. Los que se marcan «Revisar» porque su código ya es de otro empleado se saltan al crear.</p>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{n === 1 ? "¿Crear 1 empleado?" : `¿Crear ${n} empleados?`}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-[13px] text-slate-700" data-confirmar-crear>
                <p className="m-0">Con su nombre y su número del reloj como código de checador. Sus rostros y huellas ya registrados en el reloj siguen sirviendo: sus checadas llegan a su nombre.</p>
                <ul className="m-0 list-disc space-y-1 pl-5">
                  <li>Empresa: <b>{d.reloj?.nombre_empresa || "la de este reloj"}</b></li>
                  <li>Departamento: <b>{departamento || "Sin departamento"}</b>{departamento ? "" : " (lo cambias después)"}</li>
                  <li>Horario: <b>sin horario</b> (ADAMIA no tiene un horario general de la empresa: asígnalo en su ficha o con Excel)</li>
                  <li>Activos, sin correo, puesto ni sueldo: quedan «Por completar»</li>
                  <li>No se manda correo ni WhatsApp a nadie, ni nada al reloj (ya están ahí)</li>
                </ul>
                {revision.codigoUsado ? <p className="m-0 font-semibold text-amber-800">{revision.codigoUsado === 1 ? "1 elegida tiene" : `${revision.codigoUsado} elegidas tienen`} un código que ya es de otro empleado: se saltará.</p> : null}
                {revision.sinNombre.length ? <p className="m-0 font-semibold text-amber-800">{revision.sinNombre.length === 1 ? "1 elegida no tiene" : `${revision.sinNombre.length} elegidas no tienen`} nombre: escríbelo en la tabla o se saltará.</p> : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={crear} data-confirmar>{n === 1 ? "Crear 1 empleado" : `Crear ${n} empleados`}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
