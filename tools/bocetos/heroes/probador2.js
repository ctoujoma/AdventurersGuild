(function(){
const D = __DATA__;
const P = D.P, TIER = D.TIER, HAIR = D.HAIR, INK = D.INK, SKINS = D.SKINS, CLASE = D.CLASE;
const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (const k in D.poses) D.poses[k].forEach(f => { f.g = f.g.map(r => typeof r === 'string' ? [...r].map(c => c === '.' ? null : D.pal[CH.indexOf(c)]) : r); });
// --- anclas por defecto (si el taller no trae las suyas): cabeza = mayor mancha de piel; puños = las otras ---
function skinComps(g){
  const PI = new Set(D.piel), h = g.length, w = g[0].length, seen = new Set(), out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    if (!PI.has(g[y][x]) || seen.has(x+','+y)) continue;
    const st = [[x,y]], pts = []; seen.add(x+','+y);
    while (st.length){ const [a,b] = st.pop(); pts.push([a,b]);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++){ const X = a+dx, Y = b+dy;
        if (X >= 0 && X < w && Y >= 0 && Y < h && !seen.has(X+','+Y) && PI.has(g[Y][X])){ seen.add(X+','+Y); st.push([X,Y]); } } }
    out.push(pts);
  }
  return out.sort((a, b) => b.length - a.length);
}
function frameInfo(g){
  const cs = skinComps(g); if (!cs.length) return {head: [0,0,1,1], fists: []};
  const hd = cs[0], xs = hd.map(p => p[0]), ys = hd.map(p => p[1]);
  const fists = cs.slice(1).filter(c => c.length >= 2).map(c => [c.reduce((a,p) => a+p[0], 0)/c.length, c.reduce((a,p) => a+p[1], 0)/c.length, c.length]);
  return {head: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], fists};
}
const leftAt = (g, y) => { const r = g[y]; if (!r) return null; const i = r.findIndex(Boolean); return i < 0 ? null : i; };
// Dónde van escudo, hombrera, cuello (amuleto y broche) y capa si nadie lo ha dicho.
function defaults(fr){
  const [x0, y0, x1, y1] = fr.head, out = {};
  if (fr.back) out.escudo = {x: fr.back[0], y: fr.back[1]};
  const hy = y1 + 2, hx = leftAt(fr.g, hy); if (hx !== null) out.hombro = {x: hx + 1.5, y: hy - .5}; // un píxel más arriba que antes (usuario)
  out.cuello = {x: x1 - 2, y: y1 + 1};
  const cx = leftAt(fr.g, y1 + 1); if (cx !== null) out.capa = {x: cx, y: y1 + 1};
  return out;
}
const anc = (fr, k) => (fr.anclas && fr.anclas[k]) || defaults(fr)[k];
const ROPA = new Set(D.ropa), PIEL = new Set(D.piel), BOTA = new Set(D.bota);
const hx = c => [1,3,5].map(j => parseInt(c.slice(j, j+2), 16));
const lum = c => { const v = hx(c); return v[0]*.3 + v[1]*.59 + v[2]*.11; };
const pr = x => { const f = Math.floor(x), d = x - f; return d > .5 ? f+1 : d < .5 ? f : (f % 2 === 0 ? f : f+1); };
function rampMap(src, ramp){ const m = {}; src.forEach((c,i) => m[c] = ramp[Math.min(ramp.length-1, pr(i*(ramp.length-1)/Math.max(1, src.length-1)))]); return m; }
function grow(g, p){ const w = g[0].length + 2*p, e = () => Array(w).fill(null); return [...Array.from({length:p}, e), ...g.map(r => [...Array(p).fill(null), ...r, ...Array(p).fill(null)]), ...Array.from({length:p}, e)]; }
function trim(g){ g = g.filter(r => r.some(Boolean)); const c = []; for (let x=0; x<g[0].length; x++) if (g.some(r => r[x])) c.push(x); return g.map(r => r.slice(c[0], c[c.length-1]+1)); }
const inside = (g, x, y) => y >= 0 && y < g.length && x >= 0 && x < g[0].length;
const GEMA = {'común': ['#0099db','#2ce8f5'], 'raro': ['#68386c','#b55088'], 'legendario': ['#e43b44','#fee761']};
function arma(g, gx, gy, ang, kind, metal, cab){ // cab: caja de la cabeza [x0,y0,x1,y1] (el bastón pasa por detrás)
  if (kind === 'baston'){ let a = ((ang + 90) % 360 + 540) % 360 - 180; ang = -90 + Math.max(-25, Math.min(25, a * .35)); // el bastón va casi vertical
    if (cab && gy > cab[3] && gx >= cab[0]-2 && gx <= cab[2]+1) ang = -114; } // mano bajo la cabeza: se inclina hacia la espalda para que se vea la gema
  const dx = Math.cos(ang*Math.PI/180), dy = Math.sin(ang*Math.PI/180);
  const line = (n0, n1) => { const out = []; for (let k = Math.trunc(n0*4); k <= Math.trunc(n1*4); k++){ const p = [pr(gx+dx*k/4), pr(gy+dy*k/4)]; if (!out.some(q => q[0]===p[0] && q[1]===p[1])) out.push(p); } return out; };
  let px = -dy, py = dx; if (px < 0 || (Math.abs(px) < .2 && py > 0)){ px = -px; py = -py; }
  const pts = []; let detras = () => false; // detras(x,y): ese punto va por detrás del cuerpo
  if (kind === 'espada'){ line(-1.5,.5).forEach(([x,y]) => pts.push([x,y,P.bark])); [-1,0,1].forEach(s => pts.push([pr(gx+dx*1.2+px*s), pr(gy+dy*1.2+py*s), P.gold])); line(2,8.5).forEach(([x,y]) => pts.push([x,y,metal[3]])); }
  else if (kind === 'daga'){ line(-1,.5).forEach(([x,y]) => pts.push([x,y,P.bark])); [-1,1].forEach(s => pts.push([pr(gx+dx*1.2+px*s), pr(gy+dy*1.2+py*s), metal[2]])); line(1.5,3.5).forEach(([x,y]) => pts.push([x,y,metal[3]])); }
  else if (kind === 'hacha'){ line(-1.5,7.5).forEach(([x,y]) => pts.push([x,y,P.oak])); [1,2].forEach(s => [5.5,6.5,7.5].forEach(t => pts.push([pr(gx+dx*t+px*s), pr(gy+dy*t+py*s), s===1 ? metal[2] : metal[3]]))); }
  else if (kind === 'baston'){ // vara larga con gema entre dos garras, por encima de la cabeza (como el del juego)
    const gm = GEMA[metal.t] || GEMA['común'];
    const L = 14;
    line(-8,L-.5).forEach(([x,y]) => pts.push([x,y,P.oak])); line(-8,-7.5).forEach(([x,y]) => pts.push([x,y,P.bark]));
    [-1,1].forEach(s => pts.push([pr(gx+dx*(L-.5)+px*s), pr(gy+dy*(L-.5)+py*s), metal.t === 'legendario' ? metal[3] : P.oak]));
    pts.push([pr(gx+dx*L), pr(gy+dy*L), gm[0]]); pts.push([pr(gx+dx*(L+1)), pr(gy+dy*(L+1)), gm[1]]);
    pts.push([pr(gx+dx*(L+.5)+px), pr(gy+dy*(L+.5)+py), gm[0]]); pts.push([pr(gx+dx*(L+.5)-px), pr(gy+dy*(L+.5)-py), gm[0]]);
    if (cab) detras = (x, y) => x >= cab[0]-1 && x <= cab[2]+1 && y >= cab[1]-3 && y <= cab[3]; } // por delante del cuerpo, por detrás de la cabeza
  else if (kind === 'varita'){ // vara corta con la punta encendida
    const gm = GEMA[metal.t] || GEMA['común'];
    line(-1,3.5).forEach(([x,y]) => pts.push([x,y,P.bark])); line(1.5,3.5).forEach(([x,y]) => pts.push([x,y,metal.t === 'legendario' ? metal[3] : P.oak]));
    pts.push([pr(gx+dx*4.5), pr(gy+dy*4.5), gm[0]]); pts.push([pr(gx+dx*5.5), pr(gy+dy*5.5), gm[1]]); }
  else if (kind === 'arco'){ // siempre en vertical y hacia delante, como en el juego (no gira con la mano)
    const madera = metal.t === 'legendario' ? metal[3] : P.oak;
    for (let s = -5; s <= 5; s += .5){ const f = (s/5)**2; pts.push([pr(gx + 1 - 2.2*f), pr(gy + s), Math.abs(s) > 4 ? P.bark : madera]); }
    for (let s = -4; s <= 4; s += 1) pts.push([pr(gx - 1.2), pr(gy + s), P.fog || '#c0cbdc']); }
  else if (kind === 'maza'){ line(-1.5,5.5).forEach(([x,y]) => pts.push([x,y,P.oak])); [-1,0,1].forEach(a => [-1,0,1].forEach(b => pts.push([pr(gx+dx*7+a), pr(gy+dy*7+b), (a+b)%2 ? metal[1] : metal[3]]))); }
  const ocupado = new Set(); pts.forEach(([x,y]) => { if (inside(g,x,y) && g[y][x] !== null && detras(x,y)) ocupado.add(x+','+y); });
  const vis = pts.filter(([x,y]) => !ocupado.has(x+','+y));
  const mine = new Set(pts.map(([x,y]) => x+','+y));
  vis.forEach(([x,y,c]) => { if (inside(g,x,y)) g[y][x] = c; });
  vis.forEach(([x,y]) => [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b]) => { const X=x+a, Y=y+b; if (!mine.has(X+','+Y) && inside(g,X,Y) && g[Y][X] === null) g[Y][X] = INK; }));
}
// --- capas de la cabeza: se pintan en una cabeza derecha y se giran con RotSprite al ángulo de la cabeza ---
const LH = {x0: 12, y0: 12, x1: 17, y1: 18}; // cabeza virtual derecha (la piel del quieto mide 6×7)
function paintHead(g, H, ox, oy, grid, ink){
  grid.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.' || !ink[ch]) return;
    const X = H.x0 - 1 + ox + c, Y = H.y0 - 1 + oy + r;
    if (inside(g, X, Y)) g[Y][X] = ink[ch];
  }));
}
function scale2x(a){
  const h = a.length, w = a[0].length, o = Array.from({length: h*2}, () => Array(w*2).fill(null));
  const at = (x, y) => a[Math.min(h-1, Math.max(0, y))][Math.min(w-1, Math.max(0, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const P0 = a[y][x], A = at(x, y-1), B = at(x+1, y), C = at(x-1, y), Dd = at(x, y+1);
    let e0 = P0, e1 = P0, e2 = P0, e3 = P0;
    if (C !== B && A !== Dd){ e0 = C === A ? A : P0; e1 = A === B ? B : P0; e2 = Dd === C ? C : P0; e3 = B === Dd ? Dd : P0; }
    o[2*y][2*x] = e0; o[2*y][2*x+1] = e1; o[2*y+1][2*x] = e2; o[2*y+1][2*x+1] = e3;
  }
  return o;
}
const rotCache = new Map();
// Ajuste de cada capa de la cabeza por clase del cuerpo (en px; se cambia y guarda en el taller, colección «ajustes»).
// De serie: el mago tiene la cara más larga (barba 1 px más abajo).
const AJ = {mago: {barba: {x: 0, y: 1}}};
const aj = (o, k) => ((AJ[cuerpoDe(o)] || {})[k]) || {x: 0, y: 0};
const cuerpoDe = o => D.baseClase || o.clase; // clase de los marcos del cuerpo
function headLayer(o){
  const L = Array.from({length: 30}, () => Array(30).fill(null));
  if (o.pelo !== 'calvo' && o.tocado !== 'capucha'){ const [ox, oy, grid] = D.PELO[o.pelo], a = aj(o, 'pelo'); const hc = HAIR[o.color]; paintHead(L, LH, ox + a.x, oy + a.y, grid, {o:hc[0], 1:hc[1], 2:hc[2], 3:hc[3]}); }
  if (o.barba){ const [ox, oy, grid] = D.BARBA, a = aj(o, 'barba'); const hc = HAIR[o.color]; paintHead(L, LH, ox + a.x, oy + a.y, grid, {o:hc[0], 1:hc[2], 2:hc[1]}); }
  if (o.tocado){ const [ox, oy, ink, grid] = D.TOCADO[o.tocado], a = aj(o, o.tocado); paintHead(L, LH, ox + a.x, oy + a.y, grid, ink); }
  return L;
}
// Pega la capa de la cabeza en el fotograma: derecha, tal cual; girada, muestreando la versión ×8 (RotSprite).
function pasteHead(g, L, fr, pad, key){
  // El ancla de la cabeza (cab: x, y, ángulo) cae en el centro de la cabeza virtual.
  const [ax, ay, ang] = fr.cab, lcx = (LH.x0 + LH.x1 + 1) / 2, lcy = (LH.y0 + LH.y1 + 1) / 2;
  if (!ang){ const dx = Math.floor(ax + pad - lcx + .5), dy = Math.floor(ay + pad - lcy + .5);
    L.forEach((r, y) => r.forEach((c, x) => { if (c && inside(g, x+dx, y+dy)) g[y+dy][x+dx] = c; })); return; }
  let big = rotCache.get(key); if (!big){ big = scale2x(scale2x(scale2x(L))); rotCache.set(key, big); }
  const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), fcx = ax + pad, fcy = ay + pad;
  for (let Y = Math.floor(fcy - 15); Y <= fcy + 15; Y++) for (let X = Math.floor(fcx - 15); X <= fcx + 15; X++){
    if (!inside(g, X, Y)) continue;
    const ox = X + .5 - fcx, oy = Y + .5 - fcy;
    const sx = (lcx + ox*ca + oy*sa) * 8, sy = (lcy - ox*sa + oy*ca) * 8;  // giro inverso
    const yy = Math.floor(sy), xx = Math.floor(sx);
    if (yy < 0 || xx < 0 || yy >= big.length || xx >= big[0].length) continue;
    const c = big[yy][xx]; if (c) g[Y][X] = c;
  }
}
function heroe(o, fr, keep){
  const pad = 12;
  let g = fr.g.map(r => r.slice());
  const m = {};
  if (CLASE[o.clase] && o.clase !== D.baseClase) Object.assign(m, rampMap(D.ropa, CLASE[o.clase])); // la clase con su propia hoja no se recolorea
  if (o.piel !== null) Object.assign(m, rampMap(D.piel, SKINS[o.piel]));
  const [x0, y0, x1, y1] = fr.head, up = Math.abs(fr.cab[2]) < 60;
  if (o.coraza){
    const [tier, tipo] = o.coraza; const [met, tr] = TIER[tier];
    g.forEach((r, y) => r.forEach((c, x) => {
      if (!ROPA.has(c)) return;
      if (up && (y < y1 || y > y1 + 7 || x < x0 - 3 || x > x1 + 2)) return; // el peto: bajo la cabeza, sin las mangas
      let k = lum(c) > 70 ? 3 : lum(c) > 40 ? 2 : 1;
      if (tipo === 'placas' && (y - y1) % 3 === 2) k = Math.max(1, k-1);
      if (tipo === 'escamas' && (x + y) % 2) k = Math.max(1, k-1);
      if (tipo === 'cota' && x % 2 === 0 && y % 2 === 0) k = Math.max(1, k-1);
      g[y][x] = met[k];
    }));
    if (tier === 'legendario' && up){ const y = y1 + 3, xs = []; g[y].forEach((c,x) => c && x >= x0-3 && x <= x1+2 && xs.push(x)); if (xs.length) g[y][xs[xs.length-1]-2] = P.cyan; }
    o._met = met;
  }
  g = g.map(r => r.map(c => c ? (m[c] || c) : null));
  if (o.botas && up){ const t = TIER[o.botas][1]; for (let y = g.length-3; y < g.length; y++) g[y].forEach((c,x) => { if (BOTA.has(fr.g[y][x])) g[y][x] = lum(c) < 40 ? t[0] : t[1]; }); }
  g = grow(g, pad);
  const H = {x0: x0+pad, y0: y0+pad, x1: x1+pad, y1: y1+pad};
  const A = k => { const a = anc(fr, k); return a ? {x: a.x + pad, y: a.y + pad} : null; };
  if (o.coraza && up){ // hombrera en el hombro del brazo de delante (ancla: su centro)
    const a = A('hombro'), met = o._met;
    if (a){ const bx = pr(a.x - 1.5), by = pr(a.y - 1.5); ['.oo.','o32o','o21o','.oo.'].forEach((row, r) => [...row].forEach((ch, c) => { const X = bx+c, Y = by+r; if (ch !== '.' && inside(g,X,Y)) g[Y][X] = {o:INK, 1:met[1], 2:met[2], 3:met[3]}[ch]; })); }
  }
  if (o.capa && up){
    const back = g.map(r => r.map(() => null)), cl = TIER[o.capa][1];
    const ca = A('capa'), top = ca ? pr(ca.y) : H.y1 + 1, bot = g.findLastIndex(r => r.some(Boolean)) - 2;
    for (let y = top; y < bot; y++){ const xs = []; g[y].forEach((c,x) => c && xs.push(x)); if (!xs.length) continue;
      const k = 1 + Math.floor((y-top)/5);
      for (let x = xs[0]-k-1; x < xs[0]+2; x++) back[y][x] = (x === xs[0]-k-1 || y === bot-1) ? INK : x < xs[0]-k+1 ? cl[0] : cl[1]; }
    g.forEach((r,y) => r.forEach((c,x) => { if (c === null && back[y][x]) g[y][x] = back[y][x]; }));
    const cu = A('cuello'); if (cu && inside(g, pr(cu.x)+1, pr(cu.y))) g[pr(cu.y)][pr(cu.x)+1] = o.capa === 'legendario' ? P.gold : TIER.raro[0][3];
  }
  const ea = A('escudo');
  if (o.escudo && ea){ // en el puño de atrás (su ancla), por detrás del cuerpo
    const [met, cl] = TIER[o.escudo]; const bx = pr(ea.x) - 3, by = pr(ea.y) - 4;
    ['.oooo.','o2332o','o2cc2o','o2cc3o','o2cc2o','o1221o','.o11o.','..oo..'].forEach((row, r) => [...row].forEach((ch, c) => { const X = bx+c, Y = by+r; if (ch !== '.' && inside(g,X,Y) && g[Y][X] === null) g[Y][X] = {o:INK, 1:met[1], 2:met[2], 3:met[3], c:cl[1]}[ch]; }));
  }
  if (o.amuleto && up){ const cu = A('cuello'); if (cu){ const met = TIER[o.amuleto][0], X = pr(cu.x), Y = pr(cu.y); if (inside(g, X, Y+1)){ g[Y][X] = met[3]; g[Y+1][X] = TIER[o.amuleto][1][1]; } } }
  if (!o._head){ o._head = headLayer(o); o._key = [o.pelo, o.color, o.barba, o.tocado, cuerpoDe(o), JSON.stringify(AJ[cuerpoDe(o)] || {})].join('|'); }
  pasteHead(g, o._head, fr, pad, o._key);
  if (o.arma && fr.hand){
    const [k, t] = o.arma, met = Object.assign([...TIER[t][0]], {t});
    const hb = fr.head && [fr.head[0]+pad, fr.head[1]+pad, fr.head[2]+pad, fr.head[3]+pad];
    arma(g, pr(fr.hand[0])+pad, pr(fr.hand[1])+pad, fr.hand[2], k, met, hb);
    if (k === 'daga' && ea) arma(g, pr(ea.x), pr(ea.y), fr.hand[2], 'daga', met);
  }
  return keep ? {g, pad} : trim(g);
}
// --- secuencias (en tics de 90 ms) ---
const SEQ = {
  quieto: [[0,4],[1,4],[2,4],[3,4],[2,4],[1,4]],
  andar: [[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1]],
  ataque: [[0,6],[1,3],[2,4],[3,3],[4,5],[5,4],[0,6]],
  herido: [[0,8],[1,3],[2,5],[3,4],[0,10]],
  caida: [[0,5],[1,3],[2,3],[3,3],[4,3],[5,16]],
  celebrar: [[0,4],[1,4],[2,3],[3,4],[2,3],[3,4]],
};
const OPC = [
  {h:'Héroe', items:[
    {k:'clase', l:'Clase', o:[['guerrero','Guerrero'],['picaro','Pícaro'],['mago','Mago'],['clerigo','Clérigo'],['explorador','Explorador']]},
    {k:'sexo', l:'Sexo', o:[['m','Hombre'],['f','Mujer',1]]},
  ]},
  {h:'Animación', items:[
    {k:'anim', l:'Pose', o:[['quieto','Quieto'],['andar','Andar'],['ataque','Ataque'],['herido','Herido'],['caida','Caída'],['celebrar','Celebrar'],['todas','Todas en fila']]},
  ]},
  {h:'Rasgos', items:[
    {k:'piel', l:'Piel', o:[[null,'Original'],[0,'Clara'],[1,'Media'],[2,'Morena'],[3,'Oscura']], sw:v => v === null ? D.piel[2] : SKINS[v][1]},
    {k:'pelo', l:'Pelo', o:[['calvo','Calvo'],['corto','Corto'],['largo','Largo'],['coleta','Coleta'],['punta','En punta'],['moño','Moño']]},
    {k:'color', l:'Color del pelo', o:[['negro','Negro'],['castaño','Castaño'],['pelirrojo','Pelirrojo'],['rubio','Rubio'],['canoso','Canoso']], sw:v => HAIR[v][2]},
    {k:'barba', l:'Barba', o:[[false,'Sin barba'],[true,'Con barba']]},
    {k:'tocado', l:'Tocado (aspecto de su clase)', o:[[null,'Ninguno'],['casco','Casco'],['capucha','Capucha · pícaro'],['sombrero','Sombrero · mago',1],['gorra','Gorra · explorador',1]]},
  ]},
  {h:'Equipo', items:[
    {k:'arma', l:'Arma', o:[[null,'Sin arma'],['espada:común','Espada'],['espada:raro','Espada rara'],['espada:legendario','Espada legendaria'],['hacha:común','Hacha'],['hacha:raro','Hacha rara'],['maza:común','Maza'],['maza:legendario','Maza legendaria'],['daga:común','Dos dagas'],['baston:común','Bastón'],['baston:raro','Bastón raro'],['baston:legendario','Bastón legendario'],['varita:común','Varita'],['varita:raro','Varita rara'],['arco:común','Arco'],['arco:raro','Arco raro']]},
    {k:'coraza', l:'Coraza', o:[[null,'Sin coraza'],['común:placas','Placas'],['común:cota','Cota de malla'],['raro:escamas','Escamas rara'],['raro:placas','Placas rara'],['legendario:placas','Placas legendaria'],['legendario:escamas','Escamas legendaria']]},
    {k:'capa', l:'Capa', o:[[null,'Sin capa'],['común','Común'],['raro','Rara'],['legendario','Legendaria']]},
    {k:'escudo', l:'Escudo', o:[[null,'Sin escudo'],['común','Común'],['raro','Raro'],['legendario','Legendario']]},
    {k:'amuleto', l:'Amuleto', o:[[null,'Sin amuleto'],['común','Común'],['raro','Raro'],['legendario','Legendario']]},
    {k:'botas', l:'Botas', o:[[null,'Las de la hoja'],['común','Comunes'],['raro','Raras'],['legendario','Legendarias']]},
  ]},
];
const DEF = {clase:'guerrero', sexo:'m', piel:null, pelo:'corto', color:'castaño', barba:false, tocado:null, arma:'espada:común', coraza:null, capa:null, escudo:null, amuleto:null, botas:null, anim:'andar'};
const st = {...DEF};
const BGS = [['#e6e0cc','Pergamino'],['#3b2a22','Taberna'],['#1d2333','Noche'],['#56703f','Hierba'],['#7b7f86','Piedra']];
let bg = BGS[0][0], cmp = false;
const ctrl = document.getElementById('controls'); const btns = {};
OPC.forEach(sec => {
  const box = document.createElement('div'); box.className = 'group';
  const h2 = document.createElement('h2'); h2.textContent = sec.h; box.appendChild(h2);
  sec.items.forEach(it => {
    const fs = document.createElement('fieldset'); const lg = document.createElement('legend'); lg.textContent = it.l; fs.appendChild(lg);
    const row = document.createElement('div'); row.className = 'row';
    it.o.forEach(([v, label, wip], i) => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.id = 'o-' + it.k + '-' + i;
      if (it.sw){ const s = document.createElement('span'); s.className = 'sw'; s.style.background = it.sw(v); b.appendChild(s); }
      b.appendChild(document.createTextNode(label));
      if (wip){ b.disabled = true; const w = document.createElement('span'); w.className = 'wip'; w.textContent = 'WIP'; b.appendChild(w); }
      b.addEventListener('click', () => { st[it.k] = v; if (it.k === 'clase' && window.PROBADOR && PROBADOR.onClase) PROBADOR.onClase(v); sync(); });
      (btns[it.k] = btns[it.k] || []).push([v, b]); row.appendChild(b);
    });
    fs.appendChild(row); box.appendChild(fs);
  });
  ctrl.appendChild(box);
});
const bgRow = document.getElementById('bgs');
BGS.forEach(([c, l], i) => { const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.id = 'bg-' + i;
  const s = document.createElement('span'); s.className = 'sw'; s.style.background = c; b.append(s, l);
  b.addEventListener('click', () => { bg = c; sync(); }); bgRow.appendChild(b); (btns.bg = btns.bg || []).push([c, b]); });
