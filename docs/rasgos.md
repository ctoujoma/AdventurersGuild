# Rasgos en el combate (auditoría y propuesta)

Encargo: «Rasgos en el combate» de [`combate-rumbo.md`](combate-rumbo.md) (pendientes fuera de R1–R4).
Fase 1 (propuesta), cerrada; fase 2 (programarlo), al final. Lo decidido se copia en `combate-rumbo.md`, sección «Rasgos».
Páginas para decidir: ronda 1, `tools/rasgos-1.html`.

## Cómo funcionan hoy

- **Dónde:** `core/party.ts` (`TraitId`, `TRAIT_EFFECTS`: lo que suman a atributos y habilidades),
  `data/traits.ts` (nombre, tono y frase), textos en `src/textos/<idioma>/rasgos.yaml` (`desc` sin
  Beta, `beta` con Beta).
- **Cuántos:** cada héroe nace con **dos** de los 9 «de nacimiento» (`BORN_TRAITS`, `core/generate.ts`):
  uno a la vista y otro **oculto** (se descubre tras su primer encargo; el gafe, tras su primera pelea con
  Beta). Valiente y cobarde no van juntos. Cada uno de los 9 lo lleva ~2 de cada 9 héroes (22 %).
  Las **secuelas** se ganan: tuerto, cojo y cara cortada por una herida grave (`data/stories.ts`,
  `SCARS`), curtido al volver de perdido (`game.ts`) y vuelto del velo al revivir con el forastero
  (`stranger.ts`).
- **En la pelea (con Beta):** los puntos de habilidad pasan por la tabla fija (`FICHA.tabla`): 1 de
  Combate = +0,8 de golpe; 1 de Supervivencia = +3 de vida; 1 de Arcano = +5 % a habilidades y curas.
  Un héroe de nivel 5 pega ~12 y tiene ~40 de vida: ±2 de Combate es ±13 % de golpe; ±2 de
  Supervivencia, ±15 % de vida.
- **Partida v5 del repo** (14 héroes, `core/fixtures/partida-v5.json`): afortunado 6, leal 5,
  valiente 4, supersticioso 3, gafe 3, arrogante 3, codicioso 2, curtido 2, bebedor 1, cobarde 1.

## Auditoría, uno a uno

| Rasgo | Tono | Fuera de la pelea | En la pelea (Beta) | ¿Pesa? |
| --- | --- | --- | --- | --- |
| Valiente | + | +2 Combate en pruebas; +8 % de herirse en encargos | +1,6 de golpe | Algo (cifra) |
| Cobarde | ± | −2 Combate; si le toca morir, 40 % huye (`COWARD_FLEE`) | −1,6 de golpe; **siempre detrás**, no avanza, sale-pega-vuelve (`core/filas.ts`) | Sí, y choca con «formación por el arma» |
| Codicioso | ± | Se queda el 10 % del oro; +5 de moral si paga ≥ 200 | Nada | No |
| Afortunado | + | Repite una prueba fallida por encargo | Una vez por pelea, el golpe que le tumbaría le deja a 1 | Sí (no se ve) |
| Gafe | − | −5 % a todas las pruebas del grupo (Amparo lo anula) | +3 % de fallos a todo el grupo | Poco y no se ve |
| Bebedor | − | −1 Destreza; +10 de moral con taberna ≥ 2 | −1 Destreza: algo de ritmo, esquiva, crítico y reflejo | Casi nada |
| Leal | + | Nunca deserta; pierde el doble de moral si cae un compañero | Nada | No |
| Arrogante | ± | No va con héroes de menor nivel (grupo y sugerencias) | Nada | No |
| Supersticioso | − | −2 Arcano; «odia las criptas» no hace nada | −10 % a habilidades y curas | Algo; lo de las criptas, nada |
| Tuerto | ± | Secuela: −1 Destreza, +1 Combate; parche en el retrato | +0,8 de golpe, −1 Destreza | Casi nada |
| Cojo | − | Secuela: −2 Supervivencia | −6 de vida | Algo |
| Curtido | + | +2 Supervivencia | +6 de vida | Algo |
| Cara cortada | + | Secuela: +1 Combate; cicatriz en el retrato | +0,8 de golpe | Casi nada |
| Vuelto del velo | ± | +2 Arcano, −1 Fuerza | +10 % a habilidades y curas; −1 Fuerza | Algo |

