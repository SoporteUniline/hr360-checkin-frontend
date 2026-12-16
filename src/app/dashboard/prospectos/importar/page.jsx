"use client";

// Importar prospectos desde Excel o CSV (Dashboard › Ventas). El archivo se lee en el navegador (exceljs para .xlsx), el
// servidor revisa cada fila (empresa, WhatsApp o correo, duplicados con la base y dentro del archivo) y muestra la
// vista previa; al confirmar crea solo las filas «Lista». Pide confirmar que esas personas dieron sus datos para que
// las contacten (constancia por fila). Mismo flujo que /panel/empleados/importar: plantilla → revisar → importar.
// (05/12/2026, estándar de editar: docs/estandar-editar.md) PaginaFormulario con secciones planas de 13 px, la vista
// previa con las clases de las listas (TH, FILA, etiqueta()) y «Importar» en la barra de abajo. Mismas llamadas.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { enqueueSnackbar } from "notistack";
import { Download } from "lucide-react";
import { CANALES, leerCsv } from "@/lib/ventas/reglas.mjs";
import { pedir } from "@/lib/ventas/api";
import { BarraAccionesFormulario, CampoFormulario, Dato, EncabezadoFormulario, PaginaFormulario, SeccionFormulario } from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import { ENLACE, Etiqueta } from "../piezas";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo } from "@/lib/cargaSegura.mjs";

const ENCABEZADOS = ["Empresa", "Contacto", "Puesto", "WhatsApp", "Correo", "Empleados", "Ciudad", "Giro", "Notas"];
const ESTADO = { ok: ["exito", "Lista"], duplicado: ["aviso", "Ya existe"], error: ["error", "Con error"] };
const ARCHIVO = "block w-full text-[13px] text-slate-700 file:mr-3 file:h-9 file:cursor-pointer file:rounded-xl file:border file:border-solid file:border-slate-200 file:bg-white file:px-3.5 file:text-[13px] file:font-semibold file:text-slate-700 hover:file:bg-slate-50 disabled:opacity-60";

async function leerArchivo(archivo) {
  if (/\.csv$/i.test(archivo.name) || archivo.type === "text/csv") return leerCsv(await archivo.text());
  const ExcelJS = (await cargarCodigo(() => import("exceljs"), { que: "el Excel" })).default;
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(await archivo.arrayBuffer());
  const hoja = libro.worksheets[0];
  if (!hoja) return [];
  const texto = (c) => {
    const v = c?.value;
    if (v == null) return "";
    if (typeof v === "object") return String(v.text ?? v.result ?? v.richText?.map((r) => r.text).join("") ?? "");
    return String(v);
  };
  const filas = [];
  let encabezados = null;
  hoja.eachRow({ includeEmpty: false }, (fila) => {
    const celdas = [];
    for (let i = 1; i <= fila.cellCount; i++) celdas.push(texto(fila.getCell(i)).trim());
    if (!encabezados) { encabezados = celdas; return; }
    filas.push(Object.fromEntries(encabezados.map((h, i) => [h, celdas[i] ?? ""])));
  });
  return filas;
}

