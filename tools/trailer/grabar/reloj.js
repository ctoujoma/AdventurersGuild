// Lo primero que corre en la página: congela el reloj, los temporizadores y el azar del juego para grabar fotograma a fotograma.
(() => {
  // Reloj de mano: hasta `toma()`, el de verdad; después, solo avanza cuando se le dice.
  const rNow = performance.now.bind(performance),
    rDate = Date.now.bind(Date);
  const rRaf = window.requestAnimationFrame.bind(window),
    rCaf = window.cancelAnimationFrame.bind(window);
  const rST = window.setTimeout.bind(window),
    rCT = window.clearTimeout.bind(window);
  let mano = false,
    t = 0,
    d0 = 0,
    id = 1e9,
    q = [],
    tt = [];
  performance.now = () => (mano ? t : rNow());
  Date.now = () => (mano ? d0 + t : rDate());
  window.requestAnimationFrame = (f) => {
    if (!mano) return rRaf(f);
    q.push([++id, f]);
    return id;
  };
  window.cancelAnimationFrame = (i) => {
    if (i >= 1e9) q = q.filter((x) => x[0] !== i);
    else rCaf(i);
  };
  window.setTimeout = (f, ms = 0, ...a) => {
    if (!mano)
      return rST(() => {
        if (!mano) f(...a);
        else tt.push([++id, t, () => f(...a)]);
      }, ms);
    tt.push([++id, t + ms, () => f(...a)]);
    return id;
  };
  window.clearTimeout = (i) => {
    if (i >= 1e9) tt = tt.filter((x) => x[0] !== i);
    else {
      iv.delete(i);
      rCT(i);
    }
  };
  const rSI = window.setInterval.bind(window),
    rCI = window.clearInterval.bind(window),
    iv = new Map();
  window.setInterval = (f, ms, ...a) => {
    const i = rSI(() => {
      if (!mano) f(...a);
    }, ms);
    iv.set(i, { f: () => f(...a), ms: Math.max(4, ms || 4), p: null });
    return i;
  };
  window.clearInterval = (i) => {
    iv.delete(i);
    rCI(i);
  };
  const rnd = Math.random;
  window.__reloj = {
    rST,
    rNow,
    get t() {
      return t;
    },
    toma(seed = 7) {
      t = rNow();
      d0 = rDate() - t;
      mano = true;
      for (const x of iv.values()) x.p = null;
      let s = seed >>> 0;
      Math.random = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let x = Math.imul(s ^ (s >>> 15), 1 | s);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
    },
    suelta() {
      mano = false;
      Math.random = rnd;
    },
    // Pasa `ms`: con `ui`, también corren los rAF y los temporizadores de la interfaz.
    pasa(ms, ui = false) {
      t += ms;
      if (!ui) return;
      const l = q;
      q = [];
      for (const [, f] of l) f(t);
      const v = tt.filter((x) => x[1] <= t);
      tt = tt.filter((x) => x[1] > t);
      for (const [, , f] of v) f();
      for (const x of [...iv.values()]) {
        x.p ??= t + x.ms;
        if (t >= x.p) {
          x.p = Math.max(x.p + x.ms, t);
          x.f();
        }
      }
    },
  };
})();