Conclusiones:

1. **Casi todos son una cifra suelta** (±0,8 a ±1,6 de golpe, ±6 de vida). No cambian cómo pelea el
   héroe ni se notan al verlo.
2. **Cuatro no hacen nada en la pelea** (codicioso, leal, arrogante y lo de las criptas).
3. **Ninguno toca lo nuevo del combate:** colores, reacciones (el abanico de Auto, quién: él, grupo o
   contra), especiales (recarga, aviso, cargados), formación por el arma, ritmo.
4. **El cobarde va contra lo acordado** (formación por el arma) y aún usa el «sale, pega y vuelve» que R1
   quitó a los demás.
5. **No se ven:** el afortunado se salva sin que se note; el gafe hace fallar sin que se sepa por qué.
6. **Pocos y repetidos:** con 9 de nacimiento y 2 por héroe, en un gremio de 14 se repiten mucho.

## Ganchos del combate nuevo (de dónde puede tirar un rasgo)

- **Cifras de la ficha:** golpe, vida, defensa, ritmo, esquiva, crítico, Mente, iniciativa.
- **Reflejo de Auto** (`reflejoDe`: 50 % + Destreza hasta +20 % + Alerta +15 %, tope 85 %): entero, **por
  color** (rojo, naranja, azul, verde, morado, amarillo) o **por quién** (reacciones «él», «grupo» o
  «contra»). En directo, si pulsas a tiempo, siempre llega: un rasgo de reflejo solo pesa en Auto; para el
  directo, mejor la **ventana** (aviso un poco más largo o más corto cuando le apuntan a él).
- **Estados por color:** cuánto dura el veneno, el sangrado, el agarre, el aturdido…
- **Su especial:** recarga, aviso, que empiece cargado, que lo pierda menos al aturdirle.
- **Momentos:** al empezar, al bajar de una parte de la vida (p. ej. 30 %), al caer un compañero, al
  tumbar a un enemigo, contra un jefe, contra una familia (no muertos, bestias, bandidos).
- **Formación y Auto:** a qué línea va (si el arma lo deja), a quién elige de blanco en Auto, si se
  interpone o no.
- **Armas** (lo que decida la sesión de Armas): afinidad con una familia de arma (más golpe o recarga con
  ella), como las maestrías pero de nacimiento.

## Propuesta para los 14 de hoy (ronda 1, por decidir)

Cada uno mantiene lo de fuera; en la pelea, su cifra y **un detalle de conducta** con el sistema nuevo.
Cifras orientativas, a medir con `npm run combate`.

- **Valiente:** +1,6 de golpe. *No retrocede:* +15 % de reflejo en las rojas (bloquear, interponerse) y
  los morados (agarre, aturdir) le duran un 30 % menos. Fuera, se sigue hiriendo más.
- **Cobarde:** va a la línea de su arma (acaba el «siempre detrás»). −1,6 de golpe. *Mira por sí mismo:*
  +15 % de reflejo en las reacciones «él», −15 % en las de «grupo». *Huye a tiempo:* la primera vez que
  baja del 30 % de vida, se retira a la segunda línea 4 s (no le alcanzan los de cuerpo a cuerpo; no
  pega). Fuera, se sigue salvando de morir (40 %).
- **Codicioso:** *Ojo al botín:* +20 % de golpe contra quien huye con botín (regla del ladrón) y en Auto va
  a por él primero; si el encargo paga ≥ 200, +0,8 de golpe.
- **Afortunado:** como hoy (una vez, se queda a 1), pero **se ve**: «¡Suerte!» y un destello.
- **Gafe:** dos opciones: (A) como hoy, +3 % de fallos al grupo, pero cuando falla alguien por él sale
  «¡Gafe!»; (B) más claro: una vez por pelea, la primera reacción a tiempo de un compañero falla
  («¡Gafe!»). Amparo lo anula en las dos.
- **Bebedor:** −1 Destreza. *Valor de taberna:* los primeros 8 s, +15 % de golpe; luego −5 % de reflejo.
- **Leal:** *Por los suyos:* +10 % de reflejo en las reacciones de «grupo»; al caer un compañero, +20 % de
  golpe el resto de la pelea.
