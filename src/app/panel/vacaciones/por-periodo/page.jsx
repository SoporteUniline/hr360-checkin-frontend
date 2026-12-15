"use client";

/**
 * Página: Vacaciones por periodo (CRUD con confirmación)
 * - Lista periodos por empresa (join empleados)
 * - Crear/Editar en modal; confirmar antes de guardar cambios
 * - Eliminar con AlertDialog de confirmación
 *
 * Backend:
 * - GET    /api/checador/vacaciones-periodo?id_empresa=:id
 * - POST   /api/checador/vacaciones-periodo
 * - PUT    /api/checador/vacaciones-periodo/:id
 * - DELETE /api/checador/vacaciones-periodo/:id
 */

import { cargarListadoEmpleados } from "@/lib/fetcher";
import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { useAuth } from "@/context/AuthContext";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_FILTRO, BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA,
  FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

// Select nativo con la misma forma que SELECT_FILTRO (36 px, 13 px).
const SELECT_NATIVO = "h-9 min-w-[170px] cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700 outline-none focus:border-blue-300";
import { useSnackbar } from "notistack";
import axiosWithBase from "@/lib/axios";
import AccesosRapidos from "@/components/AccesosRapidos";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import Cookies from "js-cookie";
import styles from "../vacaciones-theme.module.css";
import {
  AlertTriangle,
  CalendarDays,
  Plus,
  RotateCcw,
  Save,
  Search,
} from "lucide-react";
import { calculosLftApi } from "@/lib/calculosLftApi";
import { diasVacacionesPeriodo } from "@/lib/calculos/calculosLft.mjs";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

