/* Maquetas de los jefes en el visor (T3.4; piezas de las de T3.3). Lo monta `hacer.mjs` dentro de `index.html` con
 * `window.D` (el DOM de la pelea sacado del juego, las escenas y las capturas de hoy).
 * `?l=<id>&s=<esc|mov>`: una lámina a pantalla completa. Sin `l`: la página con todas. */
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

  /** Área: la zona se llena desde fuera hacia dentro; al cerrarse, pega. */
  function zona(cx, cy, rx, ry, prog, px, color = '#e43b44') {
    const e = (a, b) => `M${cx - a} ${cy}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
    const k = 1 - prog;
    add(`<path d="${e(rx, ry)}" fill="${pat(color, px, 0.35)}"/>`);
    add(`<path d="${e(rx, ry)}${e(rx * k, ry * k)}" fill-rule="evenodd" fill="${pat(color, px, 0.95)}"/>`);
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${px}" stroke-dasharray="${px * 3} ${px * 2}"/>`);
  }

  /** Carga: banda de su sitio a su blanco, que avanza con la cuenta, y diana a los pies. */
  function linea(ax, ay, bx, by, prog, px, color = '#e43b44') {
    const w = px * 3.2;
    const dx = bx - ax;
    const dy = by - ay;
    const L = Math.hypot(dx, dy);
    const nx = (-dy / L) * w;
    const ny = (dx / L) * w;
    const poly = (t0, t1) => {
      const x0 = ax + dx * t0;
      const y0 = ay + dy * t0;
      const x1 = ax + dx * t1;
      const y1 = ay + dy * t1;
      return `${x0 + nx},${y0 + ny} ${x1 + nx},${y1 + ny} ${x1 - nx},${y1 - ny} ${x0 - nx},${y0 - ny}`;
    };
    add(`<polygon points="${poly(0, 1)}" fill="${pat(color, px, 0.45)}"/>`);
    add(`<polygon points="${poly(0, prog)}" fill="${pat(color, px, 0.95)}"/>`);
    // Chevrons hacia el blanco.
    const step = px * 7;
    for (let d = step; d < L - step; d += step) {
      const t = d / L;
      const cx = ax + dx * t;
      const cy = ay + dy * t;
      const ux = dx / L;
      const uy = dy / L;
      const a = [cx - ux * px * 2 + nx * 0.7, cy - uy * px * 2 + ny * 0.7];
      const b = [cx + ux * px * 1.5, cy + uy * px * 1.5];
      const c = [cx - ux * px * 2 - nx * 0.7, cy - uy * px * 2 - ny * 0.7];
      add(`<polyline points="${a} ${b} ${c}" fill="none" stroke="${t < prog ? '#fff' : color}" stroke-width="${px}" opacity="0.9"/>`);
    }
    diana(bx, by, px, color);
  }

  function diana(x, y, px, color = '#e43b44', rx = 9) {
    add(`<ellipse cx="${x}" cy="${y}" rx="${px * rx}" ry="${px * rx * 0.36}" fill="none" stroke="${INK}" stroke-width="${px * 1.8}"/>`);
    add(`<ellipse cx="${x}" cy="${y}" rx="${px * rx}" ry="${px * rx * 0.36}" fill="none" stroke="${color}" stroke-width="${px}"/>`);
    for (const s of [-1, 1]) {
      add(`<rect x="${x + s * px * (rx + 1) - px}" y="${y - px / 2}" width="${px * 2}" height="${px}" fill="${color}"/>`);
    }
  }

  /** Conjuro: un círculo de runas bajo quien lo lanza, que se va cerrando. */
  function circulo(cx, cy, r, prog, px, color = '#e43b44') {
    const ry = r * 0.36;
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${ry}" fill="${pat(color, px, 0.35)}"/>`);
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${r * prog}" ry="${ry * prog}" fill="${pat(color, px, 0.9)}"/>`);
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${px}"/>`);
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${r * 0.72}" ry="${ry * 0.72}" fill="none" stroke="${color}" stroke-width="${px * 0.6}" stroke-dasharray="${px} ${px * 2}"/>`);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = cx + Math.cos(a) * r * 0.86;
      const y = cy + Math.sin(a) * ry * 0.86;
      add(`<rect x="${x - px}" y="${y - px / 2}" width="${px * 2}" height="${px}" fill="#fff" opacity="${i / 8 < prog ? 1 : 0.35}"/>`);
    }
  }

  /** Un tiro: puntos por el aire hasta el blanco (el arquero). */
  function tiro(ax, ay, bx, by, px, color = '#e43b44') {
    const mx = (ax + bx) / 2;
    const my = Math.min(ay, by) - px * 10;
    for (let t = 0.04; t < 0.97; t += 0.06) {
      const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx;
      const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by;
      add(`<rect x="${x - px}" y="${y - px}" width="${px * 2}" height="${px * 2}" fill="${INK}"/><rect x="${x - px / 2}" y="${y - px / 2}" width="${px}" height="${px}" fill="${color}"/>`);
    }
  }

  /** Chispa del choque (pixel): rayos en cruz y en aspa. */
  function chispa(x, y, px, color) {
    const q = Math.max(2, Math.round(px));
    const ray = (dx, dy, n, c) => {
      for (let i = 1; i <= n; i++) add(`<rect x="${x + dx * i * q - q / 2}" y="${y + dy * i * q - q / 2}" width="${q}" height="${q}" fill="${c}"/>`);
    };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ray(dx, dy, 6, color);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ray(dx, dy, 3, '#fff');
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) ray(dx, dy, 4, color);
    add(`<rect x="${x - q}" y="${y - q}" width="${q * 2}" height="${q * 2}" fill="#fff"/>`);
  }

  /** El dibujo de quien se mueve (marco de «elegido» o de blanco posible) en el suelo. */
  function aro(x, y, px, color, dashed, rx = 7) {
    add(`<ellipse cx="${x}" cy="${y}" rx="${px * rx}" ry="${px * rx * 0.34}" fill="none" stroke="${INK}" stroke-width="${px * 1.6}"/>`);
    add(`<ellipse cx="${x}" cy="${y}" rx="${px * rx}" ry="${px * rx * 0.34}" fill="none" stroke="${color}" stroke-width="${px * 0.8}" ${dashed ? `stroke-dasharray="${px * 2} ${px * 1.5}"` : ''}/>`);
  }

  // ——— La barra de arriba ———
  function chipIntent(chip, o) {
    const slot = chip.querySelector('.fchip-intent');
    const node = el(
      `<span class="mq-intent ${o.roto ? 'is-roto' : ''}" style="--c:${FAM[o.fam]}">${ring({ ...o, size: 38 })}<span><b>${o.name}</b><small>${o.sub}</small></span></span>`,
    );
    if (slot) slot.replaceWith(node);
    else chip.append(node);
    return node;
  }

  function foeChips(list) {
    const ul = document.querySelector('.fbar-foes');
    ul.innerHTML = list
      .map(
        (f) => `<li class="fchip ${f.big ? 'is-big' : ''} ${f.sel ? 'is-sel' : ''}">
        <img class="fchip-face pixel" src="${f.face}" alt="" style="width:${f.big ? 60 : 36}px;height:${f.big ? 50 : 36}px">
        <span class="fchip-body"><span class="fchip-name">${f.name}${f.tag ? `<small> · ${f.tag}</small>` : ''}${f.fase ? `<span class="mq-tagfase">${f.fase}</span>` : ''}</span>
        <span class="fchip-row"><span class="fvida is-foe"><s style="width:${f.trail ?? f.hp}%"></s><i style="width:${f.hp}%"></i>${f.notch ? '<b class="mq-fase"></b>' : ''}</span>${f.num ? `<span class="fchip-num">${f.num}</span>` : ''}</span></span>
        ${f.big ? '<i class="fchip-intent"></i>' : f.mini ? ring({ ...f.mini, size: 28 }).replace('mq-ring', 'mq-ring mq-mini') : ''}
      </li>`,
      )
      .join('');
    return [...ul.children];
  }

  /** Recorte de la cara de un enemigo, del propio lienzo (como `FoeBar`). */
  function crop(src, x, y, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.drawImage(src, -x, -y);
    return c.toDataURL();
  }

  // ——— Las tarjetas de abajo ———
  const KIT = [
    { atk: { name: 'Provocar', icon: 'provocar' }, resp: { name: 'Interponerse', icon: 'interponerse', fam: 'uno' } },
    { atk: { name: 'Bola de fuego', icon: 'fuego', fam: 'arcano' }, resp: { name: 'Escudo arcano', icon: 'escudo', fam: 'arcano' } },
    { atk: { name: 'Curar', icon: 'curar' }, resp: { name: 'Purificar', icon: 'purificar', fam: 'veneno' } },
    { atk: { name: 'Puñalada', icon: 'punal', fam: 'corte' }, resp: { name: 'Esquivar', icon: 'esquivar', fam: 'uno' } },
  ];
  const HERO = { T: 0, Q: 1, C: 2, B: 3 };
  const card = (k) => document.querySelectorAll('.tc-card')[HERO[k]];

  function btn(o, resp) {
    const c = o.fam ? FAM[o.fam] : ORO;
    const cls = ['mq-btn', resp ? 'is-resp' : '', o.lista ? 'is-lista' : '', o.ahora ? 'is-ahora' : '', o.no ? 'is-no' : '', o.contra ? 'is-contra' : ''];
    const color = o.ahora || o.contra ? INK : o.lista ? (resp ? c : o.fam ? c : ORO) : o.fam ? c : '#e9e4f2';
    const fill = o.lista || o.ahora || o.contra ? 0 : Math.round((o.fill ?? 0.5) * 100);
    return `<button class="${cls.join(' ')}" style="--c:${c}" tabindex="-1"><i style="width:${fill}%"></i>${ic(o.icon, color, 14)}<span>${o.label ?? o.name}</span>${o.secs ? `<small>${o.secs}</small>` : ''}</button>`;
  }

  /** Las dos botoneras de un héroe: `atk` y `resp` se mezclan con lo de su clase. */
  function botones(k, atk = {}, resp = {}) {
    const kit = KIT[HERO[k]];
    const acts = card(k).querySelector('.tc-acts');
    acts.innerHTML = btn({ ...kit.atk, ...atk }) + btn({ ...kit.resp, ...resp }, true);
  }

  function marca(k, fam, text, iconName) {
    const cd = card(k);
    cd.classList.add('mq-blanco');
    cd.style.setProperty('--c', FAM[fam]);
    cd.insertAdjacentHTML('beforeend', `<span class="mq-marca">${ic(iconName || 'debil', INK, 11)}${text}</span>`);
  }

  function elegir(k) {
    document.querySelectorAll('.tc-card').forEach((c) => c.classList.remove('is-chosen', 'is-chance'));
    card(k).classList.add('is-chosen');
  }

  /** Quita el «¡Ahora!» del crítico de hoy (el rombo sobra, CB7). */
  function sinRombo() {
    document.querySelectorAll('.tc-card').forEach((c) => {
      c.classList.remove('is-chance', 'is-ready');
      c.querySelector('.tc-now')?.remove();
      const n = c.querySelector('.tc-name');
      if (n && n.textContent.includes('Ahora')) n.textContent = n.closest('.tc-hit').title;
    });
    document.querySelectorAll('.tc-orden').forEach((o) => o.remove());
  }

  // ——— Números blancos ———
  const marks = [];
  function n(num, target, ax = 0.5, ay = 0.5, dx = 0, dy = 0) {
    marks.push([num, target, ax, ay, dx, dy]);
  }
  function placeMarks() {
    for (const [num, t, ax, ay, dx, dy] of marks) {
      let x;
      let y;
      if (Array.isArray(t)) {
        const r = stage.getBoundingClientRect();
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

  // ——— Piezas de la escena ———
  function badge(x, y, o) {
    return put(
      el(`<div class="mq-badge" style="--c:${FAM[o.fam]}">${o.label ? `<i>${o.label}</i>` : ''}${ring({ ...o, size: o.size || (MOV ? 34 : 40) })}</div>`),
      x,
      y,
    );
  }
  const big = (x, y, html, c) => put(el(`<div class="mq-big" style="--c:${c}">${html}</div>`), x, y);
  const crit = (x, y, num, sub) => put(el(`<div class="mq-crit">${num}<small>${sub}</small></div>`), x, y);
  const hint = (html, style, cls = '') => {
    const h = el(`<div class="mq-hint ${cls}">${html}</div>`);
    Object.assign(h.style, style);
    stage.append(h);
    return h;
  };
  const caja = (html, style) => {
    const h = el(`<div class="mq-caja">${html}</div>`);
    Object.assign(h.style, style);
    stage.append(h);
    return h;
  };

  function lenta(text) {
    stage.classList.add('is-lenta');
    stage.append(el('<div class="mq-lenta"></div>'));
    const t = el(`<div class="mq-lenta-tag">${text}</div>`);
    stage.append(t);
    return t;
  }

  // ——— T3.4: montar una lámina sobre la pantalla de pelea del jefe con la escena del visor ———
  let stage;
  let img;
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

  /** La pantalla de pelea del jefe `jefe` (su DOM, del juego) con la escena `esc` del visor. */
  async function setup(jefe, esc, where) {
    document.body.className = 'mq-lam';
    document.body.innerHTML = D.DOM[jefe][S];
    document.querySelector('.tc-tag')?.remove();
    document.querySelector('.fight-alerta')?.remove();
    stage = document.querySelector('.fight-stage');
    img = stage.querySelector('.fight-canvas');
    img.removeAttribute('style');
    img.classList.add('mq-visor');
    img.src = D.IMG[esc][S];
    await img.decode();
    if (where) document.querySelector('.fbar-where').innerHTML = `<span class="eyebrow">${where}</span>`;
    ov = el('<div class="mq-ov"></div>');
    stage.append(ov);
    cur = esc;
    measure(esc);
    return stage;
  }
  let cur;

  /** De píxeles de la escena a píxeles del hueco (la escena llena el hueco, pegada abajo). */
  function measure(esc, box = stage, top = null) {
    pos = D.POS[`${esc}-${S}`];
    const W = box.clientWidth;
    const H = box.clientHeight;
    const s = Math.max(W / pos.w, H / pos.h);
    const ox = (W - pos.w * s) / 2;
    const oy = top ?? H - pos.h * s;
    map = { W, H, s, P: (x, y) => [ox + x * s, oy + y * s] };
    svg = el(`<svg class="mq-suelo" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><defs></defs></svg>`);
    ov.append(svg);
  }

  // Dónde está cada uno (en px del hueco).
  const HX = { T: 0, Q: 1, C: 2, B: 3 };
  const heroFeet = (k) => map.P(pos.heroes[HX[k]], pos.feet);
  const heroHead = (k) => map.P(pos.heroes[HX[k]], pos.feet - 21);
  const foe = (who) => {
    const f = pos.foes[who];
    const [x, y] = map.P(f.x, f.feet);
    const [, top] = map.P(f.x, f.top);
    return { x, y, top, w: f.w * map.s };
  };
  const pp = () => map.s;

  /** La barra de arriba, rehecha: el jefe (cara del visor) y sus esbirros en el orden de la escena. */
  function barra(list) {
    return foeChips(list.map((f) => ({ ...f, face: D.CARA[f.cara] })));
  }

  /** Las tarjetas: botones de ataque y respuesta de cada uno (por defecto, recargando o listos). */
  function tarjetas(o = {}) {
    sinRombo();
    botones('T', { fill: 0.6, ...o.T?.[0] }, { lista: true, ...o.T?.[1] });
    botones('Q', { fill: 0.35, ...o.Q?.[0] }, { lista: true, ...o.Q?.[1] });
    botones('C', { fill: 0.5, ...o.C?.[0] }, { lista: true, ...o.C?.[1] });
    botones('B', { lista: true, ...o.B?.[0] }, { fill: 0.7, ...o.B?.[1] });
    // La barra y las tarjetas cambian de alto: se vuelve a medir el hueco antes de pintar encima.
    ov.innerHTML = '';
    measure(cur);
  }

  /** «Lo que hace» en cada fase (lo mismo que sale al tocar al enemigo). */
  function fases(f1, f2, nombre2, style) {
    const fila = (t, list) =>
      `<div style="display:flex;align-items:center;gap:6px;margin:4px 0;flex-wrap:wrap">${t}${list.map(([f, i, nm]) => `<span style="display:inline-flex;align-items:center;gap:3px;color:${FAM[f]}">${ic(i, FAM[f], 14)}${nm}</span>`).join('')}</div>`;
    return caja(
      `<h4>Lo que hace</h4>${fila('<b style="width:52px">Fase 1</b>', f1)}<div style="opacity:.6;margin-left:58px;font-size:11px">a media vida: «${nombre2}»</div>${fila('<b style="width:52px;color:#feae34">Fase 2</b>', f2)}`,
      MOV ? { left: '6px', top: '6px', maxWidth: '230px', fontSize: '11px' } : { left: '16px', bottom: '14px' },
    );
  }

  /** Paneles apilados (varias escenas en una lámina), cada uno enfocado en `focus` (y de la escena). */
  async function paneles(list) {
    document.body.className = 'mq-lam';
    document.body.innerHTML = `<div class="mq-panels" style="grid-template-rows:repeat(${list.length},1fr)"></div>`;
    const wrap = document.querySelector('.mq-panels');
    const out = [];
    for (const it of list) {
      const p = el('<div class="mq-panel"></div>');
      wrap.append(p);
      const im = el(`<img alt="" src="${D.IMG[it.esc][S]}">`);
      p.append(im);
      await im.decode();
      const W = p.clientWidth;
      const PH = p.clientHeight;
      const P0 = D.POS[`${it.esc}-${S}`];
      const s = W / P0.w;
      const top = Math.min(0, Math.max(PH - P0.h * s, PH * (MOV ? 0.78 : 0.74) - P0.feet * s));
      im.style.top = `${top}px`;
      stage = p;
      ov = el('<div class="mq-ov"></div>');
      p.append(ov);
      measure(it.esc, p, top);
      const c = it.cap ? el(`<div class="mq-cap">${it.cap}</div>`) : null;
      if (c) p.append(c);
      out.push({ p, cap: c, map, pos, svg, ov });
    }
    return out;
  }
  /** Vuelve a un panel ya montado (para pintar en él). */
  const en = (q) => {
    stage = q.p;
    map = q.map;
    pos = q.pos;
    svg = q.svg;
    ov = q.ov;
  };

  /** Una etiqueta pequeña en la escena (para las láminas de explicación). */
  const tag = (x, y, html, c = '#e9e4f2') =>
    put(el(`<div class="mq-tag" style="--c:${c}">${html}</div>`), x, y);

  /** Columna de luz de invocar (provisional: el efecto lo dibuja el agente de arte). */
  function columna(x, yTop, yBot, px, color) {
    const w = px * 6;
    add(`<rect x="${x - w / 2}" y="${yTop}" width="${w}" height="${yBot - yTop}" fill="${pat(color, px, 0.55)}"/>`);
    add(`<rect x="${x - w / 6}" y="${yTop}" width="${w / 3}" height="${yBot - yTop}" fill="${pat('#ffffff', px, 0.6)}"/>`);
    for (let i = 0; i < 7; i++) {
      const yy = yBot - ((i * 37) % 100) / 100 * (yBot - yTop);
      const xx = x + (((i * 53) % 9) - 4) * px * 1.4;
      add(`<rect x="${xx - px / 2}" y="${yy}" width="${px}" height="${px * 2}" fill="#fff"/>`);
    }
  }

  // ——— Las láminas ———
  const L = {};
  const ESQ = ['esqueleto0', 'esqueleto1', 'esqueleto2'];

  // (a) Cada jefe en el bioma de su lugar.
  L['a-biomas'] = async () => {
    document.body.className = 'mq-lam';
    const J = [
      ['bestia', 'La bestia de Hondogrís', 'el vado (río) → bosque', 'Encaja a medias: falta el vado (agua y piedras).', 'falta'],
      ['ahogado', 'El Rey Ahogado', 'la laguna Negra → marismas, con niebla', 'Encaja.', 'ok'],
      ['sierpe', 'La sierpe de Sierra Parda', 'la cueva de la Sierpe → sierra', 'Encaja a medias: falta la boca de la cueva.', 'falta'],
      ['jabali', 'El jabalí de ceniza', 'la loma de Ceniza → sierra al ocaso, con polvo', 'No encaja: faltan los pinares quemados y la ceniza.', 'no'],
      ['reina', 'La Reina de la Cripta', 'la cripta → ruinas, a medianoche', 'Encaja (sin la entrada de la cripta).', 'ok'],
      ['dragona', 'La dragona de la Corona Blanca', 'el glaciar → sierra, lo más lejos, nevando', 'Encaja; de noche y con nieve, la dragona apenas se lee.', 'falta'],
    ];
    document.body.innerHTML = `<div class="mq-grid">${J.map(
      ([id, nm, lugar, nota, k]) =>
        `<figure class="mq-fig is-${k}"><img alt="" src="${D.IMG[id][S]}"><figcaption><b>${nm}</b><span>${lugar}</span><em>${nota}</em></figcaption></figure>`,
    ).join('')}</div>`;
    await Promise.all([...document.images].map((i) => i.decode()));
    document.querySelectorAll('.mq-fig').forEach((f, i) => n(i + 1, f, 0, 0, 14, 14));
  };

  // (b) La bestia: fase 1, la Dentellada (una carga) contra Quiteria.
  L['b-bestia'] = async () => {
    await setup('bestia', 'bestia', 'El vado, de noche');
    const [chip] = barra([{ big: true, cara: 'bestia', name: 'La bestia de Hondogrís', hp: 71, trail: 76, num: '135/190', notch: true }]);
    const it = chipIntent(chip, { fam: 'uno', icon: 'carga', name: 'Dentellada', sub: 'a Quiteria · 3 s', secs: 3, frac: 0.75 });
    tarjetas({ T: [{}, { ahora: true }], B: [{}, { fill: 0.7 }] });
    marca('Q', 'uno', '3 s');
    const b = foe('bestia');
    const p = pp();
    const bd = badge(b.x, b.top - 4, { fam: 'uno', icon: 'carga', secs: 3, frac: 0.75, label: MOV ? '' : 'Dentellada' });
    const [qx, qy] = heroFeet('Q');
    linea(b.x - p * 12, b.y, qx, qy, 0.25, p);
    const [hx, hy] = heroHead('Q');
    const q = put(el(`<div class="mq-badge" style="--c:${FAM.uno}">${ic('debil', FAM.uno, MOV ? 14 : 18)}</div>`), hx, hy);
    const cj = fases([['arcano', 'zarpazo', 'Zarpazo'], ['uno', 'carga', 'Dentellada']], [['arcano', 'zarpazo', 'Zarpazo'], ['furia', 'furia', 'Furia']], '¡Se enfurece!');
    n(1, chip.querySelector('.fvida'), 0.5, 1, 0, 12);
    n(2, it, 1, 0.5, 8);
    n(3, bd, 1, 0.3, 8);
    n(4, [(b.x + qx) / 2, qy + p * 5]);
    n(5, q, 1, 0.5, 8);
    n(6, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
    n(7, cj, 1, 0, -6, 6);
  };

  // (c) El Rey Ahogado con sus dos ahogados: la Ola negra, a todos.
  L['c-ahogado'] = async () => {
    await setup('ahogado', 'ahogado', 'La laguna Negra, de noche');
    const chips = barra([
      { cara: 'ahogadito', name: 'Ahogado', hp: 80, mini: { fam: 'golpe', icon: 'golpe' } },
      { big: true, cara: 'ahogado', name: 'El Rey Ahogado', hp: 62, trail: 66, num: '81/130', notch: true },
      { cara: 'ahogadito', name: 'Ahogado', hp: 100, mini: { fam: 'golpe', icon: 'golpe' } },
    ]);
    const it = chipIntent(chips[1], { fam: 'arcano', icon: 'barrido', name: 'Ola negra', sub: 'a todos · 2 s', secs: 2, frac: 0.5 });
    tarjetas({ Q: [{}, { ahora: true }] });
    const p = pp();
    const r = foe('ahogado');
    const [x0, y] = heroFeet('B');
    const [x1] = heroFeet('T');
    zona((x0 + x1) / 2, y, (x1 - x0) / 2 + p * 11, p * 6, 0.5, p);
    const bd = badge(r.x, r.top - 4, { fam: 'arcano', icon: 'barrido', secs: 2, frac: 0.5, label: MOV ? '' : 'Ola negra' });
    const cj = fases([['arcano', 'barrido', 'Ola negra'], ['uno', 'agarre', 'Agarre']], [['uno', 'agarre', 'Agarre'], ['corte', 'invocar', 'Levanta a los suyos']], '¡Llama a los del fondo!');
    n(1, it, 1, 0.5, 8);
    n(2, chips[0], 0.5, 1, 0, 6);
    n(3, [(x0 + x1) / 2, y + p * 8]);
    n(4, bd, 1, 0.3, 8);
    n(5, card('Q').querySelector('.is-resp'), 1, 0, 0, -4);
    n(6, cj, 1, 0, -6, 6);
  };

  // (d) La sierpe, fase 2: muda la piel (una barrera). La Bola de fuego la rompe.
  L['d-sierpe'] = async () => {
    await setup('sierpe', 'sierpe', 'La cueva de la Sierpe, de noche');
    const [chip] = barra([{ big: true, cara: 'sierpe', name: 'La sierpe de Sierra Parda', fase: 'fase 2', hp: 46, trail: 51, num: '92/200', notch: true }]);
    const it = chipIntent(chip, { fam: 'arcano', icon: 'barrera', name: 'Muda la piel', sub: 'se cubre · 3 s', secs: 3, frac: 0.7 });
    tarjetas({ Q: [{ ahora: true, fam: 'arcano' }, { lista: true }] });
    const s = foe('sierpe');
    const bd = badge(s.x, s.top - 4, { fam: 'arcano', icon: 'barrera', secs: 3, frac: 0.7, label: MOV ? '' : 'Muda la piel' });
    circulo(s.x, s.y, pp() * 18, 0.3, pp(), '#e43b44');
    const ban = big(map.W * (MOV ? 0.5 : 0.36), MOV ? map.H * 0.4 : 110, '¡Muda la piel!<small>a media vida, fase 2</small>', ORO);
    const cj = fases([['arcano', 'barrido', 'Barrido'], ['veneno', 'veneno', 'Veneno']], [['veneno', 'veneno', 'Veneno'], ['arcano', 'barrera', 'Muda la piel']], '¡Muda la piel!');
    n(1, chip.querySelector('.mq-tagfase'), 1, 0.5, 8);
    n(2, ban, 0, 0.3, -14);
    n(3, bd, 1, 0.3, 8);
    n(4, [s.x + pp() * 18, s.y]);
    n(5, card('Q').querySelector('.mq-btn'), 0, 0, 4, -4);
    n(6, cj, 1, 0, -6, 6);
  };

  // (e) El jabalí de ceniza, fase 2: furioso, embiste a Casilda.
  L['e-jabali'] = async () => {
    await setup('jabali', 'jabali', 'La loma de Ceniza, al anochecer');
    const [chip] = barra([{ big: true, cara: 'jabali', name: 'El jabalí de ceniza', tag: 'furioso', fase: 'fase 2', hp: 38, trail: 44, num: '72/190', notch: true }]);
    const it = chipIntent(chip, { fam: 'uno', icon: 'carga', name: 'Embestida', sub: 'a Casilda · 2 s', secs: 2, frac: 0.5 });
    chip.querySelector('.fchip-name').insertAdjacentHTML('beforeend', ` <span class="mq-furia">${ic('furia', FAM.furia, 14)}</span>`);
    tarjetas({ T: [{}, { ahora: true }] });
    marca('C', 'uno', '2 s');
    const j = foe('jabali');
    const p = pp();
    const [cx, cy] = heroFeet('C');
    linea(j.x - p * 14, j.y, cx, cy, 0.5, p);
    const bd = badge(j.x, j.top - 4, { fam: 'uno', icon: 'carga', secs: 2, frac: 0.5, label: MOV ? '' : 'Embestida' });
    const ban = big(map.W * (MOV ? 0.5 : 0.36), MOV ? map.H * 0.4 : 110, `¡Escarba${MOV ? '<br>' : ' '}la ceniza!<small>fase 2: más fuerte y más deprisa</small>`, FAM.furia);
    const h = hint(
      `<b>Pose nueva</b> (encargo de arte): escarbar y soltar brasas al cambiar de fase. Hoy no existe: la maqueta no la pinta.`,
      MOV ? { left: '6px', right: '6px', bottom: '6px' } : { right: '16px', bottom: '14px', maxWidth: '330px' },
      'is-nota',
    );
    n(1, chip.querySelector('.mq-furia'), 1, 0.5, 8);
    n(2, ban, 0, 0.3, -14);
    n(3, [(j.x + cx) / 2, cy + p * 5]);
    n(4, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
    n(5, h, 1, 0, -6, 6);
    n(6, bd, 1, 0.3, 8);
  };

  // (f) La Reina de la Cripta: dos líneas (los esqueletos delante, ella detrás) y su Lamento.
  L['f-reina'] = async () => {
    await setup('reina', 'reina', 'La cripta de la Reina, a medianoche');
    const chips = barra([
      { cara: 'esqueleto', name: 'Esqueleto', hp: 70, mini: { fam: 'golpe', icon: 'golpe' } },
      { cara: 'esqueleto', name: 'Esqueleto', hp: 100, mini: { fam: 'golpe', icon: 'golpe' } },
      { cara: 'esqueleto', name: 'Esqueleto', hp: 90, mini: { fam: 'golpe', icon: 'golpe' } },
      { big: true, cara: 'reina', name: 'La Reina de la Cripta', tag: 'detrás', hp: 82, trail: 86, num: '107/130', notch: true },
    ]);
    const it = chipIntent(chips[3], { fam: 'arcano', icon: 'barrido', name: 'Lamento', sub: 'a todos · 3 s', secs: 3, frac: 0.7 });
    tarjetas({ Q: [{}, { ahora: true }] });
    const p = pp();
    const r = foe('reina');
    const [x0, y] = heroFeet('B');
    const [x1] = heroFeet('T');
    zona((x0 + x1) / 2, y, (x1 - x0) / 2 + p * 11, p * 6, 0.3, p);
    const bd = badge(r.x, r.top - 4, { fam: 'arcano', icon: 'barrido', secs: 3, frac: 0.7, label: MOV ? '' : 'Lamento' });
    const e0 = foe('esqueleto0');
    const e2 = foe('esqueleto2');
    add(`<path d="M${e0.x - p * 6} ${e0.y + p * 6} h${e2.x - e0.x + p * 12}" stroke="#e9e4f2" stroke-width="${p}" stroke-dasharray="${p * 2} ${p * 2}"/>`);
    add(`<path d="M${r.x - p * 8} ${r.y + p * 6} h${p * 16}" stroke="${ORO}" stroke-width="${p}" stroke-dasharray="${p * 2} ${p * 2}"/>`);
    const t1 = tag((e0.x + e2.x) / 2, e0.y + p * 10, '1.ª línea');
    const t2 = tag(r.x, r.y + p * 10, '2.ª línea', ORO);
    const cj = fases([['arcano', 'barrido', 'Lamento'], ['corte', 'invocar', 'Levanta a los suyos']], [['arcano', 'barrido', 'Lamento'], ['corte', 'conjuro', 'Conjuro']], '¡Despierta la cripta!');
    n(1, t1, 0.5, 1, 0, 12);
    n(2, t2, 0.5, 1, 0, 12);
    n(3, chips[0], 0.5, 1, 0, 6);
    n(4, it, 1, 0.5, 8);
    n(5, [(x0 + x1) / 2, y + p * 8]);
    n(6, card('Q').querySelector('.is-resp'), 1, 0, 0, -4);
    n(7, cj, 1, 0, -6, 6);
    void bd;
  };

  // (g) La dragona, fase 2 sin vuelo: no hay dibujos de vuelo; sigue en el suelo.
  L['g-dragona'] = async () => {
    await setup('dragona', 'dragona', 'La Corona Blanca, de noche y nevando');
    const [chip] = barra([{ big: true, cara: 'dragona', name: 'La dragona de la Corona Blanca', fase: 'fase 2', hp: 44, trail: 49, num: '106/240', notch: true }]);
    const it = chipIntent(chip, { fam: 'arcano', icon: 'ceniza', name: 'Lluvia de ceniza *', sub: 'a todos · 4 s', secs: 4, frac: 0.9 });
    tarjetas({ Q: [{}, { ahora: true }], T: [{ fill: 0.8 }, {}], B: [{ lista: true }, {}] });
    const p = pp();
    const d = foe('dragona');
    const [x0, y] = heroFeet('B');
    const [x1] = heroFeet('T');
    zona((x0 + x1) / 2, y, (x1 - x0) / 2 + p * 16, p * 8, 0.1, p);
    const bd = badge(d.x, d.top - 4, { fam: 'arcano', icon: 'ceniza', secs: 4, frac: 0.9, label: MOV ? '' : 'Lluvia' });
    const ban = big(map.W * (MOV ? 0.5 : 0.36), MOV ? map.H * 0.4 : 110, `¡Fase 2!<small>${MOV ? 'rótulo por decidir' : 'rótulo por decidir: sin vuelo, «¡Alza el vuelo!» no vale'}</small>`, ORO);
    const h = hint(
      `<b>Sin vuelo:</b> no hay dibujos de la dragona en el aire, así que no vuela y todos la alcanzan (Telmo y Bruno pegan como siempre). * Es dragona de hielo: «Aliento de fuego» y «Lluvia de ceniza» son nombres de la de las ruinas (duda).`,
      MOV ? { left: '6px', right: '6px', bottom: '6px' } : { right: '16px', bottom: '14px', maxWidth: '360px' },
      'is-nota',
    );
    n(1, chip.querySelector('.mq-tagfase'), 1, 0.5, 8);
    n(2, ban, 0, 0.3, -14);
    n(3, it, 1, 0.5, 8);
    n(4, [(x0 + x1) / 2, y + p * 9]);
    n(5, d.x ? bd : bd, 1, 0.3, 8);
    n(6, h, 1, 0, -6, 6);
  };

  // (h) Dos líneas también en los enemigos (CB8).
  L['h-dos-lineas'] = async () => {
    const [a, b] = await paneles([
      {
        esc: 'bandidos',
        cap: `<b>Una banda: el arquero, detrás</b>Matón, cabecilla y ganzúa delante, cada uno con su desplazamiento (no en fila ni apilados); el arquero, algo detrás.`,
      },
      {
        esc: 'reina',
        cap: `<b>Un jefe que lanza conjuros, detrás</b>Los tres esqueletos delante; la Reina, detrás de ellos.`,
      },
    ]);
    const marcar = (q, front, back) => {
      en(q);
      const p = pp();
      const f = front.map(foe);
      const r = foe(back);
      const minX = Math.min(...f.map((z) => z.x)) - p * 6;
      const maxX = Math.max(...f.map((z) => z.x)) + p * 6;
      const yy = Math.max(...f.map((z) => z.y)) + p * 5;
      add(`<path d="M${minX} ${yy} h${maxX - minX}" stroke="#e9e4f2" stroke-width="${p}" stroke-dasharray="${p * 2} ${p * 2}"/>`);
      add(`<path d="M${r.x - p * 8} ${yy} h${p * 16}" stroke="${ORO}" stroke-width="${p}" stroke-dasharray="${p * 2} ${p * 2}"/>`);
      for (const z of f) add(`<rect x="${z.x - p / 2}" y="${z.y}" width="${p}" height="${yy - z.y}" fill="#e9e4f2" opacity=".7"/>`);
      add(`<rect x="${r.x - p / 2}" y="${r.y}" width="${p}" height="${yy - r.y}" fill="${ORO}" opacity=".8"/>`);
      return [tag((minX + maxX) / 2, yy + p * 4, '1.ª línea'), tag(r.x, yy + p * 4, '2.ª línea', ORO)];
    };
    const [a1, a2] = marcar(a, ['maton0', 'cabecilla1', 'ganzua2'], 'arquero');
    const [b1, b2] = marcar(b, ESQ, 'reina');
    n(1, a1, 0.5, 1, 0, 10);
    n(2, a2, 0.5, 1, 0, 10);
    n(3, b1, 0.5, 1, 0, 10);
    n(4, b2, 0.5, 1, 0, 10);
  };

  // (i) Invocar: se levanta el caído o, si no hay, salen nuevos (con tope).
  L['i-invocar'] = async () => {
    const [a, b] = await paneles([
      {
        esc: 'invoca-caido',
        cap: `<b>Hay un esbirro caído: se levanta ese mismo</b>La Reina alza el cetro (círculo violeta bajo ella: se corta con <span class="k" style="--c:${FAM.corte}">Puñalada</span>); sobre el caído, una columna de luz violeta y se pone en pie.`,
      },
      {
        esc: 'invoca-nuevos',
        cap: `<b>No hay ninguno caído: salen nuevos, con tope</b>El Rey Ahogado saca del agua uno nuevo (ondas violetas en el agua y sube poco a poco). Con el tope lleno, no invoca.`,
      },
    ]);
    en(a);
    let p = pp();
    const r = foe('reina');
    circulo(r.x, r.y, p * 14, 0.75, p, '#e43b44');
    const c = foe('esqueleto1');
    columna(c.x, c.y - p * 34, c.y + p * 2, p, FAM.corte);
    const ta = tag(c.x, c.y - p * 38, 'se levanta', FAM.corte);
    const ra = badge(r.x, Math.max(r.top - 2, MOV ? 70 : 84), { fam: 'corte', icon: 'invocar', secs: 2, frac: 0.25, label: MOV ? '' : 'Levanta' });
    en(b);
    p = pp();
    const k = foe('ahogadito2');
    for (const [rx, op] of [[10, 0.9], [15, 0.6], [20, 0.35]])
      add(`<ellipse cx="${k.x}" cy="${k.y}" rx="${p * rx}" ry="${p * rx * 0.3}" fill="none" stroke="${FAM.corte}" stroke-width="${p}" opacity="${op}" stroke-dasharray="${p * 3} ${p * 2}"/>`);
    columna(k.x, k.y - p * 20, k.y, p, FAM.corte);
    const tb = tag(k.x, k.y + p * 5, 'nuevo · 3 de 3 (tope)', FAM.corte);
    const rk = foe('ahogado');
    const rb = badge(rk.x, Math.max(rk.top - 2, MOV ? 70 : 84), { fam: 'corte', icon: 'invocar', secs: 1, frac: 0.12, ya: true, label: MOV ? '' : 'Levanta' });
    n(1, ra, 1, 0.3, 8);
    n(2, ta, 1, 0.5, 8);
    n(3, rb, 1, 0.3, 8);
    n(4, tb, 0.5, 1, 0, 10);
  };

  // (j) La entrada: el grupo llega andando, el jefe espera y sale su nombre.
  L['j-entrada'] = async () => {
    await setup('bestia', 'entrada', 'El vado, de noche');
    const [chip] = barra([{ big: true, cara: 'bestia', name: 'La bestia de Hondogrís', hp: 100, num: '190/190', notch: true }]);
    tarjetas({ T: [{ fill: 0 }, {}], Q: [{ fill: 0 }, {}], C: [{ fill: 0 }, {}], B: [{ fill: 0 }, {}] });
    const b = foe('bestia');
    const ban = big(map.W * 0.5, MOV ? map.H * 0.22 : map.H * 0.28, 'La bestia de Hondogrís<small>el vado, de noche · tiene dos fases</small>', ORO);
    const [hx, hy] = heroFeet('C');
    const t1 = tag(hx, hy + pp() * 6, '→ llegan andando');
    n(1, t1, 0.5, 1, 0, 10);
    n(2, [b.x, b.top]);
    n(3, ban, 0.5, 1, 0, 10);
    n(4, chip.querySelector('.fvida'), 0.5, 1, 0, 12);
  };

  // (k) El final: ganan o pierden.
  L['k-final'] = async () => {
    const [a, b] = await paneles([
      { esc: 'gana', cap: '<b>Ganan</b>El jefe cae (su caída de siempre, a cámara lenta) y el grupo lo celebra; luego, el resultado.' },
      { esc: 'pierde', cap: '<b>Pierden</b>El grupo se retira andando y el jefe se queda en pie viéndolos marchar; luego, el resultado.' },
    ]);
    en(a);
    const ga = big(a.map.W * 0.5, a.p.clientHeight * 0.3, '¡La bestia ha caído!', '#63c74d');
    en(b);
    const gb = big(b.map.W * 0.5, b.p.clientHeight * 0.3, 'La bestia los ha hecho huir.', '#e43b44');
    n(1, ga, 0, 0.5, -12);
    n(2, gb, 0, 0.5, -12);
  };

  // (l) La cámara: el tamaño del jefe hoy y en el visor.
  L['l-camara'] = async () => {
    document.body.className = 'mq-lam';
    const caps = MOV
      ? [['hoy', 'Hoy: la arena (168 px de ancho a ×2,5)'], ['bestia', 'Visor: 140 × 207 a ×3']]
      : [['hoy', 'Hoy: la arena (224 px de ancho, ×5,7)'], ['bestia', 'Visor como en las expediciones: 320 × 141 a ×4'], ['cerca', 'Cámara de jefe: 256 × 113 a ×5']];
    document.body.innerHTML = `<div class="mq-panels" style="grid-template-rows:repeat(${caps.length},1fr)">${caps
      .map(([k, t]) => `<div class="mq-panel"><img alt="" class="mq-cam" data-k="${k}"><div class="mq-cap"><b>${t}</b></div></div>`)
      .join('')}</div>`;
    for (const im of document.querySelectorAll('.mq-cam')) {
      const k = im.dataset.k;
      im.src = k === 'hoy' ? D.HOYSTAGE[S] : k === 'cerca' ? D.IMG.cerca.esc : D.IMG.bestia[S];
      await im.decode();
      const p = im.parentElement;
      const s = p.clientWidth / im.naturalWidth;
      const ih = im.naturalHeight * s;
      im.style.top = `${Math.min(0, p.clientHeight * 0.85 - ih * (k === 'hoy' ? 0.92 : 0.82))}px`;
    }
    document.querySelectorAll('.mq-panel').forEach((p, i) => n(i + 1, p.querySelector('.mq-cap'), 1, 0.5, 10));
  };

  // ——— Textos de la página ———
  const CAP = {
    'a-biomas': {
      t: '(a) Cada jefe, en el bioma de su lugar',
      n: [
        'La bestia (el vado): bosque de noche. Falta el vado: agua y piedras que cruzar.',
        'El Rey Ahogado (la laguna Negra): marismas con niebla. Encaja.',
        'La sierpe (la cueva de la Sierpe): sierra. Falta la boca de la cueva.',
        'El jabalí de ceniza (la loma de Ceniza): sierra al ocaso con polvo, lo más cerca que hay. No encaja: faltan los pinares quemados y la ceniza.',
        'La Reina (la cripta): ruinas a medianoche. Encaja; la entrada de la cripta sería un añadido.',
        'La dragona (la Corona Blanca): sierra lo más lejos y nevando. Encaja, pero de noche y con nieve la dragona apenas se lee.',
      ],
    },
    'b-bestia': {
      t: '(b) La bestia de Hondogrís: fase 1, una carga',
      n: [
        'La marca de la fase a media vida, desde el principio (maquetas de T3.3, «e»).',
        'Su intención en la barra: Dentellada (carga, naranja), a Quiteria, en 3 s.',
        'El mismo icono y anillo sobre la bestia.',
        'La línea de carga en el suelo, hasta Quiteria.',
        'La diana sobre Quiteria y su tarjeta marcada.',
        'Interponerse (Telmo), «¡ahora!».',
        'Lo que hace en cada fase (fase 2, «¡Se enfurece!»: Zarpazo y Furia).',
      ],
    },
    'c-ahogado': {
      t: '(c) El Rey Ahogado con sus dos ahogados: Ola negra',
      n: [
        'La Ola negra (área, azul), a todos en 2 s.',
        'Los esbirros en la barra, en el orden de la escena, con su golpe de siempre (gris).',
        'La zona en el suelo, que se cierra.',
        'El icono sobre el Rey.',
        'Escudo arcano (Quiteria), «¡ahora!».',
        'Sus fases: la 2 («¡Llama a los del fondo!») levanta a los suyos (ver «i»).',
      ],
    },
    'd-sierpe': {
      t: '(d) La sierpe de Sierra Parda: fase 2, muda la piel',
      n: [
        'Pasada la marca: la chapa «fase 2».',
        'El rótulo al cambiar de fase.',
        'Lo nuevo: Muda la piel (barrera, azul), sobre ella misma.',
        'El círculo bajo la sierpe mientras se cubre.',
        'La Bola de fuego de Quiteria la rompe: «¡ahora!» en el ataque (con el icono de la familia).',
        'Lo que hace en cada fase.',
      ],
    },
    'e-jabali': {
      t: '(e) El jabalí de ceniza: fase 2, furioso',
      n: [
        'La Furia en la ficha (rojo: no se para, se aguanta).',
        'El rótulo de la fase 2.',
        'La Embestida a Casilda: línea de carga.',
        'Interponerse (Telmo), «¡ahora!».',
        'La pose de la fase («escarba la ceniza») no existe: al encargo de arte. Aquí no se pinta.',
        'El icono sobre el jabalí.',
      ],
    },
    'f-reina': {
      t: '(f) La Reina de la Cripta: dos líneas y el Lamento',
      n: [
        'La 1.ª línea: tres esqueletos, cada uno con su desplazamiento.',
        'La 2.ª línea: la Reina, que lanza conjuros, algo detrás (CB8).',
        'La barra, en el orden de la escena: los esqueletos y luego ella.',
        'El Lamento (área, azul), a todos en 3 s.',
        'La zona en el suelo.',
        'Escudo arcano, «¡ahora!».',
        'Sus fases: la 2 («¡Despierta la cripta!») trae un conjuro (violeta, se corta).',
      ],
    },
    'g-dragona': {
      t: '(g) La dragona de la Corona Blanca: fase 2 sin vuelo',
      n: [
        'Pasada la marca: la chapa «fase 2» (sin «en el aire»).',
        'El rótulo: «¡Alza el vuelo!» ya no vale. Nombre por decidir (duda).',
        'Lo nuevo de la fase: un área cada 7 s (azul).',
        'La zona en el suelo.',
        'El icono sobre la dragona: sigue en el suelo, y todos la alcanzan.',
        'Por qué no vuela y el problema de los nombres (es de hielo; los nombres son de la de ceniza).',
      ],
    },
    'h-dos-lineas': {
      t: '(h) Dos líneas también en los enemigos (CB8)',
      n: [
        'Banda: delante, matón, cabecilla y ganzúa, cada uno con su desplazamiento (adelante, atrás) para que no se apilen.',
        'Detrás, algo apartado, el arquero (pega de lejos).',
        'Jefe con esbirros: delante, los tres esqueletos.',
        'Detrás, la Reina (lanza conjuros). Para los héroes, lo mismo llega en F4 (T4.4).',
      ],
    },
    'i-invocar': {
      t: '(i) Invocar: el caído se levanta; si no hay, salen nuevos (con tope)',
      n: [
        'La Reina invoca: su intención (violeta, se corta) y el círculo bajo ella.',
        'Hay un esqueleto caído: ese mismo dibujo se levanta, con una columna de luz violeta (efecto provisional, para el agente de arte).',
        'El Rey Ahogado invoca sin ninguno caído…',
        '… y sale uno nuevo del agua (ondas y columna violeta), hasta el tope; con el tope lleno no lo intenta.',
      ],
    },
    'j-entrada': {
      t: '(j) La entrada',
      n: [
        'El grupo llega andando (el paisaje corre, como en las expediciones).',
        'El jefe, a la vista, esperando (su pose de carga como amenaza; un rugido propio sería pose nueva).',
        'El cartel con su nombre, el lugar y que tiene dos fases.',
        'La barra ya está, con la marca de la fase; la pelea empieza al llegar.',
      ],
    },
    'k-final': {
      t: '(k) El final',
      n: [
        'Ganan: el jefe en el suelo, el grupo lo celebra; el cartel con la frase del jefe (`jefes.yaml`).',
        'Pierden: se retiran andando; el jefe se queda en pie. Su frase.',
      ],
    },
    'l-camara': {
      t: '(l) La cámara: el tamaño del jefe',
      n: MOV
        ? ['Hoy, la arena.', 'El visor a ×3.']
        : [
            'Hoy, la arena: el jefe ocupa media pantalla.',
            'El visor tal cual (×4): el jefe sale a la mitad de tamaño que hoy.',
            'Cámara de jefe (×5): algo más cerca, sin perder el paisaje (recomendada).',
          ],
    },
  };

  const ORDER = Object.keys(CAP);
  const HOYS = ['bestia', 'ahogado', 'sierpe', 'jabali', 'reina', 'dragona'];

  async function doc() {
    document.body.className = 'mq-doc';
    const hoy = (k, t) =>
      D.HOY[`${k}-${t}`]
        ? `<div class="marco" style="width:${t === 'esc' ? 640 : 210}px;height:${t === 'esc' ? 380 : 430}px"><img alt="" src="${D.HOY[`${k}-${t}`]}" style="transform:scale(.5)"></div>`
        : '';
    let h = `<h1>Los jefes pelean en el visor · maquetas (T3.4)</h1>
      <p>Para aprobar antes de programar (CB11). Encima de la pantalla de pelea del jefe de hoy con Beta (el DOM y el CSS del juego), la escena es un fotograma del visor de las expediciones, con la interfaz de intenciones ya aprobada (T3.3). Los enemigos son sus dibujos calcados; los iconos, telegrafías y efectos, provisionales (agente de arte: <code>docs/encargos/arte-jefes-visor.md</code>). No hay poses nuevas pintadas. Cada lámina sola: <code>index.html?l=&lt;id&gt;&amp;s=esc|mov</code>.</p>
      <h2>Hoy: los seis jefes en la arena</h2>
      <div class="par">${HOYS.map((k) => hoy(k, 'esc') + hoy(k, 'mov')).join('')}</div>
      <h2>Hoy: la entrada y el final</h2>
      <div class="par">${hoy('entrada', 'esc') + hoy('entrada', 'mov') + hoy('final', 'esc') + hoy('final', 'mov')}</div>`;
    for (const id of ORDER) {
      const c = CAP[id];
      h += `<h2>${c.t}</h2><div class="par">
        <div class="marco" style="width:640px;height:380px"><iframe src="?l=${id}&s=esc" width="1280" height="760" style="transform:scale(.5)" loading="lazy"></iframe></div>
        <div class="marco" style="width:210px;height:430px"><iframe src="?l=${id}&s=mov" width="420" height="860" style="transform:scale(.5)" loading="lazy"></iframe></div>
      </div><ol>${c.n.map((x) => `<li>${x}</li>`).join('')}</ol>`;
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
