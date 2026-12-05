import { redirect } from "next/navigation";

// /recursos → el centro de Recursos RH del blog, con el filtro de Ebooks (05/12/2026, docs/marketing-rh.md).
export default function Recursos() {
  redirect("/blog/recursos?tipo=ebook");
}
