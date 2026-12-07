# Cifras del combate (`npm run combate`)

7 de diciembre. Fase F0 del rework del combate (decisión CB15, [`propuesta-combate.md`](propuesta-combate.md)
en su rama): curvas de victoria **con el motor real**, para que cada PR de reglas enseñe el antes y
el después. Las cifras de abajo son las de `main` hoy, sin tocar el juego. Referencia en JSON:
[`combate-cifras.json`](combate-cifras.json) (contra ella comparan los PR siguientes).

## Cómo se usa

```
npm run combate                              # todo, en tablas (~2 min)
npm run combate -- --rapido                  # la quinta parte de peleas (~25 s), para iterar
npm run combate -- --modo jefe,asalto        # auditoria, jefe, expedicion, asalto, ladron, encargo
npm run combate -- --tabla jefe-nv5 --filtro "sin equipo"
npm run combate -- --resumen                 # por tabla, dónde se gana el 50 % (como las de abajo)
npm run combate -- --md                      # en Markdown (para el PR)
npm run combate -- --json despues.json       # además, en JSON
npm run combate -- --comparar docs/combate-cifras.json despues.json --umbral 3 --md
```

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

Ruido: con 100 peleas, una cifra suelta baila unos ±10 puntos; el punto del 50 % es mucho más
estable (±0,5) y es lo que conviene mirar. Entre antes y después el ruido es menor (mismas peleas).

## Comprobación contra la auditoría (§1 de la propuesta)

Las 14 cifras cuadran exactas. Ojo: la auditoría subía el atributo hasta **10** (no hasta
`ATTR_MAX` = 15, como el juego); sus tablas (`auditoria-*`) lo hacen igual para que salgan, y las
demás usan el tope del juego. Por eso `jefe-nv5` da algo más que la auditoría (tres guerreros a
dificultad 30: 75 % frente a 72 %) y el asalto sin guardias aguanta algo más a 40–44.

| cifra | auditoría | ahora | cuadra |
| --- | ---: | ---: | ---: |
| tres guerreros, ahogado dif 30 | 72 | 72 | sí |
| dos guerreros y un clérigo | 41 | 41 | sí |
| sin dos guerreros (el mejor) | 1 | 1 | sí |
| sin guerrero | 0 | 0 | sí |
| bestia dif 18 | 96 | 96 | sí |
| bestia dif 20 | 53 | 53 | sí |
| bestia dif 22 | 8 | 8 | sí |
| bestia dif 20, tocando 1 crítico | 36 | 36 | sí |
| asalto 36, sin guardias | 98 | 98 | sí |
| asalto 44, sin guardias | 18 | 18 | sí |
| asalto 44, dos guardias | 100 | 100 | sí |
| asalto 52, dos guardias | 3 | 3 | sí |
| caídos, guardias en la puerta | 0.2 | 0.2 | sí |
| caídos, guardias en la cámara | 2.1 | 2.1 | sí |

### Auditoría §1.2–1.3 · bestia (2 desafíos) contra G+M de nivel 5, sin equipo [auditoria-bestia; 300 peleas por punto]

| dificultad | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G+M · IA | 100 | 100 | 96 | 53 | 8 | 0 | 0 | 0 | 0 | 18.5 | 20.1 | 21.5 | 3.0 |
| G+M · 1 crítico | 100 | 100 | 91 | 36 | 2 | 0 | 0 | 0 | 0 | 18.2 | 19.5 | 20.9 | 2.7 |
| G+M · sabe | 100 | 100 | 100 | 92 | 39 | 5 | 0 | 0 | 0 | 20.3 | 21.6 | 23.1 | 2.8 |

## Tabla principal: los 35 tríos contra el ahogado, nivel 5

Dificultad (media de los 3 desafíos) a la que el trío gana la mitad de las veces; la rampa, de la
primera columna. G guerrero, P pícaro, M mago, C clérigo, E explorador.

