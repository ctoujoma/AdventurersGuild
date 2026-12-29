import { gremio, mira, toma } from './gremio.mjs';
// Con el servidor de desarrollo (para los amigos inventados).
const modo = process.argv[2];
const { browser, page } = await gremio({ w: 640, h: 360 });
await page.evaluate(async () => {
  const { amigos } = await import('/src/platform/amigos.ts');
  const noms = [
    'Nerea',
    'Tomas',
    'Lucia',
    'Ana',
    'Leo',
    'Marta',
    'Hugo',
    'Iris',
    'Bruno',
    'Vera',
    'Nico',
    'Sara',
    'Teo',
    'Alba',
  ];
  const lista = noms.map((n, i) => ({ id: `${i}`.padStart(2, '0').repeat(11), nombre: n }));
  localStorage.setItem('jarro:amigos', JSON.stringify({ llave: 'x', lista }));
  amigos.conecta = () => {};
  amigos.lista = lista;
  amigos.dentro = true;
  amigos.aqui = new Set(lista.filter((_, i) => i % 4 !== 1).map((x) => x.id));
  amigos.avisa();
});
const q = await page.evaluate(() => window.__scene.palomar.sitio);
console.log(JSON.stringify(q));
await page.evaluate((m) => {
  const s = window.__scene;
  s.setTime(m === 'tarde' ? 0.72 : 0.4);
}, modo);
await mira(page, q.x, q.y - 210, 1);
await page.evaluate(() => {
  window.__scene.outside = false;
});
await page.clock.runFor(5000);
await toma(page, 'rec/palomar-' + modo, 150, {
  cam: (k) => {
    const e = k * k * (3 - 2 * k);
    return [q.x, q.y - 60 - 190 * e];
  },
});
await browser.close();
