import useSWR from "swr";
import { fetcherWithToken } from "@/lib/fetcher";
import { useAuth } from "@/context/AuthContext";
import { urlTiposPermiso } from "@/lib/asistencia/tiposEmpresa.mjs";

// `idEmpresa` (opcional): la empresa que muestra la pantalla. Sin ella, la de la sesión (como antes).
export default function useTiposPermisoData(idEmpresa) {
  const { dataUser } = useAuth();
  const { data, error, isLoading } = useSWR(urlTiposPermiso(idEmpresa, dataUser), fetcherWithToken);
  return { data, error, isLoading };
}
