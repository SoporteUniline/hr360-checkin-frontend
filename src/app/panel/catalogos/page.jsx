// Índice de catálogos, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina y una tabla
// estándar (TARJETA_TABLA con BarraTabla arriba) con un renglón por catálogo; antes eran tarjetas grandes (CatalogoCard).
// (02/12/2026) Los catálogos son los mismos del menú lateral. «Sucursales» lleva a Unidades de negocio (el catálogo de
// sucursales) y «Empleados» a la lista de empleados; «Cuentas bancarias» se quitó: es de la administración de ADAMIA
// (/dashboard/cuentas-bancarias), no de la empresa, y su página en el panel estaba vacía.
// (03/12/2026) «Categorías de documentos» (de la Biblioteca documental) solo si la empresa tiene Gestión documental: la
// lista se filtra con los módulos activos, igual que el menú lateral.
"use client";

import Link from "next/link";
import { BookText, Briefcase, Building, FileWarning, FolderCog, FolderTree, Handshake, MapPin, Store, UserRound } from "lucide-react";
import { useModulosActivos } from "@/components/modulos/useModulos";
import { rutaPermitida } from "@/lib/modulos/menu.mjs";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";

const catalogos = [
  { Icon: Building, title: "Departamentos", path: "/panel/catalogos/departamentos" },
  { Icon: Briefcase, title: "Puestos", path: "/panel/catalogos/puestos" },
  { Icon: Store, title: "Unidades de negocio (sucursales)", path: "/panel/catalogos/unidades-de-negocio" },
  { Icon: MapPin, title: "Áreas de check", path: "/panel/catalogos/areas-check" },
  { Icon: BookText, title: "Tipos de registro", path: "/panel/catalogos/tipos-registro" },
  { Icon: Handshake, title: "Estado civil", path: "/panel/catalogos/estado-civil" },
  { Icon: FolderCog, title: "Categorías de documentos", path: "/panel/catalogos/categorias-documentos" },
  // (03/12/2026) Tipos de acta administrativa y categorías del expediente del empleado (módulo base Empleados).
  { Icon: FileWarning, title: "Tipos de acta", path: "/panel/catalogos/tipos-acta" },
  { Icon: FolderTree, title: "Categorías del expediente", path: "/panel/catalogos/categorias-expediente" },
  { Icon: UserRound, title: "Empleados", path: "/panel/empleados" },
];

export default function Catalogos() {
  const { activos, opciones } = useModulosActivos();
  const lista = catalogos.filter((c) => rutaPermitida(c.path, activos, opciones));
  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina titulo="Catálogos" descripcion="Elige el catálogo que quieres consultar o editar." />
      <section className={TARJETA_TABLA} aria-label="Catálogos">
        <BarraTabla page={1} limit={lista.length} total={lista.length} />
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Catálogo</th>
                <th scope="col" className={`${TH} w-full`} aria-hidden="true" />
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((item) => (
                <tr key={item.path} className={FILA}>
                  <td className={CELDA_NOMBRE}>
                    <Link href={item.path} className="inline-flex items-center gap-2 text-slate-800 no-underline hover:text-brand">
                      <item.Icon className="h-4 w-4 text-[#2563eb]" aria-hidden="true" /> {item.title}
                    </Link>
                  </td>
                  <td />
                  <td className={CELDA_ACCIONES}><AccionesFila acciones={[{ accion: "ver", href: item.path }]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
