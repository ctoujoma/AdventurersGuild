# Encargo de diseño: el panel «Habilidades» (árbol de cada clase)

Para una IA de diseño. Pedimos **propuestas visuales** (no código del juego): 2 o 3 direcciones
distintas, en imágenes o en HTML estático. Las capturas de `capturas/` enseñan cómo está hoy; **no
gusta** y hay que rehacerlo.

## 1. El juego, en breve

«El Jarro Partido» es un juego de gestión de un gremio de aventureros, en **pixel art**, en español
(y en inglés). Se contratan héroes de cinco clases (guerrero, pícaro, maga, clériga, explorador), se
les manda a encargos y expediciones, y pelean en tiempo real contra bestias y jefes.

En la pelea, cada héroe tiene botones:

- un **especial** (un ataque o un apoyo con recarga);
- una **reacción**, que para lo que prepara el enemigo si es de su color.

Los colores tienen significado (ver 6). Al nivel 15, el héroe lleva un **segundo especial**.

## 2. Qué hay que diseñar

1. **El panel «Habilidades»**: una ventana aparte que se abre desde la ficha del héroe. Tiene dos
   partes:
   - **Arriba, sus ranuras:** lo que lleva a la pelea.
   - **Abajo, el árbol de su clase:** de dónde lo elige.
2. **La línea de la ficha**: lo que lleva, en una línea, y el botón que abre el panel (captura 01).
   La ficha no debe llenarse.
3. (Opcional) **La carta del héroe en la pelea**, ahora con hasta tres botones (captura 12).

## 3. Cómo funciona el árbol

- **Nodo inicial** (nivel 1): la pasiva de la clase, su especial y su reacción de salida. Siempre
  abiertos.
- **Dos ramas por clase** (subclases: p. ej. guerrero, *Muralla* o *Rompedor*).
  - El héroe elige rama al **nivel 5**.
  - Puede cambiarla libremente fuera de la pelea, desde el mismo panel.
  - Solo usa lo de su rama y lo del nodo inicial.
- **Una rama es una colección de opciones, no un pack**: dentro de ella hay varios especiales y
  varias reacciones, y el héroe **elige cuáles lleva** en sus pocas ranuras. Hoy hay pocos por rama;
  **habrá bastantes más** (ver 5).
- **Ranuras** (lo que lleva a la pelea):
  - 1 especial;
  - 1 reacción;
  - desde el 15, un segundo especial (al poner otro, pregunta cuál cambia);
  - **reservada: 1 maestría de arma** (en inglés, *proficiency*; nombre por decidir). En cada árbol
    hay varias, solo las armas que tienen sentido para la clase, y el héroe lleva **una activa**.
    Aún no existe en el juego, pero el diseño debe tenerle sitio.
- **Mejoras**: nodos que suben una habilidad (+25 % y −1 s de recarga). No van en una ranura: se
  tienen y se nota en la habilidad.
- **Cómo se abre un nodo:** con una **lista de requisitos**, que pueden ser varios a la vez.
  - el nivel del héroe;
  - estar **investigado** en la sala del gremio, para toda la clase, con oro y tiempo (a veces con
    materiales: hierbas o, en lo alto, cristales);
  - en los **secretos**, haber encontrado un **pergamino**. Antes de eso el nodo sale como «?». El
    pergamino se encuentra en expediciones o es recompensa de historias y encargos. Es como un
    plano: descubre el nodo y deja investigarlo.

### Estados de un nodo (todos deben distinguirse de un vistazo)

| Estado | Qué significa |
|---|---|
| Lo lleva | Está en una de sus ranuras (o es su pasiva o una mejora que tiene). |
| Abierto | Lo puede llevar: tocarlo lo pone en su ranura. |
| Otra rama | De la rama que no ha elegido (o aún no tiene rama). |
| Falta investigar | La sala no lo ha investigado (se puede investigar). |
| Falta nivel | Investigado, pero el héroe no llega al nivel. |
| Secreto «?» | Sin el pergamino; no se sabe qué es. |
| Próximamente | Hueco previsto, aún sin contenido. |

Al tocar un nodo, el jugador debe poder ver qué hace. Por ejemplo, una **ficha de detalle** con:

