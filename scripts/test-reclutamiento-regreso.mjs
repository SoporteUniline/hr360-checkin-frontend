import test from "node:test";
import assert from "node:assert/strict";
import {
  FILTROS_INICIALES,
  leerFiltros,
  consultaFiltros,
  volverSeguro,
  textoVolver,
  conVolver,
} from "../src/lib/reclutamiento/regreso.mjs";

test("ida y vuelta: filtros → dirección → filtros", () => {
  const f = { search: "ana", stage: "review", vacancy: "12", page: 3, sort: "name", days: "30", limit: 50 };
  const q = consultaFiltros(f);
  assert.deepEqual(leerFiltros(new URLSearchParams(q)), f);
});

test("lo que vale por omisión no se escribe; los parámetros ajenos se conservan", () => {
  assert.equal(consultaFiltros(FILTROS_INICIALES), "");
  assert.equal(consultaFiltros({ ...FILTROS_INICIALES, page: 2 }, "seccion=candidates&q=viejo"), "seccion=candidates&pagina=2");
});

test("valores inválidos caen a lo seguro", () => {
  const f = leerFiltros(new URLSearchParams("etapa=hackeo&pagina=-4&por=7&orden=x&dias=5&vacante=<script>"));
  assert.deepEqual(f, FILTROS_INICIALES);
});

test("los enlaces del Dashboard (?etapa, ?dias, ?vacante) siguen funcionando", () => {
  const f = leerFiltros(new URLSearchParams("etapa=new&dias=7&vacante=4"));
  assert.equal(f.stage, "new");
  assert.equal(f.days, "7");
  assert.equal(f.vacancy, "4");
});

test("volver solo a rutas internas de Reclutamiento", () => {
  assert.equal(volverSeguro("/panel/reclutamiento/seleccion?q=ana"), "/panel/reclutamiento/seleccion?q=ana");
  assert.equal(volverSeguro("https://malo.com"), null);
  assert.equal(volverSeguro("//malo.com"), null);
  assert.equal(volverSeguro("/panel/reclutamiento//malo.com"), null);
  assert.equal(volverSeguro("/panel/nomina"), null);
  assert.equal(volverSeguro("/panel/reclutamiento/candidatos/5"), null);
  assert.equal(volverSeguro(undefined), null);
});

test("texto del botón según el origen", () => {
  assert.equal(textoVolver("/panel/reclutamiento/vacantes/7?seccion=candidates"), "Vacante");
  assert.equal(textoVolver("/panel/reclutamiento/seleccion"), "Selección");
  assert.equal(textoVolver("/panel/reclutamiento/contrataciones?pagina=2"), "Contrataciones");
  assert.equal(textoVolver("/panel/reclutamiento/candidatos?q=a"), "Candidatos");
  assert.equal(textoVolver(null), "Candidatos");
});

test("conVolver agrega el regreso sin romper la consulta", () => {
  assert.equal(
    conVolver("/panel/reclutamiento/candidatos/5?seccion=hiring", "/panel/reclutamiento/seleccion?q=a b"),
    "/panel/reclutamiento/candidatos/5?seccion=hiring&volver=%2Fpanel%2Freclutamiento%2Fseleccion%3Fq%3Da%20b"
  );
  assert.equal(conVolver("/panel/reclutamiento/candidatos/5", "https://malo.com"), "/panel/reclutamiento/candidatos/5");
});
