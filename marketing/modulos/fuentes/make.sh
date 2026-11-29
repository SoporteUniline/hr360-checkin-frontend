#!/bin/bash
# uso: make.sh nombre
set -e
n=$1
python3 gen_audio.py v_$n.sfx.json a_$n.wav
PAGE=v_$n.html node render.js full 10
mv silent.mp4 s_$n.mp4
ffmpeg -y -v error -i s_$n.mp4 -i a_$n.wav -af "loudnorm=I=-15:TP=-1.5:LRA=11" -ar 48000 -c:v copy -c:a aac -b:a 192k -movflags +faststart adamia-$n-1080x1920.mp4