- nombre, color y tipo (especial, reacción, mejora o maestría);
- qué hace, recarga y aviso;
- a quién va (ver 6);
- qué le falta.

## 4. Lo que no gusta de lo de hoy (para no repetirlo)

Del usuario:

- **Se ve mal en pantalla.**
- **Las ramas son cortas:** 2 especiales y 2 reacciones, y se leen como un pack, no como una
  colección donde elegir.
- **Falta el sitio de la maestría de arma.**
- **El árbol es corto:** con todos los héroes al 15 (el nivel máximo), el juego se vuelve aburrido y
  repetitivo. Tiene que dar para mucho más.

De la revisión del agente:

- **Parece un formulario o una hoja de cálculo:** rejilla de cajas iguales, sin sensación de árbol
  ni de progreso (sin uniones entre nodos ni camino).
- **Demasiado texto en cada nodo** («otra rama», «falta investigar») y **sin iconos** en los nodos.
- **Los colores se pelean:**
  - el color de cada habilidad (borde) compite con el de «lo lleva» (relleno dorado-marrón, turbio);
  - el nodo inicial, todo en «lo lleva», hace ruido.
- **Las ranuras de arriba ocupan mucho** con descripciones largas; el botón «Quitar» es enorme.
- **La pregunta del 15** («¿Qué especial cambia?», captura 07) se monta torpe.
- **La rama se elige dos veces:** botones arriba y títulos de columna.
- **En móvil:**
  - el panel queda **debajo de la barra de arriba** (no se ve el título ni el botón de cerrar);
  - los nodos son enormes y caben unos 6 por pantalla.
- **No hay detalle de un nodo al tocarlo.**

La maqueta que se aprobó antes (captura 20) gustaba más. Era más limpia: franja de color a la
izquierda en vez de borde entero, y «lleva» en texto.

## 5. Escala que debe aguantar (contenido aún no cerrado)

No está decidido cuánto crecerá ni cómo se alarga más allá del 15. El diseño debe aguantarlo sin
rehacerse. Para probarlo, usad **una rama de ejemplo grande**. Es una hipótesis de tamaño, no
contenido final:

- 6 especiales, 6 reacciones, 3 mejoras, 2 secretos «?» y 3 maestrías de arma;
- nodos cuyo requisito no es el nivel (solo investigación o pergamino), y niveles o escalones más
  allá del 15.

Por clase: **~40 nodos** (inicial + dos ramas). Enseñad cómo se navega un árbol así en móvil.

## 6. Colores e iconos con significado (no cambiar su sentido)

| Color | Hex | Uso en el juego |
|---|---|---|
| Rojo | `#e43b44` | A uno, cuerpo a cuerpo |
| Naranja | `#f77622` | A uno, a distancia |
| Azul | `#0099db` | A varios |
| Verde | `#63c74d` | Daño que dura (veneno, sangrado, quemadura) |
| Morado | `#9b5fc0` | Inmoviliza (agarres, ataduras) |
| Amarillo | `#fee761` | Hacia los suyos (curas, barreras, mejoras) |
| Gris | `#8b9bb4` | Neutro: pasivas, mejoras, golpe normal |
| Negro | `#3a4466` | Imparable (solo en los enemigos) |

- Los enemigos avisan de lo que preparan con su color, y una reacción para lo de su color. Cada **especial** y cada **reacción** tiene uno de estos colores. El estado del nodo («lo lleva»,
  bloqueado…) **no puede** confundirse con ese color.
- **Por quién va una reacción**: tres iconos de pixel art 9×9, en el color de la tinta (captura 22):
  - una figura: solo por él;
  - tres figuras: por el grupo;
  - una diana: contra el que prepara.
- Los **iconos** de habilidades son de pixel art, 7–10 px escalados sin suavizar. Hay uno por
  habilidad (algunos repetidos de momento).

## 7. Estilo y límites técnicos

- **Pixel art** en todo:
  - letra de pixel (`Cifras`, si no `Pixelify Sans`) para títulos y cifras;
  - `Alegreya Sans` para el texto;
  - bordes duros, sin degradados blandos.
- **Dos temas** que el jugador elige; el diseño debe valer en los dos:
  - **Cristal** (oscuro, por defecto): capturas «escritorio» y «movil»;
  - **Madera** (papel claro): capturas «madera».
