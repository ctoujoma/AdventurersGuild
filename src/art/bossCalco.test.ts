import { describe, expect, it } from 'vitest';
import { bossArtFor } from './bossCalco';
import { bossArt } from './bosses';

describe('jefes calcados', () => {
  it('la bestia sale del calco del huargo, con sus fotogramas; los demás, como siempre', () => {
    const a = bossArtFor('bestia');
    expect(a.seq?.ready?.length).toBeGreaterThan(0);
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.reach).toBeGreaterThan(4);
    expect(a.foot.y).toBeGreaterThan(0);
    expect(bossArtFor('dragona')).toBe(bossArt('dragona'));
  });

  it('el Rey Ahogado sale del calco, con su caída y luego se hunde; la dragona sigue con el suyo', () => {
    const a = bossArtFor('ahogado');
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.fall).toBe('sink');
    expect(bossArtFor('dragona').seq).toBeUndefined();
  });

  it('la Reina de la Cripta sale del calco: al conjurar alza el cetro (no se encoge) y no se hunde', () => {
    const a = bossArtFor('reina');
    expect(a.seq?.down?.length).toBeGreaterThan(1);
    expect(a.seq?.up).toBe(a.seq?.windup);
    expect(a.fall).toBeUndefined();
  });
});
