# Rework HQ de los héroes: plan

Rehacer los héroes con calco de hojas del usuario, como los enemigos (ver [`enemigos.md`](enemigos.md)).
Estado general del arte en [`plan-arte.md`](plan-arte.md). Los retratos se quedan como están.

## Decidido con el usuario (29 de noviembre)

- **Alcance total, por partes:** primero **A** (fuera de casa, de perfil: visor de expediciones, pelea
  de jefe, tira de encargos); si gusta, **B** (la casa: frente, espaldas, tres cuartos, escalera,
  sentado, cama, beber…, y oficios y visitantes).
- **Retratos:** no se tocan.
- **Datos:** no cambian. `HeroLook` y `HeroMarks` sirven tal cual; no se sube `SAVE_VERSION`.
- **Láminas de revisión:** con un nombre corto bajo cada fotograma (`gue·andar_3`).

## Hoy

- Héroes de cabezón: cuerpo 16×22 (+4 de sombrero), cabeza casi la mitad. El contrabandista
  calcado mide 25 px con proporciones de persona: juntos chocan.
- `src/art/heroes/`: capas por traje (`layers.ts` de frente, `layersSide.ts` de perfil), pelo,
  barba, tocados, equipo por nivel (`gear.ts`) y sastrería (`sastre.ts`). Lo mismo dibuja a
  oficios y visitantes (15 trajes).
- Poses: ~20 de casa (`heroSprites`), 8 tiempos de andar y 5 de pelea (`fightSprites`), con el arma
  aparte girando en la mano (`HAND`, `SWING`, `world/weapons.ts`).
- Un arma por clase (`KITS` en `world/battle.ts`): guerrero espada y escudo, pícaro dos dagas,
  mago bastón, clérigo maza, explorador arco.

## Cómo se construye

1. **Una hoja base por clase y sexo** (10). Ver «Hojas» abajo.
2. **Calco** con `tools/bocetos/enemigos/encoge.py` → `directo()`, anclado en los pies, a **24 px**
   de alto (sin tocado). Un píxel por cada ~7 de la hoja.
3. **Recolor por familias** de la base (como `recolor`/`ExpFoe.looks` del contrabandista):
   - piel → los 6 tonos de `SKIN`;
   - ropa → color de la clase o tinte de la sastrería (`TINTS`);
   - metal → nivel del equipo (`METAL`, `TRIM`, `ACCENT` de `tiers.ts`).
4. **Capas a mano a 24 px**, colocadas con **anclas por fotograma** (cabeza, cuello, espalda, mano,
   cintura, pies) que se sacan del calco y se revisan en lámina:
   - pelo (6 peinados × 6 colores), barba, tocados (casco, capucha, sombrero, gorra, boina…);
   - equipo: coraza, capa, escudo, amuleto, botas, ganzúas, varita, legendarios propios, corona;
   - sastrería: capa, tabardo, faja, bufanda.
5. **Si una capa no casa** (capa o coraza en la caída o en un ataque abierto), se pide una hoja
   extra solo de esa pieza sobre la misma figura. Nada de forzarla.
6. Se pierde fuera de casa (la cara son 2–3 px): cejas, boca, pecas. Siguen en casa y retrato.

## Hojas (fase A)

Una por clase y sexo: `guerrero_m`, `guerrero_f`, `picaro_m`, … Mirando a la derecha, figura de
~160 px, fondo transparente, el mismo personaje en todas las filas.

| Fila | Fotogramas | Nota |
| --- | --- | --- |
| quieto | 5 | respirar |
| andar | 8 | un ciclo completo |
| ataque | 6 | con el arma de su clase |
| herido | 4 | recula |
| caída | 6 | hasta quedar tendido |
| celebrar | 4 | brazo en alto o saltito |

Calvo, sin tocado; ropa de un solo color fuerte; piel de tono medio; metal gris. Plantilla con
casillas y nombres: `hoja-guia.png` (se rehace con el guion de etiquetas si hace falta).

## Fases (un PR cada una, contra `main`)

- [ ] **0. Prueba con el guerrero** (solo herramienta y lámina, sin tocar el juego): calco,
      recolor, capas de pelo y equipo; lámina con nombres de ~12 combinaciones y GIF por pose.
      Visto bueno antes de calcar las otras 9.
- [ ] **1. Visor de expediciones** (`world/visor/gente.ts`, `fuego.ts`, `sucesos.ts`): andar,
      pelear, herido, caída, celebrar, las 5 clases. Coordinar con el agente de expediciones.
- [ ] **2. Pelea de jefe** (`world/battle.ts`): el arma viene dibujada; deja de girar en la mano.
      Los efectos (curar, flechas, chispas) siguen.
- [ ] **3. Tira de encargos** (`world/tripStrip.ts`).
- [ ] **4. Decidir B** (la casa) y pedir sus hojas: frente, espaldas, tres cuartos, sentado, cama;
      y los oficios y visitantes. Coordinar con el agente principal (salas).

## Riesgos

- Hojas de IA incoherentes entre clases (proporción, grosor de línea): pedir todas con el mismo
  texto y la misma plantilla; descartar fotogramas que no casen y hacer los que falten sintéticos.
- Anclas de las capas en poses raras (caída): revisar en lámina; hoja extra si hace falta.
- Contrabandista a 25 px y héroes a 24: los enemigos humanos, «como mucho unos píxeles más».

## Primera hoja del guerrero (29 de noviembre): lo aprendido

- El tamaño y el detalle de la hoja valen (figura de 162 px → 24 px, un píxel por cada 6,75).
- **Proporciones:** el prompt pedía «7 cabezas» y salió un hombre esbelto que no casa con los
  enemigos calcados (más robustos, cabeza algo grande, hombros anchos). Se pide otra pasada con las
  proporciones de la hoja de referencia.
- **Andar:** los 8 fotogramas salieron casi iguales (piernas siempre abiertas): pedir un ciclo que
  alterne piernas separadas y juntas, y pantalón de color medio (el oscuro se funde con el contorno).
- **Contorno:** el negro de `borde=True` pesa; mejor fino, del tono oscuro de cada zona.
- **Armas:** calcadas a 24 px no se leen. Se borran de la hoja (guardando empuñadura y ángulo) y
  se pintan encima a 24 px: así sale espada, hacha o maza de la misma hoja, con el color de su nivel.
  Donde la hoja no trae arma (andar, herido), envainada al cinto. Anclas: automáticas con repaso a mano.
- Sin armadura ni escudo en la hoja: van como capa del equipo.

## Segunda hoja del guerrero: dirección de estilo (29 de noviembre) — en pausa

- Proporciones robustas (~5 cabezas, hombros anchos): **casan** con el contrabandista (24 px, mismo
  ancho). Es la dirección de estilo. El usuario: «mucho mejor».
- Quieto calcado con contorno fino, espada pintada a 24 px y **colores estables** entre fotogramas
  (11 colores; lo que casi no cambia, igual que en la mayoría de fotogramas).
- La hoja trae errores de la espada (cambia de mano, se duplica) en otras filas: da igual porque
  se pinta encima; se marcan a mano empuñadura y ángulo y se descartan los peores fotogramas.
- Hoja sin fondo transparente (crema): se quita por distancia al color del fondo.
- Pausa hasta poder generar más hojas. Guiones de la prueba: fuera de git (borrador del agente);
  al retomarlo, pasarlos a `tools/bocetos/heroes/`.
