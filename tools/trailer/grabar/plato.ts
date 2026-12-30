// Lo que el banco necesita del juego, a mano en la página (window.__T). Solo entra en la copia de rodaje: lo mete parches.mjs.
import * as THREE from 'three';
import { assaultSetup, newAssault } from '../../../src/core/assault';
import { newGame } from '../../../src/core/game';
import type { GameState } from '../../../src/core/model';
import { setBeta } from '../../../src/core/motor/beta';
import { fuerzaPosible } from '../../../src/core/raids';
import { Rng } from '../../../src/core/rng';
import { parseSave } from '../../../src/platform/storage';
import { sceneModel } from '../../../src/ui/view';

const saves = new Map<string, GameState>();
Object.assign(window, {
  __T: {
    THREE,
    saves,
    parseSave,
    newGame,
    sceneModel,
    setBeta,
    Rng,
    assaultSetup,
    newAssault,
    fuerzaPosible,
  },
});
