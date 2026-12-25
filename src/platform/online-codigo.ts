/**
 * El código que se pasan dos jugadores para conectarse (WebRTC, sin servidor nuestro): lo justo de
 * la descripción de la conexión (SDP), que entera ocupa más de mil letras. Se queda en unas 150–300,
 * solo con letras, cifras y «-», para que ningún chat lo cambie al pegarlo.
 */

/** Lo que hay que saber del otro para llegar hasta él. */
export interface Senas {
  tipo: 'offer' | 'answer';
  ufrag: string;
  pwd: string;
  /** La huella del certificado (sha-256, 32 octetos). */
  huella: number[];
  /** Por dónde se le puede encontrar. */
  sitios: Sitio[];
}

export interface Sitio {
  /** `host`: su propia red; `srflx`: como se le ve desde fuera. */
  tipo: 'host' | 'srflx';
  ip: string;
  puerto: number;
}

/**
 * Cuántos sitios se mandan como mucho de cada tipo. Con holgura: un PC con redes virtuales (VPN, WSL,
 * máquinas virtuales) trae muchos, y la wifi puede ser de las últimas.
 */
const TOPE = 16;
const VERSION = 1;

/** Lo que interesa de un SDP (null, si le falta algo). */
export function leeSdp(tipo: Senas['tipo'], sdp: string): Senas | null {
  const uno = (re: RegExp) => re.exec(sdp)?.[1]?.trim();
  const ufrag = uno(/^a=ice-ufrag:(.+)$/m);
  const pwd = uno(/^a=ice-pwd:(.+)$/m);
  const fp = uno(/^a=fingerprint:sha-256 (.+)$/im);
  if (!ufrag || !pwd || !fp) return null;
  const huella = fp.split(':').map((x) => parseInt(x, 16));
  if (huella.length !== 32 || huella.some(Number.isNaN)) return null;
  const sitios: Sitio[] = [];
  for (const m of sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gim)) {
    const s = { tipo: m[3]!.toLowerCase() as Sitio['tipo'], ip: m[1]!, puerto: Number(m[2]) };
    const repe = sitios.some((x) => x.ip === s.ip && x.puerto === s.puerto);
    if (!repe && sitios.filter((x) => x.tipo === s.tipo).length < TOPE) sitios.push(s);
  }
  return { tipo, ufrag, pwd, huella, sitios };
}

/** Cuántos sitios hay de cada clase (para saber por qué no conecta; sin decir las direcciones). */
export function cuentaSitios(xs: readonly Sitio[]) {
  const casa = xs.filter((x) => x.tipo === 'host');
  const ocultos = casa.filter((x) => MDNS.test(x.ip)).length;
  return { casa: casa.length - ocultos, ocultos, fuera: xs.length - casa.length };
}

/** Un sitio tal como lo pide `addIceCandidate`. */
export const lineaSitio = (s: Sitio, i: number): string => {
  const pref = s.tipo === 'host' ? 126 : 100;
  const prio = pref * 2 ** 24 + (65535 - i) * 2 ** 8 + 255;
  const cola = s.tipo === 'host' ? '' : ' raddr 0.0.0.0 rport 0';
  return `candidate:${i + 1} 1 udp ${prio} ${s.ip} ${s.puerto} typ ${s.tipo}${cola}`;
};

/** El SDP mínimo de un canal de datos con esas señas (sin sus sitios: van aparte). */
export function hazSdp(s: Senas): string {
  const huella = s.huella.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(':');
  return (
    [
      'v=0',
      'o=- 1 2 IN IP4 127.0.0.1',
      's=-',
      't=0 0',
      'a=group:BUNDLE 0',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
      'c=IN IP4 0.0.0.0',
      `a=ice-ufrag:${s.ufrag}`,
      `a=ice-pwd:${s.pwd}`,
      'a=ice-options:trickle',
      `a=fingerprint:sha-256 ${huella}`,
      `a=setup:${s.tipo === 'offer' ? 'actpass' : 'active'}`,
      'a=mid:0',
      'a=sctp-port:5000',
      'a=max-message-size:262144',
    ].join('\r\n') + '\r\n'
  );
}

// ---------- A letras y vuelta ----------

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const MDNS = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i;
const hex = (h: string) => (h.match(/../g) ?? []).map((x) => parseInt(x, 16));
const aHex = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join('');