- **Arrogante:** *Se luce:* +15 % de golpe contra el jefe o el enemigo con más vida; −10 % de reflejo en
  las de «grupo» (no se mancha por otros).
- **Supersticioso:** −10 % a habilidades. *Odia las criptas* (por fin): contra no muertos, −15 % de golpe
  y su primer golpe sale 1 s más tarde.
- **Tuerto:** +0,8 de golpe, −1 Destreza. *No ve de lejos:* −15 % de reflejo en las naranjas. *Da
  miedo:* +5 % de crítico.
- **Cojo:** −6 de vida. *Lento:* −20 % de esquiva y, si es de cuerpo a cuerpo, tarda un 30 % más en
  llegar a su sitio.
- **Curtido:** +6 de vida. *Hecho al monte:* los verdes (veneno, sangrado, quemadura) le hacen un 30 %
  menos.
- **Cara cortada:** +0,8 de golpe. *Nadie quiere pelea:* los enemigos le eligen menos de blanco
  (peso ×0,7; con Provocar manda Provocar).
- **Vuelto del velo:** +10 % a habilidades, −1 Fuerza. *Ha visto el otro lado:* +20 % de reflejo en los
  morados (maldición, agarre) y los negros (imparables) le quitan un 15 % menos… *(o, más fuerte: una
  vez por pelea, al caer, se levanta a los 3 s con un 15 % de vida; choca con el afortunado).*

## Catálogo de rasgos nuevos (borrador para la ronda 2)

Familias: **carácter** (nacen con él), **cuerpo** (nacen o secuelas), **historia** (se ganan: gestas y
secuelas). Tono: + bueno, − malo, ± mixto. Cifras orientativas.

### Carácter

| Rasgo | Tono | En la pelea | Fuera |
| --- | --- | --- | --- |
| Templado | + | +10 % de reflejo en todo (Auto) | — |
| Impulsivo | ± | Su especial recarga un 15 % antes, pero en Auto a veces lo lanza al blanco equivocado (el más cercano) | — |
| Paciente | + | Su especial empieza la pelea ya cargado | — |
| Nervioso | − | −10 % de reflejo; su aviso es un 20 % más largo (se ve venir) | — |
| Protector | + | +20 % de reflejo en reacciones de «grupo»; si se interpone, +3 de defensa 3 s | — |
| Solitario | ± | +15 % de golpe si no tiene aliados en su línea; −10 % si los tiene | Moral +5 en encargos de 1–2 |
| Fanfarrón | ± | Al empezar, los enemigos le eligen más 6 s (como un Provocar corto) | Fama +1 en éxitos |
| Rencoroso | + | +25 % de golpe contra el último que le hirió | — |
| Sanguinario | ± | Al tumbar a uno, se cura un 5 %; −2 de defensa | Más heridas |
| Glotón | − | — | Come más (gasto de cocina) |
| Charlatán | ± | — | +moral al grupo; −en guardia (se distrae) |
| Madrugador | + | Primer golpe un 30 % antes | Descansa antes |
| Testarudo | ± | Los morados le duran un 40 % menos; no cambia de blanco en Auto | — |
| Piadoso | + | Curas que recibe +15 %; contra no muertos +10 % de golpe | — |
| Calculador | + | +10 % de crítico al blanco que tiene un estado (aturdido, clavado, sangrando) | — |

### Cuerpo

| Rasgo | Tono | En la pelea | Fuera |
| --- | --- | --- | --- |
| Corpulento | ± | +10 de vida, −10 % de esquiva | — |
| Ágil | + | +5 % de esquiva; las naranjas, +15 % de reflejo | — |
| Ojo de halcón | + | Con arma a distancia, +10 % de golpe | Caza |
| Manazas | − | +10 % de fallar el golpe normal | Rompe equipo a veces |
| Zurdo | ± | +10 % de crítico, −5 % de golpe a los que llevan escudo | — |
| Sangre fría | + | Los verdes le hacen un 40 % menos | — |
| Asmático | − | Tras su especial, 1 s sin pegar | — |
| Sordo | ± | −15 % de reflejo (no oye venir); inmune a gritos/rugidos (azules sonoros) | — |
| Manco (secuela) | − | Sin escudo; −10 % de golpe | — |
| Quemado (secuela) | ± | Las quemaduras le hacen un 50 % menos; −5 de vida | — |
| Mordido (secuela, bestias) | ± | +10 % de golpe a bestias; −5 de vida | — |

