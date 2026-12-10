"use client";
// Detalle de un reloj checador (02/12/2026). El dueño preguntó: «¿cómo veo que esté recibiendo datos o que los empleados
// estén ahí?». Ficha del estándar (docs/estandar-fichas.md): EncabezadoFicha (nombre, marca, serie y estado de conexión)
// → FranjaDatos (último evento, checadas de hoy y de 7 días, personas) → AvisoFicha → PestanasFicha:
//   «Checadas recibidas»  las últimas que mandó el reloj, con su resultado; se actualiza cada 15 s mientras está abierta.
//   «Personas»            las personas activas con código: ZKTeco, su estado en ESTE reloj según lo que ADAMIA le mandó
//                         (cola de comandos); Hikvision, solo si han checado ahí (ADAMIA no lee la lista del reloj).
// Backend: GET {api}/:id/detalle (solo lectura). La usan la empresa (/panel/integraciones/relojes/[clave]) y el Admin de
// ADAMIA (/dashboard/checadores/[marca]/[id]). Reglas y textos: src/lib/relojes/relojes.mjs.
// (16/01/2027) ZKTeco de la empresa (con hrefPersonasReloj): «Traer personas del reloj» (TraerPersonas.jsx), su estado
// mientras llega la lista y «Personas leídas del reloj» en la franja, que lleva a «Personas del reloj».
import { useMemo, useState } from "react";
import useSWR from "swr";
import { KeyRound, RefreshCw, Send, Wrench } from "lucide-react";
import axios from "@/lib/axios";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, etiqueta } from "@/components/tabla/estandar/estilos";
import { AvisoFicha, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  FILTROS_PERSONAS, MARCAS, REFRESCO_DETALLE_MS, datoHoraReloj, estadoConexion, estadoEnReloj, fechaHoraDe, filtrarPersonas, resultadoEvento,
} from "@/lib/relojes/relojes.mjs";
import { useAccionesRelojes } from "./RelojesEmpresa";
import { useEnviarEmpleados } from "./Piezas";
import { AvisoLectura, BotonTraer, useLecturaReloj } from "./TraerPersonas";
import { AvisoHora, useCambiarHora } from "./HoraReloj";

const errorDe = (e, porDefecto) => e?.response?.data?.error || porDefecto;
const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-900";
const pedirDetalle = (url) => axios.get(url).then((r) => r.data);

function Chip({ tono, texto, ayuda, ...resto }) {
  return <span className={etiqueta(tono)} title={ayuda ?? undefined} {...resto}>{texto}</span>;
}

