// Cursos gratis en video (14/12/2026): catálogo, «Próximamente» para los videos que faltan, validación del registro,
// cuerpo para POST /checador/prospectos/publico (lo que acepta HOY el backend) y la marca de localStorage.
// node --test scripts/test-cursos.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CURSOS, cursoPorSlug, capituloDisponible, capitulosFaltantes, erroresRegistro, whatsappMx, cuerpoRegistroCurso, utmCurso,
  ORIGEN_CURSO, ORIGEN_TIPO, RANGOS_EMPLEADOS, claveRegistro, marcaRegistro, yaRegistrado, enlaceWhatsapp,
} from "../src/lib/cursos/catalogo.mjs";
import { RANGOS } from "../src/lib/ventas/reglas.mjs";

const PUBLICO = fileURLToPath(new URL("../public", import.meta.url));
// Lo que acepta hoy el backend (modules/attendance/services/prospectos.js: ORIGENES). Si el backend agrega «curso»,
// súmalo aquí junto con el cambio de ORIGEN_TIPO.
const ORIGENES_BACKEND = ["popup", "contacto", "recurso", "ebook", "partner"];

const BIEN = { nombre: "Ana López", empresa: "Tortillería La Güera", whatsapp: "33 1234 5678", empleados: "26-50", correo: "", aviso: true };

test("catálogo: Ley 2027 con 5 capítulos en orden, venta, leyenda y fuentes", () => {
  const c = cursoPorSlug("ley-2027");
  assert.ok(c);
  assert.equal(c.ruta, "/cursos/ley-2027");
  assert.deepEqual(c.capitulos.map((x) => x.titulo), [
    "Qué cambia el 1 de enero", "La jornada baja a 46 horas: rehaz tus horarios", "Horas extra: dobles y triples", "El registro electrónico", "Checklist final",
  ]);
  c.capitulos.forEach((x, i) => {
    assert.equal(x.n, i + 1);
    assert.equal(x.video, `/cursos/ley-2027/cap${x.n}.mp4`);
    assert.match(x.portada, /\.jpg$/);
  });
  assert.equal(c.venta.texto, "Tu gente checa, tú ves la nómina lista. ADAMIA, $60 por empleado al mes.");
  assert.equal(c.venta.demo.href, "https://wa.me/523171288029?text=Hola%2C%20vi%20el%20curso%20Ley%202027%20y%20quiero%20una%20demo%20de%20ADAMIA");
  assert.equal(c.venta.precios.href, "/precios");
  assert.match(c.leyenda, /creado con IA.*No sustituye asesoría legal/);
  assert.ok(c.fuentes.some((f) => f.includes("DOF 01/05/2026")) && c.fuentes.some((f) => /67, 68 y 132 fr\. XXXIV/.test(f)));
  assert.ok(existsSync(`${PUBLICO}${c.og}`), "la imagen og existe");
  assert.ok(c.titulo_seo.length <= 75 && c.descripcion.length <= 220);
  assert.equal(new Set(CURSOS.map((x) => x.slug)).size, CURSOS.length);
  assert.equal(cursoPorSlug("no-existe"), null);
});

