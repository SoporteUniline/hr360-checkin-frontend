"""Piezas comunes de Solicitudes (vacaciones y permisos)."""
from icons import *

CSS = """
.hola{font-size:28px;font-weight:700;letter-spacing:-.025em}
.vb{display:flex;align-items:center;gap:14px;border:1px solid var(--s200);border-radius:12px;padding:14px;margin-top:14px}
.vb .ib{width:56px;height:56px;border-radius:12px;background:#EFF6FF;display:grid;place-items:center}
.nsol{height:48px;border-radius:12px;background:#2563EB;color:#fff;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px}
.stabs{display:flex;gap:14px;border-bottom:1px solid var(--s200);margin-top:12px;font-size:11px;font-weight:600;color:var(--s500)}
.stabs span{padding:8px 0}.stabs .on{color:#1D4ED8;border-bottom:2px solid #2563EB}
.stabs i{font-style:normal;background:var(--s100);border-radius:999px;padding:1px 5px;font-size:10px;margin-left:3px}
.sc{border:1px solid var(--s200);border-radius:12px;margin-top:10px;background:#fff;overflow:hidden}
.sc .bd{display:flex;gap:12px;padding:12px}
.sc .ci{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.sc .ft{border-top:1px solid var(--s100);padding:9px 12px;font-size:12.5px;font-weight:600;color:#2563EB}
.bdg{border-radius:999px;padding:2px 8px;font-size:10px;font-weight:600}
.bp{background:#FEF3C7;color:#92400E}.ba{background:#DCFCE7;color:#166534}
.dlg2{position:absolute;inset:0;background:#fff;z-index:28;overflow:hidden}
.dh{background:#2563EB;color:#fff;padding:16px 18px;display:flex;gap:12px;align-items:center}
.dh .bx{width:42px;height:42px;border-radius:10px;background:rgba(255,255,255,.15);display:grid;place-items:center}
.db{padding:14px 18px}
.lb{font-size:12px;font-weight:600;color:var(--s700);margin:12px 0 5px}
.tg{display:flex;border:1px solid var(--s200);border-radius:10px;padding:3px}
.tg div{flex:1;text-align:center;padding:9px 0;border-radius:8px;font-size:12.5px;font-weight:600;color:var(--s600)}
.tg .on{background:#2563EB;color:#fff}
.sel{height:40px;border:1px solid var(--s300);border-radius:8px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:13px}
.dft{position:absolute;left:0;right:0;bottom:0;background:#F9FAFB;border-top:1px solid var(--s200);padding:12px 18px;display:flex;gap:10px;justify-content:flex-end}
.dft div{height:40px;border-radius:8px;padding:0 16px;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600}
.dmask{position:absolute;inset:0;background:rgba(15,23,42,.45);z-index:27}
"""

def dialog(t_in, t_out, toggle_html, fields_html, send_id="send"):
    return f'''
  <div class="dmask" data-t="{t_in},{t_out}" data-a="fade"></div>
  <div class="dlg2" data-t="{t_in},{t_out}" data-a="sheet" style="top:40px;border-radius:20px 20px 0 0">
    <div class="dh"><span class="bx">{ic(CALCHK,22,"#fff")}</span><div><div style="font-size:17px;font-weight:700">Solicitar permiso</div><div style="font-size:12px;opacity:.85">Completa los datos de tu solicitud de permiso.</div></div></div>
    <div class="db"><div class="lb" style="margin-top:4px">¿Por cuánto tiempo?</div>{toggle_html}{fields_html}</div>
    <div class="dft"><div style="color:var(--s600)">Cancelar</div><div id="{send_id}" style="background:#2563EB;color:#fff">{ic('<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',15,"#fff")}Enviar solicitud</div></div>
  </div>'''
