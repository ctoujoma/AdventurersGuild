# Cifras del combate (`npm run combate`)

7 de diciembre. Fase F0 del rework del combate (decisión CB15, [`propuesta-combate.md`](propuesta-combate.md)):
curvas de victoria **con el motor real**, para que cada PR de reglas enseñe el antes y el después.
Referencia en JSON: [`combate-cifras.json`](combate-cifras.json) (contra ella comparan los PR
siguientes).

**Motor v2 (T1.1, arreglos de reglas).** Las cifras de abajo y el JSON son ya las de la v2: IA justa
(tocar un crítico o cubrirse ya no apaga la IA), el temple de cada banda (el aguante del asalto baja
en rampa), los que despiertan acuden a los guardias de la cámara, el asalto por grados (repelido, se
llevaron algo, saqueo) y la muerte por sobredaño (CB5, tabla `bajas`). **Todo eso va detrás del
interruptor Beta** (`core/motor/beta.ts`): con Beta apagada se juega la v1, y sus cifras son las de
F0 (`npm run combate -- --motor 1`, iguales a las de la historia de git de este fichero). Lo que
cambia, en el PR de T1.1.

**Ficha de combate (T2.1, CB2).** Desde T2.1 las cifras v2 son las de la ficha nueva
(`core/ficha.ts`, `combatStats`): Fuerza, vida y golpe cuerpo a cuerpo; Destreza, ritmo, esquiva,
crítico e iniciativa; Mente, habilidades y curas; equipo por ranura y sus ventajas dentro del motor;
defensa que multiplica (`golpe × 20 / (20 + def)`) y un 5 % de fallos más la esquiva. También solo con
Beta. Los tríos se acercan (a nivel 5, del 19,6–32,0 de la v1 al 23,3–29,0) y el equipo cuenta (+4–6
puntos, antes +1–3); la rampa apenas se ensancha (4,6 → 5,0 a nivel 5): la recalibración hasta los
objetivos es T2.2. Lo que cambia, en el PR de T2.1.

**Recalibración (T2.2, unificación U3, U4 y U6).** Desde T2.2 las cifras v2 llevan los rasgos por
la tabla fija (Combate → golpe, Supervivencia → vida, Arcano → Mente, Trampas → crítico; también moral
y armería), afortunado/Suerte (salvan una vez por pelea de un golpe mortal), gafe (+3 % de fallos a su
grupo; Amparo lo anula), Bloqueo, Amparo y Alerta con un solo sentido, el arma con aptitud y más peso,
y coraza y escudo que frenan a pícaro, maga y explorador. Y la recalibración a F2: los jefes escalan
con un desplazamiento (`hpAdd`, `atkAdd`) y un **temple** por pelea (±27 %, como el de las bandas del
asalto), y la rampa pasa de 4–7 a 9–19 puntos (nivel 5: 5,0 → 13,3); en la pelea de referencia ningún
trío baja del 25 % ni pasa del 85 % (28–69 % a dificultad 22); el tablón «a su medida» da 56–60 % sin
tocar y «sabe» unos 14 puntos más (tabla `tablon`, nueva). Las bajas de jefe y asalto quedan como hoy
(`FIGHT_DEATH`, `RAID_FALL_DEATH` reajustadas); la expedición, con `EXP_FALL_DEATH` = 1,1. Sin Beta,
nada cambia. Lo que cambia, en el PR de T2.2.

**Enemigos en datos (T3.1, CB3).** Desde T3.1 cada enemigo es una ficha (`FoeDef`,
`src/data/enemigos.ts`) con movimientos del repertorio (`src/core/movimientos.ts`: golpe, tiro, carga,
barrido, conjuro, cura, invocar, barrera, veneno, agarre, huir con botín y furia), que avisan con su
intención (`FightUnit.intent`) antes de soltarlos. Los jefes llevan una fase a media vida y los
bandidos van por tipos (cabecilla, matón, arquero y ganzúa). Cada ficha está calibrada para pedir lo
mismo que antes (modo `fichas`, abajo), así que las curvas apenas se mueven: la pelea de referencia
(ahogado, dificultad 22, nivel 5, sin equipo, IA) pasa de 28–69 % a 36–67 % y la rampa media por
nivel de 9,1 / 13,3 / 18,8 a 9,2 / 13,8 / 19,3. «Sabe» rinde algo menos que antes contra los jefes
(cubrirse solo para los barridos, que ahora son menos): lo devuelven las respuestas de T3.2. Solo con
Beta; sin Beta, nada cambia.

**Clases en tres capas (T3.2, CB4, CB6, CB7, CB9).** Desde T3.2 cada clase tiene pasiva, ataque y
respuesta (`src/core/clases.ts`): Guerrero (Aguanta, Provocar, Interponerse), Pícaro (Esquiva,
Puñalada, Esquivar), Mago (Área, Bola de fuego, Escudo arcano), Clérigo (Cura, Curar, Purificar) y
Explorador (De lejos, Andanada, Tiro certero). Cada respuesta para las intenciones de su color; bien
puesta, rompe la intención, aturde al enemigo y deja un contragolpe crítico en el siguiente golpe del
héroe. Sin rombo de crítico ni «¡Cubríos!»; la IA responde a veces y tarde. Sin tocar, la pelea de
referencia (dificultad 22) pasa de 36–67 % a 39–69 % (media 51,6 → 51,3) y la rampa por nivel de
9,2 / 13,8 / 19,3 a 9,1 / 13,5 / 19,7; las bajas, iguales. «Sabe» (que ahora responde) gana a
dificultad 22 un 62,7 % de media (antes de T3.1, 59,6; con T3.1, 59,2), con mucha diferencia en los
grupos mixtos (G+C+M contra cada jefe: 77,5 → 87,5; P+M+C: 65,5 → 78,3) y menos en tres guerreros
(79,5 → 65,2: sin mago no hay respuesta al golpe a todos). Solo con Beta; sin Beta, nada cambia.

## Cómo se usa

```
npm run combate                              # todo, en tablas (~2 min)
npm run combate -- --rapido                  # la quinta parte de peleas (~25 s), para iterar
npm run combate -- --modo jefe,asalto        # auditoria, jefe, tablon, expedicion, asalto, ladron, encargo, bajas
npm run combate -- --tabla jefe-nv5 --filtro "sin equipo"
npm run combate -- --resumen                 # por tabla, dónde se gana el 50 % (como las de abajo)
npm run combate -- --md                      # en Markdown (para el PR)
npm run combate -- --json despues.json       # además, en JSON
npm run combate -- --motor 1                 # con la v1 (Beta apagada); sin la opción, el motor en uso
npm run combate -- --comparar docs/combate-cifras.json despues.json --umbral 3 --md
npm run combate -- --modo fichas             # la dificultad de cada ficha de enemigo (~30 s)
```

`npm run sim` y `npm run calib` juegan como Beta apagada (la v1, igual que antes de T1.1); con
`-- --beta`, con el combate nuevo.

**En cada PR de reglas:** `npm run combate -- --json despues.json` y pegar en la descripción la
salida de `--comparar docs/combate-cifras.json despues.json --md` (solo salen las filas que cambian
`--umbral` puntos o más, con `antes→después` y el punto del 50 %). Si el cambio se acepta, el PR
pone al día `docs/combate-cifras.json` (y este documento si cambia la lectura).
Compara siempre salidas con las mismas opciones (`--rapido` o no): con otro número de peleas avisa.

**Regenerar:** `npm run combate -- --json docs/combate-cifras.json` (las tablas de abajo, con
`--resumen --md` y `--md`). Determinista: semillas fijas, mismo resultado en cada máquina.

## Cómo se mide

- **Héroes:** `generateHero` de rango 1 con semilla fija por clase y puesto, subidos a nivel 1, 5 o 10
  como en el juego (un punto del atributo principal por nivel, hasta `ATTR_MAX`). La pelea k de cada
  punto usa los mismos héroes y la misma semilla en todos los puntos del eje (y antes y después de un
  cambio), así que las diferencias son del cambio, no de la suerte.
