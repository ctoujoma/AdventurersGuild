# Pendientes y futuro

Una sola lista de lo pendiente y de las ideas para más adelante. Las secciones 1 a 3 juntan lo
que ya estaba apuntado en otros documentos (allí sigue el detalle). Las secciones 4 a 9 son una
revisión crítica y propuestas, **sin decidir**: el usuario elige qué entra y en qué orden.

## 1. Pendiente de probar o decidir

- **Modelo de tiempo (primero, antes del plan):** seguir con días que cierra el jugador
  («Anochecer»), pasar a tiempo real puro como Fallout Shelter (cuentas atrás que siguen sin
  ti) o un modo mixto (los días siguen, pero corren solos, también con el juego cerrado, con
  tope de horas y una carta de «mientras no estabas»). Propuesta: probar el mixto con un
  interruptor en el modo pruebas antes de rehacer nada. Lo decide el usuario en la página de
  decisiones («Rumbo del Jarro»).
- **Dirección acordada:** partida infinita a lo Fallout Shelter (sin final ni legado entre
  partidas), gratis con cosméticos, anuncios opcionales y donaciones.
- **Tutorial guiado (entra sí o sí):** pasos que hay que cumplir y lo demás cerrado hasta que
  toca; dos héroes ya hechos con encargos a su medida, cambiar el nombre a un héroe y, al
  llegar a la reputación de «La sombra de Hondogrís» (8), el aviso de preparar un buen grupo.
  Parte de las notas del tío que ya hay (`src/ui/tips.ts`, `UncleNote.tsx`).
- **Balance con partidas de verdad** (ver «Balance» en [`salas/README.md`](salas/README.md)):
  - nadie se queda sin cenar en el simulador;
  - el oro que se pierde con la cámara del tesoro llena;
  - en el modo libre sobra dinero si no se construye.
  - la auditoría del oro (27 de noviembre) y lo que queda por hacer: [`economia.md`](economia.md).
- **Niveles nuevos de salas** (arte hecho, sin activar): precios y efectos propuestos en
  [`salas/niveles-nuevos.md`](salas/niveles-nuevos.md).
- **Paralaje de los muebles:** las camas ya van separadas de la pared y los hogares y fraguas
  con volumen (`solid` en `salas/kit.ts`). Falta ver si se hace con más piezas (armarios,
  alacenas) tras probarlo.
- **Decisiones abiertas** del plan: nombre del juego e idiomas (preparar los textos para traducir).
- **Herirse al perder un incidente** (para hablarlo con el usuario más adelante): hoy los
  incidentes no hieren a nadie (ni perder el duelo con el ladrón). Idea: que perder pueda herir
  al héroe que fue; al curarse volvería a su tarea o a la guardia, como tras un asalto
  (`jobBefore` / `guardBefore`).

## 2. Mejoras apuntadas

- **Estilo S1, cuero y latón (usuario, 4 de diciembre; aplazado el 6):** tercer estilo en Ajustes › Estilo, junto
  a Cristal (S4, por defecto) y Madera. Se añade como los otros: sus piezas en `lookOf`
  (`ui/pixelui.ts`), sus colores bajo `html[data-estilo='cuero']` y el valor en `UI_STYLES`.
- Escaleras que solo ocupan sitio donde llegan (ver «Mejoras de futuro» en
  [`salas/README.md`](salas/README.md)).
- Al arrastrar una sala en obras, alejar la cámara para que se vean sus sitios.
- **Guía de obras con animaciones (usuario, 20 de diciembre):** en vez de capturas fijas, bucles cortos
  solo para los gestos (arrastrar una sala al cajón, arrastrar una tarjeta a la escena, pulsación larga);
  el resto, fijas. WebP animado (o vídeo en bucle) grabado con Playwright y ffmpeg desde las mismas
  partidas de `tools/shots`.
- Armería sin reparar: se ve oscura y sus arcones se distinguen poco.
- Ideas aprobadas sin hacer:
  - botones «?» de ayuda;
  - noches especiales y huéspedes;
  - calabozo;
  - perro que avisa;
  - persecución del bandido que huye;
  - revisar qué aporta la empalizada.
- Del plan original:
  - relaciones entre héroes (amistades, rivalidades, parejas);
  - más clases y rasgos;
  - cruce con la Tienda de pociones;
  - idiomas.

## 3. Android (fase 9 del plan)

