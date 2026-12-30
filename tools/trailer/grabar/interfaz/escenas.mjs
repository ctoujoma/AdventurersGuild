// Las escenas del tráiler de juego: con qué partida, qué se pulsa y en qué fotograma (60 por segundo).
import { open } from '../navegador.mjs';
import { jugadorDe, hazlosAmigos } from './amigos.mjs';
const LIMPIO = `.title-beta,.title-pruebas,.title-version,.title-news-tag,.title-foot,.hint-toast,.alerts-peek,.incident,.push-ask,.notify-ask,.fcam,.fhelp-note{display:none!important} ::-webkit-scrollbar{width:0!important;height:0!important} *{scrollbar-width:none!important}`;
const ev = (page, f, a) => page.evaluate(f, a);
const wait = (p, ms) => p.waitForTimeout(ms);
/** Partida cargada: cierra lo que salga y pone el estado que se pida. */
const cargada =
  (cambia, arg) =>
  async ({ page }) => {
    for (let i = 0; i < 8; i++) {
      const q = await ev(page, () => {
        const b = [...document.querySelectorAll('button')]
          .filter((x) => x.offsetParent)
          .find((x) =>
            /^(Close what's new|Skip|Got it|OK|Open the tavern|Not now)$/i.test(
              (x.getAttribute('aria-label') ?? x.textContent).trim(),
            ),
          );
        b?.click();
        return !!b;
      });
      await wait(page, 350);
      if (!q && i > 2) break;
    }
    if (cambia) {
      await ev(page, cambia, arg);
      await wait(page, 700);
    }
  };
/** Centro en pantalla de una sala (por el principio de su etiqueta). */
const sala = (page, re) => async () =>
  ev(
    page,
    (re) => {
      const s = window.__scene,
        x = s.spots.find((q) => new RegExp(re).test(q.label));
      const c = s.screenOf(x.rect.x + x.rect.w / 2, x.rect.y + x.rect.h / 2),
        st = document.querySelector('.scene-canvas').getBoundingClientRect();
      return [c.x + st.left, c.y + st.top];
    },
    re,
  );
const casa = (s) => {
  s.custom = { ...s.custom, name: 'The Broken Jug' };
};
const boton =
  (page, re, sel = 'button') =>
  async () =>
    ev(
      page,
      ([re, sel]) => {
        const b = [...document.querySelectorAll(sel)]
          .filter((x) => x.getClientRects().length)
          .find((x) =>
            new RegExp(re).test(
              (x.getAttribute('aria-label') ?? '') +
                '|' +
                x.textContent.trim().replace(/\s+/g, ' '),
            ),
          );
        if (!b) return [640, 360];
        const r = b.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      },
      [re, sel],
    );

/** La casa del principio, con las salas en ruinas ya arregladas. */
const arreglada = (s) => {
  for (const r of s.building.rooms)
    if (['enfermeria', 'capilla', 'armeria', 'forja'].includes(r.type)) r.level = 1;
};
/** Los dos primeros contratos, ya en casa. */
const cuatro = (s) => {
  for (const h of s.candidates.splice(0, 2)) s.heroes.push({ ...h, status: 'ok' });
};
const enCasa = (cambia, arg) => async (M) => {
  await cargada(cambia, arg)(M);
  await ev(M.page, () => {
    const s = window.__scene;
    for (const x of s.spots) x.label = x.label.replace(' (rota)', ' · in ruins');
  });
};

