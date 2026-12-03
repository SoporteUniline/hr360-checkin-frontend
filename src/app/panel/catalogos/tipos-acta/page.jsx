"use client";

// Tipos de acta administrativa (03/12/2026): el catálogo de los tipos con los que se levanta un acta, en Configuración ›
// Catálogos (antes solo se administraban desde el «+» del paso «Persona y tipo de acta», que sigue igual).
// ESTÁNDAR DE LISTAS ADAMIA (docs/estandar-listas.md), igual que Categorías de documentos: EncabezadoPagina con el alta,
// fila de filtros sin tarjeta (buscador, empresa si hay varias, Limpiar) y TARJETA_TABLA con BarraTabla arriba.
// Crear, editar y eliminar en VENTANA CHICA. Eliminar solo si ninguna acta lo usa (el servidor responde 409 si sí).
// Rutas: GET /checador/tipos-actas?id_empresa=, POST /create, PUT y DELETE /:id_tipo_acta.
// Es del módulo base Empleados (actas): siempre se ve, como Actas administrativas.
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { FileWarning, Inbox, Plus, RotateCcw, Search } from "lucide-react";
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
  FILA_FILTROS, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import TipoActaFormDialog from "./TipoActaFormDialog";
import TipoActaDeleteDialog from "./TipoActaDeleteDialog";
import { ACTAS, CLASIFICACIONES, GRAVEDADES, RUTA_TIPOS_ACTA, textoActas } from "./rutas";

// Combobox de la fila de filtros con la forma de SELECT_FILTRO (igual que Tipos de registro).
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";
const normal = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const nombreDe = (lista, valor) => lista.find((o) => o.value === valor)?.label ?? valor ?? "";

export default function TiposActa() {
  const { dataUser } = useAuth();
  const { empresas, idEmpresa, setIdEmpresa } = useEmpresaNomina(dataUser?.id_empresa);
  const [texto, setTexto] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editar, setEditar] = useState(null);
  const [abrirForm, setAbrirForm] = useState(false);
  const [eliminar, setEliminar] = useState(null);

  const llave = idEmpresa ? `${RUTA_TIPOS_ACTA}?id_empresa=${idEmpresa}` : null;
  const { data, error, isLoading, mutate } = useSWR(llave, (url) => axios.get(url).then((r) => r.data), { revalidateOnFocus: false });
  const tipos = useMemo(
    () => (Array.isArray(data?.tipos_actas) ? [...data.tipos_actas] : []).sort((a, b) => String(a.nombre_tipo).localeCompare(String(b.nombre_tipo), "es")),
    [data],
  );

  const q = normal(texto);
  const filtrados = useMemo(
    () => (q ? tipos.filter((t) => normal(t.nombre_tipo).includes(q) || normal(t.descripcion).includes(q)) : tipos),
    [tipos, q],
  );
  const visibles = filtrados.slice((page - 1) * limit, page * limit);
  const nombreEmpresa = empresas.find((e) => e.id === Number(idEmpresa))?.nombre ?? "";
  const variasEmpresas = empresas.length > 1;

  useEffect(() => { setPage(1); }, [texto, idEmpresa, limit]);

  const nuevo = () => { setEditar(null); setAbrirForm(true); };

  let cuerpo;
  if (!idEmpresa || isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando tipos de acta…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar los tipos de acta</p>;
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-catalogo="tipos-acta">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Tipo de acta</th>
              <th scope="col" className={TH}>Clasificación</th>
              <th scope="col" className={TH}>Gravedad</th>
              <th scope="col" className={`${TH} !text-right`}>Actas</th>
              <th scope="col" className={`${TH} w-full`}>Descripción</th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((t) => {
              const usadas = Number(t.usadas) || 0;
              return (
                <tr key={t.id_tipo_acta} className={FILA} data-fila-catalogo={t.id_tipo_acta}>
                  <td className={CELDA_NOMBRE}>{t.nombre_tipo}</td>
                  <td data-clasificacion={t.clasificacion}>{nombreDe(CLASIFICACIONES, t.clasificacion)}</td>
                  <td data-gravedad={t.gravedad}>
                    <span className={etiqueta(t.gravedad === "grave" ? "error" : "neutro")}>{nombreDe(GRAVEDADES, t.gravedad)}</span>
                  </td>
                  <td className="text-right" data-actas={usadas}>{usadas}</td>
                  <td className="max-w-[420px] truncate" title={t.descripcion || undefined}>
                    {t.descripcion || <span className={SECUNDARIO}>Sin descripción</span>}
                  </td>
                  <td className={CELDA_ACCIONES}>
                    <AccionesFila acciones={[
                      { accion: "editar", onClick: () => { setEditar(t); setAbrirForm(true); } },
                      {
                        accion: "eliminar",
                        etiqueta: usadas > 0 ? `Eliminar (lo usan ${textoActas(usadas)})` : "Eliminar",
                        onClick: () => setEliminar(t),
                      },
                    ]} />
                  </td>
                </tr>
              );
            })}
            {visibles.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
                    <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
                    <p className="m-0 text-[13px] text-slate-500">
                      {q ? "No hay tipos de acta para la búsqueda." : "Todavía no hay tipos de acta. Crea el primero con «Nuevo tipo de acta»."}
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
        titulo="Tipos de acta administrativa"
        descripcion="Los tipos que eliges al levantar un acta (falta o sanción, leve o grave)."
        acciones={(
          <>
            <BotonTexto Icono={FileWarning} href={ACTAS} data-accion="ir-actas">Actas administrativas</BotonTexto>
            <Button className="rounded-xl" data-accion="nuevo" onClick={nuevo} disabled={!idEmpresa}>
              <Plus aria-hidden="true" /> Nuevo tipo de acta
            </Button>
          </>
        )}
      />

      <div role="search" aria-label="Filtros de tipos de acta" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar tipos de acta</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar…"
            title="Busca por nombre o descripción" className={BUSCADOR_CAMPO} data-buscar-catalogo />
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

      <section className={TARJETA_TABLA} aria-label="Tipos de acta administrativa">
        <BarraTabla page={page} limit={limit} total={filtrados.length} onPageChange={setPage} onLimitChange={setLimit} />
        {cuerpo}
      </section>

      <TipoActaFormDialog
        open={abrirForm}
        setOpen={setAbrirForm}
        tipo={editar}
        idEmpresa={idEmpresa}
        nombreEmpresa={variasEmpresas ? nombreEmpresa : ""}
        tipos={tipos}
        alGuardar={() => mutate()}
      />

      <TipoActaDeleteDialog
        tipo={eliminar}
        setTipo={setEliminar}
        alEliminar={() => mutate()}
      />
    </div>
  );
}
