"use client";

// Vista de DETALLE del empleado, SOLO LECTURA (29/11/2026, ESTILO ADAMIA aprobado por el dueño; el mismo molde que el
// detalle del contrato y del permiso). Página blanca; encabezado con la foto, el nombre, el estado y «Puesto · Área ·
// No. · desde…», y a la derecha Credencial, Cambiar contraseña y «Editar» (la única azul). Debajo, la banda «Esta
// persona necesita atención» SOLO si aplica (faltan RFC/CURP/NSS, sin rostro registrado, contrato por vencer o vencido,
// sin contrato vigente: src/lib/empleado/detalleEmpleado.mjs, con datos que ya llegan), cuatro tarjetas de solo lectura
// (Datos personales · Puesto y organización · Jornada · Nómina y pago) y, abajo, pestañas con lo que se hace aquí mismo:
// Contactos de emergencia (se guardan al momento), Checador y rostro (consentimiento, firma y PIN —RH nunca ve el PIN—,
// probar el rostro, registrarlo desde el celular), Bonos y descuentos, Documentos y, si hay, Campos adicionales.
// Lo que se captura con la ficha (datos, horario, sueldo, rostro con la cámara de la computadora) se cambia en «Editar».
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AlertTriangle, Banknote, BriefcaseBusiness, Clock, Loader2, User } from "lucide-react";
import axios from "@/lib/axios";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { contratosApi } from "@/lib/contratosApi";
import { useAuth } from "@/context/AuthContext";
import { BarraAccionesMovil, BotonAccion, EspacioBarraMovil } from "@/components/detalle";
import SeccionDetalle, { DatoDetalle, DatoDestacado, ListaDetalle } from "@/components/detalle/SeccionDetalle";
import { EncabezadoPagina, EtiquetaEstado } from "@/components/formulario";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BotonCredencial from "@/components/BotonCredencial";
import BajaEmpleadoInfo from "@/components/BajaEmpleadoInfo";
import { useModulosActivos } from "@/components/modulos/useModulos";
import useCamposPersonalizados from "@/hooks/useCamposPersonalizados";
import { camposVisibles, parseCampos } from "@/lib/camposPersonalizados.mjs";
import { iniciales, lineaSubtitulo, numeroEmpleado } from "@/lib/empleado/credencial.mjs";
import { avisosEmpleado, fechaCorta, tieneRostro, tonoEstadoEmpleado } from "@/lib/empleado/detalleEmpleado.mjs";
import { cn } from "@/lib/utils";
import CambiarContrasenaEmpleado from "../CambiarContrasenaEmpleado";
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
const LINK = "font-semibold text-brand underline underline-offset-2 hover:text-brand-hover";
const hora = (h) => String(h ?? "").slice(0, 5);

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
  { clave: "contactos", texto: "Contactos de emergencia" },
  { clave: "checador", texto: "Checador y rostro" },
  { clave: "bonos", texto: "Bonos y descuentos" },
  { clave: "documentos", texto: "Documentos" },
  { clave: "campos", texto: "Campos adicionales" },
];

