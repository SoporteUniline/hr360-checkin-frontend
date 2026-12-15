"use client";

// Plantillas de documentos con el ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md y docs/homologacion.md).
// Antes: encabezado propio, Tabs, 4 tarjetas de cifras y una cuadrícula de tarjetas por plantilla. Ahora:
//   - EncabezadoPagina con «+ Nueva plantilla» y las pestañas Plantillas ADAMIA · Contratos · Mis plantillas (Pestanas;
//     ?pestana= sigue eligiendo la inicial);
//   - Mis plantillas: ResumenFranja (total del servidor; Activas e Inactivas y las categorías, lo mismo que las tarjetas),
//     fila de filtros (empresa si hay varias, buscador, categoría, Limpiar) y TARJETA_TABLA con BarraTabla arriba
//     (10/50/100, paginando aquí la lista que ya llegó) y UNA línea por plantilla con Editar, Activar/Desactivar y
//     Eliminar (AccionesFila);
//   - las otras pestañas: CatalogoAdamia y PlantillasContratoBase (src/components/documentos), ya con tablas estándar.
// API, permisos y la ventana de eliminar no cambian.
import { useEffect, useState, useCallback } from "react";
import useSWR, { mutate } from "swr";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken } from "@/lib/fetcher";
import { plantillasApi } from "@/lib/gestionDocumentalApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  FileText,
  Plus,
  RotateCcw,
  Search,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import PlantillasContratoBase from "@/components/documentos/PlantillasContratoBase";
import { useSnackbar } from "notistack";
import CatalogoAdamia from "@/components/documentos/CatalogoAdamia";
import { empresasDocumentales } from "@/lib/plantillasAdamia";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SECUNDARIO, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

/* ─── Constantes ─── */
// Categorías con el tono de la etiqueta estándar (antes un color propio por categoría).
const CATEGORIAS = [
  { value: "Laboral", label: "Laboral", tono: "info" },
  { value: "Administrativo", label: "Administrativo", tono: "aviso" },
  { value: "Legal", label: "Legal", tono: "error" },
  { value: "RRHH", label: "RRHH", tono: "violeta" },
  { value: "Otro", label: "Otro", tono: "neutro" },
  // (27/11/2026) Contratos individuales de trabajo (con datos contrato.* que se llenan solos).
  { value: "Contrato", label: "Contrato", tono: "info" },
];
const PESTANAS = [
  { id: "adamia", texto: "Plantillas ADAMIA" },
  { id: "contratos", texto: "Contratos" },
  { id: "empresa", texto: "Mis plantillas" },
];

function getCategoriaInfo(cat) {
  return CATEGORIAS.find((c) => c.value === cat) || CATEGORIAS.find((c) => c.value === "Otro");
}

