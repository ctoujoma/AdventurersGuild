# Asedio: asaltar nosotros, y pulir el asalto de hoy

Encargo del usuario (30 dic): (1) asaltar bases de bandidos con salas, como una taberna, tomándolas una a una;
(2) más adelante, asaltar tabernas de amigos; (3) de paso, pulir el asalto de hoy para que sea simétrico (se puede
jugar desde los dos lados), con papeles distintos para quien ataca y quien defiende.

**Estado: propuesta. No hay nada programado en el juego.** Las 22 decisiones están en la página
[«Asaltar nosotros: decisiones»](https://claude.ai/artifact/7viM7r3z6hD9yjNTNopKfK) (fuente:
`tools/asedio-decisiones/`; las respuestas se leen en su base de datos, colección `respuestas`). Hasta que conteste,
lo marcado «propuesta» no está decidido.

Si algo choca, manda [`combate-rumbo.md`](../combate-rumbo.md). El sistema de combate lo lleva otra sesión: nada de
tocar `core/fight.ts`, especiales, clases ni equilibrio sin avisar al usuario y sin un PR pequeño aparte.
`src/core/motor/v1` está congelado. Todo lo nuevo, detrás de la Beta, y las partidas guardadas siguen cargando.

## Decidido (no se reabre)

- El primer objetivo es la base de la banda que te asaltó, para recuperar lo robado. Después, los parajes de las
  expediciones (cueva, mina, torre, ruinas), la guarida y la taberna rival.
- El campamento tiene salas, como una taberna.
- Un solo motor de combate para todo.
- Como mucho 6 bandidos por asalto, dos líneas de pelea y mandos en la escena.
- Entre jugadores: marca PvP o PvE (quien es PvE ni asalta ni le asaltan, y cambiarla tiene espera), tope de botín y
  tregua. En línea la pelea no se puede frenar.
- Antes de programar cada parte con interfaz, maqueta. Nada creativo sin el visto bueno del usuario.
- Aprobado antes y aún sin hacer: gente a distancia en el balcón del recibidor durante el asedio (F5 de
  [`combate.md`](combate.md)); falta cuántos caben, su alcance y si los atacantes pueden subir.

## Auditoría del asalto de hoy

### Comprobado

Con `tools/asedio.ts`: 200 asaltos por fila, 6 héroes de nivel 8 sin equipo ni trabajadores, taberna de 8 salas, bandas
por turno. «Aguanta» = sin saqueo.

| Fuerza de la banda (2 en la puerta) | 24 | 32 | 40 | 48 | 56 | 64 | 72 | 80 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aguanta | 100 % | 100 % | 100 % | 94 % | 69 % | 63 % | 58 % | 48 % |

- **Se pelea en una sola sala.** Con guardias, en el patio; sin ellos, en la cámara; nunca en las de paso. La primera
  pelea decide siempre, en 17–21 s con bandas flojas. (Excepción: en una taberna grande, con 1 en la puerta y 2 en la
  cámara, se pelea en 2 salas.)
- **No hay término medio.** «Se llevaron algo» sale 0 % en todas las filas de `npm run combate -- --modo asalto`, y
  persiguiendo no se recupera nada.
- **Mejorar la casa casi no sirve.** Recibidor a 3, cámara a 4 o la cámara junto a la puerta: 0 puntos de diferencia.
  Sí cuentan la gente despierta y la empalizada.

| Fuerza 56 | Aguanta |
| --- | --- |
| Sin guardias | 49 % |
| 2 en la puerta | 67 % |
| 2 en la cámara | 73 % |
| 2 en la puerta y empalizada 1 / 3 | 74 / 87 % |
| 4 en la puerta (pide recibidor 3) | 85 % |
| Mandando: todos al recibidor / al salón / a la cámara / al patio | 79 / 73 / 73 / 67 % |
| Mandando: todos al cabecilla / al más tocado | 63 / 67 % |
| Retirar a quien baja del 30 % de vida | 41 %, pero 0,1 en el suelo (frente a 2,9) |

- **Las bandas sí se distinguen** (fuerza 56): Ratas 100, Tuerto 78, Cuervo 72, Mano Negra 57, Lobos 55, Compañía 38 %.
- **La taberna grande no defiende mejor:** 52 % sin guardias y 49 % con 2 en la puerta (duermen más lejos).
- Las filas de 67 y 69 % son la misma defensa en dos tandas: menos de unos 5–7 puntos es azar.

**Qué está atado a «el jugador defiende»** (leído en el código):

- `core/fight.ts`: solo el bando `h` recibe órdenes y especiales (`choices`, `apply`), y mezcla «héroe» con `h`.
- `core/assault.ts`: los bandidos van en un grupo único por una sola ruta (patio, recibidor, cámara) con una sola meta;
  solo los de casa duermen; la empalizada solo ayuda a `h`; solo `e` carga sacos; tope de 150 s.