- **Con equipo:** en cada ranura, lo que más vale a su clase (`gearValueFor`) del catálogo: común
  hasta nivel 4, bueno hasta 9, raro a nivel 10. Sin armería.
- **Jugadores:** «IA» (sin tocar, `runCombat`); «sabe» (el `smart` de `tools/calib.ts`: se cubre,
  coge los críticos, cura a tiempo, provoca, bola con varios, puñalada y andanada en cuanto puede);
  «1 crítico» (toca el primer crítico y nada más: el fallo de la IA del §1.3). Desde T3.2, con el
  motor nuevo, «sabe» es el de `tools/jugador.ts` (responde a tiempo a cada intención que para,
  corta con la Puñalada, rompe barreras con la Bola, purifica y levanta) y «1 crítico» ya no toca
  nada (no hay rombo): da lo mismo que la IA. Solo en los jefes:
  expediciones y ladrón no se mandan, y el asalto se mide sin órdenes.
- **Columnas de cada curva:** `85 %`, `50 %` y `20 %` son dónde cruza la curva esa cifra
  (interpolada; `<x` o `>x` si no la cruza en la rejilla) y **rampa** = de 85 % a 20 %. Una rampa
  ancha es lo que pide el principio 2; con la v1 eran 3–8 puntos de dificultad (un escalón); desde
  T2.2, en los jefes, 9–19.
- **Modos:**

| Modo | Montaje (del juego) | Eje | Peleas por punto |
| --- | --- | --- | ---: |
| Jefe (`jefe-nv1/5/10`, `jefe-jefes`) | `foeUnits(jefe, dif, 3, temple)` como `missionCombat` (desde T2.2, el temple de cada pelea con `templeRoll`); los 35 tríos contra el ahogado y 3 tríos de referencia contra cada jefe | dificultad media de los desafíos (desde T2.2, rejilla más ancha: 3–30, 6–46, 12–56) | 100 |
| Tablón (`tablon`, `tablon-nv5`) | El jefe de arriba a la dificultad que el tablón pone «a su medida» (`homePower` del trío, 2 × veces × poder, como un encargo de tres desafíos); media de los 35 tríos y cada trío a nivel 5 | veces «a su medida» (`BOARD_TIERS`: 0,75 fácil, 1, 1,3 difícil) | 40 por trío / 100 |
| Expedición (`expedicion-nv1/5/10`, `expedicion-rumbos`) | `battleSetup` (el de verdad): enemigo del rumbo y suerte (`roll`) con la semilla de cada pelea; «camino» (normales), «grande» (`EXP_BOSS_MULT`), guardianes | lejanía (días) | 60 |
| Asalto (`asalto-aguante`, `asalto-caidos`) | `assaultSetup` + `simulate` en la taberna de `newGame` (día 20), G+P+M+C; 0/1/2 guardias en la puerta o en la cámara | fuerza de la banda | 40 |
| Ladrón (`ladron`) | `thiefDuel`, cada clase sola | rango (0 cobre … 4 leyenda) | 200 |
| Encargo (`encargo-nv1/5/10`) | Hoy no pelea el motor: la **tirada** (`estimate`, con equipo) de un encargo de tres de cada tipo (principal a la dificultad del eje, los otros dos a 0,55 y 0,45), media de los 6 tipos; probabilidad exacta, 40 grupos | dificultad principal | — |
| Auditoría (`auditoria-*`) | Las peleas exactas de la auditoría del 5 de diciembre (`tools/medir-combate.ts`), para comprobar | — | 300 / 40 / 60 |
| Fichas (`fichas`, desde T3.1) | Cada ficha de enemigo (`FOES`) donde pelea: los jefes con `foeUnits` (3 desafíos); los de las expediciones y los guardianes con `packUnits` (tantos como se dibujan, sin esbirros); esbirros y bandidos, de tres en tres. Contra los 3 tríos de referencia de nivel 5, sin equipo, IA; cada una, ahora y con su ficha «de antes» (el golpe y, los jefes y los de expedición, el golpe a todos). Solo con el motor nuevo | dificultad | 40 por trío |
| Bajas (`bajas`) | Las bajas esperadas con la regla de antes y con el sobredaño (CB5), en las mismas peleas: jefe (35 tríos en la rejilla de su nivel, la de antes de T2.2, v1 y v2), expedición (35 tríos, graves), asalto (rejilla de arriba, v1 y v2) | nivel | 30 / 10 / 20 |

Ruido: con 100 peleas, una cifra suelta baila unos ±10 puntos; el punto del 50 % es mucho más
estable (±0,5) y es lo que conviene mirar. Entre antes y después el ruido es menor (mismas peleas).

## Comprobación contra la auditoría (§1 de la propuesta)

Con la v1 (F0) las 14 cifras cuadran exactas (`--motor 1`). Con la v2 de T1.1, las de la IA sin
tocar seguían exactas y las del crítico y del asalto cambiaban a propósito; desde T2.1 (ficha de
combate) cambian todas a propósito, y desde T2.2 (recalibración) otra vez. Ojo: la auditoría subía
el atributo hasta **10** (no hasta `ATTR_MAX` = 15, como el juego); sus tablas (`auditoria-*`) lo
hacen igual para que salgan, y las demás usan el tope del juego.

| cifra | auditoría (v1) | v2 (T1.1) | v2 (T2.1) | v2 (T2.2) | por qué cambia |
| --- | ---: | ---: | ---: | ---: | --- |
| tres guerreros, ahogado dif 30 | 72 | 72 | 8 | 16 | T2.1: el guerrero ya no lo es todo (y dif 30 queda lejos de todos); T2.2: rampa ancha (dif 30 ya no es «nadie gana») |
| dos guerreros y un clérigo | 41 | 41 | 14 | 23 | ídem |
| sin dos guerreros (el mejor) | 1 | 1 | 2 | 8 | ídem |
| sin guerrero | 0 | 0 | 1 | 5 | ídem |
| bestia dif 18 | 96 | 96 | 89 | 35 | T2.1: ficha nueva (G+M de nivel 5); T2.2: rampa ancha (G+M gana 60 % a dif 14 y 0 % a 30) |
| bestia dif 20 | 53 | 53 | 40 | 27 | ídem |
| bestia dif 22 | 8 | 8 | 9 | 17 | ídem |
| bestia dif 20, tocando 1 crítico | 36 | 57 | 46 | 27 | IA justa (T1.1), ficha (T2.1) y rampa (T2.2) |
| asalto 36, sin guardias | 98 | 85 | 93 | 85 | temple de las bandas (T1.1); ficha (T2.1) |
| asalto 44, sin guardias | 18 | 33 | 35 | 38 | ídem; T2.2: ficha (rasgos, arma) |
| asalto 44, dos guardias | 100 | 63 | 65 | 55 | ídem |
| asalto 52, dos guardias | 3 | 30 | 35 | 25 | ídem |
| caídos, guardias en la puerta | 0.2 | 0.1 | 0 | 0.1 |  |
| caídos, guardias en la cámara | 2.1 | 0.2 | 0.1 | 0.1 | los que despiertan acuden a la cámara (T1.1) |

### Auditoría §1.2–1.3 · bestia (2 desafíos) contra G+M de nivel 5, sin equipo [auditoria-bestia; 300 peleas por punto]

| dificultad | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G+M · IA | 60 | 47 | 35 | 27 | 17 | 8 | 3 | 1 | 0 | <14 | 15.5 | 21.4 |  |
| G+M · 1 crítico | 61 | 48 | 35 | 27 | 18 | 9 | 4 | 1 | 0 | <14 | 15.7 | 21.6 |  |
| G+M · sabe | 74 | 59 | 49 | 37 | 24 | 19 | 11 | 5 | 2 | <14 | 17.8 | 23.6 |  |

## Tabla principal: los 35 tríos contra el ahogado, nivel 5

Dificultad (media de los 3 desafíos) a la que el trío gana la mitad de las veces; la rampa, de la
primera columna. G guerrero, P pícaro, M mago, C clérigo, E explorador.

