/**
 * El puente en Cloudflare: un Worker que reparte códigos y un Durable Object por sala (`sala.ts`).
 * Cómo se publica y se prueba: `README.md`.
 */
import { nuevoCodigo, leeCodigo } from './codigo';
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
  getWebSockets(etiqueta: string): Enchufe[];
  setWebSocketAutoResponse(x: unknown): void;
}
interface Entorno {
  SALAS: {
    idFromName(n: string): unknown;
    get(id: unknown): { fetch(r: Request): Promise<Response> };
  };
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

  webSocketClose(ws: Enchufe): void {
    const p = ws.deserializeAttachment() as Papel | null;
    if (p) this.sala.corta(p, ws);
    // Sin devolverle el cierre, el navegador tarda 10 s en enterarse (y en volver a llamar).
    try {
      ws.close(1000, 'adios');
    } catch {
      // Ya estaba cerrado.
    }
  }

  webSocketError(ws: Enchufe): void {
    this.webSocketClose(ws);
  }

  alarm(): Promise<void> {
    return this.sala.repasa();
  }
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
    const codigo = u.pathname.startsWith('/sala/') ? leeCodigo(u.pathname.slice(6)) : null;
    return codigo ? a('/sala/', codigo) : new Response(null, { status: 404 });
  },
};
