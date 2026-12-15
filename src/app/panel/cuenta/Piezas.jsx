"use client";

// Piezas visuales de Mi cuenta: secciones PLANAS (sin tarjeta ni borde), su encabezado y la barra de guardado
// «Sin cambios» / «Cambios sin guardar» + «Guardar».
// (01/12/2026, homologación: docs/homologacion.md y docs/estandar-editar.md) Antes cada parte era una tarjeta blanca con
// borde y campos de 40–44 px; ahora son secciones planas con título de 15 px en negrita, texto de 13 px, campos y botones
// de 36 px (BotonTexto) y la barra de guardar pegada abajo (sticky) en cada formulario.
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import EstadoCambios from "@/components/cambios/EstadoCambios";
import { CLASE_CONTROL_LINEA } from "@/components/formulario";

export function Tarjeta({ titulo, descripcion, icono = null, acciones, children, pie, className = "", ...resto }) {
  return (
    <section className={`min-w-0 ${className}`} data-seccion-cuenta {...resto}>
      {titulo ? (
        <header className="mb-3 flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[15px] font-bold text-slate-900">{titulo}</h2>
            {descripcion ? <p className="m-0 mt-0.5 text-[13px] text-slate-700">{descripcion}</p> : null}
          </div>
          {acciones ? <div className="shrink-0">{acciones}</div> : null}
        </header>
      ) : null}
      <div className="min-w-0">{children}</div>
      {pie ? <footer data-barra-cuenta className="sticky bottom-0 z-10 mt-5 border-t border-slate-200 bg-white py-3">{pie}</footer> : null}
    </section>
  );
}

// Subtítulo de grupo dentro de una sección (proximidad antes que separadores).
export function Grupo({ titulo, descripcion, children }) {
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="mb-3">
        <span className="block text-[13px] font-bold text-slate-900">{titulo}</span>
        {descripcion ? <span className="mt-0.5 block text-[13px] text-slate-700">{descripcion}</span> : null}
      </legend>
      {children}
    </fieldset>
  );
}

// Barra de guardado: estado a la izquierda, botón de 36 px a la derecha (BotonTexto del estándar).
// conEstado: false en formularios donde «Sin cambios» no aplica (contraseña).
// arriba: copia de la barra en el encabezado de un formulario largo (la de abajo es la principal).
export function BarraGuardar({ hayCambios, guardando, texto = "Guardar", form, conEstado = true, tipo = "submit", onClick, arriba = false }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 text-[13px]">
      {conEstado ? <EstadoCambios hayCambios={hayCambios} /> : null}
      <BotonTexto
        variante="primario"
        type={tipo}
        form={form}
        onClick={onClick}
        {...(arriba ? { "data-boton-guardar-arriba": "" } : { "data-boton-guardar": "" })}
        disabled={!hayCambios || guardando}
        aria-busy={guardando || undefined}
      >
        {guardando ? "Guardando…" : texto}
      </BotonTexto>
    </div>
  );
}

// Clases de los campos: las del estándar (36 px, 13 px; 16 px en celular para que iOS no acerque la pantalla).
// (01/12/2026, homologación parte 4, versión A) Campos «en línea» (sin caja, solo línea gris abajo; azul al enfocar, rojo
// con error) y etiqueta negra en negritas arriba. shadow-none y ring-0: el Input de shadcn trae sombra y anillo de caja.
export const claseCampo = `${CLASE_CONTROL_LINEA} shadow-none focus-visible:ring-0 aria-invalid:border-peligro`;
export const claseEtiqueta = "text-[13px] font-semibold text-slate-900";
