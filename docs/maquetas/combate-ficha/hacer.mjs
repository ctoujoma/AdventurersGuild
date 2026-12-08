/**
 * Monta `index.html` (las maquetas de la ficha de combate, T2.3) con el DOM sacado del juego
 * (`captura.mjs`), el CSS del juego (de `dist/`, con las letras dentro) y las cifras de
 * `cifras.json`. Desde la raíz, con `npm run build` hecho:
 *
 *   node docs/maquetas/combate-ficha/hacer.mjs <captura-esc.json> <captura-mov.json>
 *
 * La página sola enseña todas las láminas; `index.html?l=<id>` enseña una a pantalla completa
 * (así se sacan los PNG, con `fotos.mjs`).
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const D = JSON.parse(readFileSync(new URL('cifras.json', here), 'utf8'));
const CAP = {
  esc: JSON.parse(readFileSync(process.argv[2], 'utf8')),
  mov: JSON.parse(readFileSync(process.argv[3], 'utf8')),
};

// ——— CSS del juego, con las letras (woff2) dentro ———
const dist = new URL('../../../dist/assets/', here);
const cssFile = readdirSync(dist).find((f) => /^index-.*\.css$/.test(f));
let css = readFileSync(new URL(cssFile, dist), 'utf8');
css = css.replace(/,url\(\.\/[^)]+\.woff\) format\("woff"\)/g, '');
css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, f) => {
  const b = readFileSync(new URL(f, dist)).toString('base64');
  return `url(data:font/woff2;base64,${b})`;
});

// ——— Cifras ———
const H = (id) => D.heroes.find((h) => h.id === id);
const piece = (name, plus = 0) => D.piezas.find((p) => p.item === name && p.plus === plus);
const f1 = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const f2 = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const pc = (x) => `${Math.round(x * 100)} %`;
const sg = (n, f = f1) => (n > 0 ? `+${f(n)}` : `−${f(-n)}`);
const CLASE = { guerrero: 'guerrero', clerigo: 'clériga', picaro: 'pícaro', mago: 'maga' };
const PERK = {
  guard: { nombre: 'Guardia', efecto: 'le entra un 15 % menos de daño', corto: 'GUARDIA' },
  luck: { nombre: 'Suerte', efecto: '+10 % de crítico', corto: 'SUERTE' },
  ward: { nombre: 'Amparo', efecto: 'el golpe fuerte le quita un 40 % menos', corto: 'AMPARO' },
  ambush: { nombre: 'Emboscada', efecto: 'pega el primero, al instante', corto: 'EMBOSCADA' },
};
const PERK_ENC = {
  guard: 'quien lo lleva se hiere la mitad',
  luck: 'repite una tirada fallida por misión',
  ward: 'anula al gafe del grupo',
  ambush: 'esquiva la mitad de las emboscadas',
};
const ESTAR = '<svg viewBox="0 0 8 8" width="11" height="11" class="mq-star" aria-hidden="true"><path d="M3 0h2v2h3v2h-1v1h1v3h-2v-1h-2v1h-2v-3h1v-1h-1v-2h3z" fill="#feae34" stroke="#181425" stroke-width=".6"/></svg>';

/** Lo que da una pieza en la pelea, en una frase corta. */
function daText(p) {
  const out = [];
  if (p.da.golpe) out.push(`+${f1(p.da.golpe)} de golpe`);
  if (p.da.defensa) out.push(`+${f1(p.da.defensa)} de defensa`);
  if (p.da.vida) out.push(`+${f1(p.da.vida)} de vida`);
  if (p.da.critico) out.push(`+${pc(p.da.critico)} de crítico`);
  if (p.da.mente) out.push(`+${pc(p.da.mente)} a su habilidad`);
  if (p.perk) out.push(`${ESTAR} ${PERK[p.perk].nombre}`);
  return out.join(' · ');
}
/** Lo que daba en los encargos (los bonos de habilidad de siempre). */
function encText(p) {
  const out = Object.entries(p.bonus).map(([k, v], i) => `+${v + (i === 0 ? p.plus : 0)} ${k}`);
  if (p.perk) out.push(PERK_ENC[p.perk]);
  return out.join(' · ');
}
/** Las fichas (chapas) de una casilla, en cifras de pelea. */
function chips(p) {
  const c = [];
  if (p.slot === 'complemento' && p.perk) return [['mq-PERK', `${PERK[p.perk].corto}`]];
  if (p.da.defensa) c.push(['mq-DEF', `DEF ${f1(p.da.defensa)}`]);
  if (p.da.vida) c.push(['mq-VID', `VID ${f1(p.da.vida)}`]);
  if (p.da.critico) c.push(['mq-CRI', `CRÍ ${Math.round(p.da.critico * 100)}%`]);
  if (p.da.mente) c.push(['mq-MEN', `MEN ${Math.round(p.da.mente * 100)}%`]);
  if (p.da.golpe) c.push(['mq-GOL', `GOL ${f1(p.da.golpe)}`]);
  // Dos como mucho, y solo si caben (si no, la primera).
  return c.length > 1 && c[0][1].length + c[1][1].length <= 11 ? c.slice(0, 2) : c.slice(0, 1);
}

