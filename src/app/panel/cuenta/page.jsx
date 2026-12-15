"use client";
// Mi cuenta del panel. Las pestañas visitadas siguen montadas (ocultas) para no perder lo escrito al cambiar de
// pestaña; GuardiaCuenta pregunta antes de salir si algo quedó sin guardar.
// (01/12/2026, homologación: docs/homologacion.md y docs/estandar-editar.md) A todo el ancho, con las medidas del estándar
// (TOKENS_ESTANDAR: 13 px, campos y botones de 36 px), pestañas como las de la ficha (14 px, subrayado azul, sin íconos),
// secciones planas sin tarjetas y la barra de guardar de cada formulario pegada abajo. Mismas pestañas, guardados y guardia.
import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import BasicInfoForm from "./BasicInfoForm";
import { Icon } from "@iconify/react";
import useSWR from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import PasswordChange from "./Contrasena";
import { UserCog, Check } from "lucide-react";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import EmpresaInfoForm from "./Empresa/EmpresaForm";
import ErrorPage from "@/components/ErrorPage";
import { etiquetaRol, nombreEmpresaActiva } from "@/lib/miCuenta.mjs";
import { GuardiaCuentaProvider } from "./GuardiaCuenta";
import { useConfirmarSalida } from "@/components/cambios/CambiosPendientes";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { estandarFormulario } from "@/components/formulario";

const PESTANAS = [
  { valor: "cuenta", texto: "Mi cuenta" },
  { valor: "contrasenia", texto: "Seguridad" },
  { valor: "empresa", texto: "Mi empresa" },
];

// Como PestanasFicha de la ficha (14 px, subrayado azul de 2 px, sin íconos); anula el fondo, borde y sombra de la base.
const clasePestana =
  "-mb-px h-auto flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-3 pb-2.5 pt-1 text-[14px] font-normal text-slate-500 shadow-none hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 data-[state=active]:border-[#2563eb] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#2563eb] data-[state=active]:shadow-none";
// Medidas del estándar para los Input, Button y FormLabel de shadcn de adentro (docs/estandar-editar.md).
const MEDIDAS = `${estandarFormulario.TOKENS_ESTANDAR} ${estandarFormulario.SHADCN_ESTANDAR}`;

export default function MyAccountReclutador() {
  const { dataUser } = useAuth();
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState(null);
  const [pestana, setPestana] = useState("cuenta");
  const [visitadas, setVisitadas] = useState(() => new Set(["cuenta"]));
  // Cambiar de empresa con cambios sin guardar pregunta antes, igual que salir de la pantalla.
  const confirmarSalida = useConfirmarSalida();

  // id de empresa activa para el tab "Mi empresa"
  const idEmpresaActiva = empresaSeleccionada ?? dataUser?.id_empresa;
  const tieneMultiplesEmpresas = (dataUser?.empresas_detalle?.length ?? 0) > 1;

  const { data, isLoading, error } = useSWR(
    dataUser?.id_usuario ? `/users/${dataUser.id_usuario}` : null,
    fetcherWithToken,
    swr_config,
  );

  const cambiarPestana = (valor) => {
    setPestana(valor);
    setVisitadas((prev) => (prev.has(valor) ? prev : new Set(prev).add(valor)));
  };

  if (isLoading) {
    return (
      <div role="status" className="flex flex-col justify-center items-center gap-3 h-100">
        <Icon icon="line-md:loading-loop" width="40" height="40" />
        <p>Cargando...</p>
      </div>
    );
  }

  if (error) return <ErrorPage message={error?.message} />;

  const rol = etiquetaRol(data?.tipo_usuario ?? dataUser?.tipo_usuario);
  const empresa = nombreEmpresaActiva(dataUser);

  const accesoModulos = (
    // Módulos por empresa: se configuran en su propia pantalla.
    <section className="min-w-0 border-t border-slate-100 pt-5" data-acceso-modulos>
      <h2 className="m-0 text-[15px] font-bold text-slate-900">Módulos de tu empresa</h2>
      <p className="m-0 mt-0.5 text-[13px] text-slate-500">Prende o apaga lo que usan, o contrata más.</p>
      <BotonTexto href="/panel/modulos" className="mt-3">Ir a Módulos</BotonTexto>
    </section>
  );

  return (
    <GuardiaCuentaProvider>
      <div className={`w-full space-y-5 p-1 text-[13px] text-slate-700 ${MEDIDAS}`} data-vista="mi-cuenta">
        <EncabezadoPagina
          icono={UserCog}
          titulo="Mi cuenta"
          subtitulo="Administra tu información personal, seguridad y datos de tu empresa"
        />

        <Tabs value={pestana} onValueChange={cambiarPestana} className="w-full gap-5">
          <div className="-mt-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
            <TabsList aria-label="Secciones de mi cuenta" className="h-auto w-max min-w-full justify-start gap-1 rounded-none bg-transparent p-0">
              {PESTANAS.map(({ valor, texto }) => (
                <TabsTrigger key={valor} value={valor} className={clasePestana}>
                  {texto}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="cuenta" forceMount className="mt-0 data-[state=inactive]:hidden">
            <BasicInfoForm user={data} rol={rol} empresa={empresa} />
          </TabsContent>
          <TabsContent value="contrasenia" forceMount className="mt-0 data-[state=inactive]:hidden">
            {visitadas.has("contrasenia") ? <PasswordChange user={data} /> : null}
          </TabsContent>
          <TabsContent value="empresa" forceMount className="mt-0 space-y-5 data-[state=inactive]:hidden">
            {visitadas.has("empresa") ? (
              <>
                {tieneMultiplesEmpresas && (
                  <section className="border-b border-slate-100 pb-5">
                    <h2 id="titulo-empresas" className="m-0 mb-3 text-[15px] font-bold text-slate-900">
                      Selecciona la empresa a editar
                    </h2>
                    <div role="group" aria-labelledby="titulo-empresas" className="flex flex-wrap gap-2">
                      {dataUser.empresas_detalle.map((emp) => {
                        const activa = idEmpresaActiva === emp.id_empresa;
                        return (
                          <button
                            key={emp.id_empresa}
                            type="button"
                            aria-pressed={activa}
                            onClick={() => { if (!activa) confirmarSalida(() => setEmpresaSeleccionada(emp.id_empresa)); }}
                            className={`inline-flex h-9 max-w-full items-center gap-2 rounded-xl border px-3.5 text-[13px] font-semibold transition-colors ${
                              activa
                                ? "border-[#2563eb] bg-blue-50 text-[#2563eb]"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#2563eb]/50 hover:text-[#2563eb]"
                            }`}
                          >
                            {emp.url_imagen ? (
                              <img src={emp.url_imagen} alt="" className="size-5 shrink-0 rounded object-cover" />
                            ) : null}
                            <span className="truncate">{emp.nombre}</span>
                            {activa ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
                <EmpresaInfoForm key={idEmpresaActiva} idEmpresa={idEmpresaActiva} lateral={accesoModulos} />
              </>
            ) : null}
          </TabsContent>
        </Tabs>
      </div>
    </GuardiaCuentaProvider>
  );
}
