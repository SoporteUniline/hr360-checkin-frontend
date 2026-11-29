"""Piezas comunes para escenas de escritorio."""
CSS = """
.kp6{display:grid;gap:10px;margin-top:16px}
.kp6>div{border:1px solid #E2E8F0;border-radius:12px;padding:11px 13px;background:#fff}
.kp6 small{display:block;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#6B7280}
.kp6 b{display:block;font-size:22px;font-weight:800;color:#0F172A;font-variant-numeric:tabular-nums;margin-top:2px}
.kp6 em{display:block;font-style:normal;font-size:11px;color:#64748B}
.tbl{margin-top:14px;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;background:#fff}
.tbl .h,.tbl .r{display:grid;align-items:center;padding:0 14px;gap:8px}
.tbl .h{height:34px;background:rgba(248,250,252,.7);font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#64748B;border-bottom:1px solid #E2E8F0}
.tbl .r{height:48px;border-bottom:1px solid #F1F5F9;font-size:12.5px;color:#0F172A}
.pp{display:flex;align-items:center;gap:9px}.pp span{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff;flex:none}
.pp b{display:block;font-weight:600}.pp small{display:block;font-size:11px;color:#64748B}
.ch2{display:inline-flex;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:600;white-space:nowrap}
.c-rd{background:#FEE2E2;color:#991B1B}.c-gr{background:#DCFCE7;color:#166534}.c-or{background:#FFEDD5;color:#9A3412}.c-vi{background:#EDE9FE;color:#5B21B6}.c-bl{background:#DBEAFE;color:#1E40AF}.c-am{background:#FEF3C7;color:#92400E}.c-sl{background:#F1F5F9;color:#475569}.c-em{background:#D1FAE5;color:#065F46}
.btnp{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:8px;background:#2563EB;color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap}
.btno{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:8px;border:1px solid #D1D5DB;background:#fff;color:#374151;font-size:12.5px;font-weight:600;white-space:nowrap}
.dmask{position:absolute;inset:0;background:rgba(15,23,42,.35);z-index:20}
.dbox{position:absolute;left:50%;top:50%;width:440px;margin:-130px 0 0 -220px;background:#fff;border-radius:16px;padding:22px;z-index:21;box-shadow:0 30px 70px rgba(15,23,42,.3)}
.dbox h3{font-size:18px;font-weight:700}
.dbox p{font-size:13px;color:#4b5270;margin-top:8px;line-height:1.5}
.dtoast{position:absolute;right:22px;bottom:22px;width:400px;background:#fff;border:1px solid #E2E8F0;border-radius:14px;padding:12px 14px;display:flex;gap:12px;align-items:center;box-shadow:0 20px 50px rgba(15,23,42,.18);z-index:30;font-size:13.5px;font-weight:600}
.dtoast i{width:34px;height:34px;border-radius:50%;background:#DCFCE7;display:grid;place-items:center;flex:none}
"""
OK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

def toast(t, title, sub=""):
    s = f'<br><span style="font-weight:500;color:#64748B;font-size:12px">{sub}</span>' if sub else ""
    return f'<div class="dtoast" data-t="{t},99" data-a="toast"><i>{OK}</i><span>{title}{s}</span></div>'

def pp(ini, col, nom, sub):
    return f'<div class="pp"><span style="background:{col}">{ini}</span><div><b>{nom}</b><small>{sub}</small></div></div>'

def header(title, desc, right=""):
    return f'<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div class="ptitle">{title}</div><div class="pdesc">{desc}</div></div><div style="display:flex;gap:8px;align-items:center">{right}</div></div>'
