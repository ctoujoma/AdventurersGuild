# Combate: el rumbo nuevo (19 dic)

Sustituye la dirección «leer la intención y elegir la contra a tiempo» (ver
[`combate-inventario.md`](combate-inventario.md)). Todo sigue tras **Beta**. Se decide paso a paso con el
usuario; aquí queda lo acordado y lo pendiente.

## Norte (aprobado)

Autobattler con momentos clave. Casi todo se decide antes (equipo, habilidades equipadas); la pelea
se puede jugar o dejar en «Auto»; el reto está en preparar bien y en aguantar.

## Acordado

1. **Formación automática.** Siguen las dos líneas; cada héroe va a la suya según el **arma** (cuerpo a
   cuerpo delante, distancia detrás). Hasta el rework de armas, el arma de serie de su clase. Se quita la
   formación a mano.
2. **El cuerpo a cuerpo se acerca hasta su alcance y se queda ahí.** Nada de saltar, pegar y volver.
3. **Menos sensación de prisa:** golpes más pausados y peleas más largas (cifras en el paso 3).

## Propuesta (pendiente de confirmar)

4. **Un solo sistema para héroes y enemigos** (pensando en el multijugador: grupo contra grupo, los dos
   lados reaccionan). Cada luchador tiene:
   - **Ataque normal:** sale del arma (necesita el rework de armas).
   - **Ataque especial, con color:** se avisa en la escena con una señal corta de su color (1–2 s), sin
     tarjetas ni barra. Un héroe lleva uno equipado; un jefe puede tener varios.
   - **Reacción, con color:** para el ataque especial de su color. Cada héroe lleva una equipada, así
     que el grupo cubre hasta 4 colores: la estrategia es repartirlos.
   - Los héroes aprenden especiales y reacciones en un árbol por clase, que se investiga en una sala del
     gremio y se equipa en la hoja del héroe.
5. **Colores:** se quedan. El Bestiario dice los colores de cada enemigo y tú eliges qué reacciones
   llevar.
6. **«Auto»** usa los especiales y las reacciones solo. Sin «Auto», los usas tú: el botón de reacción
   solo aparece mientras se avisa un especial enemigo (así no hay 8 botones a la vez). Cuándo se deja
   poner «Auto», lo decide cada tipo de pelea.

## Aprobado después

- **Jefes: suelo y a la medida.** Cada jefe tiene una fuerza mínima pensada para su historia; si el
  grupo la supera, el jefe sube con él (nunca es un paseo).
- **Objetivos (para probar):** pelea normal 30–45 s y ~85 % con «Auto»; jefe 60–90 s, 2–4 especiales
  que se vean venir, ~60–70 % con «Auto». Jugar en directo o acertar los colores da +15–20 puntos.
  Son márgenes, no cifras fijas: un jefe temprano puede durar ~40 s y uno de final de juego, más.
- **«Auto» es una casilla en la pelea.** Usa los especiales y las reacciones solo. Si tocas cualquier
  botón, se apaga entera; se puede volver a marcar. En el multijugador no hay «Auto».
7. **Se va de Beta:** tarjetas e intenciones con antelación, notas de Fausto que paran la pelea,
   «Qué para qué» y la pausa de colocación.

## Aprobado: cómo juega «Auto» y la cola

- **La Alerta decide el abanico de las reacciones en «Auto»** (ver abajo).
- **Especial en cola** (se queda de #366): si lo pulsas mientras recarga, sale en cuanto esté listo; se
  quita tocándolo otra vez. Las reacciones no van en cola: solo valen durante el aviso.

- **Pausa inicial para elegir objetivos, solo donde importa:** en los jefes con esbirros y en el
  multijugador (elegir a quién eliminar primero es pura estrategia). En el resto, la pelea arranca sola
  y el objetivo se puede cambiar en cualquier momento (apaga «Auto»).

## Detalle de «Auto»

- **Reacciones, con abanico:** no salta al instante. Elige un momento al azar dentro del aviso; cuanta
  más **Alerta** tiene el héroe, antes reacciona y más veces llega a tiempo (p. ej. del 50 % al 85 %).
  En directo, si pulsas a tiempo, siempre llega.
- **Especiales:** los lanza en cuanto están listos, sobre el objetivo de su regla de serie. No guarda el
  especial para el mejor momento: eso es lo que gana quien juega en directo.

## Medida de los jefes (19 dic, con Beta)

Cada jefe a la fuerza de su rango (la carta de su historia llega con 8, 140, 200, 250, 320 y 420 de
reputación), encargo de 3 desafíos, contra guerrero + clérigo + maga con el equipo de su nivel; 150
peleas por casilla. Script: `medir_jefes.ts` en el scratchpad (no está en el repo).

| Jefe    | Rango   | Vida | Nv 5        | Nv 10        | Nv 15        |
| ------- | ------- | ---- | ----------- | ------------ | ------------ |
| bestia  | cobre   | 340  | 100 %, 11 s | 100 %, 8 s   | 100 %, 7 s   |
| ahogado | plata   | 285  | 100 %, 13 s | 100 %, 9 s   | 100 %, 8 s   |
| sierpe  | oro     | 515  | 100 %, 17 s | 100 %, 12 s  | 100 %, 10 s  |
| jabalí  | oro     | 504  | 99 %, 17 s  | 100 %, 11 s  | 100 %, 10 s  |
| reina   | leyenda | 347  | 73 %, 19 s  | 100 %, 13 s  | 100 %, 11 s  |
| dragona | leyenda | 564  | 96 %, 19 s  | 100 %, 13 s  | 100 %, 11 s  |

- La fuerza del jefe sale del **rango del gremio**, no del grupo; y el rango acaba en leyenda. Desde
  nivel 10 no hay jefe que se resista.
- Las peleas de jefe duran **7–19 s**.

## Plan de tareas (por orden)

Todo tras Beta; sin Beta, el juego no cambia. Una tarea, un PR contra `main`. Lo que toque la interfaz,
con maqueta antes.

| #   | Tarea                                                                                                                                                                                                                                                          | Depende de |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| R1  | **Limpieza** (hecha). Formación automática (por la clase, hasta tener armas); el cuerpo a cuerpo se acerca y se queda; fuera tarjetas e intenciones, notas que paran, «Qué para qué», la formación a mano y la pausa (se queda solo en jefes con esbirros). | —          |
| R2  | **Ritmo** (hecho, PR #376). Golpes ×1,6 más pausados y vida ×1,8 para todos. La calibración del % pasa a R3b.                                                                                                                                                | R1         |
| R3  | **Especiales y reacciones con color** (un solo sistema para héroes y enemigos): los movimientos de los enemigos pasan a especiales y las respuestas, a reacciones. Aviso corto en la escena, casilla «Auto» con el abanico de la Alerta, especial en cola. De serie, uno de cada por clase. | R2         |
| R3b | **Calibrar la pelea normal** a ~85 % con «Auto» y 30–45 s (hoy 100 %, 26–33 s), ya con R3 para poder jugar en directo. Toca el oro de los encargos con Beta: mirarlo con `npm run auditoria`. | R3 |
| R4  | **Jefes.** Suelo y a la medida (escalan con el grupo hasta nivel máximo); 2–4 especiales por jefe; calibrar a 60–90 s y ~60–70 % con «Auto».                                                                                                                                                              | R3         |

## R3: especiales y reacciones (en curso)

Por partes, cada una con el visto bueno del usuario: (1) reglas del sistema, (2) el pool de
habilidades, (3) los árboles por clase (diseño; la sala va después), (4) implementar. Nada creativo sin
su visto bueno; para decidir y poner ejemplos, una página sencilla.

### Parte 1: reglas (decididas el 20 dic)

Página: https://claude.ai/artifact/RwSEUhNxz61nQVcoBxifwB (fuente: `tools/r3-reglas.html`).

1. **Quién tiene color:** todos los especiales, de héroes y de enemigos; algunos enemigos (sobre todo
   jefes) tienen reacciones. Prepara el multijugador.
2. **Qué significan los colores:** lo que hace el especial; lo para una reacción del mismo color.
   Seis que se paran y uno que no:
   - **rojo:** golpe a uno, cuerpo a cuerpo (se bloquea o se interpone alguien);
   - **naranja:** a uno, a distancia: tiros y proyectiles (se esquiva o se cubre);
   - **azul:** a varios (se protege al grupo);
   - **verde:** daño que dura: veneno, sangrado, quemadura (se limpia);
   - **morado:** te inmoviliza: agarre, aturdir, maldición (se suelta);
   - **amarillo:** hacia los suyos: curarse, protegerse, enfurecerse, invocar (se interrumpe);
   - **negro:** imparable (se aguanta).

   Con una reacción por héroe, ningún grupo cubre los seis: hay que elegir según el enemigo (el
   Bestiario enseña sus colores). Huir con botín deja de ser color (regla del ladrón).
3. **Cuándo se pulsa una reacción:** cuando quieras. Te puedes equivocar de color o pulsarla antes de
   tiempo (eso le da dificultad); la interfaz resalta la que toca durante la ventana. Detalle por
   confirmar: pulsada en falso, se gasta y entra en recarga.
4. **Quién puede reaccionar:** cualquiera del grupo con ese color (la guerrera se interpone por el mago).
5. **Qué pasa al reaccionar a tiempo:** para siempre; el extra (aturdir, contraatacar, curar,
   devolverlo…) lo pone cada reacción. Hace falta una buena base de efectos y «juice» (luz, partículas,
   sonido) para que se vea y se entienda: ver «Catálogo de efectos».
6. **Cuánto dura el aviso:** cada especial el suyo, entre 1,5 y 3 s (de verdad). Los rápidos pegan
   menos; los lentos, más.
7. **Piedra, papel o tijera:** se decide con el rework de armas (como ventaja entre familias de arma en
   el golpe normal, p. ej. pesadas > cortas > mágicas > pesadas; o espada > hacha > lanza > espada). Los
   colores no cambian.

### Parte 2: el pool (borrador, en revisión)

Página: https://claude.ai/artifact/EMJogTvf1yebmci16Lp5sp (fuente: `tools/r3-pool.html`). 25 especiales y
25 reacciones de héroe, por color y clase (de 4 a 6 de cada cosa por clase), con su aviso, su extra y el
arma con la que irían. Se aprueba carta a carta. Después: los especiales de los enemigos por color.

- **Curas de los héroes (para el pool):** especiales amarillos (a uno o a todos) o el extra de una
  reacción.
- **Catálogo de efectos (propuesta, R3c):** por color, una firma común (su luz, sus partículas, su
  sonido) en cuatro momentos: el aviso, el golpe, el «parado» por la reacción y lo que deja (veneno,
  agarre…); y dentro de cada color, la variante de cada especial. Hoy el visor tiene 10 efectos
  (`world/visor/vfx.ts`).
- **R3c en revisión (20 dic):** página https://claude.ai/artifact/1EUKimxCMMHParVtMHHQb4 (fuente:
  `tools/r3c-efectos.html`), con bocetos animados: dónde va el color (A todo del color, B su elemento con
  firma del color, C sin color en la escena), los cuatro momentos (aviso, golpe, parado y lo que deja) y
  los diez que faltan. Después, en otra página, el gesto y el efecto propio de cada ataque del héroe.
  Effekseer (editor de partículas 3D, propuesto por el usuario): no encaja en el visor, que pinta al
  píxel; como mucho, de referencia de ritmo.
- **R3c aprobado (20 dic):** todo «vale»; color B (su elemento, con firma del color), los cuatro
  momentos, los diez y el orden. Nota del usuario: efectos lindos, con *juice*, sin tapar mucho a los
  héroes.
- **R3c pasos 1 y 2 hechos (20 dic):** `world/visor/vfx-r3.ts` con la firma y los cuatro momentos
  (`firma`, `icono`, `golpe` con `lado` para no tapar al golpeado, `parado` con «¡Parado!»,
  `estado`: veneno, clavado, aturdido, sangrado con cifra) y los diez (`arco`, `estela`, `escudo`,
  `desviada`, `muro`, `columna`, `cepo`, `onda`, `circulo`, `daga`; atrapar al vuelo y desgarro, con
  piezas que ya había). Su luz en `lucesDe`. Una capa nueva, `drawFxSuelo` (`vfx.ts`), para lo que va
  en el suelo bajo la gente. La galería mueve a los suyos (`actores`: posturas, pasos, saltos y
  temblor), lleva un segundo héroe si hace falta, el arma en la mano, y un grupo «Los cuatro momentos»
  con el color de la firma a elegir. Ya no falta ninguno. Hojas de fotogramas sin navegador:
  `node tools/textos/esbuild.mjs tools/visor-galeria.ts galeria <carpeta> [ids] [hora] [rumbo]`.
  **Pendiente (parte 4):** llevarlos a la pelea de verdad (`gente.ts`: `drawFxSuelo` antes de pegar a
  la gente, y que el motor diga cuándo avisa, para, deja estado…). **Paso 3:** página aparte con el
  gesto y el efecto propio de cada ataque del héroe, para aprobar antes de hacer nada.
- **R3c paso 3 en revisión (20 dic):** página https://claude.ai/artifact/Ca5Jf2nfQfhZ6v2nkF8sSL (fuente:
  `tools/r3c-gestos.html`; las animaciones, de `tools/r3c-gestos.ts`, que pinta cada gesto con el visor
  de verdad y la galería: `node tools/textos/esbuild.mjs tools/r3c-gestos.ts gestos <carpeta>` y después
  ffmpeg a WebP). Los 25 especiales de héroe del pool, cada uno con gesto y efecto, y dos preguntas: G1,
  gestos sin dibujar nada nuevo en los héroes (las cinco posturas, moverse, el ángulo del arma);
  G2, los especiales de los héroes también avisan. Provisional: la Lluvia usa el granizo; el báculo
  es el bastón.
- **R3c paso 3, respuestas (20 dic):** «vale» a 23 de los 25 gestos. **Bola de fuego:** vale con
  nota (faltaba la bola en sí: era una nube de puntos): hecha, `bola` en `vfx-r3.ts`, maciza por capas
  (blanco, amarillo, naranja y borde rojo), con el borde que tiembla y su cola; las ascuas, de contorno.
  **Después (20 dic):** G1 A (gestos sin dibujar nada nuevo en los héroes: las cinco posturas,
  moverse y el ángulo del arma; B solo si alguna carta se queda corta), G2 sí (los especiales de los
  héroes avisan como los de los enemigos) y Nube tóxica vale con más densidad alrededor de la zona:
  hecha, `nube` en `vfx-r3.ts`. **R3c cerrado:** los 25 gestos aprobados; llevarlos a la pelea es la
  parte 4 (cada especial, su entrada como las de `tools/r3c-gestos.ts`).
- **Armas y habilidades:** cada habilidad lleva un campo opcional «va con…» (tipo de arma), sin
  efecto hasta el rework de armas.
- **Pool aprobado (20 dic):** «vale» a las 50 salvo Zancadilla (pendiente). Notas abiertas, a
  resolver con propuestas y a probar en el campo de pruebas:
  - **Escudazo y Desviar (decidido, de momento):** nombre que valga con y sin escudo (Escudazo →
    «Embestida»); el escudo da un extra y se ve, y la ficha marca la sinergia. Si el catálogo crece,
    se puede pasar a exigir equipo en algunas.
  - **Atrapar al vuelo (vale, a probar):** el proyectil se para en su mano con un destello y vuelve
    al que lo lanzó. Depende de buenos efectos (R3c) para que no quede pobre.
  - **Zancadilla y Puñalada (decidido):** el pícaro salta hasta el blanco aunque esté en la segunda
    línea, pega y vuelve. Es la gracia de la clase (Cuchillo arrojadizo ya llega por ser a distancia).
  - **Llegar a la segunda línea enemiga:** entre los héroes, solo el pícaro (propuesta: exclusiva,
    es su gracia; el guerrero protege y atrae con Provocar). Por confirmar.
  - **Trampa (decidido):** el explorador la pone cuando quiera entre su primera y su segunda línea.
    Protege a los de detrás: el primero que pase a la segunda línea (salto, carga, embestida) cae y
    queda clavado unos segundos sin llegar. Propuesta de detalle: se queda hasta que alguien cae; la
    recarga empieza entonces. Pide que haya enemigos que vayan a la segunda línea (ver especiales de
    los enemigos) y sirve igual contra el pícaro en el multijugador.
  - **Atrapar al vuelo (vale, a probar):** el proyectil se para en su mano con un destello y vuelve
    al que lo lanzó. Depende de buenos efectos (R3c) para que no quede pobre.
  - **Zancadilla y Puñalada (decidido):** el pícaro salta hasta el blanco aunque esté en la segunda
    línea, pega y vuelve. Es la gracia de la clase (Cuchillo arrojadizo ya llega por ser a distancia).
  - **Trampa (pendiente):** propuesta: «atrapado» = no se mueve pero ataca (el cuerpo a cuerpo sin
    nadie al lado no pega; el de distancia sigue tirando).
  - **Blanco tapado:** hoy, un héroe de cuerpo a cuerpo marcado contra uno de la segunda línea guarda
    la marca, pega a uno de delante mientras tanto y va a por su blanco cuando cae la primera línea.
    En pantalla no se ve: avisarlo (p. ej. «tapado») en R3.
  - **Marcar blancos: mejor respuesta visual (pedido del usuario).** Hoy, al marcar a quién ataca un
    héroe, casi no se nota. En R3: que se vea claro quién va a por quién (marca sobre el blanco, línea
    o color del héroe), y el «tapado» de arriba.
  - Árboles: con 5+5 por clase faltan piezas; rellenar con «próximamente» e ir añadiendo.
- **Decidido en la revisión del pool (20 dic):**
  - **El color es cómo llega el golpe, no el arma.** Un naranja (a distancia) no pide arma a
    distancia: el pícaro lanza un cuchillo; la maga y el clérigo, un conjuro.
  - **El arma mejora, no se exige:** sin ella la habilidad funciona; con ella, pega más o recarga antes,
    y se ve (la flecha con arco, el golpe con escudo). Así nadie pierde habilidades del árbol al cambiar
    de equipo. Con el escudo (Interponerse, Escudazo…), igual.
  - **Colores por clase (propuesta, por confirmar):** especiales limitados a 4–5 colores por clase
    (identidad); reacciones: a cada clase le faltan 1–2 colores y entre todas cubren los 6 (el grupo
    importa). El árbol recorta más: un héroe lleva solo unas pocas.

### Parte 2b: especiales de los enemigos (borrador, en revisión)

Página: https://claude.ai/artifact/3SHQcjDdYndXvqXvGx4gxy (fuente: `tools/r3-enemigos.html`). Clases de
enemigo de uso interno (idea del usuario: bruto, tirador, acechador, brujo, sostén, ponzoñoso, jefe),
los 12 movimientos de hoy a los colores nuevos, movimientos nuevos (Salto a la segunda línea, carga que
atraviesa, pisotón, maldición, desgarro, brasas) y variantes (degollador, trasgo cuchillero; los lobos,
acechadores). Ojo: el texto de la Carga dice «a uno de los de atrás», pero solo alcanza a la primera
línea.

Respuestas (20 dic): «vale» a todo salvo dos cambios. Decidido y notas:

- **Clases de enemigo:** las siete, vale.
- **Lobo acechador:** tipo nuevo (los lobos de siempre siguen igual), con un filtro de color (p. ej.
  pardo) sobre el dibujo del lobo, que valga para los normales y los de la sierra. **Trasgo
  cuchillero:** tipo nuevo, un poco más amarillento. **Degollador:** vale.
- **Acechador (decidido):** pocos por pelea. Al saltar queda fuera de su línea y cualquiera de los
  héroes, también los de delante, puede atacarlo (el jugador lo marca). **Auto, sin abusar
  (propuesta):** solo se gira uno (el más cercano de delante, o el que tenga Provocar) y tras un
  momento (~2 s), para que el que se cuela pegue antes. Lo mismo para el pícaro en multijugador; y el
  pícaro, a diferencia del acechador, pega y vuelve.
- **Barrido:** no agrupar; cada uno su especial (ronda 2 en la página, sección 5).
- **Catálogo común (propuesta):** un solo tipo de datos de «especial» para héroes y enemigos (color,
  aviso, a quién, potencia, efecto, efecto visual); en código, pocos efectos; en datos, muchos
  especiales. Hoy van separados (`core/clases.ts` y `core/movimientos.ts`).