|  | sin equipo · IA | sin equipo · sabe | con equipo · IA | con equipo · sabe | rampa (sin equipo · IA) |
| --- | ---: | ---: | ---: | ---: | ---: |
| G+G+G | 23.4 | 27.3 | 31.1 | 35.5 | 14.5 |
| G+G+P | 23.9 | 27.3 | 30.0 | 35.0 | 14.2 |
| G+G+M | 23.5 | 26.2 | 30.0 | 34.2 | 14.5 |
| G+G+C | 25.7 | 30.2 | 33.3 | 38.3 | 16.2 |
| G+G+E | 23.7 | 26.8 | 30.4 | 34.8 | 14.8 |
| G+P+P | 23.3 | 25.8 | 30.0 | 33.4 | 13.4 |
| G+P+M | 22.9 | 24.4 | 28.9 | 31.9 | 13.7 |
| G+P+C | 25.0 | 27.3 | 32.9 | 36.9 | 14.5 |
| G+P+E | 23.6 | 25.5 | 30.0 | 32.4 | 13.4 |
| G+M+M | 20.8 | 22.9 | 27.1 | 30.0 | 13.6 |
| G+M+C | 24.3 | 26.9 | 31.1 | 34.8 | 15.3 |
| G+M+E | 20.6 | 23.4 | 26.9 | 29.5 | 12.2 |
| G+C+C | 27.0 | 30.2 | 36.0 | 39.8 | 13.8 |
| G+C+E | 24.3 | 27.1 | 31.8 | 35.6 | 14.6 |
| G+E+E | 20.1 | 22.2 | 27.0 | 29.0 | 13.5 |
| P+P+P | 20.8 | 22.5 | 26.9 | 30.0 | 12.5 |
| P+P+M | 19.2 | 21.7 | 26.4 | 29.3 | 12.5 |
| P+P+C | 22.5 | 25.0 | 29.2 | 32.1 | 13.6 |
| P+P+E | 20.5 | 23.2 | 26.9 | 29.2 | 11.1 |
| P+M+M | 18.7 | 21.0 | 25.1 | 27.3 | 11.7 |
| P+M+C | 21.7 | 24.3 | 27.8 | 30.9 | 12.2 |
| P+M+E | 18.7 | 20.2 | 25.4 | 26.7 | 11.3 |
| P+C+C | 23.1 | 26.4 | 31.1 | 34.7 | 14.5 |
| P+C+E | 21.3 | 24.3 | 29.0 | 32.9 | 13.1 |
| P+E+E | 19.4 | 21.4 | 23.9 | 26.0 | 12.1 |
| M+M+M | 19.3 | 20.1 | 27.2 | 27.8 | 12.1 |
| M+M+C | 20.3 | 22.2 | 27.6 | 29.6 | 12.4 |
| M+M+E | 20.3 | 21.5 | 26.0 | 28.4 | 12.1 |
| M+C+C | 22.2 | 24.6 | 30.3 | 33.3 | 13.1 |
| M+C+E | 20.1 | 22.0 | 27.5 | 28.9 | 12.3 |
| M+E+E | 20.8 | 22.0 | 26.4 | 28.3 | 12.8 |
| C+C+C | 24.9 | 27.2 | 33.7 | 37.4 | 13.9 |
| C+C+E | 22.9 | 25.3 | 30.3 | 32.5 | 13.7 |
| C+E+E | 19.0 | 21.3 | 25.4 | 29.1 | 12.5 |
| E+E+E | 20.0 | 22.3 | 25.3 | 28.2 | 13.9 |

**Lectura (v2, T2.1):** todos los tríos entre 23,3 y 29,0 (con la v1, de 19,6 a 32,0: tres guerreros
arriba y tres magos abajo). Arriba, los que llevan clérigo y guerrero (G+C+C, G+G+C, C+C+C,
G+C+E, G+P+C; tres guerreros, 27,5); abajo, los que no tienen quien aguante ni cure (P+P+M, P+E+E,
P+M+M). El equipo suma 4–6 puntos (antes 1–3): arma, coraza y sus ventajas pegan y protegen de
verdad. Jugar bien («sabe»), 1–3,5 puntos. A dificultad 26 (la mediana gana el 32 %), el peor trío
gana el 10 % y el mejor el 93 % (con la v1, a dificultad 22, del 1 al 100 %). La rampa sigue estrecha
(3–7 puntos, media 5,0): la ensancha T2.2.

**Lectura (v2, T2.2):** la rampa se ensancha de verdad: de 85 % a 20 % en 11–16 puntos (media 13,3;
antes 5,0), porque el jefe escala con desplazamiento y un temple por pelea. El punto del 50 % baja
(media 25,5 → 21,9: cada trío gana algo menos en el centro y bastante más lejos de él) y los tríos se
abren algo (18,7–27,0): arriba G+C+C, G+G+C y C+C+C (clérigo y vida: la tabla da 3 de vida por punto
de Supervivencia); abajo P+M+M, P+M+E y P+P+M. Pero a una dificultad dada están mucho más juntos que
antes: a dificultad 22 (la mediana gana el 48 %) el peor trío gana el 28 % y el mejor el 69 % (T2.1, a
26: del 10 al 93 %; v1, a 22: del 1 al 100 %). El equipo suma unos 7 puntos (21,9 → 28,8; con la curva
más plana es lo mismo en fuerza que los 4–6 de T2.1) y «sabe», 0,8–4,5 (media 2,4; menos los
magos, que ya tiran bien sus hechizos). Nivel 1 y 10: rampa media 9,1 y 18,8 (antes 3,8 y 6,6).

## Fichas de enemigo (T3.1)

Un enemigo nuevo se calibra solo: se escribe su ficha y `npm run combate -- --modo fichas` da dónde
gana la mitad de las veces el trío de referencia (**ahora**) frente a la misma pelea con la ficha de
antes de T3.1 (**antes**), y el **ajuste**: lo que multiplicar su `vida` y su `golpe` para que pida
lo mismo que antes (menos de 1, la ficha es más difícil). Así se calibraron todas (|Δ| ≤ 0,5 salvo
las bandas). Los bandidos se calibran en el asalto (tablas `asalto-*`), que es donde pelean: de tres en
tres en la arena salen más duros (el matón y el arquero), y las bandas de las expediciones
(contrabandistas, saqueadores) lo compensan con su `vida` y su `golpe`.

