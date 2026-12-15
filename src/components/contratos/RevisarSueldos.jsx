"use client";

// (05/12/2026) El contenido de «Revisar sueldos» vive aquí para usarlo en su página (/panel/contratos/revisar-sueldos) y
// dentro del asistente «Nueva nómina» en una ventana, sin salir de la nómina. `idEmpresa`: la empresa fija (la de la
// nómina); sin ella, la primera de la sesión con su selector. `alResolver()`: después de cada decisión guardada.
// `volver`: la ruta del asistente, para que «Ver contrato» lleve el «← Volver a la nómina».
// «Revisar sueldos» (27/11/2026, decisión del dueño: nunca se cambia un sueldo en silencio). El sueldo vive en el
// contrato vigente; si la ficha dice otro, RH elige cuál es el correcto. Mientras haya diferencias, la nómina de esas
// personas no se crea ni se autoriza (se puede ver). Aquí también se corrigen las personas con más de un contrato vigente
// y (27/11/2026, opción C del dueño) se confirma la periodicidad de los contratos que los cálculos leían como mensuales.
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BotonAccion } from "@/components/detalle";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { contratosApi } from "@/lib/contratosApi";
import { conVolver } from "@/lib/nomina/volver.mjs";
import { dinero, porPeriodo, fechaCorta, TIPOS, mensajeDeError } from "@/lib/contratos/detalleContrato.mjs";
import { textoPeriodicidad, explicaDecision } from "@/lib/contratos/periodicidadPorConfirmar.mjs";

const OPCIONES = {
  usar_contrato: {
    texto: "Usar el del contrato",
    explica: (d) => `La ficha queda en ${dinero(d.contrato_en_periodo_ficha, { centavos: "siempre" })} ${porPeriodo(d.periodo_ficha)}, igual que su contrato. El contrato no cambia.`,
  },
  convenio_ficha: {
    texto: "Actualizar el contrato con convenio al de la ficha",
    explica: (d) => `Se registra un convenio de modificación en el contrato ${d.folio ?? ""}: de ${dinero(d.salario_contrato, { centavos: "siempre" })} ${porPeriodo(d.periodicidad_contrato)} al sueldo de la ficha (${dinero(d.sueldo_ficha, { centavos: "siempre" })} ${porPeriodo(d.periodo_ficha)}), con fecha de hoy y tu nombre.`,
  },
};