- `core/raids.ts`: el resultado se aplica a la casa del jugador.
- La escena distingue a los bandidos por su id (`b` y un número), con el patio a la izquierda.

### Tanteo de atacar (orientativo)

4 héroes de nivel 8 contra los mismos 6 bandidos, con el motor de hoy y la vida arrastrada de una sala a otra:

| Fuerza | Los 6 juntos | 2 fuera y, con alarma, 4 | 3 salas | 4 salas | 5 salas |
| --- | --- | --- | --- | --- | --- |
| 56 | 7 % | 16 % | 41 % | 51 % | 63 % |
| 56, curando un 12 % entre salas | 7 % | 23 % | 52 % | 71 % | 83 % |
| 40 | 68 % | 94 % | 100 % | 100 % | 100 % |

Repartir a los bandidos ya hace un asalto jugable, y **la alarma (que acudan juntos o no) es la mejor perilla de
dificultad**. La maqueta (`tools/interfaz-asedio/`) enseña que la escena de hoy admite el asalto con pocos cambios.

### Supuesto, sin comprobar

- Que con equipo, otros niveles y un jugador de verdad se mantiene el orden de las tablas.
- Que la gente nota lo mismo que dicen las cifras (que se decide pronto y la casa no importa): falta preguntarlo.
- Las cifras de atacar no llevan ruido, puertas, sacos ni huida del cabecilla: valen para comparar, no como dificultad.

## Propuesta: atacar

Entre paréntesis, el nombre de la decisión en la página. Va la recomendada; las otras opciones, al final.

**Antes.** Tras cada asalto queda un rastro en el mapa unos 6 días (`encontrar`). Se ve el plano a oscuras; explorador,
torre y sala de mapas destapan salas (`saber`). Un día de camino; al llegar, espera a que lo juegues o se apañan, y
quien va no defiende la casa esa noche (`cuando`). Van cuatro (`cuantos`).

**Durante.** Puerta con ruido, o trampilla o ventana con pícaro o explorador (`entrada`). El grupo entero va a la
puerta que tocas; arrastrando se separa a uno (`mover`). Ruido en tres grados: al tercero acuden todos los que quedan
(`alarma`). Al tomar una sala, un respiro: vendarse, registrar o seguir ya (`respiro`). Con la alarma, el cabecilla
intenta huir con parte del cofre (`cabecilla`). Al retirarse, a los caídos hay que cargarlos, y quien carga no lleva
saco; el que se queda cae prisionero y se le puede rescatar (`caidos`).

**Después.** Un saco por héroe en pie, primero lo robado (`botin`). Si el cabecilla cae, esa banda no vuelve en un
tiempo; si escapa, vuelve antes y más fuerte (`represalia`). Heridas y experiencia, como en las demás peleas.

### Papeles distintos

| | Ataca | Defiende |
| --- | --- | --- |
| Ventaja | Elige por dónde y cuándo | Conoce la casa y es más gente |
| Pega | Pocos, sin repuesto, y el tiempo hace ruido | Repartidos o dormidos, sin saber por dónde vienen |
| Decide antes | Grupo, entrada y cuánto explorar | Quién vigila cada sala y dónde van las trampas |
| Decide durante | Qué puerta, si parar, cuánto cargar, cuándo irse | A quién despierta, qué sala cede, a quién corta el paso |

## Propuesta: la defensa de hoy

Cambia la dificultad a propósito, así que va en su propio PR con tabla de antes y después.

- Entran por dos sitios, para que no se decida todo en el patio (`donde`).
- Salen de uno en uno con su saco y se les puede cortar el paso (`sacos`).
- Puestos por sala y trampas antes de dormir; lo mismo defiende contra amigos con el dueño ausente (`preparar`).
- Que la puerta, la cerradura de la cámara y el plano cuenten: hoy, 0 puntos.

## Propuesta: las bases

Un caserón abandonado con salas del juego, gastadas o en ruinas: entrada con campana, comedor, literas, cocina, almacén,
armería, calabozo, guarida del cabecilla y un escondite. Seis bandidos en total (`seis`: es como leo lo decidido, está
preguntado). Crecen de 3 a 5 y a 7 salas con lo que te roban y tu categoría (`crecer`).

| Banda | Regla propia (`rasgo`) |
| --- | --- |
| Tuerto Garra | De todo un poco: la base de aprender |
| Hermanos Cuervo | Arqueros en los pisos altos |
| Ratas del Vado | Túneles, trampas y el botín repartido |
| Compañía Sin Bandera | Cuartel: guardias por parejas y alarma que funciona |
| Lobos de Hondogrís | Los lobos te huelen: el sigilo dura poco |
| Mano Negra | A oscuras, degolladores escondidos y un cofre falso |

