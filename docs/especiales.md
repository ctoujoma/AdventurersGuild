# Piezas y especiales guardados, para las habilidades que vengan

El usuario (24 dic): habrá más habilidades pronto, no se tira nada que se pueda aprovechar. Dos reglas:

- **Lo que se sustituye se guarda.** Al dar dibujo nuevo a un especial, el de antes pasa entero a `GUARDADOS`
  (`src/world/visor/gestos-guardados.ts`). El juego no lo carga. Los tests comprueban que sigue pintando.
- **Las piezas van sueltas.** Lo que pueda servir a otra habilidad va a `src/world/visor/piezas-fx.ts`, no dentro del
  especial. Toman el color de la firma, así que la misma pieza vale para cualquier color.

## Piezas (`piezas-fx.ts`)

| Pieza | Qué es | La usa |
|---|---|---|
| `escudoDeLuz` | Escudo redondo transparente, de frente o en escorzo | Escudazo, Provocar |
| `aroDePie` | Onda de pie que va hacia delante | Escudazo |
| `arcoDeOnda` | Arco que se abre, como una voz | Provocar |
| `fogonazo` | Estallido de puntas desiguales | Escudazo, Provocar, Puñalada, Cuchillo, Golpe bajo |
| `barrido` | Media luna en redondo | Tajo, Cuchillo, Golpe bajo, Danza de hojas |
| `corte` | Tajo afilado y algo curvo, en cualquier ángulo | Desgarro, Puñalada, Hoja envenenada |
| `quebrado` | Rayo con ramas | Rayo |
| `flechaDeLuz` | Flecha con estela, o clavada | Lluvia de flechas |
| `estelaDeSalto` | Estela gorda de un salto en arco | Puñalada, Danza de hojas |
| `dagaDeLuz` | Daga de acero en cualquier ángulo | Cuchillo, Danza de hojas |
| `gotas` | Gotas que saltan, caen y manchan (sangre, veneno) | Desgarro, Puñalada, Hoja envenenada |
| `calavera` | Calavera de humo que sube | Hoja envenenada |

Además están las piezas de R3 (`vfx-r3.ts`: columna, runas, burbuja, cadenas, estados…) y las de las legendarias
(`vfx-leyendas.ts`).

## Especiales guardados

Golpe brutal, Rayo, Lluvia de flechas, Escudazo, Tajo, Desgarro y Provocar; Puñalada, Cuchillo arrojadizo, Hoja
envenenada, Golpe bajo y Danza de hojas, con su dibujo de antes.
La Lluvia guardada es la de gotas blancas; la de flechas clavadas es la que usa el juego.

Descartado por grande, pero bueno para un grito o una provocación a todo el grupo: el Provocar con ondas que llegaban
hasta el enemigo y un escudo de oro enorme (`provocar` de `vfx-guerrero.ts` en el commit `24161b68`).

- **Verlos:** `GUARDADOS=1 node tools/textos/esbuild.mjs tools/r3c-gestos.ts guardados <carpeta> escudazo,tajo`
- **Usar uno:** pasarlo a `GESTOS` con el id de la habilidad nueva y cambiarle el color si hace falta.
