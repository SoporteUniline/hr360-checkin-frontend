"""Formato computadora (1920x1080): ventana de navegador con el panel de ADAMIA (main)."""
DESK_W, DESK_H, DESK_SIDE, DESK_TOP = 1280, 800, 256, 56
WIN_L, WIN_T, WIN_W = 700, 170, 1140
DESK_S = round(WIN_W / DESK_W, 4)
WIN_H = int(DESK_H * DESK_S) + 44

DESK_CSS = f"""
@font-face{{font-family:J;font-weight:400;src:url(node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2)}}
@font-face{{font-family:J;font-weight:500;src:url(node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2)}}
@font-face{{font-family:J;font-weight:600;src:url(node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2)}}
@font-face{{font-family:J;font-weight:700;src:url(node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2)}}
@font-face{{font-family:J;font-weight:800;src:url(node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2)}}
@font-face{{font-family:O;font-weight:700;src:url(node_modules/@fontsource/outfit/files/outfit-latin-700-normal.woff2)}}
html,body,#stage{{width:1920px;height:1080px}}
#brand{{left:120px;top:96px}}
.head{{left:120px;right:auto;width:540px;top:300px}}
.head h1{{font-size:76px}}
#phone{{left:{WIN_L}px;top:{WIN_T}px;width:{WIN_W}px;height:{WIN_H}px;margin:0;border-radius:16px;background:#fff;padding:0;overflow:hidden;box-shadow:0 40px 90px rgba(15,23,42,.18),0 0 0 1px rgba(15,23,42,.08)}}
.chrome{{height:44px;background:#F3F4F6;border-bottom:1px solid #E5E7EB;display:flex;align-items:center;gap:8px;padding:0 16px}}
.chrome i{{width:12px;height:12px;border-radius:50%;display:block}}
.chrome .url{{margin-left:18px;flex:0 0 420px;height:28px;border-radius:8px;background:#fff;border:1px solid #E5E7EB;display:flex;align-items:center;gap:8px;padding:0 12px;font-size:13px;color:#6B7280;font-family:J}}
#screen{{position:relative;width:{WIN_W}px;height:{WIN_H-44}px;border-radius:0;overflow:hidden;background:#fafafa}}
.island{{display:none}}
.app.desk{{width:{DESK_W}px;height:{DESK_H}px;background:#fafafa;font-family:J,sans-serif;color:#111827}}
.side{{position:absolute;left:0;top:0;bottom:0;width:{DESK_SIDE}px;padding:14px 12px;background:#fafafa}}
.side img{{height:34px}}
.side .sbx{{margin-top:12px;height:32px;border:1px solid #E5E7EB;border-radius:8px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 10px;font-size:12px;color:#9CA3AF}}
.side .grp{{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13.5px;font-weight:600;color:#080d36}}
.side .grp b{{width:24px;height:24px;border-radius:7px;background:#EFF6FF;color:#2563EB;display:grid;place-items:center}}
.side .grp.on{{color:#2563EB}}.side .grp.on b{{background:#2563EB;color:#fff}}
.side .it{{position:relative;margin:2px 0 0 14px;padding:6px 10px;border-radius:8px;font-size:13px;color:#374151;display:flex;align-items:center;gap:8px}}
.side .it.on{{background:#f0f5ff;color:#1d4ed8;font-weight:600}}
.side .it.on:before{{content:"";position:absolute;left:0;top:6px;bottom:6px;width:3px;border-radius:3px;background:#2563EB}}
.side .usr{{position:absolute;left:12px;right:12px;bottom:12px;display:flex;align-items:center;gap:10px;font-size:13px}}
.side .usr span{{width:32px;height:32px;border-radius:8px;background:#2563EB;color:#fff;display:grid;place-items:center;font-weight:700;font-size:12px}}
.main{{position:absolute;left:{DESK_SIDE}px;top:8px;right:8px;bottom:8px;background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.06);overflow:hidden}}
.mh{{height:48px;border-bottom:1px solid #E5E7EB;display:flex;align-items:center;gap:10px;padding:0 16px;font-size:12px;color:#6B7280}}
.mh .s{{height:30px;width:240px;border:1px solid #E5E7EB;border-radius:6px;background:#F9FAFB;display:flex;align-items:center;gap:8px;padding:0 10px}}
.mh .r{{margin-left:auto;display:flex;align-items:center;gap:14px}}
.mh .ai{{height:30px;display:flex;align-items:center;gap:6px;padding:0 12px;border-radius:6px;border:1px solid rgba(37,99,235,.3);background:rgba(37,99,235,.05);color:#2563EB;font-weight:600}}
.app.desk .scr{{left:{DESK_SIDE+8}px;top:{8+48}px;right:8px;bottom:8px;background:#fff;border-radius:0 0 12px 12px;padding:20px 22px;color:#111827}}
.ptitle{{font-family:O;font-weight:700;font-size:30px;letter-spacing:-.02em;color:#080d36}}
.pdesc{{font-size:13.5px;color:#4b5270;margin-top:2px}}
.end{{padding:0 120px}}
.end h1{{font-size:96px}}
.end .sub{{font-size:38px;margin-top:24px}}
.endbar img{{height:96px}}
.endbar .wm{{font-size:46px}}
.endbar{{margin-top:34px}}
.btn{{margin-top:36px}}
.rip{{left:{WIN_L+WIN_W//2}px;top:{WIN_T+WIN_H//2}px}}
#beam,#beamG{{left:{WIN_L}px;top:{WIN_T}px;width:{WIN_W+12}px;height:{WIN_H+12}px;margin:-6px 0 0 -6px;border-radius:22px}}
"""