| ficha | dónde | antes | ahora | Δ | ajuste |
| --- | ---: | ---: | ---: | ---: | ---: |
| bestia | jefe | 22.5 | 22.3 | -0.2 | 0.99 |
| ahogado | jefe | 21.5 | 21.5 | 0.0 | 1.00 |
| sierpe | jefe | 22.5 | 22.7 | 0.2 | 1.01 |
| jabali | jefe | 22.5 | 22.2 | -0.3 | 0.99 |
| reina | jefe | 16.6 | 17.0 | 0.4 | 1.01 |
| dragona | jefe | 22.5 | 22.6 | 0.1 | 1.00 |
| lobos | expedición · bosque | 28.6 | 28.6 | 0.0 | 1.00 |
| jabali_monte | expedición · bosque | 29.6 | 30.0 | 0.4 | 1.01 |
| oso | expedición · bosque | 29.6 | 29.8 | 0.2 | 1.01 |
| lobo_enorme | expedición · bosque | 29.6 | 29.5 | -0.1 | 1.00 |
| trol | expedición · bosque | 29.6 | 29.7 | 0.1 | 1.00 |
| viejo_colmillo | guardián · bosque | 29.6 | 30.0 | 0.4 | 1.01 |
| viejo_jabali | guardián · bosque | 29.6 | 30.0 | 0.4 | 1.01 |
| lobos_grises | expedición · sierra | 28.6 | 28.6 | 0.0 | 1.00 |
| trasgos | expedición · sierra | 28.6 | 28.2 | -0.4 | 0.99 |
| oso_pardo | expedición · sierra | 29.6 | 29.8 | 0.2 | 1.01 |
| gigante | expedición · sierra | 29.6 | 30.1 | 0.5 | 1.02 |
| sierpe_blanca | guardián · sierra | 29.6 | 30.0 | 0.4 | 1.01 |
| sanguijuelas | expedición · marismas | 28.6 | 28.3 | -0.3 | 0.99 |
| ahogado_suelto | expedición · marismas | 29.6 | 29.8 | 0.2 | 1.01 |
| contrabandistas | expedición · marismas | 28.6 | 28.7 | 0.1 | 1.00 |
| culebra | expedición · marismas | 29.6 | 29.8 | 0.2 | 1.01 |
| ahogado_gigante | expedición · marismas | 29.6 | 29.6 | 0.0 | 1.00 |
| trol_pantano | expedición · marismas | 29.6 | 29.7 | 0.1 | 1.00 |
| reina_juncal | guardián · marismas | 29.6 | 29.8 | 0.2 | 1.01 |
| rey_ahogado | guardián · marismas | 29.6 | 29.6 | 0.0 | 1.00 |
| esqueletos | expedición · ruinas | 28.6 | 28.5 | -0.1 | 1.00 |
| saqueadores | expedición · ruinas | 28.6 | 29.2 | 0.6 | 1.02 |
| ratas | expedición · ruinas | 28.6 | 28.5 | -0.1 | 1.00 |
| golem | expedición · ruinas | 29.6 | 29.7 | 0.1 | 1.00 |
| dragona_ceniza | guardián · ruinas | 29.6 | 29.7 | 0.1 | 1.00 |
| esbirro_lobo | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_lobo_gris | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_jabato | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_trasgo | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_sanguijuela | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_ahogado | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| esbirro_esqueleto | esbirro · tres | 31.6 | 31.6 | 0.0 | 1.00 |
| maton | bandido · tres | 31.6 | 28.3 | -3.3 | 0.90 |
| arquero | bandido · tres | 31.6 | 27.0 | -4.6 | 0.86 |
| ganzua | bandido · tres | 31.6 | 33.3 | 1.7 | 1.05 |
| cabecilla | bandido · tres | 25.7 | 24.8 | -0.9 | 0.97 |

## Cada jefe (nivel 5, sin equipo)

Bestia, sierpe, jabalí y dragona dan lo mismo: hoy pelean igual (solo cambian los esbirros: el
ahogado 2, la reina 3). Con la v2, «1 crítico» da lo mismo o algo más que la IA (antes, 0,5–1,5
puntos menos). Con la ficha (T2.1), los tres tríos de referencia quedan a 3 puntos (antes a 11); con
T2.2, a 4–5 (P+M+C sin quien aguante pierde algo más) y la reina, con tres esbirros, queda 6 puntos por
debajo de la bestia (el temple también va a los esbirros).

## Tablón: el jefe «a su medida» (T2.2)

Lo que ve el jugador: el tablón pone los encargos «a su medida» con `homePower` (media de 4
habilidades de los 4 mejores héroes de la casa) y `BOARD_TIERS` (0,75 fácil, 1, 1,3 difícil). Aquí, el
ahogado a dificultad 2 × veces × `homePower` del trío, sin tocar y jugando bien, con y sin equipo
(media de los 35 tríos; % de victorias):

| veces «a su medida» (0,75 fácil · 1 a su medida · 1,3 difícil) | 0.6 | 0.75 | 0.9 | 1 | 1.15 | 1.3 | 1.5 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| nv1 · sin equipo · IA | 89 | 79 | 68 | 60 | 48 | 39 | 27 | 0.7 | 1.1 | >1.5 |  |
| nv1 · sin equipo · sabe | 95 | 89 | 79 | 73 | 62 | 51 | 38 | 0.8 | 1.3 | >1.5 |  |
| nv1 · con equipo · IA | 100 | 98 | 94 | 91 | 83 | 74 | 63 | 1.1 | >1.5 | >1.5 |  |
| nv1 · con equipo · sabe | 100 | 100 | 98 | 95 | 91 | 85 | 74 | 1.3 | >1.5 | >1.5 |  |
| nv5 · sin equipo · IA | 97 | 86 | 69 | 56 | 39 | 27 | 15 | 0.8 | 1.1 | 1.4 | 0.6 |
| nv5 · sin equipo · sabe | 99 | 93 | 82 | 70 | 53 | 38 | 23 | 0.9 | 1.2 | >1.5 |  |
| nv5 · con equipo · IA | 100 | 99 | 95 | 88 | 75 | 60 | 42 | 1.0 | 1.4 | >1.5 |  |
| nv5 · con equipo · sabe | 100 | 100 | 98 | 95 | 85 | 73 | 55 | 1.1 | >1.5 | >1.5 |  |
| nv10 · sin equipo · IA | 99 | 91 | 73 | 57 | 38 | 24 | 10 | 0.8 | 1.1 | 1.4 | 0.6 |
| nv10 · sin equipo · sabe | 100 | 96 | 84 | 71 | 52 | 34 | 18 | 0.9 | 1.2 | 1.5 | 0.6 |
| nv10 · con equipo · IA | 100 | 100 | 96 | 92 | 76 | 61 | 41 | 1.1 | 1.4 | >1.5 |  |
| nv10 · con equipo · sabe | 100 | 100 | 99 | 96 | 87 | 73 | 53 | 1.2 | >1.5 | >1.5 |  |

«A su medida» sin equipo y sin tocar: 56–60 % (objetivo F2, 50–60 %); «sabe», 13–14 puntos más; fácil
79–91 % y difícil 24–39 %. Con equipo, unos 30 puntos más (88–92 % a su medida): `homePower` no mira
el equipo. Por trío (nivel 5, sin equipo, IA), «a su medida» va del 27 % (P+M+E) al 88 % (G+C+C):
`homePower` cuenta las cuatro habilidades por igual y la pelea no (ver «Para preguntar» del PR de T2.2).