export default function VacacionesPorPeriodoPage() {
  const { dataUser } = useAuth();
  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaActiva =
    unidadActiva === "all"
      ? "all"
      : String(unidadById[unidadActiva]?.id_empresa || "all");
  const [empresaEnModal, setEmpresaEnModal] = useState("");
  const { enqueueSnackbar } = useSnackbar();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);

  // Filtros rápidos de la tabla
  const [filtroColaborador, setFiltroColaborador] = useState("");
  const [filtroDepartamento, setFiltroDepartamento] = useState("all");
  const [filtroEstado, setFiltroEstado] = useState("all");
  const [filtroAnio, setFiltroAnio] = useState("all");
  const [soloRevision, setSoloRevision] = useState(false);

  const requiereRevision = (row, allRows = rows) => {
    const inicio = row?.fecha_inicio ? dayjs(String(row.fecha_inicio).slice(0, 10)) : null;
    const fin = row?.fecha_fin ? dayjs(String(row.fecha_fin).slice(0, 10)) : null;

    if (!inicio?.isValid?.() || !fin?.isValid?.()) return true;
    if (inicio.isAfter(fin, "day")) return true;
    if (Number(row?.dias || 0) <= 0) return true;
    if (Number(row?.anios || 0) < 0) return true;

    // Un periodo activo cuya fecha final ya pasó requiere atención.
    if (
      String(row?.estado || "").toLowerCase() === "activa" &&
      fin.isBefore(dayjs().startOf("day"), "day")
    ) {
      return true;
    }

    // Detectar periodos superpuestos para el mismo colaborador.
    return allRows.some((other) => {
      if (!other || String(other.id) === String(row.id)) return false;
      if (String(other.id_empleado) !== String(row.id_empleado)) return false;

      const otherInicio = other.fecha_inicio
        ? dayjs(String(other.fecha_inicio).slice(0, 10))
        : null;
      const otherFin = other.fecha_fin
        ? dayjs(String(other.fecha_fin).slice(0, 10))
        : null;

      if (!otherInicio?.isValid?.() || !otherFin?.isValid?.()) return false;

      return (
        !inicio.isAfter(otherFin, "day") &&
        !fin.isBefore(otherInicio, "day")
      );
    });
  };

  const departamentosFiltro = useMemo(
    () =>
      Array.from(
        new Set(rows.map((r) => r?.departamento).filter(Boolean)),
      ).sort((a, b) => a.localeCompare(b, "es")),
    [rows],
  );

  const aniosFiltro = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .map((r) => Number(r?.anios))
            .filter((n) => Number.isFinite(n)),
        ),
      ).sort((a, b) => a - b),
    [rows],
  );

  const rowsFiltradas = useMemo(() => {
    const q = filtroColaborador.trim().toLowerCase();

    return rows.filter((r) => {
      const nombre = `${r.nombre || ""} ${r.apellido_paterno || ""} ${
        r.apellido_materno || ""
      }`
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (q && !nombre.includes(q)) return false;
      if (
        filtroDepartamento !== "all" &&
        String(r.departamento || "") !== filtroDepartamento
      ) {
        return false;
      }
      if (
        filtroEstado !== "all" &&
        String(r.estado || "") !== filtroEstado
      ) {
        return false;
      }
      if (
        filtroAnio !== "all" &&
        String(r.anios) !== String(filtroAnio)
      ) {
        return false;
      }
      if (soloRevision && !requiereRevision(r, rows)) return false;

      return true;
    });
  }, [
    rows,
    filtroColaborador,
    filtroDepartamento,
    filtroEstado,
    filtroAnio,
    soloRevision,
  ]);

  const resumenPeriodos = useMemo(
    () => ({
      total: rows.length,
      activas: rows.filter((r) => r.estado === "Activa").length,
      vencidas: rows.filter((r) => r.estado === "Vencida").length,
      revision: rows.filter((r) => requiereRevision(r, rows)).length,
    }),
    [rows],
  );

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const total = rowsFiltradas.length;
  const pageRows = useMemo(() => {
    const start = (page - 1) * limit;
    return rowsFiltradas.slice(start, start + limit);
  }, [rowsFiltradas, page, limit]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [deleteRow, setDeleteRow] = useState(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  const [form, setForm] = useState({
    id_empleado: "",
    fecha_inicio: "",
    fecha_fin: "",
    anios: "",
    dias: "",
    estado: "Activa",
  });

  // Catálogo de empleados para buscador (mismo formato que "Nuevo permiso")
  const [empleados, setEmpleados] = useState([]); // [{id, nombre}]
  const [busquedaEmp, setBusquedaEmp] = useState("");
  // Reglas de Vacaciones por ley para calcular días según años
  const [vacLey, setVacLey] = useState([]); // [{anios, dias, ...}]
  // (27/11/2026) Tabla de la LFT (art. 76, 2023) que manda el servidor: si la regla de la empresa falta o da menos,
  // se proponen los días de ley, igual que al cargar periodos automáticamente.
  const [tablaLey, setTablaLey] = useState([]);
  useEffect(() => {
    let vivo = true;
    calculosLftApi
      .vacacionesLey({})
      .then((r) => vivo && setTablaLey(Array.isArray(r?.tabla) ? r.tabla : []))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  const [warningLey, setWarningLey] = useState(""); // mensaje si no existe la regla

  const fetchRows = async () => {
    setLoading(true);
    try {
      const token = Cookies.get("token");
      const res = await axiosWithBase.get("/checador/vacaciones-periodo", {
        params: { empresaActiva },
        headers: { Authorization: `Bearer ${token}` },
      });
      setRows(res.data || []);
    } catch (e) {
      setError(e.response?.data?.error || "Error al cargar datos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, [empresaActiva]);

  useEffect(() => {
    setPage(1);
  }, [
    filtroColaborador,
    filtroDepartamento,
    filtroEstado,
    filtroAnio,
    soloRevision,
  ]);

  const limpiarFiltrosTabla = () => {
    setFiltroColaborador("");
    setFiltroDepartamento("all");
    setFiltroEstado("all");
    setFiltroAnio("all");
    setSoloRevision(false);
    setPage(1);
  };

  // Formatear fecha a dd/mm/yyyy
  const formatDMY = (iso) => {
    if (!iso) return "";
    const s = String(iso).slice(0, 10); // YYYY-MM-DD
    const [y, m, d] = s.split("-");
    if (!y || !m || !d) return s;
    return `${d}/${m}/${y}`;
  };

  // Cargar empleados cuando se abre el modal de nuevo/editar
  useEffect(() => {
    if (!dialogOpen || !empresaEnModal) return;
    (async () => {
      try {
        const data = await cargarListadoEmpleados(
          `/checador/empleados/activos?empresa=${empresaEnModal}&page=1&limit=1000`,
        );
        const list = Array.isArray(data?.data) ? data.data : [];
        const mapped = list.map((e) => ({
          id: String(e.id_empleado),
          nombre: [e.nombre, e.apellido_paterno, e.apellido_materno]
            .filter(Boolean)
            .join(" "),
          fecha_ingreso: e.fecha_ingreso,
        }));
        setEmpleados(ordenarEmpleados(mapped, (e) => e.nombre)); // A→Z
      } catch {
        setEmpleados([]);
      }
    })();
  }, [dialogOpen, empresaEnModal]);

  // Cargar reglas de Vacaciones por ley al abrir el modal
  useEffect(() => {
    if (!dialogOpen || !empresaEnModal) return;
    (async () => {
      try {
        const res = await axiosWithBase.get(`/checador/vacaciones-ley`, {
          params: { id_empresa: empresaEnModal },
        });
        setVacLey(Array.isArray(res.data) ? res.data : []);
      } catch {
        setVacLey([]);
      }
    })();
  }, [dialogOpen, empresaEnModal]);

  const openCreate = () => {
    setEditRow(null);
    const inicial = empresaActiva === "all" ? "" : empresaActiva;
    setEmpresaEnModal(inicial);
    setEmpleados([]);
    setBusquedaEmp("");
    setForm({
      id_empleado: "",
      fecha_inicio: "",
      fecha_fin: "",
      anios: "",
      dias: "",
      estado: "Activa",
    });
    setDialogOpen(true);
  };

  const openEdit = (r) => {
    setEditRow(r);
    setEmpresaEnModal(r.id_empresa);

    // Buscamos el nombre del empleado para que aparezca en el buscador del modal
    const nombreCompleto = `${r.nombre} ${r.apellido_paterno || ""} ${
      r.apellido_materno || ""
    }`.trim();
    setBusquedaEmp(nombreCompleto);

    setForm({
      id_empleado: String(r.id_empleado),
      fecha_inicio: r.fecha_inicio?.slice(0, 10) || "",
      fecha_fin: r.fecha_fin?.slice(0, 10) || "",
      anios: String(r.anios),
      dias: String(r.dias),
      estado: r.estado || "Activa",
    });

    setWarningLey("");
    setDialogOpen(true);
  };

  // Calcular automáticamente antigüedad, periodo y días según fecha de ingreso
  useEffect(() => {
    if (editRow) return;
    if (!form.id_empleado) return;

    const empleadoSeleccionado = empleados.find(
      (e) => String(e.id) === String(form.id_empleado),
    );

    if (!empleadoSeleccionado?.fecha_ingreso) {
      setWarningLey("El empleado no tiene fecha de ingreso registrada.");
      return;
    }

    const ingreso = dayjs(
      String(empleadoSeleccionado.fecha_ingreso).slice(0, 10),
    ).startOf("day");

    if (!ingreso.isValid()) {
      setWarningLey("La fecha de ingreso del empleado no es válida.");
      return;
    }

    // Antigüedad real del empleado al día de hoy.
    const hoy = dayjs().startOf("day");
    const aniosCumplidos = Math.max(0, hoy.diff(ingreso, "year"));

    if (aniosCumplidos < 1) {
      setForm((f) => ({
        ...f,
        fecha_inicio: "",
        fecha_fin: "",
        anios: "",
        dias: "",
      }));

      setWarningLey("El empleado todavía no cumple un año de antigüedad.");
      return;
    }

    // Generar únicamente el último periodo laboral cumplido.
    // Ejemplo: ingreso 20/06/2022, hoy 14/08/2026
    // => año 4, periodo 20/06/2025 - 20/06/2026.
    const anioPeriodo = aniosCumplidos;

    const fechaInicioCalculada = ingreso
      .add(anioPeriodo - 1, "year")
      .format("YYYY-MM-DD");

    const fechaFinCalculada = ingreso
      .add(anioPeriodo, "year")
      .format("YYYY-MM-DD");

    // Días: el mayor entre la LFT y la regla de la empresa (la del mayor año que no pase de su antigüedad).
    const propuesta = diasVacacionesPeriodo(anioPeriodo, vacLey, tablaLey);

    setForm((f) => ({
      ...f,
      fecha_inicio: fechaInicioCalculada,
      fecha_fin: fechaFinCalculada,
      anios: String(anioPeriodo),
      dias: propuesta.dias ? String(propuesta.dias) : f.dias,
    }));

    setWarningLey(
      propuesta.dias
        ? propuesta.aviso
        : `No existe una regla en "Vacaciones por ley" para ${aniosCumplidos} año(s). Captura los días manualmente.`,
    );
  }, [form.id_empleado, empleados, vacLey, tablaLey, editRow]);

  const proceedSave = async () => {
    const payload = {
      ...form,
      id_empresa: Number(empresaEnModal),
      id_empleado: Number(form.id_empleado),
      anios: Number(form.anios),
      dias: Number(form.dias),
    };
    try {
      const base = `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/vacaciones-periodo`;
      if (editRow) {
        await axiosWithBase.put(`${base}/${editRow.id}`, payload, {
          params: { id_empresa: empresaEnModal },
        });
        enqueueSnackbar("Periodo actualizado correctamente", {
          variant: "success",
        });
      } else {
        await axiosWithBase.post(base, payload);
        enqueueSnackbar("Periodo creado correctamente", { variant: "success" });
      }
      setDialogOpen(false);
      await fetchRows();
    } catch (e) {
      const msg = e?.response?.data?.error || "Error al guardar";
      enqueueSnackbar(msg, { variant: "error" });
    } finally {
      setConfirmSaveOpen(false);
    }
  };

  const handleSave = () => {
    // Validaciones básicas
    if (
      !form.id_empleado ||
      !form.fecha_inicio ||
      !form.fecha_fin ||
      form.anios === "" ||
      form.dias === ""
    ) {
      enqueueSnackbar("Todos los campos son obligatorios", {
        variant: "error",
      });
      return;
    }
    if (new Date(form.fecha_inicio) > new Date(form.fecha_fin)) {
      enqueueSnackbar("La fecha de inicio no puede ser mayor a la fecha fin", {
        variant: "error",
      });
      return;
    }
    if (Number(form.anios) < 0 || Number(form.dias) < 0) {
      enqueueSnackbar("Años y Días deben ser positivos", { variant: "error" });
      return;
    }
    setConfirmSaveOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteRow) return;
    try {
      const base = `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/vacaciones-periodo`;
      await axiosWithBase.delete(`${base}/${deleteRow.id}`, {
        params: { id_empresa: deleteRow.id_empresa },
      });
      enqueueSnackbar("Periodo eliminado correctamente", {
        variant: "success",
      });
      await fetchRows();
    } catch (e) {
      const msg = e?.response?.data?.error || "Error al eliminar";
      enqueueSnackbar(msg, { variant: "error" });
    } finally {
      setDeleteRow(null);
    }
  };

  // Badge por estado del periodo (01/12/2026: etiqueta() estándar con los mismos colores por estado).
  const TONO_ESTADO = { Activa: "exito", Vencida: "error", Usada: "aviso" };
  const EstadoBadge = ({ estado }) => (
    <span className={etiqueta(TONO_ESTADO[estado] ?? "neutro")}>{estado || "—"}</span>
  );

  const nombreCompleto = (r) =>
    `${r.nombre} ${r.apellido_paterno || ""} ${r.apellido_materno || ""}`.trim();

  // (01/12/2026) Homologado (docs/homologacion.md): encabezado con la acción, ResumenFranja en lugar de las
  // pastillas de conteo, una fila de filtros sin tarjeta y TARJETA_TABLA con BarraTabla arriba.
  return (
    <div className={`${styles.vacacionesTheme} space-y-5`}>
      <EncabezadoPagina
        icono={CalendarDays}
        titulo="Vacaciones por periodo"
        subtitulo="Gestiona periodos de vacaciones por empleado."
        acciones={<BotonTexto variante="primario" Icono={Plus} onClick={openCreate}>Nuevo</BotonTexto>}
      />

      <ResumenFranja
        cargando={loading}
        cifra={resumenPeriodos.total}
        etiqueta={<>Periodos de<br />vacaciones</>}
        segmentos={[
          { id: "activas", label: "Activos", n: resumenPeriodos.activas, color: "#22c55e" },
          { id: "vencidas", label: "Vencidos", n: resumenPeriodos.vencidas, color: "#f43f5e" },
          {
            id: "revision",
            label: "Requieren revisión",
            n: resumenPeriodos.revision,
            color: "#f59e0b",
            enBarra: false,
            activo: soloRevision,
            onClick: () => setSoloRevision((v) => !v),
          },
        ]}
      />

      <div className={FILA_FILTROS}>
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} />
          <Input
            value={filtroColaborador}
            onChange={(e) => setFiltroColaborador(e.target.value)}
            placeholder="Buscar colaborador por nombre..."
            className={BUSCADOR_CAMPO}
          />
        </div>

        <select
          aria-label="Unidad de negocio"
          value={unidadActiva}
          onChange={(e) => {
            const val = e.target.value;
            setUnidadActiva(val);
            setPage(1);
          }}
          className={SELECT_NATIVO}
        >
          <option value="all">Todas las unidades de negocio</option>
          {unidadOptions.map((unidad, index) => (
            <option key={`${unidad.value}-${index}`} value={unidad.value}>
              {unidad.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Departamento"
          value={filtroDepartamento}
          onChange={(e) => setFiltroDepartamento(e.target.value)}
          className={SELECT_NATIVO}
        >
          <option value="all">Todos los departamentos</option>
          {departamentosFiltro.map((departamento) => (
            <option key={departamento} value={departamento}>
              {departamento}
            </option>
          ))}
        </select>

        <select
          aria-label="Estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className={SELECT_NATIVO}
        >
          <option value="all">Todos los estados</option>
          <option value="Activa">Activa</option>
          <option value="Vencida">Vencida</option>
          <option value="Usada">Usada</option>
        </select>

        <select
          aria-label="Año"
          value={filtroAnio}
          onChange={(e) => setFiltroAnio(e.target.value)}
          className={SELECT_NATIVO}
        >
          <option value="all">Todos los años</option>
          {aniosFiltro.map((anio) => (
            <option key={anio} value={String(anio)}>
              Año {anio}
            </option>
          ))}
        </select>

        <Button
          type="button"
          variant="outline"
          aria-pressed={soloRevision}
          onClick={() => setSoloRevision((v) => !v)}
          className={`${BOTON_FILTRO} ${soloRevision ? "border-amber-300 text-amber-800" : ""}`}
        >
          <AlertTriangle className="mr-1.5 h-4 w-4" />
          Requiere revisión
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={limpiarFiltrosTabla}
          className={BOTON_LIMPIAR}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" />
          Limpiar
        </Button>
      </div>

      <div className={TARJETA_TABLA}>
        <BarraTabla
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          izquierda={
            <span className="text-[13px] text-slate-500">
              {rowsFiltradas.length === rows.length
                ? `${rows.length} periodos`
                : `${rowsFiltradas.length} de ${rows.length} periodos encontrados`}
            </span>
          }
        />
        {loading ? (
          <div className={SIN_DATOS}>Cargando...</div>
        ) : error ? (
          <div className="py-12 text-center text-sm text-red-500">{error}</div>
        ) : rows.length === 0 ? (
          <div className={SIN_DATOS}>Sin registros</div>
        ) : rowsFiltradas.length === 0 ? (
          <div className="py-12 text-center text-[13px]">
            <Search className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-600">
              No encontramos periodos con estos filtros
            </p>
            <button
              type="button"
              onClick={limpiarFiltrosTabla}
              className="mt-2 font-semibold text-[#2563eb] hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th className={TH_NOMBRE}>Empleado</th>
                  <th className={TH}>Revisión</th>
                  <th className={TH}>Departamento</th>
                  <th className={TH}>Inicio</th>
                  <th className={TH}>Fin</th>
                  <th className={TH}>Años</th>
                  <th className={TH}>Días</th>
                  <th className={TH}>Estado</th>
                  <th className={TH_ACCIONES}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => {
                  const revisar = requiereRevision(r, rows);
                  return (
                    <tr key={r.id} onClick={() => openEdit(r)} className={FILA_CLIC}>
                      <td className={CELDA_NOMBRE}>{nombreCompleto(r)}</td>
                      <td>{revisar ? <span className={etiqueta("aviso")}>Revisar</span> : <span className={VACIO}>—</span>}</td>
                      <td>{r.departamento || <span className={VACIO}>—</span>}</td>
                      <td>{formatDMY(r.fecha_inicio)}</td>
                      <td>{formatDMY(r.fecha_fin)}</td>
                      <td>{r.anios}</td>
                      <td>{r.dias}</td>
                      <td><EstadoBadge estado={r.estado} /></td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila
                          acciones={[
                            { accion: "editar", onClick: () => openEdit(r) },
                            { accion: "eliminar", onClick: () => setDeleteRow(r) },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de alta/edición */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEmpresaEnModal("");
            setEmpleados([]);
            setBusquedaEmp("");
            setEditRow(null);
            setWarningLey("");
          }
        }}
      >
        <DialogContent className="p-0 overflow-hidden max-w-[95vw] sm:max-w-lg">
          <DialogHeader className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <CalendarDays className="size-5 text-white" />
              </span>
              {editRow ? "Editar periodo" : "Nuevo periodo"}
            </DialogTitle>
            <p className="text-sm text-white/80">
              Asigna un periodo y días de vacaciones por empleado.
            </p>
          </DialogHeader>

          <div
            className={`${styles.vacacionesTheme} max-h-[70vh] overflow-y-auto p-5`}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Selector de Empresa dentro del Modal */}
              <div className="md:col-span-2 space-y-2">
                <div className="text-[11px] uppercase text-slate-500 font-bold">
                  Empresa del Periodo
                </div>
                <select
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                  value={empresaEnModal}
                  onChange={(e) => {
                    setEmpresaEnModal(e.target.value);
                    setForm((f) => ({ ...f, id_empleado: "" }));
                    setBusquedaEmp("");
                    setEmpleados([]);
                  }}
                >
                  <option value="">-- Selecciona una empresa --</option>
                  {dataUser?.empresas_detalle?.map((emp) => (
                    <option key={emp.id_empresa} value={emp.id_empresa}>
                      {emp.nombre}
                    </option>
                  ))}
                </select>
              </div>
              {/* Buscador de empleado (mismo formato que 'Nuevo permiso') */}
              <div className="md:col-span-2 space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  Empleado
                </Label>
                <Input
                  placeholder={
                    empresaEnModal
                      ? "Buscar por nombre…"
                      : "Selecciona empresa primero"
                  }
                  disabled={!empresaEnModal}
                  value={busquedaEmp}
                  onChange={(e) => setBusquedaEmp(e.target.value)}
                  className="bg-white"
                />
                {/* Limitar a 3 elementos visibles antes de hacer scroll */}
                <div className="max-h-36 overflow-auto rounded-md border">
                  <ul className="divide-y">
                    {empleados
                      .filter((e) =>
                        e.nombre
                          .toLowerCase()
                          .includes(busquedaEmp.trim().toLowerCase()),
                      )
                      .map((e) => {
                        const checked = String(form.id_empleado || "") === e.id;
                        return (
                          <li
                            key={`emp-${e.id}`}
                            className="flex items-center gap-3 p-2"
                          >
                            <input
                              type="radio"
                              name="empleado_periodo"
                              className="size-4"
                              checked={checked}
                              onChange={() =>
                                setForm((f) => ({ ...f, id_empleado: e.id }))
                              }
                            />
                            <div className="min-w-0">
                              <div className="truncate">{e.nombre}</div>
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                </div>
                <div className="text-xs text-muted-foreground">
                  {form.id_empleado
                    ? "Empleado seleccionado"
                    : "Selecciona un empleado de la lista"}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Fecha inicio
                </Label>
                <Input
                  type="date"
                  value={form.fecha_inicio}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fecha_inicio: e.target.value }))
                  }
                  className="bg-white mt-2"
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Fecha fin
                </Label>
                <Input
                  type="date"
                  value={form.fecha_fin}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fecha_fin: e.target.value }))
                  }
                  className="bg-white mt-2"
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Año del período vacacional
                </Label>
                <Input
                  type="number"
                  value={form.anios}
                  onChange={(e) => {
                    const nextAnios = e.target.value;
                    // Si el usuario cambia manualmente, intenta mapear días por ley
                    // Busca esta parte en tu JSX y asegúrate que esté así:
                    const propuesta = diasVacacionesPeriodo(
                      nextAnios,
                      vacLey || [],
                      tablaLey,
                    );
                    setForm((f) => ({
                      ...f,
                      anios: nextAnios,
                      dias: propuesta.dias ? String(propuesta.dias) : f.dias,
                    }));
                    setWarningLey(
                      propuesta.dias
                        ? propuesta.aviso
                        : nextAnios
                        ? `No existe una regla en "Vacaciones por ley" para ${nextAnios} año(s).`
                        : "",
                    );
                  }}
                  className="bg-white mt-2"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Corresponde al último año laboral cumplido del empleado.
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Días
                </Label>
                <Input
                  type="number"
                  value={form.dias}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, dias: e.target.value }))
                  }
                  className="bg-white mt-2"
                />
              </div>
              {warningLey ? (
                <div className="md:col-span-2 text-xs text-red-600">
                  {warningLey}
                </div>
              ) : (
                <div className="md:col-span-2 text-xs text-slate-500">
                  El período y los días se calculan automáticamente según la
                  fecha de ingreso del empleado y la tabla de Vacaciones por
                  ley.
                </div>
              )}
              <div className="md:col-span-2">
                <Label className="text-sm font-medium text-gray-700">
                  Estado
                </Label>
                <Select
                  value={String(form.estado || "Activa")}
                  onValueChange={(v) => setForm((f) => ({ ...f, estado: v }))}
                >
                  <SelectTrigger className="mt-2 bg-white">
                    <SelectValue placeholder="Selecciona estado..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Activa">Activa</SelectItem>
                    <SelectItem value="Vencida">Vencida</SelectItem>
                    <SelectItem value="Usada">Usada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              className="border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white gap-2"
            >
              <Save className="h-4 w-4" />
              Guardar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmación de guardar cambios */}
      <AlertDialog open={confirmSaveOpen} onOpenChange={setConfirmSaveOpen}>
        <AlertDialogContent className="p-0 overflow-hidden sm:max-w-lg">
          <div className="p-5 bg-brand text-white">
            <div className="text-base font-bold">Confirmar cambios</div>
            <div className="text-sm text-white/80 mt-1">
              Revisa antes de continuar.
            </div>
          </div>
          <div className="p-5">
            <AlertDialogDescription className="text-sm text-gray-700">
              ¿Confirmas que deseas {editRow ? "actualizar" : "crear"} este
              periodo de vacaciones?
            </AlertDialogDescription>
          </div>
          <AlertDialogFooter className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-100">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={proceedSave}
              className="bg-[#2563EB] hover:bg-[#1d4ed8]"
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmación de eliminación */}
      <AlertDialog
        open={!!deleteRow}
        onOpenChange={(open) => !open && setDeleteRow(null)}
      >
        <AlertDialogContent className="p-0 overflow-hidden sm:max-w-lg">
          <div className="p-5 bg-red-600 text-white">
            <div className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <AlertTriangle className="size-5 text-white" />
              </span>
              ¿Eliminar periodo?
            </div>
            <div className="text-sm text-red-100 mt-1">
              Esta acción no se puede deshacer.
            </div>
          </div>
          <div className="p-5">
            <AlertDialogDescription className="text-sm text-gray-700">
              {deleteRow
                ? `Eliminarás el periodo ${formatDMY(
                    deleteRow.fecha_inicio,
                  )} → ${formatDMY(deleteRow.fecha_fin)}.`
                : ""}
            </AlertDialogDescription>
          </div>
          <AlertDialogFooter className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-100">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#ef4444] hover:bg-[#dc2626]"
              onClick={confirmDelete}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
