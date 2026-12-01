"use client";

// Ficha del empleado, SOLO LECTURA (/panel/empleados/[id]). Homologada al estándar de fichas (01/12/2026, maqueta
// aprobada «Empleados homologado»; docs/estandar-fichas.md y src/components/ficha/estandar/Ficha.jsx):
//  EncabezadoFicha («← Empleados / Nombre», foto o iniciales, nombre, estado, puesto; a la vista Dar de baja/Reactivar
//  y Editar; en «⋯» Credencial y QR y Cambiar contraseña) → FranjaDatos (No. empleado, Departamento, Unidad, Jefe
//  inmediato, Ingreso) → AvisoFicha (lo que pide atención: datos fiscales, rostro, contrato, baja registrada) →
//  PestanasFicha (Datos personales · Organización · Jornada · Nómina y pago · Contactos de emergencia · Checador y
//  rostro · Documentos · Campos adicionales) → SeccionFicha + Campos/Campo (etiqueta y valor de 13 px).
// Los datos, llamadas y reglas son los mismos de antes (avisos: src/lib/empleado/detalleEmpleado.mjs). Lo que se captura
// con la ficha (datos, horario, sueldo, rostro con la cámara de la computadora) se cambia en «Editar».
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Loader2, QrCode } from "lucide-react";
import axios from "@/lib/axios";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { contratosApi } from "@/lib/contratosApi";
import { useAuth } from "@/context/AuthContext";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TH, VACIO, etiqueta } from "@/components/tabla/estandar/estilos";
import BotonCredencial from "@/components/BotonCredencial";
import { useModulosActivos } from "@/components/modulos/useModulos";
import useCamposPersonalizados from "@/hooks/useCamposPersonalizados";
import { camposVisibles, parseCampos } from "@/lib/camposPersonalizados.mjs";
import { iniciales, numeroEmpleado } from "@/lib/empleado/credencial.mjs";
import { avisosEmpleado, fechaCorta, tieneRostro, tonoEstadoEmpleado } from "@/lib/empleado/detalleEmpleado.mjs";
import { formatDateDMY } from "@/lib/formatDate";
import CambiarContrasenaEmpleado from "../CambiarContrasenaEmpleado";
import EstadoEmpleadoDialog from "../EstadoEmpleadoDialog";
import TabContactosEmergencia from "../tabs/TabContactosEmergencia";
import ConsentimientoRostro from "../tabs/ConsentimientoRostro";
import FirmaPinRh from "../tabs/FirmaPinRh";
import AvisoRostroApp from "../tabs/AvisoRostroApp";
import RostroRhResumen from "../tabs/RostroRhResumen";
import ProbarRostro from "../tabs/ProbarRostro";
import RostroCelular from "../tabs/RostroCelular";
import { BonosEmpleado } from "../tabs/PagoNominaEmpleado";
import PanelEmpleadoDocumentos from "@/app/panel/panel-empleado/components/PanelEmpleadoDocumentos";
import { SinEmpleado, leerEmpleado } from "./editar/EditarEmpleado";