|  | sin equipo · IA | sin equipo · sabe | con equipo · IA | con equipo · sabe | rampa (sin equipo · IA) |
| --- | ---: | ---: | ---: | ---: | ---: |
| G+G+G | 32.0 | 35.4 | 34.5 | 37.4 | 6.3 |
| G+G+P | 29.5 | 32.4 | 32.5 | 35.3 | 5.8 |
| G+G+M | 28.1 | 30.9 | 30.0 | 32.7 | 3.6 |
| G+G+C | 30.7 | 33.0 | 32.3 | 34.7 | 5.8 |
| G+G+E | 29.5 | 32.5 | 32.2 | 35.0 | 5.7 |
| G+P+P | 27.5 | 29.3 | 30.1 | 32.1 | 5.0 |
| G+P+M | 24.9 | 27.2 | 27.4 | 29.0 | 4.7 |
| G+P+C | 27.8 | 29.6 | 29.7 | 32.4 | 4.8 |
| G+P+E | 26.2 | 28.4 | 28.6 | 31.2 | 5.3 |
| G+M+M | 23.4 | 24.9 | 24.5 | 26.5 | 4.9 |
| G+M+C | 25.4 | 27.9 | 27.2 | 29.6 | 5.1 |
| G+M+E | 24.4 | 26.2 | 26.6 | 28.3 | 3.9 |
| G+C+C | 27.7 | 30.4 | 29.4 | 32.1 | 5.2 |
| G+C+E | 27.4 | 28.9 | 28.8 | 31.4 | 5.2 |
| G+E+E | 25.3 | 27.3 | 27.4 | 28.6 | 5.4 |
| P+P+P | 23.9 | 24.8 | 26.3 | 27.9 | 3.4 |
| P+P+M | 20.9 | 23.2 | 23.8 | 24.7 | 4.6 |
| P+P+C | 24.1 | 24.9 | 26.3 | 28.1 | 3.5 |
| P+P+E | 23.3 | 24.3 | 24.7 | 26.9 | 4.9 |
| P+M+M | 19.7 | 20.3 | 20.8 | 22.5 | 4.0 |
| P+M+C | 21.1 | 23.4 | 23.7 | 24.5 | 4.9 |
| P+M+E | 20.5 | 22.3 | 22.5 | 23.9 | 3.9 |
| P+C+C | 23.7 | 24.8 | 25.2 | 27.4 | 4.4 |
| P+C+E | 23.3 | 24.8 | 24.6 | 27.0 | 4.9 |
| P+E+E | 21.3 | 23.4 | 23.9 | 24.8 | 5.1 |
| M+M+M | 19.6 | 20.1 | 20.3 | 21.6 | 3.6 |
| M+M+C | 20.0 | 21.1 | 20.8 | 22.9 | 2.9 |
| M+M+E | 20.2 | 21.4 | 21.4 | 23.2 | 2.9 |
| M+C+C | 21.3 | 23.9 | 23.5 | 24.7 | 5.0 |
| M+C+E | 20.6 | 22.6 | 22.8 | 23.8 | 4.0 |
| M+E+E | 20.5 | 22.6 | 22.8 | 23.9 | 3.5 |
| C+C+C | 23.7 | 25.6 | 24.7 | 27.3 | 4.2 |
| C+C+E | 23.7 | 24.7 | 24.9 | 26.3 | 4.1 |
| C+E+E | 21.1 | 23.3 | 23.5 | 24.3 | 5.0 |
| E+E+E | 22.0 | 23.6 | 24.0 | 25.0 | 5.3 |

**Lectura:** con dos o tres guerreros se aguanta 6–12 puntos más que sin ninguno (32 frente a
20–24); el equipo suma 1–3 puntos; jugar bien («sabe»), 0,5–3,5 puntos, que en una curva de 3–6
puntos de ancho son 20–40 de victorias en el punto justo (bestia: 53 → 92 % a dificultad 20);
tocar un crítico resta (ver `jefe-jefes`). La rampa es estrecha en todos (3–6 puntos): un escalón.

## Cada jefe (nivel 5, sin equipo)

Bestia, sierpe, jabalí y dragona dan lo mismo: hoy pelean igual (solo cambian los esbirros: el
ahogado 2, la reina 3).