// Tabla en escritorio (≥ 1024 px) y renglones en celular, con los mismos datos.
function Tabla({ columnas, filas, vacio, etiquetaTabla, minimo = 720 }) {
  if (!filas.length) return <p className={NOTA} data-vacio>{vacio}</p>;
  return (
    <>
      <ul className="m-0 list-none divide-y divide-slate-100 border-y border-slate-100 p-0 lg:hidden" aria-label={etiquetaTabla}>
        {filas.map((f) => (
          <li key={f.clave} data-renglon={f.clave} className="flex flex-col gap-1 py-3 text-[13px] text-slate-900">
            {f.movil}
          </li>
        ))}
      </ul>
      <div className={`${TARJETA_TABLA} hidden lg:block`}>
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" style={{ minWidth: minimo }} aria-label={etiquetaTabla}>
            <thead>
              <tr className={FILA_ENCABEZADO}>{columnas.map((c) => <th key={c} scope="col" className={TH}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {filas.map((f) => <tr key={f.clave} className={`${FILA} [&>td]:text-slate-900`} data-fila={f.clave}>{f.celdas.map((c, i) => <td key={i}>{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Checadas({ datos, marca }) {
  const filas = datos.eventos.map((e) => {
    const r = resultadoEvento(e, marca);
    const quien = e.empleado ?? <span className={SECUNDARIO}>Sin coincidencia</span>;
    const chip = <Chip tono={r.tono} texto={r.texto} ayuda={r.ayuda} data-resultado={r.tono} />;
    const hora = fechaHoraDe(e.hora) ?? "Sin hora";
    return {
      clave: String(e.id),
      celdas: [hora, <span key="c" className="font-mono">{e.codigo ?? "—"}</span>, quien, chip, <span key="d" className="whitespace-normal">{e.detalle ?? ""}</span>],
      movil: (
        <>
          <span className="flex flex-wrap items-center justify-between gap-2"><b className="font-semibold">{hora}</b>{chip}</span>
          <span>{e.empleado ?? "Sin coincidencia"} · código <span className="font-mono">{e.codigo ?? "—"}</span></span>
          {e.detalle ? <span className="text-slate-700">{e.detalle}</span> : null}
        </>
      ),
    };
  });
  return (
    <SeccionFicha primera titulo="Checadas recibidas" data-seccion="checadas"
      subtitulo={`Las últimas ${datos.limite_eventos ?? 30} que mandó el reloj, de la más nueva a la más vieja. Se actualiza sola cada ${REFRESCO_DETALLE_MS / 1000} segundos mientras tienes abierta esta pestaña.`}>
      <Tabla etiquetaTabla="Checadas recibidas" columnas={["Hora", "Código", "Empleado", "Resultado", "Detalle"]} filas={filas} minimo={860}
        vacio="Este reloj todavía no ha mandado ninguna checada. Usa «Configurar y probar» para revisar su configuración y hacer una checada de prueba." />
    </SeccionFicha>
  );
}

function Personas({ datos, marca }) {
  const [filtro, setFiltro] = useState("todas");
  const lista = filtrarPersonas(datos.personas.lista, filtro);
  const esZk = marca === "zkteco";
  const dias = datos.personas.dias ?? 90;
  const filtros = esZk ? FILTROS_PERSONAS : FILTROS_PERSONAS.filter((f) => f.id !== "con_error");
  const filas = lista.map((p) => {
    const est = estadoEnReloj(p.estado_reloj);
    const chip = esZk ? <Chip tono={est.tono} texto={est.texto} ayuda={p.detalle_reloj ? `${est.ayuda} ${p.detalle_reloj}` : est.ayuda} data-estado-reloj={p.estado_reloj} /> : <span className={SECUNDARIO}>No disponible</span>;
    const ultima = p.ultima_checada ? `${fechaHoraDe(p.ultima_checada)}${p.checadas > 1 ? ` (${p.checadas} en ${dias} días)` : ""}` : <span className="italic text-slate-500">Nunca (en {dias} días)</span>;
    return {
      clave: String(p.id_empleado),
      celdas: [<span key="n" className="font-semibold">{p.nombre ?? "Sin nombre"}</span>, <span key="c" className="font-mono">{p.codigo}</span>, chip, ultima,
        <span key="d" className="whitespace-normal">{p.detalle_reloj ?? ""}</span>],
      movil: (
        <>
          <span className="flex flex-wrap items-center justify-between gap-2"><b className="font-semibold">{p.nombre ?? "Sin nombre"}</b>{esZk ? chip : null}</span>
          <span>Código <span className="font-mono">{p.codigo}</span> · última checada aquí: {ultima}</span>
          {p.detalle_reloj ? <span className="text-slate-700">{p.detalle_reloj}</span> : null}
        </>
      ),
    };
  });
  return (
    <SeccionFicha primera titulo="Personas" data-seccion="personas"
      subtitulo={esZk
        ? `Personas activas con código de empleado. «Estado en el reloj» es lo que ADAMIA le mandó a este reloj y si el reloj lo confirmó; «Última checada aquí» cuenta los últimos ${dias} días.`
        : `Personas activas con código de empleado y si han checado en este reloj en los últimos ${dias} días.`}>
      <div className="mb-3 flex flex-col gap-3">
        <AvisoFicha>
          {esZk
            ? "El rostro y la huella viven en cada reloj: ADAMIA no los manda. «Enviado ✓» quiere decir que el reloj ya tiene a la persona (su número y nombre); falta que registre ahí su rostro o huella."
            : "ADAMIA no puede leer la lista de personas de un reloj Hikvision ni mandarle personas: solo sabe quién ha checado en él. El rostro, la huella o la tarjeta se registran en el propio reloj, con el código de empleado como número de empleado."}
        </AvisoFicha>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar personas">
          {filtros.map((f) => (
            <BotonTexto key={f.id} Icono={false} variante={filtro === f.id ? "primario" : "secundario"} aria-pressed={filtro === f.id} data-filtro={f.id} onClick={() => setFiltro(f.id)}>
              {f.texto}{f.id === "todas" ? ` (${datos.personas.total})` : ` (${filtrarPersonas(datos.personas.lista, f.id).length})`}
            </BotonTexto>
          ))}
        </div>
      </div>
      <Tabla etiquetaTabla="Personas" filas={filas} minimo={820}
        columnas={["Empleado", "Código", "Estado en el reloj", "Última checada aquí", "Detalle"]}
        vacio={datos.personas.total ? "Nadie en este filtro." : "La empresa no tiene personas activas con código de empleado. El código es el número con el que la persona se da de alta en el reloj."} />
    </SeccionFicha>
  );
}

/**
 * Props:
 *   marca, id       del reloj.
 *   volver          { href, texto } de la lista.
 *   hrefConfigurar  (reloj) => URL del asistente en «Configurar el reloj».
 *   conEmpresa      muestra la empresa en el subtítulo (Admin).
 *   pestanaInicial  "checadas" | "personas" (?pestana=).
 *   hrefPersonasReloj (reloj) => URL de «Personas del reloj» (ZKTeco). Sin ella no se muestra «Traer personas del reloj».
 *   guia            URL de la guía de relojes («Conecta el reloj primero › Ver la guía»).
 */
export default function DetalleReloj({ marca, id, volver, hrefConfigurar, conEmpresa = false, pestanaInicial = "checadas", hrefPersonasReloj = null, guia = null }) {
  const [pestana, setPestana] = useState(pestanaInicial === "personas" ? "personas" : "checadas");
  const url = MARCAS[marca] && id ? `${MARCAS[marca].api}/${id}/detalle` : null;
  const { data, error, isLoading, mutate, isValidating } = useSWR(url, pedirDetalle, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    refreshInterval: pestana === "checadas" ? REFRESCO_DETALLE_MS : 0,
  });
  const reloj = useMemo(() => (data ? {
    clave: `${marca}-${data.reloj.id}`, marca, id: data.reloj.id, serie: data.reloj.serie, nombre: data.reloj.nombre,
    idEmpresa: Number(data.reloj.id_empresa), empresa: data.reloj.nombre_empresa ?? "", activo: data.reloj.activo,
  } : null), [data, marca]);
  const { alCambiar, ventanas } = useAccionesRelojes(() => mutate());
  const envio = useEnviarEmpleados(async () => { setPestana("personas"); await mutate(); });
  const conTraer = marca === "zkteco" && Boolean(hrefPersonasReloj);
  const lectura = useLecturaReloj(conTraer ? id : null);
  const cambioHora = useCambiarHora({ id, hora: data?.hora, alGuardar: () => mutate() });

  if (!url) return <AvisoFicha tono="error">No encontramos ese reloj.</AvisoFicha>;
  if (error) {
    const texto = error?.response?.status === 404 ? "No encontramos ese reloj: quizá se eliminó." : errorDe(error, "No se pudo cargar el reloj.");
    return (
      <div className="w-full space-y-5 p-1 text-[13px] text-slate-900" data-vista="detalle-reloj">
        <EncabezadoFicha volver={volver} titulo="Reloj checador" />
        <AvisoFicha tono="error" accion={{ texto: "Volver a intentar", onClick: () => mutate() }}>{texto}</AvisoFicha>
      </div>
    );
  }
  if (isLoading || !data) return <p role="status" className="m-0 p-1 text-[13px] text-slate-700">Cargando el reloj…</p>;

  const esZk = marca === "zkteco";
  const c = data.conexion;
  const estado = estadoConexion(c.ultimo_evento);
  const ultimo = c.ultimo_evento ? resultadoEvento({ hora: c.ultimo_evento, resultado: c.ultimo_resultado, procesado: c.ultimo_procesado, detalle: c.ultimo_detalle }, marca) : null;
  const p = data.personas;
  const titulo = reloj.nombre ?? `Reloj ${MARCAS[marca].nombre}`;
  const subtitulo = [MARCAS[marca].nombre, `Número de serie ${reloj.serie}`, conEmpresa ? reloj.empresa : null, reloj.activo ? null : "Apagado en ADAMIA"].filter(Boolean).join(" · ");
  const conError = esZk ? p.lista.filter((x) => x.estado_reloj === "error").length : 0;

  return (
    <div className="w-full space-y-5 p-1 text-[13px] text-slate-900" data-vista="detalle-reloj" data-marca-reloj={marca}>
      <EncabezadoFicha volver={volver} migas={titulo} titulo={titulo} subtitulo={subtitulo}
        estado={{ tono: estado.tono, texto: estado.texto, dato: estado.clave }}
        acciones={(
          <>
            <BotonTexto accion="editar" onClick={() => alCambiar.editar(reloj)}>Editar nombre</BotonTexto>
            <BotonTexto Icono={Wrench} href={hrefConfigurar(reloj)}>Configurar y probar</BotonTexto>
            {esZk ? <BotonTexto variante={conTraer ? "secundario" : "primario"} Icono={Send} disabled={envio.enviando} onClick={() => envio.pedir(reloj.idEmpresa)}>Sincronizar empleados</BotonTexto> : null}
            {conTraer ? <BotonTraer lectura={lectura} /> : null}
          </>
        )}
        menu={esZk ? [] : [{ accion: "credenciales", etiqueta: "Generar credenciales", Icono: KeyRound, onClick: () => alCambiar.credenciales(reloj) }]} />

      <FranjaDatos data-franja datos={[
        { etiqueta: "Último evento", valor: c.ultimo_evento ? fechaHoraDe(c.ultimo_evento) : "Nunca", dato: "ultimo" },
        { etiqueta: "Checadas hoy", valor: String(c.hoy), destacado: true, dato: "hoy" },
        { etiqueta: "Últimos 7 días", valor: String(c.ultimos_7_dias), destacado: true, dato: "semana" },
        esZk
          ? { etiqueta: "Personas en el reloj", valor: `${p.en_reloj} de ${p.total} con código`, destacado: true, dato: "personas", onClick: () => setPestana("personas") }
          : { etiqueta: `Han checado aquí (${p.dias} días)`, valor: `${p.con_checadas} de ${p.total} con código`, destacado: true, dato: "personas", onClick: () => setPestana("personas") },
        // (10/12/2026) «Hora del reloj» (ZKTeco): LOCAL o China; al tocarla se abre «¿Qué hora trae este reloj?».
        esZk && data.hora ? { etiqueta: "Hora del reloj", valor: datoHoraReloj(data.hora).valor, dato: "hora", onClick: () => cambioHora.abrir() } : null,
        conTraer && lectura.datos?.migracion ? {
          etiqueta: "Personas leídas del reloj",
          valor: lectura.datos.lectura?.estado === "sin_leer" ? "Sin leer todavía"
            : lectura.datos.lectura?.terminado === false && !lectura.datos.resumen?.total ? "Leyendo…" : String(lectura.datos.resumen?.total ?? 0),
          destacado: lectura.datos.lectura?.estado !== "sin_leer",
          dato: "leidas",
          href: lectura.datos.lectura?.estado === "sin_leer" ? undefined : hrefPersonasReloj(reloj),
        } : null,
      ]} />

      {esZk ? <AvisoHora hora={data.hora} alCambiar={cambioHora.abrir} /> : null}
      {conTraer ? <AvisoLectura lectura={lectura} hrefPersonas={hrefPersonasReloj(reloj)} guia={guia} /> : null}

      {!reloj.activo ? <AvisoFicha>Este reloj está apagado en ADAMIA: sus checadas no se toman. Enciéndelo en la lista de relojes.</AvisoFicha> : null}
      {estado.clave === "nunca" ? (
        <AvisoFicha accion={{ texto: "Configurar y probar", href: hrefConfigurar(reloj) }}>Este reloj nunca ha mandado una checada a ADAMIA. Revisa su configuración y haz una checada de prueba.</AvisoFicha>
      ) : estado.clave === "sin_recientes" ? (
        <AvisoFicha accion={{ texto: "Configurar y probar", href: hrefConfigurar(reloj) }}>No ha llegado ninguna checada en las últimas 24 horas. Revisa que el reloj esté prendido y con internet.</AvisoFicha>
      ) : null}
      {ultimo && ["error", "aviso"].includes(ultimo.tono) ? (
        <AvisoFicha tono="error">La última checada llegó pero no se registró: <b>{ultimo.texto}</b>.{ultimo.ayuda ? ` ${ultimo.ayuda}` : ""}</AvisoFicha>
      ) : null}
      {conError ? <AvisoFicha tono="error">{conError === 1 ? "1 persona no se pudo enviar a este reloj" : `${conError} personas no se pudieron enviar a este reloj`}: búscalas en «Personas» con el filtro «Con error» y vuelve a sincronizar.</AvisoFicha> : null}
      {envio.resultado ? <p role="status" className={NOTA} data-resultado-envio>{envio.resultado.texto} El reloj las toma en 1 a 2 minutos; su estado se actualiza en «Personas».</p> : null}

      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:flex-1">
          <PestanasFicha valor={pestana} onElegir={setPestana} etiqueta="Secciones del reloj" pestanas={[
            { id: "checadas", texto: "Checadas recibidas" },
            { id: "personas", texto: "Personas", aviso: conError > 0 },
          ]} />
        </div>
        <BotonTexto Icono={RefreshCw} onClick={() => mutate()} disabled={isValidating} className={`self-end lg:self-auto ${isValidating ? "[&_svg]:animate-spin" : ""}`}>Actualizar</BotonTexto>
      </div>

      {pestana === "checadas" ? <Checadas datos={data} marca={marca} /> : <Personas datos={data} marca={marca} />}

      {ventanas}
      {envio.ventana}
      {esZk ? cambioHora.ventana : null}
    </div>
  );
}