document.getElementById('cmp').addEventListener('click', () => { cmp = !cmp; sync(); });
document.getElementById('reset').addEventListener('click', () => { Object.assign(st, DEF, {pelo:'calvo', arma:null, anim: st.anim}); sync(); });
const pick = a => a[Math.floor(Math.random()*a.length)];
document.getElementById('rand').addEventListener('click', () => {
  OPC.forEach(sec => sec.items.forEach(it => { if (['clase','sexo','anim'].includes(it.k)) return; st[it.k] = pick(it.o.filter(x => !x[2]))[0]; }));
  sync();
});
function opts(){ return {clase:st.clase, piel:st.piel, pelo:st.pelo, color:st.color, barba:st.barba, tocado:st.tocado,
  arma: st.arma ? st.arma.split(':') : null, coraza: st.coraza ? st.coraza.split(':') : null, capa:st.capa, escudo:st.escudo, amuleto:st.amuleto, botas:st.botas}; }
let cache = {};
function sync(){
  for (const [k, list] of Object.entries(btns)) list.forEach(([v, b]) => b.setAttribute('aria-pressed', String((k === 'bg' ? bg : st[k]) === v)));
  document.getElementById('cmp').setAttribute('aria-pressed', String(cmp));
  document.getElementById('scene').style.background = bg;
  const o = opts(); cache = {};
  for (const k in D.poses) cache[k] = D.poses[k].map(fr => heroe(o, fr));
  if (window.PROBADOR && PROBADOR.onChange) PROBADOR.onChange();
}
function seqFor(k, n){
  const r = [...Array(n).keys()];
  if (k === 'quieto') return [...r, ...r.slice(1, -1).reverse()].map(i => [i, 4]);
  if (k === 'andar') return r.map(i => [i, 1]);
  if (k === 'ataque') return [[0, 6], ...r.slice(1).map(i => [i, 4]), [0, 6]];
  if (k === 'herido') return [[0, 8], ...r.slice(1).map(i => [i, 4]), [0, 10]];
  if (k === 'caida') return [[0, 5], ...r.slice(1, -1).map(i => [i, 3]), [n - 1, 16]];
  return [[0, 4], ...r.slice(1).map(i => [i, 4]), ...r.slice(-2).map(i => [i, 3])];
}
function frameAt(k, tick){ if (!cache[k] || !cache[k].length) return null; const s = seqFor(k, cache[k].length), tot = s.reduce((a, b) => a + b[1], 0); let t = tick % tot; for (const [i, d] of s){ if (t < d) return cache[k][i]; t -= d; } return cache[k][0]; }
const HH = 46; // alto del lienzo: cabe el bastón levantado del mago
function put(c, g, cx){ const h = g.length; const xs = []; g.slice(-3).forEach(r => r.forEach((v,x) => v && xs.push(x)));
  const foot = xs.reduce((a,b) => a+b, 0)/xs.length; const ox = Math.round(cx - foot), oy = HH - 3 - h;
  g.forEach((r,y) => r.forEach((v,x) => { if (v){ c.fillStyle = v; c.fillRect(ox+x, oy+y, 1, 1); } })); }
