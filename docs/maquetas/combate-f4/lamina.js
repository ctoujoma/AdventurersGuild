/* Maquetas de F4 (T4.3, T4.4, T4.5, la pausa del principio y la cámara). `captura.mjs` abre el
 * juego de verdad, lleva cada pantalla a su sitio, inyecta este archivo y `lamina.css`, y llama a
 * `F4.<lámina>()`, que monta encima lo nuevo. `window.F4D`: las escenas (`IMG`) y dónde cae cada
 * uno en ellas (`POS`), de las maquetas de distribución. */
(() => {
  const D = window.F4D || { IMG: {}, POS: {} };
  const MOV = innerWidth < innerHeight;
  const S = MOV ? 'mov' : 'esc';
  const ORO = '#feae34';
  const INK = '#181425';

  // ——— Iconos provisionales (mapas de píxeles, como en las maquetas de T3.3) ———
  const ICONS = {
    candado: ['..###..', '.#...#.', '.#...#.', '#######', '###w###', '###w###', '#######'],
    mano: [
      '..#.....',
      '..#.....',
      '..#.#...',
      '..#.#.#.',
      '#.#####.',
      '#######.',
      '.######.',
      '..####..',
    ],
    ida: ['..####..', '.#....#.', '#......#', '#....###', '#.....#.', '.#......', '..####..'],
    camara: [
      '##.....##',
      '#.......#',
      '.........',
      '....#....',
      '...###...',
      '....#....',
      '.........',
      '#.......#',
      '##.....##',
    ],
    reloj: ['..###..', '.#.w.#.', '#..w..#', '#..ww.#', '#.....#', '.#...#.', '..###..'],
    check: ['.......#', '......##', '#....##.', '##..##..', '.####...', '..##....'],
    mas: ['..#..', '..#..', '#####', '..#..', '..#..'],
    duda: ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'],
    asa: ['#.#', '...', '#.#', '...', '#.#'],
    flecha: ['....#...', '....##..', '#######.', '########', '#######.', '....##..', '....#...'],
  };
  function ic(name, color = ORO, size = 16) {
    const rows = ICONS[name];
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
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) near = true;
        if (near) ink += `<rect x="${x}" y="${y}" width="1" height="1" fill="${INK}"/>`;
      }
    const k = size / (Math.max(w, h) + 2);
    return `<svg class="f4-ic" viewBox="-1 -1 ${w + 2} ${h + 2}" width="${Math.round((w + 2) * k)}" height="${Math.round((h + 2) * k)}" shape-rendering="crispEdges" aria-hidden="true">${ink}${fill}</svg>`;
  }

  // ——— Ayudas ———
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  const conTexto = (sel, txt) => $$(sel).find((e) => e.textContent.includes(txt));
  const rect = (e) => e.getBoundingClientRect();
  const fixed = (node, x, y) => {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    document.body.append(node);
    return node;
  };
  /** El retrato pintado (un lienzo) de quien lleve ese nombre dentro de `sel`, como imagen. */
  function retrato(sel, nombre) {
    const box = $$(sel).find((e) => e.textContent.includes(nombre));
    const c = box && $('canvas', box);
    try {
      return c ? c.toDataURL() : '';
    } catch {
      return '';
    }
  }
  /** Números blancos: [n, nodo o selector o [x, y], ax, ay, dx, dy]. */
  function marcas(lista) {
    for (const [num, t, ax = 0.5, ay = 0.5, dx = 0, dy = 0] of lista) {
      let x;
      let y;
      if (Array.isArray(t)) [x, y] = t;
      else {
        const node = typeof t === 'string' ? $(t) : t;
        if (!node) {
          console.log('SIN MARCA', num, t);
          continue;
        }
        const r = rect(node);
        x = r.left + r.width * ax;
        y = r.top + r.height * ay;
      }
      const m = el(`<b class="f4-n">${num}</b>`);
      fixed(
        m,
        Math.max(13, Math.min(innerWidth - 13, x + dx)),
        Math.max(13, Math.min(innerHeight - 13, y + dy)),
      );
    }
  }

  /**
   * Cambia el lienzo de la pelea por una escena de las maquetas de distribución (las dos líneas
   * de héroes, que aún no están en el juego) y devuelve cómo pasar de sus píxeles a la pantalla.
   */
  function escena(key, cls = '') {
    const c = $('.fight-canvas');
    const r = rect(c);
    const img = el(`<img class="fight-canvas pixel f4-escena ${cls}" alt="">`);
    img.src = D.IMG[key];
    img.style.width = `${r.width}px`;
    img.style.height = `${r.height}px`;
    c.replaceWith(img);
    const pos = D.POS[key];
    const s = Math.max(r.width / pos.w, r.height / pos.h);
    const ox = r.left + (r.width - pos.w * s) / 2;
    const oy = r.top + r.height - pos.h * s;
    const P = (x, y) => [ox + x * s, oy + y * s];
    return { img, r, pos, s, P };
  }
  /** Una capa fija sobre la escena (para el suelo, en coordenadas de pantalla). */
  function capa(r) {
    const c = el(`<div class="f4-capa"><svg></svg></div>`);
    c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.append(c);
    const svg = $('svg', c);
    const add = (html) => svg.insertAdjacentHTML('beforeend', html);
    const at = (node, x, y) => {
      node.style.left = `${x - r.left}px`;
      node.style.top = `${y - r.top}px`;
      c.append(node);
      return node;
    };
    const L = (x, y) => [x - r.left, y - r.top];
    return { c, add, at, L };
  }
  /** Un globo de explicación (de la interfaz nueva) en (x, y), por encima o por debajo. */
  const globo = (html, x, y, { arriba = true, ancho } = {}) => {
    const g = el(`<div class="f4-globo">${html}</div>`);
    if (ancho) g.style.maxWidth = `${ancho}px`;
    fixed(g, 0, 0);
    const r = rect(g);
    const gx = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2));
    const gy = arriba ? y - r.height - 10 : y + 10;
    g.style.left = `${gx}px`;
    g.style.top = `${gy}px`;
    return g;
  };

  // ——— (a) T4.4 · La formación en la hoja de la expedición ———
  function a() {
    const sheet = $('.expsheet');
    const R = (n) => retrato('.expsheet .pick', n);
    const hueco = (n, sub, cls = '') =>
      n
        ? `<div class="f4-hueco ${cls}" data-quien="${n}"><img src="${R(n)}" alt=""><span class="f4-hueco-b"><b>${n}</b>${sub}</span>${cls.includes('is-fijo') ? `<span class="f4-candado">${ic('candado', '#c0cbdc', 16)}</span>` : ''}</div>`
        : `<div class="f4-hueco is-vacio ${cls}">${cls.includes('is-destino') ? 'Suelta aquí' : 'libre'}</div>`;
    const sec = el(`
      <section class="f4-form">
        <h4 class="qs-sub">Formación <small>arrastra a cada uno a su fila</small></h4>
        <div class="f4-campo">
          <div class="f4-col is-detras">
            <span class="f4-col-t">Detrás<small>les llegan áreas y tiros</small></span>
            ${hueco('Quiteria', '<small>Maga · tira desde aquí</small>')}
            ${hueco('Ramiro', '<small class="is-fijo">Cobarde: siempre detrás</small><small class="is-ida">↻ sale, pega y vuelve · −26 %</small>', 'is-fijo')}
            ${hueco('', '', 'is-destino')}
            ${hueco('')}
          </div>
          <div class="f4-col is-delante">
            <span class="f4-col-t">Delante<small>cuerpo a cuerpo y cargas</small></span>
            ${hueco('Telmo', '<small>Guerrero</small>')}
            ${hueco('Rufo', '<small>Pícaro</small>', 'is-origen')}
            ${hueco('')}
            ${hueco('')}
          </div>
          <div class="f4-enemigo">Enemigos ▸</div>
        </div>
        <p class="f4-leyenda"><b>De serie:</b> guerrero y pícaro delante; maga, explorador y clérigo detrás; el cobarde, siempre detrás. Un cuerpo a cuerpo detrás sale, pega y vuelve: está más a salvo, pero pega menos.</p>
        <div class="f4-form-pie">
          <span class="tiny">Hasta 4 por fila.</span>
          <button class="btn btn-wood f4-serie">Como de serie</button>
        </div>
      </section>`);
    const pick = $('.expsheet .pick');
    // La rejilla de «Quién va» y, detrás, la formación.
    let grid = pick.parentElement;
    while (
      grid.parentElement &&
      !grid.parentElement.classList.contains('qs-scroll') &&
      grid.parentElement !== sheet
    )
      grid = grid.parentElement;
    grid.after(sec);
    // Que se vea «Quién va», la formación y el botón de salir.
    const sc = $('.expsheet .qs-scroll');
    const quien = conTexto('.expsheet .qs-sub', 'Quién va');
    sc.scrollTop = 0;
    // Abajo del todo de la formación, a ras del final de la hoja (con el botón de salir debajo).
    const send = $('.expsheet .qs-send');
    const tope = send ? rect(send).top : rect(sc).bottom;
    sc.scrollTop = Math.max(0, rect(sec).bottom - tope + 14);
    void quien;
    // El que se arrastra: Rufo, de delante a detrás.
    const dest = $('.f4-hueco.is-destino');
    const rd = rect(dest);
    const ghost = el(`<div class="f4-fantasma"><img src="${R('Rufo')}" alt=""><b>Rufo</b></div>`);
    fixed(ghost, rd.left + rd.width * 0.5, rd.top + 6);
    const rg = rect(ghost);
    fixed(
      el(`<span class="f4-mano">${ic('mano', '#ffffff', 26)}</span>`),
      rg.right - 16,
      rg.bottom - 8,
    );
    const txt =
      '<b>Rufo, detrás</b><br>Solo le llegan las áreas y los tiros. <span class="is-mal">Sale, pega y vuelve: −43 % de golpes</span>, y mientras está fuera le alcanzan las cargas.';
    if (MOV) {
      // En el móvil, encima de los huecos libres de delante.
      const libre = $$('.f4-col.is-delante .f4-hueco.is-vacio')[0];
      const rl = rect(libre);
      const g = globo(txt, rl.left + rl.width / 2, rl.top - 4, {
        arriba: false,
        ancho: rl.width + 10,
      });
      g.style.left = `${rl.left - 6}px`;
    } else {
      // En escritorio, a la izquierda de la hoja, a la altura del hueco.
      const g = globo(txt, 0, rd.top, { arriba: false, ancho: 260 });
      g.style.left = `${rect(sheet).left - rect(g).width - 18}px`;
      g.style.top = `${rd.top - 10}px`;
    }
    marcas([
      [1, '.f4-form .qs-sub', 0, 0.5, -14, 0],
      [2, '.f4-col.is-delante .f4-col-t', 0, 0.3, 8, 0],
      [3, '.f4-col.is-detras .f4-col-t', 0, 0.3, 8, 0],
      [4, '.f4-hueco.is-fijo .f4-candado', 1, 0.5, 14, 0],
      [5, ghost, 1, 0, 4, 0],
      [6, '.f4-serie', 0, 0.5, -14, 0],
    ]);
  }

  // ——— (b) La pausa del principio, con la formación en la escena ———
  /** Los huecos de cada línea en la escena (píxeles de escena; 4 por línea). */
  function huecos(pos) {
    const who = pos.who;
    const h0 = pos.lineas.h0;
    const h1 = pos.lineas.h1;
    const pie = who.Telmo.feet;
    // Detrás: los tres de la maqueta de distribución y un cuarto; delante: Telmo y tres libres.
    return {
      detras: [
        [who.Quiteria.x, who.Quiteria.feet, 'Quiteria'],
        [who.Casilda.x, who.Casilda.feet, 'Casilda'],
        [who.Bruno.x, who.Bruno.feet, 'Bruno'],
        [h1 + 3, pie - 11, ''],
      ],
      delante: [
        [h0, pie, 'Telmo'],
        [h0 + 9, pie - 7, ''],
        [h0 - 4, pie + 5, ''],
        [h0 + 5, pie - 13, ''],
      ],
    };
  }
  function pad(cv, P, s, [x, y], tipo) {
    const [cx, cy] = cv.L(...P(x, y));
    const rx = 7 * s;
    const ry = 2.4 * s;
    const st =
      tipo === 'lleno'
        ? `fill="rgb(254 174 52 / .18)" stroke="${ORO}" stroke-width="2"`
        : tipo === 'destino'
          ? `fill="rgb(99 199 77 / .25)" stroke="#63c74d" stroke-width="3" stroke-dasharray="6 4"`
          : tipo === 'detras'
            ? `fill="rgb(192 203 220 / .14)" stroke="#c0cbdc" stroke-width="2"`
            : `fill="none" stroke="rgb(255 255 255 / .55)" stroke-width="2" stroke-dasharray="5 4"`;
    cv.add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${st}/>`);
  }
  function b() {
    const E = escena(`p-bestia-${S}`, 'is-pausa');
    const { P, s, pos } = E;
    const cv = capa(E.r);
    const H = huecos(pos);
    const destino = H.delante[1];
    for (const h of H.detras)
      pad(cv, P, s, h, h[2] === 'Bruno' ? 'origen' : h[2] ? 'detras' : 'libre');
    for (const h of H.delante)
      pad(cv, P, s, h, h === destino ? 'destino' : h[2] ? 'lleno' : 'libre');
    // Rótulos de las filas, bajo los pies.
    const pie = Math.max(...H.detras.map((h) => h[1]), ...H.delante.map((h) => h[1]));
    // Uno a cada lado de la raya entre las dos líneas (en el móvil están muy juntas).
    const [mx0, dy] = P((pos.lineas.h0 + pos.lineas.h1) / 2, pie + 5);
    const det = cv.at(el(`<span class="f4-fila-t is-detras">Detrás</span>`), mx0 - 3, dy);
    det.style.transform = 'translateX(-100%)';
    const del = cv.at(el(`<span class="f4-fila-t">Delante</span>`), mx0 + 3, dy);
    del.style.transform = 'none';
    // Bruno, en el aire, camino del hueco libre de delante.
    const [bx, by] = P(pos.who.Bruno.x, pos.who.Bruno.feet);
    const [tx, ty] = P(destino[0], destino[1]);
    const mx = (bx + tx) / 2;
    const my = Math.min(by, ty) - 26 * s;
    cv.add(
      `<path d="M${cv.L(bx, by).join(',')} Q${cv.L(mx, my).join(',')} ${cv.L(tx, ty).join(',')}" fill="none" stroke="#63c74d" stroke-width="3" stroke-dasharray="7 5"/>`,
    );
    const foto = retrato('.tc-card', 'Bruno');
    const gx = mx + (tx - mx) * 0.35;
    const gy = my + 6 * s;
    const ghost = el(`<div class="f4-fantasma"><img src="${foto}" alt=""><b>Bruno</b></div>`);
    fixed(ghost, gx - 40, gy - 22);
    const rg = rect(ghost);
    fixed(
      el(`<span class="f4-mano">${ic('mano', '#ffffff', 26)}</span>`),
      rg.right - 16,
      rg.bottom - 8,
    );
    globo(
      '<b>Bruno, delante</b><br>Tira igual que desde atrás, pero <span class="is-mal">le llegan las cargas y el cuerpo a cuerpo</span>.',
      rg.left + rg.width / 2,
      rg.top,
      { ancho: MOV ? 220 : 260 },
    );
    // El cartel de la pausa, arriba de la escena.
    const pausa = el(
      `<div class="f4-pausa"><b>Coloca a los tuyos</b><p>Arrastra a cada héroe a su fila. La pelea empieza cuando pulses «Listo»; si no, en 24 s, tal como estén.</p></div>`,
    );
    fixed(pausa, E.r.left + E.r.width / 2, E.r.top + (MOV ? 34 : 44));
    // «En pausa» (el rótulo que ya existe en la pelea).
    if (!$('.fight-paused'))
      $('.fight-stage').append(el('<span class="fight-paused" aria-hidden="true">En pausa</span>'));
    // Los mandos: en la pausa, solo la cuenta atrás y «Listo».
    const fctl = $('.fctl');
    fctl.classList.add('is-f4');
    fctl.insertAdjacentHTML(
      'beforeend',
      `<span class="f4-cuenta">${ic('reloj', '#e9e4f2', 16)}<span>24 s</span><span class="f4-barra"><i style="width:80%"></i></span></span><button class="btn btn-gold f4-listo">¡Listo!</button>`,
    );
    // En las tarjetas, la fila de cada uno (donde va el orden de turno, que aún no cuenta).
    for (const card of $$('.tc-card')) {
      const tag = $('.tc-orden', card);
      if (!tag) continue;
      const n = $('.tc-name', card)?.textContent ?? '';
      tag.classList.add('f4-tc-fila');
      if (n === 'Telmo') tag.textContent = 'Delante';
      else if (n === 'Bruno') {
        tag.textContent = '→ Delante';
        tag.classList.add('is-cambia');
      } else {
        tag.textContent = 'Detrás';
        tag.classList.add('is-detras');
      }
    }
    marcas([
      [1, pausa, 0, 0, 0, 0],
      [2, '.f4-cuenta', 0, 0.5, -12, 0],
      [3, '.f4-listo', MOV ? 1 : 0.5, MOV ? 0.5 : 1, MOV ? 12 : 0, MOV ? 0 : 12],
      [4, '.f4-fila-t:not(.is-detras)', 1, 0.5, 14, 0],
      [5, '.f4-fila-t.is-detras', 0, 0.5, -14, 0],
      [6, ghost, 0, 0.5, -12, 0],
      [7, '.f4-tc-fila.is-cambia', 1, 0.5, 12, 0],
      [8, '.fight-paused', 0, 0.5, -14, 0],
    ]);
  }

  // ——— (c) La cámara ———
  /** c1: de serie, la cámara encuadra a todos (la Reina y sus esqueletos: dos líneas por bando). */
  function c1() {
    const E = escena(`p-reina-${S}`);
    const { P, pos } = E;
    const all = Object.values(pos.who);
    const x0 = Math.min(...all.map((u) => u.x - u.half)) - 3;
    const x1 = Math.max(...all.map((u) => u.x + u.half)) + 3;
    const y0 = Math.min(...all.map((u) => u.top)) - 3;
    const y1 = Math.max(...all.map((u) => u.feet)) + 3;
    const [ax, ay] = P(x0, y0);
    const [bx, by] = P(x1, y1);
    const m = el('<div class="f4-marco"></div>');
    m.style.cssText = `left:${ax}px;top:${ay}px;width:${bx - ax}px;height:${by - ay}px`;
    document.body.append(m);
    const pista = el(
      `<div class="f4-pista">${MOV ? 'Dos dedos: acercar o alejar' : 'Rueda del ratón: acercar o alejar'}</div>`,
    );
    fixed(pista, 0, 0);
    const rp = rect(pista);
    pista.style.left = `${E.r.left + E.r.width / 2 - rp.width / 2}px`;
    pista.style.top = `${E.r.bottom - rp.height - 12}px`;
    marcas([
      [1, m, 0, 0, 0, 0],
      [2, pista, 0, 0.5, -14, 0],
      [3, [E.r.right - 24, E.r.bottom - 22]],
    ]);
  }
  /** c2: zoom a mano (×8 en escritorio, ×5 en el móvil) y el botón para volver a la automática. */
  function c2() {
    const E = escena(`p-bestia-${S}`);
    const { r, pos } = E;
    const Z = MOV ? 5 / 3 : 1.6;
    const s2 = E.s * Z;
    const fx = (pos.who.Telmo.x + pos.who.bestia.x) / 2;
    const fy = pos.who.Telmo.feet - 14;
    let left = r.left + r.width / 2 - fx * s2;
    let top = r.top + r.height * 0.55 - fy * s2;
    left = Math.min(r.left, Math.max(r.right - pos.w * s2, left));
    top = Math.min(r.top, Math.max(r.bottom - pos.h * s2, top));
    const box = el('<div class="f4-zoom"><img alt=""></div>');
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    const img = $('img', box);
    img.src = E.img.src;
    img.style.cssText = `left:${left - r.left}px;top:${top - r.top}px;width:${pos.w * s2}px;height:${pos.h * s2}px`;
    document.body.append(box);
    const cam = el(
      `<div class="f4-camara"><span class="f4-chip">×${Math.round((MOV ? 3 : 5) * Z)} · a mano</span><button class="btn btn-wood f4-cam-btn">${ic('camara', ORO, 16)} Cámara automática</button></div>`,
    );
    fixed(cam, 0, 0);
    const rc = rect(cam);
    cam.style.left = `${r.right - rc.width - 12}px`;
    cam.style.top = `${r.bottom - rc.height - 12}px`;
    marcas([
      [1, '.f4-camara .f4-chip', 0, 0.5, -14, 0],
      [2, '.f4-cam-btn', 0.5, 0, 0, -12],
      [3, [r.left + 22, r.top + r.height * 0.72]],
    ]);
  }

  // ——— (d) T4.3 · Qué se juega ———
  /** d1: una emboscada grande en la expedición avisa: «Jugar» o «Que se las apañen». */
  function d1() {
    const card = $('.exp-card');
    $('.exp-card-title', card).innerHTML =
      '¡Emboscada! <span class="f4-chip is-aviso f4-importante">Pelea importante</span>';
    $('.exp-card-text', card).textContent =
      'Entre los helechos, la manada les ha ido cerrando el paso: seis lobos, y no hay por dónde salir.';
    const subj = $('.speaker.is-scene .speaker-name', card);
    if (subj) subj.textContent = 'Seis lobos';
    $('.exp-card-options', card).innerHTML = `
      <button class="btn btn-gold exp-option f4-jugar"><span>Jugar</span><span class="exp-option-hint">En directo: empieza en pausa para que los coloques</span></button>
      <button class="btn btn-wood exp-option f4-solos"><span>Que se las apañen</span><span class="exp-option-hint">Pelean solos con sus tácticas; luego la ves en el diario</span></button>`;
    card.scrollIntoView({ block: 'end' });
    const time = $('.exp-card-time .tiny', card);
    if (time)
      time.textContent = 'Aguantan espalda con espalda: si no dices nada en 2 horas, pelean solos.';
    marcas([
      [1, '.f4-importante', 1, 0.5, 14, 0],
      [2, '.f4-jugar', 1, 0, -14, 12],
      [3, '.f4-solos', 1, 0, -14, 12],
      [4, '.exp-card-time', 0, 0.5, -14, 0],
    ]);
  }
  /** d2: el ajuste para que avisen todas. */
  function d2() {
    const auto = conTexto('label.set-check', 'Auto');
    const nuevo = el(`
      <label class="set-check f4-set-nuevo">
        <input type="checkbox">
        <span>Avisar de todas las peleas de las expediciones
          <small>Sin marcar, solo avisan las importantes (guardianes, emboscadas grandes y élites); las demás se resuelven solas y quedan en el diario con «Ver la pelea».</small>
        </span>
      </label>`);
    auto.after(nuevo);
    const sc = nuevo.closest('.qs-scroll') || nuevo.parentElement;
    nuevo.scrollIntoView({ block: 'center' });
    if (sc) sc.scrollTop += 0;
    marcas([
      [1, nuevo, 0, 0.5, -16, 0],
      [2, auto, 0, 0.5, -16, 0],
    ]);
  }

  // ——— (e) T4.5 · En la pelea: lo que lleva y sus tácticas (ficha del héroe) ———
  function pestana() {
    const segs = $('.herocard .segs');
    const [ficha, ropa] = $$('button', segs);
    const on = ficha.className;
    const off = ropa.className;
    // La pestaña nueva, con lo de la que está puesta; «Ficha», como la que no.
    const nueva = ficha.cloneNode(false);
    nueva.innerHTML = `${ic('flecha', INK, 14)}<span>En la pelea</span>`;
    for (const a of [...ficha.attributes]) ficha.removeAttribute(a.name);
    for (const a of [...ropa.attributes]) ficha.setAttribute(a.name, a.value);
    void on;
    void off;
    segs.append(nueva);
    segs.style.gridTemplateColumns = 'repeat(3, 1fr)';
    // Lo de la pestaña «Ficha» se esconde.
    const sc = segs.closest('.qs-scroll');
    let past = false;
    for (const k of [...sc.children]) {
      if (k === segs) {
        past = true;
        continue;
      }
      if (past) k.style.display = 'none';
    }
    return { sc, nueva };
  }
  function e1() {
    const rows = $$('.herokit-row');
    const ia = rows[0] ? $('svg', rows[0]).outerHTML : ic('duda');
    const ir = rows[1] ? $('svg', rows[1]).outerHTML : ic('duda');
    const ca = rows[0]?.style.getPropertyValue('--c') || ORO;
    const cr = rows[1]?.style.getPropertyValue('--c') || '#63c74d';
    const { sc, nueva } = pestana();
    const hab = (icon, nombre, sub, cls, c) =>
      `<div class="f4-hab ${cls}" style="--c:${c}">${cls.includes('is-puesta') ? `<span class="f4-check">${ic('check', c, 18)}</span>` : ''}${icon}<b>${nombre}</b><small>${sub}</small></div>`;
    const cerrada = (q) =>
      hab(ic('candado', '#8b9bb4', 16), q, 'Se abre con el nivel', 'is-cerrada', '#5a6988');
    sc.append(
      el(`
      <section class="f4-seg-pelea">
        <h4 class="ficha-sec">Su ataque · el botón de arriba</h4>
        <div class="f4-abanico">
          ${hab(ia, 'Curar', 'Lleva este', 'is-puesta', ca)}
          ${cerrada('Otro ataque')}
          ${cerrada('Otro más')}
        </div>
        <p class="f4-hab-txt" style="--c:${ca}"><b>Curar</b> · cura al que esté peor del grupo. Si no lo tocas, lo lanza ella cuando dicen sus tácticas.</p>
        <h4 class="ficha-sec">Su respuesta · el de abajo</h4>
        <div class="f4-abanico">
          ${hab(ir, 'Purificar', 'Para el veneno', 'is-puesta', cr)}
          ${cerrada('Otra respuesta')}
          ${cerrada('Otra más')}
        </div>
        <p class="f4-hab-txt" style="--c:${cr}"><b>Purificar</b> · para el veneno y lo quita; si no hay, levanta a un caído (una vez por pelea).</p>
        <h4 class="ficha-sec">Tácticas</h4>
        <p class="tiny">3 reglas, las de serie de la clériga. <a class="linklike">Cambiarlas</a></p>
      </section>`),
    );
    marcas([
      [1, nueva, 0.5, 0, 0, -8],
      [2, '.f4-hab.is-puesta', 0, 0, 0, 0],
      [3, '.f4-hab.is-cerrada', 1, 0, 0, 0],
      [4, $$('.f4-abanico')[1], 0, 0, -6, 0],
      [5, '.f4-seg-pelea .linklike', 1, 0.5, 14, 0],
    ]);
  }
  function e2() {
    const rows = $$('.herokit-row');
    const ca = rows[0]?.style.getPropertyValue('--c') || ORO;
    const cr = rows[1]?.style.getPropertyValue('--c') || '#63c74d';
    const { sc, nueva } = pestana();
    const regla = (n, cond, acc, c, cls = '', extra = '') =>
      `<li class="f4-regla ${cls}"><span class="f4-regla-n">${n}</span><span class="f4-regla-f">${cond}<span>→</span><span class="f4-sel is-acc" style="--c:${c}">${acc}</span>${extra}</span><span class="f4-regla-x">${ic('asa', '#8b9bb4', 12)}</span></li>`;
    sc.append(
      el(`
      <section class="f4-seg-pelea">
        <h4 class="ficha-sec">Tácticas · lo que hace cuando no la tocas</h4>
        <p class="tiny">Las sigue en las peleas que se resuelven solas, en los encargos y con «Auto». Mira de arriba abajo y hace la primera que se cumpla; tocarla en la pelea siempre manda.</p>
        <ol class="f4-reglas">
          ${regla(1, '<span class="f4-sel is-abierto f4-cond">Si alguno de los suyos baja de 50 %</span>', 'Curar', ca, 'is-tocada', '<span class="f4-chip is-aviso">cambiada</span>')}
          ${regla(2, '<span class="f4-sel">Si un enemigo avisa de algo que para</span>', 'Purificar', cr)}
          ${regla(3, '<span class="f4-sel">Si alguien lleva un rato en el suelo</span>', 'Purificar', cr)}
        </ol>
        <div class="f4-tac-pie">
          <button class="btn btn-wood f4-mas">${ic('mas', ORO, 12)} Añadir regla</button>
          <button class="btn btn-wood f4-serie">Volver a las de serie</button>
        </div>
      </section>`),
    );
    const menu = el(`
      <div class="f4-menu">
        <span>En cuanto esté listo</span>
        <span class="is-on">Si alguno de los suyos baja de… <small>50 % · − / +</small></span>
        <span>Si un enemigo avisa de algo que para su botón</span>
        <span>Si alguien de los suyos lleva un rato en el suelo</span>
      </div>`);
    // El desplegable, dentro de la regla (abre hacia abajo y empuja las demás).
    $('.f4-regla.is-tocada').append(menu);
    // Que se vean las tácticas enteras (en el móvil no cabe la cabecera de la ficha).
    sc.scrollTop = 0;
    const sec = $('.f4-seg-pelea');
    sc.scrollTop = Math.max(0, rect(sec).bottom - rect(sc).bottom + 12);
    marcas([
      [1, nueva, 0.5, 0, 0, -8],
      [2, '.f4-regla.is-tocada', 0, 0, 0, 0],
      [3, menu, 1, 0.5, -4, 0],
      [4, '.f4-regla .f4-regla-x', 0.5, 0, 0, -6],
      [5, '.f4-mas', 0, 0.5, -10, 0],
      [6, '.f4-serie', 1, 0.5, 10, 0],
    ]);
  }

  window.F4 = { a, b, c1, c2, d1, d2, e1, e2 };
})();
