# Videos de módulos ADAMIA

Son escenas HTML que se graban cuadro por cuadro con Playwright y se codifican con ffmpeg.

## Archivos

| Archivo | Qué es |
|---|---|
| `s_*.py` | Escenas de celular (1080×1920) |
| `d_*.py` | Escenas de computadora (1920×1080) |
| `build.py` | Plantilla y motor: animaciones y efectos portados de Magic UI (licencia MIT) |
| `desk.py` | Panel de escritorio: barra lateral y encabezado reales de `main` |

## Uso

```bash
npm i
pip install numpy

# Construir las escenas (LANDING=1 para la duración de 15 s)
LANDING=1 python3 build.py s_nomina d_nomina

# Grabar cada escena (genera out_<nombre>.mp4)
./make.sh nomina
./make.sh nomina-desk

# Versiones web ligeras y pósters para public/landing/videos
./web.sh destino
```
