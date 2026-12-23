// El prototipo: un héroe, una propuesta (A, B o C), una vista y un tema. Se repinta entero.
const svg = (id, color, px = 3, tinta = true) => {
  const r = ICONS[id], h = r.length, w = Math.max(...r.map((x) => x.length));
  const at = (x, y) => { const c = r[y]?.[x]; return c && c !== '.' ? c : ''; };
  let a = '', b = '', k = '';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const c = at(x, y), p = `M${x} ${y}h1v1h-1z`;
    if (c === 'w') b += p; else if (c) a += p;
    else if (tinta) { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (at(x + i, y + j)) n = 1; if (n) k += p; }
  }
  const m = tinta ? 1 : 0;
  return `<svg class="px" viewBox="${-m} ${-m} ${w + 2 * m} ${h + 2 * m}" width="${(w + 2 * m) * px}" height="${(h + 2 * m) * px}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#181425" d="${k}"/><path fill="${color}" d="${a}"/><path fill="#fff" d="${b}"/></svg>`;
};
const hex = (c) => COLOR[c][0];
const nivel = (lv) => (ESCALON[lv] ? `Escalón ${ESCALON[lv]}` : `Nv ${lv}`);
const RANURA = { e1: ['E', 'Especial'], e2: ['E', 'Especial 2'], r: ['R', 'Reacción'], a: ['A', 'Maestría'] };
const ESTADO = {
  lleva: 'Lo lleva', abierto: 'Lo puede llevar', rama: 'De la otra rama', inv: 'Falta investigar', nivel: 'Falta nivel', secreto: 'Secreto', pronto: 'Próximamente',
};

/** Una ficha (el dibujo de un nodo): la forma dice el tipo, la barra el color y el marco el estado. */
const ficha = (x, est, extra = '') => {
  const marca = est === 'inv' ? svg('matraz', '#fff', 1.5) : est === 'nivel' ? svg('candado', '#fff', 1.5) : est === 'lleva' ? svg('hecho', '#fff', 1.5) : est === 'secreto' ? svg('rollo', '#fff', 1.5) : '';
  const f = hex(x.c);
  const ic = est === 'pronto' ? '' : svg(x.i, est === 'secreto' ? 'var(--suave)' : f, x.i === 'provocar' || x.k === 'M' ? 2.5 : 3);
  return `<span class="f f-${x.k} e-${est} ${extra}" style="--c:${f}"><span class="pl">${ic}${x.k === 'E' || x.k === 'R' ? '<i class="bar"></i>' : ''}</span>${x.k === 'M' ? `<b class="plus">${svg('mas', '#fff', 1.5)}</b>` : ''}${marca ? `<b class="mk">${marca}</b>` : ''}</span>`;
};
const quien = (q, px = 1.5) => `<span class="q" title="${QUIEN[q]}">${svg('quien_' + q, 'currentColor', px, false)}</span>`;

