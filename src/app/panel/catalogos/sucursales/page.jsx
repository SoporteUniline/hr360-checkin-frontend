// (02/12/2026) «Sucursales» es el catálogo de Unidades de negocio; los enlaces viejos llegan ahí.
import { redirect } from "next/navigation";

export default function Sucursales() {
  redirect("/panel/catalogos/unidades-de-negocio");
}
