// Medidas del estándar ADAMIA (01/12/2026; docs/homologacion.md, docs/estandar-listas.md y docs/estandar-fichas.md) que
// se revisan en el navegador en las pantallas de Nómina homologadas (verify-nomina, verify-bonos, verify-prestamos,
// verify-nomina-formal, verify-dashboard-nomina y verify-timbrado). Iguales en escritorio y celular:
//   - letra de 11.5 px o más (datos 13, etiquetas 12; los encabezados de tabla siguen la regla global y no se revisan);
//   - nada de letra de 16 px o más fuera de los títulos (h1–h3), del encabezado (<header>), de la cifra de ResumenFranja y
//     de lo escrito en los campos (16 px en celular para que iOS no acerque la pantalla, regla de CampoFormulario);
//   - títulos h2/h3 en 700 (el h1 de la ficha puede ir en 800);
//   - botones con texto de 36 px y de solo ícono de 32 px (no cuentan los de tablas, pestañas, la BarraTabla ni la
//     leyenda de ResumenFranja ni el Formato segmentado, que son piezas compartidas con sus propias medidas);
//   - campos (input/select) de 36 px (no casillas, archivos ni los marcados data-compacto);
//   - sin degradados y sin desborde horizontal.
import assert from "node:assert/strict";

export async function revisarEstandarNomina(page, donde, raizSelector) {
  const r = await page.evaluate((raizSelector) => {
    const raiz = document.querySelector(raizSelector);
    if (!raiz) return { falta: true };
    const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const chicos = []; const grandes = []; const titulos = []; const botones = []; const campos = []; const degradados = [];
    for (const el of raiz.querySelectorAll("*")) {
      if (!visible(el)) continue;
      const s = getComputedStyle(el);
      if (/gradient/.test(s.backgroundImage)) degradados.push(el.tagName);
      const tieneTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const px = parseFloat(s.fontSize);
      const texto = (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30);
      if (tieneTexto && !el.closest("th, .sr-only, svg")) {
        if (px < 11.5) chicos.push(`${el.tagName} ${px}px «${texto}»`);
        if (px > 15.5 && !el.closest("h1, h2, h3, header, [data-resumen-franja], select, textarea")) grandes.push(`${el.tagName} ${px}px «${texto}»`);
      }
      if (/^H[23]$/.test(el.tagName) && Number(s.fontWeight) !== 700) titulos.push(`${el.tagName} ${s.fontWeight} «${texto}»`);
      if (el.tagName === "H1" && ![700, 800].includes(Number(s.fontWeight))) titulos.push(`H1 ${s.fontWeight} «${texto}»`);
      const alto = el.getBoundingClientRect().height;
      if (el.tagName === "BUTTON" && !el.closest("table, [data-barra-tabla], [data-resumen-franja], [role=tablist], [role=status], [role=alert], summary")
        && !el.matches("[role=tab], [role=switch], [role=checkbox], [role=radio], [aria-label='Cerrar'], [role=group] > button[aria-pressed]")) {
        const soloIcono = !el.textContent.trim();
        const min = soloIcono ? 32 : 36;
        if (alto < min - 0.5) botones.push(`«${texto}» ${Math.round(alto)}px (mínimo ${min})`);
      }
      const esCampo = el.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]), select");
      if (esCampo && !el.closest("table, [data-compacto], [aria-hidden=true]") && !el.matches("[data-compacto]") && el.getBoundingClientRect().width > 2 && alto < 35.5) {
        campos.push(`${el.tagName} #${el.id || el.getAttribute("name") || el.getAttribute("aria-label") || "?"} ${Math.round(alto)}px`);
      }
    }
    return { chicos, grandes, titulos, botones, campos, degradados, doc: document.documentElement.scrollWidth, ventana: window.innerWidth };
  }, raizSelector);
  assert.ok(!r.falta, `${donde}: no apareció ${raizSelector}`);
  assert.deepEqual(r.chicos, [], `${donde}: letra de menos de 11.5 px`);
  assert.deepEqual(r.grandes, [], `${donde}: letra de 16 px o más fuera de títulos (estándar: 13 px)`);
  assert.deepEqual(r.titulos, [], `${donde}: títulos que no son 700`);
  assert.deepEqual(r.botones, [], `${donde}: botones de menos de 36 px (32 los de ícono)`);
  assert.deepEqual(r.campos, [], `${donde}: campos de menos de 36 px`);
  assert.deepEqual(r.degradados, [], `${donde}: fondos degradados`);
  assert.ok(r.doc <= r.ventana + 1, `${donde}: desborde horizontal (${r.doc} > ${r.ventana})`);
}
