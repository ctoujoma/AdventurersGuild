/**
 * El puente en Cloudflare: un Worker que reparte códigos, un Durable Object por sala (`sala.ts`) y
 * otro por jugador con amigos (`buzon.ts`).
 * Cómo se publica y se prueba: `README.md`.
 */
import { Buzon, type CableBuzon, type Ficha, type Recado } from './buzon';
import { esId, leeCodigo, nuevoCodigo } from './codigo';
import { Sala, diSala, type Almacen, type Cable, type Papel, type Pega } from './sala';

// Lo justo de los tipos de Cloudflare, para no traer su paquete.
interface Enchufe extends Cable {
  readonly readyState: number;
  serializeAttachment(x: unknown): void;
  deserializeAttachment(): unknown;
}
interface Contexto {
  storage: Almacen;
  acceptWebSocket(ws: Enchufe, etiquetas: string[]): void;
  getWebSockets(etiqueta?: string): Enchufe[];
  setWebSocketAutoResponse(x: unknown): void;
}
interface Clase {
  idFromName(n: string): unknown;
  get(id: unknown): { fetch(r: Request): Promise<Response> };
}
interface Entorno {
  SALAS: Clase;
  BUZONES: Clase;
  /** Freno por dirección (para que nadie vaya probando códigos). */
  FRENO?: { limit(x: { key: string }): Promise<{ success: boolean }> };
  /** Desde qué páginas se puede usar, separadas por comas. */
  ORIGENES: string;
}
declare const WebSocketPair: new () => { 0: Enchufe; 1: Enchufe };
declare const WebSocketRequestResponsePair: new (a: string, b: string) => unknown;

const ABIERTO = 1;
const enchufado = (cliente: Enchufe): Response =>
  new Response(null, { status: 101, webSocket: cliente } as ResponseInit);

/** Sin devolverle el cierre, el navegador tarda 10 s en enterarse (y en volver a llamar). */
function cuelga(ws: Enchufe): void {
  try {
    ws.close(1000, 'adios');
  } catch {
    // Ya estaba cerrado.
  }
}

export class SalaDelPuente {
  private readonly sala: Sala;

  constructor(private readonly ctx: Contexto) {
    // (Los que se están cerrando salen aún en la lista, y ya no se les puede hablar.)
    this.sala = new Sala(ctx.storage, (p) =>
      ctx.getWebSockets(p).filter((x) => x.readyState === ABIERTO),
    );
    // Los «sigo aquí» se contestan sin despertar la sala (ni gastar).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(r: Request): Promise<Response> {
    const u = new URL(r.url);
    const codigo = u.pathname.slice(-5);
    const nueva = u.pathname.startsWith('/nueva/');
    if (nueva && !(await this.sala.abre(codigo))) return new Response(null, { status: 409 });
    const p: Papel | Pega = nueva ? 'a' : await this.sala.sitio(u.searchParams.get('llave'));
    const par = new WebSocketPair();
    const suyo = par[1];
    if (p !== 'a' && p !== 'b') {
      // Se le abre solo para decirle por qué no (el navegador no enseña los errores de otra forma).
      this.ctx.acceptWebSocket(suyo, ['fuera']);
      suyo.send(diSala({ k: 'no', por: p }));
      suyo.close(1000, p);
      return enchufado(par[0]);
    }
    this.ctx.acceptWebSocket(suyo, [p]);
    suyo.serializeAttachment(p);
    await this.sala.llega(p, suyo);
    return enchufado(par[0]);
  }

  async webSocketMessage(ws: Enchufe, m: string | ArrayBuffer): Promise<void> {
    const p = ws.deserializeAttachment() as Papel | null;
    if (p && typeof m === 'string') await this.sala.mensaje(p, ws, m);
  }

  async webSocketClose(ws: Enchufe): Promise<void> {
    const p = ws.deserializeAttachment() as Papel | null;
    if (p) await this.sala.corta(p, ws);
    cuelga(ws);
  }

  webSocketError(ws: Enchufe): Promise<void> {
    return this.webSocketClose(ws);
  }

  alarm(): Promise<void> {
    return this.sala.repasa();
  }
}

/** El de un jugador: quién de sus amigos está, y los retos que le llegan. No guarda nada. */
export class BuzonDelPuente {
  private readonly buzon: Buzon;

  constructor(
    private readonly ctx: Contexto,
    env: Entorno,
  ) {
    this.buzon = new Buzon(
      () => ctx.getWebSockets().flatMap((x) => (x.readyState === ABIERTO ? cableDe(x) : [])),
      async (id, m) => {
        const r = new Request('https://buzon/entre', { method: 'POST', body: JSON.stringify(m) });
        return (await env.BUZONES.get(env.BUZONES.idFromName(id)).fetch(r)).json();
      },
    );
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(r: Request): Promise<Response> {
    const u = new URL(r.url);
    // Solo entre buzones: de fuera nada llega aquí con esta ruta.
    if (u.pathname === '/entre')
      return Response.json(this.buzon.deOtro((await r.json()) as Recado));
    const par = new WebSocketPair();
    this.ctx.acceptWebSocket(par[1], []);
    par[1].serializeAttachment({ id: u.pathname.slice('/casa/'.length), ficha: null });
    return enchufado(par[0]);
  }

  async webSocketMessage(ws: Enchufe, m: string | ArrayBuffer): Promise<void> {
    if (typeof m === 'string') await this.buzon.mensaje(cableDe(ws), m);
  }

  async webSocketClose(ws: Enchufe): Promise<void> {
    await this.buzon.corta(cableDe(ws));
    cuelga(ws);
  }

  webSocketError(ws: Enchufe): Promise<void> {
    return this.webSocketClose(ws);
  }
}

function cableDe(ws: Enchufe): CableBuzon {
  const x = ws.deserializeAttachment() as { id: string; ficha: Ficha | null };
  return {
    clave: ws,
    id: x.id,
    ficha: x.ficha,
    pon: (ficha) => ws.serializeAttachment({ id: x.id, ficha }),
    send: (s) => ws.send(s),
    close: (c, p) => ws.close(c, p),
  };
}

export default {
  async fetch(r: Request, env: Entorno): Promise<Response> {
    const u = new URL(r.url);
    if (r.headers.get('Upgrade') !== 'websocket')
      return new Response('El puente del Jarro, en pie.\n', {
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    const origen = r.headers.get('Origin') ?? '';
    if (!env.ORIGENES.split(',').includes(origen)) return new Response(null, { status: 403 });
    const quien = r.headers.get('CF-Connecting-IP') ?? '';
    if (env.FRENO && !(await env.FRENO.limit({ key: quien })).success)
      return new Response(null, { status: 429 });

    const a = (ruta: string, codigo: string) => {
      const x = new URL(ruta + codigo + u.search, u);
      return env.SALAS.get(env.SALAS.idFromName(codigo)).fetch(new Request(x, r));
    };
    if (u.pathname === '/nueva') {
      for (let i = 0; i < 6; i++) {
        const res = await a('/nueva/', nuevoCodigo());
        if (res.status !== 409) return res;
      }
      return new Response(null, { status: 503 });
    }
    if (u.pathname.startsWith('/casa/')) {
      const id = u.pathname.slice('/casa/'.length);
      if (!esId(id)) return new Response(null, { status: 404 });
      return env.BUZONES.get(env.BUZONES.idFromName(id)).fetch(r);
    }
    const codigo = u.pathname.startsWith('/sala/') ? leeCodigo(u.pathname.slice(6)) : null;
    return codigo ? a('/sala/', codigo) : new Response(null, { status: 404 });
  },
};
