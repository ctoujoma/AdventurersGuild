/* Maquetas de distribución de la pelea (dos líneas por bando, hueco en medio, ida y vuelta). Lo monta `hacer.mjs`
 * dentro de `index.html` con `window.D` (el DOM de la pelea de la rama del #357, las escenas del visor y las capturas
 * de hoy). `?l=<id>&s=<esc|mov>`: una lámina a pantalla completa. Sin `l`: la página con todas. Iconos, anillos y
 * telegrafía: los de las maquetas de T3.3 (provisionales). */
(() => {
  const D = window.D;
  const Q = new URLSearchParams(location.search);
  const LAM = Q.get('l');
  const S = Q.get('s') || (innerWidth > innerHeight ? 'esc' : 'mov');
  const MOV = S === 'mov';


  // ——— Familias: el color de la intención es el del botón que la para ———
  const FAM = {
    uno: '#f77622',
    arcano: '#2ca8f0',
    corte: '#c27ce8',
    veneno: '#63c74d',
    botin: '#fee761',
    furia: '#e43b44',
    golpe: '#8b9bb4',
  };
  const ORO = '#feae34';
  const INK = '#181425';

  // ——— Iconos provisionales (para el agente de arte): mapas de píxeles ———
  const ICONS = {
    carga: ['....##....', '....###...', '##.#####..', '..#######.', '##.#####..', '....###...', '....##....'],
    agarre: ['.#.#.#....', '.#.#.#.#..', '.#.#.#.#..', '.#######..', '.########.', '..######..', '...####...'],
    debil: ['..####..', '.#....#.', '#..##..#', '#.#ww#.#', '#.#ww#.#', '#..##..#', '.#....#.', '..####..'],
    tiro: ['#.......', '.#......', '..#.....', '...#..#.', '....#.#.', '.....##.', '...####.'],
    barrido: ['#........#', '##......##', '.###..###.', '..######..', '....##....'],
    aliento: ['....#.....', '...##..#..', '...###.#..', '..######..', '.#######..', '.###w####.', '.##www###.', '..##w###..', '...####...'],
    ceniza: ['#..#..#..', '..#..#..#', '.#..#..#.', '#..#..#..', '..#..#..#', '.#..#..#.'],
    conjuro: ['....#....', '....#....', '...#w#...', '####w####', '...#w#...', '....#....', '....#....'],
    cura: ['..###..', '..#w#..', '###w###', '#wwwww#', '###w###', '..#w#..', '..###..'],
    invocar: ['..#####..', '.#######.', '##..#..##', '#########', '.###.###.', '..#.#.#..'],
    barrera: ['#########', '#########', '####w####', '###www###', '.###w###.', '..#####..', '...###...', '....#....'],
    veneno: ['...#...', '...#...', '..###..', '.#####.', '##w####', '#w#####', '.#####.', '..###..'],
    botin: ['...##....', '..#..#...', '.######..', '########.', '###ww###.', '###ww###.', '.######..'],
    furia: ['#...#...#', '.#..#..#.', '..#####..', '###www###', '..#####..', '.#..#..#.', '#...#...#'],
    golpe: ['......##', '.....###', '....###.', '#..###..', '.####...', '..##....', '.#.#....', '#...#...'],
    zarpazo: ['#..#..#.', '#..#..#.', '.#..#..#', '.#..#..#', '..#..#..', '..#..#..'],
    vuelo: ['....#....', '...###...', '..#####..', '#..###..#', '##.###.##', '.#######.', '...###...'],
    interponerse: ['.#######.', '#########', '##wwwww##', '##w###w##', '##wwwww##', '.#######.', '..#####..', '...###...'],
    esquivar: ['......###', '....##...', '...#.....', '..#...#..', '.#...###.', '#...#####'],
    escudo: ['..#####..', '.#.....#.', '#.w.....#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
    purificar: ['...#...', '..###..', '.#####.', '##.w.##', '#.www.#', '##.w.##', '.#####.'],
    certero: ['....#....', '..#####..', '.#..#..#.', '.#.....#.', '####w####', '.#.....#.', '.#..#..#.', '..#####..', '....#....'],
    provocar: ['.##.', '.##.', '.##.', '.##.', '....', '.##.'],
    fuego: ['...##...', '..####..', '.##ww##.', '##wwww##', '.##ww##.', '..####..'],
    curar: ['.##.##.', '#######', '##w####', '.#####.', '..###..', '...#...'],
    punal: ['......#', '.....##', '....##.', '...##..', '#.##...', '.##....', '#.#....'],
  };

  /** Un icono en SVG, con su contorno oscuro (pixel art). */
  function ic(name, color = ORO, size = 16) {
    const rows = ICONS[name] || ICONS.golpe;
    const h = rows.length;
    const w = Math.max(...rows.map((r) => r.length));
    const at = (x, y) => (rows[y] && rows[y][x] && rows[y][x] !== '.' ? rows[y][x] : '');
    let ink = '';
    let fill = '';
    for (let y = -1; y <= h; y++)
      for (let x = -1; x <= w; x++) {
        const c = at(x, y);
        if (c) {
          fill += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c === 'w' ? '#fff' : color}"/>`;
          continue;
        }
        let near = false;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) near = true;
        if (near) ink += `<rect x="${x}" y="${y}" width="1" height="1" fill="${INK}"/>`;
      }
    const k = size / (Math.max(w, h) + 2);
    return `<svg class="mq-ic" viewBox="-1 -1 ${w + 2} ${h + 2}" width="${Math.round((w + 2) * k)}" height="${Math.round((h + 2) * k)}" shape-rendering="crispEdges" aria-hidden="true">${ink}${fill}</svg>`;
  }

  /** Anillo de la cuenta atrás: 8 trozos que se van apagando. */
  function ringSvg(c, frac, size, n = 8) {
    const r = size / 2 - 3;
    const m = size / 2;
    const pt = (a) => [m + r * Math.cos((a * Math.PI) / 180), m + r * Math.sin((a * Math.PI) / 180)];
    let out = '';
    const lit = Math.round(frac * n);
    for (let i = 0; i < n; i++) {
      const a0 = -90 + (i * 360) / n + 7;
      const a1 = -90 + ((i + 1) * 360) / n - 7;
      const [x0, y0] = pt(a0);
      const [x1, y1] = pt(a1);
      const on = i < lit;
      out += `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${INK}" stroke-width="6"/>`;
      out += `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${on ? c : 'rgb(233 228 242 / 0.2)'}" stroke-width="4"/>`;
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${out}</svg>`;
  }

  /** Icono dentro de su anillo, con los segundos que quedan. */
  function ring({ fam, icon, secs, frac = 1, size = 40, ya, roto }) {
    const c = FAM[fam];
    const cnt = secs === undefined ? '' : `<b class="mq-cnt">${secs}</b>`;
    return `<span class="mq-ring ${ya ? 'is-ya' : ''} ${roto ? 'is-roto' : ''}" style="--c:${c};width:${size}px;height:${size}px">${ringSvg(c, roto ? 0 : frac, size)}${ic(icon, c, Math.round(size * 0.5))}${roto ? '' : cnt}</span>`;
  }

  // ——— Telegrafía en el suelo (tramado, al tamaño del píxel de la escena) ———
  let patN = 0;
  function pat(color, px, op) {
    const id = `p${patN++}`;
    const p = Math.max(2, Math.round(px));
    svg.querySelector('defs').insertAdjacentHTML(
      'beforeend',
      `<pattern id="${id}" width="${p * 2}" height="${p * 2}" patternUnits="userSpaceOnUse"><rect width="${p}" height="${p}" fill="${color}" opacity="${op}"/><rect x="${p}" y="${p}" width="${p}" height="${p}" fill="${color}" opacity="${op}"/></pattern>`,
    );
    return `url(#${id})`;
  }
  const add = (s) => svg.insertAdjacentHTML('beforeend', s);

  // ——— Piezas ———
  let stage;
  let ov;
  let svg;
  let map;
  let pos;
  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  const put = (node, x, y) => {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    ov.append(node);
    return node;
  };
  const tag = (x, y, html, c = '#e9e4f2') => put(el(`<div class="mq-tag" style="--c:${c}">${html}</div>`), x, y);
  function badge(x, y, o) {
    return put(
      el(`<div class="mq-badge" style="--c:${FAM[o.fam]}">${o.label ? `<i>${o.label}</i>` : ''}${ring({ ...o, size: o.size || (MOV ? 30 : 38) })}</div>`),
      x,
      y,
    );
  }

  // ——— Números blancos ———
  const marks = [];
  function n(num, target, ax = 0.5, ay = 0.5, dx = 0, dy = 0) {
    marks.push([num, target, ax, ay, dx, dy, stage]);
  }
  function placeMarks() {
    for (const [num, t, ax, ay, dx, dy, st] of marks) {
      let x;
      let y;
      if (Array.isArray(t)) {
        const r = st.getBoundingClientRect();
        x = r.left + t[0];
        y = r.top + t[1];
      } else {
        const node = typeof t === 'string' ? document.querySelector(t) : t;
        if (!node) continue;
        const r = node.getBoundingClientRect();
        x = r.left + r.width * ax;
        y = r.top + r.height * ay;
      }
      const m = el(`<b class="mq-n">${num}</b>`);
      m.style.left = `${Math.max(13, Math.min(innerWidth - 13, x + dx))}px`;
      m.style.top = `${Math.max(13, Math.min(innerHeight - 13, y + dy))}px`;
      document.body.append(m);
    }
  }

  /** De píxeles de la escena a píxeles del hueco (la escena llena el hueco, pegada abajo). */
  function measure(id, box = stage, top = null, fix = null) {
    pos = D.POS[id];
    const W = box.clientWidth;
    const H = box.clientHeight;
    const s = fix?.s ?? Math.max(W / pos.w, H / pos.h);
    const ox = fix?.ox ?? (W - pos.w * s) / 2;
    const oy = top ?? H - pos.h * s;
    map = { W, H, s, P: (x, y) => [ox + x * s, oy + y * s] };
    svg = el(`<svg class="mq-suelo" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><defs></defs></svg>`);
    ov.append(svg);
  }
  const who = (w) => {
    const f = pos.who[w];
    const [x, y] = map.P(f.x, f.feet);
    const [, top] = map.P(f.x, f.top);
    return { x, y, top, half: f.half * map.s, line: f.line, side: f.side };
  };

  /** La pantalla de pelea de hoy (DOM del juego, rama del #357) con la escena `id`. */
  async function setup(dom, id, o = {}) {
    document.body.className = 'mq-lam';
    document.body.innerHTML = D.DOM[dom][S];
    document.querySelectorAll('.fscene-badge, .fscene-stem, .fight-rotulo, .fight-alerta').forEach((x) => x.remove());
    if (o.chips) chips(o.chips);
    if (o.where) document.querySelector('.fbar-where').innerHTML = `<span class="eyebrow">${o.where}</span>`;
    stage = document.querySelector('.fight-stage');
    const img = stage.querySelector('.fight-canvas');
    img.removeAttribute('style');
    img.classList.add('mq-visor');
    img.src = D.IMG[id];
    await img.decode();
    ov = el('<div class="mq-ov"></div>');
    stage.append(ov);
    measure(id);
    return stage;
  }

  /** La barra: el primero (grande) con su cara y su nombre; los demás, copias de una ficha pequeña. */
  function chips({ big, small, n: count }) {
    const ul = document.querySelector('.fbar-foes');
    const lis = [...ul.children];
    const bigLi = lis.find((l) => l.classList.contains('is-big'));
    const smallLi = lis.find((l) => !l.classList.contains('is-big') && !l.classList.contains('is-down')) ?? lis[1];
    const out = [];
    if (big) {
      bigLi.querySelector('.fchip-face').src = D.CARA[big.cara];
      const nm = bigLi.querySelector('.fchip-name');
      nm.lastChild.textContent = big.name;
      if (!big.fase) nm.querySelector('.fchip-fase')?.remove();
      out.push(bigLi);
    } else bigLi?.remove();
    lis.filter((l) => l !== bigLi).forEach((l) => l.remove());
    for (let i = 0; i < (count ?? 0); i++) {
      const li = smallLi.cloneNode(true);
      li.classList.remove('is-down');
      li.querySelector('.fchip-face').src = D.CARA[small.cara];
      li.querySelector('.fchip-name').textContent = small.name;
      const v = li.querySelector('.fvida i');
      if (v) v.style.width = `${[80, 100, 55, 100, 90, 70][i % 6]}%`;
      const s = li.querySelector('.fvida s');
      if (s) s.style.width = v?.style.width ?? '100%';
      ul.append(li);
      out.push(li);
    }
    return out;
  }

  /**
   * Lo que enseña la propuesta en la escena: el hueco (tierra de nadie, rayado bajo los pies), la
   * línea de cada grupo (una raya bajo los pies con su nombre) y el aumento de la cámara.
   */
  function anota(o = {}) {
    const p = map.s;
    const [hx0, fy] = map.P(pos.hueco[0], pos.feet);
    const [hx1] = map.P(pos.hueco[1], pos.feet);
    const y0 = fy + p * 2;
    add(`<rect x="${hx0}" y="${y0}" width="${hx1 - hx0}" height="${p * 4}" fill="${pat('#e9e4f2', p, 0.35)}"/>`);
    for (const x of [hx0, hx1]) add(`<rect x="${x - p / 2}" y="${fy - p * 26}" width="${p}" height="${p * 32}" fill="${pat('#e9e4f2', p, 0.7)}"/>`);
    const th = tag((hx0 + hx1) / 2, y0 + p * 5 + (MOV ? 36 : 0), MOV ? 'hueco' : 'hueco · tierra de nadie');
    // Las líneas: una raya bajo cada grupo.
    const grupos = {};
    for (const k of Object.keys(pos.who)) {
      const w = who(k);
      const g = `${w.side}${w.line}`;
      (grupos[g] ??= []).push(w);
    }
    const tags = {};
    for (const [g, ws] of Object.entries(grupos)) {
      const a = Math.min(...ws.map((w) => w.x - w.half));
      const b = Math.max(...ws.map((w) => w.x + w.half));
      const y = Math.max(...ws.map((w) => w.y)) + p * 3;
      const c = g[1] === '0' ? '#e9e4f2' : ORO;
      add(`<path d="M${a} ${y} h${b - a}" stroke="${c}" stroke-width="${p * 0.8}" stroke-dasharray="${p * 2} ${p * 1.5}"/>`);
      if (o.sinTags) continue;
      // En el móvil, corto y en otra fila los de la 2.ª línea de los héroes (si no, se pisan).
      const dy = MOV && g === 'h1' ? 18 : 0;
      tags[g] = tag((a + b) / 2, y + p * 2 + dy, MOV ? (g[1] === '0' ? '1.ª' : '2.ª') : g[1] === '0' ? '1.ª línea' : '2.ª línea', c);
    }
    const cam = put(
      el(`<div class="mq-cam">×${pos.k}<small>${o.cam ?? (pos.k === D.KS[S][0] ? 'el más cerca: caben todos' : `×${D.KS[S][0]} no cabe: se aleja`)}</small></div>`),
      MOV ? 8 : 14,
      MOV ? 8 : 12,
    );
    return { th, tags, cam };
  }

  /** Números de las láminas de la propuesta (líneas, hueco, cámara). */
  function numeros(a) {
    let i = 1;
    const at = (t) => (MOV ? [t, 1, 0.5, 10, 0] : [t, 0.5, 1, 0, 12]);
    for (const g of ['h0', 'h1', 'e0', 'e1']) if (a.tags[g]) n(i++, ...at(a.tags[g]));
    n(i++, ...at(a.th));
    n(i++, a.cam, 1, 0.5, 10);
    return i;
  }

  // ——— Las láminas ———
  const L = {};
  const hoy = (k) => async () => {
    document.body.className = 'mq-lam';
    document.body.innerHTML = `<img class="mq-hoy" alt="" src="${D.HOY[`${k}-${S}`]}">`;
    await document.images[0].decode();
  };
  L['hoy-jefe'] = hoy('bestia');
  L['hoy-reina'] = hoy('reina');
  L['hoy-dragona'] = hoy('dragona');
  L['hoy-manada'] = async () => {
    await setup('grupo', `hoy-manada-${S}`, {
      chips: { small: { cara: 'lobo', name: 'Lobo' }, n: 3 },
      where: 'El bosque, de tarde',
    });
  };

  L['a-jefe'] = async () => {
    await setup('solo', `p-bestia-${S}`, { chips: { big: { cara: 'bestia', name: 'La bestia de Hondogrís' } } });
    numeros(anota());
  };
  L['b-reina'] = async () => {
    await setup('grupo', `p-reina-${S}`, { chips: { big: { cara: 'reina', name: 'La Reina de la Cripta' }, small: { cara: 'esqueleto', name: 'Esqueleto' }, n: 3 } });
    numeros(anota());
  };
  L['c-manada'] = async () => {
    await setup('grupo', `p-manada-${S}`, {
      chips: { small: { cara: 'lobo', name: 'Lobo' }, n: 3 },
      where: 'El bosque, de tarde',
    });
    numeros(anota());
  };
  L['d-dragona'] = async () => {
    await setup('solo', `p-dragona-${S}`, {
      chips: { big: { cara: 'dragona', name: 'La dragona de la Corona Blanca' } },
      where: 'La Corona Blanca, de día',
    });
    numeros(anota());
  };
  L['e-manada6'] = async () => {
    await setup('grupo', `p-manada6-${S}`, {
      chips: { small: { cara: 'lobo', name: 'Lobo' }, n: 6 },
      where: 'El bosque, de tarde',
    });
    numeros(anota());
  };

  // ——— Las tiras del movimiento ———
  /** Paneles apilados (fotogramas), cada uno enfocado en los pies; `pie`: alto de la franja de abajo. */
  async function paneles(list, cols, pie) {
    document.body.className = 'mq-lam';
    document.body.innerHTML = `<div class="mq-tira" style="grid-template-columns:repeat(${cols},1fr);bottom:${pie}px"></div><div class="mq-pie" style="height:${pie}px"></div>`;
    const wrap = document.querySelector('.mq-tira');
    const out = [];
    // Todos los paneles antes de medir (si no, el primero ocupa toda la rejilla).
    const boxes = list.map(() => wrap.appendChild(el('<div class="mq-panel"></div>')));
    for (const [i, it] of list.entries()) {
      const p = boxes[i];
      const im = el(`<img alt="" src="${D.IMG[it.id]}">`);
      p.append(im);
      await im.decode();
      const W = p.clientWidth;
      const PH = p.clientHeight;
      const P0 = D.POS[it.id];
      // En escritorio, más cerca (×4 sobre la escena) y centrado en la gente; en el móvil, entera.
      const ws = Object.values(P0.who);
      const ext = ws.length ? Math.max(...ws.map((w) => w.x + w.half)) - Math.min(...ws.map((w) => w.x - w.half)) : P0.w;
      const s = it.s ?? (MOV ? W / P0.w : Math.max(W / P0.w, Math.min(3.5, W / (ext + 12))));
      const cx = ws.length ? (Math.min(...ws.map((w) => w.x - w.half)) + Math.max(...ws.map((w) => w.x + w.half))) / 2 : P0.w / 2;
      const ox = Math.min(0, Math.max(W - P0.w * s, W / 2 - cx * s));
      const top = Math.min(0, Math.max(PH - P0.h * s, PH * (it.pie ?? 0.74) - P0.feet * s));
      Object.assign(im.style, { top: `${top}px`, left: `${ox}px`, width: `${P0.w * s}px` });
      stage = p;
      ov = el('<div class="mq-ov"></div>');
      p.append(ov);
      measure(it.id, p, top, { s, ox });
      if (it.cap) p.append(el(`<div class="mq-cap">${it.cap}</div>`));
      out.push({ p, map, pos, svg, ov });
    }
    return out;
  }
  const en = (q) => {
    stage = q.p;
    map = q.map;
    pos = q.pos;
    svg = q.svg;
    ov = q.ov;
  };
  const R = D.CIFRAS.regla;
  const s1 = (x) => String(Number(x.toFixed(2))).replace('.', ',');
  /** Una flecha de ida (→) o vuelta (←) bajo los pies de quien se mueve. */
  function trazo(x0, x1, y, c, label) {
    const p = map.s;
    const d = x1 > x0 ? 1 : -1;
    add(`<path d="M${x0} ${y} H${x1}" stroke="${INK}" stroke-width="${p * 2.2}"/><path d="M${x0} ${y} H${x1}" stroke="${c}" stroke-width="${p}"/>`);
    add(`<path d="M${x1 - d * p * 3} ${y - p * 2} L${x1} ${y} L${x1 - d * p * 3} ${y + p * 2}" fill="none" stroke="${c}" stroke-width="${p}"/>`);
    if (label) tag((x0 + x1) / 2, y + p * 2, label, c);
  }

  /**
   * La franja de abajo: la línea del tiempo de dos que pegan (cuándo salen, pegan y vuelven) en
   * `T` segundos, con los golpes por minuto.
   */
  function tiempo(filas, T) {
    const pie = document.querySelector('.mq-pie');
    const W = pie.clientWidth - (MOV ? 62 : 90);
    const x0 = MOV ? 92 : 230;
    const w = W - x0;
    const X = (t) => x0 + (t / T) * w;
    const rowH = MOV ? 34 : 30;
    let h = `<svg width="${pie.clientWidth}" height="${pie.clientHeight}" class="mq-tl">`;
    for (let t = 0; t <= T; t++)
      h += `<path d="M${X(t)} 8 V${14 + filas.length * rowH}" stroke="rgb(233 228 242 / 0.12)"/><text x="${X(t)}" y="${24 + filas.length * rowH}" class="mq-tl-t">${t} s</text>`;
    filas.forEach((f, i) => {
      const y = 12 + i * rowH;
      h += `<text x="${MOV ? 4 : 12}" y="${y + 14}" class="mq-tl-n">${f.nombre}</text>`;
      for (let c = f.desde ?? 0; c < T; c += f.ciclo) {
        const ida = f.ida;
        const seg = (a, b, col, op = 1) =>
          b > a && a < T ? `<rect x="${X(a)}" y="${y + 4}" width="${X(Math.min(T, b)) - X(a)}" height="14" fill="${col}" opacity="${op}"/>` : '';
        if (f.aviso) h += seg(0, f.aviso, '#e43b44', 0.3);
        if (ida) {
          h += seg(c, c + ida, ORO);
          h += seg(c + ida, c + ida + R.golpe, '#e43b44');
          h += seg(c + ida + R.golpe, c + ida + (f.vuelta ?? ida) + R.golpe, '#8b9bb4');
        } else h += seg(c + (f.carga ?? 0.3), c + (f.carga ?? 0.3) + R.golpe, '#e43b44');
      }
      h += `<text x="${pie.clientWidth - (MOV ? 6 : 14)}" y="${y + 15}" class="mq-tl-g" text-anchor="end">${f.pm}</text>`;
    });
    h += '</svg>';
    pie.innerHTML = `${h}<div class="mq-tl-ley"><span style="--c:${ORO}">ida</span><span style="--c:#e43b44">golpe</span><span style="--c:#8b9bb4">vuelta</span><span style="--c:rgb(228 59 68 / 0.3)">aviso</span>${MOV ? '' : '<span style="--c:transparent">hueco en la barra: en su sitio, recargando</span>'}</div>`;
  }
  const pm = (x) => `${Math.round(60 / x)}/min`;

  L['f-mov-heroes'] = async () => {
    const at = [0, 0.2, 0.45, 0.8, 1.2, 1.5];
    const caps = [
      'Salen los dos: Telmo (1.ª línea) y Ramiro (2.ª).',
      'Telmo va por la mitad del hueco; Ramiro aún no ha pasado a Telmo.',
      `Telmo pega (${s1(R.ida[0])} s de ida). Quiteria tira desde su sitio.`,
      `Ramiro pega (${s1(R.ida[1])} s de ida); Telmo ya vuelve.`,
      'Telmo, en su sitio, recargando; Ramiro aún vuelve.',
      `Telmo sale otra vez (cada ${s1(R.ciclo.guerrero.delante)} s); Ramiro aún no ha llegado a su sitio.`,
    ];
    const ps = await paneles(
      at.map((s, i) => ({ id: `m-heroes-${i}-${S}`, cap: `<b>${s1(s)} s</b>${MOV ? '' : caps[i]}` })),
      MOV ? 1 : 2,
      MOV ? 150 : 140,
    );
    ps.forEach((q, i) => {
      en(q);
      const t = who('Telmo');
      const r = who('Ramiro');
      const y = Math.max(t.y, r.y) + map.s * 5;
      if (i === 1) trazo(t.x - map.s * 10, t.x, y, ORO);
      if (i === 3) trazo(r.x - map.s * 14, r.x, y + map.s * 3, ORO);
      if (i === 4) trazo(r.x + map.s * 10, r.x, y + map.s * 3, '#8b9bb4');
      if (MOV) return;
      if (i === 0) {
        tag(t.x + map.s * 2, t.y + map.s * 2, 'Telmo · 1.ª', '#e9e4f2');
        tag(r.x - map.s * 4, r.y + map.s * 2 + 18, 'Ramiro · 2.ª', ORO);
      }
    });
    tiempo(
      [
        { nombre: MOV ? 'Telmo 1.ª' : 'Telmo · 1.ª línea', ida: R.ida[0], ciclo: R.ciclo.guerrero.delante, pm: pm(R.ciclo.guerrero.delante) },
        { nombre: MOV ? 'Ramiro 2.ª' : 'Ramiro · 2.ª línea', ida: R.ida[1], ciclo: R.ciclo.guerrero.detras, pm: pm(R.ciclo.guerrero.detras) },
        { nombre: MOV ? 'Quiteria' : 'Quiteria · de lejos', ciclo: 1.5, carga: 0.5, pm: pm(1.5) },
      ],
      6,
    );
    n(1, ps[0].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(2, ps[2].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(3, ps[3].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(4, document.querySelectorAll('.mq-tl-n')[1], 1, 0.5, 14);
  };

  L['g-mov-enemigos'] = async () => {
    const at = [0, 0.2, 0.45, 0.8, 1.2, 1.5];
    const caps = [
      'Seis lobos: tres delante, tres detrás. Muerden uno de cada línea.',
      'Los dos cruzan el hueco; Bruno tira desde su sitio (no se mueve).',
      `El de delante muerde a Telmo (${s1(R.ida[0])} s de ida).`,
      `El de detrás muerde (${s1(R.ida[1])} s); el primero ya vuelve.`,
      'El de delante, en su sitio; el de detrás, volviendo.',
      'El de delante sale otra vez; el de detrás aún no ha vuelto.',
    ];
    const ps = await paneles(
      at.map((s, i) => ({ id: `m-enemigos-${i}-${S}`, cap: `<b>${s1(s)} s</b>${MOV ? '' : caps[i]}` })),
      MOV ? 1 : 2,
      MOV ? 150 : 140,
    );
    ps.forEach((q, i) => {
      en(q);
      if (i !== 0 || MOV) return;
      const a = who('lobo0');
      const b = who('lobo4');
      tag(a.x, a.y + map.s * 2, 'muerde · 1.ª', '#e9e4f2');
      tag(b.x, b.y + map.s * 2, 'muerde · 2.ª', ORO);
    });
    tiempo(
      [
        { nombre: MOV ? 'Lobo 1.ª' : 'Lobo · 1.ª línea', ida: R.ida[0], ciclo: R.ciclo.enemigo.delante, pm: pm(R.ciclo.enemigo.delante) },
        { nombre: MOV ? 'Lobo 2.ª' : 'Lobo · 2.ª línea', ida: R.ida[1], ciclo: R.ciclo.enemigo.detras, pm: pm(R.ciclo.enemigo.detras) },
        { nombre: MOV ? 'Bruno' : 'Bruno · de lejos', ciclo: 1.1, carga: 0.3, pm: pm(1.1) },
      ],
      6,
    );
    n(1, ps[0].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(2, ps[1].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(3, ps[3].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(4, document.querySelectorAll('.mq-tl-n')[1], 1, 0.5, 14);
  };

  L['h-mov-carga'] = async () => {
    const at = [0.3, 1.2, 1.7, 1.9, 2.35, 2.8];
    const caps = [
      'Avisa la Dentellada: la línea roja cruza el hueco hasta Telmo.',
      'La cuenta casi llena: tiempo de Interponerse o apartarse.',
      'Suelta la carga: cruza el hueco el doble de deprisa que andando.',
      'Muerde a Telmo (lo empuja un poco).',
      'Vuelve a su sitio, andando.',
      'De nuevo en su sitio: el hueco vuelve a estar limpio.',
    ];
    const ps = await paneles(
      at.map((s, i) => ({ id: `m-carga-${i}-${S}`, s: MOV ? undefined : 3, cap: `<b>${s1(s)} s</b>${MOV ? '' : caps[i]}` })),
      MOV ? 1 : 2,
      MOV ? 110 : 96,
    );
    ps.forEach((q, i) => {
      en(q);
      const b = who('bestia');
      if (i === 0) badge(b.x + b.half * 0.8, b.top + map.s * 10, { fam: 'uno', icon: 'carga', secs: 2, frac: 0.2, label: MOV ? '' : 'Dentellada', size: MOV ? 26 : 32 });
      if (i === 1) badge(b.x + b.half * 0.8, b.top + map.s * 10, { fam: 'uno', icon: 'carga', secs: 1, frac: 0.75, label: '', size: MOV ? 26 : 32 });
    });
    tiempo(
      [{ nombre: MOV ? 'Bestia' : 'Bestia · carga', aviso: 1.6, ida: R.ida[0] / 2, vuelta: R.ida[0], ciclo: 7, desde: 1.6, pm: MOV ? 'aviso 1,6 s' : 'aviso 1,6 s · ida 0,2 s' }],
      4,
    );
    n(1, ps[0].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(2, ps[2].p.querySelector('.mq-cap'), 1, 0.5, 10);
    n(3, ps[4].p.querySelector('.mq-cap'), 1, 0.5, 10);
  };

  // ——— Cuánto cabe ———
  L['i-cabe'] = async () => {
    const list = MOV
      ? [
          ['manada6', 3],
          ['manada6', 2],
          ['dragona', 3],
        ]
      : [
          ['reina', 5],
          ['reina', 4],
          ['reina', 3],
        ];
    const ps = await paneles(
      list.map(([c, k]) => {
        const cf = D.CIFRAS[`${c}-${S}`];
        const f = cf.fits[k];
        return {
          id: `k-${c}-${k}-${S}`,
          // La escena entera a su aumento de verdad (el ancho del panel es el de la pantalla).
          s: (MOV ? 420 : 1280) / D.POS[`k-${c}-${k}-${S}`].w,
          cap: `<b>×${k} · ${f.w} px de ancho</b>Hacen falta ${Math.round(cf.need)} (todos y el hueco, con margen): <span class="k" style="--c:${f.cabe ? '#63c74d' : '#e43b44'}">${f.cabe ? 'cabe' : 'no cabe'}</span>${cf.k === k ? ' · <span class="k" style="--c:#feae34">el que elige la regla</span>' : ''}.`,
        };
      }),
      1,
      0,
    );
    ps.forEach((q, i) => {
      en(q);
      const cf = D.CIFRAS[`${list[i][0]}-${S}`];
      const p = map.s;
      const [a] = map.P(q.pos.centro + cf.l - 5, 0);
      const [b] = map.P(q.pos.centro + cf.r + 5, 0);
      const [, y] = map.P(0, q.pos.feet + 10);
      const c = cf.fits[list[i][1]].cabe ? '#63c74d' : '#e43b44';
      add(`<path d="M${a} ${y} H${b} M${a} ${y - p * 3} v${p * 6} M${b} ${y - p * 3} v${p * 6}" stroke="${INK}" stroke-width="${Math.max(4, p * 2)}"/><path d="M${a} ${y} H${b} M${a} ${y - p * 3} v${p * 6} M${b} ${y - p * 3} v${p * 6}" stroke="${c}" stroke-width="${Math.max(2, p)}"/>`);
      n(i + 1, q.p.querySelector('.mq-cap'), 1, 0.5, 10);
    });
  };

  // ——— Las marcas de T3.3 con el hueco ———
  L['j-marcas'] = async () => {
    await setup('grupo', `marcas-${S}`, { chips: { big: { cara: 'reina', name: 'La Reina de la Cripta' }, small: { cara: 'esqueleto', name: 'Esqueleto' }, n: 3 } });
    const a = anota({ sinTags: true, cam: 'las marcas no cambian el aumento' });
    const p = map.s;
    const r = who('reina');
    const e = who('esq1');
    const t = who('Telmo');
    const b1 = badge(r.x, r.top - 4, { fam: 'arcano', icon: 'barrido', secs: 3, frac: 0.55, label: MOV ? '' : 'Lamento' });
    const b2 = badge(e.x, e.top - 4, { fam: 'uno', icon: 'carga', secs: 4, frac: 0.3, label: MOV ? '' : 'Carga' });
    const dn = put(el(`<div class="mq-badge" style="--c:${FAM.uno}">${ic('debil', FAM.uno, MOV ? 14 : 18)}</div>`), t.x, t.top - 2);
    const hs = ['Telmo', 'Quiteria', 'Casilda', 'Bruno'].map(who);
    const zx = (Math.min(...hs.map((h) => h.x)) + Math.max(...hs.map((h) => h.x))) / 2;
    n(1, b1, 1, 0.3, 8);
    n(2, b2, 0, 0.3, -10);
    n(3, [zx, Math.max(...hs.map((h) => h.y)) + p * 9]);
    n(4, [(e.x + t.x) / 2, t.y + p * 6]);
    n(5, dn, 1, 0.5, 8);
    n(6, a.th, 0.5, 1, 0, 12);
  };

  // ——— Los textos de cada lámina (la página; el README dice lo mismo) ———
  const R0 = D.CIFRAS.regla;
  const cf = (c) => `escritorio ×${D.CIFRAS[`${c}-esc`].k}, móvil ×${D.CIFRAS[`${c}-mov`].k}`;
  const LIN = (extra = []) => [
    '1.ª línea de los héroes: Telmo (guerrero), con su borde a medio hueco.',
    `2.ª línea: Quiteria, Casilda y Bruno, ${R0.entre} pasos detrás, escalonados (unos px adelante o atrás y de lado) para que no se apilen.`,
    '1.ª línea de los enemigos: los de cuerpo a cuerpo, escalonados igual.',
    ...extra,
  ];
  const CAP = {
    'hoy-jefe': {
      t: 'Hoy · un jefe solo (la bestia de Hondogrís)',
      n: ['Captura del juego (rama del #357, Beta). El grupo, en fila pegada; la bestia, a dos palmos. Se lee, pero no hay sitio entre los dos bandos para ver quién va a por quién.'],
    },
    'hoy-reina': {
      t: 'Hoy · jefe con esbirros (la Reina y tres esqueletos)',
      n: ['Captura del juego. Los esqueletos se echan encima del grupo y la Reina, detrás, los pisa: cifras, golpes y caídas caen todos en el mismo palmo. En el móvil, aún más apretado. Es el «muchas cosas a la vez».'],
    },
    'hoy-manada': {
      t: 'Hoy · una manada de expedición (tres lobos en corrillo)',
      n: ['Escena del visor como la pinta hoy «Ver la pelea» (×4 en escritorio, ×3 en el móvil), puesta en la pantalla de pelea. Los lobos, en corrillo pegados al grupo.'],
    },
    'hoy-dragona': {
      t: 'Hoy · el peor caso (la dragona)',
      n: ['Captura del juego. En el móvil se sale por la derecha (lo que el #357 arregla alejando la cámara).'],
    },
    'a-jefe': { t: '(a) Propuesta · un jefe solo', n: [...LIN(), 'El hueco (tierra de nadie): 2 pasos entre las dos primeras líneas. Ahí no se queda nadie: solo se cruza para pegar.', `La cámara: el mayor aumento con el que caben todos y el hueco (${cf('bestia')}).`] },
    'b-reina': {
      t: '(b) Propuesta · la Reina y sus tres esqueletos (peor caso de jefe con esbirros)',
      n: [...LIN(['2.ª línea de los enemigos: la Reina (lanza conjuros), justo detrás de sus esqueletos.']), 'El hueco.', `La cámara: ${cf('reina')}. En el móvil ya no cabe a ×3: se aleja a ×2 y los muñecos salen pequeños (duda 4).`],
    },
    'c-manada': { t: '(c) Propuesta · una manada de tres', n: [...LIN(), 'El hueco.', `La cámara: ${cf('manada')}.`] },
    'd-dragona': { t: '(d) Propuesta · peor caso: la dragona', n: [...LIN(), 'El hueco.', `La cámara: ${cf('dragona')} (en el móvil, por 1 px).`] },
    'e-manada6': {
      t: '(e) Propuesta · peor caso: una manada de seis',
      n: [...LIN(['2.ª línea de los enemigos: los otros tres lobos (también muerden, pero tardan más: lámina g).']), 'El hueco.', `La cámara: ${cf('manada6')}. Seis por bando es el tope que se propone en la escena (duda 5).`],
    },
    'f-mov-heroes': {
      t: '(f) Movimiento · un guerrero delante y otro detrás',
      n: [
        `Telmo (1.ª línea) y Ramiro, otro guerrero puesto en la 2.ª, salen a la vez hacia la bestia. Corren a ${R0.corre} pasos/s.`,
        `Telmo llega en ${s1(R0.ida[0])} s y pega; Quiteria (de lejos) tira desde su sitio: no se mueve.`,
        `Ramiro llega en ${s1(R0.ida[1])} s: cuando pega, Telmo ya vuelve. Mientras está fuera de su línea, está delante (le alcanzan las cargas y el cuerpo a cuerpo).`,
        `La línea del tiempo: Telmo, cada ${s1(R0.ciclo.guerrero.delante)} s (${Math.round(R0.ciclo.guerrero.por_min[0])}/min, como hoy); Ramiro, cada ${s1(R0.ciclo.guerrero.detras)} s (${Math.round(R0.ciclo.guerrero.por_min[1])}/min, un ${Math.round((1 - R0.ciclo.guerrero.por_min[1] / R0.ciclo.guerrero.por_min[0]) * 100)} % menos).`,
      ],
    },
    'g-mov-enemigos': {
      t: '(g) Movimiento · un lobo delante y otro detrás',
      n: [
        'Lo mismo en los enemigos: muerde uno de la 1.ª línea y uno de la 2.ª; los demás esperan en su sitio.',
        'Cruzan el hueco; Bruno (explorador) tira desde su sitio.',
        'El de detrás llega cuando el de delante ya vuelve: los golpes se escalonan solos y el hueco nunca se llena.',
        'La línea del tiempo: el lobo de delante, 46/min; el de detrás, 34/min.',
      ],
    },
    'h-mov-carga': {
      t: '(h) Movimiento · una carga cruza el hueco',
      n: [
        'La Dentellada avisa (T3.3): icono sobre la bestia y la línea roja en el suelo, que cruza el hueco hasta Telmo.',
        'Suelta: cruza el hueco el doble de deprisa que andando y muerde.',
        'Vuelve andando a su sitio: el hueco queda limpio otra vez.',
      ],
    },
    'i-cabe': {
      t: '(i) Cuánto cabe a cada aumento',
      n: MOV
        ? []
        : [
            'La Reina con sus esqueletos a ×5: el más cerca, y caben todos con su hueco (la raya verde es lo que hace falta).',
            'A ×4: sobra sitio (no hace falta alejarse).',
            'A ×3: los muñecos, pequeños. En el móvil (la versión estrecha de esta lámina): la manada de seis no cabe a ×3, cabe a ×2; la dragona cabe a ×3 por 1 px.',
          ],
    },
    'j-marcas': {
      t: '(j) Las marcas de T3.3 con el hueco',
      n: [
        'El icono sobre la Reina (Lamento, a todos): sobre su cabeza, en el cielo; no tapa a nadie.',
        'El icono sobre el esqueleto que carga: sobre la 1.ª línea enemiga. Con tres escalonados, tapa algo la cabeza del de detrás (se puede subir 2–3 px o ponerlo de lado).',
        'La zona del Lamento: cubre las dos líneas de los héroes (es «a todos»).',
        'La línea de la carga cruza el hueco limpia: con el hueco se ve de dónde sale y a quién va.',
        'La diana sobre Telmo.',
        'El hueco queda libre para la línea de la carga, las cifras y las palabras («¡Falla!»).',
      ],
    },
  };

  const INTRO = `<p>Para ver antes de programar las dos líneas de los héroes (CB8, F4): <b>dos líneas por bando, un hueco en medio y la cámara que se aleja solo si no caben</b>; y la idea del usuario de que el cuerpo a cuerpo <b>sale, pega y vuelve</b>. Debajo, la pantalla de pelea del jefe de la rama del #357 (su DOM y su CSS); la escena es un fotograma del visor de verdad con los dibujos de siempre (sin dibujos nuevos). Iconos y telegrafía, los de T3.3. Las cifras y las dudas, en el README. Cada lámina sola: <code>index.html?l=&lt;id&gt;&amp;s=esc|mov</code>.</p>`;

  async function doc() {
    document.body.className = 'mq-doc';
    let h = `<h1>La pelea, repartida · maquetas de distribución</h1>${INTRO}`;
    for (const [id, c] of Object.entries(CAP)) {
      h += `<h2 id="${id}">${c.t}</h2><div class="par">
        <div class="marco" style="width:640px;height:380px"><iframe src="?l=${id}&s=esc" width="1280" height="760" style="transform:scale(.5)" loading="lazy"></iframe></div>
        <div class="marco" style="width:210px;height:430px"><iframe src="?l=${id}&s=mov" width="420" height="860" style="transform:scale(.5)" loading="lazy"></iframe></div>
      </div>${c.n.length ? `<ol>${c.n.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}`;
    }
    document.body.innerHTML = h;
  }

  (async () => {
    if (LAM && L[LAM]) {
      await L[LAM]();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      placeMarks();
      document.body.dataset.listo = '1';
    } else await doc();
  })();
})();
