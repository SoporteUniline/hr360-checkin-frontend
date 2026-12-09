# Reels con voz (ElevenLabs, modelo eleven_v4 con etiquetas de emoción): una frase por escena → la escena dura lo que
# dura su frase → se renderiza el reel (reel.mjs) → se mezclan las voces en su tiempo con ffmpeg.
# Uso: python3 scripts/social/voz.py <reels-voz.json> <carpeta> <voice_id>   (cada escena lleva "voz": "[tag] texto")
import json, os, subprocess, sys
entrada, carpeta, voz = sys.argv[1:4]
key = os.environ["ELEVENLABS_API_KEY"]
reels = json.load(open(entrada)); os.makedirs(carpeta, exist_ok=True)
dur = lambda f: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
for r in reels:
    for i, e in enumerate(r["escenas"]):
        f = f"{carpeta}/{r['id']}-{i}.mp3"
        if not os.path.exists(f):
            subprocess.run(["curl", "-sf", "-o", f, "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{voz}?output_format=mp3_44100_128",
                            "-H", f"xi-api-key: {key}", "-H", "Content-Type: application/json",
                            "-d", json.dumps({"text": e["voz"], "model_id": "eleven_v4"})], check=True)
        e["dur"] = round(dur(f) + 0.6, 2)
json.dump(reels, open(f"{carpeta}/_reels.json", "w"), ensure_ascii=False)
subprocess.run(["node", "scripts/social/reel.mjs", f"{carpeta}/_reels.json", carpeta], check=True, env={**os.environ, "NODE_PATH": subprocess.check_output(["npm", "root", "-g"]).decode().strip()})
for r in reels:
    t, ins, flt = 0.3, [], []
    for i, e in enumerate(r["escenas"]):
        ins += ["-i", f"{carpeta}/{r['id']}-{i}.mp3"]; ms = int((t + 0.3) * 1000)
        flt.append(f"[{i+1}:a]adelay={ms}|{ms}[a{i}]"); t += e["dur"]
    n = len(r["escenas"])
    mix = ";".join(flt) + ";" + "".join(f"[a{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0,apad[a]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{carpeta}/{r['id']}.mp4", *ins, "-filter_complex", mix, "-map", "0:v", "-map", "[a]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{carpeta}/{r['id']}-voz.mp4"], check=True)
    print(r["id"], round(dur(f"{carpeta}/{r['id']}-voz.mp4"), 1), "s")
