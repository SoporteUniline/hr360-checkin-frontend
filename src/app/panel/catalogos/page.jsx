// Índice de catálogos, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina y una tabla
// estándar (TARJETA_TABLA con BarraTabla arriba) con un renglón por catálogo; antes eran tarjetas grandes (CatalogoCard).
// Los enlaces son los mismos de antes (sin cambiar rutas).
import Link from "next/link";
import { BookText, Building, Handshake, Landmark, Store, UserRound } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";

const catalogos = [
  { Icon: UserRound, title: "Empleados", path: "/panel/catalogos/empleados" },
  { Icon: BookText, title: "Tipos de registro", path: "/panel/catalogos/tipos-registro" },
  { Icon: Building, title: "Departamentos", path: "/panel/catalogos/departamentos" },
  { Icon: Store, title: "Sucursales", path: "/panel/catalogos/sucursales" },
  { Icon: Handshake, title: "Estado civil", path: "/panel/catalogos/estado-civil" },
  { Icon: Landmark, title: "Cuentas bancarias", path: "/panel/catalogos/cuentas-bancarias" },
];

export default function Catalogos() {
  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina titulo="Catálogos" descripcion="Elige el catálogo que quieres consultar o editar." />
      <section className={TARJETA_TABLA} aria-label="Catálogos">
        <BarraTabla page={1} limit={catalogos.length} total={catalogos.length} />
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
              {catalogos.map((item) => (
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