Capacitor, guardado nativo, botón atrás, icono adaptativo, APK/AAB firmados en CI y Google
Play (pruebas internas → cerradas). Detalle en [`plan-desarrollo.md`](plan-desarrollo.md).

- Nombre de la app instalada (manifest, `index.html`, ficha de la tienda): **uno solo para
  todos los idiomas** (decidido con el usuario el 22 de noviembre); elegirlo al hacer la APK.
  Dentro del juego ya va por idioma (ver `docs/textos.md`).

## 4. Revisión crítica del bucle

**Lo que funciona:**

- Héroes con nombre que pueden morir, informes al amanecer y la deuda como reloj.
- La taberna en corte que crece a la vista, y los asaltos y jefes como picos de tensión.
- Mucho contenido para un prototipo.

**Lo que flojea:**

1. **Después del día 28 no hay meta.** El modo libre sigue, pero sin un objetivo nuevo, y el
   simulador ya avisa de que sobra dinero. Es el punto donde más gente lo dejará.
2. **Muchos sistemas en paralelo** (salón, comida, cerveza, entrenamiento, trabajadores,
   tesoro, asaltos, obras) y pocas decisiones que los crucen. Hay que mirar en las partidas qué
   sistemas piden decidir algo y cuáles solo piden mantenimiento («tareas»). Los segundos, a
   simplificar o a automatizar con una mejora.
3. **El siguiente objetivo no siempre está a la vista.** La deuda es la meta larga. Faltan
   metas medianas y cortas, siempre visibles: la próxima sala, el próximo rango, el próximo
   jefe.
4. **Las hazañas y los desafíos del mes no dan nada que se vea.** Son el sitio natural para
   regalar cosas de aspecto (fachadas, escudos, mascotas…).
5. **Una partida no deja nada para la siguiente.** Fuera de los récords no hay progreso entre
   partidas, y el «una más» depende de él.

## 5. Para que enganche (sin trampas)

Por orden de impacto previsto:

1. **Una meta después de la deuda:** campaña por actos con la amenaza de la comarca que ya
   existe (un nigromante, los jefes de las cadenas), rangos del gremio con algo que desbloquear
   en cada uno, y gremios rivales con nombre que compiten por los encargos.
2. **Legado entre partidas:** al acabar, el renombre ganado abre cosas para las siguientes:
   - otros comienzos (otra herencia, otra deuda, otra comarca);
   - héroes legendarios que se pueden reclutar;
   - cosas de aspecto.
3. **Partida del día:** la misma semilla para todos cada día y un resultado para compartir en
   texto, como el Wordle («El Jarro Partido · día 28 · 1.240 monedas · 2 caídos»). Sin
   servidor.
4. **Objetivos de corto plazo:** tres encargos del tío por semana con su premio, y la próxima
   meta siempre en la barra de arriba.
5. **El amanecer como momento de revelar:** las cartas se abren una a una, con sonido, y lo
   raro o legendario con su brillo.
6. **Colecciones:**
   - bestiario de monstruos;
   - pared de trofeos por completar;
   - muro de los caídos con su historia;
   - apodos.
7. **Menos fricción:** grupo sugerido, «repetir el último grupo» y avisos de lo que pide
   atención.

## 6. Monetización

- **Recomendado: pago único.** Web gratis con la partida de la deuda (la demo) y versión
  completa de pago en Google Play e itch.io (campaña, modo libre, comienzos). Encaja con un
  juego de gestión acogedor y no necesita servidor.
- **Cosas de aspecto como extra:**
  - fachadas, tejados y escudos;
  - mascotas y decoraciones de temporada.

  Nunca ventajas de juego.
- **Apoyo voluntario:** «paga lo que quieras» en itch.io o una página de donaciones.
- **No recomendado:**
  - anuncios (rompen el tono; como mucho, recompensados y opcionales);
  - gacha de héroes (va contra el pilar de «héroes que importan» y necesita servidor).
- **La palanca más grande es el inglés:** traducirlo multiplica a quién se le puede vender.

## 7. Jugar con amigos

Sin servidor (GitHub Pages sirve archivos estáticos):

- **Visitar tabernas:** la taberna (salas, niveles, escudo, nombre, decoración y héroes en
  resumen) cabe en un enlace con los datos comprimidos detrás de `#`. Quien lo abre la ve en 3D,
  solo para mirar.
- **Prestar héroes:** de la visita sale un código con un héroe del amigo que va de mercenario
  en una misión. Vuelve con su informe, en otro código, para que lo vea su dueño. Es
  cooperación por turnos sin servidor.
