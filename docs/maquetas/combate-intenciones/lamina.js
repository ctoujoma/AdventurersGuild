/* Maquetas de intención y respuesta (T3.3). Lo monta `hacer.mjs` dentro de `index.html` con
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

  // ——— Las escenas: dónde está cada uno, en % del lienzo (medido en las capturas) ———
  const SC = {
    jefe: {
      art: { esc: 3.8, mov: 2.5 },
      esc: {
        h: { T: [51.3, 87], Q: [28.3, 87], C: [47.6, 87], B: [44.6, 87] },
        head: 68,
        foe: { feet: [75, 86], top: [74, 37] },
      },
      mov: {
        h: { T: [46, 93], Q: [14, 93], C: [40, 93], B: [35, 93] },
        head: 83,
        foe: { feet: [76, 93], top: [75, 72] },
      },
    },
    carga: {
      art: { esc: 3.8, mov: 2.5 },
      esc: {
        h: { T: [51.3, 87], Q: [28.3, 87], C: [47.6, 87], B: [44.6, 87] },
        head: 72,
        foe: { feet: [66, 86], top: [74, 37], head: [56, 60] },
      },
      mov: {
        h: { T: [44, 93], Q: [11, 93], C: [38, 93], B: [34, 93] },
        head: 85,
        foe: { feet: [66, 93], top: [70, 72], head: [53, 82] },
      },
    },
    visor: {
      art: { esc: 1, mov: 1 },
      esc: {
        h: { T: [47.5, 80], Q: [43, 80], C: [38.5, 80], B: [33.5, 80] },
        head: 67,
        b: { maton: [56.5, 80, 66], cabecilla: [60, 77, 64], ganzua: [63.5, 81, 68], arquero: [67.5, 79, 66] },
        drag: { feet: [64, 80], top: [64, 49] },
      },
      mov: {
        h: { T: [45, 76], Q: [35, 76], C: [25.5, 76], B: [16, 76] },
        head: 68.5,
        b: { maton: [62, 76, 67], cabecilla: [70, 75, 65], ganzua: [77, 77, 69], arquero: [85, 76, 67] },
        drag: { feet: [78, 76], top: [78, 57] },
      },
    },
  };

  // ——— Montar una lámina ———
  let stage;
  let img;
  let ov;
  let svg;
  let map;

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  async function setup(base, image) {
    document.body.className = 'mq-lam';
    document.body.innerHTML = D.BASE[base][S];
    // La pelea en directo (los mandos de la de jefe y sin el «Repetición»).
    const ctl = document.querySelector('.fctl');
    if (ctl && base === 'visor') ctl.replaceWith(el(D.FCTL[S]));
    document.querySelector('.tc-tag')?.remove();
    stage = document.querySelector('.fight-stage');
    img = stage.querySelector('.fight-canvas');
    img.src = typeof image === 'string' && image.startsWith('data:') ? image : D.IMG[image][S];
    await img.decode();
    ov = el('<div class="mq-ov"></div>');
    stage.append(ov);
    return stage;
  }

  function measure() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const s = Math.max(W / w, H / h);
    const dw = w * s;
    const dh = h * s;
    const ox = (W - dw) / 2;
    const oy = H - dh;
    map = { W, H, s, P: (x, y) => [ox + (x / 100) * dw, oy + (y / 100) * dh] };
    svg = el(
      `<svg class="mq-suelo" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><defs></defs></svg>`,
    );
    ov.append(svg);
  }

  const put = (node, x, y) => {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    ov.append(node);
    return node;
  };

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

  // Coordenadas de la escena en píxeles del escenario.
  const at = (sc, k) => map.P(...SC[sc][S].h[k]);
  const px = (sc) => map.s * SC[sc].art[S];

  /** El jefe de hoy en la barra, con su vida y la intención. */
  function jefeBar(o) {
    const chip = document.querySelector('.fchip.is-big');
    if (o.hp !== undefined) {
      chip.querySelector('.fvida i').style.width = `${o.hp}%`;
      chip.querySelector('.fvida s').style.width = `${o.trail ?? o.hp}%`;
      chip.querySelector('.fchip-num').textContent = `${Math.round((o.hp / 100) * 196)}/196`;
    }
    return chipIntent(chip, o);
  }

  const CUENTA = (s) =>
    `<h4>Cuenta atrás</h4><div class="fila">
      <span>${ring({ fam: 'uno', icon: 'carga', secs: 3, frac: 1, size: s })}<small>3 s</small></span>
      <span>${ring({ fam: 'uno', icon: 'carga', secs: 2, frac: 0.62, size: s })}<small>2 s</small></span>
      <span>${ring({ fam: 'uno', icon: 'carga', secs: 1, frac: 0.25, size: s, ya: true })}<small>late</small></span>
      <span>${ring({ fam: 'uno', icon: 'carga', size: s, roto: true })}<small>parada</small></span>
    </div>`;

  // ——— Las láminas ———
  const L = {};

  // (a) Un enemigo con su intención y cuenta atrás.
  L['a-intencion'] = async () => {
    await setup('jefe', 'jefe');
    sinRombo();
    const it = jefeBar({ fam: 'uno', icon: 'carga', name: 'Carga', sub: 'a Quiteria · 3 s', secs: 3, frac: 0.75 });
    marca('Q', 'uno', '3 s');
    botones('T', { fill: 0.6 }, { ahora: true });
    botones('Q', { fill: 0.3 }, { fill: 0.8, secs: '2 s' });
    botones('C', { fill: 0.45 }, { lista: true });
    botones('B', { lista: true }, { lista: true });
    measure();
    const p = px('jefe');
    const sc = SC.jefe[S];
    const [fx, fy] = map.P(...sc.foe.top);
    const b = badge(fx, fy - 6, { fam: 'uno', icon: 'carga', secs: 3, frac: 0.75, label: 'Carga' });
    const [qx, qy] = at('jefe', 'Q');
    const [bx, by] = map.P(...sc.foe.feet);
    linea(bx - p * 14, by, qx, qy, 0.25, p);
    const [, hy] = map.P(0, sc.head);
    const q = put(el(`<div class="mq-badge" style="--c:${FAM.uno}">${ic('debil', FAM.uno, MOV ? 16 : 20)}</div>`), qx, hy);
    const cj = caja(CUENTA(MOV ? 30 : 34), MOV ? { left: '8px', top: '10px' } : { left: '16px', bottom: '14px' });
    n(1, it, 0, 0.5, -8);
    n(2, b, 0, 0.3, -12);
    n(3, [qx + p * 12, qy - 4]);
    n(4, q, 1, 0.5, 8);
    n(5, card('Q'), 1, 0, -6, 4);
    n(6, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
    n(7, cj, 1, 0, -6, 6);
  };

  // (b) Telegrafías en el suelo: área, carga y conjuro.
  L['b-telegrafia'] = async () => {
    document.body.className = 'mq-lam';
    document.body.innerHTML = '<div class="mq-panels"></div>';
    const wrap = document.querySelector('.mq-panels');
    const panel = async (image, sc, focusY) => {
      const p = el('<div class="mq-panel"></div>');
      wrap.append(p);
      const im = el(`<img alt="" src="${D.IMG[image][S]}">`);
      p.append(im);
      await im.decode();
      const W = p.clientWidth;
      const PH = p.clientHeight;
      const s = W / im.naturalWidth;
      const ih = im.naturalHeight * s;
      const top = PH * (MOV ? 0.8 : 0.76) - (focusY / 100) * ih;
      im.style.top = `${top}px`;
      stage = p;
      ov = el('<div class="mq-ov"></div>');
      p.append(ov);
      svg = el(`<svg class="mq-suelo" viewBox="0 0 ${W} ${PH}" shape-rendering="crispEdges"><defs></defs></svg>`);
      ov.append(svg);
      map = { W, H: PH, s, P: (x, y) => [(x / 100) * W, top + (y / 100) * ih] };
      return { p, px: s * SC[sc].art[S] };
    };
    const cap = (p, html) => {
      const c = el(`<div class="mq-cap">${html}</div>`);
      p.append(c);
      return c;
    };
    // El icono del enemigo, sin salirse del panel ni taparse con el rótulo.
    const badgeIn = (p, c, x, y, o) => {
      const h = MOV ? 52 : 58;
      const r = c.getBoundingClientRect();
      const pr = p.getBoundingClientRect();
      const free = r.right - pr.left < x - 30 ? 8 : r.bottom - pr.top + 6;
      return badge(x, Math.max(y, free + h), o);
    };

    // 1 · Área: el aliento de la dragona.
    {
      const v = SC.visor[S];
      const { p, px: q } = await panel('dragona', 'visor', v.drag.feet[1]);
      const c = cap(
        p,
        `<b>Área · barrido, aliento, Lamento</b>Una zona en el suelo que se llena de fuera adentro; al cerrarse, pega a quien esté dentro. La para <span class="k" style="--c:${FAM.arcano}">Escudo arcano</span> (Quiteria).`,
      );
      const [x0] = map.P(v.h.B[0], 0);
      const [x1, y] = map.P(v.h.T[0], v.h.T[1]);
      const cx = (x0 + x1) / 2;
      zona(cx, y, (x1 - x0) / 2 + q * 11, q * 7, 0.55, q);
      const [dx, dy] = map.P(...v.drag.top);
      badgeIn(p, c, dx, dy - 4, { fam: 'arcano', icon: 'aliento', secs: 2, frac: 0.45, label: 'Aliento' });
    }
    // 2 · Carga: la bestia contra Quiteria.
    {
      const j = SC.jefe[S];
      const { p, px: q } = await panel('jefe', 'jefe', j.foe.feet[1]);
      const c = cap(
        p,
        `<b>Carga · a uno</b>Una banda del enemigo a su blanco que avanza con la cuenta, y la diana a los pies del blanco. La para <span class="k" style="--c:${FAM.uno}">Interponerse</span> (Telmo); si va a por Bruno, <span class="k" style="--c:${FAM.uno}">Esquivar</span>. Un tiro (el arquero) va por el aire, en puntos.`,
      );
      const [bx, by] = map.P(...j.foe.feet);
      const [qx, qy] = map.P(...j.h.Q);
      linea(bx - q * 14, by, qx, qy, 0.5, q);
      const [fx, fy] = map.P(...j.foe.top);
      badgeIn(p, c, fx, fy - 4, { fam: 'uno', icon: 'carga', secs: 2, frac: 0.5, label: 'Carga' });
    }
    // 3 · Conjuro (o cura): el cabecilla de los bandidos.
    {
      const v = SC.visor[S];
      const { p, px: q } = await panel('bandidos', 'visor', v.b.cabecilla[1]);
      const c = cap(
        p,
        `<b>Conjuro o cura · se corta</b>Un círculo de runas bajo quien lo lanza, que se va llenando. Lo cortan <span class="k" style="--c:${FAM.corte}">Puñalada</span> (Bruno) o <span class="k" style="--c:${FAM.corte}">Tiro certero</span> (explorador).`,
      );
      const [cx, cy] = map.P(v.b.cabecilla[0], v.b.cabecilla[1] + 2);
      circulo(cx, cy, q * 12, 0.4, q);
      const [, hy] = map.P(0, v.b.cabecilla[2]);
      badgeIn(p, c, cx, hy - 4, { fam: 'corte', icon: 'cura', secs: 4, frac: 0.6, label: 'Cura' });
    }
  };

  // (c) Las dos botoneras y qué pasa al tocar a un héroe.
  L['c-botones'] = async () => {
    await setup('jefe', 'jefe');
    sinRombo();
    jefeBar({ fam: 'uno', icon: 'carga', name: 'Carga', sub: 'a Quiteria · 2 s', secs: 2, frac: 0.6 });
    marca('Q', 'uno', '2 s');
    elegir('T');
    if (MOV) document.querySelector('.tc-list').classList.add('mq-ancha');
    botones('T', { fill: 0.6, secs: '3 s' }, { ahora: true });
    botones('Q', { lista: true }, { fill: 0.35 });
    botones('C', { fill: 0.45 }, { no: true, label: 'Sin veneno' });
    botones('B', { fill: 0.8 }, { lista: true });
    measure();
    const p = px('jefe');
    const sc = SC.jefe[S];
    const [fx, fy] = map.P(...sc.foe.top);
    badge(fx, fy - 6, { fam: 'uno', icon: 'carga', secs: 2, frac: 0.6 });
    const tag = lenta('Cámara lenta ×0,3 · toca fuera para seguir');
    const [tx, ty] = at('jefe', 'T');
    aro(tx, ty, p, '#fee761', false, 6);
    for (const k of ['C', 'B']) {
      const [x, y] = at('jefe', k);
      aro(x, y, p, '#e9e4f2', true, 5);
    }
    const [qx, qy] = at('jefe', 'Q');
    diana(qx, qy, p, FAM.uno, 8);
    const [, hy] = map.P(0, SC.jefe[S].head);
    const sug = put(el(`<div class="mq-badge" style="--c:${FAM.uno}"><i>¿la cubre?</i>${ic('interponerse', FAM.uno, MOV ? 16 : 20)}</div>`), qx, hy);
    const h = hint(
      `<b>Telmo</b> · toca a quién cubre con <span class="k" style="--c:${FAM.uno}">Interponerse</span> (Quiteria, a por quien va la carga, ya va marcada: tocar el botón otra vez la cubre). Toca un enemigo para cambiar a por quién va.`,
      MOV ? { left: '8px', right: '8px', top: '56px', maxWidth: 'none' } : { left: '16px', top: '62px' },
    );
    n(1, tag, 0, 0.5, -14);
    n(2, card('T'), 0, 0, 6, 4);
    n(3, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
    n(4, card('T').querySelector('.mq-btn'), 0, 0, 4, -4);
    n(5, sug, 1, 0.5, 10);
    n(6, h, 0, 0, 4, 4);
    n(7, card('C').querySelector('.is-resp'), 1, 0, 0, -4);
  };

  // (d) Respuesta correcta: la carga parada y el contraataque crítico.
  L['d-carga'] = async () => {
    await setup('jefe', 'carga');
    sinRombo();
    const it = jefeBar({ fam: 'uno', icon: 'carga', name: 'Carga', sub: '¡Parada!', roto: true, hp: 58, trail: 74 });
    elegir('T');
    botones('T', { contra: true, icon: 'golpe', label: MOV ? '¡Crítico!' : 'Contraataque' }, { fill: 0.04, secs: '14 s' });
    card('T').insertAdjacentHTML('beforeend', '<span class="mq-contra">crítico</span>');
    botones('Q', { lista: true }, { fill: 0.6 });
    botones('C', { fill: 0.7 }, { lista: true });
    botones('B', { fill: 0.2 }, { lista: true });
    measure();
    const p = px('carga');
    const sc = SC.carga[S];
    const [hx, hy] = map.P(...sc.foe.head);
    const [tx, ty] = at('carga', 'T');
    aro(tx, ty, p, FAM.uno, false, 7);
    chispa(hx - (MOV ? 12 : 26), hy + (MOV ? 18 : 40), p, FAM.uno);
    const st = big(hx - (MOV ? 30 : 120), hy - (MOV ? 84 : 140), '¡Parada!<small>Telmo se interpone<br>la bestia, aturdida</small>', FAM.uno);
    const c = crit(hx + (MOV ? 52 : 110), hy - (MOV ? 30 : 50), '31', '¡crítico!');
    const cj = caja(
      `<h4>Cómo va</h4>1 · La carga avisa (3 s).<br>2 · Interponerse a tiempo: <b style="color:${FAM.uno}">¡Parada!</b>, una pausa corta (0,3 s) y la bestia aturdida.<br>3 · El siguiente golpe de Telmo, <b style="color:#fee761">crítico</b>: el contraataque (sin rombo).`,
      MOV ? { left: '8px', top: '10px', width: '230px' } : { left: '16px', top: '14px', width: '300px' },
    );
    n(1, it, 0, 0.5, -8);
    n(2, st, 0, 0.5, -16);
    n(3, c, 1, 0.5, 12);
    n(4, card('T'), 0, 0, 6, 4);
    n(5, cj, 1, 0, -6, 6);
  };

  // (d2) El conjuro (o la cura) cortado.
  L['d2-corte'] = async () => {
    await setup('visor', 'bandidos');
    sinRombo();
    const where = document.querySelector('.fbar-where');
    if (where) where.innerHTML = '<span class="eyebrow">El camino del vado</span><b>Bandidos</b>';
    const chips = bandidosBar({
      cabecilla: { fam: 'corte', icon: 'cura', roto: true, frac: 0 },
      arquero: { fam: 'uno', icon: 'tiro', secs: 2, frac: 0.5 },
      ganzua: { fam: 'botin', icon: 'botin', secs: 6, frac: 0.9 },
    }, { cabecilla: 61 });
    marca('Q', 'uno', '2 s', 'tiro');
    elegir('B');
    botones('T', { fill: 0.6 }, { ahora: true });
    botones('Q', { lista: true }, { fill: 0.4 });
    botones('C', { fill: 0.3 }, { lista: true });
    botones('B', { contra: true, icon: 'golpe', label: MOV ? '¡Crítico!' : 'Contraataque' }, { lista: true });
    card('B').insertAdjacentHTML('beforeend', '<span class="mq-contra">crítico</span>');
    measure();
    const p = px('visor');
    const v = SC.visor[S];
    const [cx, cy] = map.P(v.b.cabecilla[0], v.b.cabecilla[1] + 2);
    // El círculo, roto: trozos sueltos.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = p * (12 + (i % 3) * 3);
      add(`<rect x="${cx + Math.cos(a) * r - p}" y="${cy + Math.sin(a) * r * 0.36 - p / 2}" width="${p * 2.5}" height="${p}" fill="${INK}"/>`);
      add(`<rect x="${cx + Math.cos(a) * r - p / 2}" y="${cy + Math.sin(a) * r * 0.36}" width="${p * 1.5}" height="${p * 0.6}" fill="${i % 2 ? '#fff' : '#e43b44'}"/>`);
    }
    chispa(cx, cy - p * 14, p, FAM.corte);
    const [, hy] = map.P(0, v.b.cabecilla[2]);
    const st = big(cx - (MOV ? 30 : 60), hy - (MOV ? 64 : 92), '¡Cortada!<small>Bruno le corta la cura</small>', FAM.corte);
    const c = crit(cx - (MOV ? 34 : 50), hy - (MOV ? 22 : 30), '24', '¡crítico!');
    // El arquero sigue apuntando a Quiteria.
    const [ax, ay] = map.P(...v.b.arquero);
    const [qx, qy] = at('visor', 'Q');
    const [, ah] = map.P(0, v.b.arquero[2]);
    badge(ax + (MOV ? 10 : 24), ah - 10, { fam: 'uno', icon: 'tiro', secs: 2, frac: 0.5, size: MOV ? 30 : 34 });
    tiro(ax, ah + p * 6, qx, qy - p * 14, p);
    diana(qx, qy, p, '#e43b44', 8);
    n(1, chips.cabecilla, 0.5, 1, 0, 8);
    n(2, st, 0, 0.5, -16);
    n(3, c, 1, 0.5, 12);
    n(4, card('B'), 0, 0, 6, 4);
    n(5, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
  };

  /** Los cuatro bandidos en la barra (en el orden de la escena, de delante atrás). */
  function bandidosBar(mini, hp = {}) {
    const v = SC.visor[S];
    const im = img;
    const W = im.naturalWidth;
    const H = im.naturalHeight;
    const face = (k) => {
      const [x, , top] = v.b[k];
      const w = MOV ? 12 : 14;
      return crop(im, Math.round((x / 100) * W - w / 2), Math.round((top / 100) * H) - 2, w, w);
    };
    const N = { maton: 'Matón', cabecilla: 'Cabecilla', ganzua: 'Ganzúa', arquero: 'Arquero' };
    const order = ['maton', 'cabecilla', 'ganzua', 'arquero'];
    const ul = document.querySelector('.fbar-foes');
    if (MOV) ul.classList.add('mq-cuatro');
    const lis = foeChips(
      order.map((k) => ({
        name: N[k],
        hp: hp[k] ?? 100,
        trail: hp[k] ? hp[k] + 18 : undefined,
        face: face(k),
        mini: mini[k] || { fam: 'golpe', icon: 'golpe', frac: 0 },
      })),
    );
    return Object.fromEntries(order.map((k, i) => [k, lis[i]]));
  }

  // (e) Un jefe con fase a media vida.
  L['e-fase'] = async () => {
    await setup('visor', 'ruinas');
    sinRombo();
    const [chip] = foeChips([
      { big: true, name: 'La Dragona de Ceniza', tag: 'en el aire', fase: 'fase 2', hp: 48, trail: 53, num: '115/240', notch: true, face: D.IMG.caraDragona },
    ]);
    const where = document.querySelector('.fbar-where');
    if (where) where.innerHTML = '<span class="eyebrow">Las ruinas, de día</span><b>Guardián</b>';
    const it = chipIntent(chip, { fam: 'arcano', icon: 'ceniza', name: 'Lluvia de ceniza', sub: 'a todos · 4 s', secs: 4, frac: 0.9 });
    botones('T', { no: true, label: 'No llega', icon: 'vuelo' }, { lista: true });
    botones('Q', { lista: true }, { ahora: true });
    botones('C', { fill: 0.5, secs: '3 s' }, { lista: true });
    botones('B', { no: true, label: 'No llega', icon: 'vuelo' }, { lista: true });
    measure();
    const p = px('visor');
    const v = SC.visor[S];
    // La dragona, en el aire (su dibujo, más arriba), y su sombra en el suelo.
    const [fx, fy] = map.P(MOV ? 72 : v.drag.feet[0] + 4, v.drag.feet[1]);
    const dr = document.createElement('img');
    dr.alt = '';
    dr.src = D.IMG.dragonaVuelo;
    dr.style.cssText = 'position:absolute;image-rendering:pixelated;z-index:6';
    await dr.decode();
    const k = map.s;
    const lift = (MOV ? 46 : 40) * k;
    dr.style.width = `${dr.naturalWidth * k}px`;
    dr.style.left = `${fx - 48 * k}px`;
    dr.style.top = `${fy - dr.naturalHeight * k - lift}px`;
    add(`<ellipse cx="${fx}" cy="${fy}" rx="${p * 20}" ry="${p * 4}" fill="${pat('#181425', p, 0.6)}"/>`);
    ov.append(dr);
    const [x0] = map.P(v.h.B[0], 0);
    const [x1, y] = map.P(v.h.T[0], v.h.T[1]);
    zona((x0 + x1) / 2, y, (x1 - x0) / 2 + p * 16, p * 8, 0.1, p);
    const ban = big(map.W * (MOV ? 0.5 : 0.3), MOV ? 40 : 130, '¡Alza el vuelo!<small>a media vida cambia lo que hace</small>', ORO);
    const fila = (t, list) =>
      `<div style="display:flex;align-items:center;gap:6px;margin:4px 0">${t}${list.map(([f, i, nm]) => `<span style="display:inline-flex;align-items:center;gap:3px;color:${FAM[f]}">${ic(i, FAM[f], 14)}${nm}</span>`).join('')}</div>`;
    const cj = caja(
      `<h4>Lo que hace</h4>${fila('<b style="width:58px">Fase 1</b>', [['uno', 'zarpazo', 'Zarpazo'], ['arcano', 'aliento', 'Aliento']])}<div style="opacity:.55;text-decoration:line-through;margin-left:64px;font-size:11px">hasta media vida</div>${fila('<b style="width:58px;color:#feae34">Fase 2</b>', [['corte', 'vuelo', 'Vuelo'], ['arcano', 'ceniza', 'Lluvia de ceniza'], ['furia', 'furia', 'Furia']])}`,
      MOV ? { left: '8px', bottom: '8px' } : { left: '16px', bottom: '14px' },
    );
    n(1, chip.querySelector('.fvida'), 0.5, 1, 0, 12);
    n(2, ban, 0, 0.3, -14);
    n(3, it, 1, 0.5, 8);
    n(4, dr, 0.85, 0.2);
    n(5, card('T').querySelector('.mq-btn'), 0, 0, 4, -4);
    n(6, card('Q').querySelector('.is-resp'), 1, 0, 0, -4);
    n(7, cj, 1, 0, -6, 6);
  };

  // (f) Varios enemigos a la vez (los bandidos, con sus tipos).
  L['f-varios'] = async () => {
    await setup('visor', 'bandidos');
    sinRombo();
    const where = document.querySelector('.fbar-where');
    if (where) where.innerHTML = '<span class="eyebrow">El camino del vado</span><b>Bandidos</b>';
    const chips = bandidosBar({
      cabecilla: { fam: 'corte', icon: 'cura', secs: 4, frac: 0.6 },
      arquero: { fam: 'uno', icon: 'tiro', secs: 2, frac: 0.35 },
      ganzua: { fam: 'botin', icon: 'botin', secs: 6, frac: 0.9 },
    });
    marca('Q', 'uno', '2 s', 'tiro');
    botones('T', { fill: 0.6 }, { ahora: true });
    botones('Q', { lista: true }, { fill: 0.4 });
    botones('C', { fill: 0.3 }, { lista: true });
    botones('B', { ahora: true }, { lista: true });
    measure();
    const p = px('visor');
    const v = SC.visor[S];
    // En la escena, solo las dos más próximas, en fila sobre el grupo con su palito.
    const [ax, ay] = map.P(...v.b.arquero);
    const [cx, cy] = map.P(v.b.cabecilla[0], v.b.cabecilla[1] + 2);
    const [, ah] = map.P(0, v.b.arquero[2]);
    const [, ch] = map.P(0, v.b.cabecilla[2]);
    const row = Math.min(ah, ch) - (MOV ? 46 : 64);
    const sz = MOV ? 30 : 36;
    const off = MOV ? 20 : 30;
    const b1 = badge(cx - off, row, { fam: 'corte', icon: 'cura', secs: 4, frac: 0.6, size: sz });
    const b2 = badge(ax + off, row, { fam: 'uno', icon: 'tiro', secs: 2, frac: 0.35, size: sz });
    for (const [bx, hx, hh, c] of [
      [cx - off, cx, ch, FAM.corte],
      [ax + off, ax, ah, FAM.uno],
    ]) {
      add(`<polyline points="${bx},${row + 2} ${bx},${row + 10} ${hx},${hh - 6}" fill="none" stroke="${INK}" stroke-width="5"/>`);
      add(`<polyline points="${bx},${row + 2} ${bx},${row + 10} ${hx},${hh - 6}" fill="none" stroke="${c}" stroke-width="2"/>`);
    }
    circulo(cx, cy, p * 11, 0.4, p);
    const [qx, qy] = at('visor', 'Q');
    tiro(ax, ah + p * 6, qx, qy - p * 14, p);
    diana(qx, qy, p, '#e43b44', 8);
    const cj = caja(
      `<h4>Con muchos</h4>· En la barra, todos y en el orden de la escena (de delante atrás).<br>· En la escena, solo las dos intenciones más próximas.<br>· El golpe de siempre, sin icono (gris en la barra).<br>· Tocar una ficha marca a su enemigo en la escena.`,
      MOV ? { left: '8px', top: '10px', width: '250px' } : { left: '16px', top: '14px', width: '330px' },
    );
    n(1, chips.maton, 0, 0.5, -6);
    n(2, chips.ganzua.querySelector('.mq-ring'), 1, 0, 2, -4);
    n(3, b2, 1, 0.5, 10);
    n(4, [qx - p * 12, qy + 6]);
    n(5, card('B').querySelector('.mq-btn'), 0, 0, 4, -4);
    n(6, cj, 1, 0, -6, 6);
  };

  // (g) Cómo aprende el jugador: la primera vez.
  L['g-primera'] = async () => {
    await setup('jefe', 'jefe');
    sinRombo();
    const it = jefeBar({ fam: 'uno', icon: 'carga', name: 'Carga', sub: 'a Quiteria · 3 s', secs: 3, frac: 1 });
    marca('Q', 'uno', '3 s');
    botones('T', { fill: 0.6 }, { ahora: true });
    botones('Q', { fill: 0.3 }, { fill: 0.8, secs: '2 s' });
    botones('C', { fill: 0.45 }, { lista: true });
    botones('B', { lista: true }, { lista: true });
    measure();
    const p = px('jefe');
    const sc = SC.jefe[S];
    const [fx, fy] = map.P(...sc.foe.top);
    badge(fx, fy - 6, { fam: 'uno', icon: 'carga', secs: 3, frac: 1, label: 'Carga' });
    const [bx, by] = map.P(...sc.foe.feet);
    const [qx, qy] = at('jefe', 'Q');
    linea(bx - p * 14, by, qx, qy, 0, p);
    const tag = lenta('En pausa · la primera vez de cada intención');
    const nota = hint(
      `<span class="mq-fausto"></span><span><b>Fausto</b><br>La bestia va a <span class="k" style="--c:${FAM.uno}">cargar</span> contra Quiteria: mira el icono naranja. Telmo puede ponerse delante: toca su botón naranja, <span class="k" style="--c:${FAM.uno}">Interponerse</span>.<span class="mq-acts"><button class="btn btn-gold" tabindex="-1">Entendido</button><button class="btn btn-wood" tabindex="-1">Ver todas</button></span></span>`,
      MOV ? { left: '8px', right: '8px', top: '52px', maxWidth: 'none' } : { left: '50%', top: '96px', transform: 'translateX(-50%)' },
      'is-nota',
    );
    // Un retrato cualquiera en el hueco de Fausto (el de la nota del tutorial).
    nota.querySelector('.mq-fausto').outerHTML =
      '<span class="mq-fausto" style="display:grid;place-items:center;font:20px var(--pixel);color:#ead4aa">F</span>';
    // Flechas al icono de la barra y al botón del mismo color.
    const flecha = (node, ax, ay, dy, ch) => {
      const r = node.getBoundingClientRect();
      const f = el(`<b class="mq-flecha">${ch}</b>`);
      f.style.left = `${r.left + r.width * ax}px`;
      f.style.top = `${r.top + r.height * ay + dy}px`;
      document.body.append(f);
    };
    await new Promise((r) => requestAnimationFrame(r));
    flecha(it, 0.17, 1, 14, '▲');
    flecha(card('T').querySelector('.is-resp'), 0.5, 0, -14, '▼');
    n(1, tag, 0, 0.5, -14);
    n(2, nota, 0, 0, 4, 4);
    n(3, it, 0, 0.5, -8);
    n(4, card('T').querySelector('.is-resp'), 1, 0, 0, -4);
    n(5, nota.querySelector('.btn-wood'), 1, 0.5, 12);
  };

  // (g2) La leyenda «Qué para qué» (el «?» de los mandos).
  L['g2-leyenda'] = async () => {
    await setup('jefe', 'jefe');
    sinRombo();
    jefeBar({ fam: 'uno', icon: 'carga', name: 'Carga', sub: 'a Quiteria · 3 s', secs: 3, frac: 0.75 });
    botones('T', { fill: 0.6 }, { ahora: true });
    botones('Q', { fill: 0.3 }, { fill: 0.8, secs: '2 s' });
    botones('C', { fill: 0.45 }, { lista: true });
    botones('B', { lista: true }, { lista: true });
    measure();
    const sc = SC.jefe[S];
    const [fx, fy] = map.P(...sc.foe.top);
    badge(fx, fy - 6, { fam: 'uno', icon: 'carga', secs: 3, frac: 0.75 });
    const help = document.querySelector('.fctl-help .btn');
    help?.setAttribute('aria-expanded', 'true');
    help?.setAttribute('aria-pressed', 'true');
    const chip = (f, t, falta) => `<span class="chip ${falta ? 'is-falta' : ''}" style="--c:${FAM[f]}">${t}</span>`;
    const row = (f, icons, title, what, who) =>
      `<tr style="--c:${FAM[f]}"><td class="ics">${icons.map((i) => ic(i, FAM[f], 16)).join(' ')}</td><td><b>${title}</b>${what}</td><td>${who}</td></tr>`;
    const ley = el(`<div class="mq-ley">
      <h3>Qué para qué</h3>
      <p>El color del icono de un enemigo es el del botón que lo para. Toca un enemigo para ver lo que sabe hacer.</p>
      <table>
        ${row('uno', ['carga', 'agarre', 'debil'], 'A uno', 'carga, agarre, tiro, a por el débil', `${chip('uno', 'Interponerse')}${MOV ? '' : '<br>'}${chip('uno', 'Esquivar')}`)}
        ${row('arcano', ['barrido', 'aliento', 'barrera'], 'Área y barrera', 'barrido, aliento, Lamento; la barrera la rompe lo arcano', `${chip('arcano', 'Escudo arcano')}${MOV ? '' : '<br>'}${chip('arcano', 'Bola de fuego')}`)}
        ${row('corte', ['conjuro', 'cura', 'invocar'], 'Se corta', 'conjuro, cura, invocar', `${chip('corte', 'Puñalada')}${MOV ? '' : '<br>'}${chip('corte', 'Tiro certero', true)}`)}
        ${row('veneno', ['veneno'], 'Veneno', 'quita vida poco a poco', chip('veneno', 'Purificar'))}
        ${row('botin', ['botin'], 'Huye con botín', 'tumbadlo antes de que salga', chip('corte', 'Marcar', true))}
        ${row('furia', ['furia'], 'Furia', 'por debajo del 30 %: pega más', '<span style="color:#a9b3c8">Nada la para: curad y cubríos</span>')}
      </table>
      <p class="pie">Apagado: lo que tu grupo no lleva (no hay explorador).</p>
    </div>`);
    (MOV ? stage : stage.closest('.fight')).append(ley);
    lenta('Cámara lenta mientras está abierta');
    n(1, help, 0.5, 1, 0, 10);
    n(2, ley.querySelector('p'), 0, 0.5, -10);
    n(3, ley.querySelector('tr .chip'), 1, 0.5, 10);
    n(4, ley.querySelector('.chip.is-falta'), 1, 0.5, 10);
  };

  // ——— Textos de la página ———
  const CAP = {
    'a-intencion': {
      t: '(a) Un enemigo con su intención y su cuenta atrás',
      n: [
        'En la barra, el hueco de la intención (T1.2) se llena: icono en su anillo (que se vacía con la cuenta), los segundos, el nombre y a por quién va.',
        'Sobre el enemigo en la escena, el mismo icono y anillo, encima de su barra fina. Sin texto en el móvil si no cabe.',
        'En el suelo, la telegrafía (aquí la línea de la carga; ver b).',
        'Sobre la cabeza del blanco, una diana del color de la intención.',
        'Su tarjeta también lo dice: borde y chapa de ese color con los segundos.',
        'El botón que la para (Interponerse, de Telmo) se enciende en el mismo color: «¡ahora!».',
        'La cuenta atrás: 8 trozos que se apagan; el último segundo late; al pararla, se rompe en gris.',
      ],
    },
    'b-telegrafia': {
      t: '(b) Telegrafía en el suelo: área, carga y conjuro',
      n: [
        'Área (barrido, aliento, Lamento): una zona roja que se llena de fuera adentro; al cerrarse, pega.',
        'Carga: una banda del enemigo a su blanco con flechas, que avanza con la cuenta, y la diana a sus pies.',
        'Conjuro o cura: un círculo de runas bajo quien lo lanza; las runas se encienden con la cuenta.',
        'Tramado al tamaño del píxel de la escena (sin transparencias, como pide el pixel art). El suelo siempre en rojo (peligro); el color de la familia va en el icono y el botón.',
      ],
    },
    'c-botones': {
      t: '(c) Las dos botoneras y qué pasa al tocar a un héroe',
      n: [
        'Tocar a un héroe (su tarjeta o él en la escena): cámara lenta al 30 % (CB6), bandas arriba y abajo y la escena algo apagada.',
        'Su tarjeta, con marco dorado (como hoy). En el móvil se ensancha para que quepan los nombres.',
        'La respuesta: franja de su color a la izquierda; se enciende entera con «¡ahora!» si hay una intención que para.',
        'El ataque, a la izquierda (el de hoy; si no lo tocas, lo lanza la IA). La recarga se llena de oro; lista, dorada.',
        'Los blancos posibles, con un aro en el suelo; el que toca (a por quien va la carga) ya va marcado: tocar el botón otra vez lo usa con él.',
        'Una línea dice qué hacer ahora (sin el párrafo fijo de antes).',
        'Lo que no se puede usar (Purificar sin veneno), apagado y con el motivo.',
      ],
    },
    'd-carga': {
      t: '(d) Respuesta correcta: la carga parada y el contraataque crítico',
      n: [
        'En la barra, la intención rota en gris y «¡Parada!» en su color.',
        '«¡Parada!» en la escena, el aro naranja bajo Telmo y la bestia aturdida un momento.',
        'El contraataque: el siguiente golpe de Telmo, crítico (amarillo, como los críticos de hoy). Sin rombo (CB7).',
        'Su tarjeta: la respuesta, recargando; el ataque, «Contraataque» en amarillo hasta que pega.',
        'La secuencia completa, en tres pasos.',
      ],
    },
    'd2-corte': {
      t: '(d) El conjuro (o la cura) cortado',
      n: [
        'La ficha del cabecilla: su intención rota (los bandidos no tienen brujo: el cabecilla se venda; con un conjuro, igual).',
        '«¡Cortada!» en violeta; el círculo del suelo, en trozos.',
        'El contraataque de Bruno, crítico.',
        'Su tarjeta, con «Contraataque».',
        'Las demás intenciones siguen: el arquero aún apunta a Quiteria y Telmo puede interponerse.',
      ],
    },
    'e-fase': {
      t: '(e) Un jefe con fase a media vida',
      n: [
        'La marca de la fase en su vida, desde el principio; al pasarla, la chapa «fase 2» y «en el aire».',
        'Un rótulo al cambiar de fase (con la pausa corta del golpe).',
        'Lo nuevo de la fase: Lluvia de ceniza (área, azul).',
        'Vuela: su dibujo más arriba y la sombra en el suelo (pose nueva para el agente de arte).',
        'Quien no la alcanza (cuerpo a cuerpo), apagado con el motivo.',
        'El Escudo arcano de Quiteria, «¡ahora!»; su Bola de fuego sí la alcanza.',
        'Lo que sabe hacer en cada fase (lo mismo que sale al tocar al enemigo).',
      ],
    },
    'f-varios': {
      t: '(f) Varios enemigos a la vez: los bandidos con sus tipos',
      n: [
        'En la barra, todos en el orden de la escena; la ficha pequeña lleva su intención en pequeño (el golpe de siempre, gris).',
        'Lo que aún tarda (la ganzúa se escabulle con la bolsa en 6 s) solo en la barra.',
        'En la escena, solo las dos más próximas, en fila sobre el grupo y con un palito hasta su dueño.',
        'El tiro del arquero va a Quiteria: línea y diana.',
        'Dos «¡ahora!» a la vez, cada uno de su color: Telmo (naranja, el tiro) y Bruno (violeta, la cura).',
        'Las reglas para que no se monte.',
      ],
    },
    'g-primera': {
      t: '(g) Cómo aprende el jugador: la primera vez',
      n: [
        'La primera vez de cada intención, la pelea se para (solo esa vez).',
        'Una nota corta con la voz del tutorial: qué va a hacer, qué botón la para y de qué color.',
        'Se ilumina el icono…',
        '… y el botón del mismo color.',
        '«Ver todas» abre la leyenda (g2). Ajustes › «Repetir tutoriales» las vuelve a enseñar.',
      ],
    },
    'g2-leyenda': {
      t: '(g) La leyenda «Qué para qué»',
      n: [
        'El «?» de los mandos (hoy, la ayuda de gestos) abre la leyenda, con la pelea en cámara lenta.',
        'La regla de un vistazo: el color del icono es el del botón que lo para.',
        'Cada familia con sus iconos y los botones que la paran, con el color de su franja.',
        'Lo que tu grupo no lleva, apagado: así se ve qué falta (aquí, sin explorador).',
      ],
    },
  };

  const ORDER = Object.keys(CAP);

  async function doc() {
    document.body.className = 'mq-doc';
    const hoy = (k, t) =>
      `<div class="marco" style="width:${t === 'esc' ? 640 : 210}px;height:${t === 'esc' ? 380 : 430}px"><img alt="" src="${D.HOY[`${k}-${t}`]}" style="transform:scale(.5)"></div>`;
    let h = `<h1>Intención y respuesta · maquetas (T3.3)</h1>
      <p>Para aprobar antes de programar (CB7). Pantallas de la pelea de hoy con Beta (el DOM y el CSS del juego), con lo nuevo encima. Los iconos son provisionales: los dibuja el agente de arte (<code>docs/encargos/arte-combate.md</code>). Cada lámina sola: <code>index.html?l=&lt;id&gt;&amp;s=esc|mov</code>.</p>
      <h2>Cómo se ve hoy</h2>
      <p>La pelea de jefe (arena), la de unos bandidos en el visor (como en las expediciones) y un guardián en el visor.</p>
      <div class="par">${['jefe', 'bandidos', 'guardian'].map((k) => hoy(k, 'esc') + hoy(k, 'mov')).join('')}</div>`;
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