// ——— Retoques del HTML capturado ———
// Los antepasados de la pieza, transparentes (si no, tapan el fondo).
const capa = (tag, estado, i = 0) =>
  CAP[tag].estados[estado].capas[i].html.replace(
    /style="position:absolute;margin:0;left:/g,
    'style="position:absolute;margin:0;background:none;left:',
  );

/** Las casillas de equipo (rejilla) con sus chapas de pelea. */
function retileAll(html) {
  return html.replace(/<button[^>]*class="item-tile[\s\S]*?<\/button>/g, (tile) => {
    const name = /aria-label="([^",]+)/.exec(tile)?.[1].replace(/ \+\d+$/, '');
    const plus = Number(/class="item-plus">\+(\d+)/.exec(tile)?.[1] ?? 0);
    const p = piece(name, plus) ?? piece(name);
    if (!p) return tile;
    const cs = chips(p);
    const nuevo = `<span class="item-chips">${cs
      .map(([k, t], i) => `<span class="item-chip ${k} ${i || cs.length > 1 ? '' : 'is-main'}">${t}</span>`)
      .join('')}</span>`;
    return tile.replace(/<span class="item-chips">(?:<span[^>]*>[^<]*<\/span>)*<\/span>/, nuevo);
  });
}

/** Las tres casillas de la ficha (arma, cuerpo, complemento) con lo que dan en la pelea. */
function regear(html, h) {
  for (const [slot, name] of Object.entries(h.worn)) {
    const p = piece(name);
    const re = new RegExp(`(data-tut="equipo-${slot}"[\\s\\S]*?<small>)([\\s\\S]*?)(</small>)`);
    html = html.replace(re, (_, a, __, c) => a + daText(p) + c);
  }
  return html;
}

/** El bloque «En combate» de la ficha. */
function bloqueCombate(h, sel, tag) {
  const a = h.ahora;
  const f = a.ficha;
  const d = a.desglose;
  const hab = a.habilidad;
  const curar = f.ability === 'curar';
  const tiles = [
    ['vida', f.max, 'Vida', ''],
    ['golpe', f1(f.atk), 'Golpe', ''],
    ['defensa', f1(f.def), 'Defensa', `−${a.quita} % de daño`],
    ['ritmo', `${f2(f.every)} s`, 'Ritmo', 'entre golpes'],
    ['esquiva', pc(f.dodge), 'Esquiva', ''],
    ['critico', pc(f.crit), 'Crítico', ''],
    ['habilidad', `${f1(hab.recarga)} s`, hab.nombre, curar ? `cura el ${pc(0.3 * f.mind)}` : 'recarga'],
    ['primero', f.first ? 'ya' : `${f1(f.cool)} s`, 'Primer golpe', f.first ? 'emboscada' : ''],
  ];
  const DE = {
    clase: `${CLASE[h.cls]}`,
    Fuerza: `su Fuerza (${d.atributos.F})`,
    Destreza: `su Destreza (${d.atributos.D})`,
    Mente: `su Mente (${d.atributos.M})`,
    nivel: `el nivel ${h.lvl}`,
    'rasgos y moral': 'ser valiente',
    armería: 'la armería',
    arma: `la ${h.worn.arma}`,
    cuerpo: `la ${h.worn.cuerpo}`,
    complemento: `el ${h.worn.complemento}`,
    base: 'base',
    suerte: 'la suerte',
  };
  const parts = (xs, fmt = f1) =>
    xs.map(([k, v], i) => (i === 0 ? `${fmt(v)} de ${DE[k]}` : `+${fmt(v)} por ${DE[k]}`)).join(' · ');
  const DESG = {
    golpe: `<b>Golpe ${f1(f.atk)}.</b> ${parts(d.golpe)}.${h.cls === 'clerigo' ? ' La clériga pega a medias con la Fuerza y con la Mente.' : ''}`,
    vida: `<b>Vida ${f.max}.</b> ${parts(d.vida, (v) => String(Math.round(v)))}.`,
    defensa: `<b>Defensa ${f1(f.def)}.</b> ${parts(d.defensa)}. Quita un ${a.quita} % de cada golpe que le dan${f.guard ? `; con la guardia, un ${Math.round((1 - (1 - a.quita / 100) * (1 - f.guard)) * 100)} %` : ''}.`,
    habilidad: curar
      ? `<b>${hab.nombre}.</b> Cura el ${pc(0.3 * f.mind)} de la vida al que esté peor y se recarga cada ${f1(hab.recarga)} s. Su Mente (${d.atributos.M}) y el ${h.worn.complemento} la hacen un ${Math.round((f.mind - 1) * 100)} % más fuerte y más rápida.`
      : `<b>${hab.nombre}.</b> Se recarga cada ${f1(hab.recarga)} s (${hab.recargaBase} s con Mente 5).`,
  };
  return `<div class="mq-combate" data-pin="1">
<span class="row-sub mq-sec">En combate <span>· con lo que lleva puesto</span></span>
<div class="attrs mq-stats">${tiles
    .map(
      ([k, v, l, s]) =>
        `<div class="attr mq-stat ${k === sel ? 'is-sel' : ''}"${k === sel ? ' data-pin="2"' : ''}><b>${v}</b><small>${l}</small>${s ? `<em>${s}</em>` : ''}</div>`,
    )
    .join('')}</div>
<p class="chip-desc mq-desg" role="status">${DESG[sel]}</p>
<div class="chips mq-ventajas" data-pin="3">${
    d.ventajas.length
      ? d.ventajas
          .map(
            (v) =>
              `<span class="trait trait-perk">${ESTAR} ${PERK[v.perk].nombre}: ${PERK[v.perk].efecto} <small>(${v.item})</small></span>`,
          )
          .join('')
      : '<span class="trait-legend">Sin ventajas en el equipo.</span>'
  }</div>
</div>`.replace(/\n/g, '');
}