- **Retos de grupo contra grupo:** el núcleo es determinista, así que dos jugadores con el mismo
  código ven el mismo combate (ver el apartado 8).
- **Me gusta, visitas y clasificaciones:** necesitan guardar datos en algún sitio, así que sin
  servidor no se puede.

Entre pares (WebRTC): hace falta un servidor para presentarse. Hay opciones que usan
infraestructura pública (Trystero sobre relés de Nostr o BitTorrent), pero son menos fiables y
no hacen falta para un juego por turnos.

Con un servidor pequeño, más adelante y si hay gente jugando: Cloudflare Workers + KV o
Supabase (capa gratuita).

- **Da:** directorio de tabernas, me gusta, regalos y clasificaciones semanales.
- **Trae:** moderar los nombres que escribe la gente, privacidad (RGPD) y mantenerlo.

**Orden propuesto:** primero el enlace de visita y la partida del día; el servidor, solo si
hay tracción.

## 8. Torneos y arena

Encaja bien: el combate en tiempo real de asaltos y jefes ya existe, y las salas de
entrenamiento ganarían sentido.

- **Torneo de la comarca:** un acontecimiento cada pocas semanas. Eliges de 1 a 3 héroes y
  luchan por eliminatorias contra gremios rivales.
  - Armas romas: heridas sí, muertes no.
  - Premios: reputación, oro, un trofeo único y un rival con nombre que recuerda.
- **Contra amigos sin servidor:** el grupo se exporta en un código. El combate es determinista
  (misma semilla), así que los dos ven lo mismo. Es un «fantasma», no un combate en directo.
- **Clasificación:** solo con servidor.

## 9. Fachada y personalización

- **Fachada por partes:**
  - tejado (teja roja, pizarra, paja);
  - paredes (tablas, entramado con yeso, piedra);
  - rótulo y pendones con el escudo;
  - jardineras, faroles, humo en la chimenea.
- **El exterior cuenta la partida:** establo con caballo, huerto detrás, pozo, empalizada que
  crece, el patio de entreno con dianas, y las ventanas encendidas de noche como postal.
- **Estaciones y tiempo:** el tiempo ya está (lluvia, nieve, niebla, viento y tormenta, ver
  [`plan-clima.md`](plan-clima.md)). Queda por valorar el ciclo de estaciones (árboles de otoño,
  invierno con más nieve, adornos de fiesta): apuntado en `plan-clima.md`.
- **Dentro:**
  - el color de la tela de cada sala (ya existe `CLOTH`) a elección;
  - variantes de muebles;
  - huecos para colocar adornos.
- Todo esto se gana con hazañas, rangos y el legado (apartado 5), y es lo que se vendería como
  extra (apartado 6).

## Sucesos nocturnos con minijuego (idea del usuario, 11 de noviembre)

Que algunos sucesos o incidentes se resuelvan con un minijuego corto en lugar de un toque.
Cuidado con la noche acelerada: con «Pasar la noche» todo tiene que poder resolverse solo (según
quién esté de guardia), así que el minijuego solo puede mejorar el resultado, nunca ser obligatorio.
Ver N1 y N2 en [`decisiones.md`](decisiones.md).

Notas del usuario al ver las vistas previas de la fase 7 (16 de noviembre):

- **Llevar el trago a la pesadilla arrastrándolo** (la forma «b», hoy solo boceto): sale una jarra
  en la bodega y se arrastra hasta quien tiene la pesadilla, resaltado mientras se arrastra. Cuidar
  el dibujo de la jarra y darle contorno o brillo. Si la noche va acelerada, el suceso la frena y
  se arrastra a ×1. De momento se queda la forma «a» (tocar).
- **El gato, más suelto:** que se mueva por más salas (hoy solo caza en despensa o bodega de la
  planta del salón), sin dejar obsoleto el incidente de las ratas.
- Pesadilla: la jarra que aparece y baja flotando a su mano se ve poco (pequeña y sin efecto);
  darle algo al aparecer (un brillo, unas chispitas) para que se note el trago.

## Revivir a un caído (idea del usuario, 12 de noviembre)

Alguna forma de traer de vuelta a un muerto. El usuario insiste (12 de noviembre, al bajar las
bajas del éxito parcial difícil al 35 %): que no se olvide. Ideas para elegir:

