"use client";

// Lugar de «Forma de pago» en Mi suscripción (cobro domiciliado opcional, maqueta «cobranza» pestaña 4). El componente
// real lo hace la rama claude/domiciliacion en ESTE MISMO archivo (src/components/cobranza/FormaDePago.jsx, con la prop
// opcional `onCambio`); al juntar las ramas se queda el de esa rama. Mientras tanto no muestra nada.
export default function FormaDePago({ onCambio: _onCambio = null }) {
  return null;
}
