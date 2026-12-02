"use client";
// Ajustes › Relojes checadores (01/12/2026): la empresa (dueño o RH con permiso de Asistencias) da de alta, ve y prueba
// sus relojes físicos ZKTeco y Hikvision sin pedírselo a soporte. Lista del estándar (docs/estandar-listas.md): encabezado,
// tabla en TARJETA_TABLA con «Último evento» y su resultado, interruptor «Activo» y acciones por fila (editar nombre,
// configurar y probar, credenciales de Hikvision, eliminar). «Agregar reloj» abre el asistente en página
// (/panel/integraciones/relojes/nuevo, AsistenteReloj.jsx). Quien tiene varias empresas elige la empresa arriba; el
// servidor solo deja ver y cambiar los relojes de las empresas de la sesión. Reglas y textos: src/lib/relojes/relojes.mjs.
import { useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import { BookOpen, KeyRound, Plus, Wrench } from "lucide-react";
import axios from "@/lib/axios";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { CampoFormulario, EncabezadoPagina, VentanaChica } from "@/components/formulario";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { MARCAS, errorNombre, resultadoUltimo } from "@/lib/relojes/relojes.mjs";
import useRelojes from "./useRelojes";
import { UltimoEvento, VentanaCredenciales } from "./Piezas";

const errorDe = (e, porDefecto) => e?.response?.data?.error || porDefecto;
const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700";
export const RUTA_RELOJES = "/panel/integraciones/relojes";
export const GUIA_RELOJES = "/ayuda/reloj-checador/checadores-fisicos";

/**
 * Tabla de relojes (escritorio) y lista de renglones (celular). Props:
 *   relojes      lista de unirRelojes.
 *   conEmpresa   muestra la columna Empresa (Admin).
 *   hrefProbar   (reloj) => URL del asistente en «Configurar el reloj».
 *   hrefDetalle  (reloj) => URL del detalle (checadas recibidas y personas); el nombre y «Ver detalle» lo abren.
 *   alCambiar    { activo(reloj), editar(reloj), credenciales(reloj), eliminar(reloj) }.
 */
const accionesDe = (r, hrefProbar, alCambiar, hrefDetalle) => [
  { accion: "ver", etiqueta: "Ver detalle", href: hrefDetalle?.(r), oculto: !hrefDetalle },
  { accion: "editar", etiqueta: "Editar nombre", onClick: () => alCambiar.editar(r) },
  { accion: "probar", etiqueta: "Configurar y probar", Icono: Wrench, href: hrefProbar(r) },
  { accion: "credenciales", etiqueta: "Generar credenciales", Icono: KeyRound, onClick: () => alCambiar.credenciales(r), oculto: r.marca !== "hikvision" },
  { accion: "eliminar", onClick: () => alCambiar.eliminar(r) },
];

// Celular (< 1024 px): un renglón por reloj con todo a la vista (el aviso no depende de pasar el cursor).
function ListaMovil({ relojes, conEmpresa, hrefProbar, alCambiar, hrefDetalle }) {
  return (
    <ul className="m-0 list-none divide-y divide-slate-100 border-y border-slate-100 p-0 lg:hidden" aria-label="Relojes checadores">
      {relojes.map((r) => {
        const aviso = resultadoUltimo(r);
        return (
          <li key={r.clave} data-reloj-tarjeta={r.clave} className="flex flex-col gap-1.5 py-3 text-[13px] text-slate-700">
            <div className="flex items-center justify-between gap-3">
              {hrefDetalle
                ? <Link href={hrefDetalle(r)} className="min-w-0 truncate font-semibold text-[#2563eb] hover:underline">{r.nombre ?? "Sin nombre"}</Link>
                : <span className="min-w-0 truncate font-semibold text-slate-800">{r.nombre ?? "Sin nombre"}</span>}
              <Switch checked={r.activo} onCheckedChange={() => alCambiar.activo(r)} aria-label={`Activo: ${r.nombre ?? r.serie}`} />
            </div>
            <span>{MARCAS[r.marca].nombre} · <span className="font-mono">{r.serie}</span>{conEmpresa ? ` · ${r.empresa}` : ""}</span>
            <UltimoEvento reloj={r} />
            {aviso.ayuda && ["aviso", "error"].includes(aviso.tono) ? <span className="text-slate-600">{aviso.ayuda}</span> : null}
            <AccionesFila max={5} className="-ml-1.5" acciones={accionesDe(r, hrefProbar, alCambiar, hrefDetalle).map((a) => ({ ...a, "data-tamano": "icon" }))} />
          </li>
        );
      })}
    </ul>
  );
}

export function TablaRelojes({ relojes, conEmpresa = false, hrefProbar, alCambiar, hrefDetalle = null }) {
  const columnas = ["Nombre", "Número de serie", "Marca", ...(conEmpresa ? ["Empresa"] : []), "Último evento", "Activo"];
  return (
    <>
    <ListaMovil relojes={relojes} conEmpresa={conEmpresa} hrefProbar={hrefProbar} alCambiar={alCambiar} hrefDetalle={hrefDetalle} />
    <div className={`${TARJETA_TABLA} hidden lg:block`}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" style={{ minWidth: conEmpresa ? 980 : 860 }} aria-label="Relojes checadores">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c} scope="col" className={i === 0 ? TH_NOMBRE : TH}>{c}</th>)}
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {relojes.map((r) => {
              const aviso = resultadoUltimo(r);
              return (
                <tr key={r.clave} className={FILA} data-reloj={r.clave}>
                  <td className={CELDA_NOMBRE}>
                    {hrefDetalle
                      ? <Link href={hrefDetalle(r)} className="text-[#2563eb] hover:underline" data-abrir-detalle>{r.nombre ?? "Sin nombre"}</Link>
                      : r.nombre ?? <span className={SECUNDARIO}>Sin nombre</span>}
                  </td>
                  <td className="font-mono">{r.serie}</td>
                  <td>{MARCAS[r.marca].nombre}</td>
                  {conEmpresa ? <td>{r.empresa}</td> : null}
                  <td title={aviso.ayuda ?? undefined}><UltimoEvento reloj={r} /></td>
                  <td>
                    <Switch checked={r.activo} onCheckedChange={() => alCambiar.activo(r)} aria-label={`Activo: ${r.nombre ?? r.serie}`} />
                  </td>
                  <td className={CELDA_ACCIONES}>
                    <AccionesFila max={5} acciones={accionesDe(r, hrefProbar, alCambiar, hrefDetalle)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}

/**
 * Estado y ventanas de las acciones de la tabla (encender/apagar, nombre, credenciales, eliminar). recargar() al terminar.
 * Devuelve { alCambiar, ventanas } para usarlas con TablaRelojes.
 */
export function useAccionesRelojes(recargar) {
  const { enqueueSnackbar } = useSnackbar();
  const [editar, setEditar] = useState(null);
  const [nombre, setNombre] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [eliminar, setEliminar] = useState(null);
  const [pedirCred, setPedirCred] = useState(null);
  const [credenciales, setCredenciales] = useState(null);
  const api = (r) => `${MARCAS[r.marca].api}/${r.id}`;
  const nombreDe = (r) => r.nombre ?? r.serie;

  const alCambiar = {
    activo: async (r) => {
      try {
        await axios.put(`${api(r)}/toggle`, { activo: !r.activo });
        await recargar();
        enqueueSnackbar(r.activo ? `«${nombreDe(r)}» quedó apagado: ADAMIA no tomará sus checadas.` : `«${nombreDe(r)}» quedó activo.`, { variant: "success" });
      } catch (e) {
        enqueueSnackbar(errorDe(e, "No se pudo cambiar el estado del reloj."), { variant: "error" });
      }
    },
    editar: (r) => { setEditar(r); setNombre(r.nombre ?? ""); },
    credenciales: (r) => setPedirCred(r),
    eliminar: (r) => setEliminar(r),
  };

  const guardarNombre = async () => {
    const r = editar;
    setGuardando(true);
    try {
      await axios.put(api(r), { id_empresa: r.idEmpresa, nombre: nombre.trim() || null });
      await recargar();
      setEditar(null);
      enqueueSnackbar("Nombre guardado.", { variant: "success" });
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudo guardar el nombre."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const generar = async () => {
    const r = pedirCred;
    setPedirCred(null);
    try {
      const { data } = await axios.post(`${api(r)}/credenciales`, {});
      setCredenciales({ nombre: r.nombre, serie: r.serie, ...data.credentials });
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudieron generar las credenciales."), { variant: "error" });
    }
  };

  const confirmarEliminar = async () => {
    const r = eliminar;
    setEliminar(null);
    try {
      await axios.delete(api(r));
      await recargar();
      enqueueSnackbar(`«${nombreDe(r)}» se eliminó. Sus checadas ya no llegarán a ADAMIA.`, { variant: "success" });
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudo eliminar el reloj."), { variant: "error" });
    }
  };

  const errorNom = errorNombre(nombre);
  const ventanas = (
    <>
      <VentanaChica abierta={Boolean(editar)} alCambiar={(a) => { if (!a) setEditar(null); }} titulo="Nombre del reloj"
        descripcion={editar ? `${MARCAS[editar.marca].nombre} · ${editar.serie}` : null} alGuardar={guardarNombre} guardando={guardando} deshabilitado={Boolean(errorNom)}>
        <CampoFormulario id="reloj-nombre" etiqueta="Nombre" ayuda="Para reconocerlo en la lista, por ejemplo «Entrada principal»." error={errorNom}>
          {(p) => <input {...p} value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} autoFocus />}
        </CampoFormulario>
      </VentanaChica>

      <AlertDialog open={Boolean(pedirCred)} onOpenChange={(a) => { if (!a) setPedirCred(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Generar credenciales nuevas?</AlertDialogTitle>
            <AlertDialogDescription>
              Las de antes de «{pedirCred ? nombreDe(pedirCred) : ""}» dejan de funcionar al momento: tendrás que escribir las nuevas en el reloj para que siga mandando checadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={generar}>Generar credenciales</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <VentanaCredenciales datos={credenciales} alCerrar={() => setCredenciales(null)} />

      <AlertDialog open={Boolean(eliminar)} onOpenChange={(a) => { if (!a) setEliminar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar «{eliminar ? nombreDe(eliminar) : ""}»?</AlertDialogTitle>
            <AlertDialogDescription>
              ADAMIA dejará de tomar las checadas de este reloj. Las checadas que ya llegaron no se borran. Para volver a usarlo tendrás que agregarlo otra vez.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={confirmarEliminar}>Eliminar reloj</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
  return { alCambiar, ventanas };
}

export default function RelojesEmpresa() {
  const empresa = useEmpresaNomina();
  const { relojes, cargando, error, recargar } = useRelojes(empresa.idEmpresa, { activo: Boolean(empresa.idEmpresa) });
  const { alCambiar, ventanas } = useAccionesRelojes(recargar);
  const nuevo = `${RUTA_RELOJES}/nuevo${empresa.idEmpresa ? `?empresa=${empresa.idEmpresa}` : ""}`;
  const conProblema = relojes.filter((r) => r.activo && ["aviso", "error"].includes(resultadoUltimo(r).tono)).length;

  return (
    <div className="w-full space-y-5 p-1 text-[13px] text-slate-700" data-vista="relojes">
      <EncabezadoPagina titulo="Relojes checadores"
        descripcion="Relojes físicos ZKTeco y Hikvision que mandan sus checadas a ADAMIA. Agrégalos tú con el asistente y pruébalos en el momento."
        acciones={(
          <div className="flex flex-wrap items-center gap-2">
            <SelectorEmpresa {...empresa} />
            <BotonTexto Icono={BookOpen} href={GUIA_RELOJES} target="_blank">Ver la guía</BotonTexto>
            <BotonTexto variante="primario" Icono={Plus} href={nuevo} disabled={!empresa.idEmpresa}>Agregar reloj</BotonTexto>
          </div>
        )} />

      {error ? <AvisoFicha tono="error">{errorDe(error, "No se pudieron cargar los relojes.")}</AvisoFicha> : null}
      {!error && conProblema ? (
        <AvisoFicha>
          {conProblema === 1 ? "Un reloj activo no tiene checadas o su última checada no se registró." : `${conProblema} relojes activos no tienen checadas o su última checada no se registró.`} Pasa el cursor por su «Último evento» o usa «Configurar y probar».
        </AvisoFicha>
      ) : null}

      {cargando ? <p role="status" className="m-0 text-[13px] text-slate-500">Cargando relojes…</p>
        : !relojes.length && !error ? (
          <div className={NOTA} data-sin-relojes>
            <b>Todavía no tienes relojes.</b> Agrega el primero con «Agregar reloj»: el asistente te dice qué escribir en el reloj y lo pruebas con una checada.
          </div>
        ) : relojes.length ? (
          <TablaRelojes relojes={relojes} alCambiar={alCambiar} hrefDetalle={(r) => `${RUTA_RELOJES}/${r.clave}`}
            hrefProbar={(r) => `${RUTA_RELOJES}/nuevo?empresa=${r.idEmpresa}&reloj=${r.clave}`} />
        ) : null}

      {ventanas}
    </div>
  );
}
