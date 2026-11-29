"""Quita el halo del fondo de la hoja (crema, (226, 219, 192)) que se queda pegado al contorno
(usuario, 29 de noviembre: «unos píxeles blancos en el contorno» del Rey Ahogado y los ahogados).

Los restos del fondo son claros y cálidos (rojo ≥ verde ≥ azul, algo más de rojo que de azul); el
hueso y la piel del dibujo son fríos (más azul que rojo), así que no se tocan aunque estén en el
borde. Se van los del borde (con un vecino vacío), en dos pasadas."""


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def _fondo(h):
    r, g, b = _rgb(h)
    return min(r, g, b) >= 150 and r >= g >= b and r - b >= 5


def sin_halo(g, pasadas=2):
    g = [list(r) for r in g]
    H, W = len(g), len(g[0])
    at = lambda x, y: g[y][x] if 0 <= x < W and 0 <= y < H else None
    N = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for _ in range(pasadas):
        fuera = [(x, y) for y in range(H) for x in range(W)
                 if g[y][x] and _fondo(g[y][x]) and any(at(x + dx, y + dy) is None for dx, dy in N)]
        for x, y in fuera:
            g[y][x] = None
    return g