class Proto {
  constructor(el, o) {
    this.el = el;
    this.pon(o);
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-a]');
      if (b && el.contains(b)) this.hace(b.dataset.a, b.dataset.v);
    });
  }
  pon(o) {
    const h = HEROE[o.hero];
    Object.assign(this, { p: 'A', vista: 'movil', tema: 'c', sel: null, ran: null, filtro: null, color: null, aviso: '', sala: null, pant: 'panel', fresco: true }, o);
    this.h = { ...h, inv: new Set(h.inv), ran: { ...h.ran } };
    this.mira = o.mira || h.rama || (this.sala ? null : Object.keys(ARBOL[h.arbol].ramas)[0]);
    this.abre = false;
    if (this.p === 'B') this.ran = o.ran || 'e1';
    this.pinta();
  }
  get arbol() { return ARBOL[this.h.arbol]; }
  get ramas() { return Object.entries(this.arbol.ramas); }
  busca(id) {
    const r = this.arbol.raiz.find((x) => x.id === id);
    if (r) return { ...r };
    for (const [k, v] of this.ramas) { const x = v.nodos.find((n) => n.id === id); if (x) return { ...x, rama: k }; }
  }
  lleva(id) { return Object.keys(this.h.ran).find((k) => this.h.ran[k] === id); }
  falta(x) {
    const f = [];
    if (x.lv <= 15 && this.h.lv < x.lv) f.push('nivel');
    if (x.rama && x.k !== 'X' && !this.h.inv.has(x.id)) f.push('inv');
    if (x.perg) f.push('perg');
    return f;
  }
  estado(x) {
    if (x.k === 'X') return 'pronto';
    if (x.k === 'P' || this.lleva(x.id)) return 'lleva';
    if (x.k === 'S') return 'secreto';
    if (x.rama && this.h.rama && x.rama !== this.h.rama) return 'rama';
    const f = this.falta(x);
    if (f.includes('inv')) return 'inv';
    if (f.includes('nivel')) return 'nivel';
    if (x.rama && !this.h.rama) return 'rama';
    return x.k === 'M' ? 'lleva' : 'abierto';
  }
  hace(a, v) {
    this.fresco = false; this.nueva = null; this.abre = false;
    const h = this.h;
    if (a === 'sel') {
      const x = this.busca(v);
      if (this.p === 'B' && this.estado(x) === 'abierto') return this.hace('pon', `${this.ran}:${v}`);
      if (this.sel === v && this.estado(x) === 'abierto' && this.p !== 'B') { const s = this.sitios(x); if (s.length === 1) return this.hace('pon', `${s[0]}:${v}`); }
      this.sel = this.sel === v && this.p === 'B' ? null : v;
    }
    if (a === 'cierra') this.sel = null;
    if (a === 'pon') {
      const [r, id] = v.split(':');
      const otra = this.lleva(id);
      if (otra && otra !== r) h.ran[otra] = h.ran[r];
      h.ran[r] = id; this.nueva = r; this.sel = id; this.filtro = null;
      this.di(`${this.busca(id).n}, en ${RANURA[r][1].toLowerCase()}`);
    }
    if (a === 'quita') { delete h.ran[v]; this.di('Ranura vacía'); }
    if (a === 'mira') { this.mira = v || null; this.sel = null; this.fresco = this.p === 'B'; }
    if (a === 'rama') {
      h.rama = v; this.mira = v; this.sel = null; this.abre = true;
      const cae = [];
      for (const k of Object.keys(h.ran)) {
        const x = this.busca(h.ran[k]);
        if (x.rama && x.rama !== v) {
          const base = this.arbol.raiz.find((n) => n.k === RANURA[k][0]);
          if (base && !this.lleva(base.id)) { h.ran[k] = base.id; cae.push(base.n); } else delete h.ran[k];
        }
      }
      this.di(`Rama ${this.arbol.ramas[v].n}${cae.length ? `. Lleva ${cae.join(' y ')}` : ''}`);
    }
    if (a === 'ran') {
      if (v === 'e2' && h.lv < 15) this.di('El segundo especial se abre al nivel 15');
      else if (this.p === 'B') { this.ran = v; this.sel = null; this.color = null; this.fresco = true; }
      else { this.filtro = this.filtro === v ? null : v; this.sel = null; }
    }
    if (a === 'sala') return this.sala(v);
    if (a === 'color') this.color = this.color === v ? null : v;
    if (a === 'panel') { this.pant = v; this.sel = null; this.fresco = true; }
    this.pinta();
  }
  di(t) { this.aviso = t; clearTimeout(this.reloj); this.reloj = setTimeout(() => { this.aviso = ''; const e = this.el.querySelector('.aviso'); if (e) e.remove(); }, 2600); }
  /** Las ranuras donde puede ir un nodo abierto. */
  sitios(x) {
    const s = Object.keys(RANURA).filter((r) => RANURA[r][0] === x.k && (r !== 'e2' || this.h.lv >= 15));
    if (this.filtro && s.includes(this.filtro)) return [this.filtro];
    const v = s.find((r) => !this.h.ran[r]);
    return v ? [v] : s;
  }

  /* ---- Piezas comunes ---- */
  cabeza(t) {
    const h = this.h;
    return `<header class="cab"><img src="{{${h.cara}}}" alt=""><div><h3>${t || h.n}</h3><p>${h.clase} · nivel ${h.lv}</p></div>${this.sala && this.pant === 'panel' ? `<button class="b-liso b-arb" data-a="sala" data-v="">${svg('roble', '#b86f50', 2)}Ver el árbol</button>` : ''}<button class="b-x" data-a="panel" data-v="ficha" aria-label="Cerrar">${svg('equis', 'currentColor', 2, false)}</button></header>`;
  }
  ranuras(cls = '') {
    const h = this.h;
    const act = this.sel && this.estado(this.busca(this.sel)) === 'abierto' ? this.sitios(this.busca(this.sel)) : [];
    return `<div class="rans ${cls}">${Object.entries(RANURA).map(([k, [t, n]]) => {
      const x = h.ran[k] && this.busca(h.ran[k]);
      const cerr = k === 'e2' && h.lv < 15;
      const on = this.p === 'B' ? this.ran === k : this.filtro === k;
      return `<button class="ran ${on ? 'on' : ''} ${act.includes(k) ? 'diana' : ''} ${this.nueva === k ? 'nueva' : ''} ${cerr ? 'cerr' : ''}" data-a="ran" data-v="${k}" aria-pressed="${on}"><small>${n}</small>${x ? ficha(x, 'lleva', 'sola') : `<span class="f f-${t} e-hueco"><span class="pl">${cerr ? svg('candado', 'var(--suave)', 2, false) : svg('mas', 'var(--suave)', 2.5, false)}</span></span>`}<span class="nom">${x ? x.n : cerr ? 'Al nivel 15' : k === 'a' ? 'Vacía' : 'Elige uno'}</span></button>`;
    }).join('')}</div>`;
  }
  pips(r) {
    const cs = Object.keys(COLOR).filter((c) => c !== 'gris' && this.arbol.ramas[r].nodos.some((x) => x.c === c));
    return `<span class="pips">${cs.map((c) => `<i style="background:${hex(c)}"></i>`).join('')}</span>`;
  }
  pestanas() {
    return `<div class="tabs" role="group" aria-label="Ramas">${this.ramas.map(([k, r]) => `<button class="tab ${this.mira === k ? 'on' : ''}" data-a="mira" data-v="${k}" aria-pressed="${this.mira === k}"><b>${this.h.rama === k ? svg('hecho', 'currentColor', 1.5, false) : ''}${r.n}</b>${this.pips(k)}</button>`).join('')}</div>${this.sala ? '' : this.cartel()}`;
  }
  /** El telón: al mirar una rama que no es la suya, tapa las habilidades y pide elegirla. */
  telon() {
    const h = this.h, k = this.mira;
    if (!this.sala) return '';
    if (this.abre) return '<div class="telon abre" aria-hidden="true"><i></i><i></i></div>';
    if (!k || k === h.rama) return '';
    const r = this.arbol.ramas[k], suya = h.rama && this.arbol.ramas[h.rama].n;
    const deja = Object.values(h.ran).map((id) => this.busca(id)).filter((x) => x.rama === h.rama && x.rama).map((x) => x.n);
    const grupo = (t, n) => { const xs = r.nodos.filter((x) => x.k === t); return xs.length ? `<div><small>${n}</small><span>${xs.map((x) => ficha(x, 'abierto', 'sola')).join('')}</span></div>` : ''; };
    const joven = h.lv < 5;
    return `<div class="telon" role="group" aria-label="Rama ${r.n}"><div class="t-in">${this.pips(k)}<h4>${r.n}</h4><p>${r.tx}</p><div class="t-que">${grupo('E', 'Especiales')}${grupo('R', 'Reacciones')}</div>
      ${deja.length ? `<p class="t-deja">Dejará de llevar ${deja.join(' y ')}.</p>` : ''}
      ${joven ? `<p class="t-no">${svg('candado', 'currentColor', 2, false)}${h.n} elige rama al nivel 5</p>` : `<button class="b-oro" data-a="rama" data-v="${k}">${suya ? 'Cambiar a' : 'Elegir'} ${r.n}</button>`}
      <button class="b-liso" data-a="mira" data-v="${h.rama || ''}">${suya ? `Seguir en ${suya}` : 'Volver'}</button>${joven ? '' : '<p class="t-pie">Se puede cambiar siempre, fuera de la pelea.</p>'}</div></div>`;
  }
  cartel(k = this.mira) {
    const h = this.h, r = this.arbol.ramas[k];
    if (h.rama === k) return '';
    const b = h.lv < 5 ? '<span class="al">Elige al nivel 5</span>' : `<button class="b-oro" data-a="rama" data-v="${k}">${h.rama ? 'Cambiar a' : 'Elegir'} ${r.n}</button>`;
    return `<div class="cartel"><p><b>${r.n}.</b> ${r.tx}${h.rama ? `. ${h.n} va por ${this.arbol.ramas[h.rama].n}` : ''}.</p>${b}</div>`;
  }
  nodo(x) {
    const e = this.estado(x);
    const apaga = this.filtro && RANURA[this.filtro][0] !== x.k;
    const ya = e === 'inv' && !this.falta(x).includes('nivel');
    const nom = e === 'secreto' ? 'Secreto' : e === 'pronto' ? 'Pronto' : x.n;
    const corte = nom.lastIndexOf(' ') + 1;
    return `<button class="n n-${e} ${ya ? 'ya' : ''} ${this.sel === x.id ? 'sel' : ''} ${apaga ? 'apaga' : ''}" data-a="sel" data-v="${x.id}" aria-label="${x.largo || x.n}: ${ESTADO[e]}">${ficha(x, e)}<span class="nom">${x.q ? `${nom.slice(0, corte)}<span class="nw">${nom.slice(corte)}${quien(x.q, 1)}</span>` : nom}</span></button>`;
  }
  reqs(x) {
    if (!x.rama || x.k === 'X') return '';
    const f = this.falta(x), l = [];
    if (x.lv <= 15) l.push([!f.includes('nivel'), `Nivel ${x.lv}`]);
    if (x.perg) l.push([false, 'Encontrar su pergamino']);
    l.push([!f.includes('inv'), 'Investigarlo en la sala']);
    if (this.h.rama !== x.rama) l.push([false, `Ir por ${this.arbol.ramas[x.rama].n}`]);
    return `<ul class="reqs">${l.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? svg('hecho', 'currentColor', 1.5, false) : '<i></i>'}${t}</li>`).join('')}</ul>`;
  }
  detalle(id = this.sel) {
    const x = id && this.busca(id);
    if (!x) return '';
    const e = this.estado(x), r = this.lleva(id), h = this.h;
    let bot = '';
    if (e === 'abierto') {
      const s = this.sitios(x);
      bot = s.map((k) => { const y = h.ran[k] && this.busca(h.ran[k]); return `<button class="b-oro" data-a="pon" data-v="${k}:${id}">${s.length > 1 ? `En vez de ${y.n}` : 'Llevar'}</button>`; }).join('');
    } else if (e === 'lleva' && (r === 'e2' || r === 'a')) bot = `<button class="b-liso" data-a="quita" data-v="${r}">Quitar</button>`;
    else if (e === 'rama' && h.rama) bot = `<button class="b-liso" data-a="rama" data-v="${x.rama}">Cambiar a ${this.arbol.ramas[x.rama].n}</button>`;
    if (this.sala && (e === 'inv' || e === 'secreto')) bot = `<button class="b-liso" data-a="sala" data-v="${id}">Ver en la sala</button>`;
    const mej = x.k !== 'M' && this.ramas.flatMap(([k, v]) => v.nodos.filter((n) => n.k === 'M' && n.de === id).map((n) => ({ ...n, rama: k }))).find((n) => n.rama === h.rama);
    return `<section class="det" aria-live="polite"><div class="d-c">${ficha(x, e)}<div><h4>${e === 'secreto' ? 'Habilidad secreta' : x.largo || x.n}</h4><p class="tipo">${x.c !== 'gris' ? `<i class="cuad" style="background:${hex(x.c)}"></i>${TIPO[x.k]} · ${COLOR[x.c][1].toLowerCase()}, ${COLOR[x.c][2]}` : x.k === 'S' ? ESTADO[e] : TIPO[x.k]}</p></div><button class="b-x" data-a="cierra" aria-label="Cerrar el detalle">${svg('equis', 'currentColor', 1.5, false)}</button></div>
      <p class="tx">${x.tx}</p>
      ${x.cd ? `<p class="datos"><span>Recarga <b>${x.cd - (mej && this.estado(mej) === 'lleva' ? 1 : 0)} s</b></span>${x.av ? `<span>Aviso <b>${x.av}</b></span>` : ''}${x.q ? `<span>${quien(x.q)} ${QUIEN[x.q]}</span>` : ''}${mej ? `<span>Mejora: <b>${this.estado(mej) === 'lleva' ? 'la tiene' : nivel(mej.lv).toLowerCase()}</b></span>` : ''}</p>` : ''}
      ${e === 'lleva' ? '' : this.reqs(x)}
      ${e === 'abierto' && this.sitios(x).length > 1 ? '<p class="preg">¿Dónde la lleva?</p>' : ''}<div class="bots">${e === 'lleva' ? `<span class="ya-l">${svg('hecho', 'currentColor', 1.5, false)}${x.k === 'M' || x.k === 'P' ? 'La tiene siempre' : 'La lleva'}</span>` : ''}${bot}</div></section>`;
  }

  /* ---- A: el árbol, que crece hacia arriba ---- */
  pisos(ns) { const m = new Map(); for (const x of ns) m.set(x.lv, [...(m.get(x.lv) || []), x]); return [...m]; }
  letrero() { const h = this.h; return `<img src="{{${h.cara}}}" alt="">${h.n} · nivel ${h.lv}`; }
  viva(lv, xs) { return lv <= 15 ? this.h.lv >= lv : xs.some((x) => this.h.inv.has(x.id)); }
  tronco(k) {
    const h = this.h, ns = this.arbol.ramas[k].nodos.map((x) => ({ ...x, rama: k }));
    const pisos = this.pisos(ns);
    const trozos = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
    let puesto = false;
    const out = [`<div class="piso raiz viva"><div class="fila"><div class="iz">${this.nodo(this.arbol.raiz[0])}</div><div class="ce">${this.nodo(this.arbol.raiz[1])}</div><div class="de">${this.nodo(this.arbol.raiz[2])}</div><i class="rm" style="left:28.5%;right:28.5%"></i></div><div class="cepa"></div></div>`];
    const heroe = () => { puesto = true; return `<div class="aqui"><i class="tr t-v"></i><i class="tr t-a"></i><span>${this.letrero()}</span></div>`; };
    for (const [lv, xs] of pisos) {
      const viva = this.viva(lv, xs);
      if (!puesto && (lv > 15 || h.lv < lv)) out.push(heroe());
      const es = trozos(xs.filter((x) => x.k === 'E'), 2), rs = trozos(xs.filter((x) => x.k === 'R'), 2), cs = trozos(xs.filter((x) => 'MASX'.includes(x.k)), 1);
      const n = Math.max(es.length, rs.length, cs.length), filas = [], placa = `<div class="placa"><span>${nivel(lv)}</span></div>`;
      for (let i = n - 1; i >= 0; i--) {
        const l = (es[i] || []).length, r = (rs[i] || []).length;
        filas.push(`<div class="fila"><div class="iz">${(es[i] || []).map((x) => this.nodo(x)).reverse().join('')}</div><div class="ce">${(cs[i] || []).map((x) => this.nodo(x)).join('') || (i === 0 && !cs.length ? placa : '')}</div><div class="de">${(rs[i] || []).map((x) => this.nodo(x)).join('')}</div>${l || r ? `<i class="rm" style="left:${l ? 47.5 - l * 19 : 50}%;right:${r ? 47.5 - r * 19 : 50}%"></i>` : ''}</div>`);
      }
      out.push(`<div class="piso ${viva ? 'viva' : ''}">${cs.length ? placa : ''}${filas.join('')}</div>`);
    }
    if (!puesto) out.push(heroe());
    return out.reverse().join('');
  }
  verA() {
    const h = this.h, k = this.mira;
    return `${this.pestanas()}<div class="scroll arb ${h.rama && h.rama !== k ? 'otra' : ''}" data-s="arb"><div class="ley"><span>Especiales</span><span>Reacciones</span></div>${this.tronco(k)}</div>`;
  }

  /* ---- B: el petate, primero la ranura ---- */
  verB() {
    const h = this.h, t = RANURA[this.ran][0], k = this.mira;
    const raiz = this.arbol.raiz, rama = (k ? this.arbol.ramas[k].nodos : []).map((x) => ({ ...x, rama: k }));
    let xs = [...raiz, ...rama].filter((x) => x.k === t);
    const cs = Object.keys(COLOR).filter((c) => c !== 'gris');
    const tira = t === 'A' ? '' : `<div class="cols" role="group" aria-label="Filtrar por color">${cs.map((c) => { const de = xs.filter((x) => x.c === c), ab = de.some((x) => ['lleva', 'abierto'].includes(this.estado(x))); return `<button data-a="color" data-v="${c}" class="${this.color === c ? 'on' : ''} ${ab ? 'ab' : ''}" style="--c:${hex(c)}" aria-pressed="${this.color === c}" aria-label="${COLOR[c][1]}: ${de.length}"><i></i>${de.length}</button>`; }).join('')}</div>`;
    if (this.color) xs = xs.filter((x) => x.c === this.color);
    const g = (n, es, sub) => { const l = xs.filter((x) => es.includes(this.estado(x))); return l.length ? `<h5>${n}<span>${l.length}</span>${sub ? `<em>${sub}</em>` : ''}</h5>${l.map((x) => this.fila(x)).join('')}` : ''; };
    const sec = rama.filter((x) => x.k === 'S').length && t !== 'A' ? rama.filter((x) => x.k === 'S') : [];
    const sm = rama.filter((x) => x.k === 'M');
    const lista = g('Puede llevar', ['lleva', 'abierto']) + g(h.rama ? 'De la otra rama' : 'Al elegir rama', ['rama']) + g('Falta investigar', ['inv'], 'en la sala del gremio') + g('Falta nivel', ['nivel']) + (sec.length && !this.color ? `<h5>Secretos<span>${sec.length}</span></h5>${sec.map((x) => this.fila(x)).join('')}` : '');
    return `${this.pestanas()}<div class="petate">${this.telon()}${this.sala && !h.rama && !k ? `<p class="elige ${h.lv < 5 ? '' : 'ya'}">${h.lv < 5 ? `${h.n} elige rama al nivel 5. Toca una para verla.` : `${h.n} ya puede elegir su rama: toca una.`}</p>` : ''}${this.ranuras('grandes')}<div class="hoja">${tira}<div class="scroll" data-s="lista">${lista || `<p class="nada">${t === 'A' ? 'Las maestrías de arma aún no existen. Esta ranura las espera.' : 'Nada de este color en esta rama.'}</p>`}
      <h5>Siempre con él</h5><div class="siempre">${[raiz[1], ...sm].map((x) => `<button data-a="sel" data-v="${x.id}" class="${this.estado(x) === 'lleva' ? '' : 'aun'} ${this.sel === x.id ? 'on' : ''}">${ficha(x, this.estado(x))}<span>${x.n}</span></button>`).join('')}</div>${this.sel && 'MP'.includes(this.busca(this.sel).k) ? this.detalle() : ''}</div></div></div>`;
  }
  fila(x) {
    const e = this.estado(x), on = this.lleva(x.id), f = this.falta(x);
    const pide = e === 'secreto' ? 'Pergamino' : e === 'abierto' || e === 'lleva' ? '' : f.includes('nivel') ? nivel(x.lv) : x.lv > 15 ? nivel(x.lv) : '';
    return `<div class="fi fi-${e} ${on === this.ran ? 'esta' : ''} ${this.sel === x.id ? 'sel' : ''}"><button data-a="sel" data-v="${x.id}">${ficha(x, e)}<span class="t"><b>${e === 'secreto' ? 'Habilidad secreta' : x.n}</b><small>${x.tx}</small></span><span class="d">${on ? `<em>${on === this.ran ? 'Lo lleva' : `En ${RANURA[on][1].toLowerCase()}`}</em>` : pide ? `<em>${pide}</em>` : ''}<span>${x.q ? quien(x.q) : ''}${x.cd ? `${x.cd} s` : ''}</span></span></button>${this.sel === x.id ? this.detalle() : ''}</div>`;
  }

  /* ---- C: el camino, con las dos ramas a la vez ---- */
  verC() {
    const h = this.h, lvs = [...new Set(this.ramas.flatMap(([, r]) => r.nodos.map((x) => x.lv)))].sort((a, b) => a - b);
    const alto = 3;
    const cel = (k, lv) => { const xs = this.arbol.ramas[k].nodos.filter((x) => x.lv === lv).map((x) => ({ ...x, rama: k })); return xs; };
    const cols = lvs.map((lv) => Math.max(...this.ramas.map(([k]) => Math.ceil(cel(k, lv).length / alto)), 1));
    const antes = lvs.filter((lv) => lv <= 15 && lv <= h.lv).length;
    const carril = ([k, r]) => `<div class="carril ${h.rama === k ? 'mio' : h.rama ? 'ajeno' : 'libre'}"><div class="c-n"><b>${h.rama === k ? svg('hecho', 'currentColor', 1.5, false) : ''}${r.n}</b>${this.pips(k)}<small>${r.tx}</small>${h.rama === k ? '' : h.lv < 5 ? '<span class="al">Al nivel 5</span>' : `<button class="b-liso" data-a="rama" data-v="${k}">${h.rama ? 'Cambiar' : 'Elegir'}</button>`}</div><i class="via"></i>${lvs.map((lv, i) => `<div class="paso ${lv > 15 || h.lv < lv ? 'niebla' : ''}" style="--w:${cols[i]}">${cel(k, lv).map((x) => this.nodo(x)).join('')}</div>`).join('')}</div>`;
    const hitos = `<div class="hitos"><span class="h0">Inicio</span>${lvs.map((lv, i) => `<span class="${i < antes ? 'ya' : ''}" style="--w:${cols[i]}">${i === antes - 1 || (antes === 0 && i === 0) ? `<img class="${antes === 0 ? 'fuera' : ''}" src="{{${h.cara}}}" alt="${h.n} está aquí">` : ''}${nivel(lv)}</span>`).join('')}</div>`;
    const mapa = `<div class="scroll mapa" data-s="mapa"><div class="m-in"><div class="campa">${this.arbol.raiz.map((x) => this.nodo(x)).join('')}</div><div class="vias">${carril(this.ramas[0])}${hitos}${carril(this.ramas[1])}</div></div></div>`;
    if (this.vista === 'escritorio') return `<div class="ancho"><aside>${this.ranuras('lista')}<div class="d-hueco">${this.detalle() || '<p class="nada">Toca una habilidad para ver qué hace y qué le falta.</p>'}</div></aside>${mapa}</div>`;
    return mapa;
  }

  /* ---- La ficha del héroe, con su línea ---- */
  verFicha() {
    const h = this.h, ks = Object.keys(RANURA).filter((k) => k !== 'e2' || h.lv >= 15);
    const nuevas = h.rama ? this.arbol.ramas[h.rama].nodos.filter((x) => this.estado({ ...x, rama: h.rama }) === 'abierto').length : 0;
    const d = h.cara === 'guerrero' ? [94, '13,4', 3, '1,3 s', '3 %', '18 %'] : h.cara === 'maga' ? [71, '11,2', 1, '1,6 s', '5 %', '14 %'] : [83, '8,6', 2, '1,5 s', '4 %', '9 %'];
    return `${this.cabeza()}<div class="scroll fic" data-s="fic"><h5>En combate</h5><div class="cif">${['Vida', 'Golpe', 'Defensa', 'Ritmo', 'Esquiva', 'Crítico'].map((n, i) => `<div><b>${d[i]}</b>${n}</div>`).join('')}</div>
      <h5>En la pelea</h5><button class="linea" data-a="panel" data-v="panel"><span class="ls">${ks.map((k) => { const x = h.ran[k] && this.busca(h.ran[k]); return x ? ficha(x, 'lleva', 'sola') : `<span class="f f-${RANURA[k][0]} e-hueco"><span class="pl"></span></span>`; }).join('')}</span><span class="lt"><b>${ks.filter((k) => h.ran[k] && k !== 'a').map((k) => this.busca(h.ran[k]).n).join(' · ')}</b><small>${h.rama ? this.arbol.ramas[h.rama].n : 'Elige rama al nivel 5'}${nuevas ? ` · ${nuevas} más para elegir` : ''}</small></span><span class="lb">Habilidades</span></button>
      <h5>En los encargos</h5><div class="enc"><span>Trampas<b>11</b></span><span>Arcano<b>9</b></span><span>Supervivencia<b>12</b></span></div></div>`;
  }

  pinta() {
    const guarda = {};
    this.el.querySelectorAll('[data-s]').forEach((e) => { guarda[e.dataset.s] = [e.scrollLeft, e.scrollTop]; });
    const foco = this.el.contains(document.activeElement) && document.activeElement.dataset ? { ...document.activeElement.dataset } : null;
    const { p, vista, tema } = this, esc = vista === 'escritorio';
    let dentro;
    if (this.pant === 'ficha') dentro = `<div class="win w-ficha">${this.verFicha()}</div>`;
    else {
      const cuerpo = p === 'A' ? this.verA() : p === 'B' ? this.verB() : this.verC();
      const lado = p === 'A' && esc && this.sel ? `<div class="win lado">${this.detalle()}</div>` : '';
      const pie = p !== 'B' && !esc ? this.detalle() : '';
      dentro = `${lado}<div class="win w-${p} ${pie ? 'conpie' : ''}">${this.cabeza(this.sala ? this.h.n : `Habilidades de ${this.h.n}`)}${p === 'A' || (p === 'C' && !esc) ? this.ranuras() : ''}${cuerpo}${pie}</div>`;
    }
    const av = this.aviso ? `<div class="aviso" role="status">${this.aviso}</div>` : '';
    const html = esc
      ? `<div class="marco esc t-${tema}"><img class="fondo" src="{{fondo-${tema}}}" alt="">${dentro}${av}</div>`
      : `<div class="marco mov t-${tema}"><div class="hud"><img src="{{hud}}" alt=""></div><div class="medio">${dentro}${av}</div><div class="nav"><img src="{{tabs}}" alt=""></div></div>`;
    this.el.innerHTML = html.replace(/\{\{([\w-]+)\}\}/g, (_, k) => IMG[k]);
    this.el.querySelectorAll('[data-s]').forEach((e) => {
      const g = !this.fresco && guarda[e.dataset.s];
      if (g) { e.scrollLeft = g[0]; e.scrollTop = g[1]; }
      else if (e.dataset.s === 'arb') { const a = e.querySelector('.aqui'); e.scrollTop = Math.max(0, a.offsetTop - e.clientHeight * 0.34); }
      else if (e.dataset.s === 'mapa' && this.h.lv >= 10) { const a = e.querySelector('.hitos img'); if (a) e.scrollLeft = Math.max(0, a.parentNode.offsetLeft - e.clientWidth * 0.45); }
    });
    const s = this.el.querySelector('.n.sel');
    if (s && (p === 'A' || p === 'C')) {
      const c = s.closest('.scroll'), z = c.getBoundingClientRect(), r = s.getBoundingClientRect(), f = z.height / c.clientHeight || 1;
      const pie = this.el.querySelector('.win > .det'), fin = pie ? pie.getBoundingClientRect().top : z.bottom;
      if (r.bottom > fin - 6 * f) c.scrollTop += (r.bottom - fin) / f + 14;
      if (r.top < z.top + 6) c.scrollTop -= (z.top - r.top) / f + 30;
      if (r.right > z.right) c.scrollLeft += (r.right - z.right) / f + 20;
    }
    if (foco?.a) this.el.querySelector(`[data-a="${foco.a}"][data-v="${foco.v}"]`)?.focus({ preventScroll: true });
    this.fresco = false;
  }
}
