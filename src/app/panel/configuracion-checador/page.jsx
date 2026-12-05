"use client";

/**
 * page.jsx — Configuración del Reloj Checador
 *
 * Permite a cada empresa configurar las reglas básicas de sus registros de
 * entradas y salidas:
 *   • Tolerancia de entrada  → minutos de gracia antes de marcar llegada tarde
 *   • Tolerancia de salida   → minutos de gracia antes de considerar salida anticipada
 *   • Jornada mínima         → horas mínimas para considerar jornada completa
 *
 * Consume:
 *   GET  /checador/config-checador?empresa=:id
 *   PUT  /checador/config-checador?empresa=:id
 *   POST /checador/config-checador/aplicar-historico?empresa=:id
 */

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import axios from "@/lib/axios";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { History, TriangleAlert } from "lucide-react";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { BarraAccionesFormulario, CampoFormulario, EstiloCampos, SeccionFormulario, estandarFormulario } from "@/components/formulario";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";

// (01/12/2026, homologación: docs/homologacion.md y docs/estandar-editar.md) Antes: encabezado propio, ancho de 672 px y
// una tarjeta gris por regla. Ahora: EncabezadoPagina, a todo el ancho, las tres reglas como campos del estándar (36 px,
// 13 px) en una sección plana, los avisos en AvisoFicha y «Guardar configuración» en la barra pegada abajo. «Aplicar a
// datos históricos» sigue con su ventana de confirmación. Mismas llamadas y mismas validaciones.
// (01/12/2026, homologación parte 4, versión A) Campos «en línea» (etiqueta negra en negritas arriba, solo línea abajo) y la
// barra de guardar justo después del último campo (antes quedaba hasta abajo, después de «Aplicar a datos históricos»).
const MEDIDAS = `${estandarFormulario.TOKENS_ESTANDAR} ${estandarFormulario.SHADCN_ESTANDAR}`;
const ID_FORM = "form-config-checador";

/* ─────────────────────────────────────────────
   Schema de validación con Zod
───────────────────────────────────────────── */
const schema = z.object({
  tolerancia_entrada_min: z.coerce
    .number({ error: (iss) => (iss.input === undefined ? undefined : "Debe ser un número") })
    .int("Debe ser un número entero")
    .min(0, "El valor mínimo es 0")
    .max(120, "El valor máximo es 120 minutos"),
  tolerancia_salida_min: z.coerce
    .number({ error: (iss) => (iss.input === undefined ? undefined : "Debe ser un número") })
    .int("Debe ser un número entero")
    .min(0, "El valor mínimo es 0")
    .max(120, "El valor máximo es 120 minutos"),
  jornada_minima_horas: z.coerce
    .number({ error: (iss) => (iss.input === undefined ? undefined : "Debe ser un número") })
    .min(0, "El valor mínimo es 0")
    .max(24, "El valor máximo es 24 horas"),
});

/* ─────────────────────────────────────────────
   Componente auxiliar: el campo de cada regla (etiqueta, campo con su unidad y la explicación debajo)
───────────────────────────────────────────── */
function Regla({ id, titulo, descripcion, unidad, error, children }) {
  return (
    // md:[&>label]: las tres etiquetas miden dos renglones en la grilla de 3, así los campos quedan a la misma altura.
    <CampoFormulario id={id} etiqueta={titulo} ayuda={descripcion} error={error} className="md:[&>label]:min-h-[2.7em]">
      {(p) => (
        <div className="flex items-center gap-2">
          {children(p)}
          <span className="shrink-0 text-slate-500">{unidad}</span>
        </div>
      )}
    </CampoFormulario>
  );
}

