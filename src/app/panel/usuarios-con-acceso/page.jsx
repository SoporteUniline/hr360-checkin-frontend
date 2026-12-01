"use client";

// Usuarios con acceso, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo
// acceso», fila de filtros sin tarjeta (buscador y Limpiar), la tabla estándar con BarraTabla arriba (antes
// TablePagination abajo) y Editar / Eliminar con AccionesFila fijas a la derecha (deshabilitadas en tu propio acceso,
// como antes). En celular siguen las tarjetas. La ventana de alta/edición (con EditorPermisos) no cambia.

import Cookies from "js-cookie";
import axios from "@/lib/axios";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import useDebounce from "@/hooks/useDebounce";
import AccesosRapidos from "@/components/AccesosRapidos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
// (16/12/2026) Rol y permisos por módulo y empresas de cada acceso. Ver src/lib/permisos/permisos.mjs.
import EditorPermisos, { valorInicial } from "@/components/permisos/EditorPermisos";
import { plantilla as plantillaPorClave } from "@/lib/permisos/permisos.mjs";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";

// enLinea: en la tabla va en una sola línea (plantilla como etiqueta y el resumen tenue, completo en el `title`).
function ResumenPermisos({ p, enLinea = false }) {
  if (!p) return <span className="text-[13px] text-gray-400">—</span>;
  const nombre = plantillaPorClave(p.plantilla)?.nombre ?? "Personalizado";
  if (enLinea) {
    return (
      <span className="flex max-w-[520px] items-center gap-2" title={[nombre, p.resumen].filter(Boolean).join(" · ")}>
        <span className={`${etiqueta("info")} shrink-0`}>{nombre}</span>
        {p.resumen ? <span className={`min-w-0 truncate ${SECUNDARIO}`}>{p.resumen}</span> : null}
      </span>
    );
  }
  return (
    <span className="block min-w-0">
      <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[13px] font-semibold text-blue-800">
        {plantillaPorClave(p.plantilla)?.nombre ?? "Personalizado"}
      </span>
      <span className="mt-0.5 block text-[13px] text-gray-600">{p.resumen}</span>
    </span>
  );
}

