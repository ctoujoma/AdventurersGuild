// La sala de habilidades: el árbol (propuesta A) para investigar. Reglas, costes y nombre, de la
// propuesta del agente de la sala (rama claude/stoic-noether-u9qqil), aún por aprobar.
Object.assign(ICONS, {
  reloj: ['#######', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#.#.#.', '#######'],
  atras: ['...#...', '..##...', '.######', '#######', '.######', '..##...', '...#...'],
  sube: ['...#...', '..###..', '.#####.', '...#...', '...#...'],
  roble: ['...#####...', '..#######..', '.#########.', '.#########.', '..###w###..', '.....w.....', '.....w.....', '....www....'],
  moneda: ['.####.', '##ww##', '#w##w#', '#w##w#', '##ww##', '.####.'],
  hierba: ['....##', '.#.##.', '.####.', '..##..', '..#...', '..#...'],
  cristal: ['..##..', '.#w##.', '.#w##.', '.####.', '.####.', '..##..'],
});
ARBOL.picaro = {
  raiz: [
    E(1, 'punalada', 'Puñalada', 'rojo', 'punal', 10, 'rápido', 'Un golpe por la espalda: el triple de daño. Remata al que está tocado.'),
    P('esquiva', 'Esquiva', 'esquivar', 'Esquiva más golpes.'),
    R(1, 'esquivar', 'Esquivar', 'rojo', 'esquivar', 8, 'el', 'Se aparta y contraataca con un crítico.'),
  ],
  ramas: {
    sombra: { n: 'Sombra', tx: 'Marca, tropieza y desaparece', nodos: [
      E(5, 'bajo', 'Golpe bajo', 'morado', 'punal', 12, 'rápido', 'El doble de daño y lo marca: recibe más un rato.'),
      R(5, 'zancadilla', 'Zancadilla', 'amarillo', 'certero', 9, 'contra', 'Salta hasta él, lo hace tropezar y le roba vida.'),
      E(8, 'danza', 'Danza de hojas', 'azul', 'punal', 14, 'medio', 'Casi un golpe a cada uno de la segunda línea.'),
      M(10, 'punalada', 'Puñalada', 'punal'),
      R(12, 'escapista', 'Escapista', 'morado', 'esquivar', 10, 'el', 'Se escurre y queda oculto un momento.'), X(15, 'x1'),
    ] },
    ponzona: { n: 'Ponzoña', tx: 'Daño que dura', nodos: [
      E(5, 'hoja', 'Hoja envenenada', 'verde', 'veneno', 12, 'rápido', 'Su golpe y, además, veneno.'),
      R(5, 'antidoto', 'Antídoto', 'verde', 'purificar', 12, 'grupo', 'Un frasco que lo deja inmune a lo verde un rato.'),
      E(8, 'cuchillo', 'Cuchillo arrojadizo', 'naranja', 'punal', 10, 'rápido', 'Más de una vez y media de daño al de más atrás.'),
      M(10, 'hoja', 'Hoja envenenada', 'veneno'),
      R(12, 'vuelo', 'Atrapar al vuelo', 'naranja', 'esquivar', 9, 'el', 'Coge el cuchillo o la flecha y se lo devuelve.'), X(15, 'x2'),
    ] },
  },
};
ARBOL.explorador = {
  raiz: [
    E(1, 'apuntado', 'Disparo apuntado', 'naranja', 'certero', 12, 'medio', 'Más del doble de daño a uno, a cualquier línea, sin fallo.'),
    P('lejos', 'De lejos', 'tiro', 'Pega desde atrás, y su golpe no falla.'),
    R(1, 'certero', 'Tiro certero', 'amarillo', 'certero', 9, 'contra', 'Lo interrumpe de un tiro y lo marca.'),
  ],
  ramas: {
    arquero: { n: 'Arquero', tx: 'Dispara a todos y desde lejos', nodos: [
      E(5, 'lluvia', 'Lluvia de flechas', 'azul', 'tiro', 14, 'lento', 'Algo menos que su golpe a todos.'),
      R(5, 'rodar', 'Rodar', 'naranja', 'esquivar', 8, 'el', 'Rueda fuera del tiro y recarga la mitad de su especial.'),
      E(8, 'flecha', 'Flecha incendiaria', 'verde', 'fuego', 12, 'medio', 'Daño normal, y quema.'),
      M(10, 'apuntado', 'Disparo apuntado', 'certero'),
      R(12, 'tierra', '¡Cuerpo a tierra!', 'azul', 'escudo', 10, 'grupo', 'Avisa a tiempo, y el grupo esquiva más un rato.'), X(15, 'x1'),
    ] },
    trampero: { n: 'Trampero', tx: 'Prepara el terreno', nodos: [
      E(5, 'trampa', 'Trampa', 'morado', 'agarre', 12, 'medio', 'Poco daño, pero lo deja aturdido más rato que nadie.'),
      R(5, 'atras', 'Paso atrás', 'rojo', 'esquivar', 8, 'el', 'Retrocede a tiempo, y su siguiente disparo es crítico.'),
      E(8, 'silbido', 'Silbido de caza', 'amarillo', 'debil', 14, 'rápido', 'Sin daño: lo marca, y todos le pegan más.'),
      M(10, 'certero', 'Tiro certero', 'certero'),
      { ...R(12, 'hierbas', 'Hierbas', 'verde', 'purificar', 12, 'grupo', 'Un emplasto que regenera vida unos segundos.'), hallado: 1 }, X(15, 'x2'),
    ] },
  },
};
// Para probar: un secreto de verdad en el árbol de la maga.
{ const a = ARBOL.maga.ramas.arcano.nodos; a[a.findIndex((x) => x.id === 'disipar')] = S(12, 'disipar'); }

const COSTE = { 5: [150, 1, 0, 0], 8: [350, 2, 3, 0], 10: [600, 2, 5, 0], 12: [1000, 3, 0, 2], 15: [2000, 4, 0, 4] };
const TOPE = [0, 8, 12, 15];
const CLASE = [
  ['guerrero', 'Guerrero', 'interponerse', 'Telmo', 9, 'guerrero'],
  ['picaro', 'Pícaro', 'punal', 'Ramiro', 6],
  ['maga', 'Mago', 'fuego', 'Quiteria', 15, 'maga'],
  ['cleriga', 'Clérigo', 'curar', 'Rosalía', 5, 'cleriga'],
  ['explorador', 'Explorador', 'tiro', null, 5],
];
const mundo = () => ({
  sala: 2, oro: 1840, hierbas: 6, cristal: 2,
  hecho: new Set(['guerrero:provocar', 'guerrero:tajo', 'maga:rayo', 'maga:parpadeo', 'maga:varita', 'maga:escarcha', 'maga:contra', 'maga:baston', 'maga:barrera', 'maga:m_escudo', 'explorador:lluvia', 'cleriga:bendicion', 'cleriga:castigo']),
  curso: [['guerrero:muro', 0.4, 1], ['picaro:bajo', 1, 1]],
  cola: ['picaro:antidoto'],
});
const dias = (d) => (d <= 0.5 ? 'medio día' : `${Math.ceil(d)} ${Math.ceil(d) === 1 ? 'día' : 'días'}`);
const pieza = (k) => { const [c, id] = k.split(':'); const a = ARBOL[c]; return [...a.raiz, ...Object.values(a.ramas).flatMap((r) => r.nodos)].find((x) => x.id === id); };
const nombreClase = (c) => CLASE.find((x) => x[0] === c)[1];
const ES = {
  hecho: ['lleva', 'Investigado'], curso: ['curso', 'Investigando'], cola: ['curso', 'En espera'], puede: ['abierto', 'Se puede investigar'],
  sala: ['nivel', 'Falta nivel de sala'], oculto: ['oculto', 'Sin ver'], secreto: ['secreto', 'Secreto'], pronto: ['pronto', 'Próximamente'],
};

class Sala extends Proto {
  pon(o) {
    this.w = o.w; this.cls = o.cls || 'guerrero'; this.verCola = o.verCola || false; this.vuelve = o.vuelve || null;
    super.pon({ hero: 'telmo', sel: null, ...o, p: 'S', sala: null });
    this.clase(this.cls); this.mira = o.mira || Object.keys(this.arbol.ramas)[0];
    this.fresco = true; this.pinta();
  }
  clase(c) {
    const [, n, , hn, lv, cara] = CLASE.find((x) => x[0] === c);
    this.cls = c; this.h = { n: hn, clase: n, lv, cara, arbol: c, rama: null, inv: new Set(), ran: {} };
    this.mira = Object.keys(ARBOL[c].ramas)[0];
  }
  key(x) { return `${this.cls}:${x.id}`; }
  letrero() { const h = this.h; return h.n ? `${h.cara ? `<img src="{{${h.cara}}}" alt="">` : '<i class="sincara"></i>'}${h.n} · nivel ${h.lv}` : '<i class="sincara"></i>Hasta aquí se vio'; }
  viva(lv, xs) { return xs.some((x) => this.w.hecho.has(this.key(x))); }
  est(x) {
    const w = this.w, k = this.key(x);
    if (x.lv === 1 || w.hecho.has(k)) return 'hecho';
    if (x.k === 'X') return 'pronto';
    if (w.curso.some((c) => c[0] === k)) return 'curso';
    if (w.cola.includes(k)) return 'cola';
    if (!x.hallado && this.h.lv < x.lv) return 'oculto';
    if (x.k === 'S') return 'secreto';
    return TOPE[w.sala] < x.lv ? 'sala' : 'puede';
  }
  estado(x) { return ES[this.est(x)][0]; }
  pide(x) { const [o, , h, c] = COSTE[x.lv], w = this.w; return [w.oro >= o, w.hierbas >= h, w.cristal >= c]; }
  coste(x) {
    const [o, d, h, c] = COSTE[x.lv], ok = this.pide(x);
    const una = (i, col, n, si) => (n ? `<span class="${si ? '' : 'corto'}">${svg(i, col, 1.5)}${n}</span>` : '');
    return `<span class="coste">${una('moneda', '#feae34', o.toLocaleString('es'), ok[0])}${una('hierba', '#63c74d', h, ok[1])}${una('cristal', '#0099db', c, ok[2])}<span>${svg('reloj', 'var(--suave)', 1.5, false)}${dias(d)}</span></span>`;
  }
  dibujo(x) {
    const e = this.est(x), y = e === 'oculto' ? { ...x, k: 'S', i: 'duda', c: 'gris' } : x;
    const c = this.w.curso.find((z) => z[0] === this.key(x)), q = this.w.cola.indexOf(this.key(x));
    const pct = c ? 100 * (1 - c[1] / c[2]) : 0;
    return ficha(y, ES[e][0]) + (e === 'curso' ? `<i class="prog" style="--p:${pct}%"></i>` : e === 'cola' ? `<i class="turno">${q + 1}º</i>` : '');
  }
  nodo(x) {
    const e = this.est(x), c = this.w.curso.find((z) => z[0] === this.key(x));
    const nom = { oculto: ' ', secreto: 'Secreto', pronto: 'Pronto' }[e] || x.n;
    const pie = e === 'puede' ? `<em class="${this.pide(x).every(Boolean) ? '' : 'corto'}">${svg('moneda', '#feae34', 1.5)}${COSTE[x.lv][0].toLocaleString('es')}</em>` : e === 'curso' ? `<em>${dias(c[1])}</em>` : '';
    return `<button class="n n-${ES[e][0]} s-${e} ${this.sel === x.id ? 'sel' : ''}" data-a="sel" data-v="${x.id}" aria-label="${e === 'oculto' ? 'Habilidad sin ver' : x.largo || x.n}: ${ES[e][1]}"><span class="fw">${this.dibujo(x)}</span><span class="nom">${nom}${pie}</span></button>`;
  }
  detalle() {
    const x = this.sel && this.busca(this.sel);
    if (!x) return '';
    const e = this.est(x), w = this.w, h = this.h, cl = h.clase.toLowerCase();
    const tapa = e === 'oculto' || e === 'secreto';
    const c = w.curso.find((z) => z[0] === this.key(x));
    const req = [];
    if (tapa || e === 'sala' || e === 'puede') {
      if (x.hallado) req.push([true, 'Pergamino encontrado']);
      else req.push([e !== 'oculto', `Un ${cl} de nivel ${x.lv} para verlo`]);
      if (e === 'secreto') req.push([false, 'Encontrar su pergamino']);
      const s = TOPE.findIndex((t) => t >= x.lv);
      if (s > 1) req.push([w.sala >= s, `Sala a nivel ${s}`]);
    }
    const lib = w.curso.length < w.sala, paga = e === 'puede' && this.pide(x).every(Boolean);
    let bot = '';
    if (e === 'puede') bot = paga ? `<button class="b-oro" data-a="inv" data-v="${x.id}">${lib ? 'Investigar' : 'Poner en espera'}</button>` : '<span class="ya-l">No llega: falta lo marcado en rojo</span>';
    if (e === 'cola') bot = `<button class="b-liso" data-a="saca" data-v="${this.key(x)}">Quitar de la espera</button>`;
    const quienes = Object.values(HEROE).filter((z) => z.arbol === this.cls);
    const si = [...new Set(quienes.filter((z) => z.lv >= x.lv).map((z) => z.n))];
    const ayuda = x.lv === 1 ? 'Todos la tienen desde el principio.' : tapa || x.k === 'X' ? '' : si.length ? `${x.k === 'M' ? 'La tendrá ya' : 'La podrá llevar ya'}: ${si.join(', ')}.` : `Nadie la puede llevar aún: pide nivel ${x.lv}.`;
    return `<section class="det" aria-live="polite"><div class="d-c"><span class="fw">${this.dibujo(x)}</span><div><h4>${e === 'oculto' ? 'Aún no se ha visto' : e === 'secreto' ? 'Habilidad secreta' : x.largo || x.n}</h4><p class="tipo">${tapa ? `Nivel ${x.lv}` : `${x.c !== 'gris' ? `<i class="cuad" style="background:${hex(x.c)}"></i>` : ''}${TIPO[x.k]}${x.c !== 'gris' ? ` · ${COLOR[x.c][1].toLowerCase()}, ${COLOR[x.c][2]}` : ''}`}</p></div><button class="b-x" data-a="cierra" aria-label="Cerrar el detalle">${svg('equis', 'currentColor', 1.5, false)}</button></div>
      ${tapa ? '' : `<p class="tx">${x.tx}</p>`}
      ${x.cd && !tapa ? `<p class="datos"><span>Recarga <b>${x.cd} s</b></span>${x.q ? `<span>${quien(x.q)} ${QUIEN[x.q]}</span>` : ''}</p>` : ''}
      ${req.length ? `<ul class="reqs">${req.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? svg('hecho', 'currentColor', 1.5, false) : '<i></i>'}${t}</li>`).join('')}</ul>` : ''}
      ${['puede', 'sala'].includes(e) ? `<div class="pagar">${this.coste(x)}</div>` : ''}
      ${e === 'curso' ? `<div class="barra"><i style="width:${100 * (1 - c[1] / c[2])}%"></i></div><p class="datos"><span>Falta <b>${dias(c[1])}</b></span></p>` : ''}
      ${ayuda && e !== 'hecho' ? `<p class="ayuda">${ayuda}</p>` : ''}
      <div class="bots">${e === 'hecho' ? `<span class="ya-l">${svg('hecho', 'currentColor', 1.5, false)}La tiene toda la clase</span>` : ''}${bot}</div></section>`;
  }
  puestos() {
    const w = this.w;
    const uno = (i) => {
      const c = w.curso[i];
      if (i >= w.sala) return `<div class="pu cerr"><small>Puesto ${i + 1}</small>${svg('candado', 'var(--suave)', 2, false)}<span>Amplía la sala</span></div>`;
      if (!c) return `<div class="pu libre"><small>Puesto ${i + 1}</small>${svg('mas', 'var(--suave)', 2.5, false)}<span>Libre</span></div>`;
      const x = pieza(c[0]);
      return `<button class="pu" data-a="ir" data-v="${c[0]}"><small>${nombreClase(c[0].split(':')[0])}</small>${ficha(x, 'abierto', 'sola')}<span>${x.n}</span><div class="barra"><i style="width:${100 * (1 - c[1] / c[2])}%"></i></div></button>`;
    };
    return `<div class="puestos">${[0, 1, 2].map(uno).join('')}<button class="pu ${this.verCola ? 'on' : ''}" data-a="cola" data-v="1" aria-expanded="${this.verCola}"><small>En espera</small><b class="num">${w.cola.length}</b><span>${this.verCola ? 'Cerrar' : 'Ver'}</span></button></div>${this.verCola ? `<ol class="espera">${w.cola.map((k, i) => { const x = pieza(k); return `<li>${ficha(x, 'abierto', 'sola')}<span><b>${x.n}</b><small>${nombreClase(k.split(':')[0])} · ${dias(COSTE[x.lv][1])}</small></span><button class="b-x" data-a="sube" data-v="${k}" aria-label="Subir ${x.n}" ${i ? '' : 'disabled'}>${svg('sube', 'currentColor', 2, false)}</button><button class="b-x" data-a="saca" data-v="${k}" aria-label="Quitar ${x.n}">${svg('equis', 'currentColor', 1.5, false)}</button></li>`; }).join('') || '<li class="nada">Lo que pongas en espera entra solo cuando quede un puesto libre.</li>'}</ol>` : ''}`;
  }
  clases() {
    return `<div class="clases" role="group" aria-label="Clases">${CLASE.map(([c, n, i]) => { const ns = Object.values(ARBOL[c].ramas).flatMap((r) => r.nodos).filter((x) => x.k !== 'X'); const t = ns.filter((x) => this.w.hecho.has(`${c}:${x.id}`)).length; return `<button data-a="clase" data-v="${c}" class="${this.cls === c ? 'on' : ''}" aria-pressed="${this.cls === c}" aria-label="${n}, ${t} de ${ns.length}">${svg(i, this.cls === c ? '#fff' : 'var(--suave)', 2)}<span>${t}/${ns.length}</span></button>`; }).join('')}</div>`;
  }
  cuenta(k) { const ns = this.arbol.ramas[k].nodos.filter((x) => x.k !== 'X'); return `${ns.filter((x) => this.w.hecho.has(this.key(x))).length}/${ns.length}`; }
  copa(k) { return `<div class="scroll arb" data-s="arb" data-r="${k}"><div class="ley"><span>Especiales</span><span>Reacciones</span></div>${this.tronco(k)}</div>`; }
  hace(a, v) {
    const w = this.w;
    this.fresco = false;
    if (a === 'sel') { this.sel = v; this.verCola = false; }
    else if (a === 'cola') { this.verCola = !this.verCola; this.sel = null; }
    else if (a === 'clase') { this.clase(v); this.sel = null; this.verCola = false; this.fresco = true; }
    else if (a === 'mira') { this.mira = v; this.sel = null; this.fresco = true; }
    else if (a === 'ir') { this.va(v); return; }
    else if (a === 'inv') {
      const x = this.busca(v), [o, d, h, c] = COSTE[x.lv];
      w.oro -= o; w.hierbas -= h; w.cristal -= c;
      const ya = w.curso.length < w.sala;
      if (ya) w.curso.push([this.key(x), d, d]); else w.cola.push(this.key(x));
      this.di(ya ? `Investigando ${x.n}: ${dias(d)}` : `${x.n}, en espera`);
    } else if (a === 'saca') {
      const x = pieza(v), [o, , h, c] = COSTE[x.lv];
      w.oro += o; w.hierbas += h; w.cristal += c; w.cola = w.cola.filter((k) => k !== v);
      this.di(`${x.n}, fuera. Se devuelve lo pagado`);
    } else if (a === 'sube') { const i = w.cola.indexOf(v); if (i > 0) [w.cola[i - 1], w.cola[i]] = [w.cola[i], w.cola[i - 1]]; }
    else if (a === 'atras') { this.vuelve.fn(); return; }
    else if (a === 'panel') { this.di('Aquí se cierra la sala'); }
    else return super.hace(a, v);
    this.pinta();
  }
  va(k) { const [c, id] = k.split(':'); this.clase(c); this.mira = Object.keys(this.arbol.ramas).find((r) => this.arbol.ramas[r].nodos.some((x) => x.id === id)) || this.mira; this.sel = id; this.verCola = false; this.fresco = true; this.pinta(); }
  dia() {
    const w = this.w, fin = [];
    w.curso.forEach((c) => { c[1] -= 1; if (c[1] <= 0) { w.hecho.add(c[0]); fin.push(pieza(c[0]).n); } });
    w.curso = w.curso.filter((c) => c[1] > 0);
    while (w.curso.length < w.sala && w.cola.length) { const k = w.cola.shift(), d = COSTE[pieza(k).lv][1]; w.curso.push([k, d, d]); }
    return fin.length ? `Investigado: ${fin.join(' y ')}` : 'Pasa un día';
  }
  pinta() {
    if (!this.h.arbol || this.h.rama !== null) return; // aún sin clase (la primera pasada de `pon`)
    this.arb0 = this.fresco ? null : [...this.el.querySelectorAll('.arb')].map((e) => [e.dataset.r, e.scrollTop]);
    const esc = this.vista === 'escritorio', w = this.w;
    const bolsa = `<span class="coste bolsa"><span>${svg('moneda', '#feae34', 1.5)}${w.oro.toLocaleString('es')}</span><span>${svg('hierba', '#63c74d', 1.5)}${w.hierbas}</span><span>${svg('cristal', '#0099db', 1.5)}${w.cristal}</span></span>`;
    const v = this.vuelve;
    const cab = `<header class="cab">${v ? `<button class="b-liso b-atras" data-a="atras" data-v="" aria-label="Volver a ${v.n}">${svg('atras', 'currentColor', 2, false)}<img src="{{${v.cara}}}" alt=""></button>` : `<span class="icab">${svg('roble', '#b86f50', 3)}</span>`}<div><h3>El Roble</h3><p>nivel ${w.sala}</p></div>${bolsa}<button class="b-x" data-a="panel" data-v="ficha" aria-label="Cerrar">${svg('equis', 'currentColor', 2, false)}</button></header>`;
    const tab = (k) => `<b>${this.arbol.ramas[k].n}</b><span class="al">${this.cuenta(k)}</span>`;
    const pest = `<div class="tabs" role="group" aria-label="Ramas">${this.ramas.map(([k]) => `<button class="tab ${this.mira === k ? 'on' : ''}" data-a="mira" data-v="${k}" aria-pressed="${this.mira === k}">${tab(k)}</button>`).join('')}</div>`;
    let dentro;
    if (esc) dentro = `<div class="win w-S">${cab}<div class="ancho"><aside>${this.puestos()}<div class="d-hueco">${this.detalle() || '<p class="nada">Toca un nodo para ver qué hace, qué pide y cuánto cuesta.</p>'}</div></aside><div class="s-der">${this.clases()}<div class="dos">${this.ramas.map(([k]) => `<div class="copa"><div class="tit">${tab(k)}</div>${this.copa(k)}</div>`).join('')}</div></div></div></div>`;
    else { const d = this.detalle(); dentro = `<div class="win w-S ${d ? 'conpie' : ''}">${cab}${this.puestos()}${this.clases()}${pest}${this.copa(this.mira)}${d}</div>`; }
    const av = this.aviso ? `<div class="aviso" role="status">${this.aviso}</div>` : '';
    const html = esc ? `<div class="marco esc t-${this.tema}"><img class="fondo" src="{{fondo-${this.tema}}}" alt="">${dentro}${av}</div>` : `<div class="marco mov t-${this.tema}"><div class="hud"><img src="{{hud}}" alt=""></div><div class="medio">${dentro}${av}</div><div class="nav"><img src="{{tabs}}" alt=""></div></div>`;
    this.el.innerHTML = html.replace(/\{\{([\w-]+)\}\}/g, (_, k) => IMG[k]);
    this.el.querySelectorAll('.arb').forEach((e) => {
      const g = this.arb0?.find(([r]) => r === e.dataset.r), a = e.querySelector('.aqui');
      e.scrollTop = g ? g[1] : Math.max(0, a.offsetTop - e.clientHeight * 0.34);
      const s = e.querySelector('.n.sel');
      if (s) { const z = e.getBoundingClientRect(), r = s.getBoundingClientRect(), f = z.height / e.clientHeight || 1; if (r.bottom > z.bottom - 4) e.scrollTop += (r.bottom - z.bottom) / f + 14; if (r.top < z.top + 24 * f) e.scrollTop -= (z.top - r.top) / f + 34; }
    });
    this.fresco = false;
  }
}
