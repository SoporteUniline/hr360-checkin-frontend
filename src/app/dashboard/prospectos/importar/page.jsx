"use client";

// Importar prospectos desde Excel o CSV (Dashboard › Ventas). El archivo se lee en el navegador (exceljs para .xlsx), el
// servidor revisa cada fila (empresa, WhatsApp o correo, duplicados con la base y dentro del archivo) y muestra la
// vista previa; al confirmar crea solo las filas «Lista». Pide confirmar que esas personas dieron sus datos para que
// las contacten (constancia por fila). Mismo flujo que /panel/empleados/importar: plantilla → revisar → importar.
import { useState } from "react";
import Link from "next/link";
import { enqueueSnackbar } from "notistack";
import { CANALES, leerCsv } from "@/lib/ventas/reglas.mjs";
import { pedir } from "@/lib/ventas/api";
import { CAMPO, Campo, Etiqueta, PRIMARIO, SECUNDARIO, TARJETA } from "../piezas";

const ENCABEZADOS = ["Empresa", "Contacto", "Puesto", "WhatsApp", "Correo", "Empleados", "Ciudad", "Giro", "Notas"];
const ESTADO = { ok: ["exito", "Lista"], duplicado: ["aviso", "Ya existe"], error: ["error", "Con error"] };

async function leerArchivo(archivo) {
  if (/\.csv$/i.test(archivo.name) || archivo.type === "text/csv") return leerCsv(await archivo.text());
  const ExcelJS = (await import("exceljs")).default;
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

  return (
    <div data-pagina="importar-prospectos" className="grid min-w-0 gap-6 text-base text-[#0B1033]">
      <header className="grid gap-1">
        <p><Link href="/dashboard/prospectos" className="inline-flex min-h-12 items-center font-bold text-[#1E40C4] underline underline-offset-4">← Prospectos</Link></p>
        <h1 className="text-[1.75rem] font-bold leading-tight">Importar prospectos</h1>
        <p className="text-[#4B5563]">Sube un Excel (.xlsx) o CSV. Cada fila necesita la empresa y un WhatsApp o correo. Los que ya existen no se duplican.</p>
      </header>

      <section className={`${TARJETA} grid gap-4 p-5 md:grid-cols-3`} aria-label="Pasos">
        <div className="grid content-start gap-2">
          <h2 className="text-[1.2rem] font-bold">1. Plantilla</h2>
          <p className="text-[#4B5563]">{`Columnas: ${ENCABEZADOS.join(", ")}. También reconoce «Teléfono», «Email» o «Nombre».`}</p>
          <button type="button" className={SECUNDARIO} onClick={plantilla}>Descargar plantilla</button>
        </div>
        <div className="grid content-start gap-2">
          <h2 className="text-[1.2rem] font-bold">2. Origen</h2>
          <Campo etiqueta="¿De dónde salieron?" id="importar-canal">
            <select id="importar-canal" className={CAMPO} value={canal} onChange={(e) => setCanal(e.target.value)}>
              {CANALES.filter((c) => c.clave !== "partner").map((c) => <option key={c.clave} value={c.clave}>{c.nombre}</option>)}
            </select>
          </Campo>
        </div>
        <div className="grid content-start gap-2">
          <h2 className="text-[1.2rem] font-bold">3. Archivo</h2>
          <label htmlFor="importar-archivo" className="font-bold">Elegir archivo</label>
          <input id="importar-archivo" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={elegir} className="min-h-12 text-base" disabled={trabajando} />
        </div>
      </section>

      {trabajando && !revision ? <p role="status" className={`${TARJETA} p-5 text-[#4B5563]`}>Revisando el archivo…</p> : null}

      {revision ? (
        <section className="grid gap-4" aria-label="Vista previa">
          <p className="font-bold">{`${revision.resumen.ok} listas · ${revision.resumen.duplicados} ya existen · ${revision.resumen.errores} con error`}</p>
          <div className={`${TARJETA} overflow-x-auto`}>
            <table className="w-full text-left text-base">
              <thead className="bg-[#F5F7FB] text-[#374151]">
                <tr>{["Fila", "Empresa", "Contacto", "Estado", "Detalle"].map((t) => <th key={t} className="px-4 py-3 font-bold" style={{ fontSize: 16 }}>{t}</th>)}</tr>
              </thead>
              <tbody>
                {revision.filas.slice(0, 500).map((r) => (
                  <tr key={r.fila} className="border-t border-[#E5E9F2]">
                    <td className="px-4 py-3">{r.fila}</td>
                    <td className="px-4 py-3 font-bold break-words">{r.datos?.empresa || "—"}</td>
                    <td className="px-4 py-3 break-words">{r.datos?.contacto || r.datos?.correo || r.datos?.celular || "—"}</td>
                    <td className="px-4 py-3"><Etiqueta tono={ESTADO[r.estado][0]}>{ESTADO[r.estado][1]}</Etiqueta></td>
                    <td className="px-4 py-3 break-words">{r.mensaje || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {resultado ? (
            <div role="status" className="grid gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-[#166534]">
              <p className="font-bold">{`Listo: ${resultado.creados} prospectos nuevos. ${resultado.omitidos.length} filas no se importaron.`}</p>
              <Link href="/dashboard/prospectos" className={`${PRIMARIO} justify-self-start`}>Ver prospectos</Link>
            </div>
          ) : revision.resumen.ok ? (
            <div className={`${TARJETA} grid gap-3 p-5`}>
              <label htmlFor="importar-consentimiento" className="flex cursor-pointer items-start gap-3">
                <input id="importar-consentimiento" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)} />
                <span>Estas personas me dieron sus datos para que las contacte (llamada, WhatsApp, evento). No las inscribe a noticias.</span>
              </label>
              <button type="button" className={`${PRIMARIO} justify-self-start`} disabled={!consentimiento || trabajando} onClick={importar}>
                {trabajando ? "Importando…" : `Importar ${revision.resumen.ok} prospectos`}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
