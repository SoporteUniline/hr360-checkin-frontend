#!/usr/bin/env node
// (17/12/2026, proyecto 4 · optimización de pruebas) Durante el desarrollo: qué pruebas tocan lo que cambió.
//
//   node scripts/pruebas-afectadas.mjs                 # cambios contra origin/dev (commits + sin commitear)
//   node scripts/pruebas-afectadas.mjs --base main     # contra otra referencia
//   node scripts/pruebas-afectadas.mjs --correr        # además las corre (las de navegador piden `npx next build` antes)
//   node scripts/pruebas-afectadas.mjs --json          # salida para otras herramientas
//
// Cómo decide (sin adivinar por nombres):
//   1. Grafo real de imports de src/ y scripts/ (import/export/require/import() con rutas relativas y «@/»).
//   2. Desde cada archivo cambiado sube por quien lo importa, hasta llegar a pruebas (scripts/test-*.mjs) y a páginas
//      (src/app/**/page|layout|route) → rutas («/dashboard/empresas»).
//   3. Una verificación en navegador (scripts/verify-*) entra si abre alguna de esas rutas o si su propio código o sus
//      datos de prueba (scripts/fixtures, scripts/capturas-ayuda) cambiaron.
//   4. El catálogo son las pruebas que corre CI (.github/workflows/ci-dev.yml): nada fuera de CI, nada inventado.
//   5. Un cambio global (dependencias, configuración, layout raíz, estilos globales, el propio CI) → «corre todo».
// Es la etapa de desarrollo. Al cerrar un cambio: el módulo y sus dependientes; antes de producción: TODO (lo exige
// la puerta de deploy-prod.yml). Ver docs/estrategia-pruebas.md.
import { execSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const opcion = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const BASE = opcion("--base") || "origin/dev";
const CORRER = args.includes("--correr");
const JSON_SALIDA = args.includes("--json");

const sh = (c) => execSync(c, { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const rel = (a) => path.relative(RAIZ, a).split(path.sep).join("/");

// ── 1. Archivos cambiados ────────────────────────────────────────────────────────────────────────────────────────
export function cambiados(base = BASE) {
  const listas = [];
  try { listas.push(sh(`git diff --name-only ${base}...HEAD`)); } catch { listas.push(sh(`git diff --name-only ${base}`)); }
  listas.push(sh("git diff --name-only HEAD"));
  listas.push(sh("git ls-files --others --exclude-standard src scripts .github"));
  return [...new Set(listas.join("\n").split("\n").filter(Boolean))];
}

// ── 2. Grafo de imports ──────────────────────────────────────────────────────────────────────────────────────────
const EXT = [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"];
function archivos(dir) {
  const out = [];
  const abs = path.join(RAIZ, dir);
  if (!existsSync(abs)) return out;
  for (const n of readdirSync(abs)) {
    if (n === "node_modules" || n.startsWith(".")) continue;
    const p = path.join(abs, n);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...archivos(rel(p)));
    else if (EXT.includes(path.extname(n))) out.push(rel(p));
  }
  return out;
}
function resolver(desde, spec) {
  let base;
  if (spec.startsWith("@/")) base = path.join(RAIZ, "src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(path.join(RAIZ, desde)), spec);
  else return null;
  const intentos = [base, ...EXT.map((e) => base + e), ...EXT.map((e) => path.join(base, "index" + e))];
  for (const t of intentos) if (existsSync(t) && statSync(t).isFile()) return rel(t);
  return null;
}
const RE_IMPORT = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
export function grafoInverso(lista) {
  const inv = new Map();
  for (const f of lista) {
    const txt = readFileSync(path.join(RAIZ, f), "utf8");
    for (const m of txt.matchAll(RE_IMPORT)) {
      const dep = resolver(f, m[1] || m[2] || m[3] || m[4]);
      if (!dep) continue;
      if (!inv.has(dep)) inv.set(dep, new Set());
      inv.get(dep).add(f);
    }
  }
  return inv;
}
export function alcanzados(origen, inv) {
  const vistos = new Set(origen);
  const cola = [...origen];
  while (cola.length) {
    const f = cola.pop();
    for (const q of inv.get(f) || []) if (!vistos.has(q)) { vistos.add(q); cola.push(q); }
  }
  return vistos;
}

// ── 3. Rutas de las páginas ──────────────────────────────────────────────────────────────────────────────────────
// src/app/(grupo)/dashboard/empresas/[id]/page.jsx → { patron: /^\/dashboard\/empresas\/[^/]+$/, prefijo: false }
export function rutaDePagina(f) {
  const m = f.match(/^src\/app\/(.*?)(?:^|\/)?(page|layout|route|loading|error|not-found|template)\.(jsx?|tsx?|mjs)$/);
  if (!m) return null;
  const segs = m[1].split("/").filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith("@"));
  const patron = segs.map((s) => (/^\[\[?\.\.\./.test(s) ? ".*" : /^\[.*\]$/.test(s) ? "[^/]+" : s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("/");
  const envuelve = m[2] !== "page" && m[2] !== "route"; // layout/loading/error valen para todo lo de abajo
  return { ruta: "/" + segs.join("/"), re: new RegExp("^/" + patron + (envuelve ? "(/.*)?$" : "/?$")) };
}
const RE_RUTA = /["'`](\/(?:[a-z0-9\-_.]+)(?:\/[a-zA-Z0-9\-_.\[\]]*)*)/g;
export function rutasDeVerificacion(txt) {
  return [...new Set([...txt.matchAll(RE_RUTA)].map((m) => m[1].replace(/\/$/, "") || "/"))];
}

// ── 4. Catálogo de CI ────────────────────────────────────────────────────────────────────────────────────────────
export function catalogoCI(yml) {
  const pruebas = [...new Set([...yml.matchAll(/scripts\/(test-[a-z0-9-]+\.mjs)/g)].map((m) => "scripts/" + m[1]))];
  const verif = [...new Set([...yml.matchAll(/scripts\/(verify-[a-z0-9-]+\.(?:mjs|cjs))/g)].map((m) => "scripts/" + m[1]))];
  return { pruebas, verif };
}

const GLOBALES = [/^package(-lock)?\.json$/, /^next\.config\./, /^postcss\.config\./, /^tailwind\.config\./, /^jsconfig\.json$/,
  /^src\/app\/layout\.(jsx?|tsx?)$/, /^src\/app\/globals\.css$/, /^src\/middleware\./, /^\.github\/workflows\/ci-dev\.yml$/];

export function calcular(lista) {
  const yml = readFileSync(path.join(RAIZ, ".github/workflows/ci-dev.yml"), "utf8");
  const cat = catalogoCI(yml);
  const global = lista.filter((f) => GLOBALES.some((r) => r.test(f)));
  if (global.length) return { todo: true, motivo: global, pruebas: cat.pruebas, verif: cat.verif, rutas: [] };

  const todos = [...archivos("src"), ...archivos("scripts")];
  const inv = grafoInverso(todos);
  const tocados = alcanzados(lista.filter((f) => existsSync(path.join(RAIZ, f))), inv);
  const pruebas = cat.pruebas.filter((t) => tocados.has(t));
  const paginas = [...tocados].map(rutaDePagina).filter(Boolean);
  const verif = cat.verif.filter((v) => {
    if (tocados.has(v)) return true; // la verificación misma o algo que importa (fixtures .mjs, comun.mjs)
    const txt = readFileSync(path.join(RAIZ, v), "utf8");
    if (lista.some((f) => f.startsWith("scripts/fixtures/") && txt.includes(path.basename(f)))) return true;
    const rutas = rutasDeVerificacion(txt);
    return paginas.some((p) => rutas.some((r) => p.re.test(r)));
  });
  return { todo: false, pruebas, verif, rutas: [...new Set(paginas.map((p) => p.ruta))] };
}

// ── Salida ───────────────────────────────────────────────────────────────────────────────────────────────────────
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const lista = cambiados();
  const r = calcular(lista);
  if (JSON_SALIDA) { console.log(JSON.stringify({ cambiados: lista, ...r }, null, 2)); process.exit(0); }
  console.log(`Cambios contra ${BASE}: ${lista.length} archivo(s)`);
  if (r.todo) console.log(`⚠️  Cambio global (${r.motivo.join(", ")}): corre TODO (las ${r.pruebas.length} pruebas y ${r.verif.length} verificaciones de CI).`);
  else {
    if (r.rutas.length) console.log(`Pantallas alcanzadas: ${r.rutas.join(", ")}`);
    console.log(`Pruebas de lógica (${r.pruebas.length}): ${r.pruebas.join(" ") || "ninguna"}`);
    console.log(`Verificaciones en navegador (${r.verif.length}): ${r.verif.join(" ") || "ninguna"}`);
  }
  if (!CORRER) process.exit(0);
  let fallo = 0;
  if (r.pruebas.length) fallo |= spawnSync("node", ["--test", ...r.pruebas], { cwd: RAIZ, stdio: "inherit" }).status;
  if (r.verif.length) {
    if (!existsSync(path.join(RAIZ, ".next/BUILD_ID"))) {
      console.error("Falta la compilación: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build");
      process.exit(1);
    }
    for (const v of r.verif) {
      console.log(`\n▶ ${v}`);
      fallo |= spawnSync("node", [v], { cwd: RAIZ, stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_RUTA_BACKEND: "https://api.prueba.invalid/api" } }).status;
    }
  }
  process.exit(fallo ? 1 : 0);
}
