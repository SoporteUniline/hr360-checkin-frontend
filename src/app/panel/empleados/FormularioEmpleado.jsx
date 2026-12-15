"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
// Ficha del empleado: alta, edición y la ficha flotante desde otras pantallas (components/empleado/FichaEmpleado.jsx).
// (29/11/2026, ESTILO ADAMIA aprobado por el dueño, el mismo molde que Contratos y Permisos; docs/sistema-diseno.md)
// Con `pagina` (las rutas /panel/empleados/nuevo y /panel/empleados/[id]/editar) va en PÁGINA COMPLETA a todo lo ancho
// (antes: dentro de la lista o en ventana flotante): encabezado sin franja con título Outfit, pestañas ADAMIA (el dueño
// pidió que SIGA EN PESTAÑAS), secciones #F5F6FB con ícono, campos «en línea» y la barra fija abajo con Cancelar y
// «Guardar y ver empleado», que lleva al DETALLE (/panel/empleados/[id]). Reglas de las pestañas:
//   - un solo formulario react-hook-form; cada pestaña se monta la primera vez que se abre y SE QUEDA montada (oculta),
//     así no se pierde lo capturado al cambiar (tampoco el contacto a medio escribir ni el horario común);
//   - al guardar con errores se marcan en rojo, cada pestaña con errores lleva un círculo rojo con cuántos, salta a la
//     PRIMERA pestaña con error (src/lib/empleado/pestanasFicha.mjs) y el foco va a su campo con prepararFocoCampo
//     (INC-012: si la persona ya está en otro campo, no se le mueve);
//   - el botón de guardar está siempre a la vista (barra fija), en cualquier pestaña.
// Los catálogos (unidad de negocio, puesto, departamento, estado civil, turno, responsables, banco) son listas con
// buscador y, los que se pueden, con «+ Crear» en ventana chica. Lo que se manda al servidor NO cambió (mismo
// onValidSubmit; lo revisa scripts/verify-empleado-adamia.mjs contra scripts/fixtures/empleado-payload-antes.json).
import useCamposPersonalizados from "@/hooks/useCamposPersonalizados";
import Link from "next/link";
import { CamposEmpleado } from "@/components/CamposEmpleado";
import { parseCampos } from "@/lib/camposPersonalizados.mjs";
import React, { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import axios from "@/lib/axios";
import { useSnackbar } from "notistack";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { twMerge } from "tailwind-merge";
import ImageUpload from "./ImageUpload";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { Icon } from "@iconify/react";
import ErrorPage from "@/components/ErrorPage";
import { isNativeClient } from "@/lib/native-app";
import CambiarContrasenaEmpleado from "./CambiarContrasenaEmpleado";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BriefcaseBusiness, User, FolderOpen, ScanFace, Wallet } from "lucide-react";
import { esRostroParecido, mensajeRegistro } from "@/lib/rostro/intentos.mjs";
import { ComboboxSucursal } from "@/components/ComboboxSucursal";
import { zodResolver } from "@hookform/resolvers/zod";
import { schemaEmpleado } from "@/schemas/schemaEmpleado";
import TabContactosEmergencia from "./tabs/TabContactosEmergencia";
import TabPersonales from "./tabs/TabPersonales";
import TabLaborales from "./tabs/TabLaborales";
import BajaEmpleadoInfo from "@/components/BajaEmpleadoInfo";
import TabJornada from "./tabs/TabJornada";
import TabNomina from "./tabs/TabNomina";
import TabCuentasBancarias from "./tabs/TabCuentasBancarias";
import TabReconocimiento from "./tabs/TabReconocimiento";
import PanelEmpleadoDocumentos from "@/app/panel/panel-empleado/components/PanelEmpleadoDocumentos";
import BotonCredencial from "@/components/BotonCredencial";
import EncabezadoFicha from "./EncabezadoFicha";
import { iniciales, lineaSubtitulo, numeroEmpleado } from "@/lib/empleado/credencial.mjs";
import { camposCambiados, copiarValores, hayCambiosPendientes, valoresIguales } from "@/lib/cambiosPendientes.mjs";
import { useGuardiaSalida } from "@/components/cambios/CambiosPendientes";
import EstadoCambios from "@/components/cambios/EstadoCambios";
import { fechaParaInput } from "@/lib/fechaInput.mjs";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { BarraAccionesFormulario, EncabezadoFormulario, PaginaFormulario } from "@/components/formulario";
import { SHADCN_ESTANDAR, TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { VarianteControl } from "@/components/ui/variante-control";
import { prepararFocoCampo } from "@/lib/formulario/focoCampo.mjs";
import { tonoEstadoEmpleado } from "@/lib/empleado/detalleEmpleado.mjs";
import { PESTANAS_FICHA, erroresPorPestana, pestanaValida, primerCampoConError, primeraPestanaConError } from "@/lib/empleado/pestanasFicha.mjs";
import PestanasFicha from "./formulario/PestanasFicha";
import BarraFijaFicha from "./formulario/BarraFijaFicha";
import VentanaAltaCatalogoEmpleado from "./formulario/VentanaAltaCatalogoEmpleado";
import { AltaCatalogoContexto } from "./formulario/catalogosEmpleado";

const ICONOS_PESTANA = { personal: User, trabajo: BriefcaseBusiness, checador: ScanFace, pago: Wallet, documentos: FolderOpen };
// Lo que el panel vuelve a pedir después de guardar (la lista, la asistencia, la nómina…), como la ficha flotante.
const REFRESCAR = /\/checador\/(empleados|asistencias|nomina|horas|incidencias|reportes|permisos|vacaciones)/;
const datos = (n) => (n === 1 ? "1 dato" : `${n} datos`);
// Campos que no cuentan como «cambios sin guardar»: las horas por día y de comida se recalculan solas a
// partir de los horarios (que sí cuentan) y el rostro se revisa aparte (solo cuenta si RH capturó uno nuevo).
const NO_CUENTAN_COMO_CAMBIO = ["hrs_por_dia", "hrs_de_comida", "descriptor_facial"];

export default function FormularioEmpleado({
  modoFormulario,
  setModoFormulario,
  editar = false,
  values = null,
  page,
  limit,
  // Solo para mostrar la ficha sin editar: la ficha abre siempre editable y no hay permiso de «ver sin editar» en el
  // panel (lo decide el servidor al guardar).
  soloLectura = false,
  onClose,
  mutate,
  // Ficha flotante desde otras pantallas (components/empleado/FichaEmpleado.jsx).
  textoRegresar = "Regresar a la tabla",
  enVentana = false,
  // (29/11/2026) Página completa (alta y edición en su ruta). pestanaInicial: ?pestana= (p. ej. desde el detalle).
  pagina = false,
  pestanaInicial = "personal",
  // Alta desde la lista con una empresa elegida (?empresa=): queda puesta (se puede cambiar en Trabajo).
  empresaInicial = null,
}) {
  const DIAS_SEMANA = React.useMemo(
    () => [
      "Lunes",
      "Martes",
      "Miércoles",
      "Jueves",
      "Viernes",
      "Sábado",
      "Domingo",
    ],
    [],
  );

  const defaultHorarios = React.useMemo(
    () =>
      DIAS_SEMANA.map((dia) => ({
        dia,
        entrada: "",
        salida_comida: "",
        regreso_comida: "",
        salida: "",
      })),
    [DIAS_SEMANA],
  );

  const [contactosEmergencia, setContactosEmergencia] = useState([]);
  // 5 pestañas: personal · trabajo · checador · pago · documentos. Cada una se monta la primera vez que se abre y se
  // queda montada (oculta) para no perder lo capturado.
  const [tab, setTabEstado] = useState(() => pestanaValida(pestanaInicial));
  const [visitadas, setVisitadas] = useState(() => new Set([pestanaValida(pestanaInicial)]));
  const setTab = useCallback((clave) => {
    setTabEstado(clave);
    setVisitadas((v) => (v.has(clave) ? v : new Set([...v, clave])));
  }, []);
  const router = useRouter();
  const { mutate: mutarGlobal } = useSWRConfig();
  // Alta en un catálogo desde la ficha: { tipo, texto, campo } o null.
  const [altaCatalogo, setAltaCatalogo] = useState(null);
  // El foco al primer campo con error se prepara al oprimir Guardar (INC-012).
  const enfocarRef = useRef(null);
  // Al editar, el rostro solo se envía si RH capturó uno nuevo: así guardar la ficha no pisa el rostro que la
  // persona haya actualizado desde su app mientras la ficha estaba abierta. También cuenta como cambio sin
  // guardar.
  const [rostroNuevo, setRostroNuevo] = useState(false);
  // Registro guiado en la ficha: las 5 huellas [{ pose, descriptor }] van aparte del formulario (no son un campo editable).
  const descriptoresRef = useRef(null);
  // Valores con los que abrió la ficha (o con los que se guardó por última vez): contra ellos se decide si
  // hay cambios sin guardar. Lo que llega del servidor después de abrir (turno asignado, áreas) se suma con
  // sincronizarCampo para no contarlo como cambio.
  const [base, setBase] = useState(null);
  const nombreInputRef = useRef(null);

  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth();
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    if ((editar || soloLectura) && values?.foto_perfil) {
      setImagePreview(values.foto_perfil);
    }
  }, [editar, soloLectura, values]);

  const form = useForm({
    resolver: zodResolver(schemaEmpleado),
    defaultValues: {
      campos_personalizados: {},
      apellido_materno: "",
      apellido_paterno: "",
      correo: "",
      correo_notificaciones: "",
      curp: "",
      departamento: "",
      direccion: "",
      estado_civil: "", // (23/11/2026) es texto (combobox): «sin-seleccion» se mostraba tal cual
      fecha_ingreso: "",
      fecha_nacimiento: "",
      hrs_de_comida: "",
      hrs_por_dia: "",
      id_empresa: "",
      nip: "",
      nombre: "",
      nss: "",
      puesto: "",
      rfc: "",
      sexo: "sin-seleccion",
      sucursal: "",
      telefono: "",
      periodo_pago: "sin-seleccion",
      forma_pago: "sin-seleccion",
      forma_calculo: "sin-seleccion",
      medio_pago: "",
      monto_transferencia: "",
      banco: "",
      otro_banco: "",
      tipo_cuenta: "Cuenta",
      numero_cuenta: "",
      solicitar_gps: "",
      lugar_checkin: null,
      lugar_checkout: null,
      checar_gps: false,
      enviar_asistencia_automatica: false,
      autoriza_horas_extra: false,
      cc_vacaciones: "",
      cc_permisos: "",
      cierre_turno: "Automático",
      areasAsignadas: [],
      new_pass: "",
      confirm_pass: "",
      horarios: defaultHorarios,
      tipo_horario: "personalizado",
      id_turno: null,
    },
  });

  const fijarBase = useCallback(() => setBase(copiarValores(form.getValues())), [form]);
  const sincronizarCampo = useCallback((campo, valor) => {
    // También es el nuevo «valor original» del formulario, para que solo cuente lo que la persona toque.
    // resetField solo actúa sobre campos registrados: tipo_horario, id_turno o areasAsignadas no tienen input propio.
    form.register(campo);
    form.resetField(campo, { defaultValue: copiarValores(valor) });
    setBase((b) => (b ? { ...b, [campo]: copiarValores(valor) } : b));
  }, [form]);
  // Empleado nuevo: la base son los valores vacíos con los que abre.
  useEffect(() => {
    if (!values) fijarBase();
  }, [values, fijarBase]);

  const empresaCampos = form.watch("id_empresa");
  const { campos: camposConfigurados, error: errorCampos, isLoading: cargandoCampos } = useCamposPersonalizados(empresaCampos);
  const empresaCamposAnterior = useRef(null);
  useEffect(() => {
    if (empresaCamposAnterior.current && empresaCamposAnterior.current !== String(empresaCampos)) {
      form.setValue("campos_personalizados", {});
    }
    empresaCamposAnterior.current = empresaCampos ? String(empresaCampos) : null;
  }, [empresaCampos, form]);


  const normalizarHorarios = React.useCallback(
    (horarios = []) =>
      DIAS_SEMANA.map((dia) => {
        const existente = horarios.find((h) => h.dia === dia);
        return (
          existente || {
            dia,
            entrada: "",
            salida_comida: "",
            regreso_comida: "",
            salida: "",
          }
        );
      }),
    [DIAS_SEMANA],
  );

  // const valores = form.watch();

  // useEffect(() => {
  //   console.log(valores);
  // }, [valores]);
  useEffect(() => {
    if (!editar && dataUser?.empresas?.length === 1) {
      sincronizarCampo("id_empresa", dataUser.empresas[0]);
    } else if (!editar && empresaInicial && (dataUser?.empresas ?? []).map(String).includes(String(empresaInicial))) {
      sincronizarCampo("id_empresa", Number(empresaInicial));
    }
  }, [dataUser, editar, sincronizarCampo, empresaInicial]);

  useEffect(() => {
    if ((editar || soloLectura) && values) {
      const {
        cuenta_bancaria = {},
        horarios,
        hrs_por_dia,
        hrs_de_comida,
        ...restoEmpleado
      } = values;

      const horariosIniciales = normalizarHorarios(values.horarios || []);

      let banco = cuenta_bancaria?.banco || "";
      let otro_banco = cuenta_bancaria?.otro_banco || "";

      const bancosComunes = [
        "BBVA",
        "Banorte",
        "Santander",
        "HSBC",
        "Scotiabank",
        "Citibanamex",
        "Banco Azteca",
      ];

      if (banco && !bancosComunes.includes(banco)) {
        otro_banco = banco;
        banco = "Otro";
      }

      console.log("VALUES EMPLEADO:", values);
      console.table(Object.entries(values).filter(([_, v]) => v === null));

      form.reset({
        ...restoEmpleado,
        campos_personalizados: parseCampos(restoEmpleado.campos_personalizados),
        fecha_nacimiento: fechaParaInput(restoEmpleado.fecha_nacimiento),
        fecha_ingreso: fechaParaInput(restoEmpleado.fecha_ingreso),

        nip: restoEmpleado.nip ?? "",
        periodo_pago: restoEmpleado.periodo_pago ?? "sin-seleccion",
        forma_pago: restoEmpleado.forma_pago ?? "sin-seleccion",
        forma_calculo: restoEmpleado.forma_calculo ?? "sin-seleccion",
        medio_pago: restoEmpleado.medio_pago ?? "",
        monto_transferencia: restoEmpleado.monto_transferencia ?? "",

        cc_vacaciones: restoEmpleado.cc_vacaciones ?? "",
        cc_permisos: restoEmpleado.cc_permisos ?? "",
        horarios: horariosIniciales,
        hrs_por_dia: Number(hrs_por_dia) || 0,
        hrs_de_comida: Number(hrs_de_comida) || 0,
        numero_cuenta: cuenta_bancaria?.numero_cuenta || "",
        banco,
        otro_banco,
        tipo_cuenta: cuenta_bancaria?.tipo_cuenta || "Cuenta",
        cierre_turno:
          restoEmpleado.cierre_turno &&
          restoEmpleado.cierre_turno !== "undefined"
            ? restoEmpleado.cierre_turno
            : "Automático",
        sueldo: restoEmpleado.sueldo ?? null,
        porcentaje: restoEmpleado.porcentaje ?? null,
        descriptor_facial: restoEmpleado.descriptor_facial || [],
        solicitar_gps:
          restoEmpleado.solicitar_gps === 1
            ? "Sí"
            : restoEmpleado.solicitar_gps === 0
            ? "No"
            : "",
        lugar_checkin:
          typeof restoEmpleado.lugar_checkin === "string"
            ? JSON.parse(restoEmpleado.lugar_checkin)
            : restoEmpleado.lugar_checkin || null,
        lugar_checkout:
          typeof restoEmpleado.lugar_checkout === "string"
            ? JSON.parse(restoEmpleado.lugar_checkout)
            : restoEmpleado.lugar_checkout || null,
        checar_gps: restoEmpleado.checar_gps === 1 ? true : false,
        enviar_asistencia_automatica:
          restoEmpleado.enviar_asistencia_automatica === 1 ? true : false,
        autoriza_horas_extra:
          restoEmpleado.autoriza_horas_extra === 1 ? true : false,
        new_pass: "",
        confirm_pass: "",

        tipo_horario: "personalizado",
        id_turno: null,
      });
      fijarBase();
      setTab(pestanaValida(pestanaInicial));
    }
  }, [editar, values, soloLectura]);

  const formaCalculo = form.watch("forma_calculo");

  useEffect(() => {
    // Si la forma de cálculo es la guardada, limpiar el otro campo es parte de abrir la ficha, no un cambio.
    const limpiar = (campo) => {
      if (base && valoresIguales(base.forma_calculo, formaCalculo)) sincronizarCampo(campo, null);
      else form.setValue(campo, null, { shouldValidate: false });
    };
    if (formaCalculo === "$") limpiar("porcentaje");
    else if (formaCalculo === "%") limpiar("sueldo");
    // Solo al cambiar la forma de cálculo: con `base` en las dependencias se volvería a correr en cada sincronización.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formaCalculo]);

  // (29/11/2026) Con errores: salta a la PRIMERA pestaña con error (en el orden de la pantalla) y lleva el foco a su
  // primer campo con error, solo si la persona no se movió a otro campo (INC-012). Las pestañas con errores llevan el
  // círculo rojo (PestanasFicha) y arriba aparece el aviso con un botón por pestaña.
  const onInvalidSubmit = (errors) => {
    const obtenerPrimerMensajeError = (errorObj) => {
      if (!errorObj) return null;

      if (errorObj.message) return errorObj.message;
      if (errorObj.root?.message) return errorObj.root.message;

      if (Array.isArray(errorObj)) {
        for (const item of errorObj) {
          const mensaje = obtenerPrimerMensajeError(item);
          if (mensaje) return mensaje;
        }
      }

      if (typeof errorObj === "object") {
        for (const key of Object.keys(errorObj)) {
          const mensaje = obtenerPrimerMensajeError(errorObj[key]);
          if (mensaje) return mensaje;
        }
      }

      return null;
    };

    const pestana = primeraPestanaConError(errors, camposConfigurados);
    const campo = (pestana && primerCampoConError(errors, pestana)) || Object.keys(errors)[0];
    const mensaje =
      obtenerPrimerMensajeError(errors[campo]) ||
      "Faltan campos obligatorios por llenar";

    enqueueSnackbar(`Revisa lo marcado en rojo: ${mensaje}`, { variant: "warning" });

    if (pestana) setTab(pestana);

    // El campo se busca por su nombre cuando la pestaña ya se pintó (puede que se acabe de montar).
    const enfocar = enfocarRef.current ?? prepararFocoCampo();
    enfocarRef.current = null;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.querySelector(`#formulario-empleado [name="${campo}"]`);
      if (el?.id) enfocar(el.id);
    }));
  };

  const onValidSubmit = async ({ confirm_pass, ...data }) => {
    if (demoCompartida && !editar) {
      const requeridos = { fecha_nacimiento: "Fecha de nacimiento", sexo: "Sexo", estado_civil: "Estado civil",
        curp: "CURP", rfc: "RFC", nss: "NSS" };
      const faltantes = Object.keys(requeridos).filter((campo) => !data[campo]?.trim());
      if (faltantes.length) {
        setTab("personal");
        enqueueSnackbar(`Completa: ${faltantes.map((campo) => requeridos[campo]).join(", ")}.`, { variant: "warning" });
        return false;
      }
    }
    const tipoHorario = form.getValues("tipo_horario") || "personalizado";
    const idTurno = form.getValues("id_turno");

    if (data.banco === "Otro" && data.otro_banco?.trim()) {
      data.banco = data.otro_banco.trim();
    }
    delete data.otro_banco;

    const diasTrabajo = data.horarios
      .filter((h) => h.entrada && h.salida)
      .map((h) => h.dia);
    data.dias_trabajo = diasTrabajo.join(",");

    if (!data.id_empresa || Number(data.id_empresa) <= 0) {
      enqueueSnackbar("Debes seleccionar una empresa", {
        variant: "warning",
      });
      setTab("trabajo");
      return false;
    }

    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/validar`,
        {
          params: {
            correo: data.correo,
            curp: data.curp,
            nss: data.nss,
            rfc: data.rfc,
            nip: data.nip,
            id_empresa: data.id_empresa,
            id_empleado: editar ? values.id_empleado : null,
          },
        },
      );

      const { existeCorreo, existeCurp, existeRfc, existeNss, existeNip } =
        response.data;

      if (existeCorreo) {
        enqueueSnackbar("Ya existe un empleado con ese correo", {
          variant: "warning",
        });
        return false;
      }

      if (existeCurp) {
        enqueueSnackbar("Ya existe un empleado con esa CURP", {
          variant: "warning",
        });
        return false;
      }
      if (existeRfc) {
        enqueueSnackbar("Ya existe un empleado con ese RFC", {
          variant: "warning",
        });
        return false;
      }
      if (existeNss) {
        enqueueSnackbar("Ya existe un empleado con ese NSS", {
          variant: "warning",
        });
        return false;
      }

      if (existeNip) {
        enqueueSnackbar("Ya existe un empleado con ese NIP", {
          variant: "warning",
        });
        return false;
      }

      if (tipoHorario === "turno" && !idTurno) {
        enqueueSnackbar("Debes seleccionar un turno", {
          variant: "warning",
        });
        setTab("trabajo");
        return false;
      }

      if (errorCampos || cargandoCampos) {
        enqueueSnackbar("Espera a que se carguen los campos personalizados antes de guardar.", { variant: "warning" });
        return false;
      }
      const formData = new FormData();

      delete data.nombre_empresa;
      if (demoCompartida) {
        for (const campo of ["descriptor_facial", "descriptores", "url_imagen", "new_pass", "areasAsignadas", "checarGPS", "metodo_chequeo", "enviar_asistencia_automatica", "foto_perfil", "hrs_por_dia", "hrs_de_comida", "cc_vacaciones", "cc_permisos", "solicitar_gps", "lugar_checkin", "lugar_checkout", "checar_gps"]) {
          delete data[campo];
        }
        if (!editar && tipoHorario === "turno") data.id_turno = Number(idTurno);
      }
      if (editar && !rostroNuevo) delete data.descriptor_facial;

      [
        "id_jefe_inmediato",
        "id_autoriza_vacaciones",
        "id_autoriza_permisos",
      ].forEach((campo) => {
        if (data[campo] === "" || data[campo] === "null") {
          data[campo] = null;
        }
      });

      if (!data.new_pass || data.new_pass.trim() === "") {
        delete data.new_pass;
      }

      Object.keys(data).forEach((key) => {
        if (data[key] === null || data[key] === undefined) {
          return false;
        }

        if (Array.isArray(data[key]) || typeof data[key] === "object") {
          formData.append(key, JSON.stringify(data[key]));
        } else {
          formData.append(key, data[key]);
        }
      });

      if (selectedFile) {
        formData.append("file", selectedFile);
      }
      // Rostro nuevo con varias poses (contrato rostro-multi); descriptor_facial sigue yendo con la de frente.
      if (rostroNuevo && Array.isArray(descriptoresRef.current) && descriptoresRef.current.length) {
        formData.append("descriptores", JSON.stringify(descriptoresRef.current));
      }

      const cuerpo = demoCompartida ? data : formData;
      const tipo = demoCompartida ? "application/json" : "multipart/form-data";
      let idEmpleadoFinal = editar ? values.id_empleado : null;

      if (editar) {
        await axios.put(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${values.id_empleado}`,
          cuerpo,
          { headers: { "Content-Type": tipo } },
        );

        idEmpleadoFinal = values.id_empleado;
      } else {
        const responseCrear = await axios.post(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados`,
          cuerpo,
          { headers: { "Content-Type": tipo } },
        );

        idEmpleadoFinal = responseCrear.data?.id;
      }

      if (!idEmpleadoFinal) {
        throw new Error("No se pudo obtener el ID del empleado");
      }

      // CONTACTOS_EMERGENCIA_POST_CREACION
      // El empleado ya existe: un error aquí no debe provocar
      // que el usuario intente crearlo nuevamente.
      if (!demoCompartida && !editar && contactosEmergencia.length > 0) {
        const urlContactos =
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${idEmpleadoFinal}/contactos-emergencia`;

        let guardados = 0;
        let fallidos = 0;

        // Primero los secundarios, al final el principal.
        const ordenados = [...contactosEmergencia].sort(
          (a, b) => Number(a.es_principal) - Number(b.es_principal)
        );

        for (const contacto of ordenados) {
          try {
            await axios.post(urlContactos, contacto);
            guardados++;
          } catch (errorContacto) {
            console.error(
              "Error al guardar contacto de emergencia:",
              errorContacto
            );
            fallidos++;
          }
        }

        if (fallidos > 0) {
          enqueueSnackbar(
            `Empleado creado. Contactos guardados: ${guardados}. Contactos pendientes: ${fallidos}. Puedes agregarlos desde su expediente.`,
            { variant: "warning", autoHideDuration: 10000 }
          );
        }

        setContactosEmergencia([]);
      }

      // En creación, el turno se asigna dentro del mismo POST /empleados
      // para que empleado + turno sean una sola transacción en backend.
      // En edición se conserva el endpoint independiente.
      if (editar && tipoHorario === "turno") {
        await axios.post(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/turnos/${idTurno}/asignar`,
          {
            id_empleado: Number(idEmpleadoFinal),
          },
        );
      } else if (editar) {
        try {
          await axios.delete(
            `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${idEmpleadoFinal}/turno`,
          );
        } catch (errorTurno) {
          if (errorTurno?.response?.status !== 404) {
            throw errorTurno;
          }
        }
      }

      if (editar) {
        enqueueSnackbar("Cambios guardados", {
          variant: "success",
        });

        // Lo guardado es la nueva base: ya no hay cambios pendientes. Se queda en la pestaña donde estaba.
        // (29/11/2026) En página no: «Guardar y ver empleado» navega al detalle y, si aquí se marcara «sin cambios»
        // antes de navegar, la guardia de salida haría back() a la vez y los dos recorridos se pisan (igual que el
        // contrato, FormularioContrato.jsx).
        if (!pagina) {
          setSelectedFile(null);
          setRostroNuevo(false);
          // Lo guardado pasa a ser el «valor original» (base y valores por omisión del formulario).
          form.reset(form.getValues());
          fijarBase();
        }
      } else {
        enqueueSnackbar("Empleado registrado", {
          variant: "success",
        });

        // En página, «Guardar y ver empleado» lleva al detalle (alGuardar); en la lista o la ventana, se cierra.
        if (!pagina) {
          setTab("personal");
          onClose?.();
          setModoFormulario?.(false);
        }
      }

      mutate?.();
      if (pagina) mutarGlobal((clave) => typeof clave === "string" && REFRESCAR.test(clave));
      // El id del empleado guardado (verdadero): «Guardar y ver empleado» lo usa para ir a su detalle.
      return idEmpleadoFinal;
    } catch (error) {
      console.log(error);
      const status = error.response?.status;
      // 409 ROSTRO_PARECIDO: el rostro se parece mucho al de otra persona (mensaje genérico, sin decir a quién).
      const mensaje = esRostroParecido(error)
        ? mensajeRegistro(error)
        : error.response?.data?.error ||
          error.response?.data?.message ||
          "Error desconocido";

      if (status === 403) {
        // En app nativa no mostrar enlace externo de suscripción
        enqueueSnackbar(
          isNativeClient() ? (
            mensaje
          ) : (
            <span>
              {mensaje}{" "}
              <Link href="/panel/mi-suscripcion" className="underline font-semibold">
                Mejorar plan →
              </Link>
            </span>
          ),
          { variant: "warning", autoHideDuration: 6000 },
        );
      } else {
        enqueueSnackbar(mensaje, { variant: "error" });
      }
      return false;
    }
  };

  useEffect(() => {
    if (modoFormulario && nombreInputRef.current && !editar && !soloLectura) {
      const timer = setTimeout(() => {
        nombreInputRef.current?.focus();
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [modoFormulario, editar, soloLectura]);

  // ¿Hay algo que se perdería al salir? Valores del formulario contra la base, más lo que se guarda con la
  // ficha sin vivir en el formulario: foto nueva, rostro capturado con la cámara y, en un empleado nuevo, los contactos de
  // emergencia en borrador. No cuentan: «Continuar desde el celular», firma y PIN, consentimiento del rostro, contactos
  // de un empleado ya guardado, bonos y conceptos de pago (se guardan solos en el servidor).
  const valoresActuales = form.watch();
  // Solo cuenta lo que la persona tocó (y quedó distinto): abrir la ficha nunca marca cambios aunque el
  // sistema acomode datos al cargar (pasaba con datos reales: «no he movido nada y dice cambios sin guardar»).
  const { dirtyFields } = form.formState;
  const hayCambios = !soloLectura && Boolean(base) && hayCambiosPendientes({
    base,
    actual: valoresActuales,
    ignorar: NO_CUENTAN_COMO_CAMBIO,
    extras: [selectedFile, rostroNuevo, !editar && contactosEmergencia.length > 0],
    tocados: dirtyFields,
  });
  // Qué campos cuentan como cambio (se ve al pasar el mouse por «Cambios sin guardar» y ayuda a diagnosticar).
  const cambiados = base ? camposCambiados(base, valoresActuales, NO_CUENTAN_COMO_CAMBIO, dirtyFields) : [];
  const { isSubmitting } = form.formState;
  // «Guardar y salir» usa exactamente lo mismo que el botón Guardar (validación + servidor); true solo si se guardó.
  const guardar = () => new Promise((resolve) => {
    form.handleSubmit(
      async (datos) => resolve(await onValidSubmit(datos)),
      (errores) => { onInvalidSubmit(errores); resolve(false); },
    )().catch(() => resolve(false));
  });
  // La guardia sale solo con `true` (decidirTrasGuardar). Desde el 29/11/2026 onValidSubmit regresa el id del empleado
  // (para «Guardar y ver empleado») y `false` si no se guardó: «Guardar y salir» guardaba pero se quedaba en la ficha.
  const guardarParaSalir = async () => (await guardar()) !== false;
  const confirmarSalida = useGuardiaSalida({ hayCambios, guardar: guardarParaSalir });
  const regresar = () => confirmarSalida(() => {
    setModoFormulario?.(false);
    setTab("personal");
  });
  const botonGuardarActivo = !editar || hayCambios;

  // ——— En página (29/11/2026): «Guardar y ver empleado» y Cancelar ———
  const idEmpleado = values?.id_empleado ?? null;
  const volverA = editar && idEmpleado ? `/panel/empleados/${idEmpleado}` : "/panel/empleados";
  // Mientras hay cambios, la guardia de salida deja una entrada extra en el historial: se REEMPLAZA en lugar de agregar
  // otra encima (lo mismo que el contrato, FormularioContrato.jsx).
  const irTrasGuardar = (ruta) => (window.history.state?.__cambiosPendientes ? router.replace(ruta) : router.push(ruta));
  const alGuardar = async () => {
    if (isSubmitting) return;
    // El foco al primer dato con error se prepara AL INICIO (INC-012).
    enfocarRef.current = prepararFocoCampo();
    if (editar && !hayCambios) {
      enqueueSnackbar("No cambiaste ningún dato.", { variant: "info" });
      irTrasGuardar(volverA);
      return;
    }
    const id = await guardar();
    if (id) irTrasGuardar(`/panel/empleados/${id}`);
  };
  const cancelar = () => confirmarSalida(({ reemplazar }) => (reemplazar ? router.replace(volverA) : router.push(volverA)), { navega: true });

  const { data, isLoading, error } = useSWR(
    !demoCompartida && dataUser?.id_usuario ? `/users/${dataUser.id_usuario}` : null,
    fetcherWithToken,
    swr_config,
  );

  const nombreFicha = [valoresActuales.nombre, valoresActuales.apellido_paterno, valoresActuales.apellido_materno]
    .map((v) => String(v ?? "").trim()).filter(Boolean).join(" ") || (editar || soloLectura ? "Empleado" : "Nuevo empleado");
  // Empresa de la credencial: la que trae la ficha o, si no, la del usuario de RH con esa empresa.
  const nombreEmpresa = (dataUser?.empresas_detalle || []).find((e) => String(e.id_empresa) === String(valoresActuales.id_empresa))?.nombre
    || dataUser?.empresa?.nombre_empresa || "";

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 h-100">
        <Icon icon="line-md:loading-loop" width="40" height="40" />
        <p>Cargando...</p>
      </div>
    );
  }

  if (error) return <ErrorPage message={error?.message} />;

  // Los campos personalizados siguen guardados con su pestaña original (personales, laborales, jornada…): cada sección
  // los pinta con su clave aunque viva dentro de otra pestaña, así no se mueve ningún dato.
  const renderCamposDe = (pestana) => function camposDePestana(despuesDe, agrupar = false) {
    return <CamposEmpleado form={form} campos={camposConfigurados} soloLectura={soloLectura} pestana={pestana} despuesDe={despuesDe} agrupar={agrupar} />;
  };
  // La pestaña Documentos se queda montada aunque se vea otra: sus campos van siempre con la clave «documentos».
  const renderCampos = renderCamposDe("documentos");

  const conDocumentos = !demoCompartida && Boolean(values?.id_empleado || camposConfigurados.some((c) => c.activo && c.formulario && c.pestana === "documentos"));
  const pestanas = PESTANAS_FICHA.filter((p) => (p.clave !== "documentos" || conDocumentos) && (!demoCompartida || p.clave !== "checador")).map((p) => ({ ...p, icono: ICONOS_PESTANA[p.clave] }));
  const { errors } = form.formState;
  const erroresPestana = erroresPorPestana(errors, camposConfigurados);
  const totalErrores = Object.values(erroresPestana).reduce((a, n) => a + n, 0);

  const foto = (
    <ImageUpload
      imagePreview={imagePreview}
      setImagePreview={setImagePreview}
      setSelectedFile={setSelectedFile}
      soloLectura={soloLectura}
      iniciales={iniciales(valoresActuales)}
    />
  );

  // Cada pestaña se monta la primera vez que se abre y luego solo se oculta (hidden): lo capturado no se pierde.
  const panel = (clave, contenido) => (visitadas.has(clave) ? (
    <div key={clave} id={`panel-ficha-${clave}`} role="tabpanel" aria-labelledby={`pestana-ficha-${clave}`} hidden={tab !== clave}
      data-panel-ficha={clave} className="flex min-w-0 flex-col gap-6">
      {contenido}
    </div>
  ) : null);
  const paneles = (
    <>
      {panel("personal", (
        <>
          <TabPersonales renderCampos={renderCamposDe("personales")} form={form} soloLectura={soloLectura} foto={pagina && !demoCompartida ? foto : null} />
          {!demoCompartida && <TabContactosEmergencia
            renderCampos={renderCamposDe("emergencia")}
            empleadoId={values?.id_empleado}
            soloLectura={soloLectura}
            borradores={contactosEmergencia}
            setBorradores={setContactosEmergencia}
          />}
        </>
      ))}
      {panel("trabajo", (
        <>
          <BajaEmpleadoInfo empleado={values} />
          <TabLaborales seccion="trabajo" renderCampos={renderCamposDe("laborales")} form={form} soloLectura={soloLectura} dataUser={dataUser} sincronizarCampo={sincronizarCampo} />
          <TabJornada renderCampos={renderCamposDe("jornada")} form={form} soloLectura={soloLectura} empleadoId={values?.id_empleado} sincronizarCampo={sincronizarCampo} />
        </>
      ))}
      {!demoCompartida && panel("checador", (
        <>
          <TabLaborales seccion="checador" renderCampos={renderCamposDe("laborales")} form={form} soloLectura={soloLectura} dataUser={dataUser} sincronizarCampo={sincronizarCampo}
            cambiarContrasena={values?.id_empleado && !soloLectura ? <CambiarContrasenaEmpleado empleado={values} conTexto /> : null} />
          <TabReconocimiento
            renderCampos={renderCamposDe("reconocimiento")}
            form={form}
            soloLectura={soloLectura}
            active={tab === "checador"}
            setDescriptor={(descriptor, descriptores = null) => {
              setRostroNuevo(true);
              descriptoresRef.current = descriptores;
              form.setValue("descriptor_facial", descriptor);
            }}
          />
        </>
      ))}
      {panel("pago", (
        <>
          <TabNomina renderCampos={renderCamposDe("nomina")} form={form} soloLectura={soloLectura} empleadoId={values?.id_empleado} />
          <TabCuentasBancarias renderCampos={renderCamposDe("cuentas")} form={form} soloLectura={soloLectura} />
        </>
      ))}
      {conDocumentos ? panel("documentos", values?.id_empleado ? (
        <PanelEmpleadoDocumentos
          renderCampos={renderCampos}
          idEmpleado={values.id_empleado}
          idEmpresa={values.id_empresa}
        />
      ) : ["inicio", "encabezado", "filtros", "documentos", "fin"].map((posicion) => <Fragment key={posicion}>{renderCampos(posicion, true)}</Fragment>)) : null}
      {errorCampos && <p role="alert" className="text-[13px] text-red-600">No se pudieron cargar los campos personalizados.</p>}
      {cargandoCampos && <p className="text-[13px] text-slate-500">Cargando campos personalizados…</p>}
    </>
  );

  // Aviso de lo que falta, con un botón a cada pestaña con errores (como el contrato con sus secciones).
  const avisoErrores = totalErrores ? (
    <div role="alert" data-errores-ficha
      className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-900 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-4">
      <p className="m-0 font-semibold">Faltan o hay que corregir {datos(totalErrores)}:</p>
      <div className="flex flex-wrap gap-2">
        {pestanas.filter((p) => erroresPestana[p.clave]).map((p) => (
          <Button key={p.clave} type="button" variant="destructive-outline" data-ir-pestana={p.clave} onClick={() => setTab(p.clave)}>
            {p.texto} ({erroresPestana[p.clave]})
          </Button>
        ))}
      </div>
    </div>
  ) : null;

  const alta = (
    <VentanaAltaCatalogoEmpleado
      alta={altaCatalogo}
      contexto={{ idEmpresa: valoresActuales.id_empresa, idSucursal: valoresActuales.sucursal }}
      empresa={nombreEmpresa}
      alCerrar={() => setAltaCatalogo(null)}
      alCreado={(tipo, nombre) => {
        mutarGlobal((clave) => Array.isArray(clave) && clave[0] === "ficha-catalogo" && clave[1] === tipo);
        if (altaCatalogo?.campo) form.setValue(altaCatalogo.campo, nombre, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
      }}
    />
  );
  const formulario = (
    <form
      id="formulario-empleado"
      onSubmit={pagina ? (e) => { e.preventDefault(); alGuardar(); } : form.handleSubmit(onValidSubmit, onInvalidSubmit)}
      className="flex min-w-0 flex-col gap-6"
    >
      {paneles}
    </form>
  );

  if (pagina) {
    const estadoBarra = soloLectura ? null : totalErrores ? (
      <span className="font-semibold text-red-600" data-estado-barra="errores">Faltan o hay que corregir {datos(totalErrores)}</span>
    ) : hayCambios ? (
      <span className="font-semibold text-amber-700" data-sin-guardar data-estado-barra="sin-guardar">Tienes cambios sin guardar</span>
    ) : (
      <span data-estado-barra="listo" className="max-sm:hidden">{editar ? "Sin cambios" : "Llena los datos y guarda"}</span>
    );
    return (
      <Form {...form}>
        <VarianteControl.Provider value="linea">
          <AltaCatalogoContexto.Provider value={soloLectura ? null : setAltaCatalogo}>
            <PaginaFormulario
              data-vista="formulario-empleado"
              data-modo={editar ? "editar" : "nuevo"}
              data-formulario-grande
              ancho="completo"
              encabezado={(
                // (01/12/2026, estándar de editar; docs/estandar-editar.md) «← Empleados / Nombre» y título «Editar empleado».
                <EncabezadoFormulario
                  volver={{ href: "/panel/empleados", texto: "Empleados" }}
                  migas={editar ? <Link href={volverA} className="hover:text-[#2563eb] hover:underline" data-volver-ficha>{nombreFicha}</Link> : "Nuevo"}
                  titulo={editar ? "Editar empleado" : "Empleado nuevo"}
                  estado={editar && values?.estado ? { tono: tonoEstadoEmpleado(values.estado), texto: values.estado } : null}
                  subtitulo={editar
                    ? lineaSubtitulo({ puesto: valoresActuales.puesto, area: valoresActuales.departamento, numero: numeroEmpleado(valoresActuales), fechaIngreso: valoresActuales.fecha_ingreso })
                    : "Llena cada pestaña y guarda: al guardar te lleva a su ficha. Lo que falte se marca en rojo."}
                  acciones={editar && values ? (
                    // «Sin cambios / Tienes cambios sin guardar» va en la barra de abajo, junto a Guardar.
                    <BotonCredencial empleado={{ ...values, ...valoresActuales }} empresa={values.nombre_empresa || nombreEmpresa} foto={imagePreview} hayCambios={hayCambios} />
                  ) : null}
                />
              )}
              barra={(
                <BarraFijaFicha>
                <BarraAccionesFormulario
                  etiqueta="Guardar o cancelar"
                  enRenglon
                  aviso={estadoBarra}
                  principal={soloLectura
                    ? { clave: "volver", texto: "Volver al empleado", onClick: () => router.push(volverA) }
                    : { clave: "guardar", etiqueta: "Guardar y ver empleado", texto: <span>Guardar<span className="max-sm:hidden"> y ver empleado</span></span>, onClick: alGuardar, cargando: isSubmitting }}
                  cancelar={soloLectura ? null : { onClick: cancelar, deshabilitado: isSubmitting }}
                />
                </BarraFijaFicha>
              )}
            >
              {avisoErrores}
              <PestanasFicha pestanas={pestanas} actual={tab} errores={erroresPestana} alElegir={setTab} />
              {formulario}
            </PaginaFormulario>
            {alta}
          </AltaCatalogoContexto.Provider>
        </VarianteControl.Provider>
      </Form>
    );
  }

  return (
    <Form {...form}>
      <VarianteControl.Provider value="linea">
      <AltaCatalogoContexto.Provider value={soloLectura ? null : setAltaCatalogo}>
      {/* Contenedor principal: columna fija en mobile, flujo normal en desktop.
          data-formulario-grande (28/11/2026, docs/sistema-diseno.md): los campos toman el tamaño del sistema de diseño
          desde globals.css, sin cambiar la lógica de las pestañas. (29/11/2026) Campos «en línea» y pestañas ADAMIA,
          igual que en la página. (01/12/2026, estándar de editar) Mismas medidas que la página: TOKENS_ESTANDAR (13 px,
          campos y botones de 36 px) y campos en caja. */}
      <div data-vista="ficha-empleado" data-formulario-grande className={`flex flex-col text-[13px] text-slate-900 sm:block sm:h-auto ${TOKENS_ESTANDAR} ${SHADCN_ESTANDAR} ${enVentana ? "h-full" : "h-[calc(100dvh-3.5rem)]"}`}>
        {/* ── Encabezado compacto (una sola franja): regresar, foto, nombre y estado, datos clave, credencial, guardar ── */}
        <EncabezadoFicha
          textoRegresar={textoRegresar}
          onRegresar={regresar}
          foto={demoCompartida ? null : foto}
          nombre={nombreFicha}
          estado={(editar || soloLectura) ? values?.estado : null}
          subtitulo={lineaSubtitulo({
            puesto: valoresActuales.puesto,
            area: valoresActuales.departamento,
            numero: numeroEmpleado(valoresActuales),
            fechaIngreso: valoresActuales.fecha_ingreso,
          })}
          credencial={!demoCompartida && (soloLectura || editar) && values ? (
            <BotonCredencial
              empleado={{ ...values, ...valoresActuales }}
              empresa={values.nombre_empresa || nombreEmpresa}
              foto={imagePreview}
              hayCambios={hayCambios}
            />
          ) : null}
          estadoCambios={editar && !soloLectura ? <EstadoCambios hayCambios={hayCambios} campos={cambiados} /> : null}
          guardar={soloLectura ? null : (
            <Button
              type="submit"
              form="formulario-empleado"
              data-boton-guardar
              disabled={!botonGuardarActivo || isSubmitting}
            >
              {isSubmitting ? "Guardando…" : editar ? "Guardar" : "Registrar"}
            </Button>
          )}
        />

        {/* ── Área scrolleable ── */}
        <div className="flex-1 overflow-y-auto sm:overflow-visible">
          <div className="flex min-w-0 flex-col gap-4 p-3 sm:p-0">
            {avisoErrores}
            <PestanasFicha pestanas={pestanas} actual={tab} errores={erroresPestana} alElegir={setTab} className="bg-white" />
            {formulario}
          </div>
        </div>

        {/* ── Barra de acción mobile (fija abajo): el principal a todo lo ancho, 56 px (sistema de diseño) ── */}
        <div className="sm:hidden shrink-0 bg-white border-t border-borde px-4 pt-3 pb-5">
          {soloLectura ? (
            <p className="text-center text-cuerpo text-texto-secundario py-1">
              Vista de solo lectura
            </p>
          ) : (
            <Button
              type="submit"
              size="lg"
              form="formulario-empleado"
              data-boton-guardar
              disabled={!botonGuardarActivo || isSubmitting}
              className="w-full"
            >
              {isSubmitting ? "Guardando…" : editar ? "Guardar" : "Registrar empleado"}
            </Button>
          )}
        </div>
      </div>
      {alta}
      </AltaCatalogoContexto.Provider>
      </VarianteControl.Provider>
    </Form>
  );
}
