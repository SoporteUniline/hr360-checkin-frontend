"use client";

// Catálogos de reclutamiento. Sucursales = catálogo «Sucursales» de la empresa (solo lectura aquí); modalidades =
// las tres base de ADAMIA más las propias de la empresa.
// Estándar ADAMIA de configuración (docs/homologacion.md, 01/12/2026): ancho completo, secciones planas (SeccionFicha)
// y cada catálogo en una tabla estándar. (03/12/2026) Las modalidades propias se editan y eliminan desde su fila
// (ModalidadDialogs.jsx); las base no.
import { useState } from "react";
import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { Button } from "@/components/ui/button";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  CELDA_ACCIONES,
  SECUNDARIO,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { normalize } from "@/lib/reclutamiento/model";
import { Modal } from "./RecruitmentUI";
import { ModalidadDeleteDialog, ModalidadFormDialog } from "./ModalidadDialogs";

const BOTON = "h-9 rounded-xl text-[13px]";

export default function CatalogDialog({ data, onSave, onUpdate, onDelete, onClose, embedded = false }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const editable = Boolean(onUpdate && onDelete);
  const [name, setName] = useState("");
  const [requiresBranch, setRequiresBranch] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const contenido = (
    <div className="space-y-5" data-catalogos-reclutamiento="">
      <SeccionFicha
        primera
        titulo="Sucursales"
        subtitulo="La ubicación de la vacante se toma de tus Sucursales."
        acciones={
          <Button variant="outline" className={BOTON} asChild>
            <Link href="/panel/catalogos/unidades-de-negocio">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Administrar sucursales
            </Link>
          </Button>
        }
      >
        {data.branches.length ? (
          <div className={TARJETA_TABLA}>
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Sucursal</th>
                    <th scope="col" className={TH}>Dirección</th>
                  </tr>
                </thead>
                <tbody>
                  {data.branches.map((branch) => (
                    <tr key={branch.id} className={FILA}>
                      <td className={CELDA_NOMBRE}>{branch.name}</td>
                      <td>{branch.address || <span className={SECUNDARIO}>Sin dirección</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="m-0 text-[13px] text-slate-500">
            Aún no tienes sucursales. Agrégalas para publicar vacantes presenciales.
          </p>
        )}
      </SeccionFicha>
      <SeccionFicha titulo="Modalidades" subtitulo="Cada modalidad indica si requiere sucursal.">
        <div className={TARJETA_TABLA}>
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Modalidad</th>
                  <th scope="col" className={TH}>Sucursal</th>
                  <th scope="col" className={TH}>Origen</th>
                  {editable ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
                </tr>
              </thead>
              <tbody>
                {data.modalities.map((modality) => (
                  <tr key={modality.id} className={FILA} data-fila-modalidad={modality.id}>
                    <td className={CELDA_NOMBRE}>{modality.name}</td>
                    <td>{modality.requiresBranch ? "Con sucursal" : "Sucursal opcional"}</td>
                    <td>
                      <span className={etiqueta(modality.own ? "info" : "neutro")}>{modality.own ? "Propia" : "Base"}</span>
                    </td>
                    {editable ? (
                      <td className={CELDA_ACCIONES}>
                        {modality.own ? (
                          <AccionesFila acciones={[
                            { accion: "editar", onClick: () => setEditing(modality) },
                            { accion: "eliminar", onClick: () => setDeleting(modality) },
                          ]} />
                        ) : (
                          <span className={`${SECUNDARIO} text-[12px]`} title="Las modalidades base son de ADAMIA y no se cambian">—</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <form
          className="mt-5 grid gap-x-5 gap-y-4 md:grid-cols-3"
          data-agregar-modalidad=""
          onSubmit={async (event) => {
            event.preventDefault();
            if (!name.trim() || saving) return;
            if (data.modalities.some((item) => normalize(item.name) === normalize(name.trim()))) {
              setError("Ya existe una modalidad con ese nombre.");
              return;
            }
            setSaving(true);
            const answer = await onSave({ nombre: name.trim(), requiere_sucursal: requiresBranch });
            setSaving(false);
            if (answer?.ok) {
              setName("");
              setError("");
            } else setError(answer?.message || "No se pudo guardar esta modalidad.");
          }}
        >
          {/* (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Alta en línea en la grilla de 3: Agregar
              modalidad (campo en línea, etiqueta negra arriba) | Requiere una sucursal | botón. */}
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="modalidad-nueva" className="text-[13px] font-semibold text-slate-900">
              Agregar modalidad
            </label>
            <input
              id="modalidad-nueva"
              required
              value={name}
              maxLength={40}
              placeholder="Ej. En campo"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "modalidad-nueva-error" : undefined}
              onChange={(event) => setName(event.target.value)}
              className="h-9 w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-0.5 text-[16px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#2563eb] focus:shadow-[inset_0_-1px_0_0_#2563eb] aria-[invalid=true]:border-red-600 aria-[invalid=true]:shadow-[inset_0_-1px_0_0_#dc2626] md:text-[13px]"
            />
          </div>
          <label className="flex h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold text-slate-900 md:h-9 md:self-end">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#2563eb]"
              checked={requiresBranch}
              onChange={(event) => setRequiresBranch(event.target.checked)}
            />
            Requiere una sucursal
          </label>
          <div className="md:self-end">
            <Button type="submit" variant="outline" className={BOTON} loading={saving} disabled={saving}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar modalidad
            </Button>
          </div>
          {error && (
            <p id="modalidad-nueva-error" role="alert" className="m-0 text-[12.5px] font-medium text-red-600 md:col-span-3">
              {error}
            </p>
          )}
        </form>
      </SeccionFicha>
      {editable ? (
        <>
          <ModalidadFormDialog modalidad={editing} modalidades={data.modalities} onClose={() => setEditing(null)} onUpdate={onUpdate} />
          <ModalidadDeleteDialog modalidad={deleting} onClose={() => setDeleting(null)} onDelete={onDelete} />
        </>
      ) : null}
    </div>
  );
  if (embedded) return contenido;
  return (
    <Modal
      title="Catálogos de la vacante"
      description="Ubicación y modalidad son datos independientes."
      onClose={onClose}
      footer={
        <>
          <span className="text-[13px] text-slate-500">Los cambios los ve todo tu equipo.</span>
          <Button variant="outline" onClick={onClose}>
            Listo
          </Button>
        </>
      }
    >
      {contenido}
    </Modal>
  );
}
