#!/bin/bash
# Une los tramos de OBRA/out/<película>, les pone su sonido y saca, de una pasada, el máster y una copia ligera para compartir:
#   tools/trailer/exportar/exporta.sh <lanzamiento|gameplay>
set -e
aqui=$(dirname "$(realpath "$0")"); cd "${OBRA:?Falta OBRA: la carpeta de trabajo}/out"
case $1 in
  lanzamiento) total=3600 nombre=adventurers-guild-launch-60s ;;
  gameplay) total=6420 nombre=adventurers-guild-gameplay-107s ;;
  *) echo "exporta.sh <lanzamiento|gameplay>"; exit 1 ;;
esac
va=0; : > "$1.txt"
for f in "$1"/[0-9]*-[0-9]*[0-9].mkv; do
  t=$(basename "$f" .mkv); a=$((10#${t%-*})); b=$((10#${t#*-}))
  [ "$a" = "$va" ] || { echo "Falta un tramo, o sobra: después del fotograma $va viene $t"; exit 1; }
  echo "file '$f'" >> "$1.txt"; va=$b
done
[ "$va" = "$total" ] || { echo "Los tramos llegan al fotograma $va, y son $total"; exit 1; }
comun="-c:v libx264 -preset medium -pix_fmt yuv420p -profile:v high -level 4.2 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -bf 2 -r 60 -c:a aac -b:a 320k -ar 48000 -movflags +faststart -t $((total / 60))"
ffmpeg -y -v error -stats -f concat -safe 0 -i "$1.txt" -i "../sonido/$1.wav" \
  -filter_complex "[0:v]settb=1/60000,setpts=N*1000,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,split=2[a][b]" \
  -map "[a]" -map 1:a $comun -crf 16 -maxrate 45M -bufsize 60M -g 60 "$nombre.tmp.mp4" \
  -map "[b]" -map 1:a $comun -crf 21 -maxrate 13M -bufsize 26M -g 120 "$nombre-web.tmp.mp4"
for f in "$nombre" "$nombre-web"; do mv "$f.tmp.mp4" "$f.mp4"; "$aqui/verifica.sh" "$f.mp4"; done