/** El asalto que arranque el juego, con seis de los nuestros esperando en el salón (los demás duermen a pierna suelta). */
const enSalon = (page, o = {}) =>
  ev(
    page,
    (o) => {
      const S = window.__scene,
        q = window.__game.get(),
        salon = q.building.rooms.find((r) => r.type === 'salon').id,
        era = S.raidNight.bind(S);
      const NOMBRES = o.quien ?? [
        'Teobaldo',
        'Arnaldo',
        'Gertrudis',
        'Casimiro',
        'Elías',
        'Úrsula',
        'Bertrán',
      ];
      S.raidNight = (raid, done, live) => {
        window.__asalto = live;
        const defs = live.units.filter((u) => u.side === 'h'),
          nom = new Map(q.heroes.map((h) => [h.id, h.name]));
        const van = defs.filter(
          (d) => !d.worker && NOMBRES.some((n) => (nom.get(d.id) ?? '').startsWith(n)),
        );
        const vale = van.length >= 4 ? van : defs.filter((d) => !d.worker).slice(0, 6);
        for (const d of defs)
          if (vale.includes(d)) {
            d.node = salon;
            live.start[d.id] = salon;
            d.hold = salon;
            d.wake = 0;
            d.awake = true;
          }
        live.units = live.units.filter((u) => u.side === 'e' || vale.includes(u));
        for (const k of Object.keys(live.start))
          if (!live.units.some((u) => u.id === k)) delete live.start[k];
        live.door = o.puerta ?? 1.4;
        window.__sitio = { salon, ids: vale.map((d) => d.id) };
        if (o.vida)
          for (const u of live.units)
            if (u.side === 'e') {
              u.hp *= o.vida;
              u.max *= o.vida;
            }
        era({ ...raid, plan: live.plan() }, done, live);
      };
    },
    o,
  );
/** En cuanto empieza el asalto, los nuestros aparecen en su sitio del salón (y no en la cama). */
const colocaDef = (p) =>
  ev(p, () => {
    const S = window.__scene,
      w = window.__sitio;
    if (!w || w.ya || !S.raid) return;
    w.ya = 1;
    for (const id of w.ids) {
      S.crowd.wake(id);
      S.crowd.warp(id, S.raid.placeOf(w.salon, id));
    }
  });
/** Cierra lo que salga de aviso. */
const calla = async (page) => {
  for (let i = 0; i < 3; i++) {
    await ev(page, () =>
      [...document.querySelectorAll('button')]
        .filter((x) => x.getClientRects().length)
        .find((x) =>
          /^(OK|Got it|Close what's new|Not now)$/i.test(
            (x.getAttribute('aria-label') ?? x.textContent).trim(),
          ),
        )
        ?.click(),
    );
    await wait(page, 200);
  }
};
/** El de la partida grande y una amiga con su taberna, los dos en el puente local; y más amigos (inventados) en los nidos. */
const dosJugadores = async (M) => {
  const bea = await open(M.b, {
    save: 'dia-585',
    w: 1280,
    h: 720,
    port: 4174,
    lang: 'en',
    settings: { auto: false },
  });
  await bea.waitForFunction(() => window.__game && window.__scene?.layout, null, {
    timeout: 90000,
  });
  await bea.waitForTimeout(800);
  await jugadorDe(M.page, { apodo: 'Nephew', casa: { name: 'The Broken Jug' }, save: 'dia-303' });
  await jugadorDe(bea, { apodo: 'Wren', casa: { name: 'The Golden Goose' }, save: 'dia-585' });
  await hazlosAmigos(M.page, bea);
  await ev(bea, () => window.__scene.stop());
  M.bea = bea;
  await ev(M.page, () => {
    const A = window.__amigos,
      P = ['raor', 'vgbo', 'cmob', 'uspa', 'gboa', 'nrcv', 'oarm', 'bsub', 'svga'],
      N = ['Bram', 'Odile', 'Tess', 'Corvin', 'Maud', 'Ansel', 'Ilse', 'Rook', 'Petra'];
    for (const [i, n] of N.entries()) {
      const id = `${i + 1}`.padStart(2, '0').repeat(11);
      A.lista.push({ id, nombre: n, paloma: P[i] });
      if (i % 3 !== 1) A.aqui.add(id);
    }
    A.avisa?.();
  });
  await wait(M.page, 400);
};
const varios = ['reina', 'ahogado'];
/** Del juego a una pelea del Campo de pruebas, por los menús de siempre (el montaje va ya elegido). */
const enPelea = async (M) => {
  const { page } = M;
  await enCasa()(M);
  const da = async (re, ms = 700) => {
    const ok = await ev(
      page,
      (re) => {
        const b = [...document.querySelectorAll('button')].find((x) =>
          new RegExp(re, 'i').test(
            (x.getAttribute('aria-label') ?? '') + '|' + x.textContent.trim(),
          ),
        );
        b?.click();
        return !!b;
      },
      re,
    );
    if (!ok) console.log('sin botón', re);
    await wait(page, ms);
  };
  await da('^Games, settings');
  await da('^\\|Main menu', 1500);
  await da('Testing ground', 900);
  await da('\\|Fight!', 60);
};
/** Pone a esos héroes en el recibidor (para que al mandarlos salgan enseguida). */
const juntoALaPuerta = (p, quien) =>
  ev(
    p,
    (quien) => {
      const S = window.__scene,
        q = window.__game.get(),
        r = S.layout.rooms.find((x) => x.room.type === 'recibidor');
      q.heroes
        .filter((h) => quien.some((n) => h.name.startsWith(n)))
        .forEach((h, i) =>
          S.crowd.warp(h.id, { x: r.rect.x + r.rect.w * (0.45 + 0.2 * i), floor: r.room.floor }),
        );
    },
    quien,
  );
