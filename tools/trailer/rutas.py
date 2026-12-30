"""La carpeta de trabajo (tomas, rótulos, sonido y vídeos). Ocupa decenas de gigas y va fuera del repo: se dice con OBRA."""

import os
import sys

if not os.environ.get('OBRA'):
    sys.exit('Falta OBRA: la carpeta de trabajo, fuera del repo. Ver tools/trailer/README.md')
OBRA = os.path.join(os.path.abspath(os.environ['OBRA']), '')


def carpeta(*partes):
    """Una carpeta de OBRA (con la barra al final); si no está, la crea."""
    d = os.path.join(OBRA, *partes, '')
    os.makedirs(d, exist_ok=True)
    return d