| veces «a su medida» | 0.6 | 0.75 | 0.9 | 1 | 1.15 | 1.3 | 1.5 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G+G+G | 100 | 98 | 86 | 70 | 51 | 38 | 26 | 0.9 | 1.2 | >1.5 |  |
| G+G+P | 100 | 91 | 72 | 60 | 44 | 28 | 16 | 0.8 | 1.1 | 1.4 | 0.6 |
| G+G+M | 100 | 94 | 77 | 60 | 46 | 33 | 20 | 0.8 | 1.1 | >1.5 |  |
| G+G+C | 100 | 100 | 93 | 84 | 62 | 46 | 34 | 1.0 | 1.3 | >1.5 |  |
| G+G+E | 100 | 91 | 83 | 65 | 47 | 29 | 17 | 0.9 | 1.1 | 1.4 | 0.5 |
| G+P+P | 96 | 86 | 65 | 50 | 38 | 25 | 10 | 0.8 | 1.0 | 1.4 | 0.6 |
| G+P+M | 98 | 81 | 58 | 48 | 34 | 20 | 11 | 0.7 | 1.0 | 1.3 | 0.6 |
| G+P+C | 100 | 99 | 88 | 76 | 54 | 34 | 21 | 0.9 | 1.2 | >1.5 |  |
| G+P+E | 97 | 83 | 66 | 51 | 38 | 27 | 13 | 0.7 | 1.0 | 1.4 | 0.7 |
| G+M+M | 93 | 80 | 59 | 48 | 32 | 21 | 9 | 0.7 | 1.0 | 1.3 | 0.6 |
| G+M+C | 100 | 96 | 82 | 68 | 47 | 31 | 24 | 0.9 | 1.1 | >1.5 |  |
| G+M+E | 95 | 81 | 56 | 44 | 32 | 21 | 8 | 0.7 | 0.9 | 1.3 | 0.6 |
| G+C+C | 100 | 99 | 97 | 88 | 74 | 54 | 32 | 1.0 | 1.3 | >1.5 |  |
| G+C+E | 100 | 99 | 84 | 65 | 44 | 39 | 20 | 0.9 | 1.1 | >1.5 |  |
| G+E+E | 95 | 76 | 59 | 48 | 34 | 14 | 7 | 0.7 | 1.0 | 1.3 | 0.6 |
| P+P+P | 91 | 70 | 51 | 43 | 19 | 9 | 3 | 0.6 | 0.9 | 1.1 | 0.5 |
| P+P+M | 87 | 65 | 42 | 31 | 18 | 7 | 2 | 0.6 | 0.8 | 1.1 | 0.5 |
| P+P+C | 97 | 82 | 56 | 47 | 36 | 25 | 10 | 0.7 | 1.0 | 1.4 | 0.7 |
| P+P+E | 91 | 73 | 53 | 36 | 25 | 14 | 3 | 0.7 | 0.9 | 1.2 | 0.5 |
| P+M+M | 85 | 59 | 39 | 32 | 20 | 7 | 2 | 0.6 | 0.8 | 1.1 | 0.5 |
| P+M+C | 94 | 82 | 62 | 47 | 32 | 21 | 13 | 0.7 | 1.0 | 1.3 | 0.6 |
| P+M+E | 84 | 62 | 42 | 27 | 23 | 10 | 4 | <0.6 | 0.8 | 1.2 |  |
| P+C+C | 99 | 96 | 78 | 64 | 47 | 33 | 20 | 0.8 | 1.1 | >1.5 |  |
| P+C+E | 98 | 80 | 62 | 54 | 34 | 23 | 12 | 0.7 | 1.0 | 1.4 | 0.7 |
| P+E+E | 83 | 70 | 45 | 32 | 19 | 11 | 0 | <0.6 | 0.9 | 1.1 |  |
| M+M+M | 94 | 67 | 51 | 40 | 26 | 18 | 5 | 0.7 | 0.9 | 1.3 | 0.6 |
| M+M+C | 96 | 80 | 59 | 46 | 27 | 15 | 8 | 0.7 | 1.0 | 1.2 | 0.5 |
| M+M+E | 95 | 76 | 47 | 39 | 28 | 15 | 5 | 0.7 | 0.9 | 1.2 | 0.5 |
| M+C+C | 100 | 94 | 80 | 64 | 47 | 24 | 17 | 0.8 | 1.1 | 1.4 | 0.6 |
| M+C+E | 98 | 83 | 58 | 45 | 33 | 19 | 9 | 0.7 | 1.0 | 1.3 | 0.6 |
| M+E+E | 92 | 75 | 56 | 42 | 28 | 12 | 5 | 0.7 | 0.9 | 1.2 | 0.5 |
| C+C+C | 100 | 98 | 93 | 79 | 60 | 49 | 31 | 1.0 | 1.3 | >1.5 |  |
| C+C+E | 99 | 96 | 77 | 68 | 48 | 37 | 18 | 0.8 | 1.1 | 1.5 | 0.7 |
| C+E+E | 90 | 74 | 58 | 44 | 29 | 15 | 6 | 0.6 | 1.0 | 1.2 | 0.6 |
| E+E+E | 95 | 72 | 60 | 41 | 25 | 17 | 5 | 0.7 | 1.0 | 1.2 | 0.5 |


|  | G+G+G · IA | G+G+G · 1 crítico | G+G+G · sabe | G+C+M · IA | G+C+M · 1 crítico | G+C+M · sabe | P+M+C · IA | P+M+C · 1 crítico | P+M+C · sabe | rampa (G+G+G · IA) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bestia | 26.5 | 26.5 | 31.0 | 27.3 | 27.5 | 31.4 | 22.6 | 22.8 | 26.9 | 15.7 |
| ahogado | 23.4 | 23.6 | 27.3 | 23.6 | 23.7 | 27.1 | 21.7 | 21.6 | 24.3 | 14.5 |
| sierpe | 26.5 | 26.5 | 31.0 | 27.3 | 27.5 | 31.4 | 22.6 | 22.8 | 26.9 | 15.7 |
| jabali | 26.5 | 26.5 | 31.0 | 27.3 | 27.5 | 31.4 | 22.6 | 22.8 | 26.9 | 15.7 |
| reina | 20.8 | 21.0 | 23.1 | 20.1 | 20.0 | 22.4 | 17.4 | 17.5 | 19.8 | 12.3 |
| dragona | 26.5 | 26.5 | 31.0 | 27.3 | 27.5 | 31.4 | 22.6 | 22.8 | 26.9 | 15.7 |

## Expedición

Peleas del camino (rumbos mezclados), nivel 5: lejanía a la que se gana la mitad.

|  | sin equipo | con equipo | rampa (sin equipo) |
| --- | ---: | ---: | ---: |
| G+G+G | 5.6 | 7.4 | 3.8 |
| G+G+P | 5.3 | 7.5 | 3.0 |
| G+G+M | 5.6 | 7.4 | 3.5 |
| G+G+C | 5.9 | 8.0 | 3.8 |
| G+G+E | 6.0 | 7.8 | 3.3 |
| G+P+P | 5.2 | 6.9 | 3.2 |
| G+P+M | 5.1 | 6.8 | 3.2 |
| G+P+C | 5.9 | 7.6 | 3.0 |
| G+P+E | 5.5 | 7.1 | 3.7 |
| G+M+M | 5.3 | 7.0 | 3.3 |
| G+M+C | 6.0 | 7.6 | 3.5 |
| G+M+E | 5.5 | 7.2 | 3.7 |
| G+C+C | 6.0 | 8.2 | 3.6 |
| G+C+E | 5.9 | 7.8 | 3.7 |
| G+E+E | 5.5 | 7.2 | 3.3 |
| P+P+P | 4.6 | 6.2 | 3.1 |
| P+P+M | 4.5 | 6.1 | 3.3 |
| P+P+C | 4.9 | 6.8 | 3.3 |
| P+P+E | 5.0 | 6.7 | 3.5 |
| P+M+M | 4.8 | 6.0 | 2.9 |
| P+M+C | 5.2 | 7.1 | 3.9 |
| P+M+E | 4.9 | 6.5 | 3.3 |
| P+C+C | 5.5 | 7.6 | 3.3 |
| P+C+E | 5.2 | 6.9 | 3.6 |
| P+E+E | 4.9 | 6.7 | 3.5 |
| M+M+M | 4.6 | 6.4 | 2.8 |
| M+M+C | 5.0 | 6.9 | 3.3 |
| M+M+E | 5.1 | 6.8 | 3.2 |
| M+C+C | 5.4 | 7.3 | 3.1 |
| M+C+E | 5.3 | 7.2 | 3.1 |
| M+E+E | 4.9 | 6.5 | 3.4 |
| C+C+C | 5.6 | 8.3 | 3.4 |
| C+C+E | 5.8 | 7.6 | 3.6 |
| C+E+E | 5.7 | 6.9 | 3.3 |
| E+E+E | 5.2 | 6.6 | 3.1 |

Por rumbo y pelea (nivel 5, sin equipo). Los guardianes salen desde el día 4 y un trío de nivel 5
ya pierde más de la mitad desde el día 1–3: hoy son casi imposibles con tres héroes de nivel 5
(con cuatro cambia la escala del enemigo, `EXP_GROUP`; no está medido). Con T2.2 la expedición queda
casi donde estaba (nivel 5 sin equipo, media 5,5 → 5,3 días; con equipo 7,0 → 7,1): su escala no se
ha tocado salvo un 2 % (`packHp`, `packAtk`) para compensar los rasgos y el arma.

|  | camino · G+G+G | camino · G+C+M | camino · P+M+C | grande · G+G+G | grande · G+C+M | grande · P+M+C | guardián · G+G+G | guardián · G+C+M | guardián · P+M+C | guardián 2 · G+G+G | guardián 2 · G+C+M | guardián 2 · P+M+C | rampa (camino · G+G+G) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bosque | 6.3 | 5.9 | 5.6 | 3.5 | 3.4 | 2.8 | 1.6 | 1.7 | 1.1 | <1 | 1.2 | <1 | 4.4 |
| sierra | 5.7 | 6.1 | 5.1 | 3.8 | 3.8 | 2.9 | 1.6 | 1.8 | 1.3 |  |  |  | 4.3 |
| marismas | 6.1 | 6.2 | 5.5 | 3.3 | 3.1 | 2.7 | 1.7 | 2.1 | 1.3 | <1 | <1 | <1 | 3.9 |
| ruinas | 5.2 | 5.5 | 4.7 | 3.3 | 3.4 | 2.8 | 1.4 | 1.6 | 1.1 |  |  |  | 4.1 |