export default function UserAccessPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth();
  const token = Cookies.get("token");
  const searchParams = useSearchParams();

  const [openConfirm, setOpenConfirm] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [accesoSeleccionado, setAccesoSeleccionado] = useState(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState(
    searchParams.get("nombre") || "",
  );
  const debouncedSearch = useDebounce(searchInput, 500);

  const [form, setForm] = useState({
    nombre: "",
    correo: "",
    contrasenia: "",
    estado: "Activo",
  });

  const fetcherWithToken = (url) =>
    axios
      .get(url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => res.data);

  const { data, isLoading, mutate } = useSWR(
    `/checador/users/access?page=${page}&limit=${limit}&search=${debouncedSearch}`,
    fetcherWithToken,
  );

  const accesos = data?.data || [];
  const total = data?.total || 0;

  // Permisos: catálogo (empresas del dueño) y resumen de cada acceso para la tabla.
  const { data: catalogo } = useSWR("/checador/permisos-acceso/catalogo", fetcherWithToken, { revalidateOnFocus: false });
  const { data: listaPermisos, mutate: mutatePermisos } = useSWR("/checador/permisos-acceso", fetcherWithToken, { revalidateOnFocus: false });
  const permisosDe = new Map((listaPermisos?.data || []).map((p) => [p.id_acceso, p]));
  const empresasDisponibles = catalogo?.empresas || [];
  const [permisosForm, setPermisosForm] = useState(valorInicial);
  const [cargandoPermisos, setCargandoPermisos] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const abrirCrear = () => {
    setAccesoSeleccionado(null);
    setForm({
      nombre: "",
      correo: "",
      contrasenia: "",
      estado: "Activo",
    });
    setPermisosForm(valorInicial());
    setOpenForm(true);
  };

  const abrirEditar = async (acceso) => {
    setAccesoSeleccionado(acceso);
    setForm({
      nombre: acceso.nombre,
      correo: acceso.correo,
      contrasenia: "",
      estado: acceso.estado,
    });
    setPermisosForm(valorInicial());
    setOpenForm(true);
    setCargandoPermisos(true);
    try {
      const { data: p } = await axios.get(`/checador/permisos-acceso/${acceso.id_acceso}`);
      setPermisosForm({ plantilla: p.plantilla, permisos: p.permisos, empresas: p.empresas || [], soloAlgunas: (p.empresas || []).length > 0 });
    } catch (error) {
      enqueueSnackbar(error?.response?.data?.error || "No se pudieron leer los permisos de este acceso.", { variant: "error" });
    } finally {
      setCargandoPermisos(false);
    }
  };

  const handleChange = (e) => {
    const field = e.target.dataset.field;
    setForm({ ...form, [field]: e.target.value });
  };

  const validarFormulario = () => {
    if (!form.nombre.trim()) {
      enqueueSnackbar("El nombre es obligatorio", { variant: "warning" });
      return false;
    }

    if (!form.correo.trim()) {
      enqueueSnackbar("El correo es obligatorio", { variant: "warning" });
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.correo)) {
      enqueueSnackbar("El correo no tiene un formato válido", {
        variant: "warning",
      });
      return false;
    }

    if (!accesoSeleccionado) {
      if (!form.contrasenia.trim()) {
        enqueueSnackbar("La contraseña es obligatoria", {
          variant: "warning",
        });
        return false;
      }

      if (form.contrasenia.length < 6) {
        enqueueSnackbar("La contraseña debe tener al menos 6 caracteres", {
          variant: "warning",
        });
        return false;
      }
    }

    if (accesoSeleccionado && form.contrasenia.trim()) {
      if (form.contrasenia.length < 6) {
        enqueueSnackbar("La contraseña debe tener al menos 6 caracteres", {
          variant: "warning",
        });
        return false;
      }
    }

    if (permisosForm.soloAlgunas && permisosForm.empresas.length === 0) {
      enqueueSnackbar("Elige al menos una empresa o marca «Todas las empresas»", { variant: "warning" });
      return false;
    }

    return true;
  };

  const guardarPermisos = (idAcceso) =>
    axios.put(`/checador/permisos-acceso/${idAcceso}`, {
      plantilla: permisosForm.plantilla,
      permisos: permisosForm.permisos,
      empresas: permisosForm.soloAlgunas ? permisosForm.empresas : [],
    });

  const guardarAcceso = async () => {
    if (!validarFormulario()) return;
    if (cargandoPermisos || guardando) return;
    setGuardando(true);
    let creado = null;

    try {
      if (accesoSeleccionado) {
        await axios.put(
          `/checador/users/access/${accesoSeleccionado.id_acceso}`,
          {
            nombre: form.nombre,
            correo: form.correo,
            contrasenia: form.contrasenia || undefined,
            estado: form.estado,
          },
          { headers: { Authorization: `Bearer ${token}` } },
        );
        await guardarPermisos(accesoSeleccionado.id_acceso);

        enqueueSnackbar("Acceso actualizado correctamente", {
          variant: "success",
        });
      } else {
        const { data: nuevo } = await axios.post(
          "/checador/users/access",
          {
            nombre: form.nombre,
            correo: form.correo,
            contrasenia: form.contrasenia,
            rol: "Recruiter",
          },
          { headers: { Authorization: `Bearer ${token}` } },
        );
        creado = nuevo;
        await guardarPermisos(nuevo.id_acceso);

        enqueueSnackbar("Acceso creado correctamente", {
          variant: "success",
        });
      }

      setOpenForm(false);
      mutate();
      mutatePermisos();
    } catch (error) {
      const motivo = error?.response?.data?.error || "Error al guardar acceso";
      if (creado) {
        // El acceso quedó creado pero sus permisos no: se abre en edición para reintentar (sin permisos = Administrador).
        enqueueSnackbar(`El acceso se creó, pero sus permisos no se guardaron: ${motivo}. Revísalos y vuelve a guardar.`, { variant: "error" });
        setAccesoSeleccionado(creado);
        setForm((f) => ({ ...f, contrasenia: "", estado: "Activo" }));
        mutate();
      } else {
        enqueueSnackbar(motivo, { variant: "error" });
      }
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = (acceso) => {
    setAccesoSeleccionado(acceso);
    setOpenConfirm(true);
  };

  const eliminarAcceso = async () => {
    try {
      await axios.delete(
        `/checador/users/access/${accesoSeleccionado.id_acceso}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      enqueueSnackbar("Acceso eliminado correctamente", {
        variant: "success",
      });

      mutate();
      setOpenConfirm(false);
      setAccesoSeleccionado(null);
    } catch {
      enqueueSnackbar("No se pudo eliminar el acceso", {
        variant: "error",
      });
    }
  };

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Usuarios con acceso"
        descripcion="Administra usuarios que pueden acceder al sistema."
        acciones={(
          <Button onClick={abrirCrear} className="rounded-xl" data-accion="nuevo-acceso">
            <Plus aria-hidden="true" /> Nuevo acceso
          </Button>
        )}
      />

      {/* Filtros (sin tarjeta). */}
      <div role="search" aria-label="Filtros de usuarios con acceso" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar por nombre o correo</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            placeholder="Buscar por nombre o correo"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className={BUSCADOR_CAMPO}
          />
        </label>
        <Button variant="ghost" className={BOTON_LIMPIAR} disabled={!searchInput} onClick={() => setSearchInput("")}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      {/* Tabla estándar con BarraTabla arriba (antes TablePagination abajo); en celular, tarjetas dentro de la misma tarjeta. */}
      <section className={TARJETA_TABLA} aria-label="Usuarios con acceso">
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />
        <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
          <table className="w-full border-collapse" data-tabla-accesos>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Nombre</th>
                <th scope="col" className={TH}>Correo</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={`${TH} w-full`}>Rol y permisos</th>
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className={SIN_DATOS}>Cargando...</td>
                </tr>
              ) : accesos.length === 0 ? (
                <tr>
                  <td colSpan={5} className={SIN_DATOS}>
                    {debouncedSearch
                      ? "No se encontraron resultados para tu búsqueda."
                      : "No hay usuarios registrados."}
                  </td>
                </tr>
              ) : (
                accesos.map((acceso) => {
                  const esMiAcceso = acceso.correo === dataUser?.correo;
                  const activo =
                    String(acceso.estado || "").toLowerCase() === "activo";

                  return (
                    <tr key={acceso.id_acceso} className={FILA} data-acceso={acceso.id_acceso}>
                      <td className={CELDA_NOMBRE}>{acceso.nombre}</td>
                      <td>{acceso.correo}</td>
                      <td>
                        <span className={etiqueta(activo ? "exito" : "neutro")}>{acceso.estado || "-"}</span>
                      </td>
                      <td>
                        <ResumenPermisos p={permisosDe.get(acceso.id_acceso)} enLinea />
                      </td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={[
                          {
                            accion: "editar",
                            etiqueta: esMiAcceso ? "No puedes editar tu propio acceso" : "Editar",
                            disabled: esMiAcceso,
                            onClick: () => abrirEditar(acceso),
                          },
                          {
                            accion: "eliminar",
                            etiqueta: esMiAcceso ? "No puedes eliminar tu propio acceso" : "Eliminar",
                            disabled: esMiAcceso,
                            onClick: () => confirmarEliminar(acceso),
                          },
                        ]} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Celular: tarjetas (sin scroll lateral) */}
        <ul className="m-0 list-none p-0 md:hidden" aria-label="Usuarios con acceso">
          {isLoading ? (
            <li className={SIN_DATOS}>Cargando...</li>
          ) : accesos.length === 0 ? (
            <li className={SIN_DATOS}>
              {debouncedSearch ? "No se encontraron resultados para tu búsqueda." : "No hay usuarios registrados."}
            </li>
          ) : (
            accesos.map((acceso) => {
              const activo = String(acceso.estado || "").toLowerCase() === "activo";
              return (
                <li key={acceso.id_acceso} className="border-t border-gray-100 px-4 py-3 first:border-t-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-gray-900">{acceso.nombre}</p>
                      <p className="break-all text-[13px] text-gray-600">{acceso.correo}</p>
                    </div>
                    <span className={`${etiqueta(activo ? "exito" : "neutro")} shrink-0`}>
                      {acceso.estado || "-"}
                    </span>
                  </div>
                  <div className="mt-2"><ResumenPermisos p={permisosDe.get(acceso.id_acceso)} /></div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="outline" className="min-h-11 gap-2 text-[13px]" onClick={() => abrirEditar(acceso)}>
                      <Pencil className="h-4 w-4 text-[#2563EB]" /> Editar
                    </Button>
                    <Button variant="outline" className="min-h-11 gap-2 border-red-200 text-[13px] text-red-700 hover:bg-red-50" onClick={() => confirmarEliminar(acceso)}>
                      <Trash2 className="h-4 w-4" /> Eliminar
                    </Button>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <Dialog open={openForm} onOpenChange={setOpenForm}>
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 p-0 overflow-hidden sm:max-w-4xl">
          <DialogHeader className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <User className="size-5 text-white" />
              </span>
              {accesoSeleccionado ? "Editar acceso" : "Nuevo acceso"}
            </DialogTitle>
            <p className="text-sm text-white/80">
              Crea o actualiza usuarios con acceso al sistema.
            </p>
          </DialogHeader>

          <div className="min-h-0 flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto">
            <Alert className="border-blue-200 bg-blue-50">
              <AlertDescription className="text-sm text-blue-900 flex items-start gap-2">
                <Mail className="h-4 w-4 mt-0.5 text-blue-700" />
                Usa un correo válido; se utiliza para iniciar sesión y
                notificaciones.
              </AlertDescription>
            </Alert>

            <form autoComplete="off" className="space-y-3">
              <Input
                placeholder="Nombre"
                name="nombre_acceso"
                data-field="nombre"
                autoComplete="off"
                value={form.nombre}
                onChange={handleChange}
                required
                minLength={2}
                className="bg-white"
              />

              <Input
                placeholder="Correo"
                type="email"
                name="correo_acceso"
                data-field="correo"
                autoComplete="off"
                value={form.correo}
                onChange={handleChange}
                required
                className="bg-white"
              />

              <Input
                placeholder={
                  accesoSeleccionado
                    ? "Nueva contraseña (opcional)"
                    : "Contraseña"
                }
                type="password"
                name="password_acceso"
                data-field="contrasenia"
                autoComplete="new-password"
                value={form.contrasenia}
                onChange={handleChange}
                required={!accesoSeleccionado}
                minLength={5}
                className="bg-white"
              />

              {accesoSeleccionado && (
                <div className="space-y-2">
                  <Label>Estado</Label>

                  <Select
                    value={form.estado}
                    onValueChange={(value) =>
                      setForm({ ...form, estado: value })
                    }
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Selecciona estado" />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="Activo">Activo</SelectItem>
                      <SelectItem value="Inactivo">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form>

            <div className="border-t border-gray-100 pt-4">
              {cargandoPermisos ? (
                <p role="status" className="text-sm text-gray-500">Cargando permisos…</p>
              ) : (
                <EditorPermisos valor={permisosForm} onChange={setPermisosForm} empresasDisponibles={empresasDisponibles} />
              )}
            </div>
          </div>

          <DialogFooter className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setOpenForm(false)}
              className="min-h-11 border-gray-300 text-gray-700 hover:bg-gray-100 sm:min-h-9"
            >
              <X className="h-4 w-4 mr-2" /> Cancelar
            </Button>
            <Button
              onClick={guardarAcceso}
              disabled={guardando || cargandoPermisos}
              className="min-h-11 bg-[#2563EB] hover:bg-[#1d4ed8] text-white sm:min-h-9"
            >
              <Save className="h-4 w-4 mr-2" /> Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={openConfirm} onOpenChange={setOpenConfirm}>
        <AlertDialogContent className="p-0 overflow-hidden sm:max-w-lg">
          <div className="p-5 bg-red-600 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-base font-bold text-white">
                <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                  <Trash2 className="size-5 text-white" />
                </span>
                Eliminar acceso
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-red-100">
                Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>

          <div className="p-5">
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-sm text-red-800">
                ¿Seguro que deseas eliminar el acceso de{" "}
                <strong>{accesoSeleccionado?.correo}</strong>?
              </AlertDescription>
            </Alert>
          </div>

          <AlertDialogFooter className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <AlertDialogCancel className="border border-gray-300 text-gray-700 hover:bg-gray-100">
              <X className="h-4 w-4 mr-2" /> Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={eliminarAcceso}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="h-4 w-4 mr-2" /> Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