|  | G+G+G · IA | G+G+G · 1 crítico | G+G+G · sabe | G+C+M · IA | G+C+M · 1 crítico | G+C+M · sabe | P+M+C · IA | P+M+C · 1 crítico | P+M+C · sabe | rampa (G+G+G · IA) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bestia | 31.7 | 30.5 | 35.4 | 25.8 | 25.2 | 28.2 | 21.2 | 20.7 | 23.7 | 5.7 |
| ahogado | 32.0 | 30.8 | 35.4 | 25.7 | 24.8 | 28.2 | 21.1 | 20.4 | 23.4 | 6.3 |
| sierpe | 31.7 | 30.5 | 35.4 | 25.8 | 25.2 | 28.2 | 21.2 | 20.7 | 23.7 | 5.7 |
| jabali | 31.7 | 30.5 | 35.4 | 25.8 | 25.2 | 28.2 | 21.2 | 20.7 | 23.7 | 5.7 |
| reina | 29.4 | 28.7 | 32.2 | 23.8 | 23.5 | 25.1 | 19.8 | 19.7 | 20.9 | 5.2 |
| dragona | 31.7 | 30.5 | 35.4 | 25.8 | 25.2 | 28.2 | 21.2 | 20.7 | 23.7 | 5.7 |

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

### Asalto · G+P+M+C en la taberna de una partida nueva: aguanta (no escapa nadie, %), según guardias [asalto-aguante; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 | 85 % | 50 % | 20 % | rampa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 98 | 43 | 25 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 36.9 | 39.5 | 44.8 | 7.9 |
| 1 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 93 | 75 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 41.8 | 45.4 | 47.1 | 5.3 |
| 2 en la puerta · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 45 | 0 | 0 | 0 | 0 | 0 | 0 | 45.1 | 47.6 | 50.2 | 5.1 |
| 1 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 32.7 | 34.4 | 35.9 | 3.2 |
| 2 en la cámara · nv5 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 63 | 8 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 33.6 | 36.9 | 39.1 | 5.5 |
| 0 en la puerta · nv1 · sin equipo | 100 | 100 | 100 | 100 | 23 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 24.8 | 26.6 | 28.8 | 4.0 |
| 2 en la puerta · nv1 · sin equipo | 100 | 100 | 100 | 100 | 100 | 93 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 32.4 | 34.3 | 35.9 | 3.5 |
| 0 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 48 | 23 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 25.2 | 27.8 | 32.5 | 7.3 |
| 2 en la puerta · nv1 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 32.9 | 35.0 | 37.6 | 4.7 |
| 0 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 85 | 65 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 40.0 | 45.1 | 47.2 | 7.2 |
| 2 en la puerta · nv5 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 78 | 20 | 5 | 10 | 0 | 0 | 0 | 46.7 | 49.9 | 52.0 | 5.3 |
| 0 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 53 | 45 | 38 | 28 | 25 | 20 | 49.3 | 53.5 | >72 |  |
| 2 en la puerta · nv10 · sin equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 95 | >72 | >72 | >72 |  |
| 0 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 93 | 75 | 63 | 68 | 50 | 40 | 53.8 | 68.0 | >72 |  |
| 2 en la puerta · nv10 · con equipo | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | >72 | >72 | >72 |  |

### Asalto · G+P+M+C en la taberna de una partida nueva: héroes en el suelo (media de 4) [asalto-caidos; 40 peleas por punto]

| fuerza | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64 | 68 | 72 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.3 | 0.5 | 1.2 | 2.9 | 3.4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 1 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0 | 0.1 | 0.2 | 0.6 | 1.6 | 1.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la puerta · nv5 · sin equipo | 0 | 0 | 0 | 0.1 | 0.2 | 0.2 | 0.4 | 0.7 | 0.9 | 2.9 | 4 | 4 | 4 | 4 | 4 | 4 |
| 1 en la cámara · nv5 · sin equipo | 0 | 0.2 | 0.2 | 0.6 | 2.6 | 2.7 | 3.8 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 2 en la cámara · nv5 · sin equipo | 0 | 0.6 | 1.2 | 1.9 | 2.1 | 2.1 | 2.9 | 3.9 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |

Los guardias en la cámara siguen siendo peores que ninguno en la puerta (aguanta al 50 % hasta
fuerza 34–37 frente a 39,5) y dejan más héroes en el suelo.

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