## Asalto

### Asalto · G+P+M+C en la taberna de una partida nueva: aguanta (repelido: no se llevan nada, %), según guardias [asalto-aguante; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 88 | 53 | 35 | 20 | 10 | 3 | 3 | 3 | 3 | 0 | 36.3 | 40.7 | 48.0 | 11.7 |
| 1 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 58 | 45 | 33 | 10 | 0 | 10 | 5 | 3 | 0 | 37.3 | 42.5 | 50.3 | 13.0 |
| 2 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 90 | 58 | 50 | 33 | 23 | 5 | 5 | 20 | 0 | 40.6 | 48.0 | 56.7 | 16.1 |
| 1 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 98 | 98 | 73 | 58 | 40 | 25 | 13 | 15 | 10 | 5 | 8 | 38.1 | 45.8 | 53.7 | 15.6 |
| 2 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 73 | 55 | 43 | 28 | 13 | 20 | 28 | 13 | 41.8 | 49.7 | 58.1 | 16.3 |
| 0 en la puerta · nv1 · sin equipo | 100 | 100 | 93 | 85 | 63 | 20 | 13 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 24.0 | 29.2 | 32.0 | 8.0 |
| 2 en la puerta · nv1 · sin equipo | 100 | 100 | 100 | 100 | 88 | 55 | 40 | 25 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 28.4 | 33.3 | 40.9 | 12.5 |
| 0 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 98 | 75 | 53 | 33 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30.3 | 36.6 | 41.9 | 11.6 |
| 2 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 90 | 48 | 28 | 23 | 13 | 3 | 0 | 0 | 0 | 0 | 36.5 | 39.8 | 49.2 | 12.7 |
| 0 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 83 | 68 | 30 | 40 | 23 | 30 | 10 | 13 | 43.3 | 49.9 | 66.0 | 22.7 |
| 2 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 88 | 78 | 60 | 53 | 38 | 58 | 35 | 49.2 | 60.8 | >72 |  |
| 0 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 88 | 73 | 68 | 65 | 70 | 48 | 43 | 48.8 | 67.6 | >72 |  |
| 2 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 88 | 95 | 75 | 90 | 75 | 62.0 | >72 | >72 |  |
| 0 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 100 | 98 | 98 | 100 | 95 | >72 | >72 | >72 |  |
| 2 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | >72 | >72 | >72 |  |

### Asalto · G+P+M+C en la taberna de una partida nueva: héroes en el suelo (media de 4) [asalto-caidos; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.1 | 0.4 | 1.2 | 2.2 | 2.9 | 3.6 | 3.7 | 3.9 | 4 | 4 | 4 | 4 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.3 | 0.4 | 1 | 2.2 | 2.6 | 3.1 | 3.8 | 4 | 3.8 | 3.9 | 4 | 4 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0.2 | 0.3 | 1 | 2 | 2.4 | 3.1 | 3.4 | 3.8 | 3.9 | 3.5 | 4 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.2 | 0.5 | 0.7 | 1.6 | 2.3 | 2.6 | 3.3 | 3.6 | 3.6 | 3.7 | 3.9 | 3.8 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0.3 | 0.2 | 0.6 | 1.7 | 2.1 | 2.6 | 3.1 | 3.7 | 3.4 | 3.1 | 3.7 |
| 0 en la puerta · nv1 · sin equipo | 0.1 | 0.2 | 0.6 | 1.3 | 2.1 | 3.5 | 3.6 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0.1 | 0.1 | 0.3 | 1.1 | 2.2 | 2.7 | 3.4 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 0.1 | 0.1 | 0.5 | 1.5 | 2.3 | 3 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 0.2 | 0.4 | 1 | 2.4 | 3.2 | 3.5 | 3.7 | 4 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0.1 | 0.1 | 0.1 | 0.9 | 1.2 | 2.1 | 2.9 | 2.9 | 3.4 | 3.1 | 3.7 | 3.6 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0 | 0.2 | 0.6 | 1.1 | 1.6 | 2.3 | 2.5 | 2.8 | 2.3 | 3 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.2 | 0.4 | 0.7 | 1.5 | 1.8 | 1.8 | 1.6 | 2.4 | 2.7 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.1 | 0.2 | 0.5 | 1 | 0.6 | 1.5 | 0.9 | 1.5 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.2 | 0.2 | 0.3 | 0.3 | 0.4 | 0.5 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0 | 0.1 | 0.1 | 0.1 | 0.1 |

### Asalto · G+P+M+C en la taberna de una partida nueva: se llevaron algo (%) [asalto-algo; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 0 en la puerta · nv1 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### Asalto · G+P+M+C en la taberna de una partida nueva: saqueo (%) [asalto-saqueo; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 48 | 65 | 80 | 90 | 98 | 98 | 98 | 98 | 100 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 43 | 55 | 68 | 90 | 100 | 90 | 95 | 98 | 100 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 43 | 50 | 68 | 78 | 95 | 95 | 80 | 100 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 3 | 3 | 28 | 43 | 60 | 75 | 88 | 85 | 90 | 95 | 93 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 28 | 45 | 58 | 73 | 88 | 80 | 73 | 88 |
| 0 en la puerta · nv1 · sin equipo | 0 | 0 | 8 | 15 | 38 | 80 | 88 | 95 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0 | 0 | 0 | 13 | 45 | 60 | 75 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 3 | 25 | 48 | 68 | 95 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 53 | 73 | 78 | 88 | 98 | 100 | 100 | 100 | 100 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 18 | 33 | 70 | 60 | 78 | 70 | 90 | 88 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 13 | 23 | 40 | 48 | 63 | 43 | 65 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 28 | 33 | 35 | 30 | 53 | 58 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 13 | 5 | 25 | 10 | 25 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 3 | 3 | 0 | 5 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Lectura (v2):** «aguanta» es ahora **repelido** (no sale nadie de la cámara con lo suyo). Con el
temple de cada banda (`BANDIT_SPREAD`) la curva baja en rampa: de 85 % a 20 % en 9–18 puntos de
fuerza (antes 3–8), con el punto del 50 % casi donde estaba (sin guardias, 39,5 → 41,3; con dos,
47,6 → 47,5). Una banda de mitad de partida (fuerza ~28) se sigue aguantando siempre a nivel 5. Los
guardias en la cámara ya no son peores que en la puerta: los que despiertan acuden a su lado (dos en
la cámara: 50 % a fuerza 49,2 y 0,1 caídos a fuerza 28; antes, 36,9 y 2,1). Con la ficha (T2.1)
casi igual sin equipo (sin guardias, 41,3 → 41,8; dos en la puerta, 47,5 → 48,8); con equipo se
aguanta bastante más (nv5, dos en la puerta: 49,8 → 62,3), porque coraza y ventajas protegen. Con
T2.2, casi igual (sin guardias 41,8 → 40,7; dos en la puerta 48,8 → 48,0; con equipo 62,3 → 60,8);
quien lleva Alerta despierta en cuanto entra la banda.

## Bajas (CB5, muerte por sobredaño)

### Bajas esperadas por cada 1.000 peleas (CB5): regla de antes y sobredaño en las mismas peleas, IA, sin equipo [bajas; 30 peleas por punto]

| nivel | 1 | 5 | 10 |
| --- | ---: | ---: | ---: |
| jefe · v1 · regla de antes | 599.8 | 666.7 | 585.5 |
| jefe · v2 · regla de antes | 807.5 | 757.6 | 561.8 |
| jefe · v2 · sobredaño | 637.2 | 661.9 | 541.9 |
| expedición (cada 1.000 peleas con los héroes graves) · v1 · regla de antes | 899.4 | 886.3 | 828.7 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · regla de antes | 898.7 | 881.8 | 808.8 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · sobredaño | 2386.4 | 2075.9 | 1706.4 |
| asalto · v1 · regla de antes | 31.1 | 23.9 | 13.7 |
| asalto · v2 · regla de antes | 27.5 | 18.8 | 5.5 |
| asalto · v2 · sobredaño | 41.4 | 22.4 | 5.1 |