- **Ver un anuncio** (solo en la app): revive a uno, una vez cada tanto.
- **Objeto legendario de un solo uso** (una pluma de fénix, un cáliz bendito) que sale de
  historias, rumores o jefes; se gasta al usarlo.
- **Ritual en la capilla** a nivel alto: cuesta oro y días, y el revivido vuelve con una secuela
  (un rasgo nuevo, moral baja unos días).
- **Encargo «Más allá del velo»**: tras una muerte, a veces sale en el tablón un encargo difícil
  para traerlo de vuelta (como el rescate de los desaparecidos, pero más duro).
- **Sacerdote ambulante**: un visitante raro del salón que lo ofrece por un precio alto.

Va con A8 (bajas de verdad en lo difícil) de [`decisiones.md`](decisiones.md); el Muro de los
caídos guarda a quién se puede revivir.

**Boceto (16 de noviembre, rama `forastero-tormenta`, por aprobar):** el forastero de la
tormenta, primer suceso nocturno (`core/night.ts`, `core/stranger.ts`): solo en noches de
tormenta y con algún caído; pide oro, raciones, jarras y tela según el nivel; el revivido vuelve
en cama, sin ánimo unos días y con el rasgo «Vuelto del velo».

## Patio, establo y empalizada con arte y uso nuevos (12 de noviembre, C8)

Rehacer sus dibujos (son los de antes de las salas) y darles uso nuevo: caballos de verdad en el
establo que los héroes usen en las expediciones; en el patio, un veterano que enseña a uno de
nivel bajo y le da experiencia (respetando el tope de 99: solo se sube de nivel peleando, A2).

## Cementerio de los caídos (idea del usuario, 24 de noviembre)

Un cementerio en algún sitio de la escena (el patio, junto a la capilla o al fondo) donde se vean
las tumbas de los caídos, con su nombre y epitafio al tocarlas (los datos ya están en
`GameState.fallen`). De vez en cuando, sus espíritus vagando por la noche. A definir: dónde va,
si se construye o está desde el principio, cuántas tumbas caben y qué hacen los espíritus (solo
verse, o algo con la capilla y el forastero de la tormenta).

## Cosas que se tocan en el visor (idea del usuario, 25 de noviembre)

Algunas cosas que salen en el visor de una expedición (un cofrecillo, unas hierbas, un animal que
cruza) se pueden tocar antes de que desaparezcan; si se consigue, dan algo a los exploradores (una
poción, raciones, algún material). A pensar: cuántas salen, que no obligue a mirar el visor todo
el rato y que no se pueda abusar.

## Cámara del visor en escritorio (B8, 25 de noviembre)

La propuesta de acercar la cámara en escritorio (el grupo más grande) se deja para más adelante.

## Revisar los asaltos (nota del usuario, 25 de noviembre)

Repasar el sistema de asaltos entero: cuándo y cuántos llegan, cómo se defienden (guardias en la
puerta, que ahora crecen con el nivel del recibidor, y en la cámara), lo que se llevan, cómo se
ven en directo y si engancha o cansa. Con el simulador (`asaltos ganados` por perfil) y una
partida larga.

**Más (usuario, 28 de noviembre): auditoría a fondo, con cariño.** El juego del asalto casi no
existe: la cámara se clava en la pelea, los héroes van solos y al jugador le cuesta entender qué
pasa más allá de mirarlo. Hay que pensar qué decide el jugador (a quién mandar, a qué sala, cuándo
retirarse, usar la cerradura o la puerta…), cómo se cuenta lo que pasa (quién pelea dónde, qué se
llevan) y la cámara. Primero una auditoría y una propuesta; luego se decide.

## El cobro de Merlo con el tiempo que corre solo (usuario, 28 de noviembre)

Hoy, con el juego cerrado, si la víspera de un pago no llega el dinero la taberna se para esa tarde
y espera al jugador (`dueTonight` en `core/away.ts`): así no se pierde estando fuera. Pero eso
deja unas 24 horas de juego para juntar lo que falta, y casi nunca da tiempo: es casi una sentencia.
A revisar con cariño: dejar el oro en negativo (una deuda que crece con intereses o con Merlo
enfadado), un aplazamiento con recargo, avisos con más días, o los anuncios de la fase 7. Decidir
con el usuario antes de tocar nada.

**En parte hecho (6 de diciembre):** al jugar, si no llega, Merlo espera y se puede vender del arcón o
ver un anuncio (ver «Merlo espera» en `plan.md`). Lo del juego cerrado sigue igual.

