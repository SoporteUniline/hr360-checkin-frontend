"use client";

// Categorías del expediente (03/12/2026): las categorías de los documentos del EXPEDIENTE DE CADA EMPLEADO (INE, contrato,
// constancias…), en Configuración › Catálogos. Antes solo se administraban desde «Categorías» en el expediente de una
// persona (ModalCategorias de PanelEmpleadoDocumentos.jsx, que sigue igual y ahora enlaza aquí). No son las categorías de
// la Biblioteca documental (/panel/catalogos/categorias-documentos).
// ESTÁNDAR DE LISTAS ADAMIA (docs/estandar-listas.md), igual que Categorías de documentos: EncabezadoPagina con el alta,
// fila de filtros sin tarjeta (buscador, empresa si hay varias, Limpiar) y TARJETA_TABLA con BarraTabla arriba.
// En el orden del servidor; las flechas cambian el orden (PUT /reordenar con toda la lista). Crear y editar en VENTANA
// CHICA; Desactivar/Activar directo; Eliminar con confirmación (baja lógica, igual que el expediente). Las categorías de
// sistema solo se reordenan (el servidor no deja editarlas ni eliminarlas).
// Es del módulo base Empleados: siempre se ve.
// (03/12/2026) Columna «Documentos»: cuántos documentos de empleados (no eliminados) usan cada categoría (campo
// `documentos` de GET /categorias/:empresa; si el servidor aún no lo manda, se muestra «—»). Eliminar lo dice también.
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { ArrowDown, ArrowUp, Inbox, Plus, Power, RotateCcw, Search, Sparkles, Users } from "lucide-react";
import { useSnackbar } from "notistack";
import { categoriasApi } from "@/lib/expedienteApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/Combobox";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonAccion, BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { useEmpresaNomina } from "@/components/nomina/comun";
import { useAuth } from "@/context/AuthContext";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import CategoriaExpedienteFormDialog from "./CategoriaExpedienteFormDialog";
import CategoriaExpedienteDeleteDialog from "./CategoriaExpedienteDeleteDialog";
import { EMPLEADOS, LLAVE_CATEGORIAS, mensajeServidor, moverCategoria, ordenar } from "./rutas";