Por cada 1.000 peleas, la suma de las probabilidades de baja (sin el clérigo ni el cobarde, que son
iguales con las dos reglas). «Regla de antes»: en el jefe, `CASUALTY` por el resultado (peligro 3,
el de todas las historias); en la expedición, `EXP_DOWN_DEATH` a quien cae al suelo; en el asalto,
`RAID_DEATH` a cada caído. «Sobredaño»: la del sitio (`FIGHT_DEATH`, `EXP_FALL_DEATH`,
`RAID_FALL_DEATH`) por `overFactor` (cada 15 % de su vida por debajo de 0, una vez; hasta 4). En las
mismas peleas, la suma de los tres niveles sale igual (jefe 1.852 → 1.844; expedición 2.614 → 2.611;
asalto 55,5 → 54,3); por nivel, el sobredaño castiga más a quien pelea por encima de lo suyo (nivel 1
contra la rejilla de la expedición) y menos a quien va sobrado. Con la v1 (Beta apagada, su copia
congelada del asalto) el asalto da 68,7 (31,1 / 23,9 / 13,7): con la v2 hay menos bajas porque caen
menos (guardias de la cámara), no por la regla.
La expedición se mide con los héroes ya graves (15 %), que es como se cae al suelo en el viaje.
**Con la ficha (T2.1)** las filas v2 cambian (otras peleas: los héroes y la defensa se cuentan de
otra manera) y con el sobredaño hay algo menos de bajas que con la v1: jefe 1.852 → 1.678 (−9 %),
expedición 2.614 → 2.331 (−11 %), asalto 68,7 → 47,7. Igualarlas (`FIGHT_DEATH`,
`RAID_FALL_DEATH`) queda para la recalibración (T2.2). La expedición ya no se iguala aquí, sino con la
partida (T1.1b, abajo): en esta rejilla da ahora 4.454 (1.882,5 / 1.472,2 / 1.098,9).
**Con la recalibración (T2.2)** se igualan: `FIGHT_DEATH` pasa de [0; 0,037; 0,52; 0,67] a
[0; 0,025; 0,355; 0,457] y `RAID_FALL_DEATH` de 0,027 a 0,033. Jefe 1.852 (v1) → 1.841 (v2, sobredaño;
637 / 662 / 542: algo más a nivel 1 y algo menos a nivel 10); asalto 68,7 → 68,9 (41 / 22 / 5). La
fila «v2 · regla de antes» del jefe sube (2.127) porque en esta rejilla, la de antes de T2.2, ahora se
pierde más a menudo (el 50 % ha bajado y la rampa es ancha). La expedición, con `EXP_FALL_DEATH` = 1,1
(igualada con la partida, abajo), da aquí 6.169.

**Expedición, con la partida (T1.1b).** Con `EXP_FALL_DEATH` = 0,347 (igualada en esta rejilla), en
partida real morían unas tres veces menos: los grupos van a lejanías de su nivel y el sobredaño es
pequeño (mediana ~2–4 % de la vida). El usuario fijó la referencia en `npm run sim` y el objetivo en
**entre la mitad y dos tercios** de las muertes de hoy: `EXP_FALL_DEATH` = 0,8 (la forma de la curva
no cambia; con sobredaño ≥ 19 %, muerte segura). Por eso aquí la expedición da más que con la regla de
antes. Muertos en expedición cada 100 héroes (1.000 partidas por estrategia; con 300 el recuento es de
10–30 muertos y baila mucho):

| estrategia | hoy (sin Beta) | Beta, 0,347 | Beta, 0,8 | % de hoy | **T2.2, 1,1** | % de hoy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| temeraria | 0,88 | 0,3 | 0,56 | 64 % | 0,82 (42 de 5.106) | 93 % |
| normal | 1,10 | 0,3 | 0,62 | 56 % | 0,51 (41 de 8.008) | 46 % |
| cauta | 0,58 | 0,2 | 0,36 | 62 % | 0,33 (37 de 11.230) | 57 % |
| las tres | | | | | 0,49 (120 de 24.344) | 61 % |

Las columnas 0,347 y 0,8, medidas antes de la ficha (T2.1). Con la ficha, en 300 partidas
(`npm run sim -- --beta`, frente a `npm run sim`): temeraria 1,30 → 0,67 (52 %), normal 1,25 → 0,74
(59 %), cauta 0,56 → 0,44 (78 %; 15 muertos frente a 19), sin contratar 2,28 → 1,27 (4 frente a 7).
**T2.2:** con la suerte, el Bloqueo y los rasgos caen menos, así que sube de 0,8 a 1,1 (con
sobredaño ≥ 14 %, muerte segura): juntando las tres estrategias, el 61 % de las muertes de hoy (el
«hoy» de cada una, pesado con los héroes de T2.2). Por estrategia bailan: con ~40 muertos cada una,
el recuento tiene ±15 %. Los que caen por un suceso del viaje (sin golpe que medir) siguen con
`EXP_DOWN_DEATH` hasta F4.

## Ladrón

Rango al que se le pilla la mitad de las veces (`>4`: siempre, incluso en leyenda). Desde nivel 5,
cualquier héroe le pilla casi siempre.

|  | nv1 · sin equipo | nv1 · con equipo | nv5 · sin equipo | nv5 · con equipo | nv10 · sin equipo | nv10 · con equipo | rampa (nv1 · sin equipo) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G | 3.1 | >4 | >4 | >4 | >4 | >4 |  |
| P | 1.7 | 2.4 | >4 | >4 | >4 | >4 | 2.1 |
| M | 2.7 | 2.6 | >4 | >4 | >4 | >4 | 2.0 |
| C | 2.5 | 3.4 | >4 | >4 | >4 | >4 | 2.0 |
| E | 3.2 | 3.6 | >4 | >4 | >4 | >4 |  |

## Encargo (la tirada de hoy)

Hueco preparado para F4 (cuando los encargos peleen con el motor, esta tabla pasará a peleas). La
tirada tiene techo: cada desafío como mucho 95 %, así que un encargo de tres nunca pasa del 86 %
(por eso no hay rampa del 85 %). Dificultad principal al 50 %, nivel 5:

|  | sin equipo | con equipo | rampa (sin equipo) |
| --- | ---: | ---: | ---: |
| G+G+G | 24.5 | 25.9 |  |
| G+G+P | 28.6 | 30.7 |  |
| G+G+M | 29.1 | 33.0 |  |
| G+G+C | 28.0 | 33.5 |  |
| G+G+E | 25.5 | 26.8 |  |
| G+P+P | 30.7 | 33.0 |  |
| G+P+M | 31.9 | 36.0 |  |
| G+P+C | 30.5 | 35.3 |  |
| G+P+E | 30.0 | 31.9 |  |
| G+M+M | 31.1 | 35.1 |  |
| G+M+C | 29.6 | 34.6 |  |
| G+M+E | 30.7 | 35.8 |  |
| G+C+C | 28.9 | 34.1 |  |
| G+C+E | 29.9 | 35.7 |  |
| G+E+E | 27.2 | 28.8 |  |
| P+P+P | 28.7 | 33.5 |  |
| P+P+M | 29.5 | 35.4 |  |
| P+P+C | 29.0 | 35.8 |  |
| P+P+E | 29.5 | 33.5 |  |
| P+M+M | 29.8 | 34.1 |  |
| P+M+C | 28.9 | 33.6 |  |
| P+M+E | 30.3 | 35.5 |  |
| P+C+C | 28.0 | 33.3 |  |
| P+C+E | 29.8 | 35.4 |  |
| P+E+E | 29.5 | 33.3 |  |
| M+M+M | 27.4 | 29.7 |  |
| M+M+C | 26.4 | 29.7 |  |
| M+M+E | 29.3 | 33.0 |  |
| M+C+C | 25.7 | 30.0 |  |
| M+C+E | 28.6 | 33.0 |  |
| M+E+E | 29.7 | 34.2 |  |
| C+C+C | 25.1 | 30.5 |  |
| C+C+E | 27.3 | 33.0 |  |
| C+E+E | 28.7 | 33.8 |  |
| E+E+E | 28.0 | 29.9 |  |

