# Avisos de novedades

Al llegar una actualización que cambia cómo se juega, cada partida ya empezada ve **una vez** unas
diapositivas que lo cuentan (imagen + título + texto, se pasan con los botones o deslizando, y al
final «Ver la guía» si la hay). Las partidas nuevas los dan por vistos: lo aprenden jugando.
Aparte está la lista de títulos de PR de la pantalla de título (`platform/news.ts`), que es
automática.

## Regla para los agentes

**Al ir a abrir un PR, pregunta al usuario si quiere aviso de novedades** para ese cambio (sí o
no; si sí, propón las diapositivas: 3–6, una idea por diapositiva). No lo añadas sin preguntar.
Solo tiene sentido para lo que el jugador nota (interfaz, reglas, cosas nuevas), no para arreglos
internos.

## Cómo se añade uno

1. `src/core/novedades.ts`: una entrada al final de `AVISOS` con un id nuevo (no se cambia nunca:
   se guarda en las partidas) y, si hace falta, `when` (p. ej. `worksOpen`: solo con las obras ya
   abiertas; hasta entonces espera).
2. `src/data/novedades.ts`: sus diapositivas en `NEWS_DECKS[id]`. La imagen puede ser una tarjeta
   de una guía (`of('obras', 'cajon')`, con su marco) o propia: un recorte de 420 × 360 a 2×
   (`src/assets/novedades/`, con `box: [0, 0, 0, 0]` si no señala nada). `guide`: la guía que se
   ofrece al final.
3. Textos en `src/textos/{es,en}/novedades.yaml`: `<id>.nombre` y `<id>.<clave>.titulo`/`texto`.
4. El test `src/core/novedades.test.ts` comprueba que cada aviso tiene diapositivas y textos.

Sale en `App.tsx` cuando la taberna está tranquila (sin amanecer, carta, suceso, panel, obras ni
tutorial). Al cerrarlo (×, fuera o «¡Entendido!») queda en `GameState.seenNews` y en el dispositivo
(`localStorage` `jarro:novedades-vistas`): con otra partida en el mismo móvil ya no sale.

## Avisos hechos

- `obras-cajon` (19 dic): obras renovadas: ampliar empujando, el cajón, mantener pulsada,
  encoger, la tira con dibujos y guardar el borrador.