### Historia (se ganan)

| Rasgo | Cómo | En la pelea |
| --- | --- | --- |
| Matagigantes | Tumba a un jefe | +10 % de golpe contra jefes |
| Superviviente | Último en pie de una pelea ganada | Una vez, a 30 % de vida, +3 de defensa 5 s |
| Marcado por la cripta | Vence a la Reina de la Cripta | +15 % de golpe a no muertos, −2 de Arcano |
| Hermano de armas | 10 encargos con el mismo compañero | Con él en el grupo, +10 % de reflejo de «grupo» por él |
| Veterano de asedios | Defiende 3 asaltos | En el asalto, +2 de defensa |
| Pesadillas | Ve morir a un compañero | −10 % de reflejo; desaparece con el tiempo |
| Domador | Vence a 20 bestias | Las bestias le eligen menos |

### Afines a un arma (si la sesión de Armas lo deja)

Uno por familia de arma (espada, hacha, maza, lanza, arco, puñal, bastón, varita…): «Hijo de herrero»
(maza/martillo), «Cazador» (arco), «Navajero» (puñal)… +10 % de golpe o −10 % de recarga del especial
«va con» esa arma. Pendiente de lo que decida la sesión de Armas.

## Ronda 1, respuestas (24 dic)

1. **Peso:** notable (su cifra y un detalle de conducta). 2. **Tocan:** todo, con mesura (como mucho una
   cosa de conducta por rasgo). 3. **Se ven:** palabra y destello al saltar los que pasan en un momento.
4. **Cuántos:** dos al nacer; con los ganados, hasta cuatro. 5. **Se ganan:** también gestas.
6. **Cobarde:** la línea de su arma y huye a tiempo (al 30 %, 4 s a la segunda línea); sale su palabra y
   una animación o efecto de miedo mientras dura.
7. **Los 14:** vale a todas las propuestas de arriba, que se **suman** a lo de hoy. Gafe, la A («¡Gafe!»
   sale sobre el que lleva el rasgo, solo si el fallo es culpa suya). Vuelto del velo, la B (se levanta
   una vez a los 3 s con un 15 % de vida). Codicioso: vale, pero solo se huye con botín en los asaltos
   (`core/assault.ts`); se rehace en la ronda 2.
8. **Nuevos aprobados:** Paciente, Protector, Rencoroso, Testarudo, Corpulento, Matagigantes e Hijo de
   herrero (este, según la sesión de Armas). Templado, fuera. **Mezcla:** 25 % buenos, 25 % malos, 50 % mixtos.

## Ronda 2, respuestas (24 dic)

`tools/rasgos-2.html`. Este catálogo **sustituye al borrador de arriba**. La mezcla cuenta los de nacimiento.

- **Codicioso:** en los asaltos, +20 % de golpe en la cámara y contra quien lleva oro, y en Auto va a por ese
  primero; en las demás peleas, **10 monedas** por enemigo que tumba él (cifra del usuario; medirlo: la
  auditoría del oro no juega las peleas).
- **Cobarde:** mientras huye tiembla, suda y palidece.
- **Con cuatro ya:** una gesta deja elegir qué ganado sustituye, o rechazarla; una secuela quita al ganado más
  antiguo. Los de nacimiento no se tocan.
- **Reflejo sin Auto:** cambia la recarga de su reacción (+15 % de reflejo, un 15 % antes; −10 %, un 10 % más
  tarde). Vale también para el multijugador, que no tiene Auto. Los de un color o de «grupo» solo cuentan si la
  reacción que lleva es de ese color o de «grupo».
- **Hijo de herrero** (maza): solo nace en guerreros y clérigos, los que llevan maza (sesión de Armas).
- **Fuera:** Despistado (y Templado, de la ronda 1).

**De nacimiento, además de los 9 de hoy y los 6 de la ronda 1:**

