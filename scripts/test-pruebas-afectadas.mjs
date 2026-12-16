// (17/12/2026, proyecto 4) Pruebas del selector de pruebas afectadas (scripts/pruebas-afectadas.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcular, rutaDePagina, rutasDeVerificacion, catalogoCI } from "./pruebas-afectadas.mjs";

test("rutaDePagina: grupos, dinámicas y layouts", () => {
  assert.equal(rutaDePagina("src/app/dashboard/empresas/page.jsx").ruta, "/dashboard/empresas");
  assert.ok(rutaDePagina("src/app/(publico)/precios/page.jsx").re.test("/precios"));
  const din = rutaDePagina("src/app/panel/nomina/[id]/page.jsx");
  assert.ok(din.re.test("/panel/nomina/5"));
  assert.ok(!din.re.test("/panel/nomina/5/recibo"));
  const lay = rutaDePagina("src/app/panel/layout.jsx");
  assert.ok(lay.re.test("/panel/nomina/5/recibo") && lay.re.test("/panel"));
  assert.ok(!lay.re.test("/dashboard"));
  assert.ok(rutaDePagina("src/app/page.jsx").re.test("/"));
  assert.equal(rutaDePagina("src/app/dashboard/empresas/DetalleEmpresa.jsx"), null);
});

test("rutasDeVerificacion lee las rutas que abre un script", () => {
  const r = rutasDeVerificacion('await pg.goto(base + "/dashboard/empresas", x); fetch(`/panel/nomina/5?x=1`)');
  assert.deepEqual(r.sort(), ["/dashboard/empresas", "/panel/nomina/5"]);
});

test("catálogo = lo que corre CI, sin repetidos", () => {
  const c = catalogoCI("node --test scripts/test-a.mjs scripts/test-a.mjs\nnode scripts/verify-b.mjs\nnode scripts/verify-c.cjs");
  assert.deepEqual(c, { pruebas: ["scripts/test-a.mjs"], verif: ["scripts/verify-b.mjs", "scripts/verify-c.cjs"] });
});

test("cambio de Cupones (17/12/2026) → su prueba y las verificaciones de Empresas, no las 48", () => {
  const r = calcular(["src/components/precios/CuponesEmpresa.jsx", "src/lib/precios/cupones.mjs", "src/app/dashboard/empresas/DetalleEmpresa.jsx"]);
  assert.equal(r.todo, false);
  assert.ok(r.pruebas.includes("scripts/test-cupones-empresa.mjs"));
  for (const v of ["scripts/verify-cupones-empresa.mjs", "scripts/verify-precios.mjs"]) assert.ok(r.verif.includes(v), v);
  assert.ok(!r.verif.includes("scripts/verify-landing.mjs"));
  assert.ok(r.rutas.includes("/dashboard/empresas"));
});

test("un componente compartido alcanza a muchas pantallas (no se subestima)", () => {
  const r = calcular(["src/components/ficha/estandar/Ficha.jsx"]);
  assert.ok(r.verif.length >= 20, `solo ${r.verif.length}`);
});

test("cambio global → todo", () => {
  for (const f of ["package.json", "package-lock.json", "src/app/layout.jsx", ".github/workflows/ci-dev.yml"]) {
    const r = calcular([f]);
    assert.equal(r.todo, true, f);
    assert.ok(r.verif.length >= 45 && r.pruebas.length >= 100, f);
  }
});

test("datos de prueba cambiados → la verificación que los usa", () => {
  const r = calcular(["scripts/fixtures/empleado-payload-antes.json"]);
  assert.ok(r.verif.includes("scripts/verify-empleado-adamia.mjs"));
});
