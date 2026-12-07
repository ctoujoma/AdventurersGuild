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

Con la v1 (F0) las 14 cifras cuadraban exactas. Con la v2, las de la IA sin tocar siguen exactas
(sin órdenes del jugador la v2 juega igual que la v1 en jefes y expediciones); las del crítico y
del asalto cambian a propósito (T1.1). Ojo: la auditoría subía el atributo hasta **10** (no hasta
`ATTR_MAX` = 15, como el juego); sus tablas (`auditoria-*`) lo hacen igual para que salgan, y las
demás usan el tope del juego.

| cifra | auditoría (v1) | v2 | por qué cambia |
| --- | ---: | ---: | --- |
| tres guerreros, ahogado dif 30 | 72 | 72 | |
| dos guerreros y un clérigo | 41 | 41 | |
| sin dos guerreros (el mejor) | 1 | 1 | |
| sin guerrero | 0 | 0 | |
| bestia dif 18 | 96 | 96 | |
| bestia dif 20 | 53 | 53 | |
| bestia dif 22 | 8 | 8 | |
| bestia dif 20, tocando 1 crítico | 36 | 57 | IA justa: ya no baja de «sin tocar» |
| asalto 36, sin guardias | 98 | 85 | temple de las bandas (rampa) |
| asalto 44, sin guardias | 18 | 33 | ídem |
| asalto 44, dos guardias | 100 | 63 | ídem |
| asalto 52, dos guardias | 3 | 30 | ídem |
| caídos, guardias en la puerta | 0.2 | 0.1 | |
| caídos, guardias en la cámara | 2.1 | 0.2 | los que despiertan acuden a la cámara |

### Auditoría §1.2–1.3 · bestia (2 desafíos) contra G+M de nivel 5, sin equipo [auditoria-bestia; 300 peleas por punto]

| dificultad | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G+M · IA | 100 | 100 | 96 | 53 | 8 | 0 | 0 | 0 | 0 | 18.5 | 20.1 | 21.5 | 3.0 |
| G+M · 1 crítico | 100 | 100 | 96 | 57 | 9 | 0 | 0 | 0 | 0 | 18.6 | 20.3 | 21.5 | 2.9 |
| G+M · sabe | 100 | 100 | 100 | 92 | 48 | 6 | 0 | 0 | 0 | 20.3 | 21.9 | 23.3 | 3.0 |

## Tabla principal: los 35 tríos contra el ahogado, nivel 5

Dificultad (media de los 3 desafíos) a la que el trío gana la mitad de las veces; la rampa, de la
primera columna. G guerrero, P pícaro, M mago, C clérigo, E explorador.