| Rasgo | Tono | Efecto |
| --- | --- | --- |
| Piadoso | + | Las curas que recibe le dan un 15 % más; +10 % de golpe contra no muertos. |
| Calculador | + | +10 % de crítico contra un enemigo aturdido, clavado, envenenado o sangrando. |
| Remolón | − | −10 % de reflejo en todo. |
| Manazas | − | Falla un 8 % más de golpes normales. |
| Asmático | − | Tras soltar su especial, se queda 1 s sin pegar, recuperando el aire. |
| Enfermizo | − | El veneno, el sangrado y las quemaduras le duran un 30 % más. |
| Aletargado | − | Empieza tarde: los primeros 2 s de la pelea no hace nada. |
| Quejica | − | Por debajo de media vida se queja tanto que los enemigos van más a por él. |
| Impulsivo | ± | Su especial recarga un 15 % antes; −10 % de reflejo. |
| Solitario | ± | +15 % de golpe si está solo en su línea; −10 % si tiene a alguien al lado. |
| Fanfarrón | ± | Los primeros 6 s los enemigos van más a por él; mientras, +3 de defensa. |
| Sanguinario | ± | Al tumbar a un enemigo recupera un 5 % de vida; −2 de defensa. |
| Menudo | ± | +6 % de esquiva; −8 de vida. |
| Zurdo | ± | +8 % de crítico; −5 % de golpe. |
| Duro de oído | ± | El aturdimiento le dura la mitad; −15 % de reflejo en los azules (los que dan a varios). |
| Vista cansada | ± | Ve bien de lejos y mal de cerca: +15 % de reflejo en los naranjas, −15 % en los rojos. |
| Perfeccionista | ± | Su especial hace un 20 % más; tarda un 20 % más en prepararlo. |
| Temerario | ± | Por debajo de media vida, +20 % de golpe y −3 de defensa. |
| Compasivo | ± | Sus curas y protecciones dan un 15 % más; −15 % de golpe a enemigos con menos del 30 % de vida. |
| Pirómano | ± | Las quemaduras que causa hacen un 25 % más; las que recibe, también. |
| Envidioso | ± | Cuando un compañero tumba a un enemigo, +15 % de golpe 6 s; −10 % de reflejo en las reacciones de «grupo». |

**Ganados, además de Matagigantes y las secuelas de hoy:**

| Rasgo | Tono | Efecto | Cómo |
| --- | --- | --- | --- |
| Superviviente | + | +3 de defensa durante 5 s la primera vez que baja del 30 % de vida. | Gesta: ganar una pelea siendo el último en pie |
| Hermano de armas | + | Si va con ese compañero, +10 % de reflejo en las reacciones de «grupo» los dos. | Gesta: 10 encargos con el mismo compañero |
| Defensor de la casa | + | +2 de defensa en los asaltos a la taberna. | Gesta: tumbar a 25 bandidos en asaltos |
| Domador | + | Las bestias le eligen menos de blanco (×0,7). | Gesta: tumbar a 35 bestias |
| Marcado por la cripta | ± | +15 % de golpe contra no muertos; las curas que recibe le dan un 10 % menos. | Secuela: caer al suelo ante la Reina de la Cripta (historia o expediciones) en una pelea que gana el grupo |
| Quemado | ± | Las quemaduras le hacen la mitad; −5 de vida. | Secuela: herida grave ante un enemigo de fuego |
| Mordido | ± | +10 % de golpe contra bestias; −5 de vida. | Secuela: herida grave ante una bestia |
| Pesadillas | − | −10 % de reflejo en todo. | Secuela: ver morir a un compañero |

## Ronda 3, respuestas (24 dic): catálogo cerrado

`tools/rasgos-3.html`. Las tablas de arriba ya llevan estos cambios.

- **Nombres:** Nervioso pasa a **Remolón** y Dormilón a **Aletargado**. El malo que faltaba: **Quejica**.
  Con él, 36 de nacimiento: 9 buenos, 9 malos y 18 mixtos.
- **Hermano de armas:** lo ganan los dos a la vez, uno por héroe como mucho; se guarda el compañero y la ficha
  dice «Hermano de armas de {nombre}». Si muere, se convierte en **Pesadillas, y su descripción dice que es por
  la muerte de su hermano de armas**; si se marcha, se pierde.
