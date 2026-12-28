import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { tutorialFocus } from './tutorialFocus';

/** Los botones con `data-tut` que hay en la interfaz (literales y plantillas). */
const SRC = ['panels/RoomPanel.tsx', 'TarjetaNivel.tsx', 'HeroCard.tsx']
  .map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'))
  .join('\n');

describe('el foco del tutorial', () => {
  it('en la enfermería señala primero el «Arreglar» de la confirmación (si no, se atascaba)', () => {
    const s = newGame('tut', { tutorial: true });
    s.tutorial!.step = 5;
    const f = tutorialFocus(s, 'sala')!;
    expect(f.targets[0]).toBe('[data-tut="mejorar-ok-enfermeria"]');
    expect(f.targets[1]).toBe('[data-tut="mejorar-enfermeria"]');
    // Y esos botones existen: la ficha de sala les da la marca y la tarjeta y la confirmación la ponen.
    expect(SRC).toContain('tut={`mejorar-${room.type}`}');
    expect(SRC).toContain('tut={`mejorar-ok-${room.type}`}');
    expect(SRC.match(/data-tut=\{tut\}/g)).toHaveLength(2);
  });

  it('en el equipo señala «Ponérselo» antes que el arcón, y la ventana de equipar se puede cerrar', () => {
    const s = newGame('tut', { tutorial: true });
    s.tutorial!.step = 9;
    const f = tutorialFocus(s, null)!;
    expect(f.targets[0]).toBe('[data-tut="ponerselo"]');
    expect(SRC).toContain('data-tut="ponerselo"');
    // La X de la ventana de equipar es un «cerrar» del tutorial (si se abre la casilla que no es).
    expect(SRC).toMatch(/equip-pop[\s\S]*data-tut="cerrar"/);
  });

  it('el velo deja libre el lienzo de la escena, no el primero de la página (bloqueaba las obras)', () => {
    const lee = (x: string) => readFileSync(new URL(x, import.meta.url), 'utf8');
    expect(lee('TutorialFocus.tsx')).toContain("const SCENE = 'canvas.scene-canvas'");
    expect(lee('TutorialFocus.tsx')).not.toContain("querySelector('canvas')");
    expect(lee('SceneView.tsx')).toMatch(/<canvas[^>]*class="pixel scene-canvas"/);
  });
});