test("videos: un capítulo marcado listo debe tener su archivo; los que faltan salen como «Próximamente»", () => {
  for (const c of CURSOS) {
    for (const cap of c.capitulos) {
      if (!capituloDisponible(cap)) continue;
      for (const ruta of [cap.video, cap.portada]) {
        if (ruta.startsWith("/")) assert.ok(existsSync(`${PUBLICO}${ruta}`), `${c.slug} cap ${cap.n}: está listo pero falta ${ruta}`);
        else assert.match(ruta, /^https:\/\//);
      }
    }
  }
  assert.equal(capituloDisponible({ listo: false, video: "/x.mp4" }), false);
  assert.equal(capituloDisponible({ listo: true, video: "" }), false);
  assert.deepEqual(capitulosFaltantes({ capitulos: [{ n: 1, listo: true, video: "/a.mp4" }, { n: 2, listo: false, video: "/b.mp4" }] }), [2]);
});

test("WhatsApp de México a 10 dígitos", () => {
  assert.equal(whatsappMx("33 1234 5678"), "+523312345678");
  assert.equal(whatsappMx("(33) 1234-5678"), "+523312345678");
  assert.equal(whatsappMx("+52 33 1234 5678"), "+523312345678");
  assert.equal(whatsappMx("+521 33 1234 5678"), "+523312345678");
  assert.equal(whatsappMx("1234 5678"), null);
  assert.equal(whatsappMx("03 1234 5678"), null);
  assert.equal(whatsappMx(""), null);
});

test("registro: obligatorios, correo opcional y aviso", () => {
  assert.deepEqual(erroresRegistro(BIEN), {});
  assert.deepEqual(erroresRegistro({ ...BIEN, correo: "ana@empresa.mx" }), {});
  const e = erroresRegistro({});
  assert.deepEqual(Object.keys(e).sort(), ["aviso", "empleados", "empresa", "nombre", "whatsapp"]);
  assert.ok(erroresRegistro({ ...BIEN, correo: "ana@" }).correo);
  assert.ok(erroresRegistro({ ...BIEN, empleados: "1-10" }).empleados);
  assert.ok(erroresRegistro({ ...BIEN, aviso: "true" }).aviso);
});

test("cuerpo: lo acepta el backend de hoy (origen, celular E.164, rangos) y marca la campaña del curso", () => {
  assert.ok(ORIGENES_BACKEND.includes(ORIGEN_TIPO));
  assert.deepEqual(RANGOS_EMPLEADOS.map((r) => r.clave), RANGOS.map((r) => r.clave));
  const b = cuerpoRegistroCurso({ ...BIEN, nombre: "  Ana López ", correo: " Ana@Empresa.MX " }, { slug: "ley-2027", avisoVersion: "2026-11-28" });
  assert.equal(b.nombre, "Ana López");
  assert.equal(b.celular, "+523312345678");
  assert.equal(b.correo, "ana@empresa.mx");
  assert.equal(b.empresa, "Tortillería La Güera");
  assert.equal(b.empleados, "26-50");
  assert.equal(b.origen.tipo, ORIGEN_TIPO);
  assert.equal(b.origen.curso, ORIGEN_CURSO);
  assert.equal(b.aviso_version, "2026-11-28");
  assert.equal(b.acepta_noticias, false);
  assert.deepEqual(b.utm, { source: "curso-ley2027", medium: "curso", campaign: "curso-ley2027" });
  assert.equal("partner" in b || "sitio_web" in b, false);
  assert.equal(cuerpoRegistroCurso(BIEN, { slug: "ley-2027", avisoVersion: "x" }).correo, null);
  const conPartner = cuerpoRegistroCurso({ ...BIEN, sitio_web: "spam" }, { slug: "ley-2027", avisoVersion: "x", partner: "despacho-ruiz" });
  assert.equal(conPartner.partner, "despacho-ruiz");
  assert.equal(conPartner.sitio_web, "spam");
});

test("UTM: las del anuncio se conservan y la campaña siempre dice curso-ley2027", () => {
  assert.deepEqual(utmCurso({ source: "facebook", medium: "cpc", campaign: "dic" }), { source: "facebook", medium: "cpc", campaign: "curso-ley2027/dic" });
  assert.deepEqual(utmCurso({ source: "google", medium: null, campaign: "curso-ley2027" }), { source: "google", medium: "curso", campaign: "curso-ley2027" });
});

test("localStorage: marca sin datos personales y lectura tolerante", () => {
  assert.equal(claveRegistro("ley-2027"), "adamia-curso-ley-2027");
  const m = marcaRegistro(new Date("2026-12-14T10:00:00Z"));
  assert.equal(yaRegistrado(m), true);
  assert.doesNotMatch(m, /Ana|\+52|@/);
  assert.equal(yaRegistrado(null), false);
  assert.equal(yaRegistrado("{roto"), false);
  assert.equal(yaRegistrado('{"registrado":"si"}'), false);
  assert.equal(enlaceWhatsapp("a b"), "https://wa.me/523171288029?text=a%20b");
});
