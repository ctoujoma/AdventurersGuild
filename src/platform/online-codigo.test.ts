import { describe, expect, it } from 'vitest';
import { aCodigo, cuentaSitios, deCodigo, hazSdp, leeSdp, type Senas } from './online-codigo';

const SENAS: Senas = {
  tipo: 'offer',
  ufrag: 'aB+/',
  pwd: 'k3+/xYz0123456789abcdefg',
  huella: Array.from({ length: 32 }, (_, i) => (i * 37 + 250) % 256),
  sitios: [
    { tipo: 'host', ip: '0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0.local', puerto: 54321 },
    { tipo: 'host', ip: '2001:db8::1', puerto: 9 },
    { tipo: 'srflx', ip: '203.0.113.7', puerto: 65535 },
  ],
};

describe('el código de la conexión', () => {
  it('va y vuelve entero, aunque lo peguen con saltos o dentro del enlace', () => {
    const c = aCodigo(SENAS);
    expect(c).toMatch(/^JARRO1[A-Za-z0-9-]+$/);
    expect(c.length).toBeLessThan(220);
    expect(deCodigo(c)).toEqual(SENAS);
    expect(deCodigo(`  https://x.es/duelo/#${c.slice(0, 50)}\n${c.slice(50)} `)).toEqual(SENAS);
    const r = { ...SENAS, tipo: 'answer' as const };
    expect(deCodigo(aCodigo(r))).toEqual(r);
  });

  it('a medias o cambiado, no vale', () => {
    const c = aCodigo(SENAS);
    expect(deCodigo(c.slice(0, -5))).toBeNull();
    expect(deCodigo(c.slice(0, 60) + (c[60] === 'A' ? 'B' : 'A') + c.slice(61))).toBeNull();
    expect(deCodigo('')).toBeNull();
    expect(deCodigo('hola')).toBeNull();
    expect(deCodigo(aCodigo({ ...SENAS, ufrag: 'a\r\nb' }))).toBeNull();
  });

  it('saca las señas de un SDP de verdad', () => {
    const sdp =
      hazSdp(SENAS) +
      'a=candidate:1 1 udp 2113937151 0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0.local 54321 typ host generation 0\r\n' +
      'a=candidate:2 1 tcp 1518280447 10.0.0.1 9 typ host tcptype active\r\n' +
      'a=candidate:3 1 UDP 1677729535 203.0.113.7 65535 typ srflx raddr 0.0.0.0 rport 0\r\n';
    const s = leeSdp('offer', sdp)!;
    expect(s.ufrag).toBe(SENAS.ufrag);
    expect(s.huella).toEqual(SENAS.huella);
    expect(s.sitios).toEqual([SENAS.sitios[0], SENAS.sitios[2]]);
    expect(leeSdp('offer', 'v=0')).toBeNull();
    expect(cuentaSitios(SENAS.sitios)).toEqual({ casa: 1, ocultos: 1, fuera: 1 });
  });

  it('con muchas redes virtuales, la wifi no se queda fuera', () => {
    const redes = Array.from({ length: 12 }, (_, i) => `10.0.${i}.2`);
    const sdp =
      hazSdp(SENAS) + redes.map((ip) => `a=candidate:1 1 udp 1 ${ip} 5000 typ host\r\n`).join('');
    const s = deCodigo(aCodigo(leeSdp('offer', sdp)!))!;
    expect(s.sitios.map((x) => x.ip)).toEqual(redes);
  });
});
