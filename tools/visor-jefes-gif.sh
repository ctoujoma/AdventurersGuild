#!/usr/bin/env bash
# Junta los fotogramas de `tools/visor-jefes.ts` en un GIF por efecto (12 fps, sin difuminar).
# Uso: tools/visor-jefes-gif.sh <carpeta-de-fotogramas> [carpeta-de-salida]
set -euo pipefail
src=${1:?carpeta de fotogramas}
out=${2:-$src}
mkdir -p "$out"
for d in "$src"/*/; do
  id=$(basename "$d")
  ffmpeg -loglevel error -y -framerate 12 -i "$d/%03d.png" \
    -vf "split[a][b];[a]palettegen=max_colors=255:stats_mode=full[p];[b][p]paletteuse=dither=none" \
    "$out/$id.gif"
done