/* ─── Página principal ─── */
export default function PlantillasPage() {
  const { dataUser } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pestanaInicial = ["adamia", "empresa", "contratos"].includes(searchParams.get("pestana")) ? searchParams.get("pestana") : "adamia";
  const [pestana, setPestana] = useState(pestanaInicial);

  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [deletingItem, setDeletingItem] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  useEffect(() => { setPage(1); }, [search, categoria]);

  const empresas = empresasDocumentales(dataUser);
  const [empresaElegida, setEmpresaElegida] = useState("");
  const empresa = empresas.some((e) => e.id === empresaElegida) ? empresaElegida : empresas[0]?.id;

  const swrKey = empresa ? `/checador/gestion-documental/plantillas?${new URLSearchParams({ empresa, search, categoria: categoria === "todas" ? "" : categoria })}` : null;

  const { data, isLoading, error } = useSWR(swrKey, fetcherWithToken, {
    revalidateOnFocus: false,
  });

  const plantillas = data?.data || [];
  const pagina = Math.min(page, Math.max(1, Math.ceil(plantillas.length / limit)));
  const visibles = plantillas.slice((pagina - 1) * limit, pagina * limit);
  const nuevaPlantilla = () => router.push("/panel/gestion-documental/plantillas/editor");

  /* ─── Acciones ─── */
  const handleEdit = useCallback(
    (plantilla) => {
      router.push(
        `/panel/gestion-documental/plantillas/editor?id=${plantilla.id_plantilla}`,
      );
    },
    [router],
  );

  const handleDelete = useCallback((plantilla) => {
    setDeletingItem(plantilla);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deletingItem) return;
    try {
      await plantillasApi.eliminar(deletingItem.id_plantilla);
      enqueueSnackbar("Plantilla eliminada", { variant: "success" });
      mutate(swrKey);
    } catch (error) {
      enqueueSnackbar(
        error.response?.data?.error || "Error al eliminar la plantilla",
        { variant: "error" },
      );
    } finally {
      setDeletingItem(null);
    }
  }, [deletingItem, enqueueSnackbar, swrKey]);

  const handleToggle = useCallback(
    async (plantilla) => {
      try {
        await plantillasApi.toggle(plantilla.id_plantilla, !plantilla.activo);
        enqueueSnackbar(
          plantilla.activo ? "Plantilla desactivada" : "Plantilla activada",
          { variant: "info" },
        );
        mutate(swrKey);
      } catch {
        enqueueSnackbar("Error al actualizar estatus", { variant: "error" });
      }
    },
    [enqueueSnackbar, swrKey],
  );

  const activas = plantillas.filter((p) => p.activo).length;
  const hayFiltros = Boolean(search) || categoria !== "todas";

  return (
    <div className="space-y-5" data-vista="plantillas-documentos" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Plantillas de documentos"
        descripcion="Crea y gestiona las plantillas con variables dinámicas"
        acciones={<BotonTexto accion="nueva" Icono={Plus} variante="primario" onClick={nuevaPlantilla} data-accion="nueva-plantilla">Nueva plantilla</BotonTexto>}
      />

      <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
        <Pestanas opciones={PESTANAS} valor={pestana} onElegir={setPestana} etiqueta="Origen de las plantillas" />
      </div>

      {pestana === "adamia" ? <div role="tabpanel" aria-label="Plantillas ADAMIA"><CatalogoAdamia empresa={empresa} /></div> : null}
      {pestana === "contratos" ? <div role="tabpanel" aria-label="Contratos"><PlantillasContratoBase empresa={empresa} /></div> : null}
      {pestana === "empresa" ? (
        <div role="tabpanel" aria-label="Mis plantillas" className="space-y-5">
          {/* ── Franja: total del servidor; Activas e Inactivas y las categorías (lo de las tarjetas de antes) ── */}
          <ResumenFranja
            cifra={data?.total ?? "—"}
            etiqueta={<>Total<br />plantillas</>}
            cargando={isLoading && !data}
            segmentos={[
              { id: "activas", label: "Activas", n: activas, color: "#22c55e" },
              { id: "inactivas", label: "Inactivas", n: plantillas.length - activas, color: "#cbd5e1" },
              { id: "categorias", label: "Categorías", n: CATEGORIAS.length, color: "#8b5cf6", enBarra: false },
            ]}
          />

          {/* ── Filtros ── */}
          <div role="search" aria-label="Filtros de plantillas" className={FILA_FILTROS} data-filtros-plantillas>
            {empresas.length > 1 ? (
              <Select value={empresa} onValueChange={setEmpresaElegida}>
                <SelectTrigger aria-label="Empresa de las plantillas" className={SELECT_FILTRO}><SelectValue placeholder="Selecciona una empresa" /></SelectTrigger>
                <SelectContent>{empresas.map((e) => <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>)}</SelectContent>
              </Select>
            ) : null}
            <label className={BUSCADOR}>
              <span className="sr-only">Buscar por nombre o código</span>
              <Search aria-hidden="true" className={BUSCADOR_ICONO} />
              <Input type="search" className={BUSCADOR_CAMPO} placeholder="Buscar por nombre o código..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger aria-label="Categoría" className={SELECT_FILTRO}>
                <SelectValue placeholder="Todas las categorías" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas las categorías</SelectItem>
                {CATEGORIAS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" onClick={() => { setSearch(""); setCategoria("todas"); }} disabled={!hayFiltros} data-accion="limpiar" className={BOTON_LIMPIAR}>
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
            </Button>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
              Error al cargar las plantillas. Intenta de nuevo.
            </div>
          )}

          {/* ── Tabla con BarraTabla arriba ── */}
          <section aria-label="Mis plantillas" className={TARJETA_TABLA} data-tabla-plantillas>
            <BarraTabla page={pagina} limit={limit} total={plantillas.length} onPageChange={setPage} onLimitChange={setLimit} />
            {isLoading ? (
              <p role="status" className={SIN_DATOS}>Cargando plantillas…</p>
            ) : plantillas.length === 0 ? (
              <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
                <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><FileText className="h-5 w-5" /></span>
                <p className="m-0 text-[13px] font-semibold text-slate-700">No hay plantillas todavía</p>
                <p className="m-0 text-[13px] text-slate-400">Crea tu primera plantilla para comenzar</p>
                <BotonTexto accion="crear" Icono={Plus} className="mt-2" onClick={nuevaPlantilla}>Crear plantilla</BotonTexto>
              </div>
            ) : (
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH_NOMBRE}>Plantilla</th>
                      <th scope="col" className={TH}>Código</th>
                      <th scope="col" className={TH}>Descripción</th>
                      <th scope="col" className={TH}>Categoría</th>
                      <th scope="col" className={TH}>Estado</th>
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((plantilla) => {
                      const cat = getCategoriaInfo(plantilla.categoria);
                      return (
                        <tr key={plantilla.id_plantilla} className={FILA} data-plantilla={plantilla.id_plantilla}>
                          <td className={CELDA_NOMBRE}><span className="block max-w-[280px] truncate" title={plantilla.nombre}>{plantilla.nombre}</span></td>
                          <td className={`font-mono ${SECUNDARIO}`}>{plantilla.codigo}</td>
                          <td>{plantilla.descripcion ? <span className="block max-w-[320px] truncate" title={plantilla.descripcion}>{plantilla.descripcion}</span> : <span className={VACIO}>—</span>}</td>
                          <td><span className={etiqueta(cat.tono)}>{cat.label}</span></td>
                          <td><span className={etiqueta(plantilla.activo ? "exito" : "neutro")}>{plantilla.activo ? "Activa" : "Inactiva"}</span></td>
                          <td className={CELDA_ACCIONES}>
                            <AccionesFila acciones={[
                              { accion: "editar", onClick: () => handleEdit(plantilla) },
                              plantilla.activo
                                ? { accion: "baja", etiqueta: "Desactivar", Icono: ToggleLeft, onClick: () => handleToggle(plantilla) }
                                : { accion: "reactivar", etiqueta: "Activar", Icono: ToggleRight, onClick: () => handleToggle(plantilla) },
                              { accion: "eliminar", onClick: () => handleDelete(plantilla) },
                            ]} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* ── Confirmación eliminar ── */}
      <AlertDialog
        open={!!deletingItem}
        onOpenChange={(open) => !open && setDeletingItem(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar plantilla?</AlertDialogTitle>
            <AlertDialogDescription>
              La plantilla <strong>{deletingItem?.nombre}</strong> será
              eliminada de forma permanente. Los documentos generados con esta
              plantilla no se verán afectados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={confirmDelete}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
