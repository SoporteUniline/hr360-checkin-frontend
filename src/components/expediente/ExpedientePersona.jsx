"use client";

// Expediente laboral por etapas de UNA persona (28/11/2026). Tres etapas —Ingreso, Durante la relación y Salida— con
// su lista de pasos de ley (hecho / falta / no aplica) y sus carpetas (documentos propios y lo que viene de otros
// módulos). Exportar el expediente organizado o el paquete para juicio en ZIP. Es una página, no una ventana.
// Backend: /checador/expediente/persona/:id (hr360-checkin-backend/docs/expediente-ley.md).
// (01/12/2026) Estándar de fichas (docs/estandar-fichas.md): EncabezadoFicha (migas, iniciales, nombre, % completo y
// «Descargar ZIP»; el paquete para juicio y lo demás en «⋯») → FranjaDatos (avance, de ley, faltan, vencidos…) →
// AvisoFicha (faltantes y vencidos) → PestanasFicha (una por etapa y la bitácora) → SeccionFicha con tablas de 13 px y
// AccionesFila. Mismas funciones, API y reglas que antes.
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { LogOut, Scale } from "lucide-react";
import { documentosApi, expedienteApi } from "@/lib/expedienteApi";
import { leerErrorBlob, mensajeError, nombreDescarga, pendientesEtapa, tonoPorcentaje, fechaMx } from "@/lib/expediente/presentacion.mjs";
import { useEmpresaNomina } from "@/components/nomina/comun";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import PasoLey from "./PasoLey";
import DocumentosEtapa from "./Carpeta";
import { Aviso, Barra, BOTON_SECUNDARIO, CAMPO, Cargando, ETIQUETA_FORM, SECUNDARIO, TONO_ESTANDAR } from "./Piezas";

const guardarBlob = (respuesta, porDefecto) => {
  const enlace = URL.createObjectURL(respuesta.data);
  const a = document.createElement("a");
  a.href = enlace;
  a.download = nombreDescarga(respuesta.headers?.["content-disposition"], porDefecto);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(enlace), 60000);
};

const iniciales = (nombre = "") => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
const pendientesDe = (etapas) => {
  const pasos = etapas.flatMap((e) => e.pasos ?? []);
  return { faltan: pasos.filter((x) => x.estado === "falta"), vencidos: pasos.filter((x) => x.estado === "vencido") };
};

