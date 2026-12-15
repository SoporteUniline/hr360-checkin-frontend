// Vista de un documento de Recursos RH (05/12/2026, docs/marketing-rh.md): los mismos bloques que se vuelven .docx
// (src/lib/recursos/docx.mjs), en HTML. Sirve para la vista previa de una plantilla de Word y para el borrador de
// «Hazlo con IA». Todo es texto de React (escapado); **negritas** se respetan.
function Texto({ t }) {
  return String(t ?? "").split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p, i) => (/^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>));
}

function Bloque({ b }) {
  switch (b.tipo) {
    case "h1": return <h4>{b.texto}</h4>;
    case "h2": return <h4>{b.texto}</h4>;
    case "lista": return <ul>{b.items.map((x, i) => <li key={i}><Texto t={x} /></li>)}</ul>;
    case "numerada": return <ol>{b.items.map((x, i) => <li key={i}><Texto t={x} /></li>)}</ol>;
    case "nota": return <p className="mini"><Texto t={b.texto} /></p>;
    case "campo": return <p className="campo"><strong>{b.etiqueta}:</strong></p>;
    case "tabla": return (
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr>{b.columnas.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
          <tbody>{b.filas.map((f, i) => <tr key={i}>{b.columnas.map((_, j) => <td key={j}>{f[j] || " "}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    default: return <p><Texto t={b.texto} /></p>;
  }
}

export default function DocumentoVista({ documento, limite = null, etiqueta = null }) {
  const bloques = limite ? documento.bloques.slice(0, limite) : documento.bloques;
  return (
    <article className="rec-doc" aria-label={etiqueta ?? `Vista previa: ${documento.titulo}`}>
      <p className="mini">ADAMIA · Recursos RH</p>
      <h3>{documento.titulo}</h3>
      {documento.subtitulo ? <p className="mini">{documento.subtitulo}</p> : null}
      {bloques.map((b, i) => <Bloque key={i} b={b} />)}
      {limite && documento.bloques.length > limite ? <p className="mini">… continúa en el archivo de Word.</p> : null}
    </article>
  );
}
