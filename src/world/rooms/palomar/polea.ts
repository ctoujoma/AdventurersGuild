/**
 * La polea de los envíos, desde la segunda altura: colgada del piso de los nidos, a la izquierda, con su
 * cesta. Vacía, cuelga abajo; con algo que han dejado las visitas, sube llena y ahí espera a que se recoja
 * (tocarla abre su pestaña). Con una ronda sin servir, lo que se ve es el barril. Va en el grupo de la torre (`index.ts`).
 */
import { Group, Mesh, type Vector3 } from 'three';
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import { Look, mesh, quad, type Corners, type Shared } from '../gl';
import { memo } from '../memo';
import { cosas as sueltas } from './aves';
import { ABAJO } from './estancias';
import { GROSOR, estancias } from './forma';

type En = (x: number, y: number, d: number) => Vector3;

/** Dónde cuelga la cuerda (respecto al eje) y lo que asoma la viga del muro. */
const VIGA = 34;
const X = -ABAJO.w / 2 - GROSOR - VIGA + 10;
/** Lo que baja la cesta de la viga (hasta su borde), llena y vacía; y lo deprisa que va (px/s). */
const LLENA = 52;
const VACIA = 104;
const VA = 34;
const ALTO = 20;

const dibujos = () =>
  memo('palomar:polea', () => {
    const viga = new PixelBuffer(VIGA, 14);
    viga.rect(0, 0, VIGA, 4, P.oak);
    viga.hline(0, 0, VIGA, P.tan);
    viga.hline(0, 3, VIGA, P.rust);
    // La riostra, contra el muro.
    for (let i = 0; i < 9; i++) viga.rect(VIGA - 1 - i, 12 - i, 2, 2, P.rust);
    viga.ellipse(9, 8, 4, 4, P.slate);
    viga.ellipse(9, 8, 2, 2, P.gold);
    const cuerda = new PixelBuffer(1, 8);
    for (let y = 0; y < 8; y++) cuerda.set(0, y, y % 4 === 3 ? P.oak : P.tan);
    const cesta = new PixelBuffer(21, ALTO);
    cesta.line(10, 0, 2, 9, P.tan);
    cesta.line(10, 0, 18, 9, P.tan);
    cesta.rect(1, 9, 19, 11, P.clay);
    for (let k = 1; k < 20; k += 3) cesta.vline(k, 10, 10, P.oak);
    for (const y of [12, 16]) cesta.hline(1, y, 19, P.rust);
    cesta.hline(1, 9, 19, P.sand);
    cesta.hline(1, 19, 19, P.bark);
    const cosas = new PixelBuffer(21, ALTO);
    cosas.rect(4, 3, 7, 6, P.red);
    cosas.vline(7, 3, 6, P.gold);
    cosas.hline(4, 5, 7, P.gold);
    cosas.rect(12, 5, 6, 4, P.leaf);
    cosas.vline(15, 5, 4, P.white);
    const barril = new PixelBuffer(21, ALTO);
    barril.blit(sueltas().tumbado, 5, 0);
    return { viga, cuerda, cesta, cosas, barril };
  });

export class PalomarPolea {
  readonly group = new Group();
  private look: Look;
  private hecha = '';
  private cuerda: Mesh | null = null;
  private cesta = new Group();
  private cosas: Mesh | null = null;
  private llena = false;
  private baja = VACIA;
  private t = 0;
  /** La altura de la viga, en el mundo de la escena (hacia arriba). */
  private viga = 0;

  constructor(private shared: Shared) {
    this.look = new Look(shared);
  }

  set(nivel: number, pie: number, llena: boolean, barril: boolean, en: En): void {
    const x0 = en(X, 0, 0).x;
    const key = nivel > 1 ? `${x0}:${pie}:${nivel}:${barril}` : '';
    this.group.visible = !!key;
    // (La primera vez, ya donde toca.)
    if (!this.hecha) this.baja = llena ? LLENA : VACIA;
    this.llena = llena;
    if (key === this.hecha) return;
    this.hecha = key;
    this.group.clear();
    this.cesta.clear();
    if (!key) return;
    const old = this.look;
    this.look = new Look(this.shared, old);
    const y = pie + estancias(nivel)[1]!.y;
    const D = dibujos();
    this.viga = en(X, y + 8, 0).y;
    const cae = (img: PixelBuffer, x: number, arriba: number, h: number, d: number): Mesh => {
      const c: Corners = [
        en(x, arriba + h, d),
        en(x + img.w, arriba + h, d),
        en(x + img.w, arriba, d),
        en(x, arriba, d),
      ];
      const o = { ambient: [0.3, 0.28, 0.42] as const, sun: 1, wrap: 0.6 };
      return mesh(quad(c, this.look), this.look.surface(img, c, o));
    };
    this.group.add(cae(D.viga, X - 9, y, D.viga.h, -1));
    this.cuerda = cae(D.cuerda, X, y + 8, 100, -1.4);
    this.cesta.add(cae(D.cesta, X - 10, y, ALTO, -2));
    const c: Corners = [
      en(X - 10, y + ALTO, -1.7),
      en(X + 11, y + ALTO, -1.7),
      en(X + 11, y, -1.7),
      en(X - 10, y, -1.7),
    ];
    // (Con luz propia: que se vea de noche que hay algo.)
    this.cosas = mesh(quad(c, this.look), this.look.glow(barril ? D.barril : D.cosas, 1));
    this.cesta.add(this.cosas);
    this.group.add(this.cuerda, this.cesta);
    old.dispose();
    this.update(0, true);
  }

  update(dt: number, quieta: boolean): void {
    if (!this.hecha) return;
    this.t += dt;
    const va = this.llena ? LLENA : VACIA;
    // (Lo que han dejado se ve hasta que la cesta vuelve abajo.)
    if (quieta) this.baja = va;
    else if (this.baja !== va)
      this.baja += Math.sign(va - this.baja) * Math.min(VA * dt, Math.abs(va - this.baja));
    this.cosas!.visible = this.llena;
    this.cesta.position.y = -this.baja;
    this.cesta.position.x = quieta || !this.llena ? 0 : Math.round(Math.sin(this.t * 1.3));
    // La cuerda se estira desde la polea.
    const k = (this.baja - 8) / 100;
    this.cuerda!.scale.y = k;
    this.cuerda!.position.y = this.viga * (1 - k);
  }

  /** Dónde se toca: la viga y lo que cuelga (respecto al eje y al pie). */
  static zona(nivel: number): { x: number; y: number; w: number; h: number } | null {
    if (nivel < 2) return null;
    return { x: X - 18, y: estancias(nivel)[1]!.y - 4, w: 38, h: VACIA + ALTO + 8 };
  }
}