- **Furia: negra** (imparable; decidido). **Barrido separado (sección 5):** los ocho, vale.
- **Especiales de dos colores (decidido):** lo para una reacción de cualquiera de los dos colores, y
  a cambio pegan más; el aviso enseña los dos. Sobre todo en jefes; en guardianes (jefes menores de
  zona), como mucho uno; fuera de eso, alguno puntual (Lluvia de ceniza, Nube tóxica). En los árboles,
  algunos «próximamente» podrían serlo.
- **Catálogo común (decidido):** como arriba.
- **Brasas:** también el jabalí de ceniza. **Agarre:** pide
  un buen efecto visual (R3c).

### Parte 3: la forma de los árboles (en revisión)

Página: https://claude.ai/artifact/LFHD54Tst3GyroPoKB8u8E (fuente: `tools/r3-arboles.html`). Seis
preguntas (cuántas lleva un héroe, forma, cómo se abre, mejoras, cambiar lo equipado, huecos
«próximamente») con el árbol del guerrero de ejemplo. Después, el árbol de cada clase.

- **Decidido (20 dic):** cada árbol empieza en un **nodo inicial común** (la pasiva de la clase y su
  especial y su reacción de salida) del que salen las ramas. El **segundo especial**, al nivel 15 (el
  máximo de hoy).
- **Respuestas (20 dic):** 1 D (1 especial y 1 reacción; el segundo especial al 15), 2 B (dos ramas
  de estilo con especiales, reacciones y mejoras), 3 C (la sala investiga para toda la clase; el
  héroe necesita el nivel), 4 B (habilidades y mejoras), 5 A (cambiar libre fuera de la pelea), 6 A
  (huecos «próximamente» visibles, como muestra de cómo se verá el árbol lleno).
- **Notas que abren debate:**
  - **Maestrías de arma** (idea del usuario): nodos de «manejo» de ciertas armas, los que tengan
    sentido en cada clase; cada héroe lleva una activa. Propuesta: una ranura de maestría aparte; el
    detalle, con el rework de armas.
  - **Nodos sin ver:** sin héroe de esa clase al nivel, el nodo sale como «?» con «falta un guerrero
    de nivel X para verlo».
  - **Nodos secretos** (idea del usuario): algunos «?» se encuentran en pergaminos (expediciones,
    historias, misiones). Propuesta: pocos, uno o dos por rama; el pergamino lo descubre y luego se
    investiga (decidido).
  - **Coste de investigar:** oro y tiempo; en algunos, materiales (hierbas), y en los altos,
    cristales. Ver con la economía (`docs/economia.md`).
  - **Mejoras (decidido):** una vez investigada, la tiene todo héroe de la clase que llegue a su
    nivel y lleve esa habilidad, sin equiparla. Solo las maestrías se eligen (una activa).
  - **Una rama a la vez (decidido):** el héroe se compromete con una rama a la vez: lo
    que lleva sale de esa rama o del nodo inicial; se cambia de rama libre fuera de la pelea. Pide
    ramas equilibradas: cada una con al menos 2 especiales y 3 reacciones de colores distintos (el
    ejemplo del guerrero hay que rehacerlo: «Muralla» solo tiene un especial).
    Cada rama es una **subclase**: se enseña en la ficha, junto a la clase.

### Parte 3b: los árboles de las cinco clases (borrador, en revisión)

Página: https://claude.ai/artifact/KvqXYx4eLZFnwQNgw9WRGh (fuente: `tools/r3-arboles-clases.html`).
Ramas propuestas: guerrero Muralla / Rompedor; pícaro Sombra / Ponzoña; mago Elementos / Arcano;
clérigo Sanador / Inquisidor; explorador Arquero / Trampero. Huecos: a Sombra le falta un especial y a
Elementos, una reacción.

**Aprobados los cinco (20 dic).** Más adelante se podrán ampliar o añadir ramas nuevas.

**Campo de pruebas ampliado (decidido, 20 dic; maqueta en revisión):** pantalla aparte desde el menú
principal, solo con Beta (sale de Ajustes), con buen menú de configuración y que crezca sola con
enemigos y jefes nuevos. Tres modos: **Pelea** (montada a mano), **Muñeco** (un héroe lanza sus
especiales a un muñeco, o un enemigo a tu héroe para probar la reacción) y **Efectos** (cada uno solo,
en bucle, sin pelea). Maqueta: https://claude.ai/artifact/9W4sLSZZdgXdW6HFXRWAAj (fuente:
`tools/campo-maqueta.html`). Se hace sobre el motor de hoy y crece con R3. Antes: un modo para desarrollador dentro del juego
(con Beta), sobre el Campo de pruebas de hoy (`core/campo.ts`, en Ajustes): elegir héroes (clase,
nivel, rama, especial y reacción) y enemigos (cualquiera, cuántos, en qué línea); lanzar a mano
cualquier especial; cámara lenta, pausa y repetir; y una galería de efectos por color. Dentro del
juego y no en una página aparte, para usar el motor y el visor de verdad (una página tendría que
copiarlos y se desfasaría). Va al principio de la parte 4: con él se hacen y se revisan los efectos.

**Hecho (20 dic, rama `claude/gifted-mayer-eempkm`):** pantalla desde el título y Ajustes (Beta) con sus tres
pestañas. *Pelea*: contra jefe, enemigo o guardián de rumbo (cuántos, lejanía, fuerza), grupo de serie, del
guardado o a mano (clase, nivel, ataque, respuesta), hora, tiempo, semilla, aguante y Auto. *Efectos*: la
galería por color (desde R3c, con los cuatro momentos y todos los que faltaban), con hora, lugar, velocidad e instante, y la luz de
los ataques (`luces.ts`: cada efecto nuevo necesita su luz en `lucesDe`). *Muñeco*: un enemigo lanza un
movimiento que avisa (de su ficha y fases) a tu héroe y pruebas la reacción con ratón o teclas 1–3 (a
tiempo / antes / tarde / color equivocado, juzgado como el motor; la buena rompe el movimiento), o tu héroe
lanza su ataque al enemigo, que no muere. Pendiente: los jefes de historia en el Muñeco (hoy, solo rumbos y
guardianes; en Pelea sí están) y los gestos de cada ataque (hoy, por arma: es R3c).