function draw(cv, list, k){
  const w = Math.max(48, list.length * 40); cv.width = w; cv.height = HH;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, w, HH);
  list.forEach((g, i) => put(c, g, (i + .5) * w / list.length));
  if (k){ cv.style.width = (w*k) + 'px'; cv.style.height = (HH*k) + 'px'; }
}
const big = document.getElementById('big'), x1 = document.getElementById('x1'), x3 = document.getElementById('x3');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KINDS = ['quieto','andar','ataque','herido','caida','celebrar'];
function tick(t){
  const n = reduceMotion ? 0 : Math.floor(t / 90);
  let list = (st.anim === 'todas' ? KINDS.map(k => frameAt(k, n)) : [frameAt(st.anim, n)]).filter(Boolean);
  if (!list.length){ requestAnimationFrame(tick); return; }
  if (cmp) list = [...list, D.contra];
  draw(big, list, 0); big.style.aspectRatio = big.width + '/' + HH; big.style.maxWidth = Math.min(1100, big.width * 8) + 'px';
  draw(x1, list, 1); draw(x3, list, 3);
  requestAnimationFrame(tick);
}
window.PROBADOR = {setPoses(p, base){ D.poses = p; D.baseClase = base || null; sync(); }, frameInfo, defaults, compose: fr => heroe(opts(), fr, true),
  // Como compose, pero para una clase concreta con su propia hoja (sin recolorear su ropa): la vista de las dos clases.
  composeAs(fr, clase){ const o = Object.assign(opts(), {clase}), prev = D.baseClase; D.baseClase = clase; try { return heroe(o, fr, true); } finally { D.baseClase = prev; } }, getClase: () => st.clase, getSt: () => ({...st}), getAjustes: () => JSON.parse(JSON.stringify(AJ)),
  setAjustes(a){ Object.keys(AJ).forEach(k => delete AJ[k]); Object.assign(AJ, JSON.parse(JSON.stringify(a))); sync(); }, onClase: null, onChange: null};
sync(); requestAnimationFrame(tick);

})();
