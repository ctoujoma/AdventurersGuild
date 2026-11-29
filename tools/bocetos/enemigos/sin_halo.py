"""Quita el halo del fondo de la hoja: píxeles claros y grises pegados al contorno (usuario, 29 de
noviembre: «unos píxeles blancos en el contorno» del Rey Ahogado y los ahogados).

Un píxel del borde (con un vecino vacío) se va si es casi blanco, o si es gris claro y no toca
ningún gris claro de dentro (las costillas y el hueso de dentro se quedan). Dos pasadas."""


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def _claro(h):
    r = _rgb(h)
    return min(r) >= 150 and max(r) - min(r) <= 16


def _blanco(h):
    return min(_rgb(h)) >= 215


def sin_halo(g, pasadas=2):
    g = [list(r) for r in g]
    H, W = len(g), len(g[0])
    at = lambda x, y: g[y][x] if 0 <= x < W and 0 <= y < H else None
    N = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for _ in range(pasadas):
        borde = {(x, y) for y in range(H) for x in range(W)
                 if g[y][x] and any(at(x + dx, y + dy) is None for dx, dy in N)}
        fuera = []
        for x, y in borde:
            c = g[y][x]
            if not _claro(c) and not _blanco(c):
                continue
            dentro = any((x + dx, y + dy) not in borde and at(x + dx, y + dy)
                         and _claro(at(x + dx, y + dy)) for dx, dy in N)
            if _blanco(c) or not dentro:
                fuera.append((x, y))
        for x, y in fuera:
            g[y][x] = None
    return g