const hoyMx = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const POR_PERIODO = { Mensual: "al mes", Quincenal: "a la quincena", Catorcenal: "a la catorcena", Semanal: "a la semana", Diario: "al día", "Por hora": "por hora" };
const pesos = (n) => `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const METODOS = { codigo: "Código", facial: "Facial", ambos: "Código o cara", codigo_cara: "Código y cara" };
const siNo = (v) => (v === 1 || v === true || v === "1" ? "Sí" : "No");
const LINK = "text-[13px] font-semibold text-[#2563eb] hover:underline";
const hora = (h) => String(h ?? "").slice(0, 5);
const sinSeleccion = (v) => (v && v !== "sin-seleccion" ? v : null);
// Estado en la etiqueta del encabezado: Activo en verde; Baja / Inactivo en gris; suspendido, incapacidad… en ámbar.
const tonoEstado = (estado) => { const t = tonoEstadoEmpleado(estado); return t === "error" ? "neutro" : t; };

/** Horario de la semana en palabras: el de los días que trabaja, agrupado si todos son iguales. */
function resumenHorario(horarios = []) {
  const dias = (Array.isArray(horarios) ? horarios : []).filter((h) => h?.entrada && h?.salida);
  if (!dias.length) return { principal: null, dias: [] };
  const clave = (h) => `${hora(h.entrada)}-${hora(h.salida)}-${hora(h.salida_comida)}-${hora(h.regreso_comida)}`;
  const iguales = dias.every((h) => clave(h) === clave(dias[0]));
  return {
    principal: iguales ? `${hora(dias[0].entrada)} – ${hora(dias[0].salida)}` : "Varía por día",
    comida: iguales && dias[0].salida_comida ? `${hora(dias[0].salida_comida)} – ${hora(dias[0].regreso_comida)}` : null,
    dias,
    iguales,
  };
}

const PESTANAS = [
  { id: "personales", texto: "Datos personales" },
  { id: "organizacion", texto: "Organización" },
  { id: "jornada", texto: "Jornada" },
  { id: "pago", texto: "Nómina y pago" },
  { id: "contactos", texto: "Contactos de emergencia" },
  { id: "checador", texto: "Checador y rostro" },
  { id: "documentos", texto: "Documentos" },
  { id: "campos", texto: "Campos adicionales" },
];

export default function DetalleEmpleado({ id }) {
  const { dataUser } = useAuth() ?? {};
  const [pestana, setPestanaEstado] = useState("personales");
  // Cada pestaña se monta al abrirla y se queda montada: un contacto a medio escribir no se pierde al cambiar.
  const [visitadas, setVisitadas] = useState(() => new Set(["personales"]));
  const setPestana = (clave) => { setPestanaEstado(clave); setVisitadas((v) => (v.has(clave) ? v : new Set([...v, clave]))); };
  const [contrasenaAbierta, setContrasenaAbierta] = useState(false);
  const [estadoAbierto, setEstadoAbierto] = useState(false);
  const [credencialAbierta, setCredencialAbierta] = useState(false);
  const { data: e, error, isLoading, mutate } = useSWR(id ? ["empleado-detalle", id] : null, () => leerEmpleado(id), { revalidateOnFocus: false });
  const { data: salario } = useSWR(e ? ["salario-vigente", String(id)] : null, () => contratosApi.salario(id), { revalidateOnFocus: false, shouldRetryOnError: false });
  const idContrato = salario?.origen === "contrato" ? salario.id_contrato : null;
  const { data: detalleContrato } = useSWR(idContrato ? ["contrato-detalle", String(idContrato)] : null, () => contratosApi.detalle(idContrato), { revalidateOnFocus: false, shouldRetryOnError: false });
  const { data: turno } = useSWR(e ? ["empleado-turno", id] : null, () => axios.get(`${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${id}/turno`).then((r) => r.data?.turno || r.data).catch(() => null), { revalidateOnFocus: false });
  const { data: personas } = useSWR(e?.id_empresa ? `/checador/empleados?empresa=${e.id_empresa}&page=1&limit=10000&estado=Activo` : null, fetcherWithToken, swr_config);
  const checaGps = e?.checar_gps === 1 || e?.checar_gps === true;
  const { data: areas } = useSWR(checaGps ? ["empleado-areas", id] : null, () => axios.get(`${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/area_check/${id}/areas`).then((r) => r.data).catch(() => []), { revalidateOnFocus: false });
  const { campos } = useCamposPersonalizados(e?.id_empresa);
  const { activos } = useModulosActivos();
  const conNomina = !activos || activos.has("nomina");

  const nombrePersona = useMemo(() => {
    const mapa = new Map((personas?.data ?? []).map((p) => [String(p.id_empleado), [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(" ")]));
    return (idP) => (idP == null || idP === "" ? null : mapa.get(String(idP)) ?? `Persona #${idP}`);
  }, [personas]);

  if (isLoading) return <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-500"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando ficha…</div>;
  if (error || !e) return <SinEmpleado error={error} />;

  const nombre = [e.nombre, e.apellido_paterno, e.apellido_materno].filter(Boolean).join(" ") || "Empleado";
  const empresa = (dataUser?.empresas_detalle ?? []).find((x) => String(x.id_empresa) === String(e.id_empresa))?.nombre || e.nombre_empresa || "";
  const contrato = detalleContrato?.contrato ?? null;
  const avisos = avisosEmpleado({ empleado: e, salario: salario ?? null, contrato, hoy: hoyMx() });
  const horario = resumenHorario(e.horarios);
  const conRostro = tieneRostro(e);
  const valoresCampos = parseCampos(e.campos_personalizados);
  const camposConValor = camposVisibles(campos, "formulario").filter((c) => String(valoresCampos[c.id] ?? "").trim());
  const cuenta = e.cuenta_bancaria ?? {};
  const deContrato = salario?.origen === "contrato";
  const sueldo = deContrato ? { monto: salario.salario, periodo: salario.periodicidad } : e.sueldo != null && e.sueldo !== "" ? { monto: e.sueldo, periodo: e.periodo_pago } : null;
  const editarEn = (p) => `/panel/empleados/${id}/editar${p ? `?pestana=${p}` : ""}`;
  const activo = e.estado === "Activo";
  const motivoBaja = e.motivo_baja?.trim() || null;
  const hayBaja = Boolean(e.fecha_baja || motivoBaja);
  const jefe = nombrePersona(e.id_jefe_inmediato);

  const conAviso = new Set(avisos.map((a) => a.clave));
  const pestanas = PESTANAS
    .filter((p) => (p.id === "campos" ? camposConValor.length > 0 : true))
    .map((p) => ({ ...p, aviso: (p.id === "personales" && conAviso.has("fiscales")) || (p.id === "checador" && conAviso.has("rostro")) }));

  // Acción de cada aviso (la misma que antes en la banda «Esta persona necesita atención»).
  const accionAviso = (a) => {
    if (a.pestana) return { href: editarEn(a.pestana), texto: "Completar" };
    if (a.clave === "contrato" && idContrato) return { href: `/panel/contratos/${idContrato}`, texto: "Ver contrato" };
    if (a.clave === "sin_contrato") {
      const q = new URLSearchParams({ empleado: String(e.id_empleado), empresa: String(e.id_empresa ?? ""), ...(e.sueldo ? { sueldo: String(e.sueldo) } : {}), ...(e.periodo_pago ? { periodicidad: e.periodo_pago } : {}) });
      return { href: `/panel/contratos/nuevo?${q}`, texto: "Crear contrato" };
    }
    return null;
  };

  const paneles = {
    personales: (
      <SeccionFicha primera titulo="Datos personales" hrefEditar={editarEn("personal")} data-seccion="personales">
        <Campos>
          <Campo etiqueta="Correo" valor={e.correo} data-dato="correo" />
          <Campo etiqueta="Teléfono" valor={e.telefono} />
          <Campo etiqueta="Nacimiento" valor={fechaCorta(e.fecha_nacimiento)} />
          <Campo etiqueta="CURP" valor={e.curp} data-dato="curp" />
          <Campo etiqueta="RFC" valor={e.rfc} data-dato="rfc" />
          <Campo etiqueta="NSS" valor={e.nss} data-dato="nss" />
          <Campo etiqueta="Sexo" valor={sinSeleccion(e.sexo)} />
          <Campo etiqueta="Estado civil" valor={sinSeleccion(e.estado_civil)} />
          <Campo etiqueta="Correo de avisos" valor={e.correo_notificaciones} />
          <Campo etiqueta="Dirección" valor={e.direccion} ancho />
        </Campos>
      </SeccionFicha>
    ),
    organizacion: (
      <div className="space-y-5">
        <SeccionFicha primera titulo="Organización" hrefEditar={editarEn("trabajo")} data-seccion="organizacion">
          <Campos>
            <Campo etiqueta="Empresa" valor={empresa} />
            <Campo etiqueta="Unidad de negocio" valor={e.sucursal} />
            <Campo etiqueta="Puesto" valor={e.puesto} data-dato="puesto" />
            <Campo etiqueta="Departamento" valor={e.departamento} />
            <Campo etiqueta="Ingreso" valor={fechaCorta(e.fecha_ingreso)} />
            <Campo etiqueta="Jefe inmediato" valor={jefe} vacio="Sin jefe directo" />
            <Campo etiqueta="Autoriza vacaciones" valor={nombrePersona(e.id_autoriza_vacaciones)} vacio="Sin asignar" />
            <Campo etiqueta="Autoriza permisos" valor={nombrePersona(e.id_autoriza_permisos)} vacio="Sin asignar" />
          </Campos>
        </SeccionFicha>
        {hayBaja ? (
          <SeccionFicha titulo="Baja del empleado">
            <Campos columnas={2}>
              <Campo etiqueta="Fecha de baja" valor={formatDateDMY(e.fecha_baja) || null} vacio="Sin fecha registrada" />
              <Campo etiqueta="Motivo de baja" vacio="Sin motivo registrado" valor={motivoBaja ? <span className="whitespace-pre-wrap">{motivoBaja}</span> : null} />
            </Campos>
          </SeccionFicha>
        ) : null}
      </div>
    ),
    jornada: (
      <SeccionFicha primera titulo="Jornada" hrefEditar={editarEn("trabajo")} data-seccion="jornada">
        <Campos>
          <Campo etiqueta="Turno" valor={turno?.nombre ? `«${turno.nombre}»` : "Horario personalizado"} />
          <Campo etiqueta="Horario" valor={horario.principal} vacio="Sin horario" data-dato="horario" />
          <Campo etiqueta="Días" valor={horario.dias.map((h) => h.dia.slice(0, 3)).join(", ") || null} />
          <Campo etiqueta="Comida" valor={horario.comida ?? (horario.iguales ? "Sin horario de comida" : null)} />
          <Campo etiqueta="Horas por día" valor={Number(e.hrs_por_dia) ? `${Number(e.hrs_por_dia)} h` : null} />
          <Campo etiqueta="Horas extra" valor={e.autoriza_horas_extra === 1 || e.autoriza_horas_extra === true ? "Autorizadas" : "No autorizadas"} />
        </Campos>
        {!horario.iguales && horario.dias.length ? (
          <div className={`${DESPLAZA_TABLA} mt-5 rounded-xl border border-slate-200`}>
            <table className="w-full">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th className={TH}>Día</th>
                  <th className={TH}>Entrada</th>
                  <th className={TH}>Salida</th>
                  <th className={TH}>Comida</th>
                </tr>
              </thead>
              <tbody>
                {horario.dias.map((h) => (
                  <tr key={h.dia} className={`${FILA} last:border-0`}>
                    <td className="font-semibold text-slate-800">{h.dia}</td>
                    <td>{hora(h.entrada)}</td>
                    <td>{hora(h.salida)}</td>
                    <td>{h.salida_comida ? `${hora(h.salida_comida)} – ${hora(h.regreso_comida)}` : <span className={VACIO}>—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </SeccionFicha>
    ),
    pago: (
      <div className="space-y-5">
        <SeccionFicha primera titulo="Nómina y pago" hrefEditar={editarEn("pago")} data-seccion="pago"
          acciones={deContrato && idContrato ? <Link href={`/panel/contratos/${idContrato}`} className={LINK}>Ver contrato →</Link> : null}>
          <Campos>
            <Campo etiqueta="Sueldo" data-dato="sueldo" valor={sueldo ? (
              <><span className="font-semibold tabular-nums" data-sueldo>{pesos(sueldo.monto)}</span>{POR_PERIODO[sueldo.periodo] ? <span className="text-slate-500"> {POR_PERIODO[sueldo.periodo]}</span> : null}</>
            ) : null} />
            <Campo etiqueta="Origen del sueldo" valor={deContrato ? `Contrato ${salario.folio ?? "vigente"}` : "Ficha del empleado"} />
            <Campo etiqueta="Periodo de pago" valor={sinSeleccion(e.periodo_pago)} />
            <Campo etiqueta="Forma de pago" valor={sinSeleccion(e.forma_pago)} />
            <Campo etiqueta="Medio de pago" valor={e.medio_pago || null} vacio="Sin definir" />
            {["%", "Ambos"].includes(e.forma_calculo) ? <Campo etiqueta="Porcentaje" valor={e.porcentaje != null ? `${Number(e.porcentaje)} %` : null} /> : null}
            <Campo etiqueta="Banco" valor={cuenta.banco} />
            <Campo etiqueta={cuenta.tipo_cuenta === "CLABE" ? "CLABE" : "Cuenta"} valor={cuenta.numero_cuenta} />
          </Campos>
        </SeccionFicha>
        {conNomina ? (
          <SeccionFicha titulo="Bonos y descuentos" data-seccion="bonos">
            <BonosEmpleado idEmpleado={e.id_empleado} />
          </SeccionFicha>
        ) : null}
      </div>
    ),
    contactos: <TabContactosEmergencia empleadoId={e.id_empleado} estandar />,
    checador: (
      <div className="space-y-5">
        <SeccionFicha primera titulo="Checador" hrefEditar={editarEn("checador")} data-seccion="checador">
          <Campos>
            <Campo etiqueta="Método para checar" valor={METODOS[e.metodo_chequeo] ?? e.metodo_chequeo} />
            <Campo etiqueta="Cierre de turno" valor={e.cierre_turno && e.cierre_turno !== "undefined" ? e.cierre_turno : "Automático"} />
            <Campo etiqueta="Código de empleado" valor={e.nip} />
            <Campo etiqueta="Checar con GPS" valor={siNo(e.checar_gps)} />
            <Campo etiqueta="Asistencia automática" valor={siNo(e.enviar_asistencia_automatica)} />
            {checaGps ? <Campo etiqueta="Áreas donde puede checar" valor={(areas ?? []).map((a) => a.nombre_area).filter(Boolean).join(", ") || "Ninguna asignada"} /> : null}
          </Campos>
        </SeccionFicha>
        <SeccionFicha titulo="Consentimiento, firma y PIN">
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <ConsentimientoRostro idEmpresa={e.id_empresa} idEmpleado={e.id_empleado} nombre={nombre} empresa={empresa} />
            <div className="grid min-w-0 gap-4">
              <FirmaPinRh idEmpleado={e.id_empleado} />
              <AvisoRostroApp idEmpleado={e.id_empleado} />
            </div>
          </div>
        </SeccionFicha>
        <SeccionFicha titulo="Reconocimiento facial" hrefEditar={editarEn("checador")} data-seccion="rostro"
          acciones={<span className={etiqueta(conRostro ? "exito" : "neutro")} data-rostro-estado>{conRostro ? "Rostro registrado" : "Sin rostro"}</span>}>
          <div className="grid max-w-xl gap-3 text-[13px] text-slate-700" data-rostro-detalle>
            <ProbarRostro idEmpleado={e.id_empleado} nombre={nombre} tieneRostro={conRostro} sinGuardar={false} />
            <RostroRhResumen idEmpleado={e.id_empleado} tieneRostro={conRostro} />
            <p className="m-0 text-slate-500">La persona puede registrarlo con su celular, o regístralo con la cámara de esta computadora en la edición.</p>
            <RostroCelular idEmpleado={e.id_empleado} nombre={nombre} onRegistrado={() => mutate()} />
            <Link href={editarEn("checador")} className={LINK} data-accion="registrar-rostro-computadora">Registrar con la cámara de esta computadora</Link>
          </div>
        </SeccionFicha>
      </div>
    ),
    documentos: <PanelEmpleadoDocumentos idEmpleado={e.id_empleado} idEmpresa={e.id_empresa} />,
    campos: (
      <SeccionFicha primera titulo="Campos adicionales">
        <Campos>
          {camposConValor.map((c) => <Campo key={c.id} etiqueta={c.nombre} valor={String(valoresCampos[c.id])} />)}
        </Campos>
      </SeccionFicha>
    ),
  };

  return (
    <div className="-m-5 flex min-h-[calc(100dvh-4rem)] min-w-0 flex-col gap-5 bg-white px-4 pb-8 pt-5 lg:px-10 lg:pt-7" data-vista="detalle-empleado" data-estilo="estandar">
      <EncabezadoFicha
        volver={{ href: "/panel/empleados", texto: "Empleados" }}
        titulo={nombre}
        subtitulo={e.puesto || null}
        foto={e.foto_perfil || null}
        iniciales={iniciales(e)}
        estado={e.estado ? { texto: e.estado, tono: tonoEstado(e.estado) } : null}
        acciones={(
          <>
            <BotonTexto accion={activo ? "baja" : "reactivar"} onClick={() => setEstadoAbierto(true)} data-accion={activo ? "baja" : "reactivar"} />
            <BotonTexto accion="editar" variante="primario" href={editarEn(null)} data-accion="editar" />
          </>
        )}
        data-encabezado-empleado
        menu={[
          { accion: "credencial", etiqueta: "Credencial y QR", Icono: QrCode, onClick: () => setCredencialAbierta(true) },
          { accion: "contrasena", onClick: () => setContrasenaAbierta(true) },
        ]}
      />

      <FranjaDatos datos={[
        { etiqueta: "No. empleado", valor: numeroEmpleado(e) || null, destacado: true, dato: "numero" },
        { etiqueta: "Departamento", valor: e.departamento || null, dato: "departamento" },
        { etiqueta: "Unidad", valor: e.sucursal || null, dato: "unidad" },
        { etiqueta: "Jefe inmediato", valor: jefe ?? "Sin jefe directo", dato: "jefe" },
        { etiqueta: "Ingreso", valor: fechaCorta(e.fecha_ingreso), dato: "ingreso" },
      ]} data-franja-empleado />

      {avisos.length || hayBaja ? (
        <div className="space-y-2" data-avisos-empleado={avisos.some((a) => a.tono === "error") ? "error" : "aviso"}>
          {avisos.map((a) => (
            <div key={a.clave} data-aviso={a.clave}>
              <AvisoFicha tono={a.tono === "error" ? "error" : "aviso"} accion={accionAviso(a)}>{a.texto}</AvisoFicha>
            </div>
          ))}
          {hayBaja ? (
            <div data-aviso="baja">
              <AvisoFicha accion={{ texto: "Ver detalle", onClick: () => setPestana("organizacion") }}>
                Baja registrada{e.fecha_baja ? ` el ${formatDateDMY(e.fecha_baja)}` : ""}{motivoBaja ? ` · Motivo: ${motivoBaja}` : ""}
              </AvisoFicha>
            </div>
          ) : null}
        </div>
      ) : null}

      <section aria-label="Secciones de la ficha" className="min-w-0" data-pestanas-empleado>
        <PestanasFicha pestanas={pestanas} valor={pestana} onElegir={setPestana} etiqueta="Secciones del empleado" />
        {pestanas.map((p) => (
          <div key={p.id} id={`panel-emp-${p.id}`} role="tabpanel" aria-label={p.texto} hidden={pestana !== p.id} className="min-w-0 pt-5">
            {visitadas.has(p.id) ? paneles[p.id] : null}
          </div>
        ))}
      </section>

      {/* Ventanas de las acciones del encabezado (los mismos diálogos y llamadas que en la lista). */}
      <BotonCredencial empleado={e} empresa={empresa} foto={e.foto_perfil} open={credencialAbierta} onOpenChange={setCredencialAbierta} />
      <CambiarContrasenaEmpleado empleado={e} open={contrasenaAbierta} onOpenChange={setContrasenaAbierta} />
      <EstadoEmpleadoDialog item={e} mutate={mutate} open={estadoAbierto} onOpenChange={setEstadoAbierto} />
    </div>
  );
}
