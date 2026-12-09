import { calendario } from "./calendario.mjs";
console.log(JSON.stringify(calendario.map(p=>({fecha:p.fecha,hora:p.hora,slug:p.slug,tipo:p.tipo,n:p.n||0,publico:p.publico}))));
