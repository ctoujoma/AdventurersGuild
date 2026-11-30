const { chromium } = require('playwright');
// Equipo de cada héroe: [clave, índice de la opción en «Probar»]
const IDX = { piel: v => v === null ? 0 : v + 1 };
const HEROES = {
  guerrero:   { clase: 0, piel: 1, pelo: 1, color: 1, barba: 1, tocado: 1, arma: 2, coraza: 1, capa: 1, escudo: 1, amuleto: 0, botas: 0 },
  picaro:     { clase: 1, piel: 3, pelo: 3, color: 0, barba: 0, tocado: 2, arma: 8, coraza: 0, capa: 0, escudo: 0, amuleto: 0, botas: 0 },
  mago:       { clase: 2, piel: 1, pelo: 2, color: 4, barba: 1, tocado: 0, arma: 11, coraza: 0, capa: 0, escudo: 0, amuleto: 2, botas: 0 },
  clerigo:    { clase: 3, piel: 4, pelo: 0, color: 0, barba: 0, tocado: 0, arma: 6, coraza: 0, capa: 0, escudo: 2, amuleto: 1, botas: 0 },
  explorador: { clase: 4, piel: 2, pelo: 4, color: 2, barba: 0, tocado: 0, arma: 14, coraza: 0, capa: 2, escudo: 0, amuleto: 0, botas: 1 },
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/' + (process.argv[2] || 't11.html')); await p.waitForTimeout(800);
  await p.click('#v-probar');
  const out = {};
  for (const [c, o] of Object.entries(HEROES)) {
    for (const [k, i] of Object.entries(o)) await p.click(`#o-${k}-${i}`);
    out[c] = await p.evaluate(c => { const r = {}; for (const pose of ['quieto','andar','ataque','herido','caida','celebrar'])
      r[pose] = frames.filter(f => claseDe(f) === c && f.pose === pose && !f.fuera).sort((a, b) => a.orden - b.orden).map(f => PROBADOR.composeAs(toFr(f), c).g); return r; }, c);
  }
  require('fs').writeFileSync(__dirname + '/../escena2/heroes.json', JSON.stringify(out));
  const g = out.guerrero.quieto[0];
  console.log('errores', errs, g.length, g[0].length, Object.entries(out).map(([c, r]) => c + ' ' + Object.values(r).map(a => a.length).join('/')).join(' | ')); await b.close();
})();