/** Lo que da cada atributo, debajo de su cifra. */
function attrsDa(html, h) {
  const DA = {
    guerrero: ['vida y golpe', 'ritmo, esquiva y crítico', 'su habilidad'],
    clerigo: ['vida y golpe', 'ritmo, esquiva y crítico', 'curas y golpe'],
    picaro: ['vida y golpe', 'golpe, ritmo, esquiva y crítico', 'su habilidad'],
    mago: ['vida', 'ritmo, esquiva y crítico', 'golpe y conjuros'],
  }[h.cls];
  let i = 0;
  return html.replace(/(<div class="attr"><b>\d+<\/b><small>[^<]+<\/small>)/g, (m) => `${m}<em class="mq-da">${DA[i++]}</em>`);
}

function ficha(tag, id, sel) {
  const h = H(id);
  let html = capa(tag, `ficha-${id}`);
  html = regear(html, h);
  html = attrsDa(html, h);
  html = html.replace('<div class="attrs">', '<div class="attrs" data-pin="4">');
  // Atributos, luego «En combate» y luego «En los encargos» (las habilidades de siempre).
  html = html.replace(/<div class="attrs"[^>]*>(?:<div class="attr">[\s\S]*?<\/div>){3}<\/div>/, (m) => m + bloqueCombate(h, sel, tag));
  html = html.replace('<div class="skills">', '<span class="row-sub mq-sec" data-pin="5">En los encargos <span>· sus tiradas, como hasta ahora</span></span><div class="skills">');
  return html;
}

/** La comparación al equipar, en cifras de pelea. */
function equipar(tag, id, item) {
  const h = H(id);
  const c = h.cambios.find((x) => x.item === item);
  const a = h.ahora;
  const b = c.con;
  const fa = a.ficha;
  const fb = b.ficha;
  const rows = [];
  const row = (l, x, y, up, extra = '') =>
    rows.push(`<li class="${up === null ? '' : up ? 'up' : 'down'}"><span>${l}</span><b>${x} → ${y}</b><i>${extra}</i></li>`);
  if (fa.max !== fb.max) row('Vida', fa.max, fb.max, fb.max > fa.max, sg(fb.max - fa.max, String));
  if (fa.atk !== fb.atk) row('Golpe', f1(fa.atk), f1(fb.atk), fb.atk > fa.atk, sg(fb.atk - fa.atk));
  if (fa.def !== fb.def) row('Defensa', f1(fa.def), f1(fb.def), fb.def > fa.def, `quita ${b.quita} %`);
  if (fa.crit !== fb.crit) row('Crítico', pc(fa.crit), pc(fb.crit), fb.crit > fa.crit, sg(Math.round((fb.crit - fa.crit) * 100), String) + ' %');
  if (fa.mind !== fb.mind) row('Habilidad', `×${f2(fa.mind)}`, `×${f2(fb.mind)}`, fb.mind > fa.mind);
  if (fa.guard !== fb.guard) row(`${ESTAR} Guardia`, fa.guard ? '−15 %' : '—', fb.guard ? '−15 % de daño' : '—', fb.guard > fa.guard);
  if (fa.brace !== fb.brace) row(`${ESTAR} Amparo`, fa.brace ? 'sí' : '—', fb.brace ? '−40 % del golpe fuerte' : '—', fb.brace > fa.brace);
  if (fa.first !== fb.first) row(`${ESTAR} Emboscada`, fa.first ? 'sí' : '—', fb.first ? 'pega el primero' : '—', fb.first);
  const ag = b.aguante / a.aguante - 1;
  const dp = b.dps / a.dps - 1;
  const frase = (x, mas, menos, igual) =>
    Math.abs(x) < 0.02 ? igual : x > 0 ? `${mas} un ${Math.round(x * 100)} % más` : `${menos} un ${Math.round(-x * 100)} % menos`;
  const sum = [
    [ag, frase(ag, 'Aguanta', 'Aguanta', 'aguanta igual')],
    [dp, frase(dp, 'pega', 'pega', 'pega igual')],
  ];
  sum.sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]));
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const lo = (s) => s[0].toLowerCase() + s.slice(1);
  // Lo que no cambia, fuera (salvo que no cambie nada).
  const vale = sum.filter(([x]) => Math.abs(x) >= 0.02);
  const nuevo = fb.first && !fa.first ? ', pero pega el primero' : '';
  const resumen = vale.length
    ? cap(vale.map(([, t]) => lo(t)).join(' · ')) + (vale.length < 2 && !nuevo ? ` · ${lo(sum[1][1])}` : '') + nuevo
    : `Ni aguanta ni pega más${nuevo}`;
  let html = capa(tag, `equipar-${id}`);
  const enc = /<small class="doll-deltas">([\s\S]*?)<\/small>/.exec(html)?.[1] ?? '';
  const encTxt = enc.replace(/<span class="up">/g, '<span class="mq-up">').replace(/<span[^>]*>/g, (m) => (m.includes('mq-up') ? m : '<span>'));
  html = html.replace(/<small class="doll-deltas">[\s\S]*?<\/small>/, `<small>${daText(piece(item))}</small>`);
  const bloque = `<div class="mq-cmp" data-pin="1"><p class="mq-cmp-sum ${ag + dp >= 0 ? 'up' : 'down'}">${resumen}</p><ul class="mq-cmp-rows" data-pin="2">${rows.join('')}</ul><p class="mq-enc" data-pin="3"><span>En los encargos:</span> ${encTxt}</p></div>`;
  html = html.replace('<div class="swap-btns">', `${bloque}<div class="swap-btns">`);
  return retileAll(html);
}