export default function ExpedientePersona({ id }) {
  const { enqueueSnackbar } = useSnackbar();
  const params = useSearchParams();
  const { idEmpresa } = useEmpresaNomina(params.get("empresa"));
  const empresa = Number(params.get("empresa")) || idEmpresa;
  const clave = empresa ? `/checador/expediente/persona/${id}?empresa=${empresa}` : null;
  const { data, error, isLoading, mutate } = useSWR(clave, () => expedienteApi.persona(id, empresa));
  const { data: reglas } = useSWR("/checador/expediente/reglas", () => expedienteApi.reglas());
  const [exportando, setExportando] = useState(null);
  const [salida, setSalida] = useState(null); // null | "confirmar"
  const [motivoSalida, setMotivoSalida] = useState("");
  const [pestanaElegida, setPestana] = useState(null);

  const clavesPorCarpeta = useMemo(() => {
    const mapa = {};
    for (const c of reglas?.claves_documento ?? []) (mapa[c.carpeta] ??= []).push(c);
    return mapa;
  }, [reglas]);

  const avisar = (texto, variante = "success") => enqueueSnackbar(texto, { variant: variante });
  const conError = async (fn, exito, porDefecto) => {
    try {
      await fn();
      if (exito) avisar(exito);
      await mutate();
    } catch (err) {
      avisar(mensajeError(err, porDefecto), "error");
      throw new Error(mensajeError(err, porDefecto));
    }
  };

  const subir = async (claveLey, datos) => {
    datos.append("empresa_id", String(empresa));
    datos.append("clave_ley", claveLey);
    await conError(() => documentosApi.subir(id, datos), "Documento guardado en el expediente.", "No se pudo subir el documento.");
  };
  const acciones = {
    subir,
    ver: async (doc) => {
      try {
        const { url } = await documentosApi.obtenerUrlTemporal(doc.id);
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (err) {
        avisar(mensajeError(err, "No se pudo abrir el documento."), "error");
      }
    },
    archivar: (doc) => conError(() => documentosApi.archivar(doc.id), "Documento archivado. Se conserva.", "No se pudo archivar.").catch(() => {}),
    restaurar: (doc) => conError(() => documentosApi.restaurar(doc.id), "Documento restaurado.", "No se pudo restaurar.").catch(() => {}),
    reemplazar: (doc, datos) => conError(() => documentosApi.reemplazar(doc.id, datos), "Versión nueva guardada; la anterior se conserva.", "No se pudo reemplazar."),
    depurar: (doc) => conError(() => documentosApi.eliminar(doc.id, { confirmar: true }), "Documento depurado. Quedó en la bitácora.", "No se pudo depurar.").catch(() => {}),
  };
  const marcar = (item, estado, nota) => conError(() => expedienteApi.marcarPaso(id, item.clave, { empresa_id: empresa, estado, nota }),
    estado === "hecho" ? "Paso marcado como hecho." : estado === "no_aplica" ? "Paso marcado como «no aplica»." : "Marca quitada.", "No se pudo marcar el paso.").catch(() => {});

  const exportar = async (modo) => {
    setExportando(modo);
    try {
      const r = await expedienteApi.exportar(id, empresa, modo);
      guardarBlob(r, modo === "juicio" ? "Paquete-juicio.zip" : "Expediente.zip");
      avisar(modo === "juicio" ? "Paquete para juicio descargado." : "Expediente descargado.");
      mutate();
    } catch (err) {
      await leerErrorBlob(err);
      avisar(mensajeError(err, "No se pudo exportar el expediente."), "error");
    } finally {
      setExportando(null);
    }
  };

  const cambiarSalida = async (iniciar) => {
    await conError(() => (iniciar ? expedienteApi.iniciarSalida(id, { empresa_id: empresa, motivo: motivoSalida }) : expedienteApi.cancelarSalida(id, empresa)),
      iniciar ? "Salida iniciada: ya ves sus pasos." : "Salida cancelada.", "No se pudo cambiar la salida.").catch(() => {});
    setSalida(null);
    setMotivoSalida("");
  };

  if (error) return <div className="p-4"><Aviso tono="rojo" titulo="No se pudo abrir el expediente">{mensajeError(error, "Intenta de nuevo.")}</Aviso></div>;
  if (isLoading || !data) return <Cargando texto="Cargando el expediente…" />;
  const p = data.persona;
  const r = data.resumen;
  const tono = tonoPorcentaje(r.porcentaje);
  const subtitulo = [p.puesto, p.departamento, p.sucursal, `No. ${p.id_empleado}`, p.fecha_ingreso ? `Ingreso ${fechaMx(p.fecha_ingreso)}` : null,
    p.activo ? null : `Baja ${p.fecha_baja ? fechaMx(p.fecha_baja) : "sin fecha registrada"}`].filter(Boolean).join(" · ");
  const puedeEditar = data.puede_editar && data.migracion !== false;
  // La salida oculta se muestra como pestaña solo si se puede empezar desde aquí (como antes).
  const puedeEmpezarSalida = data.puede_editar && p.activo && data.migracion;
  const etapas = data.etapas.filter((e) => e.visible || (e.clave === "salida" && puedeEmpezarSalida));
  const visibles = data.etapas.filter((e) => e.visible);
  const { faltan, vencidos } = pendientesDe(visibles);
  const primeraConPendientes = visibles.find((e) => pendientesEtapa(e))?.clave;
  const pestanas = [
    ...etapas.map((e) => ({ id: e.clave, texto: e.nombre, n: e.visible ? pendientesEtapa(e) : 0, aviso: e.visible && pendientesEtapa(e) > 0 })),
    ...(data.puede_editar ? [{ id: "bitacora", texto: "Bitácora" }] : []),
  ];
  const pestana = pestanas.some((x) => x.id === pestanaElegida) ? pestanaElegida : (primeraConPendientes ?? pestanas[0]?.id);
  const etapa = etapas.find((e) => e.clave === pestana);
  const etapaActual = !p.activo ? "Salida (baja)" : visibles.some((e) => e.clave === "salida") ? "Salida" : "Durante la relación";
  const nombres = (lista) => lista.map((x) => x.nombre).join(", ");

  const menu = [
    data.puede_exportar ? { accion: "descargar", Icono: Scale, etiqueta: exportando === "juicio" ? "Preparando…" : "Paquete para juicio (ZIP)", disabled: Boolean(exportando), onClick: () => exportar("juicio") } : null,
    puedeEmpezarSalida && !data.etapas.find((e) => e.clave === "salida")?.visible
      ? { accion: "salida", Icono: LogOut, etiqueta: "Empezar la salida", onClick: () => { setPestana("salida"); setSalida("confirmar"); } } : null,
    data.puede_editar ? { accion: "historial", etiqueta: "Bitácora del expediente", onClick: () => setPestana("bitacora") } : null,
  ].filter(Boolean);

  return (
    <div data-pagina="expediente-persona" className="mx-auto max-w-7xl space-y-5 pb-10">
      <EncabezadoFicha
        volver={{ href: "/panel/expediente", texto: "Expediente y cumplimiento" }}
        titulo={p.nombre_completo}
        iniciales={iniciales(p.nombre_completo)}
        estado={{ texto: `${r.porcentaje} % completo`, tono: TONO_ESTANDAR[tono] }}
        subtitulo={subtitulo}
        acciones={data.puede_exportar ? (
          <BotonTexto accion="descargar" etiqueta="Descargar ZIP" variante="primario" disabled={Boolean(exportando)} onClick={() => exportar("expediente")}
            title="Carpetas por etapa e índice en PDF con la huella de cada archivo; queda en la bitácora">
            {exportando === "expediente" ? "Preparando el ZIP…" : "Descargar ZIP"}
          </BotonTexto>
        ) : null}
        menu={menu}
      />

      <FranjaDatos datos={[
        { etiqueta: "Avance", valor: <span className="inline-flex items-center gap-2" data-porcentaje><Barra porcentaje={r.porcentaje} tono={tono} />{r.porcentaje} %</span>, destacado: true },
        { etiqueta: "De ley", valor: r.total ? `${r.cumplidos} de ${r.total}` : "Nada aplica", destacado: true },
        { etiqueta: "Faltan", valor: <span className={r.faltan ? "text-amber-700" : ""}>{r.faltan}</span>, destacado: true, onClick: r.faltan && primeraConPendientes ? () => setPestana(primeraConPendientes) : undefined },
        { etiqueta: "Vencidos", valor: <span className={r.vencidos ? "text-red-700" : ""}>{r.vencidos}</span>, destacado: true },
        { etiqueta: "Por vencer", valor: r.por_vencer, destacado: true },
        { etiqueta: "Recomendados", valor: r.recomendados_faltan ? `${r.recomendados_faltan} por completar` : "Al corriente" },
        { etiqueta: "Etapa", valor: etapaActual },
      ]} />

      {faltan.length || vencidos.length ? (
        <AvisoFicha tono={vencidos.length ? "error" : "aviso"} accion={primeraConPendientes ? { texto: "Ver pendientes", onClick: () => setPestana(primeraConPendientes) } : null}>
          {faltan.length ? <><b className="font-semibold">{faltan.length === 1 ? "Falta" : `Faltan ${faltan.length}`}:</b> {nombres(faltan)}</> : null}
          {faltan.length && vencidos.length ? " · " : null}
          {vencidos.length ? <><b className="font-semibold">{vencidos.length === 1 ? "Vencido" : `${vencidos.length} vencidos`}:</b> {nombres(vencidos)}</> : null}
        </AvisoFicha>
      ) : null}
      {(data.avisos ?? []).map((a) => <AvisoFicha key={a.categoria} tono="error"><b className="font-semibold">Categoría «{a.categoria}»:</b> {a.aviso}</AvisoFicha>)}
      {!data.migracion && data.puede_editar ? (
        <AvisoFicha><b className="font-semibold">Falta preparar la base de datos.</b> Puedes ver el expediente, pero marcar pasos, reemplazar documentos y exportar estarán listos cuando soporte de ADAMIA termine la actualización.</AvisoFicha>
      ) : null}
      {data.no_disponibles?.length ? <p className={`text-[13px] ${SECUNDARIO}`}>Sin consultar en esta cuenta: {data.no_disponibles.join(", ")}.</p> : null}

      <PestanasFicha pestanas={pestanas} valor={pestana} onElegir={setPestana} etiqueta="Etapas del expediente" />

      {etapa && !etapa.visible ? (
        <div data-etapa={etapa.clave} role="tabpanel" className="space-y-5">
          <SeccionFicha primera titulo="Salida">
            <p className={`text-[13px] ${SECUNDARIO}`}>La salida aparece cuando hay baja o cuando la empiezas aquí (renuncia anunciada, despido, fin de contrato).</p>
            {salida === "confirmar" ? (
              <form className="mt-3 grid max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); cambiarSalida(true); }} onKeyDown={(e) => { if (e.key === "Escape") setSalida(null); }}>
                <label htmlFor="motivo-salida" className={ETIQUETA_FORM}>Motivo (opcional)</label>
                <input id="motivo-salida" className={CAMPO} value={motivoSalida} maxLength={300} autoFocus onChange={(e) => setMotivoSalida(e.target.value)} placeholder="Por ejemplo: renuncia anunciada" />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className={BOTON_SECUNDARIO}>Sí, empezar la salida</button>
                  <button type="button" className={BOTON_SECUNDARIO} onClick={() => setSalida(null)}>Cancelar</button>
                </div>
              </form>
            ) : (
              <BotonTexto Icono={LogOut} etiqueta="Empezar la salida" className="mt-3" onClick={() => setSalida("confirmar")} />
            )}
          </SeccionFicha>
        </div>
      ) : null}

      {etapa && etapa.visible ? (
        <div data-etapa={etapa.clave} role="tabpanel" className="space-y-5">
          {etapa.clave === "salida" && data.salida && p.activo ? (
            <div className="flex flex-wrap items-center gap-3 text-[13px]">
              <p className={SECUNDARIO}>Salida iniciada por {data.salida.iniciada_por_nombre} el {fechaMx(data.salida.iniciada_en)}{data.salida.motivo ? `: ${data.salida.motivo}` : ""}.</p>
              {data.puede_editar ? <BotonTexto Icono={LogOut} etiqueta="Cancelar la salida" onClick={() => cambiarSalida(false)} /> : null}
            </div>
          ) : null}
          <SeccionFicha primera titulo={etapa.clave === "relacion" ? "Lo que se revisa durante la relación" : "Pasos de ley"}>
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse" data-pasos={etapa.clave}>
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th className={TH_NOMBRE}>Requisito</th>
                      <th className={TH}>Estado</th>
                      <th className={TH}>Fundamento</th>
                      <th className={TH}>Quién / cuándo</th>
                      <th className={TH_ACCIONES}>Acciones</th>
                    </tr>
                  </thead>
                  {etapa.pasos.map((item) => (
                    <PasoLey key={item.clave} item={item} puedeEditar={puedeEditar} onMarcar={marcar} onSubir={(it, datos) => subir(it.clave, datos)} />
                  ))}
                  {etapa.pasos.length ? null : <tbody><tr><td colSpan={5} className={SIN_DATOS}>Nada que revisar en esta etapa.</td></tr></tbody>}
                </table>
              </div>
            </div>
          </SeccionFicha>
          <SeccionFicha titulo="Documentos">
            <DocumentosEtapa carpetas={etapa.carpetas} puedeEditar={data.puede_editar} clavesPorCarpeta={clavesPorCarpeta} acciones={acciones} />
          </SeccionFicha>
        </div>
      ) : null}

      {pestana === "bitacora" && data.puede_editar ? (
        <div data-etapa="bitacora" role="tabpanel">
          <SeccionFicha primera titulo="Bitácora del expediente">
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th className={TH}>Fecha</th>
                      <th className={TH}>Movimiento</th>
                      <th className={TH}>Documento</th>
                      <th className={TH}>Quién</th>
                    </tr>
                  </thead>
                  <tbody data-bitacora>
                    {data.bitacora.length ? data.bitacora.map((b, i) => (
                      <tr key={`${b.fecha}-${i}`} className={FILA}>
                        <td>{b.fecha ? `${fechaMx(b.fecha)} ${String(b.fecha).slice(11, 16)}` : <span className={VACIO}>—</span>}</td>
                        <td>{b.accion_texto ?? b.accion}</td>
                        <td className="max-w-[320px] truncate" title={b.documento || undefined}>{b.documento || <span className={VACIO}>—</span>}</td>
                        <td>{b.usuario || <span className={VACIO}>—</span>}</td>
                      </tr>
                    )) : <tr><td colSpan={4} className={SIN_DATOS}>Sin movimientos todavía.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </SeccionFicha>
        </div>
      ) : null}

      <p className={`text-[12px] ${SECUNDARIO}`}>
        {data.puede_exportar ? "El ZIP trae carpetas por etapa, un índice en PDF con la huella de cada archivo y queda en la bitácora. El paquete para juicio (en «⋯») agrupa por lo que hay que probar (art. 784 LFT). " : ""}
        Los plazos marcados «por confirmar» se revisan con tu abogado.
      </p>
    </div>
  );
}
