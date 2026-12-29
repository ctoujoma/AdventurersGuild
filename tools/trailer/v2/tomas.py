"""Saca los fotogramas de las tomas de pelea de `edl.py`: `python3 tomas.py <carpeta de trabajo> [id…]`."""
import importlib
import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from edl import tiempos

CLIPS = importlib.import_module(os.environ.get('GUION', 'edl')).CLIPS

W = sys.argv[1]
SIM = os.path.join(os.path.dirname(__file__), '../../../node_modules/.cache/sim')
solo = sys.argv[2:]


def saca(c):
    d = f'{W}/rec/fx/{c["id"]}'
    ts = json.dumps(tiempos(c))
    marca = f'{d}/tiempos.json'
    firma = c['spec'] + ts
    if os.path.exists(marca) and open(marca).read() == firma:
        return
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    j = f'{W}/rec/fx/{c["id"]}.json'
    open(j, 'w').write(ts)
    r = subprocess.run(['node', f'{SIM}/{c["prog"]}.mjs', f'{W}/spec/{c["spec"]}.json', 'tiempos', d, j], capture_output=True, text=True)
    if r.returncode:
        print(c['id'], r.stderr[-300:])
    else:
        open(marca, 'w').write(firma)


with ThreadPoolExecutor(int(os.environ.get('N', 4))) as e:
    list(e.map(saca, [c for c in CLIPS if c['kind'] == 'pelea' and (not solo or c['id'] in solo)]))
print('tomas', len(os.listdir(f'{W}/rec/fx')) // 2)