export default function DetalleEmpleado({ id }) {
  const { dataUser } = useAuth() ?? {};
  const [pestana, setPestanaEstado] = useState("contactos");
  // Cada pestaña se monta al abrirla y se queda montada: un contacto a medio escribir no se pierde al cambiar.
  const [visitadas, setVisitadas] = useState(() => new Set(["contactos"]));
  const setPestana = (clave) => { setPestanaEstado(clave); setVisitadas((v) => (v.has(clave) ? v : new Set([...v, clave]))); };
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

  if (isLoading) return <div className="flex items-center justify-center gap-2 py-24 text-cuerpo text-texto-secundario"><Loader2 className="size-6 animate-spin" aria-hidden="true" /> Cargando ficha…</div>;
  if (error || !e) return <SinEmpleado error={error} />;

  const nombre = [e.nombre, e.apellido_paterno, e.apellido_materno].filter(Boolean).join(" ") || "Empleado";
  const empresa = (dataUser?.empresas_detalle ?? []).find((x) => String(x.id_empresa) === String(e.id_empresa))?.nombre || e.nombre_empresa || "";
  const contrato = detalleContrato?.contrato ?? null;
  const avisos = avisosEmpleado({ empleado: e, salario: salario ?? null, contrato, hoy: hoyMx() });
  const franjaRoja = avisos.some((a) => a.tono === "error");
  const horario = resumenHorario(e.horarios);
  const conRostro = tieneRostro(e);
  const camposConValor = camposVisibles(campos, "formulario").filter((c) => String(parseCampos(e.campos_personalizados)[c.id] ?? "").trim());
  const valoresCampos = parseCampos(e.campos_personalizados);
  const pestanas = PESTANAS.filter((p) => (p.clave === "bonos" ? conNomina : p.clave === "campos" ? camposConValor.length > 0 : true));
  const cuenta = e.cuenta_bancaria ?? {};
  const deContrato = salario?.origen === "contrato";
  const sueldo = deContrato ? { monto: salario.salario, periodo: salario.periodicidad } : e.sueldo != null && e.sueldo !== "" ? { monto: e.sueldo, periodo: e.periodo_pago } : null;
  const editarEn = (p) => `/panel/empleados/${id}/editar${p ? `?pestana=${p}` : ""}`;

  const moverPestana = (ev) => {
    const i = pestanas.findIndex((p) => p.clave === pestana);
    const j = ev.key === "ArrowRight" ? (i + 1) % pestanas.length : ev.key === "ArrowLeft" ? (i - 1 + pestanas.length) % pestanas.length : null;
    if (j == null) return;
    ev.preventDefault();
    setPestana(pestanas[j].clave);
    document.getElementById(`pestana-emp-${pestanas[j].clave}`)?.focus();
  };

  const paneles = {
    contactos: <TabContactosEmergencia empleadoId={e.id_empleado} />,
    checador: (
      <div className="@container flex flex-col gap-4" data-tarjeta="checador">
        <ListaDetalle columnas={3}>
          <DatoDetalle etiqueta="Método para checar" valor={METODOS[e.metodo_chequeo] ?? e.metodo_chequeo} />
          <DatoDetalle etiqueta="Cierre de turno" valor={e.cierre_turno && e.cierre_turno !== "undefined" ? e.cierre_turno : "Automático"} />
          <DatoDetalle etiqueta="Código de empleado" valor={e.nip} />
          <DatoDetalle etiqueta="Checar con GPS" valor={siNo(e.checar_gps)} />
          <DatoDetalle etiqueta="Asistencia automática" valor={siNo(e.enviar_asistencia_automatica)} />
          {checaGps ? <DatoDetalle etiqueta="Áreas donde puede checar" valor={(areas ?? []).map((a) => a.nombre_area).filter(Boolean).join(", ") || "Ninguna asignada"} /> : null}
        </ListaDetalle>
        <div className="grid grid-cols-1 items-start gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          <ConsentimientoRostro idEmpresa={e.id_empresa} idEmpleado={e.id_empleado} nombre={nombre} empresa={empresa} />
          <div className="grid min-w-0 gap-4">
            <FirmaPinRh idEmpleado={e.id_empleado} />
            <AvisoRostroApp idEmpleado={e.id_empleado} />
          </div>
          <section aria-labelledby="t-rostro-detalle" className="min-w-0 rounded-seccion border border-borde bg-white p-4 @2xl:col-span-2 @5xl:col-span-1" data-rostro-detalle>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="t-rostro-detalle" className="m-0 text-cuerpo font-bold text-navy">Reconocimiento facial</h3>
              <EtiquetaEstado tono={conRostro ? "exito" : "neutro"} data-rostro-estado>{conRostro ? "Rostro registrado" : "Sin rostro"}</EtiquetaEstado>
            </div>
            <ProbarRostro idEmpleado={e.id_empleado} nombre={nombre} tieneRostro={conRostro} sinGuardar={false} />
            <RostroRhResumen idEmpleado={e.id_empleado} tieneRostro={conRostro} />
            <div className="mt-4 grid gap-2 border-t border-borde pt-4">
              <p className="m-0 text-texto-secundario">La persona puede registrarlo con su celular, o regístralo con la cámara de esta computadora en la edición.</p>
              <RostroCelular idEmpleado={e.id_empleado} nombre={nombre} onRegistrado={() => mutate()} />
              <Link href={editarEn("checador")} className={cn(LINK, "inline-flex min-h-12 items-center lg:min-h-0")} data-accion="registrar-rostro-computadora">Registrar con la cámara de esta computadora</Link>
            </div>
          </section>
        </div>
      </div>
    ),
    bonos: conNomina ? <BonosEmpleado idEmpleado={e.id_empleado} /> : null,
    documentos: <PanelEmpleadoDocumentos idEmpleado={e.id_empleado} idEmpresa={e.id_empresa} />,
    campos: (
      <ListaDetalle columnas={3}>
        {camposConValor.map((c) => <DatoDetalle key={c.id} etiqueta={c.nombre} valor={String(valoresCampos[c.id])} />)}
      </ListaDetalle>
    ),
  };

  const acciones = [
    { clave: "editar", texto: "Editar", href: editarEn(null), tipo: "primaria" },
  ];

  return (
    <div className="-m-5 flex min-h-[calc(100dvh-4rem)] min-w-0 flex-col gap-5 bg-white px-4 pb-6 pt-5 text-cuerpo text-texto lg:gap-[22px] lg:px-10 lg:pt-7" data-vista="detalle-empleado" data-estilo="adamia">
      <div className="flex min-w-0 items-start gap-4">
        <Avatar className="mt-7 size-14 shrink-0 lg:mt-8 lg:size-16" data-foto-detalle>
          {e.foto_perfil ? <AvatarImage src={e.foto_perfil} alt={`Foto de ${nombre}`} className="object-cover" /> : null}
          <AvatarFallback className="bg-icono-seccion font-titulo text-[22px] font-bold text-brand">{iniciales(e)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <EncabezadoPagina
            volver={{ href: "/panel/empleados", texto: "Empleados" }}
            titulo={nombre}
            junto={e.estado ? <EtiquetaEstado tono={tonoEstadoEmpleado(e.estado)} data-estado-empleado>{e.estado}</EtiquetaEstado> : null}
            descripcion={lineaSubtitulo({ puesto: e.puesto, area: e.departamento, numero: numeroEmpleado(e), fechaIngreso: e.fecha_ingreso }) || null}
            acciones={(
              <div role="toolbar" aria-label="Acciones del empleado" className="hidden flex-wrap items-center gap-2.5 lg:flex lg:justify-end">
                <BotonCredencial empleado={e} empresa={empresa} foto={e.foto_perfil} />
                <CambiarContrasenaEmpleado empleado={e} conTexto />
                <BotonAccion accion={acciones[0]} />
              </div>
            )}
          />
        </div>
      </div>

      {/* En celular, Credencial y Cambiar contraseña debajo del encabezado («Editar» va en la barra fija de abajo). */}
      <div className="flex flex-wrap gap-2 lg:hidden" data-acciones-movil>
        <BotonCredencial empleado={e} empresa={empresa} foto={e.foto_perfil} />
        <CambiarContrasenaEmpleado empleado={e} conTexto />
      </div>

      {avisos.length ? (
        <section aria-label="Avisos" data-avisos-empleado={franjaRoja ? "error" : "aviso"}
          className={cn("flex items-start gap-4 rounded-[16px] border px-4 py-4 lg:px-5", franjaRoja ? "border-[#FECACA] bg-peligro-suave" : "border-[#FDE68A] bg-[#FFFBEB]")}>
          <span aria-hidden="true" className={cn("flex size-10 flex-none items-center justify-center rounded-full bg-white", franjaRoja ? "text-peligro" : "text-revisar")}>
            <AlertTriangle className="size-[22px]" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className={cn("m-0 font-bold", franjaRoja ? "text-estado-error-texto" : "text-estado-aviso-texto")}>Esta persona necesita atención</p>
            <ul className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
              {avisos.map((a) => (
                <li key={a.clave} data-aviso={a.clave} data-chico
                  className={cn("inline-flex flex-wrap items-center gap-x-2 rounded-full border bg-white px-3 py-1 text-[15px] font-semibold", a.tono === "error" ? "border-[#FECACA] text-estado-error-texto" : "border-[#FDE68A] text-estado-aviso-texto")}>
                  {a.texto}
                  {a.pestana ? <Link href={editarEn(a.pestana)} className="text-brand underline underline-offset-2">Completar</Link> : null}
                  {a.clave === "contrato" && idContrato ? <Link href={`/panel/contratos/${idContrato}`} className="text-brand underline underline-offset-2">Ver contrato</Link> : null}
                  {a.clave === "sin_contrato" ? <Link href={`/panel/contratos/nuevo?${new URLSearchParams({ empleado: String(e.id_empleado), empresa: String(e.id_empresa ?? ""), ...(e.sueldo ? { sueldo: String(e.sueldo) } : {}), ...(e.periodo_pago ? { periodicidad: e.periodo_pago } : {}) })}`} className="text-brand underline underline-offset-2">Crear contrato</Link> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <BajaEmpleadoInfo empleado={e} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SeccionDetalle titulo="Datos personales" subtitulo="Contacto y datos fiscales" icono={User} data-tarjeta="personales"
          accion={<Link href={editarEn("personal")} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Editar →</Link>}>
          <ListaDetalle columnas={3}>
            <DatoDetalle etiqueta="Correo" valor={e.correo} className="break-all" />
            <DatoDetalle etiqueta="Teléfono" valor={e.telefono} />
            <DatoDetalle etiqueta="Nacimiento" valor={fechaCorta(e.fecha_nacimiento)} />
            <DatoDetalle etiqueta="CURP" valor={e.curp} data-dato="curp" />
            <DatoDetalle etiqueta="RFC" valor={e.rfc} data-dato="rfc" />
            <DatoDetalle etiqueta="NSS" valor={e.nss} data-dato="nss" />
            <DatoDetalle etiqueta="Sexo" valor={e.sexo && e.sexo !== "sin-seleccion" ? e.sexo : null} />
            <DatoDetalle etiqueta="Estado civil" valor={e.estado_civil && e.estado_civil !== "sin-seleccion" ? e.estado_civil : null} />
            <DatoDetalle etiqueta="Correo de avisos" valor={e.correo_notificaciones} className="break-all" />
            <DatoDetalle etiqueta="Dirección" valor={e.direccion} className="col-span-full" />
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Puesto y organización" subtitulo="Dónde trabaja y quién lo autoriza" icono={BriefcaseBusiness} data-tarjeta="puesto"
          accion={<Link href={editarEn("trabajo")} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Editar →</Link>}>
          <ListaDetalle columnas={3}>
            <DatoDetalle etiqueta="Empresa" valor={empresa} />
            <DatoDetalle etiqueta="Unidad de negocio" valor={e.sucursal} />
            <DatoDetalle etiqueta="Puesto" valor={e.puesto} data-dato="puesto" />
            <DatoDetalle etiqueta="Departamento" valor={e.departamento} />
            <DatoDetalle etiqueta="Ingreso" valor={fechaCorta(e.fecha_ingreso)} />
            <DatoDetalle etiqueta="Jefe inmediato" valor={nombrePersona(e.id_jefe_inmediato) ?? "Sin jefe directo"} apagado={!e.id_jefe_inmediato} />
            <DatoDetalle etiqueta="Autoriza vacaciones" valor={nombrePersona(e.id_autoriza_vacaciones) ?? "Sin asignar"} apagado={!e.id_autoriza_vacaciones} />
            <DatoDetalle etiqueta="Autoriza permisos" valor={nombrePersona(e.id_autoriza_permisos) ?? "Sin asignar"} apagado={!e.id_autoriza_permisos} />
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Jornada" subtitulo={turno?.nombre ? `Turno «${turno.nombre}»` : "Horario personalizado"} icono={Clock} data-tarjeta="jornada"
          accion={<Link href={editarEn("trabajo")} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Editar →</Link>}>
          <DatoDestacado etiqueta="Horario" valor={horario.principal ?? "Sin horario"} data-horario />
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Días" valor={horario.dias.map((h) => h.dia.slice(0, 3)).join(", ") || null} />
            <DatoDetalle etiqueta="Comida" valor={horario.comida ?? (horario.iguales ? "Sin horario de comida" : null)} />
            <DatoDetalle etiqueta="Horas por día" valor={Number(e.hrs_por_dia) ? `${Number(e.hrs_por_dia)} h` : null} />
            <DatoDetalle etiqueta="Horas extra" valor={e.autoriza_horas_extra === 1 || e.autoriza_horas_extra === true ? "Autorizadas" : "No autorizadas"} />
            {!horario.iguales && horario.dias.length ? (
              <DatoDetalle etiqueta="Por día" className="col-span-full"
                valor={horario.dias.map((h) => `${h.dia}: ${hora(h.entrada)} – ${hora(h.salida)}`).join(" · ")} />
            ) : null}
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Nómina y pago" subtitulo={deContrato ? `Sueldo del contrato ${salario.folio ?? "vigente"}` : "Sueldo de la ficha"} icono={Banknote} data-tarjeta="pago"
          accion={deContrato && idContrato
            ? <Link href={`/panel/contratos/${idContrato}`} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Ver contrato →</Link>
            : <Link href={editarEn("pago")} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Editar →</Link>}>
          {sueldo ? <DatoDestacado etiqueta="Sueldo" valor={pesos(sueldo.monto)} sufijo={POR_PERIODO[sueldo.periodo] ?? null} tono="dinero" data-sueldo-destacado /> : null}
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Periodo de pago" valor={e.periodo_pago && e.periodo_pago !== "sin-seleccion" ? e.periodo_pago : null} />
            <DatoDetalle etiqueta="Forma de pago" valor={e.forma_pago && e.forma_pago !== "sin-seleccion" ? e.forma_pago : null} />
            <DatoDetalle etiqueta="Medio de pago" valor={e.medio_pago || "Sin definir"} apagado={!e.medio_pago} />
            {["%", "Ambos"].includes(e.forma_calculo) ? <DatoDetalle etiqueta="Porcentaje" valor={e.porcentaje != null ? `${Number(e.porcentaje)} %` : null} /> : null}
            <DatoDetalle etiqueta="Banco" valor={cuenta.banco} />
            <DatoDetalle etiqueta={cuenta.tipo_cuenta === "CLABE" ? "CLABE" : "Cuenta"} valor={cuenta.numero_cuenta} className="break-all" />
          </ListaDetalle>
        </SeccionDetalle>
      </div>

      <section aria-label="Contactos, checador, bonos y documentos" className="min-w-0 overflow-hidden rounded-tarjeta border border-borde" data-pestanas-empleado>
        <div role="tablist" aria-label="Más de la persona" onKeyDown={moverPestana} className="flex min-w-0 gap-1 overflow-x-auto border-b border-borde bg-white px-2 lg:px-5">
          {pestanas.map((p) => (
            <button key={p.clave} id={`pestana-emp-${p.clave}`} type="button" role="tab" aria-selected={pestana === p.clave} aria-controls={`panel-emp-${p.clave}`}
              tabIndex={pestana === p.clave ? 0 : -1} onClick={() => setPestana(p.clave)} data-pestana={p.clave}
              className={cn("h-[50px] shrink-0 border-b-[3px] px-3.5 text-boton whitespace-nowrap", pestana === p.clave ? "border-brand font-bold text-seleccion-texto" : "border-transparent font-medium text-texto-apagado hover:text-texto")}>
              {p.texto}
            </button>
          ))}
        </div>
        {pestanas.map((p) => (
          <div key={p.clave} id={`panel-emp-${p.clave}`} role="tabpanel" aria-labelledby={`pestana-emp-${p.clave}`} hidden={pestana !== p.clave} className="min-w-0 px-4 py-4 lg:px-5">
            {visitadas.has(p.clave) ? paneles[p.clave] : null}
          </div>
        ))}
      </section>
      <EspacioBarraMovil />

      <BarraAccionesMovil primaria={acciones[0]} />
    </div>
  );
}