def desk_open(spec):
    return (f'<div id="phone"><div class="chrome"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i>'
            f'<div class="url"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2.4"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>adamia.com.mx{spec.get("url","/panel")}</div></div><div id="screen">')

GROUPS = [
    ("Control de tiempo", '<path d="M12 6v6l4 2"/><circle cx="12" cy="12" r="10"/>', ["Monitor","Asistencias","Turnos extra","Entradas y salidas","Reloj Checador","Centro de incidencias","Reporte de horas"]),
    ("Gestión de personal", '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>', ["Empleados","Expediente y cumplimiento","Panel empleado","Contratos","Actas administrativas"]),
    ("Nómina", '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>', ["Nóminas","Bonos y descuentos","Préstamos"]),
    ("Ausencias y permisos", '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', ["Solicitudes de mi equipo","Vacaciones","Permisos"]),
    ("Evaluación de desempeño", '<path d="m12 2 3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/>', ["Campañas","Resultados"]),
    ("Clima y NOM-035", '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>', ["Resultados","Plan de acción"]),
    ("Reclutamiento y selección", '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', ["Vacantes","Chats de reclutamiento"]),
    ("Gestión documental", '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/>', ["Biblioteca","Firmas"]),
]

def svg(p, s=14, c="currentColor"):
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{p}</svg>'

def desk_shell(spec):
    if spec.get("side") == "none":
        return '<style>.app.desk .scr{left:0;top:0;right:0;bottom:0;border-radius:0;padding:0}</style>'
    grp, item = spec.get("side", ("Control de tiempo", "Monitor"))
    out = ['<div class="side"><img src="logo-panel.png"><div class="sbx">' + svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', 13) + 'Buscar en el menú...</div>']
    for g, ico, items in GROUPS:
        on = g == grp
        out.append(f'<div class="grp{" on" if on else ""}"><b>{svg(ico,14)}</b>{g}</div>')
        if on:
            for it in items:
                out.append(f'<div class="it{" on" if it == item else ""}">{it}</div>')
    out.append('<div class="usr"><span>RH</span><div><b style="font-weight:500">Ana López</b><div style="font-size:11px;color:#6B7280">rh@mercadoaurora.mx</div></div></div></div>')
    out.append('<div class="main"><div class="mh"><div class="s">' + svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', 13) + 'Buscar...<span style="margin-left:auto;font-size:10px;border:1px solid #E5E7EB;border-radius:4px;padding:0 4px">⌘K</span></div>'
               '<div class="r">' + svg('<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>', 18, "#6B7280")
               + svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>', 18, "#6B7280")
               + '<span style="display:flex;align-items:center;gap:6px;color:#374151;font-weight:500">' + svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', 15) + 'Reloj checador</span>'
               + '<span class="ai">' + svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>', 14, "#2563EB") + 'Adamia AI</span></div></div></div>')
    return ''.join(out)
