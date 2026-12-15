"use client";
// La empresa ve las personas de su reloj ZKTeco; el servidor solo las da si el reloj es de las empresas de la sesión.
import { useParams } from "next/navigation";
import PersonasDelReloj from "@/components/relojes/PersonasDelReloj";
import { GUIA_RELOJES, RUTA_RELOJES } from "@/components/relojes/RelojesEmpresa";
import { leerClave } from "@/lib/relojes/relojes.mjs";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";

export default function PersonasEmpresa() {
  const { id } = useParams();
  const clave = leerClave(id);
  if (clave?.marca !== "zkteco") return <AvisoFicha tono="error">Solo los relojes ZKTeco pueden mandar su lista de personas a ADAMIA.</AvisoFicha>;
  return <PersonasDelReloj id={clave.id} hrefLista={RUTA_RELOJES} hrefReloj={`${RUTA_RELOJES}/${id}`} guia={GUIA_RELOJES} />;
}
