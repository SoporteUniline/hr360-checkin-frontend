-- Cupón CPAI · contrato CTR-20261216-GV564R (contratación 93, empresa 84)
-- SOLO LECTURA. Correr en MySQL Workbench sobre adamia_prod. No modifica nada.

-- 1) ¿Quedó guardado el cupón? (si sale vacío, el COMMIT no se hizo)
SELECT id, cupon_id, contratacion_id, id_empresa, tipo, aplica_a, duracion, meses, fecha_inicio, fecha_fin
  FROM cupones_aplicaciones WHERE contratacion_id = 93;

-- 2) Facturas de esa contratación en ADAMIA (estado y la de $30.97)
SELECT id, stripe_invoice_id, concepto, periodo_inicio, periodo_fin, total, estado, fecha_vencimiento
  FROM Facturas_Adamia WHERE contratacion_id = 93 ORDER BY id;

-- 3) Primer ciclo (la factura proporcional del alta)
SELECT contratacion_id, estado, factura_id, ajuste_id, cerrado, motivo_revision
  FROM Adamia_Primer_Ciclo WHERE contratacion_id = 93;

-- 4) ¿Ya se registró algún pago?
SELECT p.id, p.monto, p.referencia, p.estado, p.fecha_pago
  FROM Pagos p JOIN Suscripciones s ON s.id = p.suscripcion_id WHERE s.contratacion_id = 93;