const SINMARCAS = `.collect-mark,.rumor{display:none!important}`,
  SINROTULO = `.hovertip{display:none!important}`;
export const ESCENAS = {
  // Portada: «New game».
  portada: {
    abre: { hash: '', dpr: 1.5 },
    css: LIMPIO,
    puntero: [980, 640],
    n: 150,
    async guion(g) {
      g.mueve(20, 84, 'button:has-text("New game")');
      g.clic(90);
    },
  },
  // La carta, de cerca (se graba a 3× para poder acercarse a las palabras).
  carta: {
    abre: { hash: '', dpr: 3 },
    css: LIMPIO,
    puntero: [980, 640],
    n: 510,
    async guion(g) {
      g.a(0, async (p) => {
        await ev(p, () =>
          [...document.querySelectorAll('button')]
            .find((b) => /New game/.test(b.textContent))
            .click(),
        );
      });
      g.mueve(386, 440, '.intro-go');
      g.clic(450);
    },
  },
  // Día 1: se arregla una sala como se arregla en el juego, y luego las demás, a golpes de música.
  arregla: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 640;
      },
    },
    css: LIMPIO,
    puntero: [760, 560],
    n: 190,
    prepara: enCasa(),
    async guion(g, { page }) {
      g.mueve(16, 54, sala(page, '^Infirmary'));
      g.clic(60);
      g.mueve(70, 86, boton(page, '^Repair Infirmary'));
      g.clic(90);
      g.mueve(
        98,
        116,
        boton(
          page,
          '\\|Repair',
          '[role=dialog] button, dialog button, .modal button, .confirm button',
        ),
      );
      g.clic(120);
      g.a(150, (p) =>
        ev(p, () => {
          document.querySelector('[aria-label="Close"]')?.click();
        }),
      );
      ['forja', 'armeria', 'capilla'].forEach((t, i) =>
        g.a(180 + i * 30, (p) =>
          ev(
            p,
            (t) => {
              const q = window.__game,
                s = q.get();
              q.set({ ...s, gold: s.gold + 60 });
              q.dispatch({
                type: 'upgradeRoom',
                id: s.building.rooms.find((r) => r.type === t).id,
              });
            },
            t,
          ),
        ),
      );
      g.mueve(136, 172, [1010, 690]);
    },
  },
  // Y las demás salas, desde el plano general, una por golpe.
  arregla2: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 940;
        for (const r of s.building.rooms) if (r.type === 'enfermeria') r.level = 1;
      },
    },
    css: LIMPIO + SINMARCAS,
    puntero: [1010, 690],
    n: 210,
    prepara: enCasa(),
    async guion(g) {
      ['forja', 'armeria', 'capilla', 'mapas'].forEach((t, i) =>
        g.a(30 + i * 30, (p) =>
          ev(
            p,
            (t) => {
              const q = window.__game,
                s = q.get(),
                r = s.building.rooms.find((r) => r.type === t);
              if (r) q.dispatch({ type: 'upgradeRoom', id: r.id });
            },
            t,
          ),
        ),
      );
    },
  },
  // La barra: dos que buscan trabajo, dos contratos, y la cuadrilla.
  contrata: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 320;
        s.day = 2;
        arreglada(s);
      },
    },
    css: LIMPIO + SINMARCAS,
    puntero: [520, 420],
    n: 270,
    prepara: enCasa(),
    async guion(g, { page }) {
      g.mueve(4, 26, boton(page, 'Heroes', '.tab'));
      g.clic(30);
      g.mueve(38, 55, boton(page, '\\|Bar ?3'));
      g.clic(60);
      g.mueve(68, 85, boton(page, '^Hire'));
      g.clic(90);
      g.mueve(100, 114, boton(page, '^Hire'));
      g.clic(120);
      g.mueve(128, 146, boton(page, '\\|Heroes ?4'));
      g.clic(150);
      g.mueve(170, 230, [700, 470]);
    },
  },
  // El tablón: un encargo, tres que van, y a la calle.
  tablon: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 240;
        s.day = 2;
        arreglada(s);
        cuatro(s);
      },
    },
    css: LIMPIO + SINMARCAS,
    puntero: [420, 420],
    n: 230,
    prepara: enCasa(),
    async guion(g, { page }) {
      g.mueve(4, 26, boton(page, 'Board', '.tab'));
      g.clic(30);
      g.mueve(40, 56, '.note >> nth=1');
      g.clic(60);
      g.mueve(68, 85, '.pick:not(.is-disabled) >> nth=0');
      g.clic(90);
      g.mueve(98, 115, '.pick:not(.is-disabled) >> nth=1');
      g.clic(120);
      g.mueve(136, 172, boton(page, '\\|Send'));
      g.clic(180);
      g.a(174, (p) => juntoALaPuerta(p, ['Garr', 'Gil']));
      g.mueve(200, 260, [300, 300]);
    },
  },
  // De noche, en la taberna pequeña: la rueda acerca hasta el salón.
  noche: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 240;
        s.day = 3;
        s.clock = 318;
        arreglada(s);
        cuatro(s);
      },
    },
    css: LIMPIO + SINMARCAS + SINROTULO,
    puntero: [600, 420],
    n: 200,
    prepara: enCasa(),
    async guion(g) {
      g.mueve(0, 30, [660, 500]);
      for (let f = 36; f < 60; f += 8) g.rueda(f, -60);
    },
  },
  // Día 7: Merlo viene a cobrar.
  merlo: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 386;
        s.day = 6;
        s.clock = 359.2;
        arreglada(s);
        cuatro(s);
      },
    },
    css: LIMPIO,
    puntero: [760, 690],
    n: 360,
    desde: 50,
    prepara: enCasa(),
    async guion() {},
  },
  // Noche 303: vienen. El asalto, con los mandos del juego, y la pelea en el salón: los de casa los esperan dentro.
  asalto: {
    abre: {
      save: 'dia-303',
      dpr: 2,
      settings: { auto: false },
      mutate: (s) => {
        casa(s);
        s.clock = 351;
        for (const h of s.heroes) {
          h.guard = false;
          delete h.post;
        }
      },
    },
    css: LIMPIO,
    puntero: [760, 690],
    n: 3000,
    desde: 520,
    prepara: async (M) => {
      await enSalon(M.page, { vida: 0.42 });
      await enCasa()(M);
      for (let i = 0; i < 1; i++) {
        await ev(M.page, () => document.querySelector('[aria-label="Zoom in"]')?.click());
        await wait(M.page, 500);
      }
    },
    cada: (p) => colocaDef(p),
    jugador: { desde: 520, listo: 700, pausa: 26 },
    async guion() {},
  },
  // Un jefe, con los mandos del juego (Campo de pruebas, con el grupo de la partida).
  ...Object.fromEntries(
    [
      // [id, jefe, hora (0–24), tiempo, semilla, desde, hasta]
      ['jefe-sierpe', 'sierpe', 13, 'claro', 'a1', 40, 3120],
      ['jefe-dragona', 'dragona', 9.5, 'claro', 'a1', 640, 1700],
      ['jefe-bestia', 'bestia', 6.5, 'claro', 'a1', 640, 1500],
      ['jefe-jabali', 'jabali', 20.3, 'claro', 'a1', 640, 1500],
      ['jefe-reina', 'reina', 23, 'claro', 'a1', 640, 1500],
      ['jefe-ahogado', 'ahogado', 17.5, 'lluvia', 'a1', 640, 1500],
      ['jefe-archivero', 'archivero', 23, 'claro', 'a1', 640, 1500],
    ].map(([id, boss, hora, tiempo, semilla, desde, n]) => [
      id,
      {
        desde,
        abre: {
          save: 'dia-303',
          dpr: 2,
          settings: { auto: false },
          mutate: casa,
          montaje: {
            pelea: { kind: 'jefe', boss },
            grupo: 'guardado',
            mano: [],
            lvl: null,
            hora,
            tiempo,
            semilla,
            aguante: 'nadie',
          },
        },
        css: LIMPIO,
        n,
        prepara: enPelea,
        jugador: { desde: 260, listo: 420, pausa: 30 },
        puntero: [700, 560],
        async guion(g, { page }) {
          if (varios.includes(boss))
            g.a(236, () =>
              ev(page, () =>
                [...document.querySelectorAll('button')]
                  .find((b) => /Ready!/.test(b.textContent))
                  ?.click(),
              ),
            );
          g.mueve(200, 232, [660, 500]);
          g.rueda(244, -60);
        },
      },
    ]),
  ),
  // El Palomar: la torre, con las palomas de los amigos.
  torre: {
    abre: { save: 'dia-303', port: 4174, dpr: 2, espera: 800 },
    css: LIMPIO,
    puntero: null,
    n: 300,
    prepara: async (M) => {
      await dosJugadores(M);
      await calla(M.page);
      await ev(M.page, () => window.__scene.focus('palomar:nidos'));
      await wait(M.page, 2600);
      await calla(M.page);
      await wait(M.page, 500);
    },
    async guion() {},
  },
  // De visita: «Visit», la paloma, y la taberna de otro que se abre.
  visita: {
    abre: { save: 'dia-303', port: 4174, dpr: 2, espera: 800 },
    css: LIMPIO,
    puntero: [900, 560],
    n: 620,
    prepara: async (M) => {
      const { page } = M;
      await dosJugadores(M);
      await calla(page);
      await ev(page, () => window.__scene.focus('palomar:nidos'));
      await wait(page, 2600);
      await calla(page);
      await wait(page, 500);
      const z = await ev(page, () => {
        const s = window.__scene,
          c = s.camera,
          z = s.palomar
            .zonas({ x: c.px + c.vw / 2, y: c.py + c.vh / 2 })
            .find((z) => z.id === 'tejado'),
          a = s.screenOf(z.x + z.w / 2, z.y + z.h / 2),
          r = s.canvas.getBoundingClientRect();
        return [a.x + r.left, a.y + r.top];
      });
      await page.mouse.click(...z);
      await wait(page, 900);
      await ev(page, () =>
        [...document.querySelectorAll('button')]
          .find((b) => /Wren/.test((b.getAttribute('aria-label') ?? '') + b.textContent))
          ?.click(),
      );
      await wait(page, 900);
    },
    async guion(g, { page }) {
      g.mueve(10, 40, boton(page, '\\|Visit$'));
      g.clic(46);
      g.mueve(70, 110, [660, 690]);
      g.mueve(330, 372, boton(page, '\\|Toast$'));
      g.clic(380);
      g.mueve(400, 440, [300, 660]);
    },
  },
  // El mapa y una expedición por el camino, en su visor.
  mapa: {
    abre: { save: 'dia-303', dpr: 2, mutate: casa },
    css: LIMPIO,
    puntero: [420, 420],
    n: 500,
    prepara: async (M) => {
      await enCasa()(M);
      const { page } = M;
      await ev(page, () =>
        [...document.querySelectorAll('.tab')].find((b) => /Map/.test(b.textContent))?.click(),
      );
      await wait(page, 900);
      for (let i = 0; i < 5; i++) {
        await ev(page, () =>
          [...document.querySelectorAll('button')]
            .filter((x) => x.getClientRects().length)
            .find((x) =>
              /^(Next|Got it|OK|Done|Start|Understood|To the map)$/i.test(x.textContent.trim()),
            )
            ?.click(),
        );
        await wait(page, 350);
      }
      await ev(page, () => {
        const c = [...document.querySelectorAll('[aria-label="Close"]')].filter(
          (x) => x.getClientRects().length,
        );
        c.at(-1)?.click();
      });
      await wait(page, 700);
    },
    async guion(g, { page }) {
      g.mueve(6, 34, boton(page, 'Map', '.tab'));
      g.clic(40);
      g.mueve(60, 120, [560, 420]);
      g.mueve(170, 204, boton(page, 'Expedition to the marshes'));
      g.clic(212);
      g.mueve(236, 270, boton(page, 'Show the viewer big'));
      g.clic(280);
      g.mueve(300, 340, [1180, 690]);
    },
  },
  // La forja: el cuarto, «Craft», una espada.
  forja: {
    abre: { save: 'dia-303', dpr: 2, mutate: casa },
    css: LIMPIO + `.item-tip{display:none!important}`,
    puntero: [420, 420],
    n: 430,
    prepara: async (M) => {
      await enCasa()(M);
      await ev(M.page, () => {
        const s = window.__scene,
          x = s.spots.find((q) => /^Forge/.test(q.label));
        s.camera.centerOn(x.rect.x + x.rect.w / 2, x.rect.y + x.rect.h / 2 + 10, false);
      });
      await wait(M.page, 700);
    },
    async guion(g, { page }) {
      g.mueve(6, 40, sala(page, '^Forge'));
      g.clic(46);
      g.mueve(62, 84, boton(page, '\\|Craft'));
      g.clic(90);
      g.mueve(118, 146, boton(page, "^Guard's Sword", '.item-tile'));
      g.clic(152);
      g.mueve(172, 198, boton(page, '^Make Guard'));
      g.clic(206);
      g.mueve(262, 288, boton(page, '\\|Temper'));
      g.clic(294);
      g.mueve(312, 336, [1010, 560]);
      for (let f = 342; f < 420; f += 3) g.rueda(f, 26);
    },
  },
  // Un héroe, con lo que lleva puesto.
  heroe: {
    abre: { save: 'dia-303', dpr: 2, mutate: casa },
    css: LIMPIO,
    puntero: [980, 640],
    n: 240,
    prepara: async (M) => {
      await enCasa()(M);
      await ev(M.page, () =>
        [...document.querySelectorAll('.tab')].find((b) => /Heroes/.test(b.textContent))?.click(),
      );
      await wait(M.page, 1000);
    },
    async guion(g, { page }) {
      g.mueve(4, 30, boton(page, 'Lucrecia'));
      g.clic(36);
      g.mueve(60, 96, [905, 420]);
      g.mueve(110, 140, [1040, 420]);
      g.mueve(150, 190, [1180, 420]);
    },
  },
  // Obras: se elige una sala, se pone y se paga.
  construye: {
    abre: {
      save: 'nueva',
      dpr: 2,
      mutate: (s) => {
        s.gold = 2400;
        s.day = 40;
        s.mode = 'libre';
        arreglada(s);
        cuatro(s);
      },
    },
    css: LIMPIO + SINMARCAS,
    puntero: [760, 420],
    n: 440,
    prepara: enCasa(),
    async guion(g, { page }) {
      g.mueve(6, 34, 'button[aria-label="Building mode"]');
      g.clic(40);
      g.a(58, (p) =>
        ev(p, () =>
          [...document.querySelectorAll('.works-card')]
            .find((b) => /Library/.test(b.textContent))
            ?.scrollIntoView({ inline: 'center', block: 'nearest' }),
        ),
      );
      g.mueve(70, 104, '.works-card:has-text("Library")');
      g.clic(112);
      g.mueve(130, 164, [390, 440]);
      g.clic(172);
      g.mueve(190, 220, boton(page, '\\|Pay'));
      g.clic(228);
      g.mueve(250, 290, [900, 640]);
    },
  },
};
/** Dónde se ve al gato (centro de lo que responde al tocarlo). */
const gatoEn = (page) => async () =>
  ev(page, () => {
    const S = window.__scene,
      st = document.querySelector('.scene-canvas').getBoundingClientRect();
    let n = 0,
      X = 0,
      Y = 0;
    for (let y = 10; y < st.height; y += 4)
      for (let x = 10; x < st.width; x += 4) {
        const q = S.petAt(x, y);
        if (q && /gato/.test(q)) {
          n++;
          X += x;
          Y += y;
        }
      }
    return n ? [X / n + st.left, Y / n + st.top] : [640, 360];
  });