// Combobox de la fila de filtros con la forma de SELECT_FILTRO (igual que Tipos de registro).
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export default function CategoriasExpediente() {
  const { dataUser } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const { empresas, idEmpresa, setIdEmpresa } = useEmpresaNomina(dataUser?.id_empresa);
  const [texto, setTexto] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [editar, setEditar] = useState(null);
  const [abrirForm, setAbrirForm] = useState(false);
  const [eliminar, setEliminar] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const { data, error, isLoading, mutate } = useSWR(LLAVE_CATEGORIAS(idEmpresa), ([, id]) => categoriasApi.listarTodas(id), { revalidateOnFocus: false });
  const categorias = useMemo(() => ordenar(Array.isArray(data?.categorias) ? data.categorias : []), [data]);

  const q = normal(texto);
  const filtradas = useMemo(
    () => (q ? categorias.filter((c) => normal(c.nombre).includes(q) || normal(c.descripcion).includes(q)) : categorias),
    [categorias, q],
  );
  const visibles = filtradas.slice((page - 1) * limit, page * limit);
  const nombreEmpresa = empresas.find((e) => e.id === Number(idEmpresa))?.nombre ?? "";
  const variasEmpresas = empresas.length > 1;

  useEffect(() => { setPage(1); }, [texto, idEmpresa, limit]);

  const nueva = () => { setEditar(null); setAbrirForm(true); };

  // Cambios directos (orden, activar/desactivar, categorías de ADAMIA): uno a la vez y la lista se vuelve a pedir.
  const hacer = async (trabajo, exito, porDefecto) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await trabajo();
      if (exito) enqueueSnackbar(exito, { variant: "success" });
    } catch (err) {
      enqueueSnackbar(mensajeServidor(err, porDefecto), { variant: "error" });
    } finally {
      await mutate();
      setOcupado(false);
    }
  };
  const mover = (c, paso) => {
    const cuerpo = moverCategoria(categorias, c.id, paso);
    if (cuerpo) hacer(() => categoriasApi.reordenar(cuerpo), null, "No se pudo cambiar el orden.");
  };
  const alternar = (c) =>
    hacer(
      () => categoriasApi.actualizar(c.id, { activo: c.activo ? 0 : 1 }),
      c.activo ? "Categoría desactivada" : "Categoría activada",
      "No se pudo actualizar la categoría.",
    );
  const inicializar = () =>
    hacer(() => categoriasApi.inicializar(idEmpresa), "Se agregaron las categorías de ADAMIA", "No se pudieron agregar las categorías.");

  let cuerpo;
  if (!idEmpresa || isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando categorías…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>{mensajeServidor(error, "Error al cargar las categorías")}</p>;
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-catalogo="categorias-expediente">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={`${TH} !text-right`}>#</th>
              <th scope="col" className={TH_NOMBRE}>Categoría</th>
              <th scope="col" className={TH}>Estado</th>
              <th scope="col" className={`${TH} w-full`}>Descripción</th>
              <th scope="col" className={`${TH} !text-right`}>Documentos</th>
              <th scope="col" className={TH}>Orden</th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((c) => {
              const posicion = categorias.findIndex((x) => x.id === c.id);
              const sistema = Boolean(c.es_sistema);
              return (
                <tr key={c.id} className={FILA} data-fila-catalogo={c.id} data-activa={c.activo ? "1" : "0"}>
                  <td className="text-right tabular-nums text-slate-500" data-posicion>{posicion + 1}</td>
                  <td className={CELDA_NOMBRE}>
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color || "#2563EB" }} />
                      {c.nombre}
                      {sistema ? <span className={etiqueta("info")} data-sistema title="Viene con ADAMIA: solo se cambia su orden">Sistema</span> : null}
                    </span>
                  </td>
                  <td><span className={etiqueta(c.activo ? "exito" : "neutro")}>{c.activo ? "Activa" : "Inactiva"}</span></td>
                  <td className="max-w-[420px] truncate" title={c.descripcion || undefined}>
                    {c.descripcion || <span className={SECUNDARIO}>Sin descripción</span>}
                  </td>
                  <td className="text-right tabular-nums" data-documentos>
                    {c.documentos == null ? <span className={SECUNDARIO}>—</span> : Number(c.documentos) || <span className={SECUNDARIO}>0</span>}
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-0.5">
                      <BotonAccion accion="subir-orden" etiqueta="Subir" Icono={ArrowUp} data-accion="subir"
                        disabled={ocupado || Boolean(q) || posicion <= 0} onClick={() => mover(c, -1)} />
                      <BotonAccion accion="bajar-orden" etiqueta="Bajar" Icono={ArrowDown} data-accion="bajar"
                        disabled={ocupado || Boolean(q) || posicion >= categorias.length - 1} onClick={() => mover(c, 1)} />
                    </span>
                  </td>
                  <td className={CELDA_ACCIONES}>
                    {sistema ? (
                      <span className={`${SECUNDARIO} text-[12px]`}>—</span>
                    ) : (
                      <AccionesFila acciones={[
                        { accion: "editar", onClick: () => { setEditar(c); setAbrirForm(true); } },
                        c.activo
                          ? { accion: "desactivar", etiqueta: "Desactivar", Icono: Power, tono: "rojo", disabled: ocupado, onClick: () => alternar(c) }
                          : { accion: "reactivar", etiqueta: "Activar", Icono: Power, tono: "verde", disabled: ocupado, onClick: () => alternar(c) },
                        { accion: "eliminar", oculto: !c.activo, onClick: () => setEliminar(c) },
                      ]} />
                    )}
                  </td>
                </tr>
              );
            })}
            {visibles.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
                    <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
                    <p className="m-0 text-[13px] text-slate-500">
                      {q ? "No hay categorías para la búsqueda." : "Todavía no hay categorías del expediente."}
                    </p>
                    {!q ? (
                      <BotonTexto Icono={Sparkles} onClick={inicializar} disabled={ocupado} data-accion="inicializar">
                        Agregar las categorías de ADAMIA
                      </BotonTexto>
                    ) : null}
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
        titulo="Categorías del expediente"
        descripcion="Las categorías de los documentos del expediente de cada empleado (INE, contrato, constancias…). No son las de la Biblioteca documental."
        acciones={(
          <>
            <BotonTexto Icono={Users} href={EMPLEADOS} data-accion="ir-empleados">Empleados</BotonTexto>
            <Button className="rounded-xl" data-accion="nuevo" onClick={nueva} disabled={!idEmpresa}>
              <Plus aria-hidden="true" /> Nueva categoría
            </Button>
          </>
        )}
      />

      <div role="search" aria-label="Filtros de categorías del expediente" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar categorías del expediente</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar…"
            title="Busca por nombre o descripción (para cambiar el orden, borra la búsqueda)" className={BUSCADOR_CAMPO} data-buscar-catalogo />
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

      <section className={TARJETA_TABLA} aria-label="Categorías del expediente">
        <BarraTabla page={page} limit={limit} total={filtradas.length} onPageChange={setPage} onLimitChange={setLimit} />
        {cuerpo}
      </section>

      <CategoriaExpedienteFormDialog
        open={abrirForm}
        setOpen={setAbrirForm}
        categoria={editar}
        idEmpresa={idEmpresa}
        nombreEmpresa={variasEmpresas ? nombreEmpresa : ""}
        categorias={categorias}
        alGuardar={() => mutate()}
      />

      <CategoriaExpedienteDeleteDialog
        categoria={eliminar}
        setCategoria={setEliminar}
        alEliminar={() => mutate()}
      />
    </div>
  );
}
