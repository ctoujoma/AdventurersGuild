# Encargo: el tutorial del combate nuevo

**Estado: apuntado, sin empezar. No urge** (usuario, 27 dic). Para otro agente, cuando el usuario lo diga.

## Lo que pidió el usuario

> «sobre la de 3 momentos, me parece algo genial para explicar como funciona! podriamos hacer que haya algun
> tutorial del nuevo combate?? dispinible en ajustes para repetir tutorial pero tambien a lo mejor en algun
> primer boss que haya? o donde se epxlique el combate con las notas de fausto..»

## Antes de empezar

- Que esté en el juego la interfaz nueva de la pelea («Tocar en la escena»; fila «Los ojos, en la pelea» de
  [`../combate-rumbo.md`](../combate-rumbo.md)). El tutorial enseña esa, no la de hoy.
- Leer [`tutorial.md`](tutorial.md) (cómo está hecho el tutorial del gremio) y [`../textos.md`](../textos.md).
- Primero, maqueta para el usuario: nada creativo (guion de Fausto, qué pelea) sin su visto bueno.

## De dónde se parte

- **La idea, jugable:** pestaña «Momentos» de la maqueta (`tools/interfaz-pelea/`,
  https://claude.ai/artifact/Au8yoc3gSWs73UxLK1HuAE). Ante un golpe que se puede parar, la pelea casi se para,
  la cámara se acerca, lo demás se apaga y solo se enciende quien puede pararlo. En `Capa.tsx`, `modo === 'momentos'`.
- **Las notas de Fausto en la pelea:** `NotaFausto` (`src/ui/FightHelp.tsx`); lo visto se guarda por navegador en
  `src/ui/leyenda.ts` (`leccionesVistas`, `verLeccion`). Hoy solo hay una, la de la cámara.
- **Ajustes › «Repetir tutoriales»:** `src/ui/SettingsMenu.tsx`, `src/ui/GuideCards.tsx` y `src/data/guides.ts`.
  Hoy son tarjetas con capturas; esto sería una pelea que se juega.
- **Una pelea montada a mano,** sin tocar la partida: `peleaPrueba` y `grupoMano` (`src/core/campo.ts`).

## Lo que tendría que enseñar

1. El enemigo avisa: icono, color y anillo que se cierra.
2. Quien puede pararlo se enciende del mismo color: tocarlo.
3. Llegar tarde o no pararlo se nota.
4. El especial listo (burbuja dorada).
5. Dejar el dedo (la ficha) y arrastrar (elegir enemigo), si quedan en la interfaz.

## Límites

- **Solo sin conexión:** en línea no se puede frenar la pelea.
- Que se pueda saltar, y que repetirlo no cambie nada de la partida (ni vida, ni premios).
- Con ratón y teclado, y en móvil. Español e inglés.

## Por decidir con el usuario

- Dónde sale la primera vez: en el primer jefe que se encuentre, en la primera pelea de todas o aparte, antes de ella.
- Si la primera vez cuenta de verdad (se puede perder) o es un ensayo.
- Lo que dice Fausto.
- Qué ven quienes ya juegan: nada, una invitación o el aviso de novedades.

## Estado (29 dic)

Maqueta hecha, a la espera de las respuestas del usuario: https://claude.ai/artifact/MhdHyWzDpRMkt2cdyfyajT
(código en `tools/tutorial-combate/`). Tiene el ensayo jugable, la guía de ocho tarjetas para releer y las preguntas
de arriba con notas. Nada de esto está en el juego. Al pasarlo:

- El ensayo para la pelea envolviendo el reloj (`__impact.step`); en el juego hace falta una entrada propia en `BossFight`.
- La guía va en `src/data/guides.ts` como «combate», dentro del sitio único que lleva el chat «Tutoriales: un solo sitio».
- Textos viejos que corregir a la vez (es y en): Tácticas (`ficha.yaml`), Jefes y Asaltos (`glosario.yaml`).
- El sitio único se llama «Guía del gremio» (rama `claude/cuaderno-tutoriales`, aún sin PR) y sustituye a «Repetir
  tutoriales»: cambiar ese nombre en lo que dice Fausto al final (`guion.ts`) y en `tools/shots/combate-ayuda.mjs`. La
  guía entra en `GUIDES`, `GUIDE_GROUPS` y `GUIDES_BETA`, con `nombre` y `lema` en `guias.yaml`.

## Contestado (usuario, 29 dic)

- **Decidido:** sale justo antes de la primera pelea que toque jugar; grupo prestado; tres lobos; los seis pasos; la
  pelea se para del todo; la guía de ocho tarjetas; a quien ya juega, un aviso de novedades que le invita.
- **El sitio** (usuario): «debe ser en otro entorno que no sea en un combate que le toque jugar al jugador por sus
  cosas en marcha». Elegido: **un entrenamiento junto a la taberna** (el recuerdo de Fausto, descartado). Los lobos ya
  no pegan ahí: en la maqueta (segunda versión, misma dirección) son **muñecos de paja con ruedas** que giran y pegan
  con un saco (`tools/tutorial-combate/estafermo.ts`, boceto). Por contestar: el rival, el sitio, quién entrena, los
  textos y si los avisos del combate se juntan en uno para quien ya juega.
- **Por cerrar, los textos:** marcó «cambiaría algo», pero sin decir qué.
- Vale desde el primer día: cada héroe lleva un especial y una reacción desde el nivel 1, sin el árbol.
- **La flecha del blanco** (su «algo más»): arreglada. Se queda tras elegir a toques; en la pausa del principio, las de
  todos hasta empezar. En peleas y en duelos (`mandados` en `BossFight.tsx` y `duelo/enVisor.ts`).