- **Paleta base:**

  | Nombre | Hex |
  |---|---|
  | ink | `#181425` |
  | navy | `#262b44` |
  | slate | `#3a4466` |
  | fog | `#8b9bb4` |
  | plum | `#3e2731` |
  | bark | `#4f2f2d` |
  | rust | `#733e39` |
  | sand | `#ead4aa` |
  | gold | `#feae34` |
  | lemon | `#fee761` |

  Fuera de estos y de los de 6, mejor no inventar colores.
- **Escritorio:** la ficha del héroe es un panel lateral derecho de ~450 px de ancho. La ventana de
  habilidades se abre encima, del mismo ancho, como la de equipar (captura 10). Se puede proponer
  otra forma si va mejor (más ancha, a pantalla completa…), diciendo por qué.
- **Móvil:** 390×844 aprox., con barra arriba (oro, día) y abajo (menú). Todo táctil, sin *hover*
  imprescindible.
- **Textos** en español e inglés; los nombres pueden ser largos («Mejora de Escudo arcano»).
- Lo hará HTML/CSS (Preact). Animaciones sencillas sí (p. ej. al poner un nodo en su ranura).

## 8. Qué entregar

Para cada propuesta (2 o 3, distintas entre sí):

1. **Escritorio y móvil**, tema Cristal; y una vista en tema Madera.
2. Un héroe de **nivel 9 en Muralla** con poco investigado, como hoy: **casi todo bloqueado**, que
   no se vea vacío ni triste.
3. Una **maga de nivel 15** con mucho abierto: dos especiales, la pregunta de cuál cambia y una
   maestría de arma en su ranura.
4. El **árbol grande** de la sección 5: cómo se recorre.
5. Un **nodo tocado** con su detalle, y cómo se ve cada estado de la tabla de 3.
6. **Elegir o cambiar de rama** (también al nivel 4, aún sin rama).
7. La **línea de la ficha** con su botón.
8. Una nota corta por propuesta:
   - la idea;
   - qué gana y qué pierde;
   - cómo crece si el árbol se alarga.

No hay que cambiar reglas del juego (ranuras, colores, requisitos). Si una propuesta lo pide, que
lo diga aparte como sugerencia.

## 9. Capturas (carpeta `capturas/`)

| Archivo | Qué es |
|---|---|
| `01-ficha-linea-*` | La ficha: la línea «En la pelea» y el botón «Habilidades» |
| `02-panel-hoy-nivel9-*` | El panel, guerrero de nivel 9 en Muralla, sin nada investigado (el estado real hoy) |
| `03-panel-hoy-nivel9-abajo-*` | Lo mismo, con el panel bajado hasta el final |
| `04-panel-nivel4-sin-rama-*` | Clériga de nivel 4: aún no elige rama |
| `05-panel-nivel15-todo-*` | Maga de nivel 15, Arcano, todo investigado, con dos especiales |
| `06-panel-arbol-entero-*` | El panel entero, sin recorte |
| `07-panel-cual-cambia-*` | La pregunta del 15: «¿Qué especial cambia?» |
| `08-panel-picaro12-*` | Pícaro de nivel 12 en Sombra |
| `09-pestana-tacticas-*` | La pestaña «Tácticas» de la ficha (reglas de la IA; relacionada) |
| `10-referencia-ventana-equipar-*` | Otra ventana del juego (equipar), como referencia del estilo |
| `12-pelea-carta-tres-botones-*` | La pelea: cartas de los héroes con dos especiales y la reacción |
| `20-maqueta-aprobada-panel` | La maqueta del panel que se aprobó antes de hacerlo |
| `21-maqueta-ramas-grandes` | Comparación: una rama de hoy y una más grande |
| `22-maqueta-iconos-quien` | Los tres iconos de por quién va una reacción |

Sufijos: `escritorio` (1280×760, Cristal), `movil` (iPhone, Cristal), `madera` (1280×760, Madera).

## Anexo: lo que hay hoy en cada árbol

Color de cada especial y reacción, y en las reacciones, por quién van. Nv 15 «Próximamente» son
huecos. Es poco: en el árbol definitivo habrá bastante más.

### Guerrero

