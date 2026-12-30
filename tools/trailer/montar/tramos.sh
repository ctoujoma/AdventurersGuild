#!/bin/bash
# Monta tramos definitivos, uno tras otro, en OBRA/out/<película> (sin pérdidas; luego los une exportar/exporta.sh):
#   tools/trailer/montar/tramos.sh <lanzamiento|gameplay> <desde-hasta>…
# Los del tráiler de juego, de 120 en 120 fotogramas (así los espera suaviza.py y empalma.py). Varios a la vez: en varias terminales.
set -e
pelicula=$1; shift
aqui=$(dirname "$(realpath "$0")"); dir="${OBRA:?Falta OBRA: la carpeta de trabajo}/out/$pelicula"
export OMP_NUM_THREADS=2; mkdir -p "$dir"
for q in "$@"; do
  a=${q%-*}; b=${q#*-}; o="$dir/$(printf %04d-%04d "$((10#$a))" "$((10#$b))").mkv"
  "${PYTHON:-python3}" "$aqui/$pelicula.py" "$((10#$a))" "$((10#$b))" "$o.tmp.mkv" > "$dir/$a.log" 2>&1 && mv "$o.tmp.mkv" "$o" && echo "$o"
done