Lo que queda de R3, en orden: árboles de cada clase → R3c catálogo de efectos (para el agente de
arte) → parte 4, implementar (PR nuevo tras #376): catálogo común de especiales, colores, reacciones,
ramas y subclase en la ficha, Auto, telegrafía del asalto y respuesta visual al marcar blancos → la
sala del árbol (investigar) va después.

### Parte 4: implementar (en curso, 21 dic)

Por tramos, un PR cada uno, todo tras Beta:

- **4a, los gestos en la pelea (hecho, rama `claude/gifted-mayer-eempkm`):** el motor dice a quién va
  cada especial (`to` en el suceso `skill`, sin cambiar la pelea: las de referencia, iguales) y el
  guion lo apunta (`Act.skill`, `foe`, `ally`). Las 25 cartas aprobadas pasan al juego
  (`world/visor/gestos.ts`: gesto, efecto y `pega`, cuándo cae el golpe del motor), escritas en
  distancias de la escena (`Sitio`) y con `espejo` para el otro lado; la página de gestos las saca de
  ahí (mismos fotogramas que antes). El visor (`gente.ts`) pinta el gesto del especial (postura,
  paso, salto, ángulo del arma, el blanco que retrocede, temblor) y sus efectos, con la capa del
  suelo debajo de la gente. Los 14 del motor de hoy tienen el suyo; la Andanada (no está en el pool)
  sigue como estaba. Hojas sin navegador: `node tools/textos/esbuild.mjs tools/r3-pelea.ts pelea
  <carpeta> [clase:ataque,…] [jefe]` (con `AGUANTE=nadie` sale también Curar).
  **A revisar en el Campo:** el cuerpo a cuerpo ya está pegado (R1), así que la carrera de Embestida
  o Castigo casi no se ve; la Trampa del motor es golpe y aturdir (el cepo, la carta, va con 4b); en
  directo la pelea se sabe 0,4 s antes, así que los que pegan tarde (Trampa, Atadura, Lluvia)
  empiezan algo empezados hasta que haya aviso (4b).
- **4b, el catálogo común y los avisos** (propuesta en revisión: https://claude.ai/artifact/K3QycDG399URgEczVfyPuk, fuente `tools/r3-4b.html`; seis preguntas y las cifras de los once nuevos): un solo tipo de especial para héroes y enemigos (color,
  aviso, a quién, potencia, efecto); los de los héroes avisan como los de los enemigos (G2), con la
  firma y el icono de la carta y su postura de carga; los especiales del pool que faltan en el motor.
  **Respuestas (21 dic):** 1 vale (quieto en su carga, sin golpes normales); 2 la recarga cuenta
  desde que lo pulsa (el ritmo de hoy no cambia); 3 vale (aturdido o caído: lo pierde y recarga);
  4 vale (los nuevos, solo en el Campo hasta los árboles); 5 vale (la Andanada, hasta los árboles);
  6 vale (los añadidos del pool a los de hoy, con R3b). Cartas: vale Golpe brutal, Desgarro,
  Cuchillo, Nube tóxica, Escarcha, Lanza de luz, Atadura, Disparo apuntado, Flecha incendiaria,
  Silbido y Luz sagrada (cifras). Los especiales a uno van al blanco del héroe (el marcado o el de
  Auto), salvo los que dicen otra cosa. **Retoques de dibujo pedidos:** Lanza de luz con forma de
  lanza; Luz sagrada, columna más estrecha, rellena de luz y más lenta; Silbido, que se vea que
  marca a un enemigo (la carta parecía ir a un aliado). **Desgarro:** «sale de su línea» es el
  enemigo que sangra, no el guerrero. Idea del usuario para los árboles: especiales que empiezan
  la pelea ya cargados.
- **4b hecho (rama `claude/gifted-mayer-eempkm`):** los especiales de los héroes avisan (motor en uso,
  con Beta; `Combat.avisoDe`): al pulsarlo (o la IA) empieza la recarga y se queda cargándolo lo de su
  carta (`ATAQUES[id].aviso`, `AVISO` en `core/clases.ts`: 1,5 / 2,2 / 3 s de verdad), quieto y sin
  golpes normales; aturdido, agarrado o caído, lo pierde (suceso `lost`); al acabar sale (`skill`, con
  el efecto de siempre). Suceso `carga` (con `warn` en s de verdad y a quién va). La Andanada, sin
  aviso (pregunta 5). El asalto, aún sin avisos (su pelea no los pide: `avisoDe` da 0). El visor
  apunta las cargas en el guion (`Track.cargas`) y pinta la postura de carga, la firma y el icono de
  la carta (y su `cargaFx`) hasta que empieza la acción, que pega cuando el motor lo suelta: en
  directo el gesto ya sale entero. Los once nuevos, en el motor (`efectoDe` en `core/fight.ts`) con
  las cifras aprobadas, sus textos (es y en) y solo en el Campo (grupo a mano, «Nuevos (solo
  aquí)»; `NUEVOS`, `kitDe` los acepta de su clase). Pruebas: `core/avisos.test.ts`. Peleas de
  referencia v2 grabadas de nuevo.
  **Para R3b (calibrar), no olvidar:** con el aviso los héroes pegan menos (quietos mientras cargan):
  contra los jefes, el punto en que se gana la mitad de las veces baja un 10–15 % (`npm run combate
  -- --modo jefe`). Desgarro: «fuera de su línea» es de camino (ha salido y aún no ha llegado); los
  de cuerpo a cuerpo que se quedan en el frente (R1) no cuentan. Los iconos de los botones de los
  nuevos son prestados (`ATK_ICON`). La tarjeta del héroe no dice aún «cargando» (la recarga baja
  desde que se pulsa).
- **4c, reacciones con color** (las 25 del pool) y su momento «parado». Página para decidir:
  `tools/r3-4c.html` (https://claude.ai/artifact/RqWfiXrFKPBmRzErjw51DT): diez preguntas (colores de
  los enemigos, qué pasa siempre al parar, quién puede, pulsar en falso, usos sin aviso, ataques que
  paran, dónde salen, el «¡Parado!», la IA y los enemigos que cortan avisos), el botón y las 25 cartas.
  **Respuestas (21 dic):** «vale» a todo salvo la 4 (pulsar en falso): se prueba como se propuso
  (se gasta y recarga) y el usuario dice cómo sienta; pero el botón sin aviso no se ve «apagado»
  (raro si se puede pulsar): se ve normal y se enciende y late con el aviso de su color. Notas:
  - Con el árbol (4d): iconos en el recuadro de cada reacción (p. ej. si responde por sí mismo o
    por el grupo).
  - Zancadilla salta a la segunda línea (ya decidido con la Puñalada). Arremeter: solo a los que
    alcanza (primera línea); aprobado al empezar 4c.
  - Para 4d (marcar blancos): en el móvil, arrastrar del héroe al enemigo con una flecha que sigue
    al dedo y se marca al soltar. Propuesta en la página de 4d, con maqueta.

  **4c hecho (21 dic, en el PR del motor 4b):**
  - Motor v2 (solo Beta): familias por color (`ColorR3` en `movimientos.ts`), `RESPUESTAS` con
    color y quién (`el`/`grupo`/`contra`) y las cifras en `RESPUESTA` (`clases.ts`). Al parar:
    el enemigo no suelta, vuelve a recargar y tambalea 0,5 s; fuera el aturdido de 1,5 s y la
    contra ×1,8. Pulsar en falso: evento `fallo`, se gasta y recarga entera («¡Fallo!» gris).
    Sin aviso solo actúan las verdes (limpian el verde del grupo). Puñalada para amarillo; Bola
    rompe la barrera. La IA nunca pulsa en falso.
  - Fuera: levantar caídos (pasa a los árboles), la condición «caído» de las tácticas, `evade`.
  - Visor: «¡Parado!» con el efecto de la galería en el color de la reacción, pausa 0,12 s,
    temblor y sonido `parry`. Botón: se ve normal y late con el aviso de su color.
  - Las 10 nuevas solo en el Campo (`NUEVAS`/`nuevasDe`), con iconos prestados hasta los árboles.
    La Zancadilla no se anima saltando (solo el efecto).
  - El crítico de la ficha ya solo cuenta en Esquivar y Paso atrás.
  - Balance (`npm run combate -- --rapido --modo jefe`): con IA casi igual (±1 s de mediana); el
    jugador que «sabe» pierde bastante (p. ej. dragona G+C+M 34→30 s, ahogado G+C+M 29→22 s) por
    quitar el aturdido y la contra. A calibrar en R3b.
- **4d, la ficha:** ramas y subclase, Auto con el abanico, telegrafía del asalto, marcar blancos
  (y el «tapado»). Página para decidir: `tools/r3-4d.html`
  (https://claude.ai/artifact/41Sf5vKN1P6YTxHx5xKn6Q; la escena de la maqueta, `escena.webp`, no
  está en el repo): 20 puntos, en seis bloques. (1) El árbol en la ficha, con maqueta: cómo se abre
  hasta la sala, rama al 3, dónde se ve, segundo especial al 15, mejoras, los dos huecos (propuesta
  Danza de hojas y Muro de llamas), Levantar en el Sanador al 15, especiales cargados (Trampa y
  Barrera), Escudazo o Embestida y los héroes de ahora. (2) Iconos de quién en el recuadro.
  (3) Auto con el abanico (50 % + Destreza hasta +20 + Alerta +15, tope 85 %) y su efecto en el
  balance. (4) La flecha al arrastrar, la marca, un color por héroe y el tapado. (5) El asalto avisa
  como la pelea. (6) Orden en cuatro PR.
  **Respuestas (21 dic):** «vale» a casi todo. Cambios y notas:
  - **Sin parche hasta la sala:** hasta que exista la sala del árbol, cada héroe lleva solo el nodo
    inicial de su clase (pasiva, especial y reacción de salida). Nada se abre por nivel mientras tanto.
  - **Rama:** sin marcar; el usuario propone elegirla al nivel 5 (muchos héroes se contratan al 3 o
    al 4). Dudas: a qué niveles pasa cada cosa y cómo se elige cada habilidad.
  - **Dónde:** vale, provisional; le preocupa llenar la ficha: ¿panel aparte, con su ventana, para
    elegir qué llevar del árbol?
  - **Más variedad:** pregunta si hacer ramas con más habilidades, cómo quedaría y si el sistema
    está preparado.
  - **Escudazo:** vale, pero ¿qué pasa sin escudo? Queda raro.
  - **Especiales cargados:** vale; un recurso más para dar variedad a los especiales.
  - **Iconos:** vale; dicen también cómo se elige el blanco de la reacción.
  - **Auto:** vale. **Hacia el final de R3, revisar con el usuario si satisface cómo responde Auto**
    (ajustar tras probar).
  - **La marca:** no se queda (todo se llenaría de marcas). Se ve el blanco de un héroe al
    elegirlo. Se mantiene la cámara lenta al elegir un héroe en las peleas sin conexión.
  - **Asalto:** vale; además, **separar a los enemigos** entre ellos (salen apilados y no se ve
    cuántos hay ni qué hace cada uno).
  - **Orden:** vale; pregunta cuándo viene la sala de las ramas.
  - **Segunda vuelta** (dudas de arriba): `tools/r3-4d2.html`
    (https://claude.ai/artifact/5bEq5EpE4zrXqTPqgrMh7v). Cinco puntos: niveles (1 inicial, 5 rama y
    sus dos primeros, 8, 10 mejora, 12, 15 segunda ranura y su nodo), panel «Habilidades» aparte,
    ramas más grandes (primero el sistema: árbol como datos y catálogo común; meta 4+4 por rama),
    Embestida que no pide escudo (con escudo aturde más) y la sala justo después del árbol (4d-2).
    **Respuestas (21 dic): vale a los cinco.** La sala la hace otro agente: encargo en
    [`encargos/sala-arbol.md`](encargos/sala-arbol.md) (reparto: el principal hace 4d-1, el árbol
    como datos, el catálogo común, el nodo inicial y el panel «Habilidades»; el otro, la sala, la
    cola de investigación y llenar lo investigado).
  - **Desbloquear por otras vías (21 dic, decidido):** los **pergaminos son como planos**: cada uno es
    de una habilidad concreta de una clase concreta; quita el «?» de ese nodo y permite
    investigarlo. **Siempre se investiga** en la sala (de momento, también lo que dé una historia o
    un encargo, que lo que da es un pergamino). Todo es para la clase. Pergaminos de expediciones y
    de recompensas de encargos o historias. En 4d-1, cada nodo lleva una **lista de requisitos** en
    sus datos (nivel, investigado, descubierto por pergamino con su id) y la partida guarda qué
    pergaminos se han encontrado y de dónde: una fuente nueva será un dato, sin tocar el árbol
    ni el panel, que dice qué falta («falta un pergamino»).
- **4d-1 hecho (21 dic):** el árbol como datos (`core/arboles.ts`: nodos con requisitos, ramas,
  `puede`/`falta`/`visible`, `ArbolState` en la partida, `LIBRE` para el Campo); el catálogo común
  (cada especial, piezas en `ATAQUES`); `kitDe` por rama, nivel e investigado (sin sala, solo el
  nodo inicial: guerrero Golpe brutal, explorador Disparo apuntado); los héroes de antes guardan la
  rama por lo que llevaban (`migraKit`). Motor: segunda ranura (botón 2 en la carta, `r: 2`,
  `cola 'ataque2'`), mejoras (+25 % y −1 s), Embestida (1 s; con escudo 1,5 s), Trampa y Barrera
  cargadas, y los nuevos Danza de hojas, Levantar y Muro de llamas (con gesto en el visor). Interfaz:
  la línea de la ficha y su botón, el panel «Habilidades» (ranuras, árbol, cambiar rama, al 15
  pregunta cuál cambia; bloqueado si está fuera), iconos de quién (él, grupo, contra) en las
  reacciones, y el truco «Investigar todo el árbol» (Ajustes, modo prueba).
  - **Queda (no perder):** la sala (4d-2, otro agente); los nodos del 15 siguen «próximamente»
    salvo Levantar; los gestos de Danza y Levantar son míos (provisionales hasta el agente de arte);
    los iconos de los nuevos (`ATK_ICON`/`RESP_ICON`) reusan otros; peleas de referencia sin
    cambios (los montajes guardan las unidades); medir balance con el nodo inicial nuevo antes de
    cerrar R3. Luego: Auto, la flecha y el asalto.
- **Revisión del usuario (21 dic), 4d-1 sin PR hasta rehacerlo:**
  - **No gusta cómo se ve** el panel, y el agente no pidió indicación creativa para su aspecto.
    Encargo para una IA de diseño, con capturas y lo que debe caber:
    [`encargos/diseno-habilidades/`](encargos/diseno-habilidades/README.md).
  - **Una rama es una colección de opciones, no un pack:** más de 2 especiales y más de 1 reacción
    por rama (ya era la meta de 4+4; hoy hay 2+2).
  - **Maestría de arma** (*proficiency*; nota del usuario a la forma del árbol, que se había perdido):
    en cada árbol, las de las armas con sentido para la clase; el héroe lleva **una activa**.
    Reservar ya su ranura en el panel y en los datos (`Pieza`).
  - **El árbol, más largo:** con todos al 15 (el máximo) el juego se haría repetitivo.
  - **Fallo:** en móvil, el panel queda bajo la barra de arriba (no se ve cerrar).
  - **Abierto, para el usuario** (después de las propuestas visuales): cómo se alarga más allá del
    15 (más niveles, escalones por investigación o pergaminos…), qué da una maestría de arma y cómo
    se gana, cuántas opciones por rama, y si una mejora investigada vale para toda la clase o solo
    desde su nivel (pregunta suya en la forma del árbol). También los materiales al investigar
    (hierbas; cristales en lo alto), que van a la sala.
- **Diseño elegido (23 dic)**, maqueta en `docs/maquetas/habilidades/` (rama
  `claude/gifted-tesla-pg151d`; `elegida.html`, https://claude.ai/artifact/9Sq2ZAPPSBPvfomh9dzZ1n):
  - **Ficha del héroe: la B.** Primero la ranura; debajo, lo que cabe en ella.
  - **Sala de investigar: la A**, el árbol que crece hacia arriba (la hace su agente, rama
    `claude/stoic-noether-u9qqil`: `sala.js` en la misma carpeta; su nombre, costes, puestos y cola
    siguen sin aprobar).
  - **«Ver el árbol»** en la ficha abre la sala en la clase y la rama del héroe; «atrás» vuelve al
    mismo héroe, en la ranura donde estaba. **Mientras no haya sala** (decidido el 23 dic): abre el
    árbol de la clase solo para mirar.
  - **Elegir o cambiar de rama:** al tocar una rama que no es la suya, un telón tapa ranuras y
    habilidades, la presenta y pide elegirla; al elegir, se abre.
  - Inventado para la maqueta, **no es contenido**: la «rama grande», los escalones I a III y las
    maestrías de arma (la ranura sí se queda, reservada). La carta de la pelea no se ha rediseñado.
  - **Hecho (23 dic, `ui/HeroHabilidades.tsx` y `ui/HeroKit.tsx`):** la ficha B en Cristal y Madera,
    móvil y escritorio. Tapa la ficha entera (arregla lo de quedar bajo la barra en móvil). Ranuras
    especial, especial 2, reacción y maestría (vacía, «esperando»); tira de colores; lista por
    estado (puede llevar, otra rama, falta investigar, falta nivel, secretos) y «Siempre con él»
    (pasiva y mejoras); un toque en lo que puede llevar lo pone en la ranura abierta; el detalle
    dice recarga, aviso, por quién y lo que le falta. «Ver el árbol»: la A solo para mirar, con
    «aquí está» a su nivel. La línea de la ficha, con sus fichas y «N más para elegir».
    Los lemas de Sombra, Ponzoña, Arquero y Trampero (que la maqueta no traía), aprobados por el
    usuario el 23 dic. **Provisional:** los iconos de las pasivas de pícaro, mago y explorador
    (reusan otros).
- **Umbrales de nivel (nota del usuario, 23 dic):** el árbol va por **umbrales de nivel**, y entre
  un umbral y el siguiente puede haber **varias casillas**. Cuando un héroe de la clase pasa un
  umbral, esas casillas se ven y la sala ya puede investigarlas (tarda un tiempo); los héroes por
  debajo del umbral no pueden llevarlas. Encaja con lo de la sala: guardar los nodos **vistos** por
  clase (`ArbolState`), y lo no visto sale como «?» con «falta un <clase> de nivel X».
  **Precisado (23 dic):** se pueden **investigar** en cuanto un héroe de la clase pasa el umbral,
  pero solo los héroes que tienen **ese nivel mínimo** pueden llevarlas.
- **4d-1 fusionado (#398, 23 dic).** Orden acordado: **primero 4d-1b (datos para la sala), luego el
  resto de 4d** (Auto con el abanico, la flecha al elegir blanco, el asalto) y después R3b y R4.
- **4d-1b, datos para la sala (siguiente, agente principal):** lo que la sala del árbol
  (`claude/stoic-noether-u9qqil`, `docs/sala-arbol.md`) leerá y escribirá, en `core/arboles.ts`:
  1. **Alcanzado por clase:** `ArbolState.alcanzado: Partial<Record<ClassId, number>>`, el nivel
     más alto al que ha llegado un héroe de esa clase en el gremio. Sube al contratar o al subir de
     nivel (reductor de `game.ts`) y **no baja** (si el héroe se va o muere, lo visto sigue visto).
     Al cargar una partida vieja se llena con los héroes que tiene (`storage.ts`).
  2. **Umbrales:** cada nodo tiene su `nivel` (el umbral) y puede haber varios por umbral (el modelo
     ya lo admite). Tres preguntas, tres funciones: `vista(n, st)`: alcanzado ≥ umbral (si no, «?»
     con «falta un <clase> de nivel X»); `investigable(n, st)`: vista, con el pergamino si es
     secreto, y aún sin investigar; `puede(n, héroe, st)`: investigado, de su rama y **su propio**
     nivel ≥ umbral (como hoy).
  3. **Estado nuevo en la ficha B:** `oculto` (nadie de la clase ha llegado), distinto de `nivel`
     (lo ve el gremio, pero este héroe aún no tiene el nivel); en la lista, grupo «Nadie ha
     llegado» o dentro de «Falta nivel» con el «?» (decidir viéndolo; mismo dibujo que la maqueta,
     `e-oculto`).
  4. **Maestría de arma, reservada en datos:** `Pieza` `{ k: 'maestria'; arma: ArmaId }`, campo
     `maestria?` en `Kit` y `KitPelea` (una activa), la ranura «a» de la ficha la usa; `limpiaKit`
     la cuida. Sin nodos ni efecto todavía (qué da y cómo se gana: abierto, para el usuario).
  5. **Para la sala:** una función para investigar (`investiga(st, cls, id)`, devuelve el estado
     nuevo) y avisar al agente de la sala de estas funciones (mensaje al usuario para pasarle).
  6. Pruebas (umbral, alcanzado que no baja, migración, maestría en `limpiaKit`), textos es/en, y
     un PR (preguntar novedades: probablemente no, sin sala no se nota).
  **Hecho (23 dic):** `alcanzado` en `ArbolState` (se apunta en `reduce` tras cada acción que
  cambia algo, en `newGame` y al cargar); `llegado`, `vista`, `investigado`, `investigable`,
  `investiga(st, id)` y `alcanza(st, héroes)` en `core/arboles.ts`; estado `oculto` en la ficha («?»
  «Sin descubrir», con candado, en «Falta nivel» y en el árbol; texto «Ningún héroe de esta clase ha
  llegado aún al nivel N»); `Pieza` `maestria` (sin nodos) y `maestria?` en `Kit`/`KitPelea`, que
  `kitDe` y `limpiaKit` solo guardan si es un nodo de maestría que puede llevar. Pruebas en
  `core/arbolSala.test.ts`. Las pastillas de color de cada rama siguen enseñando todos sus colores
  (son la seña de la rama, no de cada nodo).
- **4d-2, Auto con el abanico (hecho, 23 dic):** cada héroe tiene su `reflejo` (`reflejoDe` en
  `core/ficha.ts`, `FICHA.reflejo`): 50 % de base, la Destreza suma +2 % por punto sobre 5 (hasta
  +20 %, con 15), la Alerta (`ambush`) +15 %, tope 85 %. Al avisar un enemigo, cada héroe sin tocar
  que lo pararía (sus tácticas) tira su reflejo; de los que llegan, reacciona el que antes, en un
  momento al azar dentro del aviso (`momento` en `core/fight.ts`: con el 50 %, todo el aviso; con
  el 85 %, el primer 65 %), nunca a menos de 0,1 s del final. Si nadie llega, no pulsa. Antes: 30 %
  a 0,6 s del final. Vale para toda pelea que se juega sola (encargos y expediciones también).
  Peleas de referencia v2 grabadas de nuevo. **Efecto** (`npm run combate`, gigante, G+M): «IA»
  46 → 60 % en la dificultad de base y 18,5 → 20,9 de dificultad al 50 %; «sabe» casi igual
  (72 → 70 %): la ventaja de jugar en directo se acorta, como se preveía. Asalto: con 2 guardias,
  al 50 % pasa de 46 a más de 52. Se ajusta en R3b.
- **Sin Auto, los usas tú (usuario, 23 dic; hecho):** el motor tiene la orden `auto` (`who` vacío,
  `on`), que va en las órdenes de la pelea (se repite igual). Apagado, la IA no lanza especiales ni
  reacciones de ningún héroe (el golpe de siempre sigue solo); cualquier orden del jugador
  (especial, reacción, cola o blanco) lo apaga entero (`autoOn`), y volver a marcarlo hace que la
  IA lleve otra vez a todos. Moverse de sala en el asalto no lo apaga. Las peleas que se juegan
  solas (encargos, expediciones, saltar) no dan órdenes: siempre con Auto. Interfaz: la pelea del
  jefe y el asalto mandan `auto` al empezar si está apagado y al tocar el interruptor, y lo apagan
  en los ajustes al tocar un botón. Textos `peleas.auto.texto` y `pantallas…peleas_auto`. Peleas
  de referencia v2 grabadas de nuevo (las de órdenes, ya sin IA tras la primera).
  **«Auto» encendido de serie (usuario, 23 dic):** `DEFAULT_SETTINGS.auto` a `true` y `AUTO_V`
  (como `MOOD_LIGHT_V`): se enciende una vez a todos los que lo tenían guardado (no se distingue a
  quien lo apagó a propósito). Con Auto, la pelea no tiene pausas de tutorial ni cámara lenta.
- **4d-3, la flecha (hecho, 23 dic; pelea del jefe y Campo, con Beta):** al arrastrar desde un
  héroe (su carta o él en la escena, a partir de 8 px) sale una flecha de su color, **en arco y a
  trazos como la maqueta** (sube sobre la recta, hasta 18 px; `FLECHA`), lisa (no al píxel: va
  en su capa, `.fight-flechas`, a la resolución de la pantalla, calcando caja y zoom del lienzo),
  con la punta en la dirección en que acaba el arco, encima de todo; **los aros de elegir,
  igual de lisos en esa capa** (`drawAroLiso`; a petición del usuario: pixelados se veían raros),
  con la mitad de atrás tenue para que parezcan rodear los pies (en el asalto siguen al píxel hasta
  4d-4), que sigue al
  dedo y se engancha al enemigo más cercano (a 14 px de su caja), con un aro de su color; al
  soltar encima, ese es su blanco (orden `target`, que apaga Auto); en el vacío, nada. Tocarlo sin
  arrastrar lo elige o lo suelta (como antes). **La marca no se queda:** con el héroe elegido se ve
  su aro, una flecha a su blanco y el aro del blanco. **Tapado** (`HeroChoices.blanco`, sin tocar
  la pelea): aro a trazos, la palabra «tapado» bajo el aro los primeros 2,5 s la primera vez de la
  pelea (escrita encima de todo) y una flecha fina, a trazos, al que pegó por última vez. **Colores
  por puesto** (`COLOR_HEROE` en `world/intenciones.ts`): oro, cian, rosa (coral), blanco y, el
  quinto, cuero (`P.tan`, aprobado por el usuario el 23 dic); franja abajo en su carta. Se
  mantiene la cámara lenta al elegir. **Falta:** la flecha en el asalto (va con 4d-4); la
  «cabecita» sobre el blanco no se hace (era de la marca que se queda).
- **4d-4, el asalto (hecho, 24 dic; con Beta):**
  - **Avisos:** ya eran los de la pelea (mismo motor, `core/fight.ts`): el suelo rojo de las dos
    más próximas y el botón de la reacción que late con el aviso de su color. Los iconos de intención
    encima ya no estaban (R1). Nada que cambiar.
  - **Separados:** en cada sala, los del mismo bando que pelean igual hacen cola tras el primero,
    a 12 px uno de otro (`SEPARA` en `world/rooms/raid.ts`), sin salirse de la sala al apartarse.
    Arreglado de paso: la sala dejaba de contar como pelea si en un momento no se veía a los dos
    bandos (el paso `fight` llega una vez) y se quedaban amontonados; ahora se vuelve a mirar en
    cada momento. **Límite:** en una sala pequeña con muchos no caben en fila y se juntan contra la
    pared (podrían repartirse en fondo: idea para luego).
  - **La flecha (decidido por el usuario: un gesto, se decide al soltar):** al arrastrar a un héroe
    en la sala, cerca de un bandido (12 px) se queda en su sitio y sale la flecha de su color
    enganchada al bandido; al soltar, su blanco (orden `target`, solo ese héroe). Lejos de los
    bandidos, se le lleva a otra sala como antes. Con el héroe elegido: su aro, el aro y la flecha
    de su blanco (tapado: a trazos y la fina al que pega; sin la palabra). Lisos, en su capa
    (`.scene-capa`, `pintaCapa` en `world/intenciones.ts`, común con la pelea). Color por su puesto
    en las cartas. Tocar a un bandido sigue mandando a por él a todos los de su sala. Desde su carta
    no se arrastra (en el asalto, la carta no lleva flecha).

## Equilibrio de la partida entera con Beta (24 dic)

`npm run sim -- <partidas> 40 --beta --jugador --solo=normal` (`--jugador`: reparte el equipo como
los consejos del arcón y, con Beta, arregla El Roble, investiga y elige rama; `--desde=<n>`: para
repartirla en procesos; `--json`: para juntarlos). 64 partidas por columna, 40 días libres:

| | Sin Beta | Beta, antes | Beta, ahora |
|---|---|---|---|
| Muertos por partida | 1,42 | 3,2 | 1,20 |
| Historias acabadas | 3,6 | 2,1 | 4,5 |
| Jefes de historia ganados | ~59 % | 10 % | 66 % |
| Encargos difíciles que salen mal | 3 % | 22 % | 11 % |
| Asaltos ganados | 75 % | 69 % | 71 % |
| Oro al acabar | 29.400 | 20.900 | 24.400 |

(«Beta, antes»: 48 partidas. En los asaltos, la diferencia cabe en el error de la muestra.)

- **Lo que fallaba: los jefes de historia.** (1) Su fuerza no miraba cuántos iban: con uno se ganaba
  el 0 %, con dos el 7 %, con tres el 53 % y con cuatro el 92 %, y el encargo salía con una o dos
  plazas la mitad de las veces. (2) El tablón seguía con la cuenta de antes: prometía un 79 % y se
  ganaba el 10 %.
- **Lo hecho (aprobado por el usuario, 24 dic):** `JEFE_CUANTOS` (0,3 / 0,62 / 1 / 1,3: uno
  ~24 %, dos ~50, tres ~53, cuatro ~66, sanos o casi y con grupos al azar), `JEFE_PLAZAS` (siempre
  cuatro, con Beta) y `bossChance` (`core/poder.ts`): el riesgo de la hoja y el grupo sugerido salen
  de su pelea (cuántos van, vida, armas y si el suelo del encargo les queda grande). Ajustado con
  10.000 peleas (`tools/jefe-riesgo.ts`); en las partidas promete 66 % y se gana el 66 %.
- **Lo que queda distinto:** los encargos con pelea salen mal del todo más a menudo que sin Beta
  (13 % frente al 1–3 %), porque perder la pelea es fracaso y antes solía quedar en éxito parcial.
  Lo que promete el tablón se cumple (78 % → 81 %).

## La pelea nueva en la tira de la expedición (24 dic)

Con Beta, la tira pinta las dos líneas, el acercamiento y los gestos del motor nuevo (`coloca` con el
guion; el paso, el mayor que quepa). Como una pelea de un minuto pasa en 12 s, `pasoTira` enseña la
entrada y el desenlace a ×1,6 y lo de en medio deprisa, con una sola cifra por personaje.

La pelea cabe en lo que dura su hora según el paso del reloj de la taberna (`MarchNow.reloj`): 24 s a
×½, 12 a ×1, 6 a ×2 y, a ×4 o más, solo el desenlace. Si el reloj cambia a media pelea sigue por
donde va (`replanTira`), y si se abre a media hora la coge por ahí (`parteDeHora`). También sin Beta,
donde va toda al mismo paso. Lo demás de la tira (andar, el paisaje) va siempre a su paso. El visor
completo no cambia: el reloj de la taberna se para y lleva su propia velocidad.

## Reparto (24 dic)

**Al día:** Armas parte 3 (#425), Rasgos fase 2, el fuego y los cielos de fase (#426), en `main`.
Armas sigue con los especiales por clase; el veterano de nivel 10, aparcado por el usuario.

Esta sesión («Orquestrador sistema de combate») coordina; dos sesiones hijas trabajan y le avisan al
crear una página, abrir un PR o acabar una parte:

| Sesión | Qué hace | Estado |
| --- | --- | --- |
| «Armas del combate» | Armas: ataque normal, formación, armas nuevas, «va con», piedra-papel-tijera, maestrías, crafteo (sección «Armas») | Partes 1–2 (motor e interfaz) fusionadas en #419; sigue la parte 3 (tipos y niveles, fabricación, botín) |
| «Rasgos en combate» | Rasgos: repaso y muchos nuevos (sección «Rasgos»). Solo propuesta hasta que se fusione el motor de las armas | Fase 1 (catálogo) fusionada en #418; fase 2 (programarlo) en curso |

## Armas (en curso, 24 dic)

Agente propio (sesión hija del orquestador del combate). Encargo: el arma decide el golpe normal
(alcance, ritmo y tipo) y la línea; armas nuevas (arco, puñal, maza, bastón, báculo; varita y bastón,
distintas); se fabrican; «va con» de cada habilidad; piedra-papel-tijera (R3, parte 1, punto 7);
maestrías. Orden: (1) auditoría y decisiones, (2) motor, (3) interfaz y visor (maqueta antes),
(4) fabricación y oro, (5) maestrías con la sala del árbol. Un PR cada parte, todo tras Beta.

**Auditoría (24 dic):**

- El arma solo suma golpe (`combatStats`, `core/ficha.ts`: fijo por llevarla y sus bonos según
  `skillUse`). Ritmo (`FICHA.every`), alcance (`ranged`: maga y explorador), atributo de golpe
  (`ATK_ATTR`) y línea (`FILA_DE_SERIE`, `core/filas.ts`) van por la clase. El clérigo va detrás pero
  pega cuerpo a cuerpo (sale con la maza).
- En la mano, el arma de la clase (`MAIN` en `world/visor/gente.ts`), no la que lleva. `WeaponId`
  (`world/weapons.ts`) ya tiene espada, daga, bastón, maza, arco, hacha (y garrote, cuchillo,
  antorcha, escudo); faltan varita y báculo.
- Objetos de arma: tres dibujos (`ItemIcon`: espada, hacha, varita). Botín (`GEAR`): 4 espadas, 2
  hachas y 4 varitas («Báculo de ceniza» es varita). Recetas (`data/recipes.ts`): forja espada (de
  serie), espada larga, hacha, hacha de roble; alquimia varita y varita de cristal.
- «Va con» del pool (`tools/r3-pool.html`, sin dato en el código): escudo 6, bastón 9, báculo 6,
  puñal 5, arco 4, maza 1, hacha 1, «espada o hacha» 1, «arma pesada» 1, nada 16. Ninguna con varita.
- Maestría: `Pieza` `{ k: 'maestria'; arma }` y la ranura, sin nodos ni efecto.
- Los enemigos no tienen arma (solo `Kin` y `FoeFx`).
- Golpe normal por segundo (con equipo de su nivel, nv 1 / 5 / 10): guerrero 4,3 / 6,0 / 8,0;
  pícaro 3,2 / 5,2 / 7,1; maga 3,3 / 4,9 / 6,3; clérigo 4,0 / 5,5 / 6,9; explorador 4,1 / 5,6 / 8,1.
  Un golpe cada 2,4 / 2,0 / 3,1 / 2,9 / 2,2 s. A nivel 1 todos llevan la espada oxidada (la única
  común).

**Página de decisiones:** https://claude.ai/artifact/EpZwzjDkNdvexzRWAVbYgJ (fuente:
`tools/armas.html`). Nueve preguntas: catálogo de ocho armas con ritmo, golpe, tipo y atributo;
qué decide el arma; quién lleva qué (y sin arma); dos manos y escudo; cómo se consiguen (recetas y
las varitas de hoy); cuánto mejora el «va con» y la varita; piedra-papel-tijera y cuánto pesa;
maestrías (qué dan y cómo se ganan); dibujos y orden.

**Ideas del usuario (24 dic), ya en la página:** el arma da variedad **dentro** de la clase.
Guerrero y pícaro, siempre cuerpo a cuerpo; maga, siempre de lejos; clérigo, maza (cuerpo a
cuerpo) o báculo (de lejos); explorador, arco o cuchillo (con cuchillo, primera línea). Clérigo con
maza: si sale de la segunda línea a pegar y vuelve, menos ritmo para que no parezca cutre; sin
saltos (como mucho, salto de ida y vuelta a pie); **probar varias opciones viéndolas** antes de
decidir. Pulir la interfaz de los talleres que hacen armas (más clara y bonita) y decidir qué arma
se hace en qué sala.

**Prueba del clérigo con maza (24 dic), en la página (sección 3c):** motor y visor de verdad (G+C+M+E
contra la bestia, 12 s), cuatro WebP: hoy (sale y se queda delante), A (empieza delante), B (va y
vuelve andando, de espaldas a la vuelta) y C (salto corto a la ida, vuelve andando); B y C con el
golpe ×1,35 más lento (11 golpes en 40 s en vez de 14). Hecho con un ajuste temporal del visor
(`sitioDe` sin salto o solo a la ida, y paso de andar a la vuelta) que no está en el repo: si se elige
B o C, se hace bien en la parte de motor. Hallazgo: contra un enemigo grande solo cabe uno pegado; el
segundo de cuerpo a cuerpo espera detrás del guerrero (pasa ya hoy).

**Decidido por el usuario (1.ª ronda, 24 dic):**

- **Siete armas:** espada, puñal (o cuchillo), hacha, maza, arco, báculo y varita. El bastón y el
  báculo son la misma: **báculo**, de maga y clérigo, se hace donde las varitas (alquimia).
- **El arma decide** alcance, línea, ritmo, golpe y atributo. El efecto propio llega con la maestría.
- **Cada clase, solo las suyas:** guerrero espada, hacha, maza; pícaro puñal, espada; maga báculo,
  varita; clérigo maza, báculo; explorador arco (el cuchillo cayó en la 2.ª ronda).
- **Todos llegan con una básica de serie**, que se puede quitar; sin arma, a puñetazos (flojo).
- **Clérigo con maza: C** (salta adelante, pega y vuelve a pie, con menos ritmo). **Abierto:** saltar o
  ir andando (B); el usuario lo dice cuando esté integrado y lo pruebe.
- **Arco y báculo, a dos manos:** en la ranura del cuerpo, los escudos en gris con «Sin mano libre».
- **Talleres:** forja, el metal y el arco; alquimia, báculo y varita. Pulir su interfaz, con capturas y
  maquetas, en la parte de fabricación.
- **Piezas de hoy:** «Vara de avellano» y «Báculo de ceniza» pasan a báculo; las varitas, igual.
- **«Va con»:** cada carta dice cuál (+20 % o recarga un 20 % antes); las rápidas de la maga con
  varita y las lentas con báculo.
- **Triángulo:** pesadas > ligeras > mágicas > pesadas; +20 % a favor, −10 % en contra. **Pendiente
  para después:** comprobar el equilibrio y ajustarlo cuando esté hecho.
- **Maestrías:** dos nodos del árbol (manejo: +10 % de golpe y 10 % más rápido; y más arriba, el
  efecto propio del arma). Los efectos, carta a carta, antes de su PR.
- **Orden:** los cuatro PR (motor; interfaz y visor; fabricación, oro y talleres; maestrías) y el
  encargo de dibujos: [`encargos/arte-armas.md`](encargos/arte-armas.md).

**Decidido por el usuario (2.ª ronda, 24 dic):** página https://claude.ai/artifact/1Z37nwW6v4wYQBEQ7MxK93
(fuente: `tools/armas-2.html`).

- **Un puñal**; la maestría da el segundo. **De serie**, clérigo y maga traen al azar una de las suyas.
- **Explorador, solo arco** (fuera el cuchillo): Trampa, Paso atrás y Hierbas no van con ninguna.
- **«Va con»**, carta a carta, como la tabla (`VA_CON`, `core/armas.ts`).
- **Tipo de cada enemigo**, como la tabla y el gólem pesado (`tipoDe`, `data/enemigos.ts`). La ventaja
  va **en los dos sentidos**.
- **Aviso de «sin arma»:** un icono de alerta en los héroes que no llevan, en la lista y donde sea
  coherente (PR 2).

**PR 1, motor (24 dic, hecho en la rama, sin PR abierto):** `core/armas.ts` (tabla, arma de serie,
triángulo y «va con»), la ficha y la línea salen del arma. Solo con Beta; la v1 y las peleas guardadas
no cambian. Detalles que no se ven en las tarjetas:

- El arma de serie sale del id del héroe (no se guarda): guerrero espada, pícaro puñal, explorador arco.
- Un arma que no es de la clase no cuenta, ni un escudo con arco o báculo. **Hasta el PR 2 la interfaz
  no lo dice:** mejor juntar los dos en `main` seguidos.
- El multiplicador del arma va solo al golpe normal; los especiales pegan como antes. Cada clase lleva
  un ajuste (`FICHA.golpe`) y el clérigo con maza pega ×1,3 (`GOLPE_LENTO`) porque tarda ×1,35: así
  cada clase hace por segundo lo de antes (±4 %; el pícaro con espada, hasta un 10 % menos a nivel 1).
- La maza pega con la Fuerza o, si da más, a medias con la Mente. Sin arma, la mitad de golpe, sin
  tipo y delante; la salpicadura de la maga, solo con arma mágica.
- Medido (`npm run ritmo`, G+C+M, nv10): encargo normal 94 → 97 %, difícil 64 → 68 %, expedición d10
  72 → 82 %. Los jefes subían a 70–88 % a nv10; retocados `JEFE_PESO`, `JEFE_RAMPA` (0,7) y el arranque
  propio de cuatro (`JEFE_RAMPA_DE`). Con 150 peleas por punto (antes → ahora):

  | Jefe    | nv5       | nv10      | nv15      |
  | ------- | --------- | --------- | --------- |
  | Bestia  | 59 → 57 % | 61 → 71 % | 62 → 71 % |
  | Ahogado | 60 → 58 % | 60 → 65 % | 66 → 70 % |
  | Sierpe  | 57 → 52 % | 62 → 68 % | 65 → 69 % |
  | Jabalí  | 55 → 53 % | 56 → 63 % | 57 → 64 % |
  | Reina   | 52 → 69 % | 59 → 55 % | 61 → 60 % |
  | Dragona | 57 → 64 % | 61 → 62 % | 63 → 64 % |

  Asalto y ladrón, igual dentro del azar.
- `npm run armas` (nuevo): cada clase con cada arma contra un enemigo de cada tipo.

**Equilibrio, por revisar** (`npm run armas`, dificultad 32): guerrero con hacha o maza 74 % y con
espada 58 %, pero los tres enemigos de la prueba no son el reparto del juego; clérigo con báculo 86 % y
con maza 79 %; pícaro puñal 59 % y espada 52 %; maga báculo 37 % y varita 35 %. A puñetazos, 19–50 %.
**Para la parte 2:** `PODER.clase`
(`core/poder.ts`) no cuenta el «va con» ni el triángulo, y de él sale el riesgo que enseñan los encargos
y las expediciones: medirlo de nuevo.

**PR (usuario, 24 dic):** el motor no se abre solo; espera a la interfaz y entran juntos.

**PR 2, interfaz y visor (24 dic, hecho en la rama; entra con el motor).** Maqueta y preguntas:
https://claude.ai/artifact/7i7wPhZpM9nrgvxRL5dcsL (`tools/armas-3.html`). Respuestas del usuario:

- Ritmo y recargas en **segundos de verdad** (los de la pelea).
- Las armas de otras clases **salen en gris**, con quién las usa; los escudos sin mano libre, igual.
- Nombres de las de serie: **bolsa de nombres mixtos** («de aprendiz», «vieja»…), seis por arma en
  `objetos.armas_serie`.
- «Va con»: **icono en todas** las que mejoran con un arma, y **texto solo en las que mejora la que
  lleva**.
- Ventaja: no le convencen los iconos con varios enemigos. Hecho: cada enemigo lleva su tipo fijo junto
  al nombre y la ventaja se ve **solo en el número del golpe** (verde ▲, gris ▼), a los dos lados.
- **Sin elegir, con mi propuesta puesta (por confirmar):** el aviso de «sin arma», en la esquina del
  retrato (ficha, lista y elegir grupo); la casilla del arma en la ficha; el tipo del arma en el retrato
  de cada héroe en la pelea.

También: ventana de equipar con tipo, línea y golpe frente a lo de ahora; quitarle la suya y volverla a
coger; aviso cuando un arma a dos manos devuelve el escudo; las de otra clase, al arcón con aviso al
activar Beta; el arma puesta en la mano (taberna, pelea y asalto); el clérigo con maza salta y vuelve
andando (**por confirmar viéndolo**); el arma en el Campo de pruebas («A mano»). En el asalto, el arma
lenta ya pega más despacio (antes el clérigo con maza pegaba un 30 % más sin pagarlo).

**Medido:** `npm run poder` (nuevo) mira si el riesgo que se enseña es verdad. Con un 50 % enseñado se
gana el 45 % (en `main`, el 43 %): `PODER.clase` se queda. Guerrero con hacha o maza gana unos 10 puntos
más de lo que dice su poder; se mira con el equilibrio del triángulo.

**Casillas de equipo (usuario, 24 dic):** demasiado texto. De tres versiones probadas eligió la de
iconos con número: dibujo, nombre y dos cifras como mucho, en la ficha, el arcón y la ventana de
equipar (`ui/PiezaCifras.tsx`, `ui/CasillaEquipo.tsx`). Pidió, y está, un «?» con la leyenda (arcón,
ventana de equipar y mejoras del taller) y el texto entero al mantener pulsada la pieza.

**A quién le va mejor (usuario, 24 dic):** al equipar y al «Dar» del arcón, cada pieza o héroe lleva lo que
mejora en la pelea («▲ 24 %», rojo si empeora), van de más a menos y el que más gana, resaltado; el icono
del arma dice si va con una habilidad que ya lleva (`core/provecho.ts`). Cuenta la clase: el bono del
arma por lo que la usa, la armadura pesada (10 % más lentos pícaro, mago y explorador), el papel y la
Mente (`MENTE`, medido). El +20 % de «va con», la Alerta y el Amparo no van en el %. El aviso «mejor» de
la ficha sigue con la cuenta de antes, sin la Mente.

**Pendiente:** los segundos de las descripciones de habilidades («aturde 1 s») siguen en el reloj de la
pelea, no en los de verdad; iconos de tipo y dibujos de báculo y varita, provisionales (arte); tipos y
niveles de armas, en la parte 3.

**Cobarde (aviso del orquestador, 24 dic):** irá a la línea de su arma y se retirará 4 s al 30 % de vida;
lo hace la sesión de Rasgos tras las partes 1 y 2. La interfaz saca la línea de cualquiera, también la
suya, de `lineaHeroe`, para que baste con cambiar la regla allí.

**#419 en `main` (24 dic):** motor e interfaz, con su aviso de novedades.

**PR 3, hilos, fabricación, botín y talleres (24 dic, programado en la rama; sin PR).** Decidido por el usuario
en https://claude.ai/artifact/WQc9ceFbR96iWxvGAexLnX (`tools/armas-4.html`). Un **hilo** es un modelo de un arma,
con nombre y carácter; sale en varias calidades. Todo solo con Beta:

- **21 hilos** (`src/data/hilos.ts`), tres por arma y sin tope: añadir uno es un dato y sus textos. **14
  legendarias**, dos por arma, únicas y solo de botín.
- **Puntos:** común 1, bueno 2, raro 3, épica 4, legendaria 5 (3 de golpe y 2 de crítico, desde el 24 dic) y su ventaja. Los de golpe, todo a golpe; los demás,
  la mitad (hacia arriba) a lo suyo: 6 de vida, 10 % de crítico o 5 % de Mente por punto (`FICHA.hilo`). La mejora
  (+N), a golpe. Suma **entera a cualquier clase** que la lleve (el explorador ya no pierde un tercio).
- **Crítico de arma:** desde T3.2 los héroes no tenían críticos al azar y un arma de crítico casi no servía. Ahora
  su % es también la probabilidad de que un golpe normal entre crítico (×1,8; `azar` en `core/fight.ts`).
- **Botín** (`botin`, `src/core/hilos.ts`): una de cada tres piezas es un arma y, de ellas, la mitad para alguien del
  grupo (expedición) o de la casa (encargos).
- **Recetas:** una por hilo; se sabe la primera de cada arma y las demás se aprenden desmontando o como premio. El
  taller da común, bueno o raro. El arco se hace y se mejora en la forja, con madera.
- **Armas de antes:** pasan a su hilo más cercano al cargar (`pasaAHilos`), sin perder puntos, calidad ni +N; el
  Mandoble de Hierronegro, el Hacha de guerra rúnica y el Báculo de ceniza suben a legendarias. Quien ya jugaba
  sabe además la espada de guardia, el hacha de leñador y la varita de cristal. Sale un aviso con cuántas.
- **Taller:** la maqueta B (`src/ui/panels/TallerCrear.tsx`): una fila por arma o pieza y la ficha debajo.

Medido (24 dic):

- `npm run hilos` (nuevo; nv 8, % de victorias): dentro de cada arma, los tres hilos quedan a 5 puntos o menos.
- `npm run ritmo`, con las mismas armas antes y después (120 peleas por punto): de nv 5 a nv 15, 6 puntos o menos
  de diferencia (desde nv 10, hasta 4); a nv 1 se gana algo más (hasta +12), porque clérigo y mago antes no tenían arma común.
  **Ojo:** con el equipo que elige la herramienta sale otra arma (espada en vez de hacha) y los jefes cambian de −25 a
  +20 puntos: es el triángulo, no los hilos (se queda así: ver abajo).
- Oro: un arma de hilo se vende como una de antes de su calidad. Fabricar para vender, con el mejor taller, deja
  de −14 a +10 por pieza (antes, de −10 a +10). `npm run auditoria` no se ha pasado: juega sin Beta.

**Efectos: decidido con el usuario (24 dic).** Los de las legendarias gustan mucho («dignos de especiales»):
**enteros solo en el crítico**; en el golpe normal, uno sencillo (el tajo o lo que vuela, y una chispa; ya dibujado).
Para que salgan, las legendarias llevan 2 de sus 5 puntos en crítico (20 %): 2–3 críticos por héroe en una pelea
normal y 2–5 con un jefe (el usuario pedía de 1 a 3). Victorias a nivel 10 con los tres de legendaria, antes → ahora
(100 grupos, dos tríos): encargo 91→96 y 88→95; difícil 64→67 y 61→66; expedición d10 76→79 y 69→63; jabalí 41→44 y
15→27; ahogado 51→57 y 21→35; sierpe 47→53 y 40→49.
**Los especiales no pueden quedar por debajo:** muestra de tres (Golpe brutal, Rayo y Lluvia de flechas) en
`vfx-especiales.ts` y `gestos-nuevos.ts`, sin enganchar (`NUEVOS=1` en `tools/r3c-gestos.ts`). **Decidido (usuario,
24 dic):** esos tres se quedan para todos como nuevo estándar. Siguiente PR: ponerlos en el juego, llevar los demás
a ese nivel y proponer algo sencillo para que un especial lanzado con una legendaria se vea **combinado** con el
efecto de esa arma, distinto del mismo especial con un arma normal, sin desechar lo hecho. **Aprobado
(usuario, 24 dic):** el especial no cambia y, al dar, la legendaria pone su remate (`remateFx` en
`src/world/visor/gestos.ts`): el efecto entero de su crítico, en los especiales que pegan. **Aprobados
(usuario, 24 dic):** los remates de Golpe brutal con Partecumbres, Bola de fuego con Báculo de ceniza y Puñalada con
La Última Palabra; el dibujo de cada modelo (`src/art/hiloGrids.ts`) y de las 11 legendarias que no lo tenían
(`src/art/legendaries.ts`), menos los cinco que siguen; y que el arma se vea en la mano como en su tarjeta.
**Aprobados en la
segunda ronda:** Castigo con Amén (las columnas de luz, rellenas y transparentes) y las cinco armas redibujadas (hacha
de verdugo, maza de peregrino y los tres báculos). El arma **gira seguido** entre posturas, dentro de la rejilla; si en
unos días no encaja con los enemigos, que van por fotogramas, se vuelve a los saltos (`GIRA` en
`src/world/visor/gente.ts`). **Aprobados en la tercera:** el
arco, más pequeño, que se tensa con su flecha antes de soltar (`src/world/enMano.ts`); la luna que mengua en lo alto;
el Rayo, que ya no cae del cielo; y todas las armas en la mano. El báculo se alza derecho al coger impulso, sin echarse
atrás como la espada. **Los demás especiales**
van por clases. Guerrero (Escudazo, Tajo, Desgarro y Provocar, `vfx-guerrero.ts`): aprobado. Pícaro (los cinco, `vfx-picaro.ts`): aprobado. Mago, clérigo y explorador (`vfx-mago.ts`, `vfx-clerigo.ts`,
`vfx-explorador.ts`): aprobados, https://claude.ai/artifact/XyGgDn32prCvvHgc6pndKW. Todo en un mismo PR. El Castigo no se toca.
Habrá más habilidades pronto: lo sustituido se guarda y las piezas van sueltas, ver [`especiales.md`](especiales.md).
En el tablero de la armería y en lo que sale de los talleres, cada arma lleva también su dibujo, a 12 × 12 (`art/armasMini.ts`: la misma rejilla con el mango o la hoja más cortos), y el tablero tiene algo más de luz y relieve pintado en el dibujo, sin gastar GPU (`cuelga` en `salas/equipo.ts`) (usuario, 25 dic).

**Efectos de las legendarias en el juego (24 dic, en la rama):** página
https://claude.ai/artifact/85juppsY16ydz9nxk3LMUY (`tools/leyendas.html`). El grupo lleva `leyenda` (`fightRoster`)
y, en sus golpes normales, `gente.ts` pone lo de `vfx-leyendas.ts` (`leyendaFx`) en lugar del tajo, el proyectil y
el destello, con su luz. Sus especiales, como siempre. Sin aro, icono ni palabra, para que no se confundan. En el
Campo de pruebas, a mano, se elige cualquier legendaria (★). `tools/leyendas.ts` saca sus animaciones.

**Medido con Rasgos dentro (24 dic; `main` → rama):** ver la tabla de abajo. El ajuste de jefes y oro lo hace el
orquestador después, con todo junto.

Trío guerrero, clérigo y mago; 60 peleas por punto (jefes, 100). Los cambios de los jefes son sobre todo del
triángulo: con los hilos, la herramienta equipa otro tipo de arma.

| Victorias (%) | nv 1 | nv 5 | nv 10 | nv 15 |
|---|---|---|---|---|
| encargo normal | 90 → 91 | 91 → 95 | 97 → 96 | 97 → 95 |
| encargo difícil (×1,5) | 61 → 62 | 63 → 64 | 68 → 66 | 67 → 66 |
| expedición dist 2 | 93 → 100 | 100 → 100 | 100 → 100 | 100 → 100 |
| expedición dist 6 | 18 → 23 | 68 → 60 | 100 → 100 | 100 → 100 |
| expedición dist 10 | 0 → 0 | 23 → 23 | 82 → 72 | 97 → 97 |
| expedición dist 14 | 0 → 0 | 3 → 2 | 42 → 42 | 68 → 57 |
| expedición gorda d10 | 0 → 0 | 7 → 7 | 58 → 48 | 83 → 75 |
| jefe bestia (rango 0) | 71 → 77 | 55 → 56 | 74 → 55 | 76 → 60 |
| jefe ahogado (rango 2) | 48 → 56 | 58 → 63 | 67 → 58 | 70 → 63 |
| jefe sierpe (rango 3) | 60 → 66 | 58 → 55 | 70 → 51 | 73 → 54 |
| jefe jabali (rango 3) | 52 → 53 | 58 → 44 | 80 → 49 | 79 → 52 |
| jefe reina (rango 4) | 18 → 26 | 66 → 64 | 57 → 77 | 59 → 83 |
| jefe dragona (rango 4) | 46 → 44 | 72 → 50 | 71 → 89 | 76 → 87 |

Oro (`npm run auditoria -- <salida> 14 45 --beta`; nuevo `--beta`; 14 partidas): por partida, encargos 33.391 →
33.787, ventas 1.477 → 1.268, expediciones 346 → 265. Guardado el día 40, 3.811 → 2.986; el 60, 15.162 → 14.298; el
70, 21.678 → 21.058. Ninguna en quiebra. La auditoría no fabrica armas ni lleva legendarias a propósito.

**Triángulo de armas (24 dic, usuario, por el orquestador):** se queda **fuerte**, sin suavizar: «es la gracia:
pierdes y vuelves equipado para la ruta». Los jefes se ajustan después al grupo típico (orquestador).

**Pendiente de la parte 3:** un dibujo por hilo
(hoy los tres de un arma comparten el suyo; `docs/encargos/arte-armas.md`).

**Pendiente, después de la parte 3 (usuario, 24 dic):** revisión a fondo del **templado y la mejora**, para que
fabricar, encontrar, desmontar y mejorar encajen de forma coherente y divertida. Idea sin decidir: que una
pieza a +4 pueda subir de calidad con materiales caros. Otra, de un tester: gastar armas repetidas para subir otra.
**Decidido (usuario, 25 dic; página «Templado y mejora»):**

- Tope por calidad: común +1, buena +2, rara +3, épica y legendaria +4. Las que ya pasan de su tope lo conservan.
- Subir de calidad (hasta épica, desde el tope y sin perder mejoras) por las dos vías: con una repetida del mismo
  modelo y pocos materiales, o sin ella, con materiales caros (cristal).
- Desmontar siempre, también lo que ya no enseña receta, y vender sigue: **equilibrar el oro** de lo uno y lo otro.
- Legendaria repetida: elegir entre fundirla (+5) o desmontarla por cristal.
- Primero, solo las armas (hecho, #432). El resto del equipo, debajo.
- Cada mejora, a turnos: +1 golpe, +2 lo suyo, +3 golpe, +4 lo suyo (las de golpe, todo a golpe). El crítico
  sube la mitad (+5 % por mejora). Medido (1.500 peleas por caso): entre −3 y +1 puntos de victorias frente a
  «siempre golpe».
- La pantalla y las cantidades, aprobadas (página «El taller: mejorar, subir y desmontar»). **Hecho** (Beta):
  las cuentas en `core/templado.ts`, la acción `subir` y la ficha en `ui/panels/TemplarArma.tsx`. Regla: vender
  da siempre más oro que desmontar y vender los materiales (la vigila `templado.test.ts`); el arma común pasa a
  valer 15 (`ARMA_MIN`). La repetida que se gasta nunca es mejor que la que sube, y lo que saldrá se fija al
  empezar (apagar la Beta a medias no pierde nada). Si el material no cabe en el almacén, la ficha lo avisa antes de desmontar.
- Medido con los enemigos de los acechadores (#433), % de victorias contra uno solo / contra una manada con acechador
  (nivel 8, 1.000 peleas por caso, ±2). Cada calidad en su tope supera a la anterior:

  | | Común +1 | Buena +2 | Rara +3 | Épica +4 | Legendaria +4 | Legendaria +5 |
  |---|---|---|---|---|---|---|
  | Guerrero, Espada de guardia | 44/50 | 49/52 | 52/56 | 56/59 | 62/67 | 63/70 |
  | Explorador, Arco de caza | 49/29 | 52/33 | 57/36 | 62/38 | 68/43 | 70/46 |
  | Clérigo, Maza de sacristán | 47/38 | 49/39 | 53/41 | 58/43 | 58/47 | 59/48 |
  | Mago, Varita de cristal | 26/19 | 28/20 | 30/24 | 33/27 | 42/31 | 43/32 |
  | Pícaro, Estilete | 46/48 | 49/52 | 53/56 | 58/61 | 69/69 | 70/72 |

**El despertar de las legendarias (+5): aprobadas las 20 (usuario, 28 dic: «me valen todas»). **En el juego, a la mitad** (usuario, 28 dic: «adelante»); https://claude.ai/artifact/SDdu57pEgaaUyPVMYwjJGV, fuente
`tools/despertar.html`; sus imágenes, de `tools/leyendas.ts`.** Hoy el +5 es una mejora más. Idea: en las armas, el
crítico por azar hace de verdad lo que ya enseña; las otras seis, un poder propio. Preguntas: nombre, aspecto y cuánto pesa.

- Medido con un prototipo (no está en el código): trío de nivel 8 en Auto, 1.000 peleas por casilla, contra uno y contra tres.
  De +4 a +5 despierta, entre +4 y +10 puntos de victorias (el +5 de hoy, de 0 a +4). Las cifras de cada una, en la página.
- Lo que la página no detalla: Ascuas quema 4 golpes normales en 4 s; Marea cura un 5 % (por la Mente, `curaParte`).
- Con 1,2 golpes de cura, Amén subía 30 puntos: la cura pesa mucho (se queda en 0,35).
- **Cómo está** (con Beta): cifras en `DESPIERTA` (`core/despertar.ts`); las aplica `core/fight.ts` (`despierta`, solo si la ficha
  la trae: las peleas guardadas no cambian). Todas las que se lleven, sin límite. En la pelea sale el nombre del poder; en la ficha
  y al templar, lo que hace. Cada una suma un 4 % al Poder (`PODER_DESPIERTA`), así que el tablón se ajusta.
- **Medido con el código** (`tools/despertar.ts`; nivel 12, 1.000 peleas, sobre el +5 sin despertar, contra uno / tres): un arma
  +4/+6, tres +11/+10, las nueve piezas +19/+24. Las cifras de la página son las enteras: aquí van a la mitad.
- **Varias a la vez** (prototipo; nivel 12, todos con legendarias +5; 700–1.000 peleas; puntos sobre el +5 de hoy, contra uno / tres /
  expedición): una arma +6/+8/+3, tres +20/+16/+9, todo el grupo con sus tres piezas +35/+35/+26. Demasiado.
- **Freno: poderes más flojos y sin límite de piezas** (usuario, 28 dic: «que no sea tan bueno y mantener todos los que se lleven»;
  la mitad, aprobada). Contra uno / tres / expedición, a la **mitad** de la página (la elegida): una arma +4/+5/+2, tres
  +10/+10/+5, todo el grupo con sus tres piezas +20/+25/+18. A un tercio: +2/+4/+0, +9/+6/+5 y +15/+17/+11. (400–600 peleas: ±5.)
- **Duelo** (4 contra 4, mismo equipo; con un recorte del 25 %, no con la mitad): igualados, 50 %; una despierta de más, 56 %; dos, 64 %; cuatro, 79 %.
- **Todo vale en todos los sitios** (usuario, 29 dic: «¿para qué pasar horas eligiendo rama para que haya cosas que no aplican?»).
  Repasado modo por modo: jefes, encargos y expediciones ya llevaban la ficha entera. **Asaltos:** la ficha pasaba por una lista a mano
  y se perdían el crítico del arma, las maestrías, las mejoras, el segundo especial, el escudo y el reflejo; ahora pasa entera menos lo
  que pone el asalto (`DEL_ASALTO`), y una prueba lo vigila. **Duelos «con todo»:** con maestrías. **Campo:** el grupo de la partida, con
  lo suyo aprendido. **Ladrón:** sigue sin especiales ni reacciones (usuario: un combate más sencillo). **Igualados:** sin maestrías ni
  equipo, a propósito.
- **Bandidos más duros para compensar** (usuario): `banditFichaK`, vida y golpe de ×1,02 (fuerza 27 o menos) a ×1,3. Con
  `tools/asalto-ficha.ts` repelen lo mismo que antes a nivel 5, 11 y 15. Con cuatro héroes de su nivel en casa se repele siempre,
  antes y ahora (harían falta bandidos unas 3 veces más fuertes): sin tocar.
- **La ficha explica bien cada valor:** `desglose` no contaba la rama (el manejo del arma) y juntaba los rasgos; ahora cada rasgo, la moral
  y el manejo van por su nombre. Los especiales dan sus cifras de verdad (`especialDe`, la misma cuenta que la pelea: mejora, arma,
  rasgos): salvo los cinco de salida, todos decían «atrae los golpes». Salen también la pasiva y el efecto de la maestría.

**Lo que promete la hoja del encargo (usuario, 28 dic: «pone pan comido pero pierden el combate»).** Medido con `tools/promesa.ts`
(12.000 encargos por vuelta). `fightChance` era optimista con poco margen (poder de 1,2 a 1,4 veces lo pedido: prometía
86–95 % y se ganaba el 75–84 %): ahora es una curva ajustada (`PELEA_RIESGO`). Y la hoja cuenta el árbol. Con «Pan comido», el
combate se pierde un 1,4 % (antes, 2,6 %). La pista de riesgo de las expediciones usa la misma curva (sin medir aparte).

- Contra jefes acierta (promete 88 %, gana 88 %), pero «Pan comido» empezaba en el 75 %: se perdía el 12 %. Ahora, desde el
  85 % (`FACIL_JEFE`; usuario, 28 dic): el 7 %. La raya de la barra marca lo que hace falta para ese 85 %.
- **Poder a la vista** (idea del usuario, para elegir equipo en los duelos): ya se calcula (`poderFicha`). En 1.500 duelos al azar, el
  equipo con más poder gana el 70 % (con más nivel, el 56 %); con un 10–20 % más, el 79 %. **Hecho** (con Beta):
  `poderDe` (`core/fichaVista.ts`), siempre sano y ×10. Sale en la ficha, al cambiar una pieza, al elegir equipo «con todo» (de más a
  menos, con el total) y, con los dos ya listos, los dos totales antes de empezar. La lista de héroes se ordena por él, sin cifra en cada
  tarjeta. En los encargos, no. El número cuenta también los
  críticos, la maestría, las mejoras y el segundo especial (`PODER_MAS`); el tablón no los suma, porque su probabilidad ya está
  ajustada con peleas que los llevan.
- **Etiqueta de Poder** (`ui/EtiquetaPoder.tsx`, 29 dic): amarillo → rojo → violeta, de 60 a 420 (`ui/poderTono.ts`). Sale donde se
  compara: elegir equipo de duelo, los del rival, los dos equipos antes de empezar, la lista de héroes (solo el número, delante del
  nombre) y la ficha, a caballo del marco del retrato. No en encargos ni expediciones (ya dicen su %), ni en los duelos «igualados», ni en la taberna.

**El resto del equipo: decidido (usuario, 25 dic; página «El resto del equipo»).** Medido antes (nivel 8, 700
peleas): una coraza común +4 iguala a la legendaria (59 %) y las ganzúas no cambian nada, ni las épicas.

- Mismo sistema que las armas (tope, turnos, subir, desmontar, +5), con sus costes y su pantalla. Todo a la vez.
- Dos modelos por pieza, los de las recetas que ya hay (`data/piezas.ts`), y lo suyo: coraza defensa / cota vida;
  escudo defensa / tachonado golpe; capa esquiva / forrada vida; botas esquiva / cuero ritmo; ganzúas crítico /
  templadas golpe; amuleto Mente / saquito vida. El cuerpo da siempre algo de defensa y alterna los turnos; el
  complemento lo pone todo en lo suyo. Más modelos, para el futuro: [`futuro.md`](futuro.md).
- Un complemento vale la mitad que una pieza de cuerpo de su calidad. Los enemigos se ajustan a la vez, con el
  orquestador.
- **Reglas montadas** (rama `claude/equipo-modelos`, sin PR; 25 dic): `data/piezas.ts` (`puntosPieza`), `dePieza` y `convertida`
  (`core/hilos.ts`), `FICHA.pieza` (`core/ficha.ts`). Puntos como las armas; el cuerpo los reparte entre defensa y lo suyo.
  Medido a nivel 8 (antes → ahora, media de uno solo y manada): dos comunes, guerrero 55 → 51, mago 25 → 24, pícaro 50 → 50;
  raras a +2, 61 → 64, 29 → 30, 54 → 58; lo mejor sin ser legendario a +4, 72 → 71, 34 → 33, 59 → 68.
  **Aprobado** («Las reglas del equipo», 25 dic): esas cifras, la ventaja de cada modelo (`PIEZAS`), Amparo en la Capa de
  piel de ceniza, tres puntos más a las legendarias (`DE_LEYENDA`) y no tocar a los enemigos.
- En el tablero de la armería, cada modelo y cada legendaria con su dibujo a 12 × 12 (`CORTE_PIEZA`, `art/armasMini.ts`).
- Las ventajas, desde rara, y cada modelo siempre la misma. La coraza común pierde Bloqueo
  y se le compensa con algo de defensa.
- Un dibujo por modelo y, si queda bien, visto en el héroe (en todo): aprobados en la página «Los dibujos del equipo», menos los escudos. Hechos
  los dibujos (`art/piezaGrids.ts`) y puestos (`modelo` en `art/heroes/gear.ts`), sin usar aún en el juego.
  Pasada de calidad a los retratos (usuario, 25 dic: «aprovechar»): cada arma, la suya (`armaRetrato` en
  `art/items.ts`), y coraza, cota, escudo y capa repintadas. Segunda ronda, aprobada: escudos
  en la mano de perfil y arcos, báculos, varitas, hachas, mazas y puñales de pie (`art/armasDePie.ts`).
  En las peleas solo se ve hoy una pieza (`shownGear` en `core/chains.ts`): habría que pasarlas todas.


## Pendientes fuera de R1–R4 (no perder)

### Lista única de lo decidido y sin hacer (repaso entero, 25 dic)

Por qué se perdió: al trocear la parte 4 en 4a–4d, ningún trozo recogió los enemigos de la 2b, y lo
dejado «para R4» no volvió cuando R4 pasó a ser el ajuste de los jefes. **Regla: lo decidido va a un trozo con
dueño o a esta lista; una fila solo sale de «falta» cuando se ha visto en el código y en la pantalla, y ningún
PR del rework se cierra sin repasarla. Si el usuario pregunta qué queda, se contesta con esta tabla.**

Respondido por el usuario el 25 dic (página «Acechadores y lo que falta»,
https://claude.ai/artifact/TMX5jXXNNifYEbf4ewqNCj; fuente: `tools/acechadores.html` y `.ts`).

**Antes de salir de Beta:**

| Qué | Estado |
| --- | --- |
| **Acechadores:** lobo pardo (A), trasgo amarillento (A), degollador de capa morada (C). Uno por pelea y dos en las expediciones lejanas; el salto, como en la maqueta; se gira uno a los ~2 s; su salto, en la página de su manada del bestiario. | hecho en expediciones (#433); el degollador en los asaltos, en #457. Con su nombre en la barra |
| **Trampa:** espera entre las dos líneas; el primero que salte o cargue cae, clavado; se queda hasta que alguien cae y la recarga empieza entonces. | hecho (#433); en los asaltos, como antes. Desde el 28 dic, también quien pasa andando (fila «La Trampa, para quien pase por encima») |
| **A quién pegan** (tester; aprobado): cambian de blanco de vez en cuando entre los de delante y una manada no va entera a por uno. | hecho (#433): cambian cada 7–13 s, se reparten y sus especiales ya no salen a la vez ni al mismo |
| **Asaltos en dos líneas** (usuario, 25 dic: «solucionaría el caos»). No se descartó: CB8 se hizo en el visor y el asalto, que va por salas, se quedó en «separar y repartir en fondo» sin que nadie lo decidiera. Maqueta antes de programar (salas de 82 px, puertas, quien llega a mitad). Con esto, el degollador y la Trampa en el asalto. Maqueta creada (`tools/asaltos-lineas.html`, https://claude.ai/artifact/3GmcA78ASMy62miTN5NyHC): en el patio bastan las dos líneas con el frente fijo (cuerpo a cuerpo a 14 px del centro, columnas de 3 en fondo cada 15 px, los de lejos 22 px más atrás); en las salas de 82 px solo se lee por turnos (3 + 3 por bando, el resto en la puerta, sin recibir golpes; medir la dificultad). **Decidido (25 dic):** patio y salas grandes, dos líneas; salas pequeñas, por turnos (3 delante y 3 detrás por bando, el resto espera en la puerta y entra al caer uno de los suyos); los que no pelean, o huyen por el camino o se esconden temblando en el salón. Las flechas apuntan ya hacia donde vuelan (era un fallo del juego). Medido: ±3 puntos de fuerza respecto a antes, con el golpe de los bandidos de ×1,06 a ×0,96 (`BANDIT_V2`). | hecho (#435): `turnos` y `reach` en `core/assault.ts`, `lineas` en `rooms/raid.ts`, `asustar` en `rooms/crowd.ts`. El degollador y la Trampa en el asalto, en #457 |
| **Tirador en el balcón** (usuario, 25 dic): con el recibidor de dos alturas, un guardia que tire de lejos dispara al patio desde el balcón. En la maqueta: no le alcanza el cuerpo a cuerpo, baja si entran, cabe uno; subirlo un poco, que la barandilla lo tapa. El aviso «Pasarela y balcón» ya lo prometía. **Decidido (25 dic):** puesto propio, un guardia más (`post: 'balcon'`), con arco, báculo o varita. Suma unos 3,5 puntos de fuerza (medido con el mago). | hecho (#435) |
| **Asalto en negro en pantallas apaisadas** (móvil tumbado, ventanas de 900 a 1024 px): la tira de héroes ocupaba la primera columna de `.game` y la escena se quedaba con ancho 0. | hecho (#435) |
| **Los ocho golpes a todos, distintos** (muy crítico). **Aprobados los ocho (25 dic)** en la maqueta (`tools/areas.ts`, https://claude.ai/artifact/Hw6b8xyVJsVbBvQ8cQKVE8) y programados: datos en `data/enemigos.ts`, cifras en `AREA` (`core/movimientos.ts`), pruebas en `core/areas.test.ts`, lo que deja en cada héroe en `world/visor/areas-vivo.ts`. Aliento de fuego: a los de delante, con brasas bajo uno. Aliento helado: a todos, pegan más lento 5 s. Lamento: a todos, pegan más flojo 6 s. Ola negra: a todos, y arrastra a los de delante 3 s. Zarpazo: a los de delante (bestia y osos, además del abrazo). Granizo: seis piedras, cada una a uno (Dragona de la Corona Blanca y Guardián de las Nieves, a media vida). Lluvia de ceniza: quema a los de atrás 4 s y cubre el cielo de ceniza (Dragona de Ceniza y jabalí de ceniza, a media vida). Barrido: con brasas el del jabalí y la sierpe. Las brasas se apagan solas a los 4 s o con una verde. De paso: en directo, los guardianes no cambiaban el cielo a media vida (solo en la tira); arreglado (`mandaDe`). Dificultad, medida: a 1,1 puntos o menos de la de antes en los enemigos que cambian. | hecho (#439) |
| **Fuerza de los jefes** (usuario, 25 dic: «como estaban, pero que equiparse y aprender especiales marque diferencia; que escalen solo por el nivel; y un mínimo, para que no manden a uno solo»). `jefeFuerza` (`core/combat.ts`): por el nivel medio de los tres más altos; ni equipo, ni árbol, ni fama. Mínimos: de uno a tres héroes, el jefe es el de tres; y cada jefe tiene un nivel del que no baja (bestia 2, Archivero 5, Ahogado 8, Sierpe 9, jabalí 10, Reina 11, Dragona 12). Medido a nv15 con «Auto» (`tools/jefes-medida.ts`, media de los siete): sin equipo 33 %, equipados 88 %, con todo 97 %, dos con todo 55 %, uno solo 0 %. El riesgo del tablón, reajustado. **Tras las respuestas de los jefes** (#446; con ellas, Archivero y Reina subían unos 18 puntos), `JEFE_PESO` y el riesgo, otra vez medidos: «Auto» queda como estaba (nv15: equipados 86 %, con todo 98 %, dos con todo 53 %). | hecho (#443; el reajuste, en la rama); falta verlo jugando |
| **Dos historias a la vez** (usuario, 25 dic: casi no le habían salido; tenía el jabalí parado). `HISTORIAS_A_LA_VEZ` = 2: con una a medias llega la siguiente. La amenaza crece solo si ninguna está en camino. | hecho (#443); falta verlo jugando |
| **Revanchas de los jefes** desde Platino, una por escalón, más grandes y con un golpe más (usuario, 25 dic). **Contestada** (usuario, 25 dic; https://claude.ai/artifact/Hr9Y1WbtLRQT3nfrKVFt9r; vídeos, `tools/revanchas.ts`): bestia, salto a la espalda; Archivero, ¡Silencio!; Rey Ahogado, remolino; sierpe, bajo tierra; jabalí, la piara; Reina, los hilos; dragona, bloque de hielo. Medido a nv15 (Auto; con todo / solo equipados), sobre `jefeFuerza`: ×1,3 79 / 47 %, ×1,45 66 / 32, ×1,6 49 / 17. Reparto propuesto: la pelea, aquí; cartas, pasos y premio, el agente de misiones. **Decidido:** más duras por categoría (+30 % Platino, +45 % Mitril, +60 % Leyenda); carta nueva y directo al jefe; trofeo grande y una pieza legendaria a elegir entre dos; después de las siete, eliges tú qué jefe vuelve, cada cierto tiempo. Valen bestia, Ahogado («me encanta»; que en los 2 s caiga al menos un golpe de los de delante), jabalí y Reina. **Con cambios:** Archivero, mejor efecto, sobre todo el golpe en el suelo con el mazo; dragona, que el hielo dure lo bastante para reaccionar y marcar el bloque; sierpe, **otro golpe** (el de bajo tierra no le pega), que se propone con maqueta: «Engullir» (se traga a uno y lo escupe con bastante daño). Valen «Engullir» y el bloque de hielo; el mazazo, rehecho (la ola es el propio suelo, sin cuadrados planos: «bajan el nivel de calidad») y por confirmar: https://claude.ai/artifact/F5hyz9ScYkD9u7MyWgGrj8. El mazazo nuevo del Archivero, con el suelo que se levanta, **aprobado** («muy bueno el pisotón ahora», 25 dic). **Hecha la pelea** (`core/revanchas.ts`, `golpeRevancha` en `core/combat.ts`, `world/visor/revancha-vivo.ts` y `vfx-revancha.ts`, `art/hielo.ts`): los siete golpes, el jefe un 20 % más grande y la fuerza por vez; se prueban en el Campo de pruebas («Revancha») y se sacan en vídeo con `tools/revanchas-vivo.ts`. Medido a nv15 (Auto; con todo / solo equipados): la primera 72 / 39 %, la tercera 42 / 12 %. **Cartas y premio, hechos** (contestado, usuario, 25 dic; https://claude.ai/artifact/VFvoBBZZUXmQnrBhCTi8no): una carta por jefe, una sola vez y cada tres días, con un título claro («Revancha contra la bestia de Hondogrís (II)»); la primera victoria da trofeo grande, una legendaria de su pareja (siempre esa, aunque se tenga) y la mitad del oro y la fama de su historia (el Archivero, que no daba nada, 190 y 8); (III) y (IV) cambian el marco a mitril y a oro (`premioRevancha` y `avisaRevancha` en `core/guaridas.ts`, `ui/trofeoJefe.ts`). **Cambio** (usuario, 25 dic): la versión va por categoría y para todos los jefes a la vez, (II) en Platino, (III) en Mitril y (IV) en Leyenda (`vezDe`, `core/revanchas.ts`); se les visita en su guarida, sin segundo encargo por carta (la carta, si vale, solo avisa). **Hecho** eso, el riesgo del tablón con la versión (`tools/jefe-riesgo.ts <n> <semilla> <versión>`; con legendarias promete algo de menos: 18 % y se gana el 33 %) y que, al acabar la historia, el informe cuente que se ha descubierto la guarida y cada cuánto vuelve. | hecho, con aviso de novedades (`guaridas`); falta verlo jugando |
| **Trofeos grandes por la taberna** (usuario, 25 dic: «lo dejamos en el almacén de trofeos y luego atacamos ese tema»). Los de las revanchas se quedan en Héroes › Equipo › Trofeos: ni en la pared del salón, ni se venden, ni se roban. Colgarlos espera al sistema nuevo de decoración, aún por pensar (con los trofeos por salas de Mitril). | más adelante |
| **Guaridas en el mapa** (idea del usuario, 25 dic): al ganar a un jefe se sabe dónde vive y, pasados unos días, se le puede volver a visitar. «Vigilar que no sea un caos de botones». Propuesta: sin botones nuevos, una marca en el lugar que ya está en el mapa y la visita dentro de su ficha; premio menor al repetir. En lugar de las 33 marcas de pasos cumplidos que deja hoy tener todas las historias hechas. Maqueta creada: https://claude.ai/artifact/F5hyz9ScYkD9u7MyWgGrj8. **Contestado** (usuario, 25 dic): se visitan desde la primera victoria, con la fuerza de siempre hasta Platino; el nombre dice la versión («La sierpe de Sierra Parda (II)», luego III…) para avisar de que es más dura; cada jefe descansa 10 días; al repetir, oro, materiales, **poca** fama y una legendaria de vez en cuando. Marcas de pasos cumplidos, quitadas (PR 449). **Hecho** (`core/guaridas.ts`, `ui/Guarida.tsx`): la cueva en el sitio del jefe (roja con ojos si está, gris si descansa), su ficha y «Preparar la visita», que pone el encargo en el tablón (tres días; no quita sitio) y abre su hoja. Paga un 55 % más que un encargo normal, +1 de fama, 4 materiales de más y una legendaria el 15 % de las veces; sin trofeo. En las partidas de antes, los jefes vencidos ya están de vuelta. El «(II)» y más fuerza, con las revanchas. | hecho; visto en móvil y escritorio, sin jugar por el usuario |
| **«Bajo tierra» para las sanguijuelas** (usuario, 25 dic: «muy buen ataque»), aunque sin el golpe tan fuerte. Se mete, sale debajo de uno de los de atrás (sin nadie detrás, de los de delante), le pega 0,9 veces su golpe sin levantarlo, se queda 0,9 s y vuelve. Rojo, cada 11 s. Bajo tierra no le alcanza nadie y la Trampa no la caza (no pasa por encima). Solo la manada de las marismas; las que acompañan a los guardianes, como antes. `vaPorAbajo` en `core/combat.ts`; medido con `tools/tunel.ts` (nv3: 94 → 93 % de victorias). | hecho (#453); falta verlo jugando |
| **Tres dudas cerradas** (usuario, 25 dic): los colores del Archivero se quedan en amarillo y naranja; la Trampa no hace nada si nadie salta ni carga por encima (el 28 dic se amplía a quien pasa andando); el oso común no lleva Desgarro (como está). | hecho |
| **El duelo online y el combate, del mismo sitio** (encargo del agente del online, 25 dic): que una mejora del combate llegue al duelo sin portarla, sin cambiar cómo se juega. Lo lleva la sesión hija «Combate y duelo: un solo motor». | hecho (ver `online.md`); falta probarlo entre dos móviles |
| **Categorías de gremio con escalones I, II y III** (**decidido**, usuario, 25 dic; https://claude.ai/artifact/62qpTgMwL7YYrkVGwkCx8F): Cobre 0/12/25, Hierro 40/60/80, Plata 100/125/150, Oro 180/220/260, Platino 300/400/500, Mitril 650/850/1100, Leyenda 1500/2200/3200 (**cifras cambiadas** el 28 dic, y lo de cada 1.000 tras Leyenda III: ver «La fama» en `economia.md`). Lo que abre Leyenda pasa a Platino. Los encargos suben con cada escalón, en dureza y en paga (`perHero`, `core/generate.ts`). Un premio pequeño en cada escalón y algo que se abre en cada categoría: cuáles, en la maqueta de las revanchas (https://claude.ai/artifact/Hr9Y1WbtLRQT3nfrKVFt9r). **Contestado** (usuario, 25 dic): el escudo lleva el marco del metal y los remaches; Mitril abre trofeos por las salas (hoy van en el salón; depende del sistema nuevo de decoración, por definir); Leyenda, las dos cosas (estatua y encargo de leyenda); valen los premios; quien ya tiene la fama, una carta con lo que abre y una sola pieza, sin bolsas. **Decidido:** remaches abajo; una sola palabra, «fama» (fuera «reputación», es y en); tras Leyenda III, IV, V… cada 1.000 de fama, sin metal nuevo. **Decidido** (usuario, 25 dic): al salir las categorías, la fama de quien pase de 350 baja a 350 una sola vez (carta que lo explica; se guarda la cifra antigua), para que los testers vivan la subida. Ojo: `rankIndex` lo usan plantas, salas, encargos, asaltos, incidentes y objetivos. **Programado** (25 dic; para todos, no solo con Beta): los siete rangos con sus escalones y Leyenda sin fin (`RANKS`, `gradoDe`), los encargos que crecen con cada uno (`rangoEncargos`), los premios y la elección de pieza (`core/ranks.ts`, `ui/PremioRango.tsx`), la carta de estreno con la fama bajada a 350 (`estrenaGrados`; la de antes, en `famaAntes`), el escudo en la barra y en los tres rótulos (`rankShield`) y «fama» en todos los textos. Asaltos, incidentes y botín, de Platino para arriba, como en Platino (`rangoTope`). Piezas a elegir (cifras de partida): Hierro buena, Plata y Oro raras, Platino y Mitril épicas, Leyenda legendaria. Medido (12 partidas, 70 días, Beta): el oro del día 30 pasa de 2.350 a 2.540, y el del 70, de 30.400 a 36.400; se acaba en Mitril III. **Falta:** trofeos por las salas (Mitril), estatua y encargo de leyenda (Leyenda), revanchas (Platino) y verlo jugando. | a medias |
| **Marcas de las historias en el mapa** (**decidido y programado**, usuario, 25 dic): el recorrido y los pasos, solo mientras la historia está a medias; cumplida, desaparecen (`MapPanel.tsx`). | hecho |
| **Reacciones en el duelo con amigos** (pregunta del usuario, 25 dic): al parar algo, el duelo (`src/duelo/enVisor.ts`) enseña el gesto y el dibujo de cada reacción (`visor/reacciones.ts`), «¡Parado!» del color de lo parado, el instante quieto con su temblor (solo del dibujo: el reloj de la pelea no se entera) y el sonido por color, en los dos sentidos. | hecho |
| **Asaltos que crecen sin más gente** (usuario, 25 dic): más fuertes poco a poco, no más enemigos («es un caos»). **Decidido:** como mucho 6 bandidos, con la misma fuerza total que los 9 de antes: se reparten vida, golpe y sacos (`BANDIT_TOPE`). | hecho (#457) |
| **Seis bandas distintas** (**decidido**, usuario, 26 dic, todo «vale»; https://claude.ai/artifact/E4bj2vWkg18R51j99Rtubc): cada una con su gente y su dureza (`core/bandas.ts`) y su aspecto (`art/bandas.ts`; en su ficha, una foto de los seis a su manera, `world/visor/fotoBanda.ts`; en el patio, las antorchas alumbran la mitad para que se note la noche; por oficio: ya no se dibuja de navajero a quien pelea de arquero). La amenaza decide cuál viene (menos de 40, Ratas, Tuerto o Cuervo; 40–79, cualquiera; desde 80, Lobos, Mano Negra o Compañía), nunca la misma dos veces seguidas, y ya no suma fuerza. El chivatazo (chapa del Gremio y marca del mapa) abre su ficha del bestiario, con quién viene y qué arma va bien. Medido (60 asaltos, medio gremio, sin equipo), parados en Oro/Platino/Mitril: Ratas 100/100/100, Tuerto 73/77/100, Cuervo 65/72/95, Mano 68/67/92, Lobos 57/63/90, Compañía 43/47/70; con todo el gremio, 100 %. | hecho (#457) |
| **Degollador y Trampa en los asaltos** (**decidido**, usuario, 26 dic): con Lobos, Mano Negra y Compañía, desde Oro (antes, un matón en su sitio). Salta por encima a por uno de los de atrás y, al rato, uno de los nuestros se gira a por él; la Trampa espera en su sala entre las dos líneas, le deja clavado, y al cambiar de sala se recoge lista. | hecho (#457) |
| **Guaridas y encargos, a mano** (usuario, 26 dic): la cara del jefe en el mapa (en oro y latiendo si ha vuelto; gris y con los días si descansa) y en la hoja de su visita (`Emblema`, `ui/Guarida.tsx`); si se cierra la hoja sin mandar a nadie no queda encargo, ni sale repetido en la ficha del sitio; «Quitar del tablón», con pregunta (ni historias ni rescates; acción `descartar`); y el filtro del tablón, como el de los héroes. En el móvil, con cuatro o más, el nombre va bajo el retrato en las tarjetas de pelea («en el suelo» se salía). | hecho (#458); la cara del jefe también en todos los encargos de las historias que acaban en uno, con «?» hasta enfrentarse a él y el paso («2/3») en la esquina (usuario, 26 dic): hecho (#459) |
| **Riesgo y grupo sugerido contra jefes** (usuario, 26 dic: «marca pan comido pero luego pierden»; que «Sugerir» llene el grupo). Hecho (#459): en la hoja, una sola barra, «Contra el jefe», con la raya en lo que hace falta para «Pan comido» (antes marcaba la fuerza del jefe, y salían pruebas que no cuentan). **Medido** (12.000 peleas de historia): «Pan comido» promete 83 % y gana 66 %; en las revanchas es al revés (promete 9–23 %, gana 18–39 %). Con los mismos héroes, tres ganan más que cuatro (niveles 4–8, 9–12 y 13–15: 37, 58 y 66 % contra 27, 44 y 47 %), porque `JEFE_CUANTOS` pasa de 0,66 a 1; por eso «Sugerir» se queda en tres. Con 0,85 para cuatro: 43, 65 y 70 %. **Decidido** (usuario, 26 dic: «Bajar un 15 por ciento»): `JEFE_CUANTOS[4]` = 0,85. «Sugerir» llena el grupo contra jefes mientras la cuenta no empeore, y el riesgo se ha reajustado con 45.000 peleas, contando también el nivel y si es revancha. Comprobado con 6.000 peleas nuevas de grupos sugeridos (de ocho héroes): «Pan comido» promete 80–90 % y gana 80–94 %; media, historia 67/69, (II) 72/70, (IV) 42/43. Con la partida del usuario (día 585), llena las cuatro plazas. Los encargos de jefe creados antes con tres plazas siguen con tres. | hecho (#461) |
| **Lo que pide un jefe, igual vayan los que vayan** (usuario, 27 dic, por un tester: al pasar de tres a cuatro subía lo que pide). El valor va con el encargo (`jefePara`, `JEFE_GRUPO`): la Bestia, el Archivero y el Ahogado, en su historia, pensados para tres («simplemente con 4 será más fácil»); la sierpe, el jabalí, la Reina, la Dragona y todas las revanchas, para cuatro («Los últimos para cuatro»). Un encargo de antes con menos de cuatro plazas, siempre como para tres. Solo cambia con el nivel de los tres más altos. En la hoja, la vida y las armas cuentan en el lado del grupo. Riesgo reajustado con 36.000 peleas. **Medido** (9.000 parejas en Auto, los mismos héroes a su nivel, tres / cuatro): Bestia, 76 / 96 %; Archivero, 73 / 97; Ahogado, 87 / 99; sierpe, 33 / 77; jabalí, 47 / 77; Reina, 43 / 77; Dragona, 32 / 70; (II), 31–34 / 71–72; (IV), 11–12 / 37–46. | hecho (#465) |
| **Pulido del mapa** (**decidido**, usuario, 26 dic; https://claude.ai/artifact/Wdd6h6HcnGFCPGzfax3iCB): la versión A. Una marca por sitio y solo donde pasa algo (placa con «!» o cuántos encargos, el borde del peligro más alto; la placa roja del paso de su historia; la cara del jefe); si comparten sitio, en fila. El resto, sin nombre hasta tocarlo o acercar a ×4. La barra de arriba, en vez de la leyenda: cuenta y lleva a lo suyo, de uno en uno. Terreno a color algo más apagado. El recorrido, con los pasos hechos, mientras la historia está a medias. | hecho (#459) |
| **Interfaz de la pelea** (idea del usuario, 26 dic; la ve en otro chat): tiempo de carga más visible y el botón de la respuesta encima de quien pueda darla. | pasa a «Los ojos, en la pelea»: el anillo grande del aviso y la burbuja sobre quien puede parar |
| **Movimientos:** pisotón (gigante, gólem), maldición (la Reina), desgarro (oso pardo, lobo enorme) y la carga que atraviesa (los dos jabalíes grandes). | hecho (#446); «Arrollar», confirmado; el oso común no lleva Desgarro |
| **Los jefes responden a nuestros especiales** (decidido, 25 dic): solo los jefes, a dos colores cada uno (`core/replicas.ts`), siempre que pueden (cada 8 s) y nunca mientras cargan lo suyo o aturdidos. Se ve en su ficha (cuadritos), en la escena (gesto, onda y «¡Parado!») y en el bestiario. Con `tools/replicas.ts` (niveles 5, 10 y 15): Auto 64 → 59 %, esperando el momento 66 → 64 %. | hecho (#446); el orquestador reajusta la fuerza después; colores del Archivero (amarillo y naranja), confirmados |
| **Zancadilla** con el salto del pícaro (crítico): salta hasta el que se prepara, aunque esté en la segunda línea, barre a ras de suelo y vuelve de otro salto. En las reglas ya llegaba; faltaba verlo (`world/visor/reacciones.ts`). | hecho; el salto, aprobado (usuario, 25 dic) |
| **Efectos propios de las reacciones:** hechos, solo con Beta (#441). **Decidido** (usuario, 25 dic; https://claude.ai/artifact/AFLrfY7tGC5Pvy9LgZAuTJ): gustan las 26, con el muro de llamas más bajo y corto para que se vea el choque; del «¡Parado!», solo la palabra; un sonido por color (rojo, acero; naranja, silbido; azul, trueno; verde, campanilla; morado, cadena; amarillo, golpe seco: `para_*` en `audio/audio.ts`). Movimientos en `world/visor/reacciones.ts`, dibujos en `vfx-reacciones.ts`; para verlos, `tools/reacciones.ts` (y en peleas de verdad, `tools/r3-pelea.ts` con `RE=`). | hecho; los sonidos «se pueden mejorar muchísimo», pero así de momento (usuario; https://claude.ai/artifact/3Uzs1tvfS3ioZsvU4zpQ1j) |
| **Jugar bien tiene que notarse:** +15–20 puntos sobre Auto. El 25 dic, `npm run combate -- --rapido --modo jefe`: «sabe» 35,1 %, IA 34,9 %. Ojo: «sabe» es una estrategia fija, no una persona. Al final, que lo de arriba cambia las cifras. | aparcado (usuario, 28 dic: «me está pareciendo bien, te iré indicando»); falta |
| **Los ojos, en la pelea y no en los botones** (usuario, 26 dic: «los combates te los pasas mirando los botones de abajo y no disfrutas de los efectos y animaciones»). Maqueta jugable: `tools/interfaz-pelea/`, https://claude.ai/artifact/Au8yoc3gSWs73UxLK1HuAE. **Elegida** (27 dic): **tocar en la escena**, por refinar («es la que más me encaja»). El freno ante los golpes gusta, pero solo sin conexión: en línea la pelea no se puede frenar. La versión de los dos botones, descartada; la de momentos, para el tutorial. En la maqueta, ya refinada: freno de dos segundos ante los golpes del jefe que se pueden parar, versión en línea sin freno, dos especiales por héroe y la ficha al dejar el dedo. **A petición del usuario** (27 dic), también en la maqueta: los botones en fila, a la misma altura y quietos; en gris con un arco mientras recargan, en dorado al estar listos (con un «2» si hay dos especiales); y una marca pequeña del color del ataque, con su arco, en quien podría pararlo pero aún recarga la reacción. La fila gusta; el amarillo de los botones, no («no me acaban de convencer»): en su lugar, cada especial de **su color** (`COLOR_ESPECIAL`, el mismo con el que los jefes deciden si lo paran): el arco y el botón listo, vivos; recargando, apagado (idea del usuario). **Elegido** (usuario): relleno de su color, oscurecido si no está listo; listo, sin contorno oscuro, brilla y parpadea; al elegirlo y mientras se prepara, el arco se deshace al revés y unas chispas se juntan en el botón; la reacción, con forma de escudo para diferenciarla (`Boton.tsx`). **En el juego** (27 dic, con Beta): `src/ui/MandosEscena.tsx` y `BotonHeroe.tsx`, en las peleas de jefe, encargo y expedición y en el duelo en línea (sin freno). A petición del usuario, los botones van **bajo los pies**, a casi un héroe de distancia, y la vida **sobre la cabeza**, también la de los enemigos (con la del jefe más ancha). Las tarjetas de antes quedan para la pausa del principio. A las preguntas de «Decidir» que no contestó, lo propuesto. | hecho; falta que el usuario lo pruebe en un móvil de verdad |
| **Los asaltos, con los mandos en la escena** (usuario, 28 dic; https://claude.ai/artifact/981H399J7FwhSbhKpLykp7). Elegido: los botones bajo los pies, una fila por sala; a los que no se ven no se les manda (tampoco sale ya la ventanita de la otra pelea); fuera las fichas de los bandidos, basta con cuántos quedan en pie; freno de 2 s solo con el cabecilla; y el botón de la cámara, solo si se ha movido la vista. En `ui/MandosAsalto.tsx` y `ui/RaidCrew.tsx`; para probarlo, `tools/interfaz-asalto/`. | hecho (#486); falta verlo en un móvil de verdad |
| **El asalto, igual que las demás peleas** (usuario, 28 dic: «el combate no es igual que en otros sitios»). Iba ×1,6, los especiales salían sin cargar y no se veían los gestos, las reacciones ni el «¡Parado!». Ahora (Beta) va al ritmo de las demás mientras se pelea, los especiales cargan (menos la Trampa, que llegaría tarde), y se ven los gestos y efectos de `visor/gestos.ts` y `reacciones.ts` (`world/rooms/raidGestos.ts`), los estados, el «¡Parado!» y el «¡Fallo!»; parada en cada golpe, temblor, freno de 2 s ante el cabecilla (sin Auto) y cámara lenta en el último. Bandidos con vida ×0,93 y golpe 0,96 → 0,90, para que la dificultad quede donde estaba. | hecho (#486) |
| **La Trampa, para quien pase por encima** (usuario, 28 dic: «si cae la línea delantera los cuerpo a cuerpo del enemigo avanzarían a atacar a nuestros rangeds y ahí podrían pisarla»). El que va a pie a por uno de los de detrás (o a por el clérigo que vuelve a su línea) la pisa y se queda clavado; al soltarse, sigue. No caduca, y no se recarga hasta que alguien cae. «Auto» la pone también contra los de cuerpo a cuerpo. Igual en los asaltos. En el duelo sigue actuando al momento. Medido con grupos de nivel 5, 8 y 11: las victorias no cambian (±1 punto). | hecho (#490) |
| **La preparación, sin los botones de antes** (usuario, 28 dic): en las tarjetas de la pausa del principio (jefes, expediciones y duelo), solo el icono de su color y el nombre de cada habilidad. Ya no se deja nada en cola en esa pausa: se eligen blancos. En el duelo, los iconos del rival, también de su color. | hecho (#490) |
| **Duelo: 15 s de preparación** (usuario, 28 dic; eran 6; en las demás peleas, 30). `PREVIA` en `duelo/partida.ts`. | hecho (#490) |
| **Ver morir bien al último enemigo** (usuario, 27 dic: «hay que dejarlos morir en el slow time que de tiempo a verlos bien morir»): en la cámara lenta del golpe final, que sus cuadros de muerte pasen más despacio y se vean enteros. La cámara lenta acababa justo antes de que cayera; ahora dura 2,5 s y llega hasta que está en el suelo (`SLOW` en `src/ui/impact.ts`; también en el duelo). | hecho |
| **Tutorial del combate nuevo** (idea del usuario, 27 dic): un entrenamiento con las notas de Fausto contra muñecos de paja, antes de la primera pelea que se juegue; se repite desde la Guía del gremio › «El combate». Sin aviso de novedades por ahora. Cómo es y dónde está: [`encargos/tutorial-combate.md`](encargos/tutorial-combate.md). | hecho (30 dic); falta que el usuario lo pruebe en un móvil de verdad |
| **Mandar en la preparación de un duelo y ver a quién has elegido** (usuario, 30 dic): en la preparación se arrastra a un héroe (él o su tarjeta) hasta un rival; la flecha va con el dedo, también peleando. Al elegido o arrastrado le late el contorno en duelos, jefes, expediciones, entrenamiento y asaltos (`resalta` en `visor/marcha.ts`, `elegido` en `rooms/crowd.ts`). | hecho (30 dic, PR 504); falta probarlo entre dos teléfonos |
| **Los muñecos del entrenamiento, también en «Practicar» de El Palomar** (idea del usuario, 30 dic): el rival ya se llama «El muñeco de paja», pero sale con héroes normales. Decidido con maqueta: todo de paja, sin pelo, con la banda del color de su clase, las armas de madera y el nombre de su clase («Guerrero de paja»). Solo cambia el dibujo (`src/art/heroes/paja.ts`, `munecos` en `src/duelo/partida.ts`). | hecho (30 dic) |
| **Un solo aviso del combate al llegar la Beta a todos** (usuario, 29 dic): uno que invite a entrenar; los demás, en la Guía del gremio. Enseñárselo antes. | falta (al salir de la Beta) |
| **Icono de cómo pelea** (la clase del enemigo): solo los acechadores llevan marca, la del salto, en su cara de la barra (usuario, 25 dic; https://claude.ai/artifact/9RPZAGAgKzZJtU5j9PaUGs). `acecha` en `ui/FightHud.tsx`. En rojo, el color de lo que lo para. | hecho |
| **Un icono por habilidad:** sí, los 54 (usuario, 25 dic; https://claude.ai/artifact/9RPZAGAgKzZJtU5j9PaUGs). `ICONS`, `RESP_ICON` y `ATK_ICON` en `art/intenciones.ts`. | hecho |
| **Textos:** segundos de verdad en las 54 habilidades y las maestrías, y la Carga dice que va a los de delante. Salen de las cifras del motor (`ui/textosHab.ts`, por `RITMO`): los que ponían número estaban mal (Bola de fuego, 4 s por 6; Atadura, 5 por 8; Embestida, 1 por 1,5; las maestrías, 5,5 por 5). | hecho (#446) |
| **Por confirmar, de Armas:** el clérigo con maza, el aviso de «sin arma» y las caras en fila también en ordenador: todo bien como está (usuario, 25 dic). | hecho |
| **Repasar Auto con el usuario:** «he probado y no parece mal». Volver a mirarlo tras los cambios de arriba. | a medias |

**Por confirmar jugando** (salió al releer los 159 mensajes del usuario desde el 19 dic, el 25 dic; no estaban en
la tabla):

- **Pulsar una reacción en falso:** el botón se ve apagado, pero se puede usar («lo probamos y te digo»).
- **Solo el pícaro llega a la segunda línea enemiga:** propuesta del 20 dic, sin respuesta.
- **El asalto, igual que las demás peleas** (#486), y si se nota el reparto en fondo en las salas pequeñas.
- **Icono del Salto** (dibujo nuestro, sin visto bueno).

**Más adelante (anotado, no olvidar):**

- **Especiales de dos colores:** pegan más y los para cualquiera de los dos; sobre todo en jefes.
- **Ramas** a ~4 habilidades y 4 reacciones, y el nivel 15 (9 de 10 sin nada). Pedido: poner ya los
  «Próximamente» que falten, para reservar el sitio.
- **Pergaminos y habilidades secretas.**
- **El arma al elegir encargo** (usuario, 24 dic). Contra jefes, hecho: cuenta en el riesgo y en el grupo sugerido (#427),
  y el aviso de que la historia acaba en jefe, con su cara y el paso (#459). **En los encargos normales, hecho** (31 dic, usuario;
  #513): `src/core/contraQuien.ts` dice contra quién se pelea y qué arma va mejor. En el riesgo y en «Sugerir»,
  todas a favor valen un 8 % más de poder y todas en contra, un 8 % menos (`ARMA_RINDE`; la media del grupo). En la hoja, la
  cara del enemigo, su tipo y qué armas van mejor (solo con pelea segura; de un jefe, tras enfrentarse a él) y ▲/▼ en
  cada retrato. Al perder contra un jefe con más de la mitad en contra, siempre una línea en un recuadro (sin la nota de Fausto).
  Las peleas no cambian. Comprobado en 743 encargos igualados: con todas a favor se promete el 75 % y se gana el 76; en
  contra, el 52 y el 54.
  Maqueta: https://claude.ai/artifact/91xK9LcBPu7EF51Y7m5CtR. Medido (3.683
  encargos simulados, niveles 3–15, mismos héroes cambiando solo el tipo de arma): en las peleas igualadas (promesa del 25
  al 90 %) se gana el 85 % a favor, el 76 igual y el 60 en contra; en las fáciles, 99,9, 99,4 y 97,5.
  **Cada encargo, con el enemigo de su texto** (30 dic, usuario; #512): `src/data/bichos.ts` apunta el
  de cada amenaza, y `bichoOf` (`core/journey.ts`) lo da para la hoja, la pelea y la tira. Antes se buscaban palabras sueltas
  y uno de cada cuatro con pelea segura salía cambiado. Los orcos pasan a trasgos (usuario); grifo, perro y gato, a lobos y
  ratas («un lobo grande», uno normal, y «unos lobos despistados»: nada de lobos gigantes en los textos, que hay un jefe así). Medido con las mismas 14.000 salidas (niveles 1–15): se gana el 95,7 % (antes 95,6) y, en las
  igualadas, el 69,1 (antes 67,7).
  **Murciélagos y avispas** (31 dic, usuario: valen; #512): en los encargos y en las expediciones. Avispas: bosque,
  sierra y marismas. Murciélagos: bosque y ruinas, solo al alba, al caer la tarde y de noche (`Rival.oscuro`), y en las cuevas
  de esos dos rumbos si la entrada sale mal. Medido (1.600 peleas por enemigo y rumbo): murciélagos 65 %, avispas 61 %; los demás,
  del 55 al 77.
  **Espectro** (31 dic, usuario: vale; #512): uno solo, mágico, con su lamento (brujo), verdemar o gris al azar; desde 6 días, con el violeta (tirador) detrás; en sierra, marismas y ruinas, y en
  los encargos que hablan de fantasmas.
  Con los espectros el cielo se nubla poco a poco; el visor tiene ya un cielo cubierto (los nubarrones de la taberna), también
  con lluvia, nieve y tormenta.
  **Acechadores que vuelan** (31 dic, usuario; #512; vienen dos cerca, sin acechador, y tres, cuatro y cinco desde
  3, 6 y 9 días, `ENJAMBRE`): el murciélago rojizo y la avispa naranja, uno extra por
  grupo (dos, lejos) que salta a por los de atrás; los normales siguen, con su color por sitio (el ceniciento en la sierra,
  la verdosa en las marismas).
  **Arreglos de las cuevas** (1 ene, usuario; en la rama, sin PR): a la carta de la cueva con murciélagos le faltaba el nombre
  de la placa (se descolocaba) y decía «seguro» fuera como fuera la pelea (ahora el riesgo y la pelea sacan la fuerza del mismo sitio, `ExpOption.pelea`; las
  ruinas avisaban de algo menos); al decidir si se juega, la escena y el recuadro
  ya están dentro de la gruta (`enGruta`). Dentro, la carta
  dice «Pelea en la cueva» y «Dentro les esperan…». Sin decidir: el riesgo que se avisa se pasa de duro con los guardianes
  (dice 55 % y se gana el 82) y con gente unida por el camino, que no se cuenta (55 y 91; muestras pequeñas).
  **Cuevas** (31 dic, usuario; #512): una cada 7 días de marcha (antes, 13–15) en los cuatro rumbos, de dos tipos:
  la de siempre (con tirada; si sale mal, murciélagos o, en el bosque y la sierra, sus lobos) y la de los murciélagos
  (`nido`: pelea segura y mejor botín, `EXP_NIDO_LOOT`). Textos del `nido`, por aprobar.
- **Asaltar nosotros** (usuario, 30 dic): bases de bandidos con sus salas y, después, tabernas de amigos; de paso, pulir el
  asalto de hoy. Es la F5 de `encargos/combate.md`. Lo lleva otra sesión, desde la propuesta.
- **Maestrías de arma:** hechas (PR #440, en `main`). Efectos, ficha
  y árbol, aprobados (usuario, 25 dic; https://claude.ai/artifact/NUgp8nmFKRHaxe17fx9a4n). **Decidido** (usuario, 25 dic; https://claude.ai/artifact/UnwkTaC9j351YtReG34CAM y
  https://claude.ai/artifact/8a11Hrrkky9r2VsuWyfiNt): dos nodos por arma y rama. **Manejo**, al 8: +10 % de golpe
  normal y un 10 % más seguido; el de un arma repetida se investiga una vez (`gemelo`). **Efecto propio**, al 15,
  contando golpes. Mitad de oro y materiales, días normales; 25 nodos (~50 días, 16.750 de oro).
  - **Reparto** (`MAESTRIAS`, `core/arboles.ts`): Muralla, espada (contraataque) y maza (aturde); Rompedor, espada
    (sin defensa) y hacha (sangra); Sombra, puñal (doble) y espada (contraataque); Ponzoña, puñal (veneno); Elementos,
    báculo (brasas) y varita (rebote); Arcano, báculo (cura); Sanador, báculo (cura); Inquisidor, maza (aturde) y
    báculo (deslumbra); Arquero, arco (tiro medido); Trampero, arco (marca). Cifras: `EFECTOS`, `core/maestrias.ts`.
  - **Se pone sola** con el arma que lleva. Si no es de su rama, sin maestría: la ranura, vacía y marcada, y aviso al
    equipar. En el Campo de pruebas y los duelos (`LIBRE`) no hay.
  - **Contraataque, solo cuerpo a cuerpo** (usuario, 25 dic): los golpes de lejos, o de quien pega desde detrás como la
    Reina, ni cuentan ni se devuelven (`cuerpoACuerpo`). Medido (nivel 8, trío, 3.000 peleas; con el manejo → con el
    efecto): contra bandas con arquero, Muralla 17,4 → 20,3 % (antes 21,9) y Sombra 16 → 18 (antes 19); maza 23,6 → 25,4
    y segundo puñal 16,3 → 18,1. Contra lobos, bestias sueltas y los jefes a nivel 15 no cambia.
  - Efectos en la pelea: `world/visor/vfx-maestrias.ts`; para verlos, `tools/maestrias.ts`.
  - **Medido a nivel 15** (con los ataques de área de #439; Auto, cuatro con arma rara, árbol investigado, 600 peleas; sin →
    manejo → los dos): jabalí 73 → 82 → 90 %, Rey Ahogado 75 → 84 → 91, bestia 76 → 85 → 94, Sierpe 80 → 89 → 94, Dragona
    93 → 96 → 99, Reina 93 → 98 → 100, Archivero 95 → 97 → 99. Los enemigos no se han tocado: **los jefes los ajusta el
    orquestador** (usuario, 25 dic), contando con que un jugador puede tener mucho equipo y muchas habilidades y otro
    no. Hoy `jefeMedida` mira nivel, equipo y cuántos van (`homeFight`), pero no el árbol: ni habilidades ni maestrías.
- **Jefes de historia en el Muñeco** (no urgente).
- **Paisaje más allá** del día 12–14 (encargo de arte).
- **Oso con Zarpazo** a la primera línea: decidido y hecho el 25 dic, además de su abrazo. En las expediciones solo tienen
  golpe a todos los cinco grandes y el cabecilla, y de 3 a 8 avisos por pelea salen de 0 a 2.

**Medido el 25 dic** (Auto; antes → después). Al repartirse, los golpes ablandaban mucho las peleas (trasgos
a 10 días: de 37 a 87 %), así que se subió el golpe de los enemigos (`FOE_TUNE_V2`: `atk` 0,81, `packAtk` 1,05,
`manada` 1,06) y el de los acechadores. Jefes de historia: 40 → 42 % (1.400 peleas). Expediciones a 10 días, 96
por fila: lobos 53 → 64, oso 41 → 42, trasgos 36 → 44, contrabandistas 43 → 50. «Auto» para la mitad de los saltos.

**Decidido (usuario, 30 dic): no se suaviza nada.** Lo que sigue queda como dato.

**Ojo, medido por Armas el 25 dic:** contra una manada de tres con acechador, los tríos con dos de lejos ganan
bastante menos que contra un enemigo solo (nivel 8, rara +3, 1.000 peleas, «Auto»: explorador, guerrero y mago,
36 % frente a 57; clérigo, 41 frente a 53; mago, 24 frente a 30). Con guerrero o pícaro, no (56 frente a 52 y 53).
Es la gracia: llevar a alguien delante, Provocar, la Trampa.

Aparcado a propósito, no perdido: el campamento, el asedio
y los parajes de las expediciones (CB12, «no olvidar»), el multijugador
(CB12–CB14), el veterano y el templado (en marcha en la sesión de Armas).

**Bestiario (24 dic):** con Beta, el tipo de cada enemigo y el que le gana, a quién ataca, y también los
que han ganado al gremio (`beatenBy`, `lost`), con «Sin vencer». En la ficha, el enemigo respira (su
bucle de reposo; quieto con «menos movimiento»). Arreglado de paso: faltaban el trol, el
ahogado gigante y el trol del pantano, y la ficha de los guardianes se buscaba por el rumbo
(`ui/bestiario.ts`, ahora por su clave). Los enemigos de los encargos no cuentan en el bestiario.

**El triángulo, que se aprenda (24 dic, para más adelante; idea del usuario):**

- **Nota de Fausto** (como las del tutorial) tras perder contra un jefe si la mayoría del grupo llevaba
  armas en desventaja: explica que hay tres tipos (ligera, pesada y mágica) y manda al bestiario, que
  dice qué conviene llevar al próximo intento.
- **Hacía falta antes (hecho):** que el bestiario enseñe el tipo y a los que han ganado al gremio.
- **Hecho (31 dic):** las marcas en la hoja y el riesgo en los encargos normales; tras perder, una línea en vez de la nota
  (ver «El arma al elegir encargo»).

**Guardianes con tormenta (24 dic, hecho):** página `tools/guardianes-tormenta.html`. Elegido: el
cielo se cierra al llegar el guardián, siempre con el 3.º (y sus vueltas) y, con el 1.º y el 2.º, 1
de cada 4 (`EXP_GUARDIAN_TORMENTA`, `guardianTormenta` en `core/expedition.ts`, guardado en la pelea
como `exp.tormenta` para que la repetición sea igual). Tormenta en todos, con el sabor de cada rumbo
(`climaTormenta` en `world/visor/tiempo.ts`): bosque, aguacero con relámpagos; sierra, ventisca;
marismas, niebla cerrada bajo nubes negras; ruinas, arena densa que apaga la luz. Se cierra en
segundos al empezar la pelea y escampa al acabar (`TORMENTA_TAU`). Solo se ve. **Idea del usuario,
hecho (#426):** guardianes y jefes de historia que **invocan** la tormenta o la oscuridad en una fase
de su pelea (p. ej. a media vida): pide que el guion del motor marque la fase y que el visor cambie
el cielo en ese momento.

**Triángulo de armas (24 dic, decidido):** se queda fuerte («es la gracia»: pierdes y vuelves con el
arma preparada para esa ruta). Con la parte 3 de Armas, un mismo jefe va del 50 % al 89 % según las
armas del grupo; los jefes se ajustan al grupo típico, no al mejor equipado.

**Ajuste de jefes y oro tras armas (parte 3) y rasgos (24 dic, hecho):** `npm run ritmo -- --jefes
--variado` (nuevo: cada héroe con un arma al azar de las suyas). Cambios: `JEFE_PESO` jabalí 1,08 →
1,04; la Reina y la dragona, con la rampa común (0,7; antes 0,8 y 0,95). Con Auto, 200 por punto:

| Jefe | nv1 | nv5 | nv10 | nv15 |
| --- | --- | --- | --- | --- |
| bestia | 82 % | 67 % | 66 % | 68 % |
| ahogado | 61 % | 59 % | 63 % | 67 % |
| sierpe | 71 % | 66 % | 60 % | 63 % |
| jabalí | 74 % | 61 % | 68 % | 70 % |
| reina | 12 % | 61 % | 63 % | 67 % |
| dragona | 56 % | 62 % | 68 % | 71 % |

(La Reina a nv1 la pone su suelo de rango 4: no se da en partida.) Con el kit «mejor» de siempre (la
herramienta elige el arma de más valor), van del 48 % al 84 % según el triángulo, como se quería. Oro
(`npm run auditoria -- … 14 45`): con Beta, los encargos dan 33.787 por partida y sin ella 37.517;
el +18 % que medían los rasgos ya no está tras las armas, y nadie quiebra. No se toca.

**R4, jefes a la medida (24 dic, hecho en la rama):** el jefe de historia toma lo mayor entre su
suelo (lo que pide su encargo, por el rango) y la fuerza del grupo que va (`homeFight`) ×
`JEFE_MEDIDA` 2,7 × su peso (`JEFE_PESO`, retocado después con las armas: bestia 1, ahogado 0,84, sierpe 0,96, jabalí 1, reina 0,83,
dragona 1,08) × una rampa por el nivel medio (0,74 a nv1, entera a nv10). `jefeMedida` en
`core/combat.ts`; solo con Beta. Medido (`npm run ritmo -- --jefes`, trío G+C+M con su equipo): de
nv5 a nv15, 53–78 % y 59–86 s; a nv1, 47–65 % y 77–103 s (la Sierpe y la Reina a nv1 las pone su
suelo: 45 % y 10 %, caso que no se da en partida). Los especiales: ya tenían tres cada uno (dos y el
de su fase), dentro de los 2–4 del plan; no se han tocado.

**R3b, pausa y dificultad (24 dic):** elegido B, golpe normal ×1,15 (`PAUSA_GOLPE`, `core/combat.ts`:
un golpe cada ~2,3 s; los especiales, reacciones y avisos igual; el asalto no). Hecho, con los
añadidos del pool (cifras mías, por revisar en el Campo): Rayo salta a otro con ×0,5 si tumba al
blanco; Castigo ×1,5 a no muertos; Bendición +3 de defensa 6 s; Provocar +6 de defensa (antes +3);
Puñalada crítico seguro (×1,8) si el blanco pega a otro. **Dureza (usuario: punto medio):** `PELEA_MEDIDA` de 0,57 a 0,76. Pelea normal 89–95 % con
«Auto» y 41–52 s (`npm run ritmo`); el encargo «a su medida» sale bien un 55–66 % (antes 60–72 %)
y fracasa por perder la pelea un 6–8 % (antes casi nunca). Con 0,83 (el 85 %) habría sido 51–60 % y
13–15 %. La auditoría del oro no juega las peleas: no lo ve. Página: `tools/r3b-ritmo.html`.

**Enemigos en el móvil y bandidos en fondo (24 dic, hecho):** página `tools/r3-enemigos-movil.html`.
Elegido: A, caras en fila con el nombre en pequeño encima y una barra fina (en todas las pantallas,
falta confirmar si solo móvil); el jefe sigue con su barra grande. En fondo, héroes y bandidos: de
dos en adelante en dos filas (fondos 17 y 27) al tresbolillo, y en tres (15, 23, 31) si no caben
hasta la pared (`raid.ts` `brawl`, `crowd.fondo`). Ver si en las salas de 82 px se nota bastante.

**«Ver la pelea» de expediciones y encargos (21 dic, hecho):** con Beta iba a una pantalla aparte y vieja (`ExpFightReplay`, ya borrada), sin líneas, gestos ni nada de R1–R3. Ahora va a la pelea de los jefes como repetición (`BossFight`, con `artesExp` también para los encargos). **Queda:** la tira de la expedición (lo que se ve mientras viajan) pinta la pelea a la antigua (sin líneas): `coloca` solo usa las líneas en directo (`vivo.filas`).

**Con los árboles (4d), no olvidar:** los especiales nuevos pasan del Campo a la partida (cada uno
en su rama); la Andanada deja sitio al Disparo apuntado; los añadidos del pool a los de hoy (Rayo
que salta, Castigo contra no muertos, Bendición con defensa, Provocar que aguanta, Puñalada con
crítico seguro) van con R3b; especiales que empiezan la pelea ya cargados (idea del usuario).


## Rasgos (en curso, 24 dic)

Sesión propia (agente de los rasgos en combate). Auditoría, propuestas, cifras y respuestas en
[`rasgos.md`](rasgos.md). Programarlo (fase 2), solo tras fusionar el PR de las armas.

- **Ronda 1, decidida** (https://claude.ai/artifact/AmFFNPb74SLLN6kbGerMvd, `tools/rasgos-1.html`): peso
  notable, su cifra y como mucho un detalle de conducta (colores, estados, especial, Auto, formación); los
  que saltan en un momento se ven (palabra y destello); dos al nacer y hasta cuatro con los ganados;
  se ganan también con gestas. **El cobarde va a la línea de su arma** y, al 30 % de vida, se retira 4 s a la
  segunda con un efecto de miedo. Los 14 de hoy, aprobados (se suma a lo que ya hacen); siete nuevos
  aprobados y Templado fuera. Mezcla: 25 % buenos, 25 % malos y 50 % mixtos.
- **Ronda 2, decidida** (https://claude.ai/artifact/95HnYij6ixCspRG4MyaGu3, `tools/rasgos-2.html`): el
  codicioso guarda la cámara en los asaltos y saca 10 monedas por enemigo que tumba en las demás peleas; el
  cobarde tiembla, suda y palidece; con cuatro rasgos, una gesta deja elegir cuál sustituye; **sin Auto (y en
  el multijugador), el reflejo de un rasgo cambia la recarga de su reacción**; catálogo aprobado, con cambios,
  en `rasgos.md`.
- **Ronda 3, decidida; catálogo cerrado** (https://claude.ai/artifact/Q84hkJnm5U1TpTXMCD6hCJ,
  `tools/rasgos-3.html`): Remolón, Aletargado y Quejica; el hermano de armas que muere deja Pesadillas (y se
  dice por qué); Defensor de la casa, con 25 bandidos tumbados; Marcado por la cripta, secuela de quien cae;
  Matagigantes, para quien da el último golpe a un jefe, con aviso al acabar la pelea.
- **Fase 2, programada** (rama `claude/rasgos-combate-motor`): motor, rasgos de nacimiento, textos, palabras y destellos,
  monedas del codicioso, gestas y secuelas con su interfaz.
- **Ronda 4, decidida** (https://claude.ai/artifact/Fdas4QxC2aNeESu25DJ58w, `tools/rasgos-4.html`): interfaz de los que
  se ganan, como la maqueta (se elige cuándo se quiera; el camino de una gesta, translúcido y con el progreso al
  tocarlo; más adelante se oculta); velo, 10 % de vida; cobarde, 3 s al 20 %; bebedor, a suertes en cada pelea, +20 o −20 % de golpe; Mordido,
  el 20 % de las veces; las monedas del
  codicioso, para el gremio; críticos, solo esos rasgos. Palabras: valen, acercando al rasgo las dispares; plan B, el
  nombre del rasgo.
- **Fuego (decidido, https://claude.ai/artifact/DwTJhtQEHqV3x7SYkXgu9R; solo Beta).** Reglas hechas:
  - Bola de fuego: 1,2 al dar y 0,4 ardiendo en 4 s. Pirómano, solo magos y exploradores. Quemado: quemaduras a la mitad y
    −2 de vida; se gana el 20 % de las veces al caer en una pelea en la que un enemigo quemó a alguno de los nuestros.
  - Queman (0,4 golpes en 4 s, `QUEMA`) la Dragona de Ceniza, el Jabalí de ceniza, la Sierpe de Sierra Parda y una de cada
    cinco flechas de los arqueros («Flecha encendida», se avisa).
  - Medido: jefes `--variado` nv 5–15, 67 % de media (antes 65); oro con Beta, igual.
  - Dibujo: arder se ve con llamitas; la Dragona de Ceniza va siempre en llamas (solo adorno, no pierde vida). A media
    vida, y solo para verse: la dragona de hielo trae la ventisca; la Reina, oscuridad con nubes (no noche); el jabalí,
    nubes y ceniza en el aire.
    Hecho: las llamas (`world/visor/vfx-fuego.ts`: nacen y se apagan, las del contorno por detrás; las brasas del cuerpo
    de la dragona laten), quién arde y cuándo (`Track.arde`) y los cielos (`cielo-fase.ts`), también en los guardianes; si
    llegaron con tormenta se suman a ella (con la ceniza, deja de llover). Lo que quita la quemadura sale en naranja, sin
    parpadeo ni gesto. Capturas de peleas de verdad: `tools/fuego-visor.ts`.

Para luego u otros agentes:

- **Árbol de habilidades** por clase y su sala (especiales y reacciones para elegir). Tras R3.
- **Rasgos en el combate:** repasarlos uno a uno (el cobarde y los demás), decidir cómo afecta cada uno
  y crear muchos más. Puede empezar ya como propuesta (solo docs).
- **Armas:** en curso, ver la sección «Armas». El arma decide el ataque normal (alcance, ritmo y tipo) y la línea de la formación. Tras R1.
- **Multijugador:** sin «Auto», con la pausa de objetivos. Al final.

- **Veterano al nivel 10 (idea del usuario, por valorar):** hoy `VET_LEVEL = 8` (`core/balance.ts`)
  manda en sueldo (subida ×3), caché, cuartos de veteranos y abrir expediciones (`EXPEDITION_LEVEL`);
  el maestro, al 12. Moverlo toca la economía (`npm run auditoria`) y las partidas guardadas
  (`core/ladder.ts`). Fuera de R3; decidir si las expediciones siguen al 8.

**Decidido (24 dic) al probar un jefe** (no se veía cuándo parar):
- **A, hecho en esta tanda:** al empezar cada aviso que algún héroe puede parar, ~1 s de cámara
  lenta, con el botón latiendo y «¡Para!» en su tarjeta, también con «Auto» (si no lo tocas, Auto
  para solo). Hecho: 1,2 s a ×0,3 (`PARA_LENTO`, `BossFight`, solo en directo y una vez por
  aviso); «¡Para!» parpadeando dentro del botón (`.tc-act-para`; sale también en el asalto, sin la
  cámara lenta).
- **Para el multijugador (por valorar):** ahí no se puede ralentizar a uno solo; en su lugar, más
  aviso en el héroe y el botón más visible cuando se puede actuar (la opción «solo más llamativo»).
- **La tira de la expedición:** se queda con su bucle (es ambiente), pero tiene que ir al compás de
  la pelea de verdad: si la ves entera en el visor y lo cierras, la tira ya la enseña acabada
  (celebrando o como toque), no peleando un rato más. Hecho: al cerrar el visor, la línea del diario
  queda `vista` (acción `peleaVista`, por la semilla de la pelea); la tira, en esa hora, celebra si
  se ganó o pinta el final si se perdió. (Los encargos ya iban bien: la tira de un encargo repite la
  pelea de verdad desde donde va, y la del jefe se para hasta jugarla.)
- **El asalto:** probar con el ritmo nuevo (R2 y R3b); **pendiente de confirmar** tras jugarlo.
  Hecho: reloj de la pelea `RITMO` veces más lento (viajes, puerta y cerradura siguen en segundos de
  verdad), vida ×`VIDA` y golpe ×`PAUSA_GOLPE`. Aguantaba algo más (≈ +5 % de fuerza al 50 %): los
  bandidos de la v2 pegan ×1,06 (`BANDIT_V2.hit`) y queda donde estaba (±1 de fuerza,
  `npm run combate -- --tabla asalto-aguante`).

**Guardianes de las expediciones (24 dic, por decidir):** ya pelean con el motor nuevo (ritmo, vida,
reacciones y la cámara lenta de A al jugarlos), pero no escalan con el grupo como los jefes (R4):
van por lejanía × `EXP_GUARDIAN_MULT` (1,6) o `EXP_GUARDIAN2_MULT` (1,75) y por cuántos van.
Medido (`expedicion-rumbos`, tríos de referencia, con equipo; salen desde el día 4, el 2.º desde
el 6): a nivel 8 ganan el 1.º el 43–83 % el día 4 y el 8–43 % el 6; el 2.º, el 5–22 % el día 6 (el
de las marismas, el más duro). A nivel 10: el 1.º, 62–100 % el día 4; el 2.º, 22–55 % el día 6.
Decidido (24 dic): fuerza como está; el 2.º de la sierra y las ruinas, con algo ya dibujado ahora
y uno nuevo cuando llegue su hoja; el 1.º sale los días 4–6 y el 2.º los 9–10; un 3.º, de momento
no (si llega, días 15–17); de una expedición a otra vuelven igual, pero **dentro** de una expedición
larga (15–20 días) pueden volver a salir con escalado y/o más esbirros. Hoy: aviso cada 2 días
(`EXP_STEP`); el fondo de la tira es lo más salvaje el día 8 (`wild = dist / 8`) y ya no cambia.
2.ª ronda (24 dic): **sierra** 1.º Sierpe Blanca, 2.º gigante crecido, 3.º dragona de la Corona
Blanca; **ruinas** 1.º Dragona de Ceniza, 2.º Reina de la Cripta, 3.º gólem crecido; las jefas de
historia salen tal cual (la misma criatura, como el Rey Ahogado). El 2.º, en los días 9–10, pesa al
aparecer como hoy el día 6 (bajar `EXP_GUARDIAN2_MULT` para compensar la lejanía); el 3.º, días
15–17. En la misma expedición vuelve uno cada 4 días, más grande y con un esbirro más. Fondo de la
tira: lo más salvaje hacia el día 16 (`wild = dist / 16`) y **encargo de arte**: un paso más allá
desde el día 12–14 en cada rumbo, para expediciones «pro» de veteranos.
3.ª ronda (24 dic): de 3.º del bosque gustan la sierpe de Sierra Parda y el jabalí de ceniza;
marismas reordenadas a propuesta del usuario (1.º ahogado gigante crecido, 2.º Rey Ahogado, 3.º
Reina del Juncal); los crecidos llevan el nombre del mismo enemigo con algo que diga que es mayor
(no son enemigos nuevos). Hoy, tras el 1.º y el 2.º no sale ningún guardián más en esa expedición:
la vuelta cada 4 días está por hacer y seguirá también después del 3.º.
4.ª ronda, **todo decidido** (24 dic):

| Rumbo | 1.º (días 4–6) | 2.º (días 9–10) | 3.º (días 15–17) |
| --- | --- | --- | --- |
| Bosque | el Viejo Jabalí | el Viejo Colmillo (un poco más grande) | el jabalí de ceniza |
| Sierra | la Sierpe Blanca | el gigante crecido: «el Guardián de las Nieves» | la dragona de la Corona Blanca |
| Marismas | el ahogado gigante crecido, con sanguijuelas: «el Ahogado Colosal» | el Rey Ahogado | la Reina del Juncal |
| Ruinas | la Dragona de Ceniza | la Reina de la Cripta | el gólem crecido: «el Viejo Gólem» |

- Las jefas de historia salen tal cual (misma criatura y nombre). Los crecidos son el mismo
  enemigo en grande, no uno nuevo.
- Peso al aparecer: el 1.º como hoy; el 2.º como hoy el 2.º el día 6; el 3.º igual que el 2.º al
  aparecer, pensado para el final de partida (héroes de nivel 15 con equipo). Luego, la lejanía.
- Cada uno sale dentro de su ventana (desde el primer día, seguro antes de acabar el último).
- Pasado el 3.º, si siguen, cada 4 días vuelve uno de los tres, más grande y con un esbirro más
  cada vez (interpretación: las vueltas empiezan tras el 3.º, para no pisarse con él).
- Fondo: lo más salvaje hacia el día 16; encargo de arte: un paso más allá desde el día 12–14.
- **Hecho (24 dic):** `GUARDIANS` con tres por rumbo y su clave por criatura (`data/rivales.ts`;
  `guardian:<clave>` en el bestiario, las de antes siguen), `EXP_GUARDIANS` con su ventana y su
  `mult` (1,6 · 1,375 · 1,1), `nextGuardian` (repartido por la ventana, seguro al final) y las
  vueltas (`EXP_GUARDIAN_VUELTA` 4 días, +10 % de fuerza y un esbirro más por vuelta, hasta 4;
  ×1,15 de grande en el visor). Los crecidos, con `art/crecido.ts` (vecino más cercano): Viejo
  Colmillo ×1,25, Guardián de las Nieves ×1,4, Ahogado Colosal ×1,2, Viejo Gólem ×1,4. Textos de
  llegada de cada uno (`sucesos.guardian.llega.<clave>`) y
  `vuelve`. Fondo: `wildAt` hasta el día 16; el paso más allá, en `plan-arte.md`.
- Medido (`npm run combate -- --motor 2 --tabla expedicion-guardianes`, media de los tríos, con
  equipo): el 2.º el día 9 a nivel 10, 24–46 % (antes, el día 6: 22–55 %); el 3.º los días 15–17 a
  nivel 15, 17–50 %. El 1.º el día 4–6 a nivel 10, 54–96 %.
- El usuario da por buenos (24 dic) el tamaño de los crecidos y los textos de llegada.

Cabos sueltos de R1–R2:

- **Estilos sin uso** de lo quitado en R1 (`styles.css`): hecho (24 dic; formación a mano, «Qué para
  qué», notas de ayuda, intenciones y marcas viejas: 84 reglas).
- **Telegrafía del asalto** (`world/rooms/raid.ts`): hecha en 4d-4 (es la de la pelea).
- **El asalto a la taberna**, al ritmo de las demás: hecho (#486).
- **Enemigos que «mueren dos veces» al acabar:** arreglado en el repetido y en las emboscadas (#376);
  en directo no se ha reproducido. Esperar aviso del usuario.

## R2: el ritmo (hecho)

- **Reloj de la pelea ×1,6 (`RITMO`, `core/combat.ts`):** golpes, recargas, avisos y efectos van 1,6
  veces más lentos; los viajes y la escena, en segundos de verdad. Un héroe pega cada ~2 s.
- **Vida ×1,8 para todos (`VIDA`):** las curas, escudos y levantadas, que van por partes de la vida,
  se dividen por lo mismo para que pesen igual frente al daño; el sobredaño (CB5) se cuenta como antes.
- **Medida (`npm run ritmo`, trío G+C+M con el equipo de su nivel):** las peleas duran ×2,8 con casi el
  mismo % de victorias. Encargo normal: 100 %, 26–33 s. Encargo ×1,5: 85–90 %, 38–46 s. Jefes de nv5:
  31–49 s.
- **Falta:** calibrar el % de la pelea normal (R3b). El asalto no cambia (ver pendientes).

