// Pruebas del candado del sistema de diseño (scripts/candado-diseno.mjs). Uso: node --test scripts/test-candado-diseno.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { botonNoAzul, compararConExcepciones, contarReglas, contarSrc, etiquetasBoton, MIGRADOS } from "./candado-diseno.mjs";
import { readFileSync } from "node:fs";

test("detecta degradados y peso 800", () => {
  assert.deepEqual(contarReglas('<div className="bg-gradient-to-r from-a to-b font-extrabold" />', "src/x.jsx"), { degradado: 1, "peso-800": 1 });
  assert.deepEqual(contarReglas(".a{background:linear-gradient(red,blue);font-weight: 800}", "src/x.css"), { degradado: 1, "peso-800": 1 });
  assert.deepEqual(contarReglas('<h1 className="font-bold">Hola</h1>', "src/x.jsx"), {});
});

test("lee la etiqueta <Button …> completa aunque tenga flechas y llaves", () => {
  const [e] = etiquetasBoton('<Button onClick={() => a > b} className="bg-green-600">Ok</Button>');
  assert.equal(e, '<Button onClick={() => a > b} className="bg-green-600">');
  assert.equal(etiquetasBoton("<ButtonGroup><Button/></ButtonGroup>").length, 1, "no confunde ButtonGroup");
});

test("botón de otro color: sí con bg-green o bg-[#2563EB] o reactivate; no con variantes ni bg-transparent", () => {
  assert.equal(botonNoAzul('<Button className="bg-green-600 text-white">'), true);
  assert.equal(botonNoAzul('<Button className="bg-[#2563EB] hover:bg-[#1d4ed8]">'), true, "el azul escrito a mano también: usa la variante");
  assert.equal(botonNoAzul('<Button variant="reactivate">'), true);
  assert.equal(botonNoAzul('<Button size="lg">'), false);
  assert.equal(botonNoAzul('<Button variant="outline" className="bg-transparent hover:bg-red-50">'), false, "hover: no es el fondo");
  assert.equal(botonNoAzul('<Button className={`bg-brand ${x}`}>'), false);
});

test("fondos decorativos solo cuentan en archivos migrados; --primary solo en .module.css", () => {
  const pastel = '<section className="bg-purple-50 p-4" />';
  assert.deepEqual(contarReglas(pastel, MIGRADOS[0]), { "fondo-decorativo": 1 });
  assert.deepEqual(contarReglas(pastel, "src/components/formulario/Nuevo.jsx"), { "fondo-decorativo": 1 }, "todo lo nuevo de components/formulario");
  assert.deepEqual(contarReglas(pastel, "src/app/panel/otro/page.jsx"), {});
  assert.deepEqual(contarReglas(".t{--primary:#000}", "src/app/panel/x/x-theme.module.css"), { "primario-propio": 1 });
  assert.deepEqual(contarReglas(":root{--primary:#000}", "src/app/globals.css"), {});
});

test("trinquete: más que la lista falla; menos solo avisa; archivo nuevo falla", () => {
  const ex = { degradado: { "src/a.jsx": 2 } };
  assert.equal(compararConExcepciones({ "src/a.jsx": { degradado: 3 } }, ex).nuevos.length, 1);
  assert.deepEqual(compararConExcepciones({ "src/a.jsx": { degradado: 2 } }, ex), { nuevos: [], bajaron: [] });
  assert.equal(compararConExcepciones({ "src/a.jsx": { degradado: 1 } }, ex).bajaron.length, 1);
  assert.equal(compararConExcepciones({ "src/b.jsx": { "peso-800": 1 } }, ex).nuevos.length, 1);
});

test("el código de hoy pasa el candado y los archivos migrados no tienen degradados, peso 800 ni botones de otro color", () => {
  const ex = JSON.parse(readFileSync(new URL("./candado-diseno.excepciones.json", import.meta.url), "utf8"));
  const conteos = contarSrc();
  assert.deepEqual(compararConExcepciones(conteos, ex).nuevos, []);
  for (const ruta of MIGRADOS) {
    const r = conteos[ruta] ?? {};
    assert.deepEqual([r.degradado ?? 0, r["peso-800"] ?? 0, r["boton-no-azul"] ?? 0], [0, 0, 0], ruta);
  }
});

// (16/12/2026) Reglas de las «Decisiones definitivas» (docs/sistema-diseno.md §10).
test("botón propio verde o rojo: cuenta <button> con bg-green/red 500–700; no hover ni fondos suaves ni las piezas estándar", () => {
  assert.deepEqual(contarReglas('<button className="bg-green-600 text-white">Aprobar</button>', "src/x.jsx"), { "boton-color-propio": 1 });
  assert.deepEqual(contarReglas('<button className={`h-9 ${a ? "bg-red-600" : ""}`} onClick={() => x > 1}>Borrar</button>', "src/x.jsx"), { "boton-color-propio": 1 });
  assert.deepEqual(contarReglas('<button className="hover:bg-red-600 bg-red-50">x</button>', "src/x.jsx"), {});
  assert.deepEqual(contarReglas('<button className="bg-green-600">x</button>', "src/components/tabla/estandar/Acciones.jsx"), {});
});

