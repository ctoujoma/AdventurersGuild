#!/bin/bash
# Saca el vídeo entero en cuatro trozos a la vez y le pone la música: monta.sh <carpeta de trabajo> <salida.mp4>
# El de 1:20: GUION=edl80 MUSICA=musica80.wav monta.sh …
set -e
cd "$(dirname "$0")"
W=$1
mkdir -p "$W/sal"
TROZO=$(python3 -c "import importlib;print(importlib.import_module('${GUION:-edl}').DUR / 4)")
for i in 0 1 2 3; do
  python3 comp.py "$W" "$W/sal/$i.mp4" "$(python3 -c "print($i*$TROZO)")" "$(python3 -c "print(($i+1)*$TROZO)")" &
done
wait
printf "file '%s'\n" 0.mp4 1.mp4 2.mp4 3.mp4 > "$W/sal/lista.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$W/sal/lista.txt" -i "$W/${MUSICA:-musica.wav}" -c:v libx264 -preset medium -crf "${CRF:-18}" \
  -maxrate 13M -bufsize 26M -pix_fmt yuv420p -af "volume=-2.5dB,aresample=192000,alimiter=limit=0.68:attack=2:release=40:level=0,aresample=48000" -c:a aac -b:a 320k -cutoff 18000 -movflags +faststart -shortest "$2"