|  | sin equipo · IA | sin equipo · sabe | con equipo · IA | con equipo · sabe | rampa (sin equipo · IA) |
| --- | ---: | ---: | ---: | ---: | ---: |
| G+G+G | 32.0 | 35.5 | 34.5 | 37.7 | 6.3 |
| G+G+P | 29.5 | 32.8 | 32.5 | 35.6 | 5.8 |
| G+G+M | 28.1 | 31.0 | 30.0 | 32.6 | 3.6 |
| G+G+C | 30.7 | 33.5 | 32.3 | 35.2 | 5.8 |
| G+G+E | 29.5 | 32.6 | 32.2 | 35.3 | 5.7 |
| G+P+P | 27.5 | 29.4 | 30.1 | 32.5 | 5.0 |
| G+P+M | 24.9 | 27.4 | 27.4 | 29.0 | 4.7 |
| G+P+C | 27.8 | 30.3 | 29.7 | 32.4 | 4.8 |
| G+P+E | 26.2 | 28.4 | 28.6 | 31.3 | 5.3 |
| G+M+M | 23.4 | 25.1 | 24.5 | 27.3 | 4.9 |
| G+M+C | 25.4 | 28.1 | 27.2 | 29.1 | 5.1 |
| G+M+E | 24.4 | 26.8 | 26.6 | 28.5 | 3.9 |
| G+C+C | 27.7 | 30.3 | 29.4 | 32.2 | 5.2 |
| G+C+E | 27.4 | 29.3 | 28.8 | 31.5 | 5.2 |
| G+E+E | 25.3 | 27.7 | 27.4 | 28.8 | 5.4 |
| P+P+P | 23.9 | 24.8 | 26.3 | 28.2 | 3.4 |
| P+P+M | 20.9 | 23.1 | 23.8 | 24.9 | 4.6 |
| P+P+C | 24.1 | 24.9 | 26.3 | 27.9 | 3.5 |
| P+P+E | 23.3 | 24.3 | 24.7 | 27.0 | 4.9 |
| P+M+M | 19.7 | 20.8 | 20.8 | 22.8 | 4.0 |
| P+M+C | 21.1 | 23.7 | 23.7 | 24.8 | 4.9 |
| P+M+E | 20.5 | 22.5 | 22.5 | 24.0 | 3.9 |
| P+C+C | 23.7 | 25.2 | 25.2 | 27.6 | 4.4 |
| P+C+E | 23.3 | 24.5 | 24.6 | 27.1 | 4.9 |
| P+E+E | 21.3 | 23.3 | 23.9 | 24.8 | 5.1 |
| M+M+M | 19.6 | 20.3 | 20.3 | 21.7 | 3.6 |
| M+M+C | 20.0 | 21.0 | 20.8 | 23.0 | 2.9 |
| M+M+E | 20.2 | 21.6 | 21.4 | 23.5 | 2.9 |
| M+C+C | 21.3 | 23.8 | 23.5 | 24.6 | 5.0 |
| M+C+E | 20.6 | 22.8 | 22.8 | 24.0 | 4.0 |
| M+E+E | 20.5 | 22.6 | 22.8 | 24.1 | 3.5 |
| C+C+C | 23.7 | 25.6 | 24.7 | 26.9 | 4.2 |
| C+C+E | 23.7 | 25.1 | 24.9 | 26.9 | 4.1 |
| C+E+E | 21.1 | 23.3 | 23.5 | 24.4 | 5.0 |
| E+E+E | 22.0 | 23.9 | 24.0 | 25.4 | 5.3 |

**Lectura:** con dos o tres guerreros se aguanta 6–12 puntos más que sin ninguno (32 frente a
20–24); el equipo suma 1–3 puntos; jugar bien («sabe»), 0,5–3,5 puntos, que en una curva de 3–6
puntos de ancho son 20–40 de victorias en el punto justo (bestia: 53 → 92 % a dificultad 20);
tocar un crítico ya no resta (v2; ver `jefe-jefes`). La rampa es estrecha en todos (3–6 puntos):
un escalón (lo arregla F2).

## Cada jefe (nivel 5, sin equipo)

Bestia, sierpe, jabalí y dragona dan lo mismo: hoy pelean igual (solo cambian los esbirros: el
ahogado 2, la reina 3). Con la v2, «1 crítico» da lo mismo o algo más que la IA (antes, 0,5–1,5
puntos menos).

|  | G+G+G · IA | G+G+G · 1 crítico | G+G+G · sabe | G+C+M · IA | G+C+M · 1 crítico | G+C+M · sabe | P+M+C · IA | P+M+C · 1 crítico | P+M+C · sabe | rampa (G+G+G · IA) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bestia | 31.7 | 31.8 | 35.3 | 25.8 | 26.0 | 28.4 | 21.2 | 21.3 | 23.9 | 5.7 |
| ahogado | 32.0 | 32.2 | 35.5 | 25.7 | 25.8 | 27.8 | 21.1 | 21.3 | 23.7 | 6.3 |
| sierpe | 31.7 | 31.8 | 35.3 | 25.8 | 26.0 | 28.4 | 21.2 | 21.3 | 23.9 | 5.7 |
| jabali | 31.7 | 31.8 | 35.3 | 25.8 | 26.0 | 28.4 | 21.2 | 21.3 | 23.9 | 5.7 |
| reina | 29.4 | 29.5 | 32.3 | 23.8 | 23.7 | 25.3 | 19.8 | 19.9 | 20.7 | 5.2 |
| dragona | 31.7 | 31.8 | 35.3 | 25.8 | 26.0 | 28.4 | 21.2 | 21.3 | 23.9 | 5.7 |

