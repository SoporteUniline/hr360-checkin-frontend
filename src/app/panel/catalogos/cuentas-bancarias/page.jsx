// (02/12/2026) Esta página estaba vacía: las cuentas bancarias son de la administración de ADAMIA
// (/dashboard/cuentas-bancarias). Quien llegue aquí por un enlace viejo vuelve al índice de catálogos.
import { redirect } from "next/navigation";

export default function CuentasBancarias() {
  redirect("/panel/catalogos");
}
