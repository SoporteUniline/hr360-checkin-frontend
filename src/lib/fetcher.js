import { demoCompartida } from "./demo-compartida.mjs";
import Cookies from "js-cookie";
import axios from "./axios";

export const fetcherWithToken = async (url) => {
  const token = Cookies.get("token");

  const res = await axios.get(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export async function cargarListadoEmpleados(url) {
  if (!demoCompartida) return fetcherWithToken(url);
  const [ruta, consulta] = url.split("?");
  const params = new URLSearchParams(consulta);
  params.set("page", "1");
  params.set("limit", "100");
  const primera = await fetcherWithToken(`${ruta}?${params}`);
  const filas = [...(primera.data || [])];
  const paginas = Math.ceil(Number(primera.total || filas.length) / 100);
  for (let pagina = 2; pagina <= paginas; pagina++) {
    params.set("page", String(pagina));
    const siguiente = await fetcherWithToken(`${ruta}?${params}`);
    if (!siguiente.data?.length) break;
    filas.push(...siguiente.data);
  }
  return { ...primera, data: filas };
}

export const fetcher = (url) => axios.get(url).then((res) => res.data);

export const swr_config = {
  //revalidateOnFocus: false, // no refetch al enfocar la ventana
  //revalidateOnReconnect: false, // no refetch si el usuario se reconecta a internet
  shouldRetryOnError: false, // no volver a intentar si hay error (como 404)
};