## Expedición

Peleas del camino (rumbos mezclados), nivel 5: lejanía a la que se gana la mitad.

|  | sin equipo | con equipo | rampa (sin equipo) |
| --- | ---: | ---: | ---: |
| G+G+G | 7.6 | 8.5 | 4.5 |
| G+G+P | 6.8 | 8.0 | 3.8 |
| G+G+M | 6.3 | 6.9 | 3.3 |
| G+G+C | 6.7 | 7.6 | 3.6 |
| G+G+E | 6.9 | 7.8 | 4.1 |
| G+P+P | 5.6 | 6.7 | 3.3 |
| G+P+M | 5.5 | 5.9 | 3.4 |
| G+P+C | 6.1 | 6.7 | 3.3 |
| G+P+E | 5.8 | 6.7 | 3.8 |
| G+M+M | 4.9 | 5.5 | 3.2 |
| G+M+C | 5.5 | 6.0 | 3.5 |
| G+M+E | 5.5 | 6.1 | 3.1 |
| G+C+C | 6.1 | 6.7 | 3.5 |
| G+C+E | 6.2 | 6.8 | 3.5 |
| G+E+E | 5.9 | 6.5 | 3.9 |
| P+P+P | 4.7 | 5.6 | 3.0 |
| P+P+M | 4.3 | 5.1 | 2.9 |
| P+P+C | 4.8 | 5.4 | 2.9 |
| P+P+E | 4.8 | 5.7 | 2.9 |
| P+M+M | 3.6 | 4.2 | 2.6 |
| P+M+C | 4.2 | 4.9 | 2.7 |
| P+M+E | 4.3 | 4.8 | 2.8 |
| P+C+C | 4.6 | 5.3 | 2.9 |
| P+C+E | 4.7 | 5.4 | 3.4 |
| P+E+E | 4.5 | 5.5 | 2.9 |
| M+M+M | 3.3 | 3.7 | 2.6 |
| M+M+C | 3.9 | 4.3 | 2.5 |
| M+M+E | 3.9 | 4.4 | 3.0 |
| M+C+C | 4.4 | 4.9 | 2.8 |
| M+C+E | 4.7 | 5.1 | 3.2 |
| M+E+E | 4.0 | 4.7 | 2.5 |
| C+C+C | 4.5 | 5.2 | 3.0 |
| C+C+E | 5.1 | 5.5 | 3.3 |
| C+E+E | 4.6 | 5.0 | 3.0 |
| E+E+E | 4.7 | 5.3 | 3.0 |

Por rumbo y pelea (nivel 5, sin equipo). Los guardianes salen desde el día 4 y un trío de nivel 5
ya pierde más de la mitad desde el día 1–3: hoy son casi imposibles con tres héroes de nivel 5
(con cuatro cambia la escala del enemigo, `EXP_GROUP`; no está medido).

|  | camino · G+G+G | camino · G+C+M | camino · P+M+C | grande · G+G+G | grande · G+C+M | grande · P+M+C | guardián · G+G+G | guardián · G+C+M | guardián · P+M+C | guardián 2 · G+G+G | guardián 2 · G+C+M | guardián 2 · P+M+C | rampa (camino · G+G+G) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bosque | 7.8 | 5.9 | 4.3 | 4.4 | 2.8 | 2.1 | 2.6 | 1.5 | <1 | 2.1 | 1.1 | <1 | 5.3 |
| sierra | 7.4 | 5.7 | 4.3 | 4.8 | 3.5 | 2.2 | 2.5 | 1.5 | <1 |  |  |  | 4.5 |
| marismas | 7.8 | 5.9 | 4.4 | 4.0 | 3.1 | 2.0 | 2.9 | 1.7 | <1 | 1.6 | <1 | <1 | 4.3 |
| ruinas | 7.3 | 5.7 | 4.3 | 4.4 | 2.9 | 2.0 | 2.4 | 1.2 | <1 |  |  |  | 5.0 |

