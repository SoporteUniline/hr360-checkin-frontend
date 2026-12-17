"use client";

// Clima organizacional y NOM-035 (panel de RH y del dueño). Una dirección por vista:
//   /panel/clima                 Resultados (tablero)
//   /panel/clima/encuestas       Encuestas y plantillas
//   /panel/clima/encuestas/editor/<id>     Editar una plantilla de la empresa
//   /panel/clima/encuestas/lanzar/<id>     Destinatarios, fechas y canales de una encuesta
//   /panel/clima/nom035          Resultados NOM-035, Guía I confidencial y obligaciones
//   /panel/clima/nom035/expediente  Expediente para inspección por centro de trabajo (26/11/2026)
//   /panel/clima/nom035/buzon       Buzón confidencial de quejas y denuncias (26/11/2026)
//   /panel/clima/analitica       Cortes, mapa de calor e impulsores del compromiso (26/11/2026)
// Homologación 01/12/2026 (docs/homologacion.md): página blanca de orilla a orilla con secciones planas (como la ficha),
// EncabezadoPagina del estándar.
// (01/12/2026, pedido del dueño: «no quiero tabs cuando tienen vista») Sin barra de pestañas: cada sección es su página
// y se llega desde el menú lateral (grupo CLIMA Y NOM-035, en este orden); el encabezado lleva el título y el subtítulo
// de la sección actual.
import useSWR from "swr";
import { HeartHandshake } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { ProveedorRanuraAlta } from "@/components/formulario/RanuraAlta";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { Cargando, Vacio, errorDe, get, ruta } from "./ui";
import Tablero from "./Tablero";
import Encuestas from "./Encuestas";
import Editor from "./Editor";
import Lanzar from "./Lanzar";
import Nom035Seccion from "./Nom035Seccion";
import Analitica from "./Analitica";
import RiesgoRotacion from "./RiesgoRotacion";
import CicloVida from "./CicloVida";
import { RevisionIa } from "./IaEncuesta";
import { iaNom035, iaTablero } from "./IaResultados";

const PESTANAS = [
  {
    clave: "resultados",
    href: "/panel/clima",
    texto: "Resultados",
    titulo: "Clima y NOM-035",
    subtitulo: "Cómo se siente tu gente: clima, eNPS y participación, siempre anónimo.",
  },
  {
    clave: "encuestas",
    href: "/panel/clima/encuestas",
    texto: "Encuestas y plantillas",
    subtitulo: "Plantillas profesionales gratis, tus encuestas y su avance.",
  },
  {
    clave: "analitica",
    href: "/panel/clima/analitica",
    texto: "Analítica",
    subtitulo: "Cortes por antigüedad, puesto y sucursal, mapa de calor y qué mueve el compromiso.",
  },
  {
    clave: "nom035",
    href: "/panel/clima/nom035",
    texto: "NOM-035",
    subtitulo: "Factores de riesgo psicosocial con el cuestionario oficial de la STPS.",
  },
];

function vistaDe(segmentos) {
  const [a, b, c] = segmentos;
  if (a === "encuestas" && b === "editor" && c) return { pestana: "encuestas", vista: "editor", id: Number(c) };
  if (a === "encuestas" && b === "lanzar" && c) return { pestana: "encuestas", vista: "lanzar", id: Number(c) };
  if (a === "encuestas") return { pestana: "encuestas", vista: "encuestas" };
  if (a === "nom035") return { pestana: "nom035", vista: "nom035", sub: ["expediente", "buzon"].includes(b) ? b : "resultados" };
  if (a === "analitica") return { pestana: "analitica", vista: "analitica" };
  return { pestana: "resultados", vista: "resultados" };
}

export function useInicio(idEmpresa) {
  return useSWR(idEmpresa ? ruta("/inicio", idEmpresa) : null, get, { shouldRetryOnError: false });
}

export function useIa(idEmpresa) {
  return useSWR(idEmpresa ? ruta("/ia/estado", idEmpresa) : null, get, { shouldRetryOnError: false });
}

function Contenido({ v, idEmpresa }) {
  const inicio = useInicio(idEmpresa);
  if (inicio.error) {
    const sinMigracion = inicio.error?.response?.data?.codigo === "SIN_MIGRACION";
    return <Vacio titulo={sinMigracion ? "Falta preparar la base de datos" : "No se pudo cargar Clima"} texto={errorDe(inicio.error)} />;
  }
  if (!inicio.data) return <Cargando />;
  const props = { idEmpresa, inicio: inicio.data };
  if (v.vista === "encuestas")
    return (
      <div className="space-y-4">
        <Encuestas {...props} />
        <CicloVida idEmpresa={idEmpresa} />
      </div>
    );
  if (v.vista === "editor") return <Editor key={v.id} id={v.id} {...props} revision={RevisionIa} />;
  if (v.vista === "lanzar") return <Lanzar key={v.id} id={v.id} {...props} />;
  if (v.vista === "nom035") return <Nom035Seccion sub={v.sub} {...props} extra={iaNom035(idEmpresa)} />;
  if (v.vista === "analitica") return <Analitica idEmpresa={idEmpresa} />;
  return (
    <div className="space-y-4">
      <Tablero {...props} extra={iaTablero(idEmpresa)} />
      <RiesgoRotacion idEmpresa={idEmpresa} />
    </div>
  );
}

export default function ModuloClima({ segmentos = [] }) {
  const v = vistaDe(segmentos);
  const empresa = useEmpresaNomina();
  const pestana = PESTANAS.find((p) => p.clave === v.pestana);
  // (17/12/2026, homologación del botón de crear) «Nueva encuesta» arriba a la derecha: en Resultados lleva a Encuestas;
  // en Encuestas la pone la propia vista (AltaEncabezado, crea una en blanco). Editor, Lanzar, Analítica y NOM-035 no crean.
  const alta = v.vista === "resultados" ? <BotonAlta corto="Nueva" href="/panel/clima/encuestas">Nueva encuesta</BotonAlta> : null;
  return (
    <ProveedorRanuraAlta>
      <div
        className="-m-5 flex min-w-0 flex-col gap-5 bg-white px-4 pb-8 pt-5 text-[13px] lg:px-10 lg:pt-7"
        data-vista="clima"
        data-estilo="estandar"
      >
        <EncabezadoPagina
          icono={HeartHandshake}
          titulo={pestana.titulo ?? pestana.texto}
          descripcion={pestana.subtitulo}
          acciones={<SelectorEmpresa {...empresa} />}
          alta={alta}
        />
        {empresa.idEmpresa ? <Contenido key={empresa.idEmpresa} v={v} idEmpresa={empresa.idEmpresa} /> : <Cargando />}
      </div>
    </ProveedorRanuraAlta>
  );
}
