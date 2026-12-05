# Online con amigos y tablón de renombre

Estado: **por decidir**. El usuario contesta en la página **«El Jarro en línea»**
(https://claude.ai/artifact/GBjEdEQKSU9AU5veZUpwoa; respuestas en su base de datos, colección
`respuestas`, un documento por decisión; copia de la página en `tools/decisiones-online.html`).
Cuando conteste, copiar aquí lo decidido.

## Punto de partida

- El juego dejará la web y acabará en **Steam y Android** (motor por decidir).
- Todo gratis para nosotros. Probar el online antes de comprometerse.
- Combates, expediciones y asaltos salen de una semilla (`src/core/rng.ts`): con la misma semilla
  y los mismos toques, dos jugadores ven lo mismo. Basta con mandar los toques, no el estado.

## Servicios valorados (diciembre de 2026)

- **Epic Online Services (EOS):** gratis, une Steam y Android, no obliga a tener cuenta de Epic
  (por dispositivo, o entrando con Steam o Google). Trae tablones, estadísticas, salas, conexión
  directa y guardado. Sin kit para la web: solo nativo (C/C#, Android, iOS) y complementos para
  Godot y Unity. Depende del motor que se elija.
- **Steamworks + Google Play Juegos:** gratis, pero cada tienda por su lado.
- **Servidor propio** (Cloudflare Workers + Durable Objects, plan gratuito con tope diario):
  funciona ya en la web y en cualquier motor; lo mantenemos nosotros.

## Decisiones abiertas (ver la página)

- **Lo de debajo:** N1 servicio final, N2 cómo probar, N3 identidad, N4 cómo se hacen amigos,
  N5 online apagado o encendido al empezar.
- **Tablón de renombre:** R1 qué mide, R2 a quién ves, R3 temporadas, R4 nombres (libres o por
  piezas), R5 trampas, R6 dónde se ve en el juego.
- **Jugar juntos:** J1 qué modo probar primero (asalto a la taberna de un amigo, duelo en
  directo, expedición conjunta, jefe de la comarca), J2 a la vez o por turnos, J3 qué se
  arriesga, J4 prestar héroes, J5 reparto en la expedición conjunta, J6 ideas nuevas.

Recomendado: probar ya en la web con códigos y un servidor de pruebas detrás de una capa propia
(`src/platform/online.ts`), empezar por el tablón de amigos y el asalto a la taberna de un amigo,
y pasar a EOS al elegir motor. Relacionado: [`futuro.md`](futuro.md) apartados 7 y 8, y la fase 6
de [`plan.md`](plan.md).
