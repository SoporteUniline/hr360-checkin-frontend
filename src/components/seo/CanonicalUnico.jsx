"use client";

import { useEffect } from "react";

// (03/12/2026) Un solo <link rel="canonical"> por página. Al ir del lado del cliente (p. ej. de /blog a un artículo),
// Next a veces deja en el <head> la etiqueta de la página anterior junto a la nueva, y se queda ahí (lo detectó
// scripts/verify-landing.mjs en CI de Dev). Aquí la de la página anterior pierde su rel="canonical": no se borra el
// nodo porque React puede seguir siendo su dueño y fallaría al desmontarlo. Se queda la que coincide con la ruta
// actual; si ninguna coincide, la última.
const ruta = (href) => {
  try {
    return new URL(href, window.location.href).pathname.replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
};

export function dejarUnCanonical(doc = document) {
  const links = [...doc.querySelectorAll('link[rel="canonical"]')];
  if (links.length < 2) return 0;
  const actual = window.location.pathname.replace(/\/+$/, "") || "/";
  const buena = links.find((l) => ruta(l.getAttribute("href")) === actual) ?? links.at(-1);
  let quitados = 0;
  for (const l of links) {
    if (l === buena) continue;
    l.removeAttribute("rel");
    l.setAttribute("data-canonical-anterior", "");
    quitados += 1;
  }
  return quitados;
}

export default function CanonicalUnico() {
  useEffect(() => {
    dejarUnCanonical();
    const observador = new MutationObserver(() => dejarUnCanonical());
    observador.observe(document.documentElement, { childList: true, subtree: true });
    return () => observador.disconnect();
  }, []);
  return null;
}
