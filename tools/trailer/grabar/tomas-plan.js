// Las tomas de la segunda ronda (las direcciones del plan de tráilers), todas de frente: de momento, fotos fijas.
// `v: 1` = en vertical (reels). Se inyecta detrás de tomas.js.
(() => {
  const T = window.__tomas,
    C = window.__cine,
    S = C.S,
    U = window.__U,
    K = S.crowd;
  const { frente, sala, corre, siembra, nueva, grande, planta, quita, A } = U;
  const DEF = { d: 240, roll: 0, lift: 30 };
  const cam = (x, y, z) => () => frente({ ...DEF, x, y, z });
  const pie = (x, s, z, p = 14, alto = 1080) => frente({ ...DEF, x, z, y: s + p - alto / 2 / z });
  const tiempo = (k) => {
    S.moodLight = true;
    S.forceWeather = k;
    S.wxAt = 0;
  };
  const solos = (ids) => {
    for (const a of [...K.actors.values()]) if (!ids.includes(a.hero.id)) quita(a);
  };
  const sienta = (id, x, dir, floor = 0) => {
    const a = A(id),
      s = K.S.seats
        .filter((q) => q.floor === floor)
        .sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
    if (!a) return;
    a.gone = false;
    if (a.pose === 'sit' || a.pose === 'bed') K.standUp(a);
    K.put(a, { x: s.x, floor });
    Object.assign(a, {
      path: [],
      climb: null,
      goal: { place: { x: s.x, floor }, pose: 'sit' },
      seat: s,
      pose: 'sit',
      sat: 5,
      wait: 1e9,
      dir,
    });
    a.mesh.visible = true;
  };
  const noche = async (s, tod = 0.93, sim = 20, vista) => {
    C.pon(s);
    S.setTime(0.35);
    const q = sala('salon');
    C.vista(...(vista ?? [760, 460, q.cx, q.cy]));
    corre(sim, 1 / 15);
    K.setNight = () => {};
    K.setClock = () => {};
    S.setTime(tod);
    corre(1.5);
  };
  const MESA = [
    [272.8, 1],
    [308.8, -1],
    [340, 1],
    [376, -1],
    [409.6, -1],
  ];
  const mesa = async (ids, tod, wx) => {
    siembra();
    if (wx) tiempo(wx);
    await noche(await grande(), tod);
    ids.forEach((id, i) => {
      if (id) sienta(id, ...MESA[i]);
    });
    solos(ids);
    for (const r of C.salas()) C.atenua(r.id, 0.12, 0.3);
    C.atenua('t7', 0.4, 0.95);
    corre(0.6);
    S.boltNext = 1e9;
  };
  const CINCO = ['h1', 'h144', 'h3661', 'h335', 'h381'],
    CUATRO = ['h1', 'h144', null, 'h335', 'h381'];
  const casita = async (tod = 0.93, wx) => {
    siembra();
    if (wx) tiempo(wx);
    const s = nueva();
    const b = await grande();
    const ella = structuredClone(b.heroes.find((h) => h.id === 'h3661'));
    s.heroes = s.heroes.slice(0, 1);
    s.heroes.push(ella);
    await noche(s, tod, 6);
    S.boltNext = 1e9;
  };
  Object.assign(T, {
    mesa5: { n: 2, pre: () => mesa(CINCO, 0.8), cam: () => pie(341, 300, 8.6) },
    mesa4: { n: 2, pre: () => mesa(CUATRO, 0.93, 'tormenta'), cam: () => pie(341, 300, 8.6) },
    mesaalba: {
      n: 2,
      async pre() {
        await mesa(CUATRO, 0.04);
        solos([]);
      },
      cam: () => pie(341, 300, 9.6),
    },
    gatopuerta: {
      n: 2,
      async pre() {
        siembra();
        await noche(await grande(), 0.06, 4);
        solos([]);
        const g = S.pets.pets.get('gato');
        g.x = 62;
        g.floor = 0;
        g.state = 'sit';
        g.timer = 1e9;
        g.dir = -1;
        C.vista(500, 400, 71, 202);
        corre(0.3);
        this.g = g;
        for (const r of C.salas()) C.atenua(r.id, 0.35, 0.8);
        C.atenua('t6', 0.8, 1);
      },
      cada() {
        const g = this.g;
        g.x = 58;
        g.z = 1;
        g.floor = 0;
        g.state = 'sit';
        g.dir = -1;
        g.timer = 1e9;
      },
      cam: () => pie(62, 300, 9.6),
    },
    enfermeria: {
      n: 2,
      async pre() {
        siembra();
        const s = await grande();
        for (const h of s.heroes) if (['h1', 'h144', 'h3661'].includes(h.id)) h.status = 'herido';
        const q0 = [900, 500, 780, -270];
        await noche(s, 0.93, 30, q0);
      },
      cam: () => {
        const q = C.salas().find((r) => r.id === 't3');
        return pie(q.x + q.w / 2, q.y + q.h, 6.4, 10);
      },
    },
    abierto: {
      n: 2,
      async pre() {
        siembra();
        tiempo('despejado');
        const s = await grande();
        C.pon(s);
        S.moodLight = true;
        S.setTime(0.35);
        C.vista(1500, 760, 60, 130);
        corre(12, 1 / 12);
        K.setNight = () => {};
        K.setClock = () => {};
        S.setTime(0.04);
        corre(1);
        solos(['h381']);
        planta('h381', -36, { lane: 9, dir: 1 });
        A('h381').mesh.visible = true;
        C.fachada(true);
      },
      cada() {
        C.fachada(true);
      },
      cam: cam(-22, 226, 5.4),
    },
    vuelven: {
      n: 2,
      async pre() {
        siembra();
        tiempo('lluvia');
        const s = await grande();
        C.pon(s);
        S.moodLight = true;
        S.setTime(0.35);
        C.vista(1500, 760, 60, 130);
        corre(30, 1 / 12);
        K.setNight = () => {};
        K.setClock = () => {};
        S.setTime(0.93);
        corre(1);
        const v = ['h3661', 'h144', 'h381', 'h1'];
        solos(v);
        v.forEach((id, i) => {
          if (!A(id)) return;
          planta(id, -112 + i * 19, { lane: [9, 14, 7, 12][i], dir: 1 });
          A(id).mesh.visible = true;
        });
        S.boltNext = 1e9;
        C.fachada(true);
      },
      cada() {
        C.fachada(true);
      },
      cam: cam(-62, 244, 7),
    },
    llaman: {
      n: 2,
      async pre() {
        siembra();
        tiempo('tormenta');
        await noche(await grande(), 0.96, 30);
        S.boltNext = 1e9;
        for (const a of K.actors.values()) {
          if (a.gone) continue;
          if (a.pose === 'walk') {
            a.path = [];
            a.goal = null;
            a.pose = 'stand';
          }
          a.wait = 1e9;
          a.dir = -1;
        }
        for (const r of C.salas()) C.atenua(r.id, 0.1, 0.25);
        C.atenua('t7', 0.3, 0.8);
      },
      cada() {
        for (const a of K.actors.values()) a.dir = -1;
      },
      cam: () => {
        const q = sala('salon');
        return frente({ ...DEF, x: q.cx, y: q.cy + 4, z: 4.9 });
      },
    },
    nuevabarra: {
      n: 2,
      async pre() {
        await casita(0.8);
        const q = sala('salon');
        planta('h3661', q.x + 92, { lane: 8, dir: -1 });
        A('h3661').mesh.visible = true;
        planta('h1', q.x + 60, { lane: 15, dir: 1 });
        C.vista(560, 320, q.cx, q.cy);
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 96, q.y + q.h, 9.4, 10);
      },
    },
    otrabarra: {
      n: 2,
      async pre() {
        siembra();
        await noche(await grande(), 0.93, 34);
        const q = sala('salon');
        for (const a of [...K.actors.values()])
          if (a.pose !== 'sit' && a.floor === 0 && a.x > q.x && a.x < q.x + 150) quita(a);
        planta('h381', q.x + 92, { lane: 5, dir: -1 });
        A('h381').mesh.visible = true;
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 100, q.s, 8.8, 10);
      },
    },
    casadia: {
      n: 2,
      async pre() {
        siembra();
        tiempo('despejado');
        const s = await grande();
        C.pon(s);
        S.setTime(0.35);
        C.vista(2100, 1400, 760, 60);
        corre(4, 1 / 12);
      },
      cam: cam(900, 40, 0.98),
    },
    'v-barra': {
      n: 2,
      v: 1,
      async pre() {
        await casita(0.8);
        const q = sala('salon');
        planta('h3661', q.x + 92, { lane: 8, dir: 1 });
        A('h3661').mesh.visible = true;
        solos(['h3661']);
        C.vista(560, 320, q.cx, q.cy);
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 92, q.y + q.h, 11.4, 6);
      },
    },
    'v-gato': {
      n: 2,
      v: 1,
      async pre() {
        await casita(0.95, 'tormenta');
        solos([]);
        const g = S.pets.pets.get('gato');
        g.x = S.pets.home + 4;
        g.dir = -1;
        g.state = 'sleep';
        g.timer = 1e9;
        const q = sala('salon');
        C.vista(560, 320, q.cx, q.cy);
      },
      cam: () => {
        const q = sala('salon'),
          g = S.pets.pets.get('gato');
        return pie(g.x - 12, q.y + q.h, 11.4, 6);
      },
    },
    'v-lluvia': {
      n: 2,
      v: 1,
      async pre() {
        siembra();
        tiempo('tormenta');
        await noche(await grande(), 0.96, 20);
        S.boltNext = 1e9;
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 292, q.s, 5.9, 6);
      },
    },
    'v-silla': { n: 2, v: 1, pre: () => mesa(CUATRO, 0.93), cam: () => pie(341, 300, 9.2, 10) },
    'v-dia1': {
      n: 2,
      v: 1,
      async pre() {
        await casita(0.93);
        const q = sala('salon');
        solos(['h1']);
        planta('h1', q.x + 118, { lane: 6, dir: 1 });
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 150, q.y + q.h, 9.4, 12);
      },
    },
    'v-dia585': {
      n: 2,
      v: 1,
      async pre() {
        siembra();
        await noche(await grande(), 0.93, 34);
      },
      cam: () => {
        const q = sala('salon');
        return pie(q.x + 250, q.s, 5.3, 6);
      },
    },
    'v-forastero': {
      n: 2,
      v: 1,
      async pre() {
        siembra();
        tiempo('tormenta');
        const s = await grande();
        s.stranger = { day: s.day, at: s.clock ?? 0 };
        await noche(s, 0.93, 30);
        S.boltNext = 1e9;
        this.a = [...K.actors.values()].find((a) => a.hero.stranger);
      },
      cam() {
        const q = sala('salon');
        return pie((this.a?.x ?? 470) + 4, q.s, 8.4, 8);
      },
    },
  });
})();