## Asalto

### Asalto · G+P+M+C en la taberna de una partida nueva: aguanta (repelido: no se llevan nada, %), según guardias [asalto-aguante; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 93 | 85 | 58 | 33 | 18 | 8 | 0 | 0 | 0 | 0 | 0 | 36.0 | 41.3 | 47.5 | 11.5 |
| 1 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 88 | 70 | 55 | 33 | 13 | 8 | 8 | 8 | 5 | 0 | 36.7 | 44.9 | 50.6 | 13.9 |
| 2 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 88 | 63 | 48 | 35 | 28 | 8 | 13 | 15 | 8 | 40.5 | 47.5 | 57.6 | 17.1 |
| 1 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 70 | 55 | 43 | 18 | 8 | 20 | 8 | 3 | 3 | 37.6 | 45.7 | 51.7 | 14.1 |
| 2 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 88 | 68 | 55 | 38 | 30 | 13 | 10 | 18 | 8 | 40.6 | 49.2 | 58.4 | 17.8 |
| 0 en la puerta · nv1 · sin equipo | 100 | 100 | 93 | 80 | 58 | 20 | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 22.5 | 28.8 | 32.0 | 9.5 |
| 2 en la puerta · nv1 · sin equipo | 100 | 100 | 100 | 100 | 90 | 60 | 48 | 25 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 28.7 | 35.3 | 40.9 | 12.2 |
| 0 en la puerta · nv1 · con equipo | 100 | 100 | 95 | 90 | 65 | 33 | 15 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 24.8 | 29.9 | 34.9 | 10.1 |
| 2 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 98 | 65 | 53 | 33 | 5 | 3 | 0 | 3 | 0 | 0 | 0 | 0 | 29.6 | 36.6 | 41.9 | 12.3 |
| 0 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 98 | 98 | 63 | 40 | 35 | 13 | 8 | 3 | 5 | 0 | 5 | 37.5 | 42.3 | 50.7 | 13.2 |
| 2 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 98 | 75 | 58 | 40 | 43 | 18 | 23 | 33 | 13 | 42.3 | 49.8 | 59.7 | 17.4 |
| 0 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 100 | 90 | 65 | 60 | 45 | 58 | 25 | 38 | 48.8 | 58.7 | >72 |  |
| 2 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 90 | 80 | 90 | 85 | 83 | 68 | 54.0 | >72 | >72 |  |
| 0 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | 80 | 68 | 50 | 63 | 40 | 48 | 50.7 | 66.3 | >72 |  |
| 2 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 88 | 93 | 93 | 88 | 78 | 69.2 | >72 | >72 |  |

