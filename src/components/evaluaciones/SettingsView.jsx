"use client";
import { useState } from "react";
import Link from "next/link";
import { SECCIONES_CONFIGURACION } from "@/lib/evaluaciones/vistas.mjs";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import {
  Heading,
  Panel,
  Field,
  Input,
  Select,
  Toggle,
  Button,
  DataTable,
  Notice,
  Confirm,
  QueryState,
  PILA,
  FILTROS,
  SearchInput,
  REJILLA_3,
  ANCHO_2,
  FormularioEv,
} from "./ui";
import { EstadoWhatsapp } from "./InsightViews";
const labels = {
  employeeScore: "Colaborador puede ver su puntaje",
  employeeCategories: "Colaborador puede ver categorías",
  employeeComments: "Colaborador puede ver comentarios",
  employeePlan: "Colaborador puede ver su plan",
  managerResults: "Jefe puede ver resultados publicados",
  requireApproval: "Exigir aprobación antes de publicar",
  requireReceipt: "Solicitar confirmación de recibido",
  anonymousPeers: "Respuestas de pares anónimas",
  anonymousAscending: "Respuestas ascendentes anónimas",
  // (26/11/2026, desemp1) Opciones nuevas (apagadas = como siempre).
  whatsappNotices: "Avisos por WhatsApp además del correo",
  aiManagerDraft: "Jefes pueden pedir un borrador a Adamia AI",
  privacyNoticeRequired: "Pedir leer el aviso de privacidad antes de enviar",
  closeWithAvailable: "Al cerrar incompleta, calcular con lo respondido",
};
const hints = {
  whatsappNotices: "Por responder, resultado publicado y acuse pendiente. Usa el número de notificaciones de ADAMIA.",
  aiManagerDraft: "La IA sugiere; el jefe revisa y envía. Usa créditos de Adamia AI.",
  closeWithAvailable: "Pendiente de decisión: apagado, la calificación queda vacía mientras falte alguna respuesta.",
};
// Configuración en tres vistas con su dirección: Valores iniciales (/configuracion),
// Niveles (/configuracion/niveles) y Acceso al módulo (/configuracion/acceso).
export function SettingsView({ seccion = SECCIONES_CONFIGURACION[0] }) {
  const { href } = useEvaluations();
  return (
    <>
      <Heading title="Configuración de evaluaciones" description={seccion.descripcion} />
      {/* Secciones de Configuración con las pestañas de la ficha (PestanasFicha), como enlaces con su dirección. */}
      <nav
        className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]"
        aria-label="Secciones de configuración"
      >
        {SECCIONES_CONFIGURACION.map((s) => {
          const activa = s.path === seccion.path;
          return (
            <Link
              key={s.path}
              href={href(s.path)}
              aria-current={activa ? "page" : undefined}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] no-underline transition-colors ${activa ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}
            >
              {s.texto}
            </Link>
          );
        })}
      </nav>
      {/* (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Campos en línea y grillas de 3 sin renglones a
          medias: los interruptores en 3 columnas (planos) con «Mínimo de respuestas» en 2 ; Nivel | Orden | botones ;
          Perfil | Tipo de cuenta | Identificador. */}
      <FormularioEv>
        {seccion.path === "configuracion" && <InitialSettings />}
        {seccion.path === "configuracion" && <EstadoWhatsapp />}
        {seccion.path === "configuracion/niveles" && <Levels />}
        {seccion.path === "configuracion/acceso" && <Permissions />}
      </FormularioEv>
    </>
  );
}
function InitialSettings() {
  const query = useEvaluationQuery("/settings");
  return (
    <QueryState query={query}>
      {query.data && (
        <SettingsEditor key={query.data.version} initial={query.data} />
      )}
    </QueryState>
  );
}
function SettingsEditor({ initial }) {
  const { api, perform, busy } = useEvaluations(),
    [config, setConfig] = useState(initial.config);
  return (
    <Panel title="Permisos y confidencialidad">
      <div className={PILA}>
        <div className={`${REJILLA_3} gap-y-2`}>
        {Object.entries(labels).map(([key, label]) => (
          <Toggle
            key={key}
            separado={false}
            className="py-1.5"
            label={label}
            hint={hints[key]}
            checked={config[key]}
            onChange={(value) => setConfig((c) => ({ ...c, [key]: value }))}
          />
        ))}
        <Field label="Mínimo de respuestas para perspectivas anónimas" className={ANCHO_2}>
          <Input
            type="number"
            min={3}
            max={20}
            value={config.minimumResponses}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                minimumResponses: Number(e.target.value),
              }))
            }
          />
        </Field>
        </div>
        <Notice>
          Una campaña existente conserva su configuración. Estos valores se
          aplican a campañas nuevas.
        </Notice>
        <Button
          disabled={busy}
          className="self-start"
          onClick={() =>
            perform(
              () =>
                api.mutate("PATCH", "/settings", config, {
                  version: initial.version,
                }),
              "Preferencias guardadas"
            )
          }
        >
          Guardar preferencias
        </Button>
      </div>
    </Panel>
  );
}
function Levels() {
  const { api, perform, busy } = useEvaluations(),
    query = useEvaluationQuery("/levels");
  const [edit, setEdit] = useState({ nombre: "", orden: 1 }),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(10),
    [q, setQ] = useState(""),
    [remove, setRemove] = useState(null);
  const people = useEvaluationQuery("/people", { page, pageSize: limit, q });
  async function save() {
    if (
      await perform(
        () =>
          api.mutate(
            edit.id ? "PATCH" : "POST",
            edit.id ? `/levels/${edit.id}` : "/levels",
            { nombre: edit.nombre, orden: Number(edit.orden) }
          ),
        "Nivel guardado"
      )
    )
      setEdit({ nombre: "", orden: 1 });
  }
  return (
    <>
      <Panel title="Niveles jerárquicos">
        <QueryState query={query}>
          <DataTable
            etiqueta="Niveles jerárquicos"
            rows={query.data || []}
            columns={[
              {
                key: "name",
                label: "Nivel",
                render: (l) => l.name || l.nombre,
              },
              {
                key: "order",
                label: "Orden",
                render: (l) => l.order ?? l.orden,
              },
            ]}
            acciones={(l) => [
              {
                accion: "editar",
                onClick: () =>
                  setEdit({
                    id: l.id,
                    nombre: l.name || l.nombre,
                    orden: l.order ?? l.orden,
                  }),
              },
              { accion: "eliminar", onClick: () => setRemove(l) },
            ]}
          />
        </QueryState>
        <div className={REJILLA_3}>
          <Field label={edit.id ? "Editar nivel" : "Nuevo nivel"}>
            <Input
              value={edit.nombre}
              onChange={(e) =>
                setEdit((v) => ({ ...v, nombre: e.target.value }))
              }
            />
          </Field>
          <Field label="Orden">
            <Input
              type="number"
              value={edit.orden}
              onChange={(e) =>
                setEdit((v) => ({ ...v, orden: e.target.value }))
              }
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2 md:self-end">
          <Button disabled={busy || !edit.nombre.trim()} onClick={save}>
            Guardar nivel
          </Button>
          {edit.id && (
            <Button
              variant="ghost"
              onClick={() => setEdit({ nombre: "", orden: 1 })}
            >
              Cancelar edición
            </Button>
          )}
          </div>
        </div>
      </Panel>
      <Panel title="Asignar nivel a colaboradores">
        <div role="search" aria-label="Buscar colaborador" className={FILTROS}>
          <SearchInput
            value={q}
            placeholder="Buscar colaborador"
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
          />
        </div>
        <QueryState query={people}>
          <DataTable
            etiqueta="Nivel de cada colaborador"
            query={people}
            page={page}
            setPage={setPage}
            limit={limit}
            setLimit={(n) => {
              setLimit(n);
              setPage(1);
            }}
            rows={people.data || []}
            columns={[
              { key: "name", label: "Colaborador" },
              {
                key: "levelId",
                label: "Nivel",
                render: (p) => (
                  <Select
                    label={`Nivel de ${p.name}`}
                    variante="caja"
                    className="w-auto min-w-[180px]"
                    disabled={busy}
                    value={p.levelId ?? ""}
                    onChange={(e) =>
                      perform(
                        () =>
                          api.mutate("PUT", `/people/${p.id}/level`, {
                            levelId: e.target.value
                              ? Number(e.target.value)
                              : null,
                          }),
                        "Nivel asignado"
                      )
                    }
                  >
                    <option value="">Sin nivel</option>
                    {(query.data || []).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name || l.nombre}
                      </option>
                    ))}
                  </Select>
                ),
              },
            ]}
          />
        </QueryState>
      </Panel>
      <Confirm
        open={!!remove}
        onOpenChange={() => setRemove(null)}
        title="Eliminar nivel"
        description="Solo se puede eliminar si no tiene colaboradores asignados."
        onConfirm={async () => {
          if (
            await perform(
              () => api.mutate("DELETE", `/levels/${remove.id}`),
              "Nivel eliminado"
            )
          )
            setRemove(null);
        }}
      />
    </>
  );
}
function Permissions() {
  const { api, perform, busy, capabilities } = useEvaluations(),
    query = useEvaluationQuery("/permissions");
  const [perfil, setPerfil] = useState("rh"),
    [type, setType] = useState("idUsuario"),
    [id, setId] = useState(""),
    [remove, setRemove] = useState(null);
  return (
    <Panel title="Acceso de RH y Dirección">
      <div className={PILA}>
        <Notice>
          Tu perfil actual: {capabilities.profile}. El servidor verifica todos
          los accesos.
        </Notice>
        <QueryState query={query}>
          <DataTable
            etiqueta="Accesos al módulo"
            rows={query.data || []}
            columns={[
              { key: "perfil", label: "Perfil" },
              { key: "idUsuario", label: "Usuario" },
              { key: "idEmpleado", label: "Empleado" },
            ]}
            acciones={(p) => [{ accion: "eliminar", etiqueta: "Revocar", onClick: () => setRemove(p) }]}
          />
        </QueryState>
        <div className={REJILLA_3}>
          <Field label="Perfil">
            <Select value={perfil} onChange={(e) => setPerfil(e.target.value)}>
              <option value="rh">Recursos Humanos</option>
              <option value="direccion">Dirección</option>
            </Select>
          </Field>
          <Field label="Tipo de cuenta">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="idUsuario">Usuario de panel</option>
              <option value="idEmpleado">Empleado</option>
            </Select>
          </Field>
          <Field label="Identificador de la cuenta">
            <Input
              type="number"
              min={1}
              value={id}
              onChange={(e) => setId(e.target.value)}
            />
          </Field>
        </div>
        <Button
          className="self-start"
          disabled={busy || !(Number(id) > 0)}
          onClick={async () => {
            if (
              await perform(
                () =>
                  api.mutate("POST", "/permissions", {
                    perfil,
                    [type]: Number(id),
                  }),
                "Permiso asignado"
              )
            )
              setId("");
          }}
        >
          Asignar permiso
        </Button>
      </div>
      <Confirm
        open={!!remove}
        onOpenChange={() => setRemove(null)}
        title="Revocar permiso"
        description="Se retirará este acceso explícito al módulo."
        onConfirm={async () => {
          if (
            await perform(
              () => api.mutate("DELETE", `/permissions/${remove.id}`),
              "Permiso revocado"
            )
          )
            setRemove(null);
        }}
      />
    </Panel>
  );
}
