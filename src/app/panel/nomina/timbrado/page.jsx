"use client";

// Nómina › Timbrado (28/11/2026): sello digital (CSD) de la empresa, datos que le faltan a R3 para timbrar (razón
// social, clase de riesgo, entidad), lo que falta y el contador de timbres del mes. Estilo ADAMIA (docs/sistema-diseno.md §0).
// Backend: /checador/nomina/timbrado (hr360-checkin-backend/docs/timbrado-nomina.md). El .key y la contraseña van al
// servidor solo para mandarlos al PAC: ADAMIA no los guarda.
import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { BadgeCheck, Building2, FileKey2, ImageUp, ListChecks, ReceiptText } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { CampoFormulario, EtiquetaEstado } from "@/components/formulario";
import SeccionDetalle, { DatoDestacado, DatoDetalle, ListaDetalle } from "@/components/detalle/SeccionDetalle";
import { SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Cargando } from "@/components/nomina/ModuloNomina";
import Aviso from "@/components/nomina/AvisoTimbrado";
import { dinero, fechaHora, mesTexto, revisarArchivosCsd, vigenciaCsd } from "@/lib/nomina/timbrado.mjs";
import { RUTA_TIMBRES, esWebp, miles, revisarLogo } from "@/lib/nomina/timbres.mjs";
import { descargar } from "@/components/nomina/comun";

const get = (url) => axios.get(url).then((r) => r.data);
const CAMPOS = ["razon_social", "riesgo_puesto", "clave_ent_fed"];

