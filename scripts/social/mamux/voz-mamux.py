# Voz para los reels de Mamux (ElevenLabs eleven_v4, voz de Mamux): una frase por escena + cierre.
import json, os, subprocess
VOZ = "XAezqB2SuTKEhjCMe7Oy"; key = os.environ["ELEVENLABS_API_KEY"]
G = {
 "sin-senal": ["[intrigued] ¿Tu vendedor está en la bodega del cliente... [short pause] y no hay señal?",
   "[confident] Con Mamux, la venta se guarda en el teléfono.",
   "[excited] Y cuando vuelve la señal, [short pause] se sube sola. Sin duplicados.",
   "[confident and inspiring] Tu ruta sigue, aunque no haya señal. [short pause] Crea tu cuenta en mamu punto mx."],
 "dia-en-ruta": ["[confident] Así es un día en ruta con Mamux. [short pause] Inicias tu jornada...",
   "[enthusiastic] llegas con el cliente y registras la visita con GPS...",
   "[playfully] vendes con su lista de precios, y las promociones se aplican solas...",
   "[confident] imprimes el ticket o lo mandas en PDF...",
   "[serious] y al final del día, liquidas el efectivo.",
   "[confident and inspiring] Todo tu día, en un teléfono. [short pause] Crea tu cuenta en mamu punto mx."],
 "pedido-entrega": ["[confident] El pedido aparta tu inventario, sin descontarlo todavía.",
   "[enthusiastic] Armas la carga del día, con camión y repartidor...",
   "[excited] lo sigues en el mapa, en vivo...",
   "[confident] y al entregar, cobras y el inventario se descuenta solo.",
   "[confident and inspiring] Del pedido a la entrega, sin perder nada. [short pause] Crea tu cuenta en mamu punto mx."],
}
from importlib import import_module
dur = lambda f: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
os.makedirs("voz", exist_ok=True)
NP = subprocess.check_output(["npm", "root", "-g"]).decode().strip()
ids = json.loads(subprocess.check_output(["node", "-e", "import('./posts.mjs').then(m=>console.log(JSON.stringify(Object.fromEntries(m.POSTS.filter(p=>p.reel).map(p=>[p.reel,p.id])))))"]))
for nombre, frases in G.items():
    ds = []
    for i, t in enumerate(frases):
        f = f"voz/{nombre}-{i}.mp3"
        if not os.path.exists(f):
            subprocess.run(["curl", "-sf", "-o", f, "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{VOZ}?output_format=mp3_44100_128",
                            "-H", f"xi-api-key: {key}", "-H", "Content-Type: application/json", "-d", json.dumps({"text": t, "model_id": "eleven_v4"})], check=True)
        ds.append(round(dur(f) + 0.6, 2))
    ds[-1] = max(ds[-1], 3.6)
    subprocess.run(["node", "reel.mjs", nombre], check=True, env={**os.environ, "NODE_PATH": NP, "REEL_DUR": json.dumps(ds)})
    pid = ids[nombre]; t, ins, flt = 0.0, [], []
    for i in range(len(frases)):
        ins += ["-i", f"voz/{nombre}-{i}.mp3"]; ms = int((t + 0.3) * 1000)
        flt.append(f"[{i+1}:a]adelay={ms}|{ms}[a{i}]"); t += ds[i]
    n = len(frases)
    mix = ";".join(flt) + ";" + "".join(f"[a{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0,apad[a]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"out/{pid}.mp4", *ins, "-filter_complex", mix, "-map", "0:v", "-map", "[a]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", f"out/{pid}-voz.mp4"], check=True)
    print(nombre, pid, round(dur(f"out/{pid}-voz.mp4"), 1), "s", ds)
