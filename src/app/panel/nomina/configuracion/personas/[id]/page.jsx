"use client";

// Datos fiscales de una persona para la nómina formal (R3): salario diario integrado (calculado con el factor de ley o
// capturado), código postal fiscal y claves SAT de contrato, régimen y jornada. NSS, RFC y CURP siguen en su ficha.
// Backend: GET/PUT /checador/nomina/fiscal/empleados/:id. Es una página, no una ventana.
// (01/12/2026, homologación: docs/homologacion.md y docs/estandar-editar.md) Antes eran tarjetas de PiezasFormal (48 px,
// 16–17 px); ahora es un formulario a página completa del estándar: PaginaFormulario + EncabezadoFormulario
// («← Configuración de nómina / Nombre»), lo que falta en AvisoFicha, «De su ficha» como sección plana de solo lectura,
// secciones planas con campos de 36 px y 13 px y la barra de Guardar pegada abajo. Mismas llamadas, mismos datos.
// PiezasFormal no cambia: lo sigue usando /dashboard/tablas-fiscales.
// (01/12/2026, homologación de formularios, parte 2) Grilla de 3 columnas (1 en celular) sin renglones a medias: SDI
// calculado por ley (dato de solo lectura) | SDI capturado (2) ; Código postal fiscal | Tipo de régimen (2) ; Tipo de
// jornada | Tipo de contrato (2), con «Faltan para timbrar» a lo ancho.
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { mensajeError } from "@/components/nomina/comun";
import { Cargando, ErrorCarga } from "@/components/nomina/ModuloNomina";
import { BarraAccionesFormulario, CampoFormulario, Dato, EncabezadoFormulario, PaginaFormulario, RENGLON_COMPLETO, SeccionFormulario } from "@/components/formulario";
import { AvisoFicha, Campo, Campos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { dinero, fechaCorta } from "@/lib/nomina/nomina.mjs";
import { cambiosDe, valorCampo } from "@/lib/nomina/formal.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const CAMPOS = ["sdi_manual", "cp_fiscal", "tipo_contrato_sat", "tipo_regimen_sat", "tipo_jornada_sat"];
const VOLVER = { href: "/panel/nomina/configuracion", texto: "Configuración de nómina" };
const ID_FORM = "form-datos-fiscales";
const GRILLA = "md:grid-cols-3";
const DOS = "md:col-span-2";

export default function DatosFiscalesPersona() {
  const { id } = useParams();
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading, mutate } = useSWR(`/checador/nomina/fiscal/empleados/${id}`, get);
  const [borrador, setBorrador] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (data?.fiscal) setBorrador(Object.fromEntries(CAMPOS.map((k) => [k, valorCampo(data.fiscal[k])])));
  }, [data]);

  if (error || isLoading || !data) {
    return (
      <PaginaFormulario data-pagina="datos-fiscales-persona" encabezado={<EncabezadoFormulario volver={VOLVER} titulo="Datos fiscales" />}>
        {error ? <ErrorCarga error={error} texto="No se pudieron cargar sus datos fiscales." /> : <Cargando />}
      </PaginaFormulario>
    );
  }

  const { empleado, fiscal, sugerencias, sdi_ley: sdiLey, faltantes, catalogos } = data;
  const original = Object.fromEntries(CAMPOS.map((k) => [k, fiscal?.[k] ?? null]));
  const cambios = cambiosDe(original, borrador);
  const hayCambios = Object.keys(cambios).length > 0;
  const campo = (k) => ({ value: borrador[k] ?? "", onChange: (e) => setBorrador({ ...borrador, [k]: e.target.value }) });
  const sugerir = (k) => (sugerencias?.[k] && !borrador[k] ? (
    <button type="button" className="inline-flex h-9 w-fit items-center text-[13px] font-semibold text-[#2563eb] hover:underline" onClick={() => setBorrador({ ...borrador, [k]: sugerencias[k] })}>
      Usar la sugerida: {sugerencias[k]}
    </button>
  ) : null);

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/fiscal/empleados/${id}`, cambios);
      enqueueSnackbar("Datos fiscales guardados. Recalcula la nómina en borrador para que los tome.", { variant: "success" });
      await mutate();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudieron guardar sus datos."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  // Lista de un catálogo del SAT con «Usar la sugerida» debajo.
  const listaSat = (k, opciones) => function ListaSat(p) {
    return (
      <>
        <select {...p} {...campo(k)}>
          <option value="">Elige…</option>
          {opciones.map((c) => <option key={c.clave} value={c.clave}>{c.clave} · {c.texto}</option>)}
        </select>
        {sugerir(k)}
      </>
    );
  };
  const datosFicha = [["Número de seguridad social (NSS)", empleado.nss], ["RFC", empleado.rfc], ["CURP", empleado.curp], ["Fecha de ingreso", empleado.fecha_ingreso ? fechaCorta(empleado.fecha_ingreso) : null]];

  return (
    <PaginaFormulario data-pagina="datos-fiscales-persona"
      encabezado={<EncabezadoFormulario volver={VOLVER} migas={empleado.nombre} titulo={empleado.nombre}
        subtitulo={`Datos fiscales para la nómina formal${empleado.puesto ? ` · ${empleado.puesto}` : ""}`}
        estado={faltantes.bloquea.length ? { tono: "error", texto: "Sin poder calcular" } : { tono: "exito", texto: "Lista para calcular" }} />}
      barra={<BarraAccionesFormulario
        aviso={hayCambios ? <span className="font-medium text-amber-700">Tienes cambios sin guardar</span> : null}
        cancelar={{ onClick: () => router.push(VOLVER.href) }}
        principal={{ texto: guardando ? "Guardando…" : "Guardar datos fiscales", type: "submit", form: ID_FORM, cargando: guardando, deshabilitado: !hayCambios }} />}>
      {faltantes.bloquea.length ? (
        <AvisoFicha tono="error">
          <b>Sin esto no se le puede calcular el ISR ni el IMSS</b>
          <ul className="mt-1 grid list-disc gap-0.5 pl-5">{faltantes.bloquea.map((f) => <li key={f}>{f}</li>)}</ul>
        </AvisoFicha>
      ) : <p role="status" className="m-0 text-[13px] font-semibold text-green-700">Ya se le puede calcular el ISR y el IMSS.</p>}

      <SeccionFicha primera id="titulo-ficha" titulo="De su ficha"
        acciones={<BotonTexto accion="editar" href={`/panel/empleados?id=${empleado.id_empleado}`}>Editar en su ficha</BotonTexto>}>
        <Campos columnas={4}>
          {datosFicha.map(([k, v]) => <Campo key={k} etiqueta={k}>{v || <span className={etiqueta("aviso")}>Sin capturar</span>}</Campo>)}
        </Campos>
      </SeccionFicha>

      <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-6 border-t border-slate-100 pt-6">
        <SeccionFormulario id="titulo-sdi" titulo="Salario diario integrado (SDI)" columnas={1} className={GRILLA}>
          {sdiLey ? (
            <Dato etiqueta="Calculado por ley" ayuda={`${sdiLey.formula}.`} data-sdi-ley>
              <b className="font-semibold tabular-nums text-slate-900">{dinero(sdiLey.sdi)}</b>
            </Dato>
          ) : (
            <Dato etiqueta="Calculado por ley" ayuda="No tiene sueldo fijo para calcularlo (por ejemplo, cobra por comisión): captúralo.">Sin calcular</Dato>
          )}
          <CampoFormulario id="fis-sdi_manual" etiqueta="SDI capturado (opcional)" className={DOS}
            ayuda="Déjalo vacío para usar el calculado. Captúralo si tiene prestaciones mayores a las de la ley o una parte variable.">
            {(p) => <input {...p} inputMode="decimal" placeholder={sdiLey ? String(sdiLey.sdi) : "$"} {...campo("sdi_manual")} />}
          </CampoFormulario>
        </SeccionFormulario>

        <SeccionFormulario id="titulo-sat" titulo="Para timbrar más adelante (catálogos del SAT)" columnas={1} className={GRILLA}>
          <CampoFormulario id="fis-cp_fiscal" etiqueta="Código postal fiscal" ayuda="El de su constancia de situación fiscal.">
            {(p) => <input {...p} inputMode="numeric" maxLength={5} {...campo("cp_fiscal")} />}
          </CampoFormulario>
          <CampoFormulario id="fis-tipo_regimen_sat" etiqueta="Tipo de régimen" className={DOS}>{listaSat("tipo_regimen_sat", catalogos.tipo_regimen)}</CampoFormulario>
          <CampoFormulario id="fis-tipo_jornada_sat" etiqueta="Tipo de jornada" ayuda={empleado.tipo_jornada_texto ? `En su contrato dice: «${empleado.tipo_jornada_texto}».` : null}>
            {listaSat("tipo_jornada_sat", catalogos.tipo_jornada)}
          </CampoFormulario>
          <CampoFormulario id="fis-tipo_contrato_sat" etiqueta="Tipo de contrato" className={DOS} ayuda={empleado.tipo_contrato_texto ? `En su contrato dice: «${empleado.tipo_contrato_texto}».` : null}>
            {listaSat("tipo_contrato_sat", catalogos.tipo_contrato)}
          </CampoFormulario>
          {faltantes.avisos.length ? <p className={`m-0 text-slate-700 ${RENGLON_COMPLETO}`}>Faltan para timbrar: {faltantes.avisos.join(", ")}.</p> : null}
        </SeccionFormulario>
      </form>
    </PaginaFormulario>
  );
}