- Nodo inicial: Aguanta (pasiva); Golpe brutal (especial, rojo); Interponerse (reacción, rojo ·
  grupo).
- **Muralla:**
  - Nv 5: Provocar (especial, amarillo); Muro de escudos (reacción, azul · grupo).
  - Nv 8: Embestida (especial, rojo).
  - Nv 10: Mejora de Interponerse.
  - Nv 12: Desviar (reacción, naranja · grupo); Aguantar (reacción, verde · él).
  - Nv 15: Próximamente.
- **Rompedor:**
  - Nv 5: Tajo amplio (especial, azul); Romper ataduras (reacción, morado · él).
  - Nv 8: Desgarro (especial, verde).
  - Nv 10: Mejora de Golpe brutal.
  - Nv 12: Arremeter (reacción, amarillo · contra).
  - Nv 15: Próximamente.

### Pícaro

- Nodo inicial: Esquiva (pasiva); Puñalada (especial, rojo); Esquivar (reacción, rojo · él).
- **Sombra:**
  - Nv 5: Golpe bajo (especial, morado); Zancadilla (reacción, amarillo · contra).
  - Nv 8: Danza de hojas (especial, azul).
  - Nv 10: Mejora de Puñalada.
  - Nv 12: Escapista (reacción, morado · él).
  - Nv 15: Próximamente.
- **Ponzoña:**
  - Nv 5: Hoja envenenada (especial, verde); Antídoto (reacción, verde · grupo).
  - Nv 8: Cuchillo arrojadizo (especial, naranja).
  - Nv 10: Mejora de Hoja envenenada.
  - Nv 12: Atrapar al vuelo (reacción, naranja · él).
  - Nv 15: Próximamente.

### Maga

- Nodo inicial: Área (pasiva); Bola de fuego (especial, azul); Escudo arcano (reacción, azul ·
  grupo).
- **Elementos:**
  - Nv 5: Rayo (especial, naranja); Parpadeo (reacción, naranja · él).
  - Nv 8: Nube tóxica (especial, verde).
  - Nv 10: Mejora de Bola de fuego.
  - Nv 12: Muro de llamas (reacción, rojo · grupo).
  - Nv 15: Próximamente.
- **Arcano:**
  - Nv 5: Escarcha (especial, morado); Contrahechizo (reacción, morado · grupo).
  - Nv 8: Barrera (especial, amarillo).
  - Nv 10: Mejora de Escudo arcano.
  - Nv 12: Disipar (reacción, amarillo · contra).
  - Nv 15: Próximamente.

### Clériga

- Nodo inicial: Cura con más peso (pasiva); Curar (especial, amarillo); Purificar (reacción, verde ·
  grupo).
- **Sanador:**
  - Nv 5: Bendición (especial, amarillo); Égida (reacción, azul · grupo).
  - Nv 8: Luz sagrada (especial, azul).
  - Nv 10: Mejora de Curar.
  - Nv 12: Escudo de fe (reacción, rojo · grupo).
  - Nv 15: Levantar (especial, amarillo).
- **Inquisidor:**
  - Nv 5: Castigo (especial, rojo); Liberar (reacción, morado · grupo).
  - Nv 8: Lanza de luz (especial, naranja); Atadura sagrada (especial, morado).
  - Nv 10: Mejora de Castigo.
  - Nv 12: Silencio (reacción, amarillo · contra).
  - Nv 15: Próximamente.

### Explorador

- Nodo inicial: De lejos (pasiva); Disparo apuntado (especial, naranja); Tiro certero (reacción,
  amarillo · contra).
- **Arquero:**
  - Nv 5: Lluvia de flechas (especial, azul); Rodar (reacción, naranja · él).
  - Nv 8: Flecha incendiaria (especial, verde).
  - Nv 10: Mejora de Disparo apuntado.
  - Nv 12: ¡Cuerpo a tierra! (reacción, azul · grupo).
  - Nv 15: Próximamente.
- **Trampero:**
  - Nv 5: Trampa (especial, morado); Paso atrás (reacción, rojo · él).
  - Nv 8: Silbido de caza (especial, amarillo).
  - Nv 10: Mejora de Tiro certero.
  - Nv 12: Hierbas (reacción, verde · grupo).
  - Nv 15: Próximamente.