/** Clase de dirección: 0, IPv4 (4 octetos); 1, nombre local (16); 2, lo demás (texto). */
function ipAOctetos(ip: string): [clase: number, octetos: number[]] {
  const v4 = V4.exec(ip);
  if (v4) return [0, v4.slice(1).map(Number)];
  const m = MDNS.exec(ip);
  if (m) return [1, hex(m.slice(1).join(''))];
  const t = [...new TextEncoder().encode(ip)];
  return [2, [t.length, ...t]];
}

const texto = (s: string) => {
  const b = [...new TextEncoder().encode(s)];
  return [b.length, ...b];
};

/** Una suma de control corta: para saber si han pegado el código entero. */
const suma = (b: readonly number[]) => b.reduce((a, x) => (a * 31 + x) % 65521, 7);

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Octetos a letras: seis bits por letra; los dos valores que no tienen letra ni cifra se escriben
 * con `-` y otra (así solo hay letras, cifras y guiones).
 */
function aLetras(b: readonly number[]): string {
  let out = '';
  let acc = 0;
  let n = 0;
  const pon = (v: number) => (out += v < 62 ? LETRAS[v] : `-${LETRAS[v - 62]}`);
  for (const x of b) {
    acc = (acc << 8) | x;
    n += 8;
    while (n >= 6) {
      n -= 6;
      pon((acc >> n) & 63);
      acc &= (1 << n) - 1;
    }
  }
  if (n) pon((acc << (6 - n)) & 63);
  return out;
}

function deLetras(s: string): number[] | null {
  const out: number[] = [];
  let acc = 0;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const guion = s[i] === '-';
    if (guion) i++;
    const k = LETRAS.indexOf(s[i] ?? ' ');
    if (k < 0 || (guion && k > 1)) return null;
    acc = (acc << 6) | (guion ? 62 + k : k);
    n += 6;
    if (n >= 8) {
      n -= 8;
      out.push((acc >> n) & 255);
      acc &= (1 << n) - 1;
    }
  }
  return out;
}

/** La marca de cada código: así se ve cuál es (y se avisa si pegan el que no es). */
const MARCA = { offer: 'JARRO1', answer: 'JARRO2' } as const;

export function aCodigo(s: Senas): string {
  const b: number[] = [VERSION, ...texto(s.ufrag), ...texto(s.pwd), ...s.huella, s.sitios.length];
  for (const x of s.sitios) {
    const [clase, ip] = ipAOctetos(x.ip);
    b.push((x.tipo === 'host' ? 0 : 4) | clase, ...ip, x.puerto >> 8, x.puerto & 255);
  }
  const c = suma(b);
  return MARCA[s.tipo] + aLetras([...b, c >> 8, c & 255]);
}

/** Lo que dice un código pegado (con espacios, saltos o el enlace entero); null si no vale. */
export function deCodigo(pegado: string): Senas | null {
  const m = /JARRO([12])([A-Za-z0-9-]+)/.exec(pegado.replace(/\s+/g, ''));
  if (!m) return null;
  const todo = deLetras(m[2]!);
  if (!todo || todo.length < 40) return null;
  const b = todo.slice(0, -2);
  if (suma(b) !== todo.at(-2)! * 256 + todo.at(-1)!) return null;
  let i = 0;
  const toma = (n: number) => b.slice(i, (i += n));
  const lee = () => new TextDecoder().decode(new Uint8Array(toma(toma(1)[0] ?? 0)));
  if (toma(1)[0] !== VERSION) return null;
  const ufrag = lee();
  const pwd = lee();
  const huella = toma(32);
  const sitios: Sitio[] = [];
  for (let n = toma(1)[0] ?? 0; n > 0; n--) {
    const t = toma(1)[0] ?? 0;
    const clase = t & 3;
    let ip: string;
    if (clase === 0) ip = toma(4).join('.');
    else if (clase === 1)
      ip = aHex(toma(16)).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5.local');
    else ip = lee();
    const [alto = 0, bajo = 0] = toma(2);
    // Solo direcciones: lo que sea raro no entra en la descripción de la conexión.
    if (!/^[\w.:-]+$/.test(ip)) return null;
    sitios.push({ tipo: t & 4 ? 'srflx' : 'host', ip, puerto: alto * 256 + bajo });
  }
  if (!/^[\w+/-]+$/.test(ufrag) || !/^[\w+/-]+$/.test(pwd)) return null;
  return { tipo: m[1] === '1' ? 'offer' : 'answer', ufrag, pwd, huella, sitios };
}
