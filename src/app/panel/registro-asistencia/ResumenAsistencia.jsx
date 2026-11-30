"use client";

// Banda de resumen del periodo (reemplaza las 5 tarjetas KPI en escritorio):
// % de asistencia con degradado + barra proporcional por estado + leyenda.
// Cada segmento y su leyenda FILTRAN la tabla al hacer clic (misma lógica
// que los antiguos checkboxes soloPresentes / soloAusentes / estado).

export default function ResumenAsistencia({
  totals,
  // Mientras llegan los datos se muestra «—» en lugar de 0 % y ceros.
  cargando = false,
  soloPresentes,
  setSoloPresentes,
  soloAusentes,
  setSoloAusentes,
  horasExtra,
  setHorasExtra,
  resumenHorasExtra = null,
  sinComida = false,
  setSinComida = () => {},
  totalSinComida = 0,
  filtroEstadoAsistencia,
  setFiltroEstadoAsistencia,
  setPage,
}) {
  // El backend puede regresar los conteos como cadenas ("3"): se convierten
  // SIEMPRE a número antes de operar (evita concatenaciones tipo "3"+0="30").
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const total_presentes = num(totals?.total_presentes);
  const total_tardanzas = num(totals?.total_tardanzas);
  const total_ausencias = num(totals?.total_ausencias);
  // Con el periodo cargado se cuentan todas las que tienen tiempo extra (por autorizar,
  // autorizadas y no autorizadas); si no, se usa el conteo del servidor.
  const total_con_horas_extra = resumenHorasExtra
    ? resumenHorasExtra.total
    : num(totals?.total_con_horas_extra);
  const pendientes_horas_extra = resumenHorasExtra?.pendientes ?? 0;

  // Denominador defensivo: si total_empleados falta o es menor que la suma
  // de estados, se usa la suma; el porcentaje queda acotado a 0–100.
  const sumaEstados = total_presentes + total_tardanzas + total_ausencias;
  const totalBase = Math.max(num(totals?.total_empleados), sumaEstados);
  // (29/11/2026) El % lo da el servidor: días trabajados ÷ días que tenía que venir (sin descanso ni festivos; las
  // justificadas aparte y no lo bajan). Antes se sumaban dos veces las tardanzas y se dividía días entre personas.
  const pctServidor = totals?.porcentaje_asistencia;
  const pct = pctServidor !== undefined
    ? pctServidor
    : totalBase
      ? Math.min(100, Math.round((total_presentes / totalBase) * 100))
      : 0;
  const total_descanso = num(totals?.total_descanso);
  const total_justificadas = num(totals?.total_justificadas);
  const total_empleados = totalBase;

  const limpiarEstados = () => {
    setSoloPresentes(false);
    setSoloAusentes(false);
    setFiltroEstadoAsistencia("");
  };

  const segmentos = [
    {
      id: "presentes",
      label: "Presentes",
      n: total_presentes,
      color: "#22c55e",
      barClass: "bg-green-500",
      activo: soloPresentes,
      toggle: () => {
        const v = !soloPresentes;
        limpiarEstados();
        setSoloPresentes(v);
        setPage(1);
      },
    },
    {
      id: "tardanzas",
      label: "Tardanzas",
      n: total_tardanzas,
      color: "#eab308",
      barClass: "bg-yellow-500",
      activo: filtroEstadoAsistencia === "Tardanza",
      toggle: () => {
        const v = filtroEstadoAsistencia !== "Tardanza";
        limpiarEstados();
        setFiltroEstadoAsistencia(v ? "Tardanza" : "");
        setPage(1);
      },
    },
    {
      id: "ausencias",
      label: "Ausencias",
      n: total_ausencias,
      color: "#ef4444",
      barClass: "bg-red-500",
      activo: soloAusentes,
      toggle: () => {
        const v = !soloAusentes;
        limpiarEstados();
        setSoloAusentes(v);
        setPage(1);
      },
    },
  ];

  const hayActivo =
    soloPresentes || soloAusentes || filtroEstadoAsistencia === "Tardanza";

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-gray-100 bg-white px-6 py-4 shadow-sm">
      <div className="flex items-baseline gap-3">
        <div className="text-[38px] font-extrabold leading-none tracking-tight tabular-nums text-brand ">
          {cargando || pct == null ? "—" : `${pct}%`}
        </div>
        <div className="text-[13px] font-semibold text-gray-600 leading-tight" title="Días trabajados ÷ días que tenía que venir. No cuentan el descanso ni los festivos; vacaciones, incapacidades y permisos se ven aparte y no lo bajan.">
          Asistencia
          <br />
          del periodo
        </div>
      </div>

      <div className="min-w-[280px] flex-1">
        <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full">
          {segmentos
            .filter((s) => s.n > 0)
            .map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={s.toggle}
                title={`${s.label}: ${s.n} — clic para filtrar`}
                aria-label={`${s.label}: ${s.n}`}
                style={{ flex: s.n }}
                className={`${s.barClass} min-w-[8px] transition-opacity hover:brightness-105 ${
                  hayActivo && !s.activo ? "opacity-25" : ""
                }`}
              />
            ))}
          {total_empleados === 0 && (
            <div className="flex-1 bg-gray-100" aria-hidden="true" />
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          {segmentos.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={s.toggle}
              className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${
                s.activo
                  ? "text-brand shadow-[0_1.5px_0_0_#2563eb]"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span
                className="h-2 w-2 rounded-[3px]"
                style={{ backgroundColor: s.color }}
              />
              {s.label}{" "}
              <b className="font-extrabold tabular-nums text-gray-900">{cargando ? "—" : s.n}</b>
              {s.activo && (
                <span className="text-[10px] font-bold text-blue-400">
                  ✕ quitar
                </span>
              )}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setHorasExtra(!horasExtra);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${
              horasExtra
                ? "text-brand-accent shadow-[0_1.5px_0_0_#7c3aed]"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <span className="h-2 w-2 rounded-[3px] bg-brand-accent" />
            Horas extra{" "}
            <b className="font-extrabold tabular-nums text-gray-900">
              {cargando ? "—" : total_con_horas_extra}
            </b>
            {pendientes_horas_extra > 0 && (
              <span className="text-[11px] font-bold text-orange-600">
                · {pendientes_horas_extra} por autorizar
              </span>
            )}
            {horasExtra && (
              <span className="text-[10px] font-bold text-purple-400">
                ✕ quitar
              </span>
            )}
          </button>

          {!cargando && (total_descanso > 0 || total_justificadas > 0) ? (
            <span data-dias-aparte className="inline-flex items-center gap-3 px-1 text-xs font-semibold text-gray-600" title="No bajan el % de asistencia">
              {total_descanso > 0 ? <span>Descanso y festivos <b className="tabular-nums text-gray-900">{total_descanso}</b></span> : null}
              {total_justificadas > 0 ? <span>Justificadas <b className="tabular-nums text-gray-900">{total_justificadas}</b></span> : null}
            </span>
          ) : null}

          {(totalSinComida > 0 || sinComida) && (
            <button
              type="button"
              onClick={() => {
                setSinComida(!sinComida);
                setPage(1);
              }}
              title="Su horario tiene comida pero solo checaron entrada y salida: no se les descontó nada"
              className={`inline-flex items-center gap-1.5 rounded-md border px-1.5 text-xs font-semibold transition-colors ${
                sinComida
                  ? "border-amber-300 bg-amber-100 text-amber-900"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              ⚠ No marcaron salida a comer{" "}
              <b className="font-extrabold tabular-nums">{totalSinComida}</b>
              {sinComida && <span className="text-[10px] font-bold text-amber-600">✕ quitar</span>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