### Asalto · G+P+M+C en la taberna de una partida nueva: héroes en el suelo (media de 4) [asalto-caidos; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0.1 | 0.2 | 0.3 | 0.8 | 1.1 | 2.2 | 3 | 3.6 | 3.9 | 4 | 4 | 4 | 4 | 4 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.2 | 0.4 | 1.2 | 1.8 | 2.3 | 2.9 | 3.7 | 3.8 | 3.9 | 3.9 | 3.9 | 4 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.1 | 0.3 | 0.4 | 1.1 | 2 | 2.4 | 2.9 | 3.2 | 3.8 | 3.7 | 3.6 | 3.8 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0.1 | 0.1 | 0.4 | 0.6 | 0.7 | 1.8 | 2.6 | 2.7 | 3.6 | 3.8 | 3.5 | 3.8 | 3.9 | 3.9 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.1 | 0.3 | 0.5 | 1.3 | 1.9 | 2.2 | 2.8 | 3.1 | 3.6 | 3.8 | 3.5 | 3.8 |
| 0 en la puerta · nv1 · sin equipo | 0.2 | 0.3 | 0.7 | 1.3 | 2.2 | 3.4 | 3.8 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0.1 | 0.3 | 0.3 | 0.9 | 2 | 2.5 | 3.2 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv1 · con equipo | 0.1 | 0.2 | 0.7 | 0.9 | 1.9 | 3.1 | 3.6 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv1 · con equipo | 0 | 0.1 | 0.3 | 0.2 | 0.6 | 1.9 | 2.2 | 3 | 3.9 | 4 | 4 | 3.9 | 4 | 4 | 4 | 4 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0.1 | 0.1 | 0.3 | 0.6 | 0.7 | 2.1 | 2.7 | 3.1 | 3.7 | 3.8 | 4 | 3.9 | 4 | 3.9 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0.3 | 0.4 | 0.7 | 1.6 | 2 | 2.7 | 2.6 | 3.6 | 3.4 | 3.1 | 3.7 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.5 | 0.7 | 1.1 | 2 | 2.1 | 2.5 | 2.1 | 3.3 | 2.8 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.2 | 0.4 | 0.5 | 1.1 | 1.3 | 1.1 | 1.4 | 1.3 | 1.8 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.3 | 0.6 | 0.9 | 1.5 | 1.9 | 2.3 | 1.9 | 3 | 2.6 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.2 | 0.4 | 0.4 | 0.7 | 1.1 | 0.9 | 1 | 1.1 | 1.5 |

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
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 8 | 15 | 43 | 68 | 83 | 93 | 100 | 100 | 100 | 100 | 100 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 30 | 45 | 68 | 88 | 93 | 93 | 93 | 95 | 100 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 13 | 38 | 53 | 65 | 73 | 93 | 88 | 85 | 93 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 30 | 45 | 58 | 83 | 93 | 80 | 93 | 98 | 98 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 33 | 45 | 63 | 70 | 88 | 90 | 83 | 93 |
| 0 en la puerta · nv1 · sin equipo | 0 | 0 | 8 | 20 | 43 | 80 | 95 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · sin equipo | 0 | 0 | 0 | 0 | 10 | 40 | 53 | 75 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 0 en la puerta · nv1 · con equipo | 0 | 0 | 5 | 10 | 35 | 68 | 85 | 98 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| 2 en la puerta · nv1 · con equipo | 0 | 0 | 0 | 0 | 3 | 35 | 48 | 68 | 95 | 98 | 100 | 98 | 100 | 100 | 100 | 100 |
| 0 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 3 | 3 | 38 | 60 | 65 | 88 | 93 | 98 | 95 | 100 | 95 |
| 2 en la puerta · nv5 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 3 | 25 | 43 | 60 | 58 | 83 | 78 | 68 | 88 |
| 0 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 10 | 35 | 40 | 55 | 43 | 75 | 63 |
| 2 en la puerta · nv10 · sin equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 20 | 10 | 15 | 18 | 33 |
| 0 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 20 | 33 | 50 | 38 | 60 | 53 |
| 2 en la puerta · nv10 · con equipo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 13 | 8 | 8 | 13 | 23 |

**Lectura (v2):** «aguanta» es ahora **repelido** (no sale nadie de la cámara con lo suyo). Con el
temple de cada banda (`BANDIT_SPREAD`) la curva baja en rampa: de 85 % a 20 % en 9–18 puntos de
fuerza (antes 3–8), con el punto del 50 % casi donde estaba (sin guardias, 39,5 → 41,3; con dos,
47,6 → 47,5). Una banda de mitad de partida (fuerza ~28) se sigue aguantando siempre a nivel 5. Los
guardias en la cámara ya no son peores que en la puerta: los que despiertan acuden a su lado (dos en
la cámara: 50 % a fuerza 49,2 y 0,1 caídos a fuerza 28; antes, 36,9 y 2,1).

## Bajas (CB5, muerte por sobredaño)

### Bajas esperadas por cada 1.000 peleas (CB5): regla de antes y sobredaño en las mismas peleas, IA, sin equipo [bajas; 30 peleas por punto]

