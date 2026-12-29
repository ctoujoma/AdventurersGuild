/**
 * El código de vuelta llega como un enlace: al tocarlo se abre otra pestaña, que se lo da a la que
 * está esperando (la conexión solo vive en esa). Las dos en el mismo navegador.
 */
const CANAL = 'duelo:codigo';
type Recado = { codigo: string } | { hecho: string };

/** Da el código a la pestaña que espera; false si no contesta ninguna. */
export function entrega(codigo: string, paciencia = 4000): Promise<boolean> {
  if (typeof BroadcastChannel === 'undefined') return Promise.resolve(false);
  return new Promise((ok) => {
    const c = new BroadcastChannel(CANAL);
    const di = () => c.postMessage({ codigo } satisfies Recado);
    // Se repite: la otra puede tardar en despertarse.
    const id = setInterval(di, 400);
    const acaba = (x: boolean) => {
      clearInterval(id);
      clearTimeout(tope);
      c.close();
      ok(x);
    };
    const tope = setTimeout(() => acaba(false), paciencia);
    c.onmessage = (e: MessageEvent<Recado>) => {
      if ('hecho' in e.data && e.data.hecho === codigo) acaba(true);
    };
    di();
  });
}

/** Espera el código de otra pestaña. `f` dice si le ha valido. */
export function recibe(f: (codigo: string) => Promise<boolean>): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const c = new BroadcastChannel(CANAL);
  c.onmessage = (e: MessageEvent<Recado>) => {
    if (!('codigo' in e.data)) return;
    const { codigo } = e.data;
    void f(codigo).then((si) => {
      if (si) c.postMessage({ hecho: codigo } satisfies Recado);
    });
  };
  return () => c.close();
}