test("color por intención: aprobar/reactivar/restaurar sin «exito» y eliminar/rechazar en azul o verde", () => {
  assert.deepEqual(contarReglas('<BotonTexto accion="aprobar" variante="primario">Aprobar</BotonTexto>', "src/x.jsx"), { "intencion-color": 1 });
  assert.deepEqual(contarReglas('<BotonTexto accion="restaurar" onClick={() => r()} />', "src/x.jsx"), { "intencion-color": 1 });
  assert.deepEqual(contarReglas('<BotonTexto accion="eliminar" variante="primario" />', "src/x.jsx"), { "intencion-color": 1 });
  assert.deepEqual(contarReglas('<BotonTexto accion="aprobar" variante="exito" /><BotonTexto accion="rechazar" variante="peligro" />', "src/x.jsx"), {});
});

test("alta fuera del encabezado: «Nuevo…» o BotonAlta en la barra de la tabla o en la fila de filtros", () => {
  assert.deepEqual(contarReglas('<BarraTabla izquierda={<Button>Nuevo proyecto</Button>} page={1} />', "src/x.jsx"), { "alta-fuera-encabezado": 1 });
  assert.deepEqual(contarReglas('<FilaFiltros><Buscador /><BotonAlta>Nuevo</BotonAlta></FilaFiltros>', "src/x.jsx"), { "alta-fuera-encabezado": 1 });
  assert.deepEqual(contarReglas('<AltaEncabezado><BotonAlta>Nuevo proyecto</BotonAlta></AltaEncabezado><BarraTabla page={1} />', "src/x.jsx"), {});
});

test("alta en acciones (17/12/2026): el botón de crear va en `alta` del encabezado, no en `acciones`", () => {
  assert.deepEqual(contarReglas('<EncabezadoPagina titulo="X" acciones={<BotonAlta onClick={f}>Nuevo turno</BotonAlta>} />', "src/x.jsx"), { "alta-en-acciones": 1 });
  assert.deepEqual(contarReglas('<EncabezadoPagina titulo="X" acciones={<><Selector /><Button onClick={() => a({})}><Plus /> Nuevo</Button></>} />', "src/x.jsx"), { "alta-en-acciones": 1 });
  assert.deepEqual(contarReglas('<EncabezadoPagina titulo="X" acciones={<BotonTexto variante="primario" Icono={Plus} href="/n">Nuevo cupón</BotonTexto>} />', "src/x.jsx"), { "alta-en-acciones": 1 });
  // (17/12/2026) También si el botón viene en una variable (así se escapó Campos personalizados del primer inventario).
  assert.deepEqual(contarReglas('const addButton = <BotonTexto variante="primario" Icono={Plus} onClick={f}>Nuevo campo</BotonTexto>;\n<EncabezadoPagina titulo="X" acciones={addButton} />', "src/x.jsx"), { "alta-en-acciones": 1 });
  // Correcto: el alta en `alta`; en `acciones` solo lo demás (aunque lleve llaves anidadas).
  assert.deepEqual(contarReglas('<EncabezadoPagina titulo="X" acciones={<Selector {...e} onChange={(v) => { s(v); }} />} alta={<BotonAlta corto="Nuevo">Nuevo turno</BotonAlta>} />', "src/x.jsx"), {});
  // Las listas homologadas el 17/12/2026 no tienen el alta en acciones.
  const conteos = contarSrc();
  for (const ruta of ["src/app/panel/contratos/page.jsx", "src/app/panel/catalogos/departamentos/page.jsx", "src/app/panel/empleados/page.jsx", "src/components/integraciones/IntegracionesEmpresa.jsx", "src/app/panel/campos-personalizados/page.jsx"]) {
    assert.equal(conteos[ruta]?.["alta-en-acciones"] ?? 0, 0, ruta);
  }
});

test("filtro propio: buscador sin BUSCADOR_CAMPO o <select> propio dentro de <FilaFiltros>", () => {
  assert.deepEqual(contarReglas('<input type="search" className="h-8 border-b" />', "src/x.jsx"), { "filtro-propio": 1 });
  assert.deepEqual(contarReglas('<Input type="search" className={BUSCADOR_CAMPO} />', "src/x.jsx"), {});
  assert.deepEqual(contarReglas('<FilaFiltros><select className="h-8"><option /></select></FilaFiltros>', "src/x.jsx"), { "filtro-propio": 1 });
  assert.deepEqual(contarReglas('<FilaFiltros><input type="number" className={cn(SELECT_FILTRO_NATIVO, "w-20")} /></FilaFiltros>', "src/x.jsx"), {});
});

test("las vistas del piloto (16/12/2026) no tienen casos de las reglas nuevas", () => {
  const conteos = contarSrc();
  const piloto = ["Proyectos", "Revisar", "DetalleRevision", "Cumplimiento", "Tablero", "ModuloTareas", "comun", "DialogTarea"].map((n) => `src/components/tareas/${n}.jsx`);
  for (const ruta of piloto) {
    const r = conteos[ruta] ?? {};
    assert.deepEqual(["boton-color-propio", "intencion-color", "alta-fuera-encabezado", "filtro-propio"].map((k) => r[k] ?? 0), [0, 0, 0, 0], ruta);
  }
  // Checklists.jsx: solo el selector Sí/No de «respuesta correcta» del editor (anotado en la lista de excepciones).
  assert.equal(conteos["src/components/tareas/Checklists.jsx"]?.["boton-color-propio"] ?? 0, 1);
});