## Pulir el efecto de recoger (nota del usuario, 27 de noviembre)

**Hecho (27 de noviembre):** de 1 a 6 iconos sin marco vuelan en arco, con contorno y halo; sale un
«+N»; las chispas son de píxel; la cifra del marcador espera al primero y cuenta; la burbuja entra
con un rebote y, llena, tiembla; y cada icono que llega suena un poco más agudo (`ui/CollectMark.tsx`).

## Enemigos: variedad pendiente (usuario, 29 de noviembre)

- **Encargos con ahogados:** los muertos de la tira ya son ahogados si hay agua de por medio (río,
  costa, pantano o el texto: `wetOf` en `core/journey.ts`); escribir encargos nuevos pensados
  para ellos (un pozo, un barco hundido, un puerto) y para los esqueletos.
- **Grifo:** «un grifo joven» cae en la familia de las bestias enormes y se pintaba como un trol;
  ahora sale con el gigante. Cuando haya hoja del grifo, familia propia en la tira (y quizá en
  las expediciones).
- **Trol verde:** calcado (`trolArt`) y ya en la tira de los encargos; falta hacerlo enemigo de
  las expediciones (¿en la sierra o el bosque?, lo decide el agente de expediciones).
- **Bandidos de la tira:** todos salen como contrabandistas; cuando lleguen los saqueadores,
  repartir (los de ruinas o caminos, saqueadores).
- **VFX por enemigo** (usuario, 29 de noviembre: después de pasar todos los enemigos a HQ): hay una
  librería compartida (`world/visor/vfx.ts`: impacto, zarpazo, tajo, flecha y orbe, sangre y pelo,
  polvo, embestida) que se elige por tipo, y lo que trae dibujado cada hoja. Falta un perfil por
  enemigo: qué salta al golpearlo (sangre, astillas de hueso, agua, lascas de piedra, ceniza: hoy
  todos sangran rojo, también esqueletos, ahogados y la culebra), su golpe y su muerte.
  Hecho ya: el aliento de los dragones (`art/aliento.ts`, en el visor y en las historias).
- **Ahogado grande:** ya calcado y sin uso (`ahogadoGrandeArt`); el usuario propone que sea un jefe
  de las marismas. Lo decide y engancha el agente de expediciones (`data/rivales.ts`).
- **Varios guardianes posibles por rumbo** (usuario, 12 de diciembre): hoy cada rumbo tiene un
  guardián fijo y, en algunos, un segundo más lejos (`GUARDIANS` en `data/rivales.ts`). La idea es
  que haya más de un guardián posible en cada rumbo, para que no siempre salga el mismo. Con
  T3.1 cada uno ya tiene su ficha y sus movimientos (`data/enemigos.ts`); falta arte y decidir cómo
  se elige (al azar, por distancia, por estación…). Junto con el tope de invocar que sube cuanto
  más lejos de la taberna (J6 de las maquetas de T3.4). Del agente de expediciones.
- **Ideas del combate para más adelante** (usuario, 14 de diciembre, maquetas de F4):
  - guardar formaciones con nombre;
  - en Android, una notificación cuando se calcule que llega el encuentro con el jefe;
  - una sala del gremio donde aprender ataques y respuestas nuevos;
  - un tutorial de combate que se pueda abrir cuando se quiera (diapositivas con capturas, marcas y
    texto).

## Trofeos en las salas (idea del usuario, 8 de diciembre)

Hoy los trofeos se guardan todos, sin tope (la armería y el arcón dicen cuántos hay), y solo los 4
primeros lucen en la pared del salón (`TROPHY_SLOTS`, +2 de Atractivo cada uno). Idea: poder
colgarlos o ponerlos en otras salas (una cabeza de bestia en la armería, un estandarte en el
recibidor, un ídolo en la capilla…), elegir dónde va cada uno y que cada sala dé algo por los suyos
(Atractivo en las que ve la clientela, moral en los dormitorios, algo propio en la capilla o la
torre). A pensar: cuántos caben por sala (¿por hueco y nivel, como el arcón?), si se ven dibujados
en la escena y cómo se cambian de sitio.

## Más equipo y más modelos (usuario, 25 de diciembre)

El equipo que no es arma sale con dos modelos por pieza (`data/piezas.ts`). Más adelante, hacer más: un tercer
modelo por pieza, como las armas, y piezas nuevas. El sistema los admite sin rehacer nada.
