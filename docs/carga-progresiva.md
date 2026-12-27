# Lo importante, ya; el detalle, después

Idea del usuario (27 dic 2026): enseñar cuanto antes lo que se pueda, aunque sea una tarjeta vacía, e ir
llenando el detalle. **Estado: plan, sin empezar.** Lo de antes, en [`rendimiento.md`](rendimiento.md).

## Las reglas

- **El toque responde en el fotograma siguiente.** Algo se mueve o se abre, aunque aún no tenga dentro
  nada.
- **Primero trocear, luego tapar.** Aquí no se espera a internet, sino al procesador: si el trabajo va de
  golpe, la tarjeta de carga también se queda congelada. Se reparte en trozos cortos y la tarjeta cubre el
  hueco.
- **Tarjetas vacías del tamaño de verdad**, no ruedecitas: la lista no da saltos ni cambia de largo. El
  brillo, solo con `transform` u `opacity`, y quieto con «menos movimiento».
- **Si va a tardar menos de dos décimas, nada**: solo parpadearía.
- **Nunca una cifra de mentira.** Oro, precios y probabilidades salen un poco después, no mal.
- **No estorba**: ni al foco, ni al lector de pantalla (`aria-busy`), ni a lo que señala el tutorial, que
  tiene que estar montado cuando lo señala.

## Dónde se nota (medido)

Del toque al primer pintado, con la partida del tester (61 héroes, día 284), con Beta y el procesador ×6.
Una sola pasada: sirve para ordenar, no como cifra exacta.

| Pantalla | Tarda | Qué pesa |
|---|---|---|
| Héroes | 0,9 s | la mitad, las filas: el consejo de equipo y los retratos |
| Tareas | 0,9 s | por mirar |
| Tablón | 0,7 s | por mirar |
| Modo obras | 0,7 s | por mirar |
| Un encargo; elegir héroe | 0,6 y 0,5 s | por mirar |
| Equipo | 0,4 s | ya va por tandas |
| Mapa, ficha de héroe | 0,3 s | aceptable |
| Gremio, Barra | 0,2 s | bien |

Aparte, al cerrar Héroes hubo un parón de 1 s que no debería estar ahí.

## Por fases (un PR cada una)

### 1. Los paneles se abren al momento
- `Panel` pinta el marco, el título y las pestañas, y el contenido entra en el fotograma siguiente. Al
  cambiar de pestaña, igual: se marca ya y luego cambia lo de dentro.
- Se empieza por Héroes, Tablón y las hojas de encargo; después, los demás.
- De paso, el parón al cerrar Héroes.
- **Hecho cuando:** ningún panel tarda más de 0,15 s en asomar en la misma prueba.

### 2. Las listas largas, por tandas y con tarjetas vacías
- Una pieza común, sacada de lo que ya hace `ItemGrid`: monta lo que cabe, deja tarjetas vacías en el
  resto y las llena en los fotogramas siguientes. Si se baja deprisa, primero las que están a la vista.
- La usan Equipo, Héroes, Tareas, el historial y el bestiario (en los dos últimos, midiendo antes si hace
  falta).
- **Hecho cuando:** al bajar de golpe hasta el final, la barra no salta y no se ve ningún hueco sin
  tarjeta.

### 3. Dentro de cada fila y de cada ficha, por importancia
- Primero el retrato, el nombre, la vida y el estado; luego el consejo de equipo y las comparaciones.
- El consejo guarda su sitio, para que la fila no cambie de alto al llegar.
- **Hecho cuando:** Héroes enseña sus filas sin esperar al consejo (0,36 s de los 0,9).

### 4. La cámara: suelta al mover, nítida al parar (prueba)
- Lo 3D, a menos resolución mientras se mueve y entera al parar (`fitCanvas` ya sabe hacerlo para el modo
  rendimiento, de lejos). Solo si el móvil va justo.
- **Es una prueba**: cambiar de tamaño también cuesta y el cambio puede molestar a la vista. Lo decide el
  usuario en su móvil; si no convence, se deja.

### 5. Obras y vista desde fuera
- Al construir o mover, la silueta de la sala sale en el momento y la sala se pinta encima.
- Al alejar del todo, si la vista desde fuera no está lista, se sigue viendo el corte hasta que lo esté.
- **Hecho cuando:** ninguna obra deja la pantalla parada más de 0,2 s (el 26 dic, cerca de 1 s).

## Fuera de esto

- **Las peleas**: ahí todo tiene que estar desde el principio.
- **Juntar las 1700 piezas que se dibujan de lejos**: es lo que más fluidez daría a la cámara, pero es otra
  obra. Va después, aparte.
- **La barra de carga de verdad y su logo**: siguen en `rendimiento.md`, «Lo que queda».

## Por decidir con el usuario

- **CP1. El aspecto de la tarjeta vacía:** la misma tarjeta en gris con un brillo que pasa (recomendado), o
  con un símbolo pequeño del juego (la jarra) en el centro.
- **CP2. La fase 4:** ¿solo en el modo rendimiento (recomendado para empezar) o para todos los que vayan
  justos?