export default function ImportarProspectos() {
  const router = useRouter();
  const [filas, setFilas] = useState(null);
  const [revision, setRevision] = useState(null);
  const [canal, setCanal] = useState("otro");
  const [consentimiento, setConsentimiento] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const plantilla = () => {
    const csv = `﻿${ENCABEZADOS.join(",")}\r\nTaller Ruiz,Sofía Ruiz,Dueña,33 1111 2233,sofia@ejemplo.mx,26 a 50,"Zapopan, Jalisco",Taller mecánico,Le preocupa la Ley 2027\r\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "plantilla_prospectos_adamia.csv";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const elegir = async (e) => {
    const archivo = e.target.files?.[0];
    setRevision(null);
    setResultado(null);
    if (!archivo) return;
    setTrabajando(true);
    try {
      const leidas = (await leerArchivo(archivo)).slice(0, 2000);
      if (!leidas.length) throw new Error("El archivo no trae filas debajo de los encabezados.");
      setFilas(leidas);
      setRevision(await pedir("/checador/ventas/importar/revisar", { metodo: "POST", cuerpo: { filas: leidas, canal } }));
    } catch (err) {
      enqueueSnackbar(err.message || "No se pudo leer el archivo.", { variant: "error" });
    } finally { setTrabajando(false); }
  };
  const importar = async () => {
    setTrabajando(true);
    try {
      const r = await pedir("/checador/ventas/importar", { metodo: "POST", cuerpo: { filas, canal, consentimiento: true } });
      setResultado(r);
      enqueueSnackbar(`Se importaron ${r.creados} prospectos.`, { variant: "success" });
    } catch (err) {
      enqueueSnackbar(err.message, { variant: "error" });
    } finally { setTrabajando(false); }
  };
  const listas = revision?.resumen?.ok ?? 0;

  return (
    <PaginaFormulario data-pagina="importar-prospectos"
      encabezado={<EncabezadoFormulario volver={{ href: "/dashboard/prospectos", texto: "Prospectos" }} migas="Importar" titulo="Importar prospectos"
        subtitulo="Sube un Excel (.xlsx) o CSV. Cada fila necesita la empresa y un WhatsApp o correo. Los que ya existen no se duplican." />}
      barra={<BarraAccionesFormulario cancelar={{ texto: resultado ? "Volver a prospectos" : "Cancelar", onClick: () => router.push("/dashboard/prospectos") }}
        principal={revision && listas && !resultado ? { texto: trabajando ? "Importando…" : `Importar ${listas} prospectos`, onClick: importar, cargando: trabajando, deshabilitado: !consentimiento, clave: "importar" } : null}
        aviso={revision && listas && !resultado && !consentimiento ? "Confirma abajo que te dieron sus datos para poder importar." : null} />}>
      <SeccionFormulario titulo="Archivo" descripcion={`Columnas: ${ENCABEZADOS.join(", ")}. También reconoce «Teléfono», «Email» o «Nombre».`} columnas={3}>
        <Dato etiqueta="1. Plantilla">
          <BotonTexto variante="secundario" Icono={Download} onClick={plantilla}>Descargar plantilla</BotonTexto>
        </Dato>
        <CampoFormulario id="importar-canal" etiqueta="2. ¿De dónde salieron?">
          {(c) => (
            <select {...c} value={canal} onChange={(e) => setCanal(e.target.value)}>
              {CANALES.filter((x) => x.clave !== "partner").map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}
            </select>
          )}
        </CampoFormulario>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="importar-archivo" className="text-[13px] font-semibold text-slate-900">3. Elegir archivo</label>
          <input id="importar-archivo" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={elegir} className={ARCHIVO} disabled={trabajando} />
        </div>
      </SeccionFormulario>

      {trabajando && !revision ? <p role="status" className="m-0 text-[13px] text-slate-700">Revisando el archivo…</p> : null}

      {revision ? (
        <SeccionFormulario titulo="Vista previa" columnas={1}
          descripcion={`${revision.resumen.ok} listas · ${revision.resumen.duplicados} ya existen · ${revision.resumen.errores} con error`}>
          <div className={TARJETA_TABLA}>
            <div className={`${DESPLAZA_TABLA} max-h-[480px] overflow-y-auto`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Fila</th>
                    <th scope="col" className={TH}>Empresa</th>
                    <th scope="col" className={TH}>Contacto</th>
                    <th scope="col" className={TH}>Estado</th>
                    <th scope="col" className={TH}>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {revision.filas.slice(0, 500).map((r) => (
                    <tr key={r.fila} className={FILA}>
                      <td className={`${CELDA_NOMBRE} tabular-nums`}>{r.fila}</td>
                      <td className="max-w-[240px] truncate font-semibold text-slate-800">{r.datos?.empresa || "—"}</td>
                      <td className="max-w-[240px] truncate">{r.datos?.contacto || r.datos?.correo || r.datos?.celular || "—"}</td>
                      <td><Etiqueta tono={ESTADO[r.estado][0]}>{ESTADO[r.estado][1]}</Etiqueta></td>
                      <td className="max-w-[360px] truncate" title={r.mensaje || undefined}>{r.mensaje || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {resultado ? (
            <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-green-200 bg-estado-exito px-4 py-2.5 text-[13px] text-green-800">
              <span className="font-semibold">{`Listo: ${resultado.creados} prospectos nuevos. ${resultado.omitidos.length} filas no se importaron.`}</span>
              <Link href="/dashboard/prospectos" className={ENLACE}>Ver prospectos</Link>
            </div>
          ) : listas ? (
            <label htmlFor="importar-consentimiento" className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-900">
              <input id="importar-consentimiento" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-brand" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)} />
              <span>Estas personas me dieron sus datos para que las contacte (llamada, WhatsApp, evento). No las inscribe a noticias.</span>
            </label>
          ) : null}
        </SeccionFormulario>
      ) : null}
    </PaginaFormulario>
  );
}