**Se reutiliza:** las salas y su versión en ruinas (nivel 0), los seis aspectos de banda (`art/bandas.ts`), lobos,
degollador, Trampa, sacos y antorchas.

**Hay que dibujar, por orden:** fachada y patio de caserón; campana de alarma; bandidos dormidos; héroe que carga a otro o
un saco; marca de la base en el mapa; calabozo con y sin preso; trampas de sala y trampilla; un estandarte por banda.

## Propuesta: tabernas de amigos (última fase)

- **Copia de defensa** nueva: plano, gente, puestos y trampas. La del Palomar (`retratoDe`) solo lleva el aspecto. Ni oro
  exacto ni datos que no hagan falta.
- Primero contra la copia, con el dueño ausente; en directo después, sin freno (`ausente`).
- El de casa pierde oro con tope y sus héroes no quedan heridos; el que ataca sí. No muere nadie (`perder`).
- **Trampas:** la semilla la pone el puente, hay un intento por copia y el juego del dueño repite el asalto con las mismas
  órdenes; si no sale igual, no cuenta (`trampas`).
- **Abusos que hay que cerrar:** asaltarse entre dos cuentas propias, desconectarse al ir perdiendo, atacar una copia
  vieja, versiones del juego distintas y ensañarse con el mismo amigo (para esto, la tregua).
- **Desde el principio en el motor:** que ataque cualquiera de los dos bandos, y que un asalto se pueda repetir con
  semilla, copia y órdenes.

## Fases (cada una, su PR y jugable por sí sola)

Orden recomendado (`orden`); se puede cambiar por la defensa primero o alternar.

| | Qué | Riesgo |
| --- | --- | --- |
| 1 | `Siege` a partir de `Assault`: papel (ataca o defiende) aparte del bando. No se nota | Cambiar la defensa sin querer |
| 2 | Una base de 3 salas en el Campo de pruebas | Mandos nuevos en el móvil: maqueta antes |
| 3 | Rastro, viaje, botín recuperado e informe | Oro de más (`npm run auditoria`); partidas guardadas |
| 4 | Ruido, puertas y entradas calladas | Que siempre gane el sigilo |
| 5 | Respiro, sacos, caídos y huida del cabecilla | Demasiadas cosas a la vez en pantalla |
| 6 | Las seis bandas, crecimiento y represalia | Arte; que perder te hunda más |
| 7 | Mejoras de la defensa | Cambia la dificultad, a propósito |
| 8 | Amigos, sin nada en juego | Que las dos máquinas no calculen lo mismo |
| 9 | Botín, tregua y marca PvP o PvE | Abusos |
| 10 | Amigos en directo | Cortes de red |

Después: parajes, guarida y taberna rival.

**Motor común.** Contra bandidos (fases 1 a 7) creo que basta `assault.ts`, sin tocar `fight.ts`. Héroes contra héroes
(fase 8) pide el espejo que ya usa el duelo: PR pequeño aparte, avisando antes.

**Cómo se comprueba que la defensa no cambia (fases 1 a 6):** cientos de asaltos con la misma semilla y las mismas órdenes
antes y después, con el registro idéntico golpe a golpe; `peleas.test.ts` igual; y las mismas tablas en
`npm run combate -- --tabla asalto-aguante` y `tools/asedio.ts`.

## Herramientas

- `node tools/textos/esbuild.mjs tools/asedio.ts <salida> <parte> [N] [fuerza]`: las cifras de arriba. Partes: `fuerza`,
  `defensa`, `casas`, `bandas`, `mando` y `salas`.
- `npx vite build -c tools/interfaz-asedio/vite.config.ts` y
  `node tools/interfaz-asedio/fotos.mjs <carpeta> <plano|ataque|hoy> [ancho] [alto] [escala]`: la maqueta y sus fotos.
- `tools/asedio-decisiones/`: la página (`datos.js` lleva las opciones y las cifras).

## Falta

- [ ] Que el usuario conteste la página.
- [ ] Pasar aquí lo decidido y lo descartado, con fecha.
- [ ] Maqueta de los mandos de la fase 2, con lo elegido.

## Descartado

**Por el usuario:** nada todavía.

**Por mí, sin llevarlo a la página** (dilo si quieres recuperar alguna):

- Un motor aparte para atacar: ya está decidido que hay uno solo.
- Un campamento al aire libre de tiendas y hoguera: ahora lleva salas.
- Más de seis bandidos para las bases grandes: se pregunta solo si seis son en total o a la vez.

**Opciones no recomendadas, vivas hasta que conteste:** las demás de cada decisión, en `tools/asedio-decisiones/datos.js`.