function SubirCsd({ idEmpresa, alSubir }) {
  const { enqueueSnackbar } = useSnackbar();
  const [cer, setCer] = useState(null);
  const [key, setKey] = useState(null);
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState({});
  const [rechazo, setRechazo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const subir = async (e) => {
    e.preventDefault();
    const err = revisarArchivosCsd({ cer, key, password });
    setErrores(err);
    setRechazo(null);
    if (Object.keys(err).length) return;
    const f = new FormData();
    f.append("cer", cer);
    f.append("key", key);
    f.append("password", password);
    setOcupado(true);
    try {
      // La instancia de axios manda JSON por omisión: sin esto convertiría el FormData en JSON y no llegarían los archivos.
      await axios.post(`/checador/nomina/timbrado/configuracion/${idEmpresa}/csd`, f, { headers: { "Content-Type": "multipart/form-data" } });
      enqueueSnackbar("Sello digital cargado en el PAC.", { variant: "success" });
      setPassword("");
      setCer(null);
      setKey(null);
      e.target.reset();
      alSubir();
    } catch (error) {
      setRechazo(mensajeError(error, "No se pudo cargar el sello digital."));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <form onSubmit={subir} className="grid gap-4" data-subir-csd noValidate>
      <div className="grid gap-4 md:grid-cols-3">
        <CampoFormulario id="csd-cer" etiqueta="Certificado (.cer)" error={errores.cer}>
          {(p) => <input {...p} type="file" accept=".cer" onChange={(e) => setCer(e.target.files?.[0] ?? null)} />}
        </CampoFormulario>
        <CampoFormulario id="csd-key" etiqueta="Llave privada (.key)" error={errores.key}>
          {(p) => <input {...p} type="file" accept=".key" onChange={(e) => setKey(e.target.files?.[0] ?? null)} />}
        </CampoFormulario>
        <CampoFormulario id="csd-password" etiqueta="Contraseña de la llave" error={errores.password} ayuda="No se guarda: solo se usa para cargarlo en el PAC.">
          {(p) => <input {...p} type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </CampoFormulario>
      </div>
      {rechazo ? <Aviso tono="rojo">{rechazo}</Aviso> : null}
      <p className="text-texto-apagado">Es el sello digital (CSD) que da el SAT para facturar, no la e.firma. ADAMIA revisa que la contraseña abra la llave y que sea del RFC de la empresa.</p>
      <Button type="submit" size="lg" className="w-fit" loading={ocupado}>Cargar sello digital</Button>
    </form>
  );
}

// (29/11/2026) pdf-lib (el recibo del servidor) no lee WebP: el navegador lo convierte a PNG antes de subirlo.
async function aPng(archivo) {
  const img = await createImageBitmap(archivo);
  const lienzo = document.createElement("canvas");
  lienzo.width = img.width;
  lienzo.height = img.height;
  lienzo.getContext("2d").drawImage(img, 0, 0);
  const blob = await new Promise((r) => lienzo.toBlob(r, "image/png"));
  return new File([blob], archivo.name.replace(/\.webp$/i, ".png"), { type: "image/png" });
}

// Logo del recibo timbrado (29/11/2026): es la imagen de la empresa (la de «Mi empresa»). PNG, JPG o WebP de hasta 2 MB.
function LogoRecibo({ idEmpresa, logo, alSubir }) {
  const { enqueueSnackbar } = useSnackbar();
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [viendo, setViendo] = useState(false);
  const subir = async (e) => {
    e.preventDefault();
    const err = revisarLogo(archivo);
    setError(err);
    if (err) return;
    setOcupado(true);
    try {
      const f = new FormData();
      f.append("logo", esWebp(archivo) ? await aPng(archivo) : archivo);
      await axios.post(`/checador/nomina/timbrado/configuracion/${idEmpresa}/logo`, f, { headers: { "Content-Type": "multipart/form-data" } });
      enqueueSnackbar("Logo guardado: así saldrá en los recibos timbrados.", { variant: "success" });
      setArchivo(null);
      e.target.reset();
      alSubir();
    } catch (err2) {
      setError(mensajeError(err2, "No se pudo guardar el logo."));
    } finally {
      setOcupado(false);
    }
  };
  const vistaPrevia = async () => {
    setViendo(true);
    try { await descargar(axios, `/checador/nomina/timbrado/configuracion/${idEmpresa}/vista-previa`, "vista-previa-recibo.pdf", true); }
    catch (err) { enqueueSnackbar(mensajeError(err, "No se pudo abrir la vista previa."), { variant: "error" }); }
    finally { setViendo(false); }
  };
  return (
    <SeccionDetalle titulo="Logo del recibo" subtitulo="Sale arriba en el PDF de cada recibo timbrado; si no hay, va el nombre de la empresa" icono={ImageUp} data-seccion="logo">
      <div className="flex shrink-0 items-center justify-center rounded-[14px] border border-borde bg-white p-3" style={{ width: 200, height: 96 }} data-logo-actual>
        {logo?.url ? <img src={logo.url} alt="Logo actual de la empresa" className="max-h-full max-w-full object-contain" /> : <span className="text-texto-apagado">Sin logo</span>}
      </div>
      <form onSubmit={subir} className="grid w-full min-w-0 flex-1 gap-3" noValidate data-subir-logo>
        {logo?.url && !logo.apto_pdf ? <Aviso>Tu logo actual está en WebP y no puede ir en el PDF: vuelve a subirlo aquí (se convierte solo).</Aviso> : null}
        <CampoFormulario id="logo-archivo" etiqueta="Imagen del logo (PNG, JPG o WebP, máximo 2 MB)" error={error} ayuda="Es la misma imagen de tu empresa en ADAMIA (Mi empresa): si la cambias aquí, cambia allá.">
          {(p) => <input {...p} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); setError(null); }} />}
        </CampoFormulario>
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" variant="outline" loading={ocupado} disabled={!archivo}>Guardar logo</Button>
          <Button type="button" variant="outline-brand" onClick={vistaPrevia} loading={viendo}>Vista previa del recibo (PDF)</Button>
        </div>
      </form>
    </SeccionDetalle>
  );
}