// De noche, junto al fuego: se acaricia al gato (corazones y ronroneo).
ESCENAS.gato = {
  abre: {
    save: 'nueva',
    dpr: 2,
    mutate: (s) => {
      s.gold = 240;
      s.day = 3;
      s.clock = 338;
      s.workers = [];
      s.candidates = [];
      s.heroes = [];
      arreglada(s);
    },
  },
  css: LIMPIO + SINMARCAS + SINROTULO,
  puntero: [1180, 690],
  n: 330,
  prepara: async (M) => {
    await enCasa()(M);
    const { page } = M;
    const c = await gatoEn(page)();
    console.log('gato', c);
    await page.mouse.move(...c);
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, -60);
      await wait(page, 260);
    }
    await wait(page, 900);
  },
  async guion(g, { page }) {
    g.mueve(60, 112, gatoEn(page));
    g.clic(120);
    g.clic(150);
    g.clic(180);
  },
};
ESCENAS.salen = { ...ESCENAS.tablon, abre: { ...ESCENAS.tablon.abre, dpr: 3 }, desde: 340, n: 640 };
// el desenlace del asalto, con margen (se graba aparte)
ESCENAS.asaltofin = { ...ESCENAS.asalto };
// el cofre, despacio y sin saltos: una fila cada medio segundo (se ven las piezas y no parpadea)
ESCENAS.forja2 = {
  ...ESCENAS.forja,
  n: 420,
  async guion(g, M) {
    await ESCENAS.forja.guion({ ...g, rueda() {} }, M);
    for (let f = 338; f < 420; f++)
      g.a(f, (p) =>
        p.evaluate(() => {
          let e = document.elementFromPoint(1010, 560);
          while (
            e &&
            !(
              e.scrollHeight > e.clientHeight + 4 &&
              /auto|scroll/.test(getComputedStyle(e).overflowY)
            )
          )
            e = e.parentElement;
          if (e) e.scrollTop += 2.5;
        }),
      );
  },
};