/** El recuadro de una pieza (arcón), en cifras de pelea y, debajo, lo de los encargos. */
function tipStats(p, mejora) {
  const lines = [];
  if (p.da.golpe) lines.push(`<span><b class="item-chip mq-GOL">GOL</b> +${f1(p.da.golpe)} de golpe</span>`);
  if (p.da.defensa) lines.push(`<span><b class="item-chip mq-DEF">DEF</b> +${f1(p.da.defensa)} de defensa <small>(le quita más a cada golpe)</small></span>`);
  if (p.da.vida) lines.push(`<span><b class="item-chip mq-VID">VID</b> +${f1(p.da.vida)} de vida</span>`);
  if (p.da.critico) lines.push(`<span><b class="item-chip mq-CRI">CRÍ</b> +${pc(p.da.critico)} de crítico</span>`);
  if (p.da.mente) lines.push(`<span><b class="item-chip mq-MEN">MEN</b> su habilidad, un ${pc(p.da.mente)} más fuerte</span>`);
  if (p.perk) lines.push(`<span data-pin="2">${ESTAR} <b>${PERK[p.perk].nombre}:</b> ${PERK[p.perk].efecto}</span>`);
  if (p.slot === 'complemento' && p.perk)
    lines.push('<small>Un complemento con ventaja no da nada más en la pelea.</small>');
  if (mejora) lines.push(mejora);
  lines.push(`<small class="mq-enc" data-pin="3"><span>En los encargos:</span> ${encText(p)}</small>`);
  return `<div class="item-tip-stats" data-pin="1">${lines.join('')}</div>`;
}
function arcon(tag, item) {
  const panel = retileAll(capa(tag, 'arcon', 0));
  let tip = capa(tag, 'arcon', 1);
  const mejora = /<small>Se puede mejorar[^<]*<\/small>/.exec(tip)?.[0];
  const p = piece(item);
  if (item !== 'Escudo de la torre') {
    // Otro recuadro con el mismo molde: nombre, icono (el de su casilla), ranura y sitio.
    const icon = new RegExp(`aria-label="${item}[\\s\\S]*?<img src="([^"]+)"`).exec(panel)?.[1];
    tip = tip
      .replace(/Escudo de la torre/g, item)
      .replace(/(class="item-tip-icon[\s\S]*?<img src=")[^"]+/, `$1${icon}`)
      .replace('Épico · Cuerpo', `${['Común', 'Bueno', 'Raro', 'Épico', 'Legendario'][p.rarity]} · ${{ arma: 'Arma', cuerpo: 'Cuerpo', complemento: 'Complemento' }[p.slot]}`)
      .replace(/(<div class="item-tip[^"]*" role="tooltip" style=")[^"]*"/, `$1" data-junto="${item}"`);
  }
  tip = tip.replace(/<div class="item-tip-stats">[\s\S]*?<\/div>(?=<p class="item-tip-desc"|<div class="item-tip-foot")/, tipStats(p, item === 'Escudo de la torre' ? mejora : null));
  return panel + tip;
}

/** La lista de héroes con el consejo por la ficha (opción B, con umbral). */
function lista(tag) {
  let html = capa(tag, 'lista');
  html = html.replace(/<article class="row">[\s\S]*?<\/article>/g, (row) =>
    /Quiteria|Casilda/.test(row) ? row.replace(/<span[^>]*class="gear-mark"[^>]*>[\s\S]*?<\/svg><\/span>/, '') : row,
  );
  html = html.replace(/(<span[^>]*class="gear-mark")/, '$1 data-pin="1"');
  const t = H('telmo').cambios.find((c) => c.item === 'Escudo de la torre');
  const ag = Math.round((t.con.aguante / H('telmo').ahora.aguante - 1) * 100);
  return `${html}<p class="hold-help" data-sobre=".gear-mark" data-pin="2">Hay un escudo mejor en el arcón para Telmo: aguantaría un ${ag} % más.</p>`;
}
function fichaConsejo(tag) {
  const h = H('bruno');
  let html = capa(tag, 'ficha-bruno');
  html = regear(html, h);
  // «Mejor» en el arma (el hacha) y el cuerpo (la coraza +1), no en el complemento.
  const mejor = /<span class="gear-better">[^<]*<\/span>/.exec(html)[0];
  html = html.replace(/(data-tut="equipo-complemento"[\s\S]*?)<span class="gear-better">[^<]*<\/span>/, '$1');
  html = html.replace(/(data-tut="equipo-arma"[\s\S]*?<\/small>)/, `$1${mejor}`);
  html = html.replace(/has-better/g, '').replace(/(data-tut="equipo-(arma|cuerpo)"[^>]*class="[^"]*)/g, '$1 has-better');
  const co = h.cambios.find((c) => c.item === 'Coraza abollada' && c.plus === 1);
  const ha = h.cambios.find((c) => c.item === 'Hacha de guerra rúnica');
  const ag = Math.round((co.con.aguante / h.ahora.aguante - 1) * 100);
  const dp = Math.round((ha.con.dps / h.ahora.dps - 1) * 100);
  const txt = `Hay una coraza y un hacha mejores en el arcón para Bruno: aguantaría un ${ag} % más y pegaría un ${dp} % más.`;
  html = html.replace(/data-help="[^"]*" title="[^"]*"(\s+role="group" aria-label="Equipo")/, `data-help="${txt}" title="${txt}"$1`);
  html = html.replace('class="gear-row"', 'class="gear-row" data-pin="1"');
  return `${html}<p class="hold-help" data-sobre=".gear-row" data-pin="2">${txt}</p>`;
}

// ——— La pelea: lo nuevo, encima de la captura ———
const PELEA = {
  esc: {
    falla: [835, 420],
    esquiva: [470, 400],
    escudo: [652, 398],
    cartel: [640, 118],
  },
  mov: {
    falla: [248, 600],
    esquiva: [92, 545],
    escudo: [182, 574],
    cartel: [210, 300],
  },
};
function pelea(tag) {
  const P = PELEA[tag];
  void tag;
  return `<b class="mq-float mq-falla" style="left:${P.falla[0]}px;top:${P.falla[1]}px" data-pin="1">¡Falla!</b>
<b class="mq-float mq-esquiva" style="left:${P.esquiva[0]}px;top:${P.esquiva[1]}px" data-pin="2">¡Esquiva!</b>
<span class="mq-escudito" style="left:${P.escudo[0]}px;top:${P.escudo[1]}px" data-pin="3"><svg viewBox="0 0 7 8" width="${tag === 'esc' ? 21 : 14}" height="${tag === 'esc' ? 24 : 16}"><path d="M0 0h7v4h-1v2h-1v1h-1v1h-1v-1h-1v-1h-1v-2h-1z" fill="#c0cbdc" stroke="#181425" stroke-width=".7"/></svg></span>`;
}
function peleaInicio(tag) {
  const st = CAP[tag].estados['pelea-inicio'];
  const P = PELEA[tag];
  // Orden del primer golpe (iniciativa): Bruno, Telmo, Quiteria, Casilda.
  const orden = D.heroes
    .map((h, i) => ({ i, cool: h.ahora.ficha.cool, name: h.name }))
    .sort((a, b) => a.cool - b.cool)
    .map((x, n) => ({ ...x, n: n + 1 }));
  const badges = orden
    .map(({ i, n, cool }) => {
      const [x, y] = st.cartas[i];
      return `<span class="mq-orden ${n === 1 ? 'is-first' : ''}" style="left:${x - 6}px;top:${y - 10}px"${n === 1 ? ' data-pin="2"' : ''}>${n}º<small>${f1(cool)} s</small></span>`;
    })
    .join('');
  return `<div class="mq-cartel" style="left:${P.cartel[0]}px;top:${P.cartel[1]}px" data-pin="1"><b>¡Bruno se adelanta!</b><small>Pega el primero (Destreza 10)</small></div>${badges}`;
}

// ——— Las láminas ———
const L = [];
const lam = (id, titulo, tag, bg, html, notas, extra = {}) => L.push({ id: `${id}-${tag}`, base: id, titulo, tag, bg, html, notas, ...extra });
for (const tag of ['esc', 'mov']) {
  const sc = { sel: '.qs-scroll', to: '.attrs', off: tag === 'esc' ? -10 : -6 };
  lam('a-ficha', '(a) Ficha del héroe: «En combate»', tag, 'ficha-casilda', ficha(tag, 'casilda', tag === 'esc' ? 'golpe' : 'habilidad'), [
    'El bloque nuevo «En combate», entre los atributos y las habilidades de siempre: ocho cifras, las que usa la pelea.',
    `La cifra tocada (marco dorado) explica de dónde sale, con palabras («${tag === 'esc' ? '+3,6 por su Mente (9)' : 'su Mente (9) y el colgante…'}»), sin fórmulas.`,
    'Las ventajas del equipo, con su efecto en la pelea y la pieza que la da.',
    'Debajo de cada atributo, a qué sirve (cambia por clase: la clériga pega también con la Mente).',
    'Las habilidades de los encargos, con su título: siguen valiendo mientras los encargos tiren dados.',
  ], { scroll: sc });
  lam('b-equipar', '(b) Al equipar: qué sube (cota → escudo de la torre)', tag, 'equipar-telmo', equipar(tag, 'telmo', 'Escudo de la torre'), [
    'Una frase con lo que gana, de las cifras de la ficha (cuánto más aguanta y cuánto más pega).',
    'Solo las cifras que cambian: antes → después y cuánto; en verde lo que sube, en rojo lo que baja.',
    'Lo de los encargos, debajo y en pequeño. Las casillas de abajo ya dicen lo que dan en la pelea (DEF, VID…).',
  ]);
  lam('b2-equipar', '(b) Al equipar: sube una cosa y baja otra (ganzúas)', tag, 'equipar-bruno', equipar(tag, 'bruno', 'Ganzúas de sombra'), [
    'Con ventaja, el complemento no da nada más: Bruno pierde el crítico y el golpe de las ganzúas de latón, pero pega el primero.',
    'Lo que baja, en rojo.',
    'En los encargos sí sube (Trampas): por eso conviene enseñar las dos cosas mientras haya tiradas.',
  ]);
  lam('c-arcon', '(c) Arcón: piezas y recuadro de una coraza', tag, 'arcon', arcon(tag, 'Escudo de la torre'), [
    'El recuadro: lo que da en la pelea según su ranura (un escudo, defensa y vida; ya no «+2 Combate»).',
    'La ventaja con su efecto en la pelea.',
    'Lo de los encargos, al pie.',
  ], { pinsExtra: [['.item-grid', '4']], notasExtra: ['Las chapas de cada casilla, en cifras de pelea: GOL (golpe) en las armas, DEF y VID en el cuerpo; en un complemento con ventaja, su ventaja.'] });
  lam('c2-arcon', '(c) Arcón: un complemento con ventaja', tag, 'arcon', arcon(tag, 'Ganzúas de sombra'), [
    'Unas ganzúas con emboscada: su ventaja y nada más en la pelea.',
    'La ventaja, con lo que hace en la pelea.',
    'En los encargos, sus Trampas y lo de siempre.',
  ]);
  lam('d-consejo', '(d) Consejo del arcón, por la ficha (lista de héroes)', tag, 'lista', lista(tag), [
    'La marca del cofre solo en quien gana de verdad (desde un 5 % en combate): hoy salía en los cuatro.',
    'El aviso dice qué gana: «aguantaría un 22 % más». Hoy le proponía a Telmo el mandoble (+0,5 de golpe, un 2 %).',
  ]);
  lam('d2-consejo', '(d) Consejo del arcón, en la ficha (Bruno)', tag, 'ficha-bruno', fichaConsejo(tag), [
    '«Mejor» en el arma (el hacha rúnica) y en el cuerpo (la coraza +1), por la ficha. Hoy marcaba el escudo y las ganzúas de sombra (que en la pelea le quitan un 6 %).',
    'El aviso con lo que gana en la pelea. Las casillas dicen lo que da cada pieza en combate.',
  ]);
  lam('e-pelea', '(e) La pelea: fallo, esquiva y golpe a medias', tag, 'pelea', pelea(tag), [
    '«¡Falla!» en gris sobre el enemigo, donde saldría el número (uno de cada veinte golpes).',
    '«¡Esquiva!» en azul sobre el héroe que lo esquiva (su esquiva, de la Destreza).',
    'Opcional: un escudito junto al número cuando la guardia le quita daño.',
  ]);
  lam('e2-pelea', '(e) La pelea: quién pega primero', tag, 'pelea-inicio', peleaInicio(tag), [
    'Un cartel al empezar: quién se adelanta y por qué. Con emboscada: «¡Emboscada! Bruno pega al instante».',
    'El orden del primer golpe sobre cada tarjeta (con su segundo), solo los primeros segundos.',
  ]);
}

// ——— Fondos (una vez cada uno) ———
const BG = {};
// Con un panel abierto la escena no sale en la captura (sale negra): de fondo, las capturas de
// hoy (`tools/shots/combate-ficha.mjs`), que tienen la escena; el panel nuevo tapa el de antes.
const HOY = {
  'ficha-casilda': 'hoy-ficha',
  'equipar-telmo': 'hoy-ficha',
  'equipar-bruno': 'hoy-ficha',
  'ficha-bruno': 'hoy-consejo-ficha',
  arcon: 'hoy-arcon',
  lista: 'hoy-consejo-lista',
};
for (const tag of ['esc', 'mov'])
  for (const [k, v] of Object.entries(CAP[tag].estados)) {
    const hoy = HOY[k] && readFileSync(new URL(`${HOY[k]}-${tag}.png`, here)).toString('base64');
    BG[`${k}-${tag}`] = `data:image/png;base64,${hoy || v.bg}`;
  }
const used = new Set(L.map((l) => `${l.bg}-${l.tag}`));
for (const k of Object.keys(BG)) if (!used.has(k)) delete BG[k];

const MQ_CSS = `
.mq-star{display:inline-block;vertical-align:-1px;image-rendering:pixelated}
.mq-sec{display:flex;align-items:baseline;gap:6px;margin:14px 0 6px;font-family:var(--pixel);color:var(--gold);font-size:13px;letter-spacing:.5px}
.mq-sec span{font-family:var(--body);color:var(--letra-suave);font-size:12px;letter-spacing:0}
.mq-stats{grid-template-columns:repeat(4,1fr)!important;gap:6px!important}
.mq-stat{padding:6px 2px 5px;border:2px solid rgb(233 228 242 / .14);background:rgb(233 228 242 / .04)}
.mq-stat.is-sel{border-color:var(--gold);box-shadow:0 0 0 2px rgb(254 174 52 / .3)}
.mq-stat b{font-size:20px!important}
.mq-stat small{white-space:nowrap}
.mq-stat em,.mq-da{display:block;font-style:normal;font-size:12px;line-height:1.15;color:var(--letra-suave);margin-top:2px}
.mq-desg{margin:8px 0 4px}
.mq-ventajas{margin-top:6px}
.mq-ventajas .trait{cursor:default}
.mq-ventajas .trait small{color:var(--letra-suave);font-size:11px}
.mq-cmp{margin:8px 0 10px;padding:8px 10px;border:1px solid rgb(233 228 242 / .14);background:rgb(233 228 242 / .04)}
.mq-cmp-sum{margin:0 0 6px;font-family:var(--pixel);font-size:14px}
.mq-cmp-sum.up{color:var(--letra-bien)}.mq-cmp-sum.down{color:var(--letra-aviso)}
.mq-cmp-rows{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:auto auto 1fr;gap:3px 12px;font-size:14px}
.mq-cmp-rows li{display:contents}
.mq-cmp-rows span{color:var(--letra-clara)}
.mq-cmp-rows b{font-family:var(--pixel);font-weight:400;color:var(--letra-clara);white-space:nowrap}
.mq-cmp-rows i{font-style:normal;font-family:var(--pixel);font-size:13px}
.mq-cmp-rows li.up b,.mq-cmp-rows li.up i{color:var(--letra-bien)}
.mq-cmp-rows li.down b,.mq-cmp-rows li.down i{color:var(--letra-mal)}
.mq-enc{display:block;margin:6px 0 0;font-size:12px;color:var(--letra-suave)}
.mq-enc span{margin-right:6px}.mq-enc .mq-up{color:var(--letra-bien)}
.mq-enc>span:first-child{color:var(--letra-clara)}
.item-chip.mq-GOL{background:var(--wine)}
.item-chip.mq-DEF{background:var(--steel)}
.item-chip.mq-VID{background:var(--tinta-bien)}
.item-chip.mq-CRI{background:#9a5a12}
.item-chip.mq-MEN{background:var(--grape)}
.item-chip.mq-PERK{background:var(--gold);color:var(--ink)}
.mq-float{position:fixed;z-index:30;font-family:'Pixelify Sans';font-weight:700;font-size:22px;letter-spacing:1px;transform:translate(-50%,-50%);
 text-shadow:2px 0 var(--ink),-2px 0 var(--ink),0 2px var(--ink),0 -2px var(--ink),2px 2px var(--ink),-2px 2px var(--ink),2px -2px var(--ink),-2px -2px var(--ink)}
.mq-falla{color:#c0cbdc}.mq-esquiva{color:#7fd0ff}
.mov .mq-float{font-size:16px}
.mq-escudito{position:fixed;z-index:30;image-rendering:pixelated}
.mq-cartel{position:fixed;z-index:30;transform:translateX(-50%);text-align:center;padding:8px 18px;background:rgb(17 14 28 / .84);border:2px solid rgb(254 174 52 / .55)}
.mq-cartel b{display:block;font-family:Silkscreen,monospace;font-weight:400;color:var(--gold);font-size:20px;letter-spacing:2px;text-shadow:0 2px 0 var(--ink)}
.mov .mq-cartel b{font-size:15px}
.mq-cartel small{display:block;color:var(--letra-clara);font-size:13px;margin-top:2px}
.mq-orden{position:fixed;z-index:30;display:flex;align-items:baseline;gap:3px;padding:1px 5px;font-family:var(--pixel);font-size:14px;color:var(--ink);background:var(--mist);box-shadow:0 0 0 2px var(--ink)}
.mq-orden small{font-size:11px;color:var(--steel)}
.mq-orden.is-first{background:var(--gold)}.mq-orden.is-first small{color:var(--ink)}
.mq-pin{position:fixed;z-index:99;width:20px;height:20px;border-radius:50%;background:#fff;color:#181425;font:700 13px/20px 'Pixelify Sans',monospace;text-align:center;
 box-shadow:0 0 0 2px #181425,0 0 0 4px #fff,0 2px 6px rgb(0 0 0 / .6);pointer-events:none}
img.mq-bg{position:fixed;left:0;top:0;z-index:0;image-rendering:pixelated}
html.mq-gal,html.mq-gal body{overflow:auto!important;height:auto!important;position:static!important;background:#0d0b16!important}
.mq-pagina{max-width:1360px;margin:0 auto;padding:24px;color:var(--letra-clara);font-family:var(--body);font-size:15px}
.mq-pagina h1{font-family:Silkscreen,monospace;font-weight:400;color:var(--gold);font-size:22px;letter-spacing:1px;margin:0 0 6px}
.mq-pagina h2{font-family:Silkscreen,monospace;font-weight:400;color:var(--gold);font-size:15px;letter-spacing:1px;margin:34px 0 8px}
.mq-pagina p{color:var(--letra-suave);max-width:920px;line-height:1.4}
.mq-par{display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap}
.mq-par iframe{border:2px solid rgb(233 228 242 / .2);background:#000;flex:none}
.mq-notas{max-width:1300px;margin:8px 0 0;padding-left:22px;color:var(--letra-clara);line-height:1.4}
.mq-notas li{margin:2px 0}
`;

const solo = `
const P = new URLSearchParams(location.search).get('l');
const L = ${JSON.stringify(L.map(({ id, tag, bg, scroll, pinsExtra }) => ({ id, tag, bg: `${bg}-${tag}`, scroll, pinsExtra })))};
if (P) {
  const l = L.find((x) => x.id === P);
  document.body.className = l.tag;
  document.body.innerHTML = '<img class="mq-bg" src="' + BG[l.bg] + '">' + document.getElementById('t-' + P).innerHTML;
  addEventListener('load', () => setTimeout(() => {
    if (l.scroll) {
      const s = document.querySelector(l.scroll.sel), to = document.querySelector(l.scroll.to);
      if (s && to) s.scrollTop += to.getBoundingClientRect().top - s.getBoundingClientRect().top + l.scroll.off;
    }
    // Recuadros que van junto a una casilla o sobre un elemento.
    for (const el of document.querySelectorAll('[data-junto]')) {
      const t = [...document.querySelectorAll('.item-tile')].find((x) => x.getAttribute('aria-label').startsWith(el.dataset.junto));
      if (!t) continue;
      const r = t.getBoundingClientRect(), W = el.offsetWidth;
      el.style.left = Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2)) + 'px';
      const below = r.bottom + 260 < innerHeight || r.top < 260;
      if (below) el.style.top = r.bottom + 10 + 'px'; else el.style.bottom = innerHeight - r.top + 10 + 'px';
    }
    for (const el of document.querySelectorAll('[data-sobre]')) {
      const t = document.querySelector(el.dataset.sobre);
      if (!t) continue;
      const r = t.getBoundingClientRect(), half = Math.min(280, innerWidth - 24) / 2;
      el.style.left = Math.max(12 + half, Math.min(innerWidth - 12 - half, r.left + r.width / 2)) + 'px';
      if (r.top < 90) { el.classList.add('below'); el.style.top = r.bottom + 'px'; } else el.style.top = r.top + 'px';
    }
    for (const [sel, n] of l.pinsExtra || []) document.querySelector(sel)?.setAttribute('data-pin', n);
    setTimeout(() => {
      for (const el of document.querySelectorAll('[data-pin]')) {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const p = document.createElement('div');
        p.className = 'mq-pin';
        p.textContent = el.dataset.pin;
        p.style.left = Math.max(2, Math.min(innerWidth - 24, r.left - 24)) + 'px';
        p.style.top = Math.max(2, Math.min(innerHeight - 24, r.top - 6)) + 'px';
        document.body.appendChild(p);
      }
      document.body.dataset.listo = '1';
    }, 50);
  }, 300));
} else {
  document.documentElement.classList.add('mq-gal');
  document.body.prepend(document.getElementById('galeria').content.cloneNode(true));
}
`;

const bases = [...new Set(L.map((l) => l.base))];
const galeria = `<div class="mq-pagina">
<h1>Maquetas · la ficha de combate en la interfaz (T2.3)</h1>
<p>Solo con Beta (sin Beta, todo como hoy). Las cifras salen de <code>combatStats</code> (T2.1) para cuatro héroes de nivel 5 (<code>cifras.json</code>): Telmo, guerrero valiente; Quiteria, maga; Casilda, clériga; Bruno, pícaro. Las pantallas son DOM del juego de verdad (sacado con <code>captura.mjs</code>) con lo nuevo encima; los números blancos se explican debajo de cada una. Cada lámina se abre sola con <code>?l=&lt;id&gt;</code>.</p>
${bases
  .map((b) => {
    const [e, m] = ['esc', 'mov'].map((t) => L.find((l) => l.id === `${b}-${t}`));
    const notas = [...e.notas, ...(e.notasExtra ?? [])];
    return `<h2>${e.titulo}</h2><div class="mq-par"><iframe loading="lazy" src="?l=${e.id}" width="1280" height="760" title="${e.titulo} (escritorio)"></iframe><iframe loading="lazy" src="?l=${m.id}" width="420" height="860" title="${e.titulo} (móvil)"></iframe></div><ol class="mq-notas">${notas.map((n) => `<li>${n}</li>`).join('')}</ol>`;
  })
  .join('\n')}
</div>`;

const htmlAttrs = CAP.esc.html;
const out = `<!doctype html><html${htmlAttrs}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Maquetas · la ficha de combate (T2.3)</title>
<style>${css}</style><style>${MQ_CSS}</style></head><body>
<template id="galeria">${galeria}</template>
${L.map((l) => `<template id="t-${l.id}">${l.html}</template>`).join('\n')}
<script>const BG = ${JSON.stringify(BG)};</script>
<script>${solo}</script>
</body></html>`;
writeFileSync(new URL('index.html', here), out);
console.log('index.html', Math.round(out.length / 1024), 'KB,', L.length, 'láminas');