/* ─────────────────────────────────────────────
   Página principal
───────────────────────────────────────────── */
export default function ConfiguracionChecadorPage() {
  const { dataUser } = useAuth();
  const [idEmpresa, setIdEmpresa] = useState("");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [alerta, setAlerta] = useState(null);

  // Estado de la acción "Aplicar a datos históricos"
  const [aplicando, setAplicando] = useState(false);
  const [resultadoAplicacion, setResultadoAplicacion] = useState(null);
  const [confirmarHistorico, setConfirmarHistorico] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      tolerancia_entrada_min: 0,
      tolerancia_salida_min: 0,
      jornada_minima_horas: 0,
    },
  });

  useEffect(() => {
    const empresas = dataUser?.empresas_detalle || [];

    if (empresas.length === 0) {
      setIdEmpresa("");
      setCargando(false);
      return;
    }

    setIdEmpresa((actual) => {
      const sigueAutorizada = empresas.some(
        (empresa) => String(empresa.id_empresa) === String(actual),
      );

      return sigueAutorizada
        ? actual
        : String(empresas[0].id_empresa);
    });
  }, [dataUser]);

  /* Cargar configuración de la empresa seleccionada */
  useEffect(() => {
    if (!idEmpresa) return;

    setCargando(true);
    setAlerta(null);
    setResultadoAplicacion(null);

    const cargar = async () => {
      try {
        const { data } = await axios.get(
          `/checador/config-checador?empresa=${idEmpresa}`,
        );
        reset({
          tolerancia_entrada_min: data.tolerancia_entrada_min ?? 0,
          tolerancia_salida_min: data.tolerancia_salida_min ?? 0,
          jornada_minima_horas: data.jornada_minima_horas ?? 0,
        });
      } catch {
        setAlerta({
          tipo: "error",
          mensaje: "No se pudo cargar la configuración.",
        });
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [idEmpresa, reset]);

  /* Guardar configuración directamente (sin modificar datos históricos) */
  const onSubmit = async (valores) => {
    if (!idEmpresa) return;
    setGuardando(true);
    setAlerta(null);

    try {
      await axios.put(
        `/checador/config-checador?empresa=${idEmpresa}`,
        valores,
      );
      reset(valores);
      setAlerta({
        tipo: "exito",
        mensaje: "Configuración guardada correctamente.",
      });
    } catch {
      setAlerta({
        tipo: "error",
        mensaje: "Error al guardar la configuración.",
      });
    } finally {
      setGuardando(false);
    }
  };

  /**
   * Llama al endpoint POST /aplicar-historico para re-clasificar
   * registros históricos de asistencias con la tolerancia guardada.
   * Se invoca desde el AlertDialog de confirmación.
   */
  const ejecutarAplicarHistorico = async () => {
    if (!idEmpresa) return;
    setAplicando(true);
    setResultadoAplicacion(null);
    setAlerta(null);

    try {
      const { data } = await axios.post(
        `/checador/config-checador/aplicar-historico?empresa=${idEmpresa}`,
      );
      setResultadoAplicacion(data);
    } catch {
      setAlerta({
        tipo: "error",
        mensaje: "Error al aplicar la configuración a los datos históricos.",
      });
    } finally {
      setAplicando(false);
    }
  };

  /* ── UI de carga ── */
  if (cargando) {
    return (
      <div className="space-y-4 p-1">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  const numero = (campo, extra) => function CampoNumero(p) {
    return <Input {...p} type="number" {...extra} className={`${p.className} max-w-40 shadow-none focus-visible:ring-0`} {...register(campo)} />;
  };

  return (
    <div className={`space-y-5 p-1 text-[13px] text-slate-900 ${MEDIDAS}`} data-vista="configuracion-checador">
      <EncabezadoPagina
        titulo="Configuración del Checador"
        subtitulo="Reglas de tolerancia y jornada para los registros de entrada y salida"
        acciones={dataUser?.empresas_detalle?.length > 1 ? (
          <div className="flex items-center gap-2">
            <label htmlFor="empresa-checador" className="text-[13px] text-slate-500">Empresa</label>
            <Select value={String(idEmpresa)} onValueChange={(value) => setIdEmpresa(value)}>
              <SelectTrigger id="empresa-checador" className="h-9 w-64 rounded-xl border-slate-200 text-[13px] font-medium">
                <SelectValue placeholder="Selecciona una empresa" />
              </SelectTrigger>
              <SelectContent>
                {dataUser.empresas_detalle.map((empresa) => (
                  <SelectItem key={String(empresa.id_empresa)} value={String(empresa.id_empresa)}>
                    {empresa.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      />

      {/* Alerta de resultado */}
      {alerta ? (
        alerta.tipo === "exito"
          ? <p role="status" className="m-0 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 font-medium text-green-800">{alerta.mensaje}</p>
          : <AvisoFicha tono="error">{alerta.mensaje}</AvisoFicha>
      ) : null}

      {/* Formulario */}
      <EstiloCampos variante="linea">
      <form id={ID_FORM} onSubmit={handleSubmit(onSubmit)}>
        <SeccionFormulario titulo="Reglas de tolerancia y jornada" descripcion="Se aplican a los registros de entrada y salida de esta empresa." columnas={3}>
          <Regla id="tolerancia_entrada_min" titulo="Tolerancia de entrada (0 = sin tolerancia)" unidad="min"
            error={errors.tolerancia_entrada_min?.message}
            descripcion="Minutos de gracia después del horario programado antes de que una llegada se considere tarde. Ejemplo: 10 minutos = si el horario es 09:00 y llega a las 09:08, no se marca como tardanza.">
            {numero("tolerancia_entrada_min", { min: 0, max: 120, step: 1 })}
          </Regla>
          <Regla id="tolerancia_salida_min" titulo="Tolerancia de salida (0 = sin tolerancia)" unidad="min"
            error={errors.tolerancia_salida_min?.message}
            descripcion="Minutos de gracia antes del horario de salida programado. Ejemplo: 5 minutos = si el horario de salida es 18:00, salir a las 17:57 no se marca como salida anticipada.">
            {numero("tolerancia_salida_min", { min: 0, max: 120, step: 1 })}
          </Regla>
          <Regla id="jornada_minima_horas" titulo="Jornada mínima para jornada completa (0 = desactivado)" unidad="hrs"
            error={errors.jornada_minima_horas?.message}
            descripcion="Horas que debe tener un registro de entrada/salida para contarse como jornada completa en el panel de estadísticas. Ejemplo: 7.5 horas. Usa 0 para desactivar este criterio.">
            {numero("jornada_minima_horas", { min: 0, max: 24, step: 0.5 })}
          </Regla>
        </SeccionFormulario>
      </form>
      </EstiloCampos>

      <BarraAccionesFormulario className="px-1 lg:px-1"
        aviso={isDirty ? <span className="font-medium text-amber-700">Tienes cambios sin guardar</span> : null}
        principal={{ texto: guardando ? "Guardando..." : "Guardar configuración", type: "submit", form: ID_FORM, cargando: guardando, deshabilitado: !isDirty, clave: "guardar" }} />

      {/* ── Sección: Aplicar reglas a datos históricos ── */}
      <SeccionFicha titulo="Aplicar reglas a datos históricos"
        subtitulo="Reclasifica los registros de asistencia pasados de esta empresa usando la tolerancia de entrada guardada actualmente.">
        <div className="grid gap-3">
          <AvisoFicha>
            Solo modifica registros del tipo &quot;Asistencia&quot; o &quot;Retardo&quot; que tengan horario programado. Esta acción es irreversible.
          </AvisoFicha>

          {/* Resultado de la última aplicación */}
          {resultadoAplicacion !== null && (
            <p role="status" className="m-0 font-medium text-green-700">
              Se actualizaron{" "}
              <span className="font-semibold">
                {resultadoAplicacion.registros_actualizados.toLocaleString()}
              </span>{" "}
              registro
              {resultadoAplicacion.registros_actualizados !== 1 ? "s" : ""} de
              asistencia.
            </p>
          )}

          <BotonTexto Icono={History} className="w-fit" disabled={aplicando} onClick={() => setConfirmarHistorico(true)}>
            {aplicando ? "Aplicando..." : "Aplicar a datos históricos"}
          </BotonTexto>
        </div>
      </SeccionFicha>

      {/* Confirmación (01/12/2026, parte 4: ventana del estándar; botón azul porque no borra ni da de baja) */}
      <AlertDialog open={confirmarHistorico} onOpenChange={setConfirmarHistorico}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <TriangleAlert className="h-5 w-5 text-amber-500" />
              ¿Aplicar a datos históricos?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-left">
              <span className="block">
                Esta acción recorrerá todos los registros de{" "}
                <strong>asistencias pasadas</strong> de la empresa y los
                reclasificará como &quot;Asistencia&quot; o &quot;Retardo&quot; según la
                tolerancia de entrada configurada actualmente.
              </span>
              <span className="block text-red-600 font-medium">
                Esta operación modifica registros existentes y no se puede
                deshacer.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={ejecutarAplicarHistorico}
            >
              Sí, aplicar ahora
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
