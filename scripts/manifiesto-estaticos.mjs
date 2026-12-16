#!/usr/bin/env node
// (16/12/2026, INC-013 · descargas cortadas) Manifiesto de los estáticos de una compilación de Next.js: ruta pública,
// tamaño y SHA-256 de cada .js y .css de `.next/static`. Lo usa `scripts/verificar-estaticos.mjs` después de activar
// una versión para comprobar que el servidor entrega CADA archivo completo y sin alterar.
//
// Uso:
//   node scripts/manifiesto-estaticos.mjs <carpeta .next/static> [--salida manifiesto.json] [--prefijo /_next/static/]
// Sin --salida imprime el JSON en la salida estándar. Solo lee: no modifica la carpeta.

import { createHash } from "node:crypto";
import { lstat, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TIPOS = { ".js": "application/javascript", ".css": "text/css" };

async function recorrer(raiz, relativa, salida) {
  const entradas = await readdir(path.join(raiz, relativa), { withFileTypes: true });
  for (const entrada of entradas) {
    const rel = relativa ? `${relativa}/${entrada.name}` : entrada.name;
    // Un enlace simbólico dentro de .next/static no es normal: se rechaza en vez de seguirlo.
    if (entrada.isSymbolicLink()) throw new Error(`Enlace simbólico inesperado en estáticos: ${rel}`);
    if (entrada.isDirectory()) await recorrer(raiz, rel, salida);
    else if (entrada.isFile() && TIPOS[path.extname(entrada.name)]) salida.push(rel);
  }
}

export async function generarManifiesto(carpeta, { prefijo = "/_next/static/" } = {}) {
  const info = await lstat(carpeta);
  if (!info.isDirectory()) throw new Error(`No es una carpeta: ${carpeta}`);
  const relativas = [];
  await recorrer(carpeta, "", relativas);
  relativas.sort();
  const archivos = [];
  for (const rel of relativas) {
    const contenido = await readFile(path.join(carpeta, rel));
    archivos.push({
      ruta: `${prefijo.replace(/\/?$/, "/")}${rel}`,
      bytes: contenido.length,
      sha256: createHash("sha256").update(contenido).digest("hex"),
      tipo: TIPOS[path.extname(rel)],
    });
  }
  let buildId = null;
  try {
    buildId = (await readFile(path.join(carpeta, "..", "BUILD_ID"), "utf8")).trim() || null;
  } catch {
    // La imagen final (standalone) no siempre trae BUILD_ID junto a static: es opcional.
  }
  return {
    version: 1,
    generado: new Date().toISOString(),
    buildId,
    total: archivos.length,
    bytesTotales: archivos.reduce((suma, a) => suma + a.bytes, 0),
    archivos,
  };
}

async function main(argv) {
  const args = [...argv];
  let salida = null;
  let prefijo = "/_next/static/";
  const posicionales = [];
  while (args.length) {
    const arg = args.shift();
    if (arg === "--salida") salida = args.shift();
    else if (arg === "--prefijo") prefijo = args.shift();
    else posicionales.push(arg);
  }
  if (posicionales.length !== 1) {
    console.error("Uso: node scripts/manifiesto-estaticos.mjs <carpeta .next/static> [--salida archivo] [--prefijo /_next/static/]");
    return 2;
  }
  const manifiesto = await generarManifiesto(posicionales[0], { prefijo });
  if (manifiesto.total === 0) {
    console.error(`❌ No se encontró ningún .js ni .css en ${posicionales[0]}`);
    return 1;
  }
  const json = `${JSON.stringify(manifiesto, null, 2)}\n`;
  if (salida) {
    await writeFile(salida, json);
    console.error(`Manifiesto: ${manifiesto.total} archivos, ${manifiesto.bytesTotales} bytes → ${salida}`);
  } else {
    process.stdout.write(json);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then(
    (codigo) => { process.exitCode = codigo; },
    (error) => { console.error(`❌ ${error.message}`); process.exitCode = 1; },
  );
}