export default function RevisarSueldos({ idEmpresa: fija = null, alResolver = null, volver = null }) {
  const { dataUser } = useAuth() ?? {};
  const { enqueueSnackbar } = useSnackbar();
  const empresas = dataUser?.empresas_detalle ?? [];
  const [elegida, setElegida] = useState("");
  const idEmpresa = Number(fija || elegida || empresas[0]?.id_empresa || dataUser?.id_empresa) || null;
  const { data, error, isLoading, mutate } = useSWR(idEmpresa ? ["revisar-sueldos", idEmpresa] : null, () => contratosApi.revisarSueldos(idEmpresa), { revalidateOnFocus: false });
  const [confirmar, setConfirmar] = useState(null);
  const [conservar, setConservar] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorDialogo, setErrorDialogo] = useState("");

  const resolver = async () => {
    setEnviando(true);
    setErrorDialogo("");
    try {
      if (confirmar.tipo === "periodicidad") {
        const r = await contratosApi.resolverPeriodicidad({ idEmpresa, idEmpleado: confirmar.persona.id_empleado, idContrato: confirmar.persona.id_contrato, decision: confirmar.decision });
        enqueueSnackbar(`Listo: el contrato ${confirmar.persona.folio ?? ""} quedó ${String(r.despues).toLowerCase()}.`, { variant: "success" });
      } else if (confirmar.tipo === "sueldo") {
        await contratosApi.resolverSueldo({ idEmpresa, idEmpleado: confirmar.persona.id_empleado, decision: confirmar.decision });
        enqueueSnackbar(`Listo: el sueldo de ${confirmar.persona.nombre} ya coincide.`, { variant: "success" });
      } else {
        const r = await contratosApi.resolverDuplicado({ idEmpresa, idEmpleado: confirmar.persona.id_empleado, conservar: confirmar.conservar });
        enqueueSnackbar(`Se quedó vigente ${r.conservado}; se terminaron ${r.cerrados.join(", ")}.`, { variant: "success" });
      }
      setConfirmar(null);
      await mutate();
      alResolver?.();
    } catch (e) {
      setErrorDialogo(mensajeDeError(e, "No se pudo guardar la decisión."));
    } finally {
      setEnviando(false);
    }
  };

  const diferencias = data?.diferencias ?? [];
  const duplicados = data?.duplicados ?? [];
  const periodicidades = data?.periodicidades ?? [];
  const tituloConfirmar = !confirmar ? "" : confirmar.tipo === "periodicidad" ? confirmar.texto : confirmar.tipo === "sueldo" ? OPCIONES[confirmar.decision].texto : "Conservar un contrato";
  const abrir = (c) => { setErrorDialogo(""); setConfirmar(c); };
  const enlaceContrato = (id, folio) => <Link href={conVolver(`/panel/contratos/${id}`, volver)} className="font-semibold text-[#2563eb] hover:underline">{folio ?? "Ver contrato"}</Link>;
  return (
    <div className="flex w-full flex-col gap-5 text-[13px] text-slate-700" data-revisar-sueldos>
      {empresas.length > 1 && !fija ? (
        <div className={FILA_FILTROS}>
          <label className="sr-only" htmlFor="revisar-sueldos-empresa">Empresa</label>
          <select id="revisar-sueldos-empresa" aria-label="Empresa" className="h-9 min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700" value={idEmpresa ?? ""} onChange={(e) => setElegida(e.target.value)}>
            {empresas.map((e) => <option key={e.id_empresa} value={e.id_empresa}>{e.nombre}</option>)}
          </select>
        </div>
      ) : null}

      {isLoading ? <p className="m-0 flex items-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Revisando sueldos…</p> : null}
      {error ? <div role="alert"><AvisoFicha tono="error">{mensajeDeError(error, "No se pudo revisar los sueldos.")}</AvisoFicha></div> : null}
      {data && data.migracion === false ? (
        <AvisoFicha>Puedes ver las diferencias; para resolverlas falta que ADAMIA termine de actualizar tu cuenta.</AvisoFicha>
      ) : null}

      {data && !diferencias.length && !duplicados.length && !periodicidades.length ? (
        <SeccionFicha titulo="Todo en orden" primera data-vacio>
          <p className="m-0 text-[13px] text-slate-500">Los sueldos de las fichas coinciden con sus contratos vigentes y nadie tiene dos contratos vigentes.</p>
        </SeccionFicha>
      ) : null}

      {periodicidades.length ? (
        <SeccionFicha titulo={`Periodicidad por confirmar (${periodicidades.length})`} primera data-seccion="periodicidad">
          <div className="flex flex-col gap-3">
            <AvisoFicha>
              Estos contratos dicen cada cuándo se paga de una forma que los cálculos no entienden (por ejemplo «quincenal» en minúsculas) y por eso hoy se pagan como <b>mensuales</b>. Confirma cada uno: el monto no cambia, solo cómo se lee. Mientras no lo hagas, su nómina no se puede crear ni autorizar.
            </AvisoFicha>
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th className={TH_NOMBRE}>Empleado</th>
                      <th className={TH}>Contrato</th>
                      <th className={TH}>Guardado</th>
                      <th className={TH}>Se paga como</th>
                      <th className={TH}>Si es como dice</th>
                      <th className={TH_ACCIONES}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodicidades.map((p) => {
                      const t = textoPeriodicidad(p);
                      return (
                        <tr key={p.id_contrato} className={FILA} data-periodicidad={p.id_contrato}>
                          <td className={CELDA_NOMBRE}>{p.nombre}</td>
                          <td>{enlaceContrato(p.id_contrato, p.folio)}</td>
                          <td>{t.guardado}</td>
                          <td><span className={etiqueta("aviso")}>{t.hoy}</span></td>
                          <td>{t.comoDice ?? <span className={VACIO}>—</span>}</td>
                          <td className={CELDA_ACCIONES}>
                            <span className="inline-flex items-center gap-2">
                              {t.opciones.map((o, i) => (
                                <BotonTexto key={o.decision} data-accion={`periodicidad-${o.decision}`} variante={i === 0 ? "primario" : "secundario"}
                                  onClick={() => abrir({ tipo: "periodicidad", decision: o.decision, texto: o.texto, persona: p })}>{o.texto}</BotonTexto>
                              ))}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </SeccionFicha>
      ) : null}

      {diferencias.length ? (
        <SeccionFicha titulo={`Sueldo distinto en la ficha (${diferencias.length})`} primera={!periodicidades.length} data-seccion="diferencias">
          <div className={TARJETA_TABLA}>
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH_NOMBRE}>Empleado</th>
                    <th className={TH}>Contrato</th>
                    <th className={TH}>En la ficha</th>
                    <th className={TH}>En el contrato</th>
                    <th className={TH_ACCIONES}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {diferencias.map((d) => (
                    <tr key={d.id_empleado} className={FILA} data-diferencia={d.id_empleado}>
                      <td className={CELDA_NOMBRE}>{d.nombre}</td>
                      <td>{enlaceContrato(d.id_contrato, d.folio)}</td>
                      <td><span className={etiqueta("aviso")}>{`${dinero(d.sueldo_ficha, { centavos: "siempre" })} ${porPeriodo(d.periodo_ficha)}`}</span></td>
                      <td>{`${dinero(d.salario_contrato, { centavos: "siempre" })} ${porPeriodo(d.periodicidad_contrato)}${d.periodicidad_contrato !== d.periodo_ficha ? ` (= ${dinero(d.contrato_en_periodo_ficha, { centavos: "siempre" })} ${porPeriodo(d.periodo_ficha)})` : ""}`}</td>
                      <td className={CELDA_ACCIONES}>
                        <span className="inline-flex items-center gap-2">
                          <BotonTexto data-accion="usar_contrato" variante="primario" onClick={() => abrir({ tipo: "sueldo", decision: "usar_contrato", persona: d })}>{OPCIONES.usar_contrato.texto}</BotonTexto>
                          <BotonTexto data-accion="convenio_ficha" onClick={() => abrir({ tipo: "sueldo", decision: "convenio_ficha", persona: d })}>{OPCIONES.convenio_ficha.texto}</BotonTexto>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </SeccionFicha>
      ) : null}

      {duplicados.length ? (
        <SeccionFicha titulo={`Más de un contrato vigente (${duplicados.length})`} primera={!periodicidades.length && !diferencias.length} data-seccion="duplicados">
          <div className="flex flex-col gap-3">
            <AvisoFicha>Solo puede haber un contrato vigente por persona. Elige el que se queda; los demás se terminan (no se borra ninguno).</AvisoFicha>
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th className={TH_NOMBRE}>Empleado</th>
                      <th className={TH}>¿Se queda?</th>
                      <th className={TH}>Contrato</th>
                      <th className={TH}>Tipo</th>
                      <th className={TH}>Desde</th>
                      <th className={TH}>Sueldo</th>
                      <th className={TH}>Nota</th>
                      <th className={TH_ACCIONES}>Acción</th>
                    </tr>
                  </thead>
                  {duplicados.map((p) => {
                    const elegido = conservar[p.id_empleado] ?? p.usado_por_calculos;
                    return (
                      // Un <tbody> por persona: una fila por contrato; nombre y acción abarcan todas sus filas.
                      <tbody key={p.id_empleado} data-duplicado={p.id_empleado}>
                        {p.contratos.map((c, i) => (
                          <tr key={c.id} className={FILA}>
                            {i === 0 ? <td rowSpan={p.contratos.length} className={`${CELDA_NOMBRE} align-top`}>{p.nombre}</td> : null}
                            <td>
                              <input type="radio" name={`conservar-${p.id_empleado}`} aria-label={`Conservar ${c.folio}`} className="h-4 w-4 cursor-pointer accent-[#2563eb]"
                                checked={Number(elegido) === Number(c.id)} onChange={() => setConservar((x) => ({ ...x, [p.id_empleado]: c.id }))} />
                            </td>
                            <td className="font-semibold text-slate-800">{c.folio}</td>
                            <td>{TIPOS[c.tipo_contrato] ?? c.tipo_contrato}</td>
                            <td>{fechaCorta(c.fecha_inicio)}</td>
                            <td>{dinero(c.salario_base, { centavos: "siempre" })} {porPeriodo(c.periodicidad_pago)}</td>
                            <td>{Number(c.id) === Number(p.usado_por_calculos) ? <span className={etiqueta("info")}>El que usan hoy los cálculos</span> : <span className={VACIO}>—</span>}</td>
                            {i === 0 ? (
                              <td rowSpan={p.contratos.length} className={`${CELDA_ACCIONES} align-top`}>
                                <BotonTexto data-accion="conservar" variante="primario" onClick={() => abrir({ tipo: "duplicado", persona: p, conservar: elegido })}>Conservar este y terminar los demás</BotonTexto>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                    );
                  })}
                </table>
              </div>
            </div>
          </div>
        </SeccionFicha>
      ) : null}

      <Dialog open={Boolean(confirmar)} onOpenChange={(v) => { if (!v) setConfirmar(null); }}>
        <DialogContent className="w-[calc(100vw-24px)] max-w-lg rounded-3xl p-5 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-[20px] font-bold">{tituloConfirmar}</DialogTitle>
            <DialogDescription className="text-[17px] text-[#374151] lg:text-[16px]">
              {confirmar?.tipo === "periodicidad" ? explicaDecision(confirmar.persona, confirmar.decision) : confirmar?.tipo === "sueldo"
                ? OPCIONES[confirmar.decision].explica(confirmar.persona)
                : confirmar ? `Se queda vigente ${confirmar.persona.contratos.find((c) => Number(c.id) === Number(confirmar.conservar))?.folio}; los demás contratos de ${confirmar.persona.nombre} se terminan con el motivo «Duplicado».` : ""}
            </DialogDescription>
          </DialogHeader>
          {errorDialogo ? <p role="alert" className="m-0 rounded-xl bg-[#FEF2F2] px-3 py-2.5 text-[17px] text-[#991B1B] lg:text-[16px]">{errorDialogo}</p> : null}
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <BotonAccion accion={{ clave: "cancelar", texto: "Cancelar", tipo: "normal", onClick: () => setConfirmar(null) }} />
            <BotonAccion accion={{ clave: "confirmar-revision", texto: "Confirmar", tipo: "primaria", onClick: resolver, cargando: enviando }} />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
