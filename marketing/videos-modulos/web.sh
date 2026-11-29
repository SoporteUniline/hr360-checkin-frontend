#!/bin/bash
# Versiones web ligeras + póster. uso: web.sh destino
set -e
D=$1; mkdir -p $D
for n in reloj monitor horas vacaciones permisos nomina firma expediente reclutador clima evaluacion ia; do
  ffmpeg -y -v error -i out_$n-desk.mp4 -an -vf "scale=1280:720:flags=lanczos" -c:v libx264 -profile:v high -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart $D/$n-escritorio.mp4
  ffmpeg -y -v error -ss 9 -i out_$n-desk.mp4 -frames:v 1 -vf "scale=1280:720" -c:v libwebp -quality 78 $D/$n-escritorio.webp
done
for n in reloj monitor semana vacaciones permisos nomina contratos expediente reclutador clima desempeno ia; do
  ffmpeg -y -v error -i out_$n.mp4 -an -vf "scale=540:960:flags=lanczos" -c:v libx264 -profile:v high -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart $D/$n-movil.mp4
  ffmpeg -y -v error -ss 9 -i out_$n.mp4 -frames:v 1 -vf "scale=540:960" -c:v libwebp -quality 78 $D/$n-movil.webp
done
du -sh $D