- **Defensor de la casa:** por méritos, 25 bandidos tumbados en asaltos (cada héroe lleva su cuenta).
- **Marcado por la cripta:** es una secuela, mixta como estaba: solo para quien cae ante la Reina, si el grupo
  gana. Como secuela, con cuatro rasgos quita al ganado más antiguo.
- **Matagigantes:** uno por pelea, para quien da el último golpe a un jefe. **Al acabar la pelea se avisa:**
  tal héroe, por dar el golpe final, ha ganado ese rasgo.

Fase 1 cerrada. **Al programarlo:** guardar por héroe las cuentas de las gestas (encargos con cada compañero,
bandidos en asaltos, bestias), que hoy no existen; textos es/en; todo tras Beta; medir con `npm run combate` y
`npm run ritmo`.

## Fase 2: cómo está hecho y qué mide

- **Código:** cifras en `core/rasgos.ts` (`RASGOS_PELEA`, las fijas; `MOMENTO`, las que saltan); ficha en
  `core/ficha.ts`; momentos en `core/fight.ts` (`salta`, suceso `rasgo`); al nacer, `core/generate.ts`
  (`BORN_BETA`); palabras y colores de la escena en `world/rasgos.ts`. Sin Beta, o en una pelea guardada sin
  `rasgos` en la unidad, todo sigue igual.
- **Criterios tomados al programar:** la esquiva se resta en puntos, con suelo 0; el cobarde solo huye si le
  han herido en esa pelea y queda otro en pie, y pierde el especial que cargaba; si el del velo es el último, la
  pelea le espera; si se gana antes de los 3 s, se levanta; el codicioso cobra una vez por enemigo y nunca en
  los asaltos; los segundos son los que ve el jugador.
- **Medir:** `npm run rasgos` (`--n`, `--solo a,b`, `--parte 1/4`): puntos de victoria frente a no llevar nada.

Puntos de victoria (60 peleas por casilla, ruido de unos ±3), antes → después:

| Rasgo | Antes | Después | | Nuevo | Puntos | | Nuevo | Puntos |
| --- | ---: | ---: | --- | --- | ---: | --- | --- | ---: |
| Velo | +6,2 | +20,4 | | Corpulento | +12,3 | | Superviviente | +2,3 |
| Valiente | +12,1 | +13,9 | | Rencoroso | +10,9 | | Hermano | +2,2 |
| Curtido | +9,4 | +10,6 | | Perfeccionista | +10,7 | | Solitario | +2,1 |
| Arrogante | 0 | +10,3 | | Piadoso | +9,0 | | Envidioso, cripta | +1,3 |
| Tuerto | +7,4 | +10,1 | | Protector | +8,7 | | Mordido | +1,1 |
| Afortunado | +9,4 | +9,3 | | Paciente | +7,7 | | Domador | −2,0 |
| Leal | 0 | +8,8 | | Impulsivo | +6,8 | | Aletargado | −2,2 |
| Cortado | +6,9 | +5,7 | | Herrero | +5,5 | | Menudo | −2,3 |
| Bebedor | +2,8 | −1,8 | | Fanfarrón | +4,9 | | Asmático | −3,3 |
| Gafe | +0,3 | +0,7 | | Zurdo | +4,6 | | Quemado | −5,8 |
| Cojo | −6,8 | −8,2 | | Matagigantes | +3,6 | | Sanguinario | −6,2 |
| Supersticioso | −4,8 | −8,7 | | Compasivo | +2,6 | | Los demás | entre −1 y +1 |
| Cobarde | −9,4 | −12,8 | | | | | | |

- **Tras la ronda 4** (90 peleas): velo, cobarde y bebedor de la tabla ya son los nuevos (10 % de vida; 3 s al 20 %; 5 s y
  +10 %). Del cobarde, huir cuesta unos 3 puntos (sin huir, −10,1): el resto es su −2 de Combate de siempre. El bebedor quedó
  luego con azar (abajo).
- **Bebedor, con azar (decidido):** a cara o cruz en cada pelea, +20 % de golpe («¡Hip!») o −20 % («¡Qué resaca!»), toda la
  pelea; de media, −1,8 puntos (150 peleas): dentro del ruido, casi nada.
