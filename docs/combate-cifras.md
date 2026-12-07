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

## Cómo se usa

```
npm run combate                              # todo, en tablas (~2 min)
npm run combate -- --rapido                  # la quinta parte de peleas (~25 s), para iterar
npm run combate -- --modo jefe,asalto        # auditoria, jefe, expedicion, asalto, ladron, encargo, bajas
npm run combate -- --tabla jefe-nv5 --filtro "sin equipo"
npm run combate -- --resumen                 # por tabla, dónde se gana el 50 % (como las de abajo)
npm run combate -- --md                      # en Markdown (para el PR)
npm run combate -- --json despues.json       # además, en JSON
npm run combate -- --motor 1                 # con la v1 (Beta apagada); sin la opción, el motor en uso
npm run combate -- --comparar docs/combate-cifras.json despues.json --umbral 3 --md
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
  «1 crítico» (toca el primer crítico y nada más: el fallo de la IA del §1.3). Solo en los jefes:
  expediciones y ladrón no se mandan, y el asalto se mide sin órdenes.
- **Columnas de cada curva:** `85 %`, `50 %` y `20 %` son dónde cruza la curva esa cifra
  (interpolada; `<x` o `>x` si no la cruza en la rejilla) y **rampa** = de 85 % a 20 %. Una rampa
  ancha es lo que pide el principio 2; hoy son 3–8 puntos de dificultad (un escalón).
- **Modos:**

| Modo | Montaje (del juego) | Eje | Peleas por punto |
| --- | --- | --- | ---: |
| Jefe (`jefe-nv1/5/10`, `jefe-jefes`) | `foeUnits(jefe, dif, 3)` como `missionCombat`; los 35 tríos contra el ahogado y 3 tríos de referencia contra cada jefe | dificultad media de los desafíos | 100 |
| Expedición (`expedicion-nv1/5/10`, `expedicion-rumbos`) | `battleSetup` (el de verdad): enemigo del rumbo y suerte (`roll`) con la semilla de cada pelea; «camino» (normales), «grande» (`EXP_BOSS_MULT`), guardianes | lejanía (días) | 60 |
| Asalto (`asalto-aguante`, `asalto-caidos`) | `assaultSetup` + `simulate` en la taberna de `newGame` (día 20), G+P+M+C; 0/1/2 guardias en la puerta o en la cámara | fuerza de la banda | 40 |
| Ladrón (`ladron`) | `thiefDuel`, cada clase sola | rango (0 cobre … 4 leyenda) | 200 |
| Encargo (`encargo-nv1/5/10`) | Hoy no pelea el motor: la **tirada** (`estimate`, con equipo) de un encargo de tres de cada tipo (principal a la dificultad del eje, los otros dos a 0,55 y 0,45), media de los 6 tipos; probabilidad exacta, 40 grupos | dificultad principal | — |
| Auditoría (`auditoria-*`) | Las peleas exactas de la auditoría del 5 de diciembre (`tools/medir-combate.ts`), para comprobar | — | 300 / 40 / 60 |
| Bajas (`bajas`) | Las bajas esperadas con la regla de antes y con el sobredaño (CB5), en las mismas peleas: jefe (35 tríos en la rejilla de su nivel, v1 y v2), expedición (35 tríos, graves), asalto (rejilla de arriba, v1 y v2) | nivel | 30 / 10 / 20 |

Ruido: con 100 peleas, una cifra suelta baila unos ±10 puntos; el punto del 50 % es mucho más
estable (±0,5) y es lo que conviene mirar. Entre antes y después el ruido es menor (mismas peleas).

## Comprobación contra la auditoría (§1 de la propuesta)

Con la v1 (F0) las 14 cifras cuadran exactas (`--motor 1`). Con la v2 de T1.1, las de la IA sin
tocar seguían exactas y las del crítico y del asalto cambiaban a propósito; desde T2.1 (ficha de
combate) cambian todas a propósito. Ojo: la auditoría subía el atributo hasta **10** (no hasta
`ATTR_MAX` = 15, como el juego); sus tablas (`auditoria-*`) lo hacen igual para que salgan, y las
demás usan el tope del juego.

| cifra | auditoría (v1) | v2 (T1.1) | v2 (T2.1) | por qué cambia |
| --- | ---: | ---: | ---: | --- |
| tres guerreros, ahogado dif 30 | 72 | 72 | 8 | T2.1: el guerrero ya no lo es todo (y dif 30 queda lejos de todos) |
| dos guerreros y un clérigo | 41 | 41 | 14 | ídem |
| sin dos guerreros (el mejor) | 1 | 1 | 2 | ídem |
| sin guerrero | 0 | 0 | 1 | ídem |
| bestia dif 18 | 96 | 96 | 89 | T2.1: ficha nueva (G+M de nivel 5) |
| bestia dif 20 | 53 | 53 | 40 | ídem |
| bestia dif 22 | 8 | 8 | 9 | ídem |
| bestia dif 20, tocando 1 crítico | 36 | 57 | 46 | IA justa (T1.1) y ficha (T2.1) |
| asalto 36, sin guardias | 98 | 85 | 93 | temple de las bandas (T1.1); ficha (T2.1) |
| asalto 44, sin guardias | 18 | 33 | 35 | ídem |
| asalto 44, dos guardias | 100 | 63 | 65 | ídem |
| asalto 52, dos guardias | 3 | 30 | 35 | ídem |
| caídos, guardias en la puerta | 0.2 | 0.1 | 0 | |
| caídos, guardias en la cámara | 2.1 | 0.2 | 0.1 | los que despiertan acuden a la cámara (T1.1) |

### Auditoría §1.2–1.3 · bestia (2 desafíos) contra G+M de nivel 5, sin equipo [auditoria-bestia; 300 peleas por punto]

| dificultad | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G+M · IA | 100 | 100 | 89 | 40 | 9 | 0 | 0 | 0 | 0 | 18.2 | 19.6 | 21.3 | 3.1 |
| G+M · 1 crítico | 100 | 100 | 92 | 46 | 11 | 0 | 0 | 0 | 0 | 18.3 | 19.8 | 21.5 | 3.2 |
| G+M · sabe | 100 | 100 | 99 | 78 | 31 | 4 | 0 | 0 | 0 | 19.3 | 21.2 | 22.8 | 3.5 |

## Tabla principal: los 35 tríos contra el ahogado, nivel 5

Dificultad (media de los 3 desafíos) a la que el trío gana la mitad de las veces; la rampa, de la
primera columna. G guerrero, P pícaro, M mago, C clérigo, E explorador.

|  | sin equipo · IA | sin equipo · sabe | con equipo · IA | con equipo · sabe | rampa (sin equipo · IA) |
| --- | ---: | ---: | ---: | ---: | ---: |
| G+G+G | 27.5 | 29.8 | 31.7 | 35.0 | 5.5 |
| G+G+P | 27.3 | 29.6 | 31.6 | 34.9 | 5.4 |
| G+G+M | 26.2 | 28.5 | 30.9 | 33.3 | 5.9 |
| G+G+C | 28.3 | 31.5 | 33.4 | 36.6 | 4.2 |
| G+G+E | 27.2 | 29.1 | 31.3 | 34.8 | 5.6 |
| G+P+P | 25.5 | 28.2 | 31.4 | 34.0 | 5.6 |
| G+P+M | 24.9 | 27.6 | 29.5 | 32.4 | 5.0 |
| G+P+C | 27.7 | 30.3 | 33.1 | 35.6 | 5.0 |
| G+P+E | 26.2 | 28.4 | 30.9 | 33.1 | 5.7 |
| G+M+M | 24.8 | 26.3 | 29.3 | 31.9 | 5.0 |
| G+M+C | 27.2 | 29.4 | 32.5 | 35.3 | 5.7 |
| G+M+E | 24.8 | 26.7 | 29.1 | 31.9 | 4.7 |
| G+C+C | 29.0 | 32.0 | 34.7 | 37.6 | 5.2 |
| G+C+E | 27.7 | 30.2 | 32.7 | 35.9 | 4.4 |
| G+E+E | 24.4 | 26.8 | 28.5 | 31.3 | 4.5 |
| P+P+P | 24.1 | 26.5 | 28.8 | 31.7 | 3.8 |
| P+P+M | 23.3 | 25.4 | 28.3 | 30.7 | 5.7 |
| P+P+C | 25.0 | 27.6 | 30.1 | 33.1 | 5.2 |
| P+P+E | 24.7 | 26.8 | 28.9 | 31.7 | 5.3 |
| P+M+M | 23.7 | 24.7 | 28.2 | 30.3 | 4.9 |
| P+M+C | 24.4 | 26.8 | 29.6 | 32.5 | 4.1 |
| P+M+E | 23.8 | 24.9 | 27.9 | 29.8 | 4.9 |
| P+C+C | 26.3 | 28.6 | 31.9 | 35.0 | 5.5 |
| P+C+E | 25.0 | 27.2 | 30.2 | 33.2 | 5.3 |
| P+E+E | 23.5 | 25.0 | 27.4 | 29.7 | 5.2 |
| M+M+M | 24.6 | 25.4 | 30.9 | 32.3 | 6.3 |
| M+M+C | 24.6 | 25.8 | 29.8 | 32.3 | 5.2 |
| M+M+E | 23.9 | 25.2 | 28.5 | 30.1 | 4.8 |
| M+C+C | 25.7 | 28.3 | 31.7 | 33.7 | 5.5 |
| M+C+E | 24.4 | 25.9 | 29.5 | 32.0 | 4.5 |
| M+E+E | 24.5 | 25.7 | 28.7 | 30.6 | 4.0 |
| C+C+C | 27.7 | 29.7 | 33.4 | 36.0 | 4.5 |
| C+C+E | 26.7 | 28.6 | 31.7 | 34.6 | 5.9 |
| C+E+E | 24.0 | 25.9 | 28.5 | 31.2 | 4.3 |
| E+E+E | 24.2 | 26.1 | 28.9 | 31.2 | 3.9 |

**Lectura (v2, T2.1):** todos los tríos entre 23,3 y 29,0 (con la v1, de 19,6 a 32,0: tres guerreros
arriba y tres magos abajo). Arriba, los que llevan clérigo y guerrero (G+C+C, G+G+C, C+C+C,
G+C+E, G+P+C; tres guerreros, 27,5); abajo, los que no tienen quien aguante ni cure (P+P+M, P+E+E,
P+M+M). El equipo suma 4–6 puntos (antes 1–3): arma, coraza y sus ventajas pegan y protegen de
verdad. Jugar bien («sabe»), 1–3,5 puntos. A dificultad 26 (la mediana gana el 32 %), el peor trío
gana el 10 % y el mejor el 93 % (con la v1, a dificultad 22, del 1 al 100 %). La rampa sigue estrecha
(3–7 puntos, media 5,0): la ensancha T2.2.

## Cada jefe (nivel 5, sin equipo)

Bestia, sierpe, jabalí y dragona dan lo mismo: hoy pelean igual (solo cambian los esbirros: el
ahogado 2, la reina 3). Con la v2, «1 crítico» da lo mismo o algo más que la IA (antes, 0,5–1,5
puntos menos). Con la ficha (T2.1), los tres tríos de referencia quedan a 3 puntos (antes a 11).

|  | G+G+G · IA | G+G+G · 1 crítico | G+G+G · sabe | G+C+M · IA | G+C+M · 1 crítico | G+C+M · sabe | P+M+C · IA | P+M+C · 1 crítico | P+M+C · sabe | rampa (G+G+G · IA) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bestia | 27.2 | 27.3 | 30.3 | 27.9 | 27.9 | 30.6 | 24.7 | 25.0 | 27.7 | 5.5 |
| ahogado | 27.5 | 27.5 | 29.8 | 27.6 | 27.4 | 29.5 | 24.4 | 24.3 | 26.8 | 5.5 |
| sierpe | 27.2 | 27.3 | 30.3 | 27.9 | 27.9 | 30.6 | 24.7 | 25.0 | 27.7 | 5.5 |
| jabali | 27.2 | 27.3 | 30.3 | 27.9 | 27.9 | 30.6 | 24.7 | 25.0 | 27.7 | 5.5 |
| reina | 24.5 | 24.6 | 27.1 | 24.4 | 24.6 | 26.8 | 22.9 | 22.9 | 24.1 | 4.2 |
| dragona | 27.2 | 27.3 | 30.3 | 27.9 | 27.9 | 30.6 | 24.7 | 25.0 | 27.7 | 5.5 |

## Expedición

Peleas del camino (rumbos mezclados), nivel 5: lejanía a la que se gana la mitad.

|  | sin equipo | con equipo | rampa (sin equipo) |
| --- | ---: | ---: | ---: |
| G+G+G | 5.7 | 7.1 | 3.8 |
| G+G+P | 5.6 | 7.1 | 3.3 |
| G+G+M | 5.6 | 6.9 | 3.6 |
| G+G+C | 6.2 | 7.6 | 4.2 |
| G+G+E | 6.0 | 7.5 | 3.4 |
| G+P+P | 5.5 | 6.6 | 3.3 |
| G+P+M | 5.3 | 6.9 | 3.2 |
| G+P+C | 6.0 | 7.7 | 3.4 |
| G+P+E | 5.6 | 7.2 | 3.9 |
| G+M+M | 5.3 | 6.6 | 3.6 |
| G+M+C | 6.1 | 7.6 | 3.6 |
| G+M+E | 5.5 | 7.1 | 3.6 |
| G+C+C | 6.2 | 7.7 | 4.0 |
| G+C+E | 6.3 | 8.0 | 3.8 |
| G+E+E | 5.6 | 7.1 | 3.7 |
| P+P+P | 4.7 | 6.1 | 3.3 |
| P+P+M | 4.6 | 6.0 | 3.1 |
| P+P+C | 5.3 | 6.6 | 3.6 |
| P+P+E | 4.9 | 7.0 | 3.8 |
| P+M+M | 5.0 | 6.4 | 3.2 |
| P+M+C | 5.1 | 7.0 | 3.6 |
| P+M+E | 5.2 | 6.2 | 3.3 |
| P+C+C | 5.4 | 7.0 | 3.2 |
| P+C+E | 5.4 | 6.9 | 3.5 |
| P+E+E | 5.0 | 6.6 | 3.4 |
| M+M+M | 4.7 | 6.4 | 3.1 |
| M+M+C | 5.3 | 7.1 | 3.2 |
| M+M+E | 5.2 | 6.8 | 3.2 |
| M+C+C | 5.5 | 7.1 | 3.0 |
| M+C+E | 5.4 | 7.0 | 3.0 |
| M+E+E | 5.0 | 6.4 | 3.2 |
| C+C+C | 5.8 | 7.9 | 3.8 |
| C+C+E | 6.0 | 7.7 | 4.0 |
| C+E+E | 5.6 | 6.9 | 3.0 |
| E+E+E | 5.4 | 6.7 | 3.2 |

Por rumbo y pelea (nivel 5, sin equipo). Los guardianes salen desde el día 4 y un trío de nivel 5
ya pierde más de la mitad desde el día 1–3: hoy son casi imposibles con tres héroes de nivel 5
(con cuatro cambia la escala del enemigo, `EXP_GROUP`; no está medido).

|  | camino · G+G+G | camino · G+C+M | camino · P+M+C | grande · G+G+G | grande · G+C+M | grande · P+M+C | guardián · G+G+G | guardián · G+C+M | guardián · P+M+C | guardián 2 · G+G+G | guardián 2 · G+C+M | guardián 2 · P+M+C | rampa (camino · G+G+G) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bosque | 6.4 | 6.4 | 5.5 | 3.6 | 3.6 | 2.8 | 1.6 | 1.8 | 1.1 | 1.3 | 1.2 | <1 | 4.2 |
| sierra | 5.7 | 6.1 | 5.2 | 4.0 | 3.9 | 3.0 | 1.8 | 1.8 | 1.3 |  |  |  | 4.4 |
| marismas | 6.3 | 6.2 | 5.4 | 3.1 | 3.0 | 2.6 | 1.7 | 2.1 | 1.4 | <1 | <1 | <1 | 4.2 |
| ruinas | 5.4 | 5.8 | 4.7 | 3.3 | 3.5 | 2.9 | 1.4 | 1.6 | <1 |  |  |  | 3.9 |

## Asalto

### Asalto · G+P+M+C en la taberna de una partida nueva: aguanta (repelido: no se llevan nada, %), según guardias [asalto-aguante; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 93 | 58 | 40 | 28 | 10 | 3 | 3 | 0 | 3 | 0 | 36.9 | 41.8 | 49.8 | 12.9 |
| 1 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 98 | 93 | 68 | 58 | 35 | 8 | 8 | 8 | 5 | 3 | 3 | 37.3 | 45.4 | 50.2 | 12.9 |
| 2 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 65 | 53 | 38 | 28 | 5 | 10 | 13 | 0 | 41.3 | 48.8 | 57.4 | 16.1 |
| 1 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 80 | 58 | 48 | 15 | 8 | 8 | 18 | 5 | 0 | 38.9 | 47.2 | 51.4 | 12.5 |
| 2 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 73 | 58 | 50 | 30 | 25 | 23 | 23 | 10 | 41.8 | 52.0 | 68.9 | 27.1 |
| 0 en la puerta · nv1 · sin equipo | 100 | 100 | 98 | 83 | 63 | 28 | 13 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 23.5 | 29.5 | 34.1 | 10.6 |
| 2 en la puerta · nv1 · sin equipo | 100 | 100 | 100 | 100 | 95 | 63 | 48 | 23 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 29.3 | 35.5 | 40.6 | 11.3 |
| 0 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 93 | 70 | 53 | 25 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 29.4 | 36.4 | 41.3 | 11.9 |
| 2 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 100 | 98 | 90 | 63 | 33 | 20 | 8 | 0 | 3 | 0 | 0 | 0 | 36.7 | 41.7 | 48.0 | 11.3 |
| 0 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 93 | 88 | 68 | 35 | 33 | 25 | 25 | 5 | 15 | 44.6 | 50.2 | 65.0 | 20.4 |
| 2 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 90 | 75 | 50 | 63 | 40 | 48 | 25 | 49.3 | 62.3 | >72 |  |
| 0 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 100 | 85 | 65 | 70 | 68 | 50 | 50 | 52.0 | >72 | >72 |  |
| 2 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 95 | 95 | 93 | 83 | 71.2 | >72 | >72 |  |
| 0 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 100 | 98 | 98 | 98 | 93 | >72 | >72 | >72 |  |
| 2 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | >72 | >72 | >72 |  |

### Asalto · G+P+M+C en la taberna de una partida nueva: héroes en el suelo (media de 4) [asalto-caidos; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.2 | 0.5 | 0.8 | 2.1 | 2.6 | 3.3 | 3.8 | 3.9 | 4 | 4 | 4 | 4 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0.1 | 0 | 0.2 | 0.4 | 1.2 | 2 | 2.3 | 3 | 3.9 | 3.8 | 3.8 | 3.9 | 4 | 4 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.1 | 0.1 | 0.2 | 0.9 | 1.7 | 2.4 | 2.9 | 3.2 | 3.9 | 3.8 | 3.6 | 4 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.2 | 0.3 | 0.5 | 1.3 | 2.1 | 2.5 | 3.6 | 3.8 | 3.7 | 3.5 | 3.9 | 4 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.1 | 0.7 | 1.8 | 2.1 | 2.3 | 3.2 | 3.2 | 3.4 | 3.5 | 3.8 |
| 0 en la puerta · nv1 · sin equipo | 0 | 0.1 | 0.5 | 1.1 | 2.2 | 3.2 | 3.6 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0.1 | 0.1 | 0.4 | 0.8 | 1.9 | 2.7 | 3.3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 0.1 | 0.3 | 0.8 | 1.7 | 2.3 | 3.4 | 3.8 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0.1 | 0.2 | 0.5 | 1.1 | 2 | 3.2 | 3.6 | 3.9 | 4 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.8 | 1.1 | 1.9 | 2.9 | 3.1 | 3.4 | 3.3 | 3.9 | 3.6 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.3 | 0.6 | 1 | 1.6 | 2.3 | 2.2 | 2.7 | 2.5 | 3.3 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.3 | 0.3 | 0.5 | 1.3 | 1.8 | 1.9 | 1.8 | 2.6 | 2.5 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.4 | 0.6 | 0.6 | 0.6 | 0.9 | 1.3 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0 | 0.1 | 0.2 | 0.4 | 0.3 | 0.3 | 0.7 | 0.8 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.1 | 0 | 0.1 | 0.1 | 0.1 | 0.1 | 0 | 0.2 |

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
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 43 | 60 | 73 | 90 | 98 | 98 | 100 | 98 | 100 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 3 | 8 | 33 | 43 | 65 | 93 | 93 | 93 | 95 | 98 | 98 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 35 | 48 | 63 | 73 | 95 | 90 | 88 | 100 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 20 | 43 | 53 | 85 | 93 | 93 | 83 | 95 | 100 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 28 | 43 | 50 | 70 | 75 | 78 | 78 | 90 |
| 0 en la puerta · nv1 · sin equipo | 0 | 0 | 3 | 18 | 38 | 73 | 88 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0 | 0 | 0 | 5 | 38 | 53 | 78 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 8 | 30 | 48 | 75 | 90 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 0 | 3 | 10 | 38 | 68 | 80 | 93 | 100 | 98 | 100 | 100 | 100 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 13 | 33 | 65 | 68 | 75 | 75 | 95 | 85 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 10 | 25 | 50 | 38 | 60 | 53 | 75 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 15 | 35 | 30 | 33 | 50 | 50 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 5 | 5 | 8 | 18 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 3 | 3 | 3 | 8 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Lectura (v2):** «aguanta» es ahora **repelido** (no sale nadie de la cámara con lo suyo). Con el
temple de cada banda (`BANDIT_SPREAD`) la curva baja en rampa: de 85 % a 20 % en 9–18 puntos de
fuerza (antes 3–8), con el punto del 50 % casi donde estaba (sin guardias, 39,5 → 41,3; con dos,
47,6 → 47,5). Una banda de mitad de partida (fuerza ~28) se sigue aguantando siempre a nivel 5. Los
guardias en la cámara ya no son peores que en la puerta: los que despiertan acuden a su lado (dos en
la cámara: 50 % a fuerza 49,2 y 0,1 caídos a fuerza 28; antes, 36,9 y 2,1). Con la ficha (T2.1)
casi igual sin equipo (sin guardias, 41,3 → 41,8; dos en la puerta, 47,5 → 48,8); con equipo se
aguanta bastante más (nv5, dos en la puerta: 49,8 → 62,3), porque coraza y ventajas protegen.

## Bajas (CB5, muerte por sobredaño)

### Bajas esperadas por cada 1.000 peleas (CB5): regla de antes y sobredaño en las mismas peleas, IA, sin equipo [bajas; 30 peleas por punto]

| nivel | 1 | 5 | 10 |
| --- | ---: | ---: | ---: |
| jefe · v1 · regla de antes | 599.8 | 666.7 | 585.5 |
| jefe · v2 · regla de antes | 564.9 | 625.7 | 505.4 |
| jefe · v2 · sobredaño | 514.1 | 617.3 | 546.3 |
| expedición (cada 1.000 peleas con los héroes graves) · v1 · regla de antes | 899.4 | 886.3 | 828.7 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · regla de antes | 899.3 | 887.4 | 822.6 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · sobredaño | 1882.5 | 1472.2 | 1098.9 |
| asalto · v1 · regla de antes | 31.1 | 23.9 | 13.7 |
| asalto · v2 · regla de antes | 27.4 | 18.8 | 5.4 |
| asalto · v2 · sobredaño | 28.1 | 15.9 | 3.7 |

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

**Expedición, con la partida (T1.1b).** Con `EXP_FALL_DEATH` = 0,347 (igualada en esta rejilla), en
partida real morían unas tres veces menos: los grupos van a lejanías de su nivel y el sobredaño es
pequeño (mediana ~2–4 % de la vida). El usuario fijó la referencia en `npm run sim` y el objetivo en
**entre la mitad y dos tercios** de las muertes de hoy: `EXP_FALL_DEATH` = 0,8 (la forma de la curva
no cambia; con sobredaño ≥ 19 %, muerte segura). Por eso aquí la expedición da más que con la regla de
antes. Muertos en expedición cada 100 héroes (1.000 partidas por estrategia; con 300 el recuento es de
10–30 muertos y baila mucho):

| estrategia | hoy (sin Beta) | Beta, 0,347 | Beta, 0,8 | % de hoy |
| --- | ---: | ---: | ---: | ---: |
| temeraria | 0,88 | 0,3 | 0,56 | 64 % |
| normal | 1,10 | 0,3 | 0,62 | 56 % |
| cauta | 0,58 | 0,2 | 0,36 | 62 % |

Medido antes de la ficha (T2.1). Con la ficha, en 300 partidas (`npm run sim -- --beta`, frente a
`npm run sim`): temeraria 1,30 → 0,67 (52 %), normal 1,25 → 0,74 (59 %), cauta 0,56 → 0,44 (78 %;
15 muertos frente a 19), sin contratar 2,28 → 1,27 (4 frente a 7). Se repasa con la recalibración
(T2.2). Los que caen por un suceso del viaje (sin golpe que medir) siguen con `EXP_DOWN_DEATH` hasta
F4.

## Ladrón

Rango al que se le pilla la mitad de las veces (`>4`: siempre, incluso en leyenda). Desde nivel 5,
cualquier héroe le pilla casi siempre.

|  | nv1 · sin equipo | nv1 · con equipo | nv5 · sin equipo | nv5 · con equipo | nv10 · sin equipo | nv10 · con equipo | rampa (nv1 · sin equipo) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G | 3.2 | 3.4 | >4 | >4 | >4 | >4 |  |
| P | 1.8 | 2.2 | >4 | >4 | >4 | >4 | 2.1 |
| M | 2.7 | 3.0 | >4 | >4 | >4 | >4 | 1.8 |
| C | 2.5 | 2.7 | >4 | >4 | >4 | >4 | 2.0 |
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
