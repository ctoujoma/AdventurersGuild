import { describe, expect, it } from 'vitest';
import { bossArtFor } from './bossCalco';
import { bossArt } from './bosses';
import { BOSSES, type BossKind } from '../data/bosses';

describe('jefes calcados', () => {
  it('la bestia sale del calco del huargo, con sus fotogramas', () => {
    const a = bossArtFor('bestia');
    expect(a.seq?.ready?.length).toBeGreaterThan(0);
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.reach).toBeGreaterThan(4);
    expect(a.foot.y).toBeGreaterThan(0);
  });

  it('el Rey Ahogado sale del calco, con su caída y luego se hunde', () => {
    const a = bossArtFor('ahogado');
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.fall).toBe('sink');
  });

  it('la Reina de la Cripta sale del calco: al conjurar alza el cetro (no se encoge) y no se hunde', () => {
    const a = bossArtFor('reina');
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.seq?.up).toBe(a.seq?.windup);
    expect(a.fall).toBeUndefined();
  });

  it('todos los jefes salen ya de un calco; la dragona echa el aliento por su boca', () => {
    for (const k of Object.keys(BOSSES) as BossKind[])
      expect(bossArtFor(k), k).not.toBe(bossArt(k));
    const d = bossArtFor('dragona');
    expect(d.seq?.strike?.length).toBeGreaterThan(1);
    expect(d.mouth.thrust.y).toBeLessThan(-20);
    expect(d.mouth.thrust.x).toBeGreaterThan(10);
  });
});
