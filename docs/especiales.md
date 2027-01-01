# Piezas y especiales guardados, para las habilidades que vengan

El usuario (24 dic): habrá más habilidades pronto, no se tira nada que se pueda aprovechar. Dos reglas:

- **Lo que se sustituye se guarda.** Al dar dibujo nuevo a un especial, el de antes pasa entero a `GUARDADOS`
  (`src/world/visor/gestos-guardados.ts`). El juego no lo carga. Los tests comprueban que sigue pintando.
- **Las piezas van sueltas.** Lo que pueda servir a otra habilidad va a `src/world/visor/piezas-fx.ts`, no dentro del
  especial. Toman el color de la firma, así que la misma pieza vale para cualquier color.

Para las 60 habilidades propuestas ([`propuesta-habilidades.md`](propuesta-habilidades.md)) los gestos ya están en
`src/world/visor/banco/`, con más utilidades sueltas en `comun.ts` y `cosas.ts` (lobo, halcón, barril, telón, cadena…).

## Piezas (`piezas-fx.ts`)

| Pieza | Qué es | La usa |
|---|---|---|
| `escudoDeLuz` | Escudo redondo transparente, de frente o en escorzo | Escudazo, Provocar |
| `aroDePie` | Onda de pie que va hacia delante | Escudazo, Disparo apuntado |
| `arcoDeOnda` | Arco que se abre, como una voz | Provocar, Grito |
| `fogonazo` | Estallido de puntas desiguales | Escudazo, Provocar, Puñalada, Cuchillo, Golpe bajo |
| `barrido` | Media luna en redondo | Tajo, Cuchillo, Golpe bajo, Danza de hojas |
| `corte` | Tajo afilado y algo curvo, en cualquier ángulo | Desgarro, Puñalada, Hoja envenenada |
| `quebrado` | Rayo con ramas | Rayo |
| `flechaDeLuz` | Flecha con estela, o clavada | Lluvia de flechas |
| `estelaDeSalto` | Estela gorda de un salto en arco | Puñalada, Danza de hojas |
| `dagaDeLuz` | Daga de acero en cualquier ángulo | Cuchillo, Danza de hojas |
| `gotas` | Gotas que saltan, caen y manchan (sangre, veneno) | Desgarro, Puñalada, Hoja envenenada |
| `calavera` | Calavera de humo que sube | Hoja envenenada, Plaga |
| `llama` | Lengua de fuego de pie | Flecha de fuego |
| `estallidoDeFuego` | Explosión con anillo, ascuas y humo, del radio que se pida | Bola de fuego, Flecha de fuego |
| `cristal` | Cristal de hielo que brota inclinado | Escarcha |
| `haz` | Haz de luz transparente, recto o inclinado | Luz sagrada, Levantar |
| `velo` | Luz transparente de verdad (mezcla, sin tramado) | `haz`, Barrera |
| `cadena` | Cadena de luz, floja o tensa | Atadura |
| `mira` | Mira que gira y se cierra | Disparo apuntado, Grito |
| `aureola` | Aro de luz tumbado | Bendición, Luz sagrada |
| `destellos` | Destellos que suben y parpadean | Escarcha, Lanza de luz, Luz sagrada |
| `estrella` | Estrella larga de cuatro puntas | Lanza de luz, Luz sagrada, Bendición |
| `alas` | Alas de luz que se abren | Levantar |
| `hoguera` | Fuego de una pieza, a lo ancho | Bola de fuego |
| `cupula` | Cúpula de losetas de luz que se cierra (descartada para Barrera por artificial) | libre |

Además están las piezas de R3 (`vfx-r3.ts`: columna, runas, burbuja, cadenas, estados…) y las de las legendarias
(`vfx-leyendas.ts`).

## Especiales guardados

Todos los especiales de héroe con su dibujo de antes, menos el Castigo, que conserva el suyo.
La Lluvia guardada es la de gotas blancas; la de flechas clavadas es la que usa el juego.

Descartado por grande, pero bueno para un grito o una provocación a todo el grupo: el Provocar con ondas que llegaban
hasta el enemigo y un escudo de oro enorme (`provocar` de `vfx-guerrero.ts` en el commit `24161b68`).

- **Verlos:** `GUARDADOS=1 node tools/textos/esbuild.mjs tools/r3c-gestos.ts guardados <carpeta> escudazo,tajo`
- **Usar uno:** pasarlo a `GESTOS` con el id de la habilidad nueva y cambiarle el color si hace falta.