export default function TimbradoNomina() {
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina();
  const { data, error, isLoading, mutate } = useSWR(empresa.idEmpresa ? `/checador/nomina/timbrado/configuracion?empresa=${empresa.idEmpresa}` : null, get);
  const [borrador, setBorrador] = useState({});
  const [guardando, setGuardando] = useState(false);
  const datos = data?.empresa;

  useEffect(() => {
    if (datos) setBorrador(Object.fromEntries(CAMPOS.map((k) => [k, datos[k] ?? ""])));
  }, [datos]);
  const cambios = datos ? Object.fromEntries(CAMPOS.filter((k) => String(borrador[k] ?? "") !== String(datos[k] ?? "")).map((k) => [k, borrador[k] || null])) : {};

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/timbrado/configuracion/${empresa.idEmpresa}`, cambios);
      enqueueSnackbar("Datos para timbrar guardados.", { variant: "success" });
      await mutate();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudieron guardar los datos."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const campo = (k) => ({ value: borrador[k] ?? "", onChange: (e) => setBorrador({ ...borrador, [k]: e.target.value }) });

  const sinConfigurar = error?.response?.data?.codigo === "FALTA_CONFIGURAR";
  const v = vigenciaCsd(data?.csd);
  const mes = data?.consumo?.meses?.[0];
  return (
    <ModuloNomina acciones={<SelectorEmpresa {...empresa} />}>
      {sinConfigurar ? (
        <div data-pagina="timbrado-nomina" className="grid max-w-4xl gap-5 text-cuerpo text-texto"><h2 className="font-titulo text-titulo-seccion font-bold text-navy">Timbrado de recibos</h2><Aviso titulo="Falta configurar el timbrado">{error.response.data.error}</Aviso></div>
      ) : error ? (
        <Aviso tono="rojo">{mensajeError(error, "No se pudo cargar el timbrado.")}</Aviso>
      ) : isLoading || !data ? (
        <Cargando />
      ) : (
        <div className="grid max-w-5xl gap-5 text-cuerpo text-texto" data-pagina="timbrado-nomina">
          {!data.pac.configurado ? (
            <Aviso titulo="Falta configurar la cuenta del PAC">
              <p>El equipo de ADAMIA debe configurar la cuenta de Facturama en el servidor. Mientras tanto puedes dejar listos los datos; la nómina sigue funcionando igual.</p>
              {data.pac.faltan?.length ? <p>Faltan en el servidor: {data.pac.faltan.join(", ")}.</p> : null}
            </Aviso>
          ) : data.pac.ambiente === "sandbox" ? (
            <Aviso tono="azul" titulo="Ambiente de pruebas (sandbox)">Los recibos que se timbren ahora no tienen validez ante el SAT.</Aviso>
          ) : null}

          <SeccionDetalle titulo="Sello digital (CSD)" subtitulo="Con él la empresa firma sus recibos ante el SAT" icono={FileKey2} data-seccion="csd">
            <DatoDestacado etiqueta="Estado" valor={data.csd.estado === "cargado" ? data.csd.rfc : "Sin cargar"} pastilla={{ tono: v.tono, texto: v.texto }} />
            <ListaDetalle columnas={2}>
              <DatoDetalle etiqueta="Vigencia" valor={v.detalle} />
              <DatoDetalle etiqueta="Número de certificado" valor={data.csd.no_certificado} />
              <DatoDetalle etiqueta="Cargado" valor={data.csd.cargado_en ? `${fechaHora(data.csd.cargado_en)}${data.csd.cargado_por ? ` · ${data.csd.cargado_por}` : ""}` : null} />
              <DatoDetalle etiqueta="RFC de la empresa" valor={datos.rfc} />
            </ListaDetalle>
          </SeccionDetalle>
          <section aria-label="Cargar el sello digital" className="rounded-tarjeta bg-suave p-4 lg:p-[22px]">
            <div className="rounded-seccion bg-white p-4 lg:p-5">
              <h3 className="mb-3 font-titulo text-[19px] font-bold text-navy">{data.csd.estado === "cargado" ? "Reemplazar el sello digital" : "Cargar el sello digital"}</h3>
              {datos.rfc ? <SubirCsd idEmpresa={empresa.idEmpresa} alSubir={() => mutate()} /> : (
                <p>Primero captura el RFC de la empresa en <Link className="font-semibold text-brand underline" href="/panel/nomina/configuracion">Nómina › Configuración</Link>.</p>
              )}
            </div>
          </section>

          <SeccionDetalle titulo="Datos para timbrar" subtitulo="Lo que el recibo timbrado pide además de los datos fiscales" icono={Building2} data-seccion="datos">
            <form onSubmit={guardar} className="grid w-full gap-4" noValidate>
              <div className="grid gap-4 md:grid-cols-3">
                <CampoFormulario id="tim-razon" etiqueta="Razón social" ayuda="Igual que en la constancia de situación fiscal, sin «S.A. de C.V.».">
                  {(p) => <input {...p} maxLength={254} autoComplete="off" {...campo("razon_social")} />}
                </CampoFormulario>
                <CampoFormulario id="tim-riesgo" etiqueta="Clase de riesgo de trabajo" ayuda="La de tu registro patronal ante el IMSS.">
                  {(p) => (
                    <select {...p} {...campo("riesgo_puesto")}>
                      <option value="">Elige la clase…</option>
                      {data.catalogos.riesgo_puesto.map((r) => <option key={r.clave} value={r.clave}>{r.texto}</option>)}
                    </select>
                  )}
                </CampoFormulario>
                <CampoFormulario id="tim-entidad" etiqueta="Estado donde trabaja el personal">
                  {(p) => (
                    <select {...p} {...campo("clave_ent_fed")}>
                      <option value="">Elige el estado…</option>
                      {data.catalogos.estados.map((r) => <option key={r.clave} value={r.clave}>{r.texto}</option>)}
                    </select>
                  )}
                </CampoFormulario>
              </div>
              <p className="text-texto-apagado">RFC, régimen fiscal, código postal y registro patronal se toman de <Link className="font-semibold text-brand underline" href="/panel/nomina/configuracion">Nómina › Configuración</Link>.</p>
              <Button type="submit" variant="outline" className="w-fit" disabled={!Object.keys(cambios).length} loading={guardando}>Guardar datos para timbrar</Button>
            </form>
          </SeccionDetalle>

          <SeccionDetalle titulo="Lo que falta para timbrar" subtitulo="De la empresa (lo de cada persona se ve en cada nómina)" icono={ListChecks} data-seccion="falta">
            {data.faltantes.length || data.avisos.length ? (
              <ul className="grid w-full gap-2" data-faltantes-empresa>
                {data.faltantes.map((f) => <li key={f.campo + f.texto} className="flex flex-wrap items-center gap-2"><EtiquetaEstado tono="error">Falta</EtiquetaEstado><span>{f.texto}</span></li>)}
                {data.avisos.map((a) => <li key={a} className="flex flex-wrap items-center gap-2"><EtiquetaEstado tono="aviso">Revisar</EtiquetaEstado><span>{a}</span></li>)}
              </ul>
            ) : <p className="flex items-center gap-2 font-semibold"><BadgeCheck className="size-5 text-brand" aria-hidden="true" /> A la empresa no le falta nada para timbrar.</p>}
          </SeccionDetalle>

          <LogoRecibo idEmpresa={empresa.idEmpresa} logo={data.logo} alSubir={() => mutate()} />

          <SeccionDetalle titulo="Timbres del mes" subtitulo="Cada recibo timbrado usa un timbre; una cancelación no lo devuelve" icono={ReceiptText} data-seccion="consumo"
            accion={<Link href={RUTA_TIMBRES} className="font-semibold text-brand underline" data-ir-timbres>Mis timbres →</Link>}>
            <DatoDestacado etiqueta={mes ? `Timbres de ${mesTexto(mes.mes)}` : "Timbres"} valor={mes?.timbrados ?? 0} sufijo={`a ${dinero(data.consumo.precio)} c/u`} />
            <ListaDetalle columnas={2}>
              <DatoDetalle etiqueta="Saldo de timbres" valor={data.timbres?.disponible ? `${miles(data.timbres.saldo)} timbres` : "—"} data-saldo-config />
              <DatoDetalle etiqueta="Cancelaciones" valor={String(mes?.cancelados ?? 0)} />
              <DatoDetalle etiqueta="Importe" valor={`${dinero(mes?.importe ?? 0)}${data.consumo.cobro_activo ? "" : " · todavía no se cobra"}`} />
              {(data.consumo.meses ?? []).slice(1, 4).map((m) => <DatoDetalle key={m.mes} etiqueta={mesTexto(m.mes)} valor={`${m.timbrados} timbres · ${m.cancelados} cancelados`} />)}
            </ListaDetalle>
          </SeccionDetalle>
        </div>
      )}
    </ModuloNomina>
  );
}
