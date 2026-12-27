/**
 * El cara a cara con cada amigo: los duelos ganados y perdidos, y el último. Vive solo en este navegador,
 * como la lista de amigos; se apunta siempre y se enseña con la mesa de El Palomar.
 */
const GUARDA = 'jarro:caraacara';

export interface Cara {
  /** Duelos ganados y perdidos (los empates no cuentan). */
  g: number;
  p: number;
  /** Cuándo fue el último (`Date.now`). */
  t: number;
}

const cifra = (x: unknown) => (Number.isFinite(x) && Number(x) > 0 ? Math.floor(Number(x)) : 0);

export function carasACara(): Record<string, Cara> {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Record<string, Cara> | null;
    return Object.fromEntries(
      Object.entries(g ?? {}).map(([id, c]) => [
        id,
        { g: cifra(c?.g), p: cifra(c?.p), t: cifra(c?.t) },
      ]),
    );
  } catch {
    return {};
  }
}

/** Apunta cómo ha acabado un duelo con `id`. */
export function apuntaCara(id: string, como: 'gano' | 'pierdo' | 'empate', t = Date.now()): void {
  const todas = carasACara();
  const c = todas[id] ?? { g: 0, p: 0, t: 0 };
  todas[id] = { g: c.g + Number(como === 'gano'), p: c.p + Number(como === 'pierdo'), t };
  try {
    localStorage.setItem(GUARDA, JSON.stringify(todas));
  } catch {
    // Sin sitio donde guardar: nada.
  }
}
