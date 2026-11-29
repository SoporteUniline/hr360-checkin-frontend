#!/bin/bash
set -e
n=$1
case $n in *-desk) export W=1920 H=1080;; *) export W=1080 H=1920;; esac
D=$(python3 -c "import json;print(json.load(open('v_$n.sfx.json')).get('dur',10))")
python3 gen_audio.py v_$n.sfx.json a_$n.wav
OUT=s_$n.mp4 PAGE=v_$n.html node render.js full $D
ffmpeg -y -v error -i s_$n.mp4 -i a_$n.wav -af "loudnorm=I=-15:TP=-1.5:LRA=11" -ar 48000 -c:v copy -c:a aac -b:a 192k -movflags +faststart out_$n.mp4
