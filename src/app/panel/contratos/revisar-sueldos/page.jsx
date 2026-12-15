"use client";

// «Revisar sueldos» (27/11/2026, decisión del dueño: nunca se cambia un sueldo en silencio). El sueldo vive en el
// contrato vigente; si la ficha dice otro, RH elige cuál es el correcto. Mientras haya diferencias, la nómina de esas
// personas no se crea ni se autoriza (se puede ver).
// (01/12/2026) Homologado (docs/homologacion.md): todo el ancho, secciones planas, una tabla estándar por grupo, 13 px.
// (05/12/2026) El contenido está en components/contratos/RevisarSueldos.jsx (también se abre dentro del asistente
// «Nueva nómina»). Si se llega desde la nómina con ?volver=, el marco del panel muestra «← Volver a la nómina».
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import RevisarSueldos from "@/components/contratos/RevisarSueldos";

export default function RevisarSueldosPage() {
  return (
    <div className="flex w-full flex-col gap-5 text-[13px] text-slate-700" data-vista="revisar-sueldos">
      <EncabezadoPagina
        volver={{ href: "/panel/contratos", texto: "Contratos" }}
        titulo="Revisar sueldos"
        descripcion="El sueldo vive en el contrato vigente: es el que usan la nómina, los finiquitos y los aguinaldos. Aquí decides los sueldos que hay que revisar; mientras no los resuelvas, la nómina de esas personas no se puede crear ni autorizar."
      />
      <RevisarSueldos />
    </div>
  );
}
