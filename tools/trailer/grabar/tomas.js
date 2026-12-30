// Las tomas de la taberna sin interfaz: quién sale, qué pasa y por dónde va la cámara. Se inyecta en la página (filma.mjs, fotos.mjs).
// La cámara va DE FRENTE, como se ve el juego: la gente es 2D y, ladeada, se nota. El vídeo de lanzamiento de 60 s se rodó con la
// lente ladeada y no convenció; esas cámaras siguen aquí (LANZAMIENTO) solo para poder repetirlo. Ojo: `antorchas`, `puerta`, `melee2`,
// `bola` y `ultima` no tienen todavía versión de frente.
(() => {
  const C = window.__cine,
    S = C.S,
    X = C.X;
  const mix = (a, b, k) => a + (b - a) * k,
    cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const E = {
    lin: (k) => k,
    io: (k) => k * k * (3 - 2 * k),
    io5: (k) => (k < 0.5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2),
    in3: (k) => k ** 3,
    out3: (k) => 1 - (1 - k) ** 3,
    in5: (k) => k ** 5,
    out5: (k) => 1 - (1 - k) ** 5,
    io3: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  };
  const mezcla = (a, b, k) => ({
    p: a.p.map((v, i) => mix(v, b.p[i], k)),
    m: a.m.map((v, i) => mix(v, b.m[i], k)),
    fov: mix(a.fov ?? 45, b.fov ?? 45, k),
    roll: mix(a.roll ?? 0, b.roll ?? 0, k),
  });
  /** Camino por claves [fotograma, cámara, suavizado hasta aquí]. */
  const ruta = (f, cl2) => {
    if (f <= cl2[0][0]) return cl2[0][1];
    for (let i = 1; i < cl2.length; i++)
      if (f <= cl2[i][0]) {
        const [a, A] = cl2[i - 1],
          [b, B, e = 'io'] = cl2[i];
        return mezcla(A, B, E[e]((f - a) / (b - a)));
      }
    return cl2.at(-1)[1];
  };
  /** Pulso de mano: un vaivén pequeño y suave. */
  const mano = (c, f, a = 1, s = 0) => {
    const n = (k, w) => Math.sin(f * w + k + s) * 0.6 + Math.sin(f * w * 2.3 + k * 2.1 + s) * 0.4;
    return {
      ...c,
      p: [c.p[0] + n(1, 0.045) * a, c.p[1] + n(2, 0.052) * a, c.p[2] + n(3, 0.038) * a],
      m: [c.m[0] + n(4, 0.05) * a * 0.6, c.m[1] + n(5, 0.043) * a * 0.6, c.m[2]],
      roll: (c.roll ?? 0) + n(6, 0.03) * a * 0.25,
    };
  };
  /** Golpe de cámara a partir de `f0`: tiembla y se apaga. */
  const golpe = (c, f, f0, a = 4, dura = 14) => {
    const k = f - f0;
    if (k < 0 || k > dura) return c;
    const q = a * (1 - k / dura) ** 2.4,
      s = Math.sin(k * 0.95 + 0.9) * q,
      u = Math.cos(k * 1.12) * q;
    return {
      ...c,
      p: [c.p[0] + s * 0.5, c.p[1] + u * 0.5, c.p[2]],
      m: [c.m[0] + s, c.m[1] + u, c.m[2]],
      roll: (c.roll ?? 0) + s * 0.4,
    };
  };
  const sala = (t, i = 0) => {
    const q = C.salas().filter((x) => x.t === t)[i];
    return { ...q, cx: q.x + q.w / 2, cy: q.y + q.h / 2, s: q.y + q.h };
  };
  const corre = (s, paso = 1 / 20) => {
    for (let i = 0; i < s / paso; i++) C.paso(paso);
  };
  const sinGuardias = (s) => {
    for (const h of s.heroes) {
      h.guard = false;
      delete h.post;
    }
    return s;
  };
  const U = { mix, cl, E, ruta, mano, golpe, sala, corre, mezcla, sinGuardias };
  const T = (window.__tomas = {});
  const son = [];
  let F = 0,
    t = null,
    N = 0;
  const cams = [];
  S.cb.onSound = (n, v) => {
    son.push([F, n, +(v ?? 1).toFixed(2)]);
  };
  window.__toma0 = async (id, w, h, ss) => {
    C.W = w;
    C.H = h;
    C.SS = ss;
    t = T[id];
    if (!t) throw new Error(`No hay ninguna toma «${id}». Están: ${Object.keys(T).join(', ')}`);
    await t.pre?.(C, S, X, U);
    son.length = 0;
    N = t.n;
    return t.n;
  };
  window.__tomaF = async (f, cada) => {
    for (let i = 0; i < cada; i++) {
      F = f + i;
      const q = t.dt ?? 1 / 60;
      C.paso(typeof q === 'function' ? q(F) : q);
      await t.cada?.(F, C, S, X, U);
    }
    const c = t.cam(f, U, C, S);
    cams.push(c);
    C.alta(c);
    t.pos?.(f, C, S, X, U);
    await C.manda('/f');
    return C.info;
  };
  /** Avanza la toma de `a` a `b` sin pintar y devuelve la cámara de `b` (para fotos sueltas). */
  window.__tomaSalta = async (a, b) => {
    for (let i = a; i <= b; i++) {
      F = i;
      const q = t.dt ?? 1 / 60;
      C.paso(typeof q === 'function' ? q(F) : q);
      await t.cada?.(F, C, S, X, U);
    }
    const c = t.cam(b, U, C, S);
    cams.push(c);
    return c;
  };
  window.__tomaFin = () => ({ n: N, cams, son });
  window.__U = U;
})();
(() => {
  const T = window.__tomas,
    C = window.__cine,
    S = C.S,
    X = C.X,
    U = window.__U,
    { mix, cl, E, ruta, mano, golpe, sala, corre, sinGuardias } = U;
  const K = S.crowd,
    A = (id) => K.actors.get(id),
    P = S.particles;
  /** El lanzamiento de 60 s ya entregado: a 144 pulsos por minuto y con la lente ladeada. Todo lo demás, de frente y a 120. */
  const LANZAMIENTO = window.__pelicula === 'lanzamiento';
  U.A = A;
  /** El mismo azar en cada toma, venga de donde venga. */
  const siembra = (n = 11) => {
    let s = n >>> 0;
    Math.random = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.siembra = siembra;
  const nueva = () => X.newGame('trailer', { tutorial: false });
  /** La partida avanzada (día 303), con el nombre de la taberna del tráiler. */
  const grande = async () => {
    const s = sinGuardias(await C.guarda('dia-303'));
    s.custom.name = 'The Broken Jug';
    for (const h of s.heroes)
      if (['h1', 'h144', 'h335', 'h381', 'h3661'].includes(h.id)) h.status = 'ok';
    return s;
  };
  U.nueva = nueva;
  U.grande = grande;
  // La lente del juego: el ojo siempre de frente, algo por encima del centro, y el zoom solo recorta.
  // {x, y}: centro del cuadro; z: píxeles de pantalla (a 1080) por píxel del mundo; d: distancia del ojo al corte (240 en el juego).
  const frente = ({ x, y, z, d = 240, roll = 0, lift = 30 }) => {
    const vh = 1080 / z;
    return {
      p: [x, y - lift, d],
      m: [x, y - lift, -40],
      fov: (360 / Math.PI) * Math.atan(vh / 2 / d),
      roll,
      cizalla: [0, (-2 * lift) / vh],
      x,
      y,
      z,
    };
  };
  const DEF = { d: 240, roll: 0, lift: 30 };
  const mezF = (a, b, k) => {
    const o = {};
    for (const q of ['x', 'y', 'z', 'd', 'roll', 'lift']) {
      const u = a[q] ?? DEF[q],
        v = b[q] ?? DEF[q];
      o[q] = q === 'z' ? u * (v / u) ** k : mix(u, v, k);
    }
    return o;
  };
  const rutaF = (f, k) => {
    if (f <= k[0][0]) return { ...DEF, ...k[0][1] };
    for (let i = 1; i < k.length; i++)
      if (f <= k[i][0])
        return mezF(
          k[i - 1][1],
          k[i][1],
          E[k[i][2] ?? 'io']((f - k[i - 1][0]) / (k[i][0] - k[i - 1][0])),
        );
    return { ...DEF, ...k.at(-1)[1] };
  };
  const pulso = (c, f, a = 1) => {
    const n = (k, w) => Math.sin(f * w + k) * 0.6 + Math.sin(f * w * 2.3 + k * 2.1) * 0.4;
    return {
      ...c,
      x: c.x + (n(1, 0.05) * a * 5) / c.z,
      y: c.y + (n(2, 0.057) * a * 5) / c.z,
      roll: c.roll + n(6, 0.03) * a * 0.12,
    };
  };
  /** Golpe: tiembla (en píxeles de pantalla) y da un tirón de zoom. */
  const sacude = (c, f, f0, a = 20, dura = 14, zoom = 0.05) => {
    const k = f - f0;
    if (f0 < 0 || k < 0 || k > dura) return c;
    const q = (a * (1 - k / dura) ** 2.4) / c.z;
    return {
      ...c,
      x: c.x + Math.sin(k * 0.95 + 0.9) * q,
      y: c.y + Math.cos(k * 1.12) * q,
      z: c.z * (1 + zoom * (1 - k / dura) ** 3),
      roll: c.roll + Math.sin(k * 0.8) * a * 0.03 * (1 - k / dura) ** 2,
    };
  };
  /** A ras de suelo: la línea del suelo `s` queda a `pie` píxeles del mundo del borde de abajo. */
  const ras = (c, s, pie = 12) => ({ ...c, y: s + pie - 540 / c.z + (c.y ?? 0) });
  Object.assign(U, { frente, rutaF, pulso, sacude, ras });
  const tiempo = (k) => {
    S.moodLight = true;
    S.forceWeather = k;
    S.wxAt = 0;
  };
  /** De noche pero con todos en pie: se les deja llegar de día y luego se para el reloj de la gente. */
  const deNoche = (s, { tod = 0.93, sim = 40, vista = [1900, 1300, 900, 60] } = {}) => {
    C.pon(s);
    S.setTime(0.35);
    C.vista(...vista);
    corre(sim, 1 / 15);
    K.setNight = () => {};
    K.setClock = () => {};
    S.setTime(tod);
    corre(1.5);
  };
  const lluevePolvo = (x, y, n, k = 'puff', a = 30, o = () => ({})) => {
    for (let i = 0; i < n; i++)
      P.spawn(k, x + (Math.random() - 0.5) * a * 2, y + (Math.random() - 0.5) * 8, o(i));
  };
  const estallido = (k, x, y, n, v, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        r = v * (0.3 + Math.random() * 0.7);
      P.spawn(k, x, y, { vx: Math.cos(a) * r, vy: Math.sin(a) * r - v * 0.3, ...o });
    }
  };
  U.estallido = estallido;
  const HEROES = ['h1', 'h144', 'h335', 'h381', 'h3661'];

  // 1. La herencia: de noche, lloviendo, desde fuera.
  T.ruinaFuera = {
    n: 200,
    pre() {
      tiempo('tormenta');
      C.pon(nueva());
      S.setTime(0.96);
      C.vista(1100, 620, 240, 120);
      corre(6);
      S.boltNext = 1e9;
      C.fachada(true);
    },
    cada(f) {
      C.fachada(true);
      S.boltNext = 1e9;
      if (f === 50) S.lightning(1);
    },
    cam: (f) =>
      LANZAMIENTO
        ? mano(
            ruta(f, [
              [0, { p: [70, 262, 430], m: [240, 160, -40], fov: 46, roll: -2 }],
              [200, { p: [110, 258, 350], m: [240, 172, -40], fov: 44, roll: -0.5 }, 'lin'],
            ]),
            f,
            0.8,
          )
        : frente(
            pulso(
              rutaF(f, [
                [0, { x: 292, y: 186, z: 2.95 }],
                [200, { x: 284, y: 196, z: 3.7 }, 'lin'],
              ]),
              f,
              0.8,
            ),
          ),
  };
  // 2. Por dentro: una sola persona, delante del fuego.
  T.ruinaDentro = {
    n: 230,
    pre() {
      siembra();
      tiempo('tormenta');
      const s = nueva();
      s.heroes = s.heroes.slice(0, 1);
      C.pon(s);
      S.setTime(0.93);
      const q = sala('salon');
      C.vista(560, 320, q.cx, q.cy);
      corre(14);
      S.boltNext = 1e9;
      this.id = 'h1';
      for (const a of [...K.actors.values()]) {
        if (a.hero.id !== this.id) {
          U.quita(a);
          continue;
        }
        U.planta(this.id, q.x + 104, { lane: 3, dir: 1 });
        a.mesh.visible = true;
      }
    },
    cada(f) {
      S.boltNext = 1e9;
      const a = A(this.id);
      if (a) {
        a.wait = 1e9;
        a.dir = 1;
      }
      if (f === 150) S.lightning(1);
    },
    cam: (f) => {
      const q = sala('salon');
      return frente(
        pulso(
          rutaF(f, [
            [0, { x: q.x + 118, y: q.s - 46, z: 6.4 }],
            [204, { x: q.x + 112, y: q.s - 38, z: 8.6 }, 'lin'],
          ]),
          f,
          0.6,
        ),
      );
    },
  };

  // 3. Crece a golpes: cada sala cae con la música. [salas, desde dónde]; el fotograma, según el compás de cada película.
  const LLEGAN = [
    [['t6', 't7'], 'sube'],
    [['t8'], 'sube'],
    [['t11'], 'fuera'],
    [['t12'], 'sube'],
    [['t4', 'r21'], 'sube'],
    [['r18', 'r14'], 'fuera'],
    [['r24'], 'sube'],
    [['r6', 't9'], 'fuera'],
    [['r13', 'r22'], 'sube'],
    [['r23'], 'sube'],
    [['r10', 't10', 'r15'], 'fuera'],
    [['r2', 'r12'], 'sube'],
    [['r9'], 'sube'],
    [['r4', 'r16', 'r20'], 'fuera'],
    [['t5', 't3'], 'sube'],
    [['t2', 'r17', 't1'], 'sube'],
    [['r5', 'r7', 'r8'], 'sube'],
    [['r3', 'r11', 'r19', 'roble'], 'sube'],
  ];
  const CUANDO = LANZAMIENTO
    ? [0, 12, 25, 37, 50, 62, 75, 87, 100, 109, 118, 125, 134, 143, 150, 159, 168, 175]
    : [0, 15, 30, 45, 60, 75, 90, 105, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210];
  const GOLPES = LLEGAN.map(([ids, de], i) => [CUANDO[i], ids, de]);
  const ULTIMO = CUANDO.at(-1);
  const estado = (base, ids, fin) => {
    const s = structuredClone(base),
      b = s.building;
    b.rooms = b.rooms.filter((r) => ids.has(r.id));
    const techo = (at) =>
      Math.max(
        -9,
        ...b.rooms
          .filter((r) => r.type !== 'torre' && (r.col + r.w === at || r.col === at))
          .map((r) => r.floor + r.h - 1),
      );
    const suelo = (at) =>
      Math.min(9, ...b.rooms.filter((r) => r.col + r.w === at || r.col === at).map((r) => r.floor));
    b.stairs = b.stairs.filter((k) => k.floor < techo(k.at) && k.floor >= suelo(k.at));
    b.dug = b.dug.filter((d) => {
      const [c, f] = d.split(',').map(Number);
      return b.rooms.some((r) => r.floor === f && c >= r.col && c < r.col + r.w);
    });
    if (!fin) {
      b.wing = ids.has('r5') ? b.wing : 0;
      delete s.palomar;
    }
    return s;
  };
  T.crece = {
    n: LANZAMIENTO ? 230 : 272,
    async pre() {
      const base = await grande();
      this.base = base;
      this.ids = new Set();
      this.caen = [];
      C.vista(1900, 1300, 700, 60);
      S.moodLight = true;
      const s = nueva();
      C.pon(s);
      S.setTime(0.93);
      corre(2);
      K.setNight = () => {};
      K.setClock = () => {};
    },
    cada(f) {
      const C0 = 8; // lo que tarda en caer
      for (const [L, ids, de] of GOLPES)
        if (f === Math.max(0, L - C0)) {
          for (const i of ids) this.ids.add(i);
          C.pon(estado(this.base, this.ids, ids.includes('roble')));
          S.setTime(0.93);
          S.palomar.group.visible = this.ids.has('roble');
          // Lo que acaba de llegar: las salas nuevas y lo que tengan encima.
          const qs = C.salas().filter((q) => ids.includes(q.id));
          const g = [];
          S.scene.updateMatrixWorld();
          S.scene.traverse((o) => {
            if (!o.isMesh || !o.material?.uniforms?.uOrigin) return;
            const e = o.geometry;
            if (!e.boundingSphere) e.computeBoundingSphere();
            const c = e.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
            const y = 300 - c.y;
            for (const q of qs)
              if (
                c.x > q.x - 10 &&
                c.x < q.x + q.w + 10 &&
                ((y > q.y - 9 && y < q.y + q.h + 7) ||
                  (de === 'sube' && y <= q.y && y > q.y - 90 && e.boundingSphere.radius < 420))
              ) {
                g.push(o);
                break;
              }
          });
          this.caen = this.caen.filter((c) => c.L > f);
          this.caen.push({ L, de, g, p0: g.map((o) => o.position.clone()), qs });
        }
      for (const c of this.caen) {
        const k = cl((f - (c.L - C0)) / C0),
          d = 1 - E.in3(k);
        c.g.forEach((o, i) => {
          o.position.copy(c.p0[i]);
          if (c.de === 'sube') o.position.y += d * 260;
          else o.position.z += d * 420;
        });
        if (f === c.L)
          for (const q of c.qs) {
            lluevePolvo(q.cx, q.s - 2, 22, 'puff', q.w / 2 + 10);
            lluevePolvo(q.cx, q.s - 4, 10, 'spark', q.w / 2, () => ({
              vy: -40 - Math.random() * 50,
            }));
          }
      }
      this.caen = this.caen.filter((c) => c.L >= f);
    },
    cam(f) {
      if (LANZAMIENTO) {
        let c = ruta(f, [
          [0, { p: [250, 190, 420], m: [330, 190, -40], fov: 50, roll: -2 }],
          [100, { p: [420, 110, 760], m: [450, 130, -40], fov: 50, roll: 1.5 }, 'io'],
          [178, { p: [760, 0, 1560], m: [760, 60, -40], fov: 50, roll: 0 }, 'io'],
          [230, { p: [752, 6, 1500], m: [752, 62, -40], fov: 50, roll: 0 }, 'lin'],
        ]);
        for (const [L] of GOLPES) if (f >= L) c = golpe(c, f, L, 2 + (c.p[2] / 1500) * 9, 9);
        return c;
      }
      let c = ruta(f, [
        [0, { p: [336, 196, 330], m: [336, 200, -40], fov: 50, roll: 0 }],
        [120, { p: [420, 120, 760], m: [420, 136, -40], fov: 50, roll: 0 }, 'io'],
        [212, { p: [752, 4, 1500], m: [752, 62, -40], fov: 50, roll: 0 }, 'io'],
        [270, { p: [752, 8, 1440], m: [752, 62, -40], fov: 50, roll: 0 }, 'lin'],
      ]);
      for (const [L] of GOLPES)
        if (f >= L)
          c = golpe(c, f, L, L === ULTIMO ? 9 : 1.2 + (c.p[2] / 1500) * 4.5, L === ULTIMO ? 16 : 9);
      return c;
    },
  };

  // 4. De la taberna entera al centro del salón, a reventar.
  const salonDentro = {
    n: 100,
    async pre() {
      const s = await grande();
      deNoche(s, { sim: 38, vista: [760, 460, 363, 202] });
    },
    cada(f) {
      if (f === 0 || f === 30 || f === 60) {
        const q = sala('salon');
        if (!f) {
          for (const a of K.actors.values())
            if (!a.gone && a.x > q.x && a.x < q.x + q.w && a.y <= q.s && a.y > q.y) {
              if (a.pose !== 'sit') a.cheer = K.now + 3;
            }
          S.cheer('barra', []);
          S.cheer('salon', []);
        }
        for (let i = 0; i < 26; i++)
          P.spawn('coin', q.x + 20 + Math.random() * (q.w - 40), q.s - 70 - Math.random() * 60);
      }
    },
    cam: (f) => {
      const q = sala('salon');
      return frente(
        sacude(
          pulso(
            rutaF(f, [
              [0, { x: q.cx, y: q.cy + 4, z: 4.9 }],
              [100, { x: q.cx + 10, y: q.cy + 16, z: 5.8 }, 'lin'],
            ]),
            f,
            0.5,
          ),
          f,
          0,
          12,
          10,
          0.05,
        ),
      );
    },
  };
  // (En el lanzamiento, desde la taberna entera de un latigazo.)
  const salonDesdeFuera = {
    n: 104,
    async pre() {
      const s = await grande();
      deNoche(s, { sim: 38 });
    },
    cada(f) {
      if (f === 14) C.vista(640, 380, 363, 202);
      if (f === 10) {
        const q = sala('salon');
        for (const a of K.actors.values())
          if (!a.gone && a.x > q.x && a.x < q.x + q.w && a.y <= q.s && a.y > q.y) {
            if (a.pose !== 'sit') a.cheer = K.now + 3;
          }
        S.cheer('barra', []);
        S.cheer('salon', []);
        for (let i = 0; i < 40; i++)
          P.spawn('coin', q.x + 20 + Math.random() * (q.w - 40), q.s - 70 - Math.random() * 60);
      }
    },
    cam: (f) => {
      const q = sala('salon'),
        A0 = { p: [752, 6, 1500], m: [752, 62, -40], fov: 50, roll: 0, cizalla: [0, 0] },
        L = (k) =>
          frente(
            sacude(
              pulso(
                rutaF(k, [
                  [16, { x: q.cx, y: q.cy + 4, z: 4.9 }],
                  [130, { x: q.cx + 14, y: q.cy + 22, z: 6.0 }, 'lin'],
                ]),
                k,
                0.6,
              ),
              k,
              16,
              14,
              10,
              0.06,
            ),
          );
      if (f >= 16) return L(f);
      const u = E.io3(f / 16),
        b = L(16),
        c = U.mezcla(A0, b, u);
      c.cizalla = [0, b.cizalla[1] * u];
      return c;
    },
  };
  T.salon = LANZAMIENTO ? salonDesdeFuera : salonDentro;

  // 5. Un solo plano a latigazos por las salas: en cada una, algo pasa con el golpe.
  const VISTA = [900, 520];
  const PARADA = {
    forja: [
      0,
      { x: -40 },
      (q) => {
        estallido('spark', q.x + 108, q.s - 26, 34, 90);
        estallido('ember', q.x + 226, q.s - 30, 16, 40);
      },
    ],
    cocina: [
      1,
      { x: 30 },
      (q) => {
        estallido('ember', q.cx + 48, q.s - 22, 30, 60);
        estallido('steam', q.cx + 48, q.s - 40, 12, 20);
      },
    ],
    alquimia: [
      0,
      { x: -10 },
      (q) => {
        estallido('bubble', q.cx - 40, q.s - 40, 24, 30);
        estallido('glint', q.cx + 6, q.s - 26, 10, 30);
      },
    ],
    armeria: [
      0,
      { x: -50 },
      (q) => {
        for (let i = 0; i < 26; i++)
          P.spawn('glint', q.x + 60 + Math.random() * 180, q.y + 12 + Math.random() * 60);
      },
    ],
    tesoro: [
      0,
      { x: -60 },
      (q) => {
        for (let i = 0; i < 60; i++)
          P.spawn('coin', q.x + 50 + Math.random() * 130, q.y + Math.random() * 40, {
            vy: 20 + Math.random() * 60,
          });
      },
    ],
    armas: [
      0,
      { x: -6 },
      (q) => {
        const x = q.cx - 6;
        estallido('spark', x, q.s - 18, 30, 80);
        estallido('star', x, q.s - 22, 5, 30);
      },
    ],
    capilla: [
      0,
      { x: -20 },
      (q) => {
        for (let i = 0; i < 24; i++)
          P.spawn('glint', q.x + 40 + Math.random() * 260, q.s - 14 - Math.random() * 50);
      },
    ],
    biblioteca: [
      0,
      { x: -50 },
      (q) => {
        estallido('glint', q.x + 122, q.s - 46, 12, 40);
      },
    ],
  };
  const PARADAS = (
    LANZAMIENTO
      ? ['forja', 'cocina', 'alquimia', 'armeria', 'tesoro', 'armas', 'capilla', 'biblioteca']
      : ['cocina', 'alquimia', 'armas', 'tesoro', 'capilla', 'biblioteca']
  ).map((t) => [t, ...PARADA[t]]);
  // Fotogramas en cada sala; dentro de ellos, cuándo se prepara la siguiente, cuándo salta la cámara y cuándo contesta el duelista.
  const [PASO, PREPARA, SALTA, RESPONDE] = LANZAMIENTO ? [25, 17, 18, 12] : [30, 20, 21, 15],
    FIN = PARADAS.length - 1;
  T.sprint = {
    n: LANZAMIENTO ? 208 : 210,
    async pre() {
      const s = await grande();
      deNoche(s, { sim: 40 });
      // Dos duelistas en la sala de armas; un herrero al yunque; la alquimista, a la cuba.
      const q = sala('armas');
      this.d = ['h144', 'h1'];
      const [a, b] = this.d;
      for (const i of this.d) {
        const z = A(i);
        if (z) {
          z.gone = false;
          K.standUp(z);
          z.path = [];
          z.goal = null;
          z.pose = 'stand';
          z.wait = 1e9;
        }
      }
      const pon = (id, x, floor, lane) => {
        const z = A(id);
        if (!z) return;
        K.put(z, { x, floor });
        z.lane = z.laneTo = lane ?? z.lane;
      };
      const fl = 0;
      pon(a, q.cx - 17, fl, 14);
      pon(b, q.cx + 6, fl, 14);
      const f1 = sala('forja');
      const her = [...K.actors.values()].filter((z) => z.hero.look.outfit === 'herrero');
      her.forEach((z, i) => {
        z.wait = 1e9;
        z.path = [];
        z.goal = null;
        K.put(z, { x: f1.x + 92 + i * 74, floor: -1 });
        z.pose = 'stand';
      });
      this.her = her.map((z) => z.hero.id);
      const al = sala('alquimia');
      [...K.actors.values()]
        .filter((z) => z.hero.look.outfit === 'alquimista')
        .forEach((z, i) => {
          z.wait = 1e9;
          z.path = [];
          z.goal = null;
          K.put(z, { x: al.cx - 6 + i * 44, floor: -2 });
          z.pose = 'stand';
        });
      const ca = sala('capilla');
      ['h335', 'h3754'].forEach((id, i) => {
        const z = A(id);
        if (!z) return;
        z.gone = false;
        K.standUp(z);
        z.path = [];
        z.goal = null;
        z.wait = 1e9;
        K.put(z, { x: ca.cx - 40 + i * 60, floor: 5 });
        z.pose = 'stand';
      });
    },
    cada(f) {
      const i = Math.min(FIN, Math.floor(f / PASO)),
        k = f - i * PASO,
        [t, n, , toca] = PARADAS[i],
        q = sala(t, n);
      if (k === PREPARA && i < FIN) {
        const r = sala(PARADAS[i + 1][0], PARADAS[i + 1][1]);
        C.vista(1700, 1100, (q.cx + r.cx) / 2, (q.cy + r.cy) / 2);
      }
      if (k === 0) {
        C.vista(...VISTA, q.cx, q.cy);
        P.list = [];
        toca(q);
      }
      if (t === 'forja' && k === 0) for (const id of this.her) K.strike(id, 1, 'maza');
      if (t === 'armas') {
        const [a, b] = this.d;
        if (k === 0) {
          K.strike(a, 1);
          K.flinch(b, 1);
        }
        if (k === RESPONDE) {
          K.strike(b, -1);
          K.flinch(a, -1);
          estallido('spark', q.cx - 8, q.s - 18, 24, 80);
        }
      }
    },
    cam(f) {
      const PP = PARADAS.map(([t, i, k]) => {
        const q = sala(t, i);
        return { x: q.cx + k.x, y: q.cy + (k.y ?? 0), z: k.z ?? 8.6 };
      });
      const i = Math.min(FIN, Math.floor(f / PASO)),
        k = f - i * PASO,
        a = PP[i],
        b = PP[Math.min(FIN, i + 1)],
        L = SALTA,
        s0 = i % 2 ? -1 : 1;
      const en = (c, u, s) => ({ ...DEF, ...c, x: c.x + u * 0.35 * s, z: c.z * (1 + 0.0035 * u) });
      if (k < L || i === FIN) return frente(sacude(en(a, k, s0), k, 0, 16, 9, 0.1));
      const u = E.io3((k - L) / (PASO - L)),
        c = mezF(en(a, k, s0), b, u);
      c.z = c.z / (1 + 1.1 * Math.sin(Math.PI * u));
      return frente(c);
    },
  };

  // 6. Nadie quiere hablar de lo que pasó allí: el salón vacío y uno solo junto al fuego.
  T.silencio = {
    n: 220,
    async pre() {
      siembra();
      const s = await grande();
      deNoche(s, { sim: 34, vista: [640, 360, 363, 202] });
      const q = sala('salon');
      const sent = [...K.actors.values()]
        .filter(
          (a) =>
            a.pose === 'sit' &&
            !a.gone &&
            a.x > q.x + 60 &&
            a.x < q.x + q.w - 40 &&
            a.y > q.s - 10 &&
            a.hero.look.outfit !== undefined,
        )
        .sort((a, b) => a.x - b.x);
      const solo = sent.filter((a) => !a.hero.visitor && a.x < q.x + 262).at(-1) ?? sent.at(-1);
      this.x = solo.x;
      // En su sitio se sienta una de las nuestras.
      const ella = A('h3661') ?? solo;
      if (ella !== solo) {
        const { x, y, floor, lane, seat, dir, home } = solo;
        U.quita(solo);
        ella.gone = false;
        ella.path = [];
        ella.goal = null;
        ella.climb = null;
        Object.assign(ella, {
          x,
          y,
          floor,
          lane,
          laneTo: undefined,
          seat,
          dir,
          home,
          pose: 'sit',
          wait: 1e9,
          sat: 5,
        });
        ella.mesh.visible = true;
      }
      for (const a of [...K.actors.values()]) if (a !== ella) U.quita(a);
      for (const r of C.salas()) C.atenua(r.id, 0.03, 0.05);
      C.atenua('t7', 0.07, 0.75);
    },
    cam(f) {
      if (LANZAMIENTO) {
        const q = sala('salon');
        return mano(
          ruta(f, [
            [
              0,
              {
                p: [this.x - 66, q.s - 24, 104],
                m: [this.x + 24, q.s - 38, -30],
                fov: 46,
                roll: 0,
              },
            ],
            [
              220,
              { p: [this.x - 48, q.s - 22, 78], m: [this.x + 22, q.s - 34, -30], fov: 45, roll: 0 },
              'lin',
            ],
          ]),
          f,
          0.3,
        );
      }
      const q = sala('salon');
      return frente(
        pulso(
          ras(
            rutaF(f, [
              [0, { x: this.x + 30, y: 0, z: 6.4 }],
              [200, { x: this.x + 24, y: 0, z: 8.6 }, 'lin'],
            ]),
            q.s,
            20,
          ),
          f,
          0.4,
        ),
      );
    },
  };

  // 7. Una fila de antorchas por el camino.
  const banda = (n) => (Q) => {
    const b = Q.bandits,
      m = b.length;
    for (let k = 0; k < n; k++) {
      const c = structuredClone(b[1 + (k % (m - 1))]);
      c.id = 'b' + (m + k);
      delete c.leader;
      b.push(c);
    }
  };
  T.antorchas = {
    n: 230,
    async pre() {
      const s = await grande();
      tiempo('tormenta');
      C.pon(s);
      S.setTime(0.97);
      C.vista(1500, 760, 60, 130);
      corre(5);
      S.boltNext = 1e9;
      C.asalto(s, 'm1', {
        fuerza: 700,
        retoca: (Q) => {
          Q.arrive = 40;
          banda(9)(Q);
        },
      });
      corre(2);
      const R = S.raid;
      const ids = [...R.slot.keys()].filter((i) => /^b\d/.test(i));
      R.torches = ids.filter((_, i) => i % 4 === 1);
      ids.forEach((id, k) => {
        K.warp(id, { x: -44 - k * 17 - (k % 3) * 3, floor: 0 });
        const a = A(id);
        a.path = [{ x: 40 - k * 17, floor: 0 }];
        a.goal = { place: { x: 40 - k * 17, floor: 0 }, pose: 'stand' };
        a.pose = 'walk';
        a.run = 0.62;
      });
      this.ids = ids;
      C.fachada(true);
      C.sobre = (g) => S.raid?.draw(g, S.camera.px, S.camera.py);
    },
    cada(f) {
      C.fachada(true);
      S.boltNext = 1e9;
      if (f === 100) S.lightning(1);
    },
    cam: (f) =>
      mano(
        ruta(f, [
          [0, { p: [-214, 284, 118], m: [10, 214, -60], fov: 58, roll: -5 }],
          [230, { p: [-168, 287, 96], m: [28, 214, -60], fov: 56, roll: -1 }, 'lin'],
        ]),
        f,
        0.9,
      ),
  };

  // La horda llega: en fila hacia la taberna… y, con el rayo, ya en la puerta.
  T.horda1 = {
    ...T.antorchas,
    n: 104,
    cada() {
      C.fachada(true);
      S.boltNext = 1e9;
    },
    cam: (f) =>
      LANZAMIENTO
        ? mano(
            ruta(f, [
              [0, { p: [-134, 289, 48], m: [-10, 248, -34], fov: 57, roll: -5 }],
              [104, { p: [-108, 290, 42], m: [6, 246, -34], fov: 55, roll: -2 }, 'lin'],
            ]),
            f,
            0.9,
          )
        : frente(
            pulso(
              rutaF(f, [
                [0, { x: -112, y: 238, z: 5.0 }],
                [104, { x: -78, y: 244, z: 5.7 }, 'lin'],
              ]),
              f,
              0.9,
            ),
          ),
  };
  T.horda3 = {
    ...T.antorchas,
    n: 104,
    async pre() {
      await T.antorchas.pre.call(this);
      corre(1.6);
    },
    cada(f) {
      C.fachada(true);
      S.boltNext = 1e9;
      if (f === 0) S.lightning(1);
    },
    cam: (f) =>
      LANZAMIENTO
        ? mano(
            ruta(f, [
              [0, { p: [-62, 291, 60], m: [-20, 252, -40], fov: 54, roll: 5 }],
              [104, { p: [-46, 291, 50], m: [-8, 252, -40], fov: 52, roll: 2 }, 'lin'],
            ]),
            f,
            0.9,
          )
        : frente(
            pulso(
              rutaF(f, [
                [0, { x: -8, y: 246, z: 7.0 }],
                [104, { x: -10, y: 254, z: 8.6 }, 'lin'],
              ]),
              f,
              0.9,
            ),
          ),
  };
  // 8. La pelea en casa. Se juega entera una vez y cada toma coge su trozo.
  const FRENTE = ['h1', 'h144', 'h3661']; // los de los legendarios, en primera línea y a nuestras órdenes
  /** Fuera de escena (él y su dibujo). */
  const quita = (a) => {
    K.hide?.(a);
    a.gone = true;
    const m = a.mesh ?? a.body ?? a.sprite;
    if (m) m.visible = false;
  };
  U.quita = quita;
  const planta = (id, x, o = {}) => {
    const a = A(id);
    if (!a) return;
    a.gone = false;
    if (a.pose === 'sit' || a.pose === 'bed') K.standUp(a);
    a.path = [];
    a.goal = null;
    a.climb = null;
    a.gesto = undefined;
    a.wait = 1e9;
    K.put(a, { x, floor: 0 });
    a.pose = 'stand';
    a.lane = a.laneTo = o.lane ?? 2;
    a.dir = o.dir ?? -1;
  };
  U.planta = planta;
  /** Cuándo llega la bola de fuego número `n` (la que se está cargando ya lo dice), o nada. */
  const bolaN = (n) => {
    const L = (C.run.plan?.().log ?? C.run.log ?? []).filter(
      (e) => e.kind === 'carga' && e.skill === 'bola' && !/^b/.test(e.from),
    );
    return L[n] ? L[n].t + L[n].warn : null;
  };
  U.bolaN = bolaN;
  const asaltoSalon = async (hasta, luz = 0.1, { frente = [366, 379, 392], semilla = 11 } = {}) => {
    siembra(semilla);
    const s = await grande();
    C.pon(s);
    S.setTime(0.3);
    const q = sala('salon');
    C.vista(640, 340, q.cx - 20, q.cy);
    corre(35);
    for (const id of HEROES) {
      const z = A(id);
      if (z) {
        z.gone = false;
        K.standUp(z);
        z.path = [];
        z.goal = null;
      }
    }
    HEROES.forEach((id, i) => {
      const z = A(id);
      if (z) K.put(z, { x: q.cx + 20 + i * 24, floor: 0 });
    });
    const donde = {};
    for (const h of s.heroes) {
      const w = K.where(h.id);
      if (w && w.floor === 0 && w.x > q.x && w.x < q.x + q.w) donde[h.id] = w.x;
    }
    for (const h of s.heroes) if (HEROES.includes(h.id)) h.status = 'ok';
    const r = C.asalto(s, 'a3', {
      fuerza: 700,
      retoca: (Q) => {
        Q.door = 1.2;
        Q.arrive = 1.5;
        Q.route = Q.route.slice(0, 2);
        banda(7)(Q);
        const d = Q.defenders.filter((x) => donde[x.id] !== undefined && !FRENTE.includes(x.id));
        d.sort((x, y) => (HEROES.includes(y.id) ? 1 : 0) - (HEROES.includes(x.id) ? 1 : 0));
        Q.defenders = d.slice(0, 10);
        for (const x of Q.defenders) {
          x.wake = 999;
          x.at = 't7';
        }
        U.def = Q.defenders.map((x) => x.id);
      },
    });
    C.atenua('t7', luz, 0.8);
    let i = 0;
    // Solo pelean los que pelean: los demás, fuera de plano.
    for (const a of K.actors.values()) {
      const id = a.hero.id;
      if (/^b\d/.test(id) || U.def.includes(id) || FRENTE.includes(id)) continue;
      quita(a);
    }
    FRENTE.forEach((id, k) => planta(id, frente[k], { lane: 2 - (k % 2) }));
    siembra(semilla + 1);
    while (i++ < 4000) {
      C.paso(1 / 30);
      const R = S.raid;
      if (R && !R.menos) {
        R.torches = R.torches.filter((_, j) => j % 3 === 0);
        R.menos = 1;
      }
      for (const id of FRENTE) K.guardUp(id, -1, 0.4);
      if (R && (typeof hasta === 'function' ? hasta(R.t) : R.t >= hasta)) break;
    }
    return r;
  };
  U.asaltoSalon = asaltoSalon;
  /** Cuerpo a cuerpo a compás: cada `cada` fotogramas uno de los nuestros pega y uno de ellos lo encaja. */
  let golpeF = -1;
  const melee = (f, { paso = 25, desde = 0, cae = [] } = {}) => {
    for (const id of FRENTE) K.guardUp(id, -1, 0.4);
    const k = (f - desde) / paso;
    if (k < 0 || Math.abs(k - Math.round(k)) * paso > 0.49) return;
    const i = Math.round(k),
      id = FRENTE[i % FRENTE.length],
      a = A(id);
    if (!a || a.gone) return;
    K.strike(id, -1, ['tajo', 'estocada', 'maza'][i % 3]);
    const b = 'b' + (i % 4),
      z = A(b);
    if (!z || z.gone) return;
    if (cae.includes(i)) K.knock(b, -1);
    else K.flinch(b, -1);
    estallido('spark', (a.x + z.x) / 2, z.y - 16, 20, 90);
    if (i % 2) estallido('star', (a.x + z.x) / 2, z.y - 18, 3, 40);
  };
  U.melee = melee;
  /** Toma del asalto a partir de su segundo `t0`: cámara y velocidad según el segundo en que va. */
  const enAsalto = (
    t0,
    n,
    cam,
    { vel = () => 1, pre, cada, luz, bola, antes = 0.6, semilla, pista } = {},
  ) => {
    let T0 = 0;
    const t = () => (S.raid?.t ?? 99) - T0; // (con `bola`, los segundos cuentan desde que esa revienta)
    return {
      n,
      dt: (f) => (pista ? Math.max(0, pista(f) - t()) : vel(t()) / 60),
      async pre() {
        T0 = 0;
        golpeF = -1;
        await asaltoSalon(
          bola === undefined
            ? t0
            : (now) => {
                const b = bolaN(bola);
                return b !== null && now >= b - antes;
              },
          luz,
          { semilla },
        );
        if (bola !== undefined) T0 = bolaN(bola);
        this.T0 = T0;
        if (pista) S.raid.impact.step = (d) => d;
        pre?.();
      },
      cada(f) {
        cada?.(f, t());
      },
      cam: (f) => cam(f, sala('salon'), t()),
    };
  };
  /** Tramos por segundo del asalto: [[t, valor], …] con paso suave. */
  const tr = (t, k) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t <= k[i][0]) {
        const u = E.io((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
        return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u;
      }
    return k.at(-1)[1];
  };
  U.tr = tr;
  /** Lo mismo, a tramos rectos (reloj de un plano: fotograma → segundo). */
  const tr2 = (f, k) => {
    for (let i = 1; i < k.length; i++)
      if (f <= k[i][0])
        return (
          k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ((f - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))
        );
    return k.at(-1)[1] + (f - k.at(-1)[0]) / 60;
  };
  // fotograma en que llegó el golpe (para temblar)
  const alLlegar = (T0) => ({
    cada: (f, t) => {
      if (f === 0) golpeF = -1;
      if (golpeF < 0 && t >= T0) golpeF = f;
    },
  });

  let xc = null;
  const cabeza = () => {
    const v = [];
    for (const [id, a] of K.actors) if (/^b\d/.test(id) && !a.gone) v.push(a.x);
    v.sort((a, b) => b - a);
    return v[2] ?? v[0] ?? 200;
  };
  U.cabeza = cabeza;
  // La puerta aguanta… dos golpes. Al tercero, no.
  T.puerta = {
    n: 160,
    dt: (f) => (f < 50 ? 0.0074 : f < 70 ? 1 / 60 : 0.66 / 60),
    async pre() {
      await asaltoSalon(2.7, 1);
      this.tor = S.raid.torches;
      S.raid.torches = [];
      const q = sala('recibidor');
      C.vista(520, 320, q.cx, q.cy + 30);
      C.atenua('t6', 0.13);
      golpeF = -1;
    },
    cada(f) {
      const q = sala('recibidor'),
        z = { z: -26 };
      if (f === 0 || f === 25) {
        estallido('dust', q.x + 5, q.s - 26, 16, 34, z);
        estallido('puff', q.x + 5, q.s - 40, 6, 16, z);
        for (let i = 0; i < 18; i++)
          P.spawn('dust', q.x + 6 + Math.random() * 60, q.y + 104 + Math.random() * 10, {
            vy: 20 + Math.random() * 30,
            z: -10 - Math.random() * 40,
          });
      }
      if (f === 50) {
        golpeF = f;
        S.raid.torches = this.tor;
        {
          const r = S.raid,
            L = r.lights.bind(r);
          r.lights = () => L().map((l, i) => ({ ...l, power: i < 2 ? 0.34 : 0.1 }));
          const n = K.near.bind(K);
          K.near = (x, fl, d) => n(x, fl, d) ?? (Math.abs(x - q.x) < 24 ? x - 2 : null);
        }
        for (let i = 0; i < 90 && cabeza() < 15; i++) C.paso(1 / 60);
        S.swingDoors(1);
        for (let i = 0; i < 40; i++)
          P.spawn(i % 4 ? 'spark' : 'ember', q.x + 8, q.s - 6 - Math.random() * 46, {
            vx: 120 + Math.random() * 260,
            vy: -90 + Math.random() * 110,
            z: -14 - Math.random() * 28,
          });
        for (let i = 0; i < 40; i++)
          P.spawn(
            i % 2 ? 'dust' : 'puff',
            q.x + 8 + Math.random() * 10,
            q.s - 4 - Math.random() * 48,
            {
              vx: 30 + Math.random() * 130,
              vy: -30 + Math.random() * 40,
              z: -12 - Math.random() * 34,
            },
          );
      }
    },
    cam(f) {
      const q = sala('recibidor');
      let c = mano(
        ruta(f, [
          [0, { p: [q.x + 86, q.s - 17, 5], m: [q.x + 3, q.s - 28, -46], fov: 40, roll: 6 }],
          [
            49,
            { p: [q.x + 76, q.s - 17, 4], m: [q.x + 3, q.s - 28, -45], fov: 37, roll: 4 },
            'lin',
          ],
          [
            60,
            { p: [q.x + 102, q.s - 15, 5], m: [q.x + 8, q.s - 27, -54], fov: 46, roll: -3 },
            'out5',
          ],
          [
            130,
            { p: [q.x + 112, q.s - 14, 9], m: [q.x + 26, q.s - 25, -52], fov: 50, roll: -6 },
            'lin',
          ],
        ]),
        f,
        1.1,
      );
      c = golpe(c, f, 0, 4, 12);
      c = golpe(c, f, 25, 5, 12);
      if (golpeF >= 0) c = golpe(c, f, golpeF, 11, 26);
      return c;
    },
  };
  const guardia = () => {
    for (const id of FRENTE) K.guardUp(id, -1, 0.4);
  };
  const vuelan = (T0, ids) => {
    let ya = false;
    return (f, t) => {
      if (f === 0) ya = false;
      if (!ya && t >= T0) {
        ya = true;
        for (const i of ids) K.knock('b' + i, -1);
      }
    };
  };
  // La horda, corriendo hacia la cámara, que recula delante de ella.
  T.carga = enAsalto(
    5.55,
    110,
    (f, q) => {
      const k = f / 110;
      return frente(
        pulso(ras({ ...DEF, x: xc + 10 - k * 10, y: 0, z: 7.0 + k * 1.4 }, q.s, 11), f, 2.2),
      );
    },
    {
      vel: (t) => (t > 6.3 ? 0.75 : 0.95),
      pre: () => {
        xc = cabeza();
      },
      cada: () => {
        xc += (cabeza() - xc) * 0.12;
      },
    },
  );
  // La línea: los héroes, esperando, y la luz de las antorchas que les llega.
  T.linea = enAsalto(
    5.9,
    130,
    LANZAMIENTO
      ? (f, q) =>
          mano(
            ruta(f, [
              [0, { p: [q.x + 150, q.s - 7, 34], m: [q.x + 206, q.s - 25, -4], fov: 46, roll: -5 }],
              [
                130,
                { p: [q.x + 160, q.s - 8, 28], m: [q.x + 206, q.s - 25, -4], fov: 43, roll: -1 },
                'lin',
              ],
            ]),
            f,
            0.5,
          )
      : (f, q) =>
          frente(
            pulso(
              ras(
                rutaF(f, [
                  [0, { x: q.x + 206, y: 0, z: 9.6 }],
                  [126, { x: q.x + 200, y: 0, z: 12.4 }, 'lin'],
                ]),
                q.s,
                9,
              ),
              f,
              0.6,
            ),
          ),
    { cada: guardia, vel: () => 0.75, luz: 0.22 },
  );
  // La descarga: todo sale a la vez.
  T.rayos = enAsalto(
    8.2,
    110,
    LANZAMIENTO
      ? (f, q) => {
          const c = mano(
            ruta(f, [
              [
                0,
                { p: [q.x + 300, q.s - 34, 40], m: [q.x + 170, q.s - 22, -20], fov: 56, roll: 7 },
              ],
              [
                110,
                { p: [q.x + 246, q.s - 22, 30], m: [q.x + 150, q.s - 25, -20], fov: 60, roll: -2 },
                'io',
              ],
            ]),
            f,
            1.4,
          );
          return golpeF >= 0 ? golpe(c, f, golpeF, 5, 16) : c;
        }
      : (f, q) =>
          frente(
            sacude(
              pulso(
                ras(
                  rutaF(f, [
                    [0, { x: q.x + 212, y: 0, z: 6.4 }],
                    [88, { x: q.x + 184, y: 0, z: 7.8 }, 'io'],
                  ]),
                  q.s,
                  12,
                ),
                f,
                1.6,
              ),
              f,
              golpeF,
              26,
              16,
              0.07,
            ),
          ),
    {
      vel: (t) => (t < 8.44 ? 1 : 0.6),
      cada: (f, t) => {
        alLlegar(8.43).cada(f, t);
        melee(f, { desde: 25 });
      },
    },
  );
  // Cuerpo a cuerpo, a un palmo: desde el lado de ellos.
  T.melee = enAsalto(
    11.6,
    110,
    (f, q) => {
      let c = pulso(
        ras(
          rutaF(f, [
            [0, { x: q.x + 194, y: 0, z: 8.6 }],
            [80, { x: q.x + 186, y: 0, z: 10 }, 'lin'],
          ]),
          q.s,
          10,
        ),
        f,
        1.6,
      );
      for (const g of [0, 25, 50, 75]) c = sacude(c, f, g, 26, 12, 0.07);
      return frente(c);
    },
    { vel: () => 0.8, cada: (f) => melee(f, { cae: [2] }) },
  );
  T.melee2 = enAsalto(
    14.2,
    110,
    (f, q) => {
      let c = mano(
        ruta(f, [
          [0, { p: [q.x + 186, q.s - 30, 74], m: [q.x + 184, q.s - 26, -10], fov: 48, roll: 6 }],
          [
            110,
            { p: [q.x + 178, q.s - 16, 44], m: [q.x + 184, q.s - 24, -10], fov: 52, roll: -4 },
            'io',
          ],
        ]),
        f,
        1.4,
      );
      for (const g of [0, 25, 50, 75, 100]) c = golpe(c, f, g, 4, 12);
      return c;
    },
    { vel: () => 0.8, cada: (f) => melee(f, { cae: [1, 3] }) },
  );
  // El escudo para el barrido: la cúpula entera.
  T.escudo = enAsalto(
    12.95,
    110,
    LANZAMIENTO
      ? (f, q) => {
          const c = mano(
            ruta(f, [
              [
                0,
                { p: [q.x + 220, q.s - 30, 112], m: [q.x + 250, q.s - 38, -28], fov: 52, roll: -6 },
              ],
              [
                110,
                { p: [q.x + 232, q.s - 22, 84], m: [q.x + 240, q.s - 34, -28], fov: 54, roll: 3 },
                'io',
              ],
            ]),
            f,
            1.6,
          );
          return golpeF >= 0 ? golpe(c, f, golpeF, 8, 18) : c;
        }
      : (f, q) =>
          frente(
            sacude(
              pulso(
                ras(
                  rutaF(f, [
                    [0, { x: q.x + 232, y: 0, z: 6.2 }],
                    [80, { x: q.x + 234, y: 0, z: 7.2 }, 'io'],
                  ]),
                  q.s,
                  12,
                ),
                f,
                1.4,
              ),
              f,
              golpeF,
              34,
              18,
              0.1,
            ),
          ),
    {
      vel: (t) => (t > 13.28 && t < 13.8 ? 0.5 : 1),
      cada: (f, t) => {
        alLlegar(13.28).cada(f, t);
        melee(f, { paso: 50 });
      },
    },
  );
  // La bola de fuego: la cámara va con ella hasta que revienta.
  const v1 = vuelan(0.02, [0, 1, 2, 3, 5]);
  T.bola = enAsalto(
    0,
    120,
    (f, q, t) => {
      const x = t < -0.32 ? 436 : t < 0 ? 436 - 293 * (t + 0.32) : 342,
        k = cl((t + 0.32) / 0.32);
      const c = mano(
        {
          p: [x + 44 - k * 16, q.s - 20, 36],
          m: [x - 12, q.s - 28, -22],
          fov: 56 + k * 8,
          roll: -8 + k * 12,
        },
        f,
        1.1,
      );
      return golpeF >= 0 ? golpe(c, f, golpeF, 13, 28) : c;
    },
    {
      bola: 0,
      antes: 0.6,
      pista: (f) =>
        tr2(f, [
          [0, -0.58],
          [10, -0.34],
          [50, 0],
          [57, 0.04],
          [90, 0.36],
        ]),
      cada: (f, t) => {
        alLlegar(0).cada(f, t);
        v1(f, t);
        guardia();
      },
    },
  );
  // La segunda viene de cara.
  const v2 = vuelan(0.02, [0, 1, 2, 4, 6]);
  T.remate = enAsalto(
    0,
    130,
    LANZAMIENTO
      ? (f, q, t) => {
          const k = cl((t + 0.4) / 0.4);
          const c = mano(
            {
              p: [326 - k * 18, q.s - 13, 40],
              m: [392 - k * 38, q.s - 28, -20],
              fov: 56 + k * 6,
              roll: 7 - k * 12,
            },
            f,
            1.4,
          );
          return golpeF >= 0 ? golpe(c, f, golpeF, 14, 30) : c;
        }
      : (f, q, t) => {
          const x = t < -0.32 ? 436 : t < 0 ? 436 - 293 * (t + 0.32) : 342,
            k = cl((t + 0.36) / 0.36);
          return frente(
            sacude(
              pulso(ras({ ...DEF, x: x - 14, y: 0, z: 7.4 + k * 1.0 }, q.s, 11), f, 1.4),
              f,
              golpeF,
              60,
              26,
              0.14,
            ),
          );
        },
    {
      bola: 1,
      antes: 0.45,
      pista: (f) =>
        tr2(f, [
          [0, -0.36],
          [25, 0],
          [31, 0.04],
          [60, 0.34],
        ]),
      cada: (f, t) => {
        alLlegar(0).cada(f, t);
        v2(f, t);
        guardia();
      },
    },
  );
  // La tercera, de frente y con todo.
  const v3 = vuelan(0.02, [2, 3, 5, 7, 8]);
  T.ultima = enAsalto(
    0,
    120,
    (f, q) => {
      const c = mano(
        ruta(f, [
          [0, { p: [q.cx + 6, q.s - 26, 84], m: [q.cx - 4, q.s - 30, -28], fov: 54, roll: -6 }],
          [
            80,
            { p: [q.cx - 20, q.s - 19, 50], m: [q.cx - 12, q.s - 28, -28], fov: 56, roll: 5 },
            'io',
          ],
        ]),
        f,
        1.3,
      );
      return golpeF >= 0 ? golpe(c, f, golpeF, 13, 28) : c;
    },
    {
      bola: 2,
      antes: 0.4,
      pista: (f) =>
        tr2(f, [
          [0, -0.33],
          [25, 0],
          [31, 0.05],
          [90, 0.85],
        ]),
      cada: (f, t) => {
        alLlegar(0).cada(f, t);
        v3(f, t);
        melee(f, {});
      },
    },
  );

  // 8b. Al alba, los cinco se van por el camino.
  T.alba = {
    n: 120,
    dt: 0.95 / 60,
    async pre() {
      siembra();
      if (!LANZAMIENTO) tiempo('despejado');
      const s = await grande();
      C.pon(s);
      S.moodLight = true;
      S.setTime(0.35);
      C.vista(1500, 760, 60, 130);
      corre(30, 1 / 12);
      S.boltNext = 1e9;
      K.setNight = () => {};
      K.setClock = () => {};
      S.setTime(0.72);
      corre(1);
      this.x = {};
      HEROES.forEach((id, i) => {
        const a = A(id);
        if (!a) return;
        planta(id, 0, { lane: [9, 14, 5, 17, 11][i], dir: -1 });
        const x = -78 + [0, 15, 27, 41, 56][i];
        K.put(a, { x, floor: 0 });
        a.lane = a.laneTo = [9, 14, 5, 17, 11][i];
        this.x[id] = x;
        a.pose = 'walk';
        a.dir = -1;
        a.wait = 0;
        a.path = [{ x: x - 200, floor: 0 }];
        a.goal = { place: { x: x - 200, floor: 0 }, pose: 'stand' };
        a.run = 0.62;
      });
      for (const a of [...K.actors.values()])
        if (!HEROES.includes(a.hero.id) && a.x < 30) U.quita(a);
      C.fachada(true);
    },
    cada() {
      C.fachada(true);
      S.boltNext = 1e9;
    },
    cam(f) {
      if (LANZAMIENTO) {
        const x = A('h1')?.x ?? -90,
          k = f / 120;
        return mano(
          {
            p: [x - 44 - k * 4, 289, 37 + k * 5],
            m: [x + 15, 263 - k * 2, -14],
            fov: 56,
            roll: -6 + k * 6,
          },
          f,
          1.0,
        );
      }
      const x = A('h1')?.x ?? -90,
        k = f / 104;
      return frente(pulso({ ...DEF, x: x + 22 - k * 8, y: 250 + k * 4, z: 6.6 + k * 0.7 }, f, 0.8));
    },
  };

  // 9. El gato viene con la casa.
  T.gato = {
    n: 150,
    async pre() {
      siembra();
      const s = nueva();
      s.heroes = s.heroes.slice(0, 1);
      C.pon(s);
      S.setTime(0.95);
      const q = sala('salon');
      C.vista(560, 320, q.cx, q.cy);
      corre(3);
      for (const a of [...K.actors.values()]) U.quita(a);
      const g = S.pets.pets.get('gato');
      this.g = g;
      g.x = S.pets.home + 15;
      g.dir = -1;
      g.state = 'sleep';
      g.timer = 1e9;
      for (const r of C.salas()) C.atenua(r.id, 0.05, 0.4);
      C.atenua(q.id, 0.12, 0.85);
    },
    cada(f) {
      const g = this.g;
      if (f < 62) {
        g.state = 'sleep';
        g.timer = 1e9;
      }
      if (f === 62) {
        S.pets.touch('gato');
        g.dir = -1;
      }
    },
    cam(f) {
      if (LANZAMIENTO) {
        const g = this.g,
          x = g.x,
          z = -g.z;
        return mano(
          ruta(f, [
            [0, { p: [x - 26, 300 - 12, 40], m: [x - 7, 300 - 11, z], fov: 36, roll: -1 }],
            [150, { p: [x - 20, 300 - 11, 28], m: [x - 6, 300 - 11, z], fov: 34, roll: 0 }, 'lin'],
          ]),
          f,
          0.15,
        );
      }
      const x = this.g.x;
      return frente(
        pulso(
          rutaF(f, [
            [0, { x: x - 34, y: 277, z: 12.5 }],
            [130, { x: x - 28, y: 279, z: 14.5 }, 'lin'],
          ]),
          f,
          0.3,
        ),
      );
    },
  };
  // Solo lo que entra en el montaje (con un poco de margen).
  for (const [k, n] of Object.entries({
    ruinaDentro: 204,
    antorchas: 204,
    linea: 126,
    puerta: 130,
    alba: 104,
    carga: 96,
    rayos: 88,
    escudo: 80,
    melee2: 80,
    bola: 80,
    melee: 80,
    remate: 54,
    ultima: 80,
    gato: 130,
  }))
    T[k].n = n;
})();
