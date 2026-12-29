# Maquetas · los jefes pelean en el visor (T3.4, primera parte)

Para que el usuario las apruebe **antes de programar**. Solo maquetas y una propuesta: no cambian
reglas ni código. Encargo: T3.4 de [`../../encargos/combate.md`](../../encargos/combate.md);
decisión CB11 de [`../../propuesta-combate.md`](../../propuesta-combate.md) (los jefes pelean en
el visor y `world/battle.ts` se jubila). La interfaz es la de T3.3, ya aprobada
([`../combate-intenciones/`](../combate-intenciones/README.md)).

- `index.html`: todas las láminas en una página autocontenida. Una sola:
  `index.html?l=f-reina&s=mov`.
- PNG a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`), sacados con Playwright de esa página.
- Debajo, la pantalla de pelea del jefe de hoy con Beta (`BossFight`: `FoeBar` + `FightCrew`,
  capturados del juego). La escena es un **fotograma del visor de verdad** (`world/visor/`:
  paisaje, luz, tiempo y el grupo peleando) con los enemigos calcados de hoy (`bossCalco.ts`,
  `minionArt`, `contrabandistaArt`), puestos por `escena.ts` donde pide cada lámina. Iconos,
  telegrafías y efectos, **provisionales** (pintados en `lamina.js`, los de T3.3).
- **No hay poses nuevas pintadas** (usuario, 12 de diciembre): la dragona no vuela porque no hay
  dibujos de vuelo. Lo que pida pose nueva va a las dudas y al encargo de arte
  ([`../../encargos/arte-jefes-visor.md`](../../encargos/arte-jefes-visor.md)).

## Hoy: los seis jefes en la arena (con Beta)

| Imagen                                    | Qué enseña                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `hoy-bestia-esc.png`, `hoy-bestia-mov.png` | La bestia de Hondogrís en el vado (río y piedras).                                 |
| `hoy-ahogado-*.png`                       | El Rey Ahogado y sus dos ahogados en la orilla de la laguna.                       |
| `hoy-sierpe-*.png`                        | La sierpe en la boca de la cueva.                                                  |
| `hoy-jabali-*.png`                        | El jabalí de ceniza: **la misma cueva** (todo lo que es «monte» sale en la cueva). |
| `hoy-reina-*.png`                         | La Reina y tres esqueletos, en el campo (no hay arena de ruinas).                  |
| `hoy-dragona-*.png`                       | La dragona: otra vez la cueva, sin nieve ni glaciar.                               |
| `hoy-entrada-*.png`, `hoy-final-*.png`    | La entrada (el grupo llega por la izquierda) y el cartel del final.               |

Se ve de paso: los esbirros salen en la barra como «Esbirro» sin cara, se amontonan encima de
los héroes, y el destello del golpe deja al jefe en blanco buena parte del tiempo.

## Maquetas

| Imagen                     | Qué enseña                                                                        |
| -------------------------- | --------------------------------------------------------------------------------- |
| `a-biomas-*.png`           | **(a)** Cada jefe en el bioma de su lugar: qué encaja y qué falta.                |
| `b-bestia-*.png`           | **(b)** La bestia, fase 1: Dentellada (carga) a Quiteria.                         |
| `c-ahogado-*.png`          | **(c)** El Rey Ahogado y sus ahogados: Ola negra (área).                          |
| `d-sierpe-*.png`           | **(d)** La sierpe, fase 2: muda la piel (barrera) y la Bola de fuego la rompe.    |
| `e-jabali-*.png`           | **(e)** El jabalí de ceniza, fase 2: furioso, embiste a Casilda.                  |
| `f-reina-*.png`            | **(f)** La Reina: dos líneas (esqueletos delante, ella detrás) y su Lamento.      |
| `g-dragona-*.png`          | **(g)** La dragona, fase 2 **sin vuelo**.                                         |
| `h-dos-lineas-*.png`       | **(h)** Dos líneas también en los enemigos (CB8): una banda y un jefe.            |
| `i-invocar-*.png`          | **(i)** Invocar: se levanta el caído; si no hay, salen nuevos, con tope.          |
| `j-entrada-*.png`          | **(j)** La entrada.                                                               |
| `k-final-*.png`            | **(k)** El final: ganan o pierden.                                                |
| `l-camara-*.png`           | **(l)** La cámara: el tamaño del jefe hoy, en el visor y con la cámara de jefe.   |

Los números blancos de cada lámina:

- **(a)** 1–6: un jefe por recuadro con su lugar, el bioma que le toca (`biomaOf`) y si encaja. La
  bestia (el vado, «río»): bosque, **falta el vado**. El Rey Ahogado (laguna Negra): marismas con
  niebla, **encaja**. La sierpe (cueva de la Sierpe): sierra, **falta la boca de la cueva**. El
  jabalí de ceniza (loma de Ceniza, pinares quemados): sierra al ocaso con polvo, **no encaja**.
  La Reina (la cripta): ruinas a medianoche, **encaja**. La dragona (Corona Blanca, glaciar):
  sierra lo más lejos y nevando, **encaja**, pero de noche y con nieve apenas se lee.
- **(b)** 1: la marca de la fase en la vida, desde el principio. 2: su intención en la barra
  (Dentellada, naranja, a Quiteria, 3 s). 3: el mismo icono sobre la bestia. 4: la línea de carga
  en el suelo. 5: la diana sobre Quiteria (y su tarjeta, marcada). 6: Interponerse de Telmo,
  «¡ahora!». 7: lo que hace en cada fase.
- **(c)** 1: Ola negra (área, azul), a todos. 2: los esbirros en la barra en el orden de la
  escena, con su nombre, su cara y su golpe gris. 3: la zona en el suelo. 4: el icono sobre el
  Rey. 5: Escudo arcano, «¡ahora!». 6: sus fases.
- **(d)** 1: la chapa «fase 2». 2: el rótulo. 3: Muda la piel (barrera, azul). 4: el círculo bajo
  ella mientras se cubre. 5: la Bola de fuego la rompe: «¡ahora!» en el ataque. 6: sus fases.
- **(e)** 1: Furia en la ficha (rojo: no se para). 2: el rótulo. 3: la Embestida a Casilda. 4:
  Interponerse, «¡ahora!». 5: la pose de la fase no existe y no se pinta: va al encargo de arte.
  6: el icono sobre el jabalí.
- **(f)** 1: la 1.ª línea, tres esqueletos con su desplazamiento. 2: la 2.ª línea, la Reina
  (lanza conjuros) detrás. 3: la barra en el orden de la escena. 4: el Lamento. 5: la zona. 6:
  Escudo arcano, «¡ahora!». 7: sus fases.
- **(g)** 1: la chapa «fase 2», sin «en el aire». 2: el rótulo: «¡Alza el vuelo!» ya no vale
  (duda 3). 3: lo nuevo de la fase, un área cada 7 s. 4: la zona. 5: sigue en el suelo y todos la
  alcanzan. 6: por qué no vuela y los nombres de fuego en una dragona de hielo (duda 3).
- **(h)** 1: una banda: matón, cabecilla y ganzúa delante, cada uno con su desplazamiento. 2: el
  arquero, detrás. 3: los esqueletos delante. 4: la Reina, detrás.
- **(i)** 1: la Reina invoca (violeta, se corta) con su círculo. 2: el esqueleto caído se levanta,
  el mismo dibujo, con una columna de luz violeta. 3: el Rey Ahogado invoca sin ninguno caído… 4:
  … y sale uno nuevo del agua (ondas y columna violeta), hasta el tope.
- **(j)** 1: el grupo llega andando (el paisaje corre). 2: el jefe espera, a la vista. 3: el cartel
  con el nombre, el lugar y las fases. 4: la barra ya está, con la marca.
- **(k)** 1: ganan: el jefe en el suelo, el grupo lo celebra y la frase del jefe. 2: pierden: se
  retiran y el jefe se queda en pie.
- **(l)** 1: hoy, la arena: el jefe ocupa media pantalla. 2: el visor tal cual (×4): el jefe sale
  a la mitad. 3: la cámara de jefe (×5), algo más cerca (en el móvil, ×3 en los dos casos).

## Decisiones tomadas (dentro de lo que dice la propuesta o lo decidido)

- **El sitio:** el bioma del terreno del lugar del jefe (`biomaOf`, como la tira de los
  encargos), a la hora en que ocurre (J5; de noche si se resolvió sola); la hora y el tiempo, del lugar (niebla en la laguna, nieve en
  la Corona Blanca, ocaso con polvo en la loma de Ceniza).
- **Los esbirros** van como hoy en el visor (en corrillo, pegados al jefe), salvo los de lejos.
- **Dos líneas** (CB8, usuario): delante los de cuerpo a cuerpo, cada uno con su desplazamiento
  (adelante o atrás y unos píxeles de lado, sin fila ni montón); detrás, algo apartados, los que
  pegan de lejos o lanzan conjuros (el arquero, la Reina). Vale para jefes, guardianes y bandas.
- **Invocar** (usuario): si hay un esbirro caído, se levanta **ese mismo dibujo** (su caída al
  revés); si no hay, sale uno nuevo (del agua, del suelo), con un tope. Las dos cosas con efecto
  claro: la columna de luz violeta (la familia de invocar) y, al salir nuevo, ondas en el suelo.
- **Fases sin poses nuevas:** al cruzar la marca, rótulo, chapa «fase 2» y repertorio nuevo (lo
  de T3.3); la pose propia de cada fase va al encargo de arte (o no se hace: duda 2).
- **La entrada:** el grupo llega andando con el jefe a la vista y sale su cartel; la pelea empieza
  al llegar. **El final:** lo de las expediciones (celebran o se retiran; el jefe en pie) con la
  frase del jefe.
- **El móvil:** a ×3 (140 de ancho) en vez de estirar 156; con jefe grande o dos líneas, la cámara
  se corre a la derecha (el grupo más a la izquierda) para que quepan.

## Qué se pierde o cambia al jubilar la arena

Regla del usuario: **lo antiguo que no aporte a la idea nueva se quita.** «Código» es el agente
de programación (T3.4, segunda parte); «arte», el agente de arte (encargo de arriba).

| Lo de hoy (arena, `battle.ts`)                                                   | En el visor                                                                                                   | Quién                                  |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Pelea en directo: la manda `CombatRun.tick()` y el jugador da órdenes            | El visor solo repite (`replay.ts`, guion de la pelea entera). Hace falta un guion que crezca en directo       | Código                                 |
| Tocar o arrastrar a un enemigo para elegir blanco (`spot`, `foeAt`)              | Saber dónde está cada muñeco (`Gente.last`) y su caja; lo mismo para tocar a un héroe (CB6)                   | Código                                 |
| Rombo «¡Ahora!» del crítico (`chanceAt`)                                         | **Se quita** (CB7): contraataque                                                                              | —                                      |
| Golpes propios de cada jefe: colmillazo, embestida, bramido, ancla, ola, aliento, coletazo… | Sus movimientos de T3.1 (barrido, carga, agarre…) con la telegrafía de T3.3; cada uno con su efecto | Código (telegrafía) + arte (efectos)   |
| Efectos de cada jefe: brasas del jabalí, salpicadura y anillo del ahogado, polvo violeta de la Reina, aliento de fuego y de escarcha | Ya hay `breath`, `claw`, `rush`, `dust`, `bits` en `vfx.ts`; faltan brasas, agua, escarcha, luz violeta | Arte (dibujo) + código (enchufar)      |
| Los ataques variados de los héroes (tajo, estocada, voltereta, rayo, onda…)       | **Se quitan**: en el visor, el gesto de siempre y los de ataque y respuesta de T3.2                          | Arte (poses de T3.3) + código          |
| Luces de la noche (fuego y magia, `lights()`)                                    | La luz del visor (hora, luna, hoguera, `drawFxGlow`); se quitan las luces sueltas de cada golpe               | Código (poco)                          |
| Escenarios (`arenas.ts`): vado, cueva, orilla, campo; tres jefes en la misma cueva | Los biomas del visor; faltan vado, boca de cueva y pinares quemados. `arenas.ts` **se borra**                | Arte                                   |
| Cámara: encuadre propio (224 px) y acercamiento al que cae                        | Visor a ×4 (jefe a la mitad) o cámara de jefe ×5 (duda 1); el acercamiento final hacia quien cae             | Código                                 |
| Tamaño en el móvil (168 px a ×2,5)                                               | 140 px a ×3, cámara corrida a la derecha con jefe grande                                                      | Código                                 |
| La entrada: llegan por la izquierda y el jefe ruge (`ROAR`)                      | Llegan andando (modo `walk`), el jefe espera y sale su cartel; el rugido, pose nueva o nada (duda 2)          | Código + arte (si hay rugido)          |
| El final: cartel con la frase del jefe; el Rey Ahogado se hunde en la laguna (`fall: 'sink'`) | Celebrar / retirarse del visor con la frase; el hundirse no existe en el visor: tras su caída, hundirse (poco código) | Código                                 |
| Esbirros «Esbirro» sin cara, encima de los héroes                                 | Con nombre y cara en la barra, en corrillo o en dos líneas                                                    | Código                                 |
| Destello blanco largo en cada golpe                                              | El del visor (más corto)                                                                                      | —                                      |
| Sonidos de cada golpe (`hooks.sound`: rugido, zas, explosión, trueno…)            | El visor no suena: sonidos desde los sucesos del motor (golpe, crítico, intención, parada)                    | Código                                 |
| Cifras de daño, «¡Falla!», barra fina sobre el enemigo                            | Ya están en el visor (`takenOf`, `miss`); la barra fina, según T1.2                                           | Código (comprobar)                     |
| Peleas de antes sin pelea guardada (`!sim`): el guion de relleno de la arena      | El guion de relleno del visor (`stubScript`), con su resultado                                                | Código                                 |
| `BANDIT_TYPES`, `banditLook` viven en `battle.ts` (los usan el asalto y `foes.ts`) | Se mudan antes de borrar `battle.ts`                                                                          | Código                                 |
| `bossArt` y `guardianArt` (dibujos viejos, `art/bosses.ts`)                       | Solo quedan los calcados (`bossArtFor` lo usan el bestiario y la tira): lo viejo **se borra**                 | Código                                 |

## Respuestas del usuario (12 de diciembre)

Aprobadas: el conjunto (J0) y las siete dudas, todas en la **(a)** salvo J5. Con sus notas:

> **Nombres** (para no confundirlos): los seis jefes son de los **encargos con historia**. Las
> **expediciones** (salidas sin fin por un rumbo) tienen sus enemigos y sus **guardianes**, que ya
> pelean en el visor con el paisaje de su rumbo: T3.4 no les cambia el fondo.

- **J1, cámara de jefe ×5:** se prueba en el juego y el usuario dice después.
- **J2, sin pose nueva:** apuntado como extra pedir hojas nuevas de fase y entrada, en una fase futura.
- **J3, rebautizar la dragona de hielo:** los nombres se valoran en el juego. Tienen que tener
  sentido y un efecto visual que deje entender la fase (que «¡Ventisca!» se vea como ventisca).
  Hasta entonces, provisionales: «Aliento helado», «¡Ventisca!» y «Granizo».
- **J4, los tres fondos:** el encargo de arte lo lanza el usuario en otra conversación.
- **J5, la hora:** cambia a **la hora en que ocurre la pelea**. Si el jugador la ve al llegar el
  aviso, a la hora real del juego; si la deja (se resuelve sola al caer la noche o con el juego
  cerrado), de noche, con la luna algo más fuerte para que se lea.
- **J6, tope de invocar:** el de la ficha, contando los vivos. Apuntado para F4/F5: en las
  expediciones (los guardianes de cada rumbo), que el tope suba cuanto más lejos de la taberna.
- **J7, sonido desde los sucesos.**

## Dudas para el usuario

1. **Tamaño del jefe.** En el visor tal cual (×4), los jefes salen a la mitad que hoy (l). (a) El
   visor igual que en las expediciones; (b) **una cámara de jefe algo más cerca (×5)**; (c) ×6, casi
   como hoy, con menos paisaje. Recomiendo **(b)**: se nota que es un jefe y cabe el paisaje. En
   el móvil, ×3 en todos los casos.
2. **Poses de fase y de entrada.** Las fases (enfurecerse, escarbar la ceniza, mudar la piel,
   despertar la cripta) y el rugido de entrada no tienen dibujo. (a) **Sin pose: rótulo, chapa y
   un efecto** (brasas, vaho rojo, piel que se cae en trozos…); (b) pedir hojas nuevas de cada
   jefe. Recomiendo **(a)** ahora y (b) solo si el usuario trae hojas, como con los enemigos.
3. **La dragona sin vuelo.** Su fase 2 se llama «vuelo» («¡Alza el vuelo!») y sus movimientos
   son los de la dragona de ceniza («Aliento de fuego», «Lluvia de ceniza»), pero es de hielo y
   no vuela. (a) **Rebautizar** (por ejemplo «¡Ventisca!», «Aliento helado», «Granizo») y quitar
   `vuela` de la ficha; (b) traer hojas de vuelo y que vuele (con «no llega» para el cuerpo a
   cuerpo). Recomiendo **(a)**; los nombres, del usuario.
4. **Fondos que no encajan.** El vado, la boca de la cueva y los pinares quemados no existen en el
   visor. (a) **Pedir al agente de arte tres añadidos** (un vado en el bosque, la boca de cueva en
   la sierra y una sierra o bosque quemado con ceniza); (b) dejar el bioma tal cual (a). Recomiendo
   **(a)**, por orden: pinares quemados (el que peor encaja), cueva, vado.
5. **De noche o a su hora.** Hoy todos los jefes son de noche. En el visor, la dragona con nieve de
   noche apenas se lee. (a) **De noche siempre, con la luz de la luna algo más fuerte en las peleas
   de jefe**; (b) a la hora en que se pelea de verdad. Recomiendo **(a)**: es lo que cuenta la
   historia («esta noche, un grupo ha dado con…»).
6. **Invocar: el tope.** (a) **El de la ficha** (`max`: 2 el Rey, 3 la Reina) contando vivos; (b)
   un tope por pelea (no más de N invocados en total). Recomiendo **(a)**: se ve en la escena y se
   entiende.
7. **Sonido.** (a) **Sonidos desde los sucesos del motor** (golpe, crítico, intención, parada,
   caída) para toda pelea del visor; (b) sin sonido como hoy en las expediciones. Recomiendo (a).

## Plan de la programación (tras la aprobación)

Todo detrás de Beta; sin Beta, la arena de siempre (`BossFightViejo` y `battle.ts` intactos).

1. **Arreglar el lienzo de «Ver la pelea»** (`ExpFightReplay`, `frameFor`): aumento entero (×4 en
   escritorio, ×3 en el móvil) y el encuadre del tamaño del hueco (`ceil(ancho / k)` ×
   `ceil(alto / k)`, sin estirar), con un `ResizeObserver` que lo recalcula al cambiar el hueco.
   Sirve ya para las expediciones; va primero y por separado.
2. **El visor en directo:** un guion que crece con la pelea (`replay.ts`: `scriptOf` sobre los
   sucesos de un `CombatRun`, no de la pelea entera); la escena va unas décimas por detrás de la
   simulación para poder dibujar la carga antes del golpe. La telegrafía y los iconos, los de T3.3.
3. **`BossFight` con el visor** (Beta): la escena del bioma del lugar, los esbirros, las dos
   líneas (`Gente`: sitio por ficha, `lejos` detrás), invocar (levantar al caído o uno nuevo con
   tope), las fases (rótulo y chapa), tocar y arrastrar (cajas de `Gente.last`), la cámara de jefe
   y el acercamiento al final, la entrada y el final, y los sonidos.
4. **Las peleas del jugador en las expediciones** (T4.3, «Jugar») usan la misma pantalla.
5. **Al cerrar F4** (se apaga Beta): se borran `battle.ts` (antes, `BANDIT_TYPES` y `banditLook` a
   `art/`), `BossFightViejo.tsx`, `arenas.ts`, `bosses.ts` (lo viejo) y lo que solo usaban ellos.

## Cómo se rehace

Con `npm run build && npx vite preview --port 4191` en marcha (y `playwright` a mano en
`node_modules`):

1. `node docs/maquetas/combate-jefes-visor/captura.mjs <cap> 1280 760 4191` y lo mismo con
   `420 860`: los seis jefes en la arena de hoy (la pantalla y el DOM), la entrada y el final.
2. `node tools/textos/esbuild.mjs docs/maquetas/combate-jefes-visor/escena.ts escena34 <esc>`:
   las escenas del visor (`pos.json` dice dónde cae cada uno).
3. `node docs/maquetas/combate-jefes-visor/hacer.mjs <cap> <esc>`: `index.html` (el momento de
   cada escena, en `hacer.mjs`).
4. `node docs/maquetas/combate-jefes-visor/fotos.mjs <cap>`: los PNG.
