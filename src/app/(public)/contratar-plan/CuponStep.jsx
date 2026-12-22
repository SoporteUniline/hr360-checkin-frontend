"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CuponStep({
  codigo,
  onChange,
  validarCupon,
  cuponValidando,
  cuponAplicado,
  cuponMensaje,
  submitting,
  onBack,
  onSkip,
}) {
  const [confirmarOmision, setConfirmarOmision] = useState(false);

  const ocupado = cuponValidando || submitting;

  const handleSkip = (event) => {
    if (ocupado) return;

    if (codigo.trim()) {
      setConfirmarOmision(true);
      return;
    }

    onSkip(event);
  };

  const confirmarSinCupon = (event) => {
    if (ocupado) return;

    setConfirmarOmision(false);
    onSkip(event);
  };

  return (
    <div className="ct-coupon">
      <div className="ct-steps">
        <span className="ct-step is-complete">
          <b>✓</b> Tus datos
        </span>

        <span className="ct-step-line" />

        <span className="ct-step is-active">
          <b>2</b> Promoción
        </span>
      </div>

      <div className="ct-coupon-header">
        <div className="ct-coupon-icon">
          <TicketIcon />
        </div>

        <span className="ct-coupon-eyebrow">ÚLTIMO PASO</span>

        <h2>¿Tienes un cupón?</h2>

        <p>
          Si cuentas con un código promocional, este es el momento de
          utilizarlo. ¡No pierdas tus beneficios!
        </p>
      </div>

      <div className="ct-coupon-field">
        <label htmlFor="codigo-cupon">Código promocional</label>

        <input
          id="codigo-cupon"
          name="codigo_cupon"
          value={codigo}
          onChange={onChange}
          placeholder="Escribe tu código aquí"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          disabled={ocupado}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();

              if (!ocupado && codigo.trim() && !cuponAplicado) {
                validarCupon();
              }
            }
          }}
        />
      </div>

      {cuponMensaje && (
        <div
          role="status"
          className={`ct-coupon-message ${
            cuponAplicado ? "is-success" : "is-error"
          }`}
        >
          {cuponMensaje}
        </div>
      )}

      {cuponAplicado && (
        <div className="ct-coupon-benefit">
          <span>✓ Promoción aplicada</span>

          <strong>{cuponAplicado.descripcion}</strong>

          <p>
            Después de la promoción se aplicará el precio normal de tu
            contratación.
          </p>
        </div>
      )}

      <div className="ct-coupon-actions">
        {!cuponAplicado ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={validarCupon}
              disabled={ocupado || !codigo.trim()}
            >
              {cuponValidando ? "Validando cupón..." : "Aplicar cupón"}
            </button>

            <button
              type="button"
              className="btn btn-line"
              disabled={ocupado}
              onClick={handleSkip}
            >
              {submitting ? "Procesando..." : "Continuar sin cupón →"}
            </button>
          </>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={ocupado}>
            {submitting ? "Procesando..." : "Continuar al pago →"}
          </button>
        )}
      </div>

      <div className="ct-coupon-footer">
        <button type="button" onClick={onBack} disabled={ocupado}>
          ← Volver a mis datos
        </button>
      </div>

      <Dialog open={confirmarOmision} onOpenChange={setConfirmarOmision}>
        <DialogContent className="ct-skip-dialog">
          <DialogHeader className="ct-skip-header">
            <div className="ct-skip-icon">
              <TicketIcon />
            </div>

            <DialogTitle className="ct-skip-title">
              ¡No pierdas tu descuento!
            </DialogTitle>

            <DialogDescription className="ct-skip-description">
              Has ingresado un código promocional, pero todavía no lo has
              aplicado.
            </DialogDescription>
          </DialogHeader>

          <div className="ct-skip-code">
            <span>Código pendiente de aplicar</span>
            <strong>{codigo.trim().toUpperCase()}</strong>
          </div>

          <p className="ct-skip-notice">
            Si continúas sin aplicarlo, tu contratación se realizará con las
            tarifas habituales.
          </p>

          <div className="ct-skip-actions">
            <button
              type="button"
              className="ct-skip-primary"
              onClick={() => setConfirmarOmision(false)}
              disabled={ocupado}
            >
              Revisar mi cupón
            </button>

            <button
              type="button"
              className="ct-skip-secondary"
              onClick={confirmarSinCupon}
              disabled={ocupado}
            >
              Continuar sin descuento
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TicketIcon() {
  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1Z" />
      <path d="m9 15 6-6" />
      <circle cx="9" cy="9" r="1" />
      <circle cx="15" cy="15" r="1" />
    </svg>
  );
}
