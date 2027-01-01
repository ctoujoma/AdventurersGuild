# Para agentes

- Responde y escribe en español (código, comentarios, PR), breve.
- El juego es el gremio por salas (ya en `main`; cada PR va contra `main`). Antes de nada, lee
  [`docs/salas/README.md`](docs/salas/README.md) (estado, forma de trabajar, mapa del código).
- Trabajo en curso: el arte de cada sala, ver [`docs/salas/encargo-arte.md`](docs/salas/encargo-arte.md).
- Si eres el agente de arte, el plan y el estado de lo que viene: [`docs/plan-arte.md`](docs/plan-arte.md)
  (léelo al empezar y ponlo al día al acabar cada pieza).
- Enemigos de las expediciones (calco de las hojas del usuario, animación, visor, y el «Taller de enemigos» para
  retocarlos y aplicar sus cambios): [`docs/enemigos.md`](docs/enemigos.md).
- Si eres el agente principal, para retomar: [`docs/agente-principal.md`](docs/agente-principal.md).
- Decisiones abiertas con el usuario (aprobar o rechazar por partes): [`docs/decisiones.md`](docs/decisiones.md)
  y la página «Decisiones del Jarro» (https://claude.ai/artifact/5MgZx3bgd3pJQay91rDtjk). Léelas antes de empezar algo nuevo.
- Rework de la interfaz (auditoría, lo hecho y lo pendiente, tanda en curso): [`docs/rework-ui.md`](docs/rework-ui.md).
- Combate (auditoría con cifras, rediseño, asedio en los dos sentidos y multijugador; decisiones CB1–CB15):
  [`docs/propuesta-combate.md`](docs/propuesta-combate.md); encargo del orquestador: [`docs/encargos/combate.md`](docs/encargos/combate.md).
- Más habilidades, ramas nuevas y mecánicas (propuesto, pendiente de respuesta; animaciones hechas en `src/world/visor/banco/`):
  [`docs/propuesta-habilidades.md`](docs/propuesta-habilidades.md). Más equipo y legendarias: [`docs/propuesta-equipo.md`](docs/propuesta-equipo.md).
- Economía del oro (auditoría, lo hecho y lo pendiente; `npm run auditoria`): [`docs/economia.md`](docs/economia.md).
- Online con amigos y tablón de renombre (con Cloudflare; plan por fases): [`docs/online.md`](docs/online.md);
  el puente que junta a los jugadores: [`puente/README.md`](puente/README.md).
- El Palomar, la torre de lo que se juega con amigos (decidido, mapa del código y lo que falta): [`docs/palomar.md`](docs/palomar.md).
- Rendimiento con la taberna grande (qué pesaba, cómo medirlo, lo que queda): [`docs/rendimiento.md`](docs/rendimiento.md).
- Enseñar ya lo importante y cargar luego el detalle (paneles, listas, cámara, obras; plan por fases):
  [`docs/carga-progresiva.md`](docs/carga-progresiva.md).
- Guía del gremio (tutoriales, notas, novedades y glosario para repasar; cómo añadir una guía): [`docs/encargos/tutoriales.md`](docs/encargos/tutoriales.md).
- Plan del juego completo (lo decidido, por fases y quién hace qué): [`docs/plan.md`](docs/plan.md).
  Ideas y detalle: [`docs/futuro.md`](docs/futuro.md).
- **Textos:** todo texto del juego va en `src/textos/<idioma>/*.yaml` y se usa con `t('zona.clave', { huecos })`;
  frases enteras (plurales y género con ICU). Convención y estado: [`docs/textos.md`](docs/textos.md).
- **Avisos de novedades:** al ir a abrir un PR, pregunta al usuario si quiere aviso de novedades
  (diapositivas que ven una vez los jugadores de antes) para ese cambio. Cómo: [`docs/novedades.md`](docs/novedades.md).
- Antes de subir: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`.
