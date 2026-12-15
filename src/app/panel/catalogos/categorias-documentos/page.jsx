"use client";

// Categorías de documentos (03/12/2026): el catálogo de las categorías de la Biblioteca documental, en Configuración ›
// Catálogos (antes solo se creaban con «Nueva categoría» en la biblioteca y no había dónde verlas, renombrarlas ni
// quitarlas). ESTÁNDAR DE LISTAS ADAMIA (docs/estandar-listas.md), igual que Departamentos y Puestos: EncabezadoPagina con
// el alta, fila de filtros sin tarjeta (buscador, empresa si hay varias, Limpiar) y TARJETA_TABLA con BarraTabla arriba.
// Crear, editar y eliminar en VENTANA CHICA. Eliminar solo si ningún documento la usa (el servidor responde 409 si sí).
// Rutas: GET/POST /checador/gestion-documental/categorias, PUT/DELETE /checador/gestion-documental/categorias/:id.
// Es del módulo Gestión documental (src/lib/modulos/catalogo.mjs): sin el módulo no sale en el menú ni se entra.
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { FolderOpen, Inbox, Plus, RotateCcw, Search } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/Combobox";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { useEmpresaNomina } from "@/components/nomina/comun";
import { useAuth } from "@/context/AuthContext";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import CategoriaDocumentoFormDialog from "./CategoriaDocumentoFormDialog";
import CategoriaDocumentoDeleteDialog from "./CategoriaDocumentoDeleteDialog";
import { BIBLIOTECA, RUTA_CATEGORIAS } from "./rutas";

// Combobox de la fila de filtros con la forma de SELECT_FILTRO (igual que Tipos de registro).
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const textoDocumentos = (n) => `${n} ${n === 1 ? "documento" : "documentos"}`;

export default function CategoriasDocumentos() {
  const { dataUser } = useAuth();
  const { empresas, idEmpresa, setIdEmpresa } = useEmpresaNomina(dataUser?.id_empresa);
  const [texto, setTexto] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editar, setEditar] = useState(null);
  const [abrirForm, setAbrirForm] = useState(false);
  const [eliminar, setEliminar] = useState(null);

  const llave = idEmpresa ? `${RUTA_CATEGORIAS}?id_empresa=${idEmpresa}` : null;
  const { data, error, isLoading, mutate } = useSWR(llave, (url) => axios.get(url).then((r) => r.data), { revalidateOnFocus: false });
  const categorias = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);

  const q = normal(texto);
  const filtradas = useMemo(() => (q ? categorias.filter((c) => normal(c.nombre).includes(q)) : categorias), [categorias, q]);
  const visibles = filtradas.slice((page - 1) * limit, page * limit);
  const nombreEmpresa = empresas.find((e) => e.id === Number(idEmpresa))?.nombre ?? "";
  const variasEmpresas = empresas.length > 1;

  useEffect(() => { setPage(1); }, [texto, idEmpresa, limit]);

  const nueva = () => { setEditar(null); setAbrirForm(true); };

  let cuerpo;
  if (!idEmpresa || isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando categorías…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar las categorías</p>;
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-catalogo="categorias-documentos">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Categoría</th>
              <th scope="col" className={`${TH} !text-right`}>Documentos</th>
              <th scope="col" className={`${TH} w-full`} aria-hidden="true" />
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((c) => (
              <tr key={c.id_categoria} className={FILA} data-fila-catalogo={c.id_categoria}>
                <td className={CELDA_NOMBRE}>
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color || "#3b82f6" }} />
                    {c.nombre}
                  </span>
                </td>
                <td className="text-right" data-documentos={Number(c.documentos) || 0}>{Number(c.documentos) || 0}</td>
                <td />
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[
                    { accion: "editar", onClick: () => { setEditar(c); setAbrirForm(true); } },
                    {
                      accion: "eliminar",
                      etiqueta: Number(c.documentos) > 0 ? `Eliminar (tiene ${textoDocumentos(Number(c.documentos))})` : "Eliminar",
                      onClick: () => setEliminar(c),
                    },
                  ]} />
                </td>
              </tr>
            ))}
            {visibles.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
                    <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
                    <p className="m-0 text-[13px] text-slate-500">
                      {q ? "No hay categorías para la búsqueda." : "Todavía no hay categorías. Crea la primera con «Nueva categoría»."}
                    </p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Categorías de documentos"
        descripcion="Las categorías con las que ordenas la Biblioteca documental."
        acciones={(
          <>
            <BotonTexto Icono={FolderOpen} href={BIBLIOTECA} data-accion="ir-biblioteca">Biblioteca documental</BotonTexto>
            <Button className="rounded-xl" data-accion="nuevo" onClick={nueva} disabled={!idEmpresa}>
              <Plus aria-hidden="true" /> Nueva categoría
            </Button>
          </>
        )}
      />

      <div role="search" aria-label="Filtros de categorías" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar categorías</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar…"
            title="Busca por nombre" className={BUSCADOR_CAMPO} data-buscar-catalogo />
        </label>
        {variasEmpresas ? (
          <div className={COMBO_FILTRO} role="group" aria-label="Empresa" data-filtro-empresa>
            <Combobox
              options={empresas.map((e) => ({ value: String(e.id), label: e.nombre }))}
              value={idEmpresa ? String(idEmpresa) : ""}
              onChange={(v) => v && setIdEmpresa(Number(v))}
              placeholder="Empresa"
            />
          </div>
        ) : null}
        <Button variant="ghost" onClick={() => setTexto("")} disabled={!q} className={BOTON_LIMPIAR} data-accion="limpiar">
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <section className={TARJETA_TABLA} aria-label="Categorías de documentos">
        <BarraTabla page={page} limit={limit} total={filtradas.length} onPageChange={setPage} onLimitChange={setLimit} />
        {cuerpo}
      </section>

      <CategoriaDocumentoFormDialog
        open={abrirForm}
        setOpen={setAbrirForm}
        categoria={editar}
        idEmpresa={idEmpresa}
        nombreEmpresa={variasEmpresas ? nombreEmpresa : ""}
        categorias={categorias}
        alGuardar={() => mutate()}
      />

      <CategoriaDocumentoDeleteDialog
        categoria={eliminar}
        setCategoria={setEliminar}
        alEliminar={() => mutate()}
      />
    </div>
  );
}