Al revés que en los jefes, en la tirada tres guerreros son el peor trío: cuenta la habilidad de cada
desafío (Trampas, Arcano…), no la pelea. Es la incoherencia de CB1.

### Tablón con el motor (T4.2, con Beta)

`npm run combate -- --beta --modo encargo --tabla encargo-tablon`: encargos de los 6 tipos «a su
medida» de cada trío (pruebas del camino con `homePower` de los oficios; la pelea con `homeFight` ×
`PELEA_MEDIDA`), resueltos de verdad (pruebas, pelea del motor e informe). «Sale bien»: éxito o
brillante; «tirada de antes»: la probabilidad de la v1 de que salgan los tres desafíos.

Con `PELEA_MEDIDA` 0,92 (#361) y con 0,57 y las pruebas del recalibrado (abajo), `--motor 2`:

| a su medida (×1) | nv1 | nv5 | nv10 |
| --- | ---: | ---: | ---: |
| sale bien, sin equipo | 50 → 61 | 56 → 70 | 58 → 72 |
| sale bien, con equipo | 49 → 60 | 54 → 68 | 57 → 72 |
| no sale mal (sin / con equipo) | 82 / 81 → 100 / 100 | 80 / 81 → 100 / 100 | 82 / 83 → 100 / 100 |
| tirada de antes (sin / con equipo) | 36 / 43 | 46 / 60 | 48 / 61 |

Rampa (sin equipo, nv5): ×0,75 → 88 → 86 %, ×1 → 56 → 70 %, ×1,3 → 20 → 46 %.

## Recalibrado con Beta (dos filas, #360, y el motor en los encargos, #361)

Con las dos filas y el motor en los encargos, el juego con Beta quedó mucho más duro que antes. La
causa: los héroes vuelven heridos de las peleas, pierden más encargos (perder la pelea es fracaso)
y salen menos brillantes (menos fama, menos rango, menos encargos y oro). Lo que se tocó, todo con
Beta (sin Beta, `npm run sim`, `npm run calib` y `npm run combate -- --motor 1` salen idénticos):

- **La escala de los enemigos con dos filas** (`FOE_TUNE_V2`, `data/enemigos.ts`): jefes de 0,79 a
  0,76, esbirros de 1 a 0,962, manadas (expediciones y encargos) de 1,02 a 0,97; el ahogado (vida
  0,65 → 0,62, golpe 0,955), la reina (vida 0,663 → 0,61, golpe 1,02 → 0,94) y la dragona (0,99).
- **Lo que se traen a casa y la curación**: `QUEST_FIGHT_WEAR` 0,5 → 0,25; en casa se curan el
  doble con Beta (`HP_DAY_BETA` 0,2, frente a `HP_DAY` 0,1).
- **Las cifras a ojo de #361** (`PRUEBA`): trampa 0,15 → 0,1 de vida, cansancio 0,1 → 0,05, Arcano
  3 → 2 de defensa, les pillan 0,6 → 0,4, alarma 0,25 → 0,15, emboscada del viaje por peligro
  0,02/0,06/0,12/0,2 → 0,005/0,015/0,03/0,05; brillante sin mínimo de vida (0,6 → 0: basta con que
  nadie caiga).
- **La pelea de los encargos**: `PELEA_MEDIDA` 0,92 → 0,57 (lo que más pesa).

`npm run sim -- --beta`, estrategia normal (≥ 55 %), 100 partidas; antes = `main` sin #360 ni #361:

| | antes | `main` | ahora | ahora frente a antes |
| --- | ---: | ---: | ---: | ---: |
| misiones por partida | 137,8 | 75,9 | 151,5 | +10 % |
| oro final medio | 1818 | 319 | 1477 | −19 % |
| oro al final del modo libre | 29 828 | 4773 | 30 828 | +3 % |
| reputación final | 1220 | 406 | 1263 | +4 % |
| brillantes | 71 % | 27 % | 66 % | −5 puntos |
| salen mal (fácil / difícil) | 3,5 / 3,4 % | 10,0 / 23,7 % | 4,4 / 8,3 % | +0,9 / +4,9 puntos |
| muertos cada 100 encargos (fácil / difícil) | 0,1 / 1,5 | 0,2 / 3,2 | 0,1 / 0,9 | |
| desaparecidos cada 100 (fácil / difícil) | 0,1 / 3,2 | 0,4 / 6,8 | 0,1 / 2,1 | |
| muertos por partida | 1,48 | 1,48 | 1,01 | −32 % |
| expediciones por partida | 5,0 | 5,8 | 5,0 | |
| vida al salir de un encargo | 81 % | | 87 % | |

El oro final de la partida (con la cámara llena) baila mucho entre tandas de 100 (con
`PELEA_MEDIDA` 0,55 salió 1868); el del modo libre es más estable. Los fallos de lo difícil no
bajan del 7–8 % con cifras: con la tirada de antes, perder la pelea solo era fracaso si fallaban
todas las pruebas; con esa regla (medida aparte) salen 2,4 / 5,6 %. Va como duda en el PR.

`npm run combate` (con Beta), dificultad al 50 % (IA, sin equipo, media de los tríos): antes →
`main` → ahora.

| | antes | `main` | ahora |
| --- | ---: | ---: | ---: |
| bestia | 24,75 | 23,40 | 24,76 |
| ahogado | 23,52 | 21,39 | 23,79 |
| dragona | 25,39 | 23,29 | 25,17 |
| jabalí | 24,45 | 23,05 | 24,56 |
| reina | 19,49 | 16,50 | 19,12 |
| sierpe | 25,56 | 24,15 | 25,74 |
| expedición, nv5 | 6,40 | 5,97 | 6,44 |

(«Sabe» queda unos 5 % por encima de antes: las dos filas premian colocar bien.)

`npm run calib -- 100 --beta`, «sin tocar» frente a la estimación del tablón («antes» en calib):

| jefe | antes de #360 | `main` | ahora (estimación) |
| --- | ---: | ---: | ---: |
| bestia | 62 % | 42 % | 69 % (79 %) |
| ahogado | 86 % | 34 % (4 grupos) | 89 % (85 %) |
| sierpe | 82 % | 100 % (1 grupo) | 89 % (82 %) |
| jabalí | 84 % | — | 84 % (84 %) |
| reina | 73 % (3 grupos) | — | 64 % (88 %; 5 grupos) |
| dragona | 100 % (1 grupo) | — | 100 % (1 grupo) |

## Dudas y notas

- **Tope del atributo** (ver arriba): las tablas generales suben hasta `ATTR_MAX`, como `levelUp`;
  la auditoría, hasta 10. Cambiarlo es una línea (`hero` en `tools/combate.ts`).
- **Equipo de referencia** por nivel (común, bueno o raro; lo mejor para su clase; sin armería):
  elegido por la herramienta con `gearValueFor` (por bonos de habilidad). Con la v1 las ventajas
  (guardia, suerte…) no hacen nada en el motor (§1.4); con la v2 (T2.1) sí, pero el kit se sigue
  eligiendo igual (no busca la mejor ficha).
- **Encargo:** se mide la tirada con un encargo tipo de tres (sin el azar de `generateQuest`, sin
  giros); `questFight` no se mide porque solo adorna.
- **Expedición:** cada pelea suelta, con los héroes enteros (sin el desgaste del viaje ni pociones)
  y con tríos (caben hasta 4).
- **Asalto:** sin órdenes del jugador (el «que sabe» del asalto queda para cuando haga falta) y en
  la taberna de una partida nueva (sin empalizada ni perro).
- **Ruido entre v1 y v2 en «sabe»:** la IA tira ahora el dado del crítico siempre (lo toque el
  jugador o no, para que tocar solo cambie esa ocasión), así que las peleas de «sabe» son otras
  aunque juegue igual: sus cifras bailan unos puntos (el 50 %, ±0,5).