| nivel | 1 | 5 | 10 |
| --- | ---: | ---: | ---: |
| jefe · v1 · regla de antes | 599.8 | 666.7 | 585.5 |
| jefe · v2 · regla de antes | 599.8 | 666.7 | 585.5 |
| jefe · v2 · sobredaño | 555.6 | 664.2 | 624.6 |
| expedición (cada 1.000 peleas con los héroes graves) · v1 · regla de antes | 899.4 | 886.3 | 828.7 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · regla de antes | 899.4 | 886.3 | 828.7 |
| expedición (cada 1.000 peleas con los héroes graves) · v2 · sobredaño | 1935.4 | 1556.2 | 1188.7 |
| asalto · v1 · regla de antes | 31.1 | 23.9 | 13.7 |
| asalto · v2 · regla de antes | 27.9 | 19.5 | 8.1 |
| asalto · v2 · sobredaño | 31.6 | 16.8 | 5.9 |

Por cada 1.000 peleas, la suma de las probabilidades de baja (sin el clérigo ni el cobarde, que son
iguales con las dos reglas). «Regla de antes»: en el jefe, `CASUALTY` por el resultado (peligro 3,
el de todas las historias); en la expedición, `EXP_DOWN_DEATH` a quien cae al suelo; en el asalto,
`RAID_DEATH` a cada caído. «Sobredaño»: la del sitio (`FIGHT_DEATH`, `EXP_FALL_DEATH`,
`RAID_FALL_DEATH`) por `overFactor` (cada 15 % de su vida por debajo de 0, una vez; hasta 4). En las
mismas peleas, la suma de los tres niveles sale igual en el jefe (1.852 → 1.844) y el asalto
(55,5 → 54,3); la expedición, no (2.614 → 4.680; ver abajo); por nivel, el sobredaño castiga más a quien pelea por encima de lo suyo (nivel 1
contra la rejilla de la expedición) y menos a quien va sobrado. Con la v1 (Beta apagada, su copia
congelada del asalto) el asalto da 68,7 (31,1 / 23,9 / 13,7): con la v2 hay menos bajas porque caen
menos (guardias de la cámara), no por la regla.
La expedición se mide con los héroes ya graves (15 %), que es como se cae al suelo en el viaje.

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

Los que caen por un suceso del viaje (sin golpe que medir) siguen con `EXP_DOWN_DEATH` hasta F4.

## Ladrón

Rango al que se le pilla la mitad de las veces (`>4`: siempre, incluso en leyenda). Desde nivel 5,
cualquier héroe le pilla casi siempre.

|  | nv1 · sin equipo | nv1 · con equipo | nv5 · sin equipo | nv5 · con equipo | nv10 · sin equipo | nv10 · con equipo | rampa (nv1 · sin equipo) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G | >4 | >4 | >4 | >4 | >4 | >4 |  |
| P | 2.5 | 2.8 | >4 | >4 | >4 | >4 | 1.6 |
| M | 1.6 | 2.1 | >4 | >4 | >4 | >4 | 1.3 |
| C | 1.1 | 1.6 | 3.8 | >4 | >4 | >4 | 1.5 |
| E | 2.7 | 3.3 | >4 | >4 | >4 | >4 | 2.2 |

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
  elegido por la herramienta. Las ventajas del equipo (guardia, suerte…) no hacen nada en el motor
  (§1.4), así que hoy el equipo solo suma por sus bonos de habilidad.
- **Encargo:** se mide la tirada con un encargo tipo de tres (sin el azar de `generateQuest`, sin
  giros); `questFight` no se mide porque solo adorna.
- **Expedición:** cada pelea suelta, con los héroes enteros (sin el desgaste del viaje ni pociones)
  y con tríos (caben hasta 4).
- **Asalto:** sin órdenes del jugador (el «que sabe» del asalto queda para cuando haga falta) y en
  la taberna de una partida nueva (sin empalizada ni perro).
- **Ruido entre v1 y v2 en «sabe»:** la IA tira ahora el dado del crítico siempre (lo toque el
  jugador o no, para que tocar solo cambie esa ocasión), así que las peleas de «sabe» son otras
  aunque juegue igual: sus cifras bailan unos puntos (el 50 %, ±0,5).