- **Alternativas medidas antes:** velo que se levanta con un 5 % de vida, +19,7; cobarde que recupera un 10 % de vida al
  huir, −6,4; cobarde con 2,5 s y al 20 %, −11,7; bebedor con 5 s y +10 %, +3,2.
- **Oro del codicioso:** unas 10 monedas por encargo (paga media de 100 a 150, de la que se queda el 10 %) y de 2 a 10
  por pelea de expedición: casi se compensa.
- **Dificultad general** (`npm run combate -- --rapido`, antes → después, media de cada grupo de tablas): jefes, tablón
  y ladrón, menos de 1 punto de victorias de diferencia; asalto, aguantan 70,1 → 70,7 % y les saquean 29,9 → 29,3 %.
  Con `npm run ritmo` (trío fijo, 20 peleas), los encargos normales ganan de 1 a 6 puntos más y las peleas duran casi lo
  mismo.

### Jefes y oro, antes → después (tras la ronda 4)

Jefes con Auto (`ritmo --jefes --n 300`, trío fijo con su equipo; victorias por nivel). Objetivo: 60–70 %.

| Jefe | nv 1 | nv 5 | nv 10 | nv 15 | Media nv 5–15 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bestia | 73 → 77 | 60 → 63 | 73 → 76 | 74 → 78 | 69 → 72 |
| Ahogado | 44 → 43 | 54 → 58 | 64 → 67 | 69 → 72 | 62 → 66 |
| Sierpe | 50 → 55 | 55 → 61 | 69 → 72 | 71 → 74 | 65 → 69 |
| Jabalí | 47 → 49 | 53 → 52 | 65 → 70 | 67 → 72 | 62 → 65 |
| Reina | 10 → 14 | 64 → 66 | 52 → 57 | 56 → 60 | 57 → 61 |
| Dragona | 44 → 46 | 64 → 68 | 62 → 68 | 65 → 71 | 64 → 69 |

Suben unos 3–4 puntos; de media solo la Bestia sale del rango (72 %) y a nivel 15 se pasan casi todos por poco.

Oro (`tools/auditoria-oro.ts` con Beta puesta a mano, que de serie va sin ella; 24 partidas de 120 días libres): los encargos
dejan un **18 % más** (95.400 → 112.900 por partida) y los sueldos suben un 15 %. Las monedas del Codicioso no pesan (sin ellas,
112.100): unos dos tercios vienen de lo que ahora hacen los rasgos de antes y el resto, de los nuevos. Sin ajustar, por decidir.

### Los que se ganan (`core/gestas.ts`)

Solo con Beta. Lo contado va en `Hero.gestas`; lo ganado, en `Report.gana` (o en la pelea del diario de una expedición),
en las chapas del informe y en el resultado de la pelea (`ui/FightResult.tsx`). Elegir cuál deja: `ui/EligeGesta.tsx`,
en el resultado y en la ficha, cuando se quiera (acción `gesta`); mientras, una marca «!» en su retrato.

- **Gestas:** Matagigantes (último golpe a un jefe, si se gana), Superviviente (ganar siendo el último en pie, con al
  menos dos en el grupo), Defensor (25 bandidos en asaltos), Domador (35 bestias) y Hermano (10 encargos juntos).
- **Secuelas:** Tuerto, Cojo, Cortado, Curtido y Velo (como hoy), Cripta (caer ante la Reina en una pelea ganada),
  Mordido (caer ante bestias, el 20 % de las veces, decidido) y Pesadillas (ver morir a otro).
- **Con cuatro:** la gesta espera; una secuela quita el ganado más antiguo. Los de nacimiento no se tocan. Una gesta
  rechazada no vuelve, salvo Hermano: la pierden los dos y vuelven a contar.
- **Camino de una gesta:** en la ficha, translúcido; al tocarlo, el progreso. Más adelante se oculta (lo pidió así para probar).

### Pendiente: fuego

Hoy queman el Muro de llamas del mago y la Flecha incendiaria del explorador (1,5 veces su golpe en 5 s). Falta que la
Bola de fuego queme y que haya enemigos que quemen (alientos y demás). Hasta entonces **Pirómano** no sale al nacer y **Quemado** no se gana; están hechos en el motor.
