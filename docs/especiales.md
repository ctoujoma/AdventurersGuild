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
| `fogonazo` | Estallido de puntas desiguales | Escudazo |
| `barrido` | Media luna en redondo | Tajo |
| `corte` | Tajo afilado y algo curvo, en cualquier ángulo | Desgarro |
| `quebrado` | Rayo con ramas | Rayo |
| `flechaDeLuz` | Flecha con estela, o clavada | Lluvia de flechas |

Además están las piezas de R3 (`vfx-r3.ts`: columna, runas, burbuja, cadenas, estados…) y las de las legendarias
(`vfx-leyendas.ts`).

## Especiales guardados

Golpe brutal, Rayo, Lluvia de flechas, Escudazo, Tajo, Desgarro y Provocar, con su dibujo de antes.

- **Verlos:** `GUARDADOS=1 node tools/textos/esbuild.mjs tools/r3c-gestos.ts guardados <carpeta> escudazo,tajo`
- **Usar uno:** pasarlo a `GESTOS` con el id de la habilidad nueva y cambiarle el color si hace falta.
