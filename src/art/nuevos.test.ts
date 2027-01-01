import { BICHOS_NUEVOS } from './bichosNuevos';
import { GUARDIANES_NUEVOS } from './guardianesNuevos';
import { BICHOS_2, GUARDIANES_2 } from './nuevos';
import { casos, prueba, type Caso } from './nuevos.prueba';

prueba('los enemigos nuevos, a prueba', [
  ...Object.entries(GUARDIANES_NUEVOS).map(([n, f]): Caso => [n, f, 1, true]),
  ...casos(BICHOS_NUEVOS, false),
  ...casos(GUARDIANES_2, true),
  ...casos(BICHOS_2, false),
]);
