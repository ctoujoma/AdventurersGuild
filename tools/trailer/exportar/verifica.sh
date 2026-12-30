#!/bin/bash
# verifica.sh <vídeo>: formato, que se lee entero sin errores, y sonoridad
f=$1; echo "$f"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames,color_space,color_range,sample_rate,channels,duration -show_entries format=size,duration,bit_rate -of compact "$f"
( ffmpeg -v error -i "$f" -f null - > "$f.dec" 2>&1; echo "lectura: $([ -s "$f.dec" ] && head -3 "$f.dec" || echo 'sin errores')"; rm -f "$f.dec" ) &
( ffmpeg -hide_banner -nostats -i "$f" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):" | tr -s ' ' | tr '\n' ' '; echo ) &
wait
