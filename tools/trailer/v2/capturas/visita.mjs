import { gremio, mira, toma } from './gremio.mjs';
// La taberna de un amigo: otra partida (inventada), con su nombre y su escudo.
const { browser, page } = await gremio({ w: 640, h: 360 });
await page.evaluate(() => {
  const g = window.__game;
  const s = structuredClone(g.get());
  s.custom = {
    ...s.custom,
    name: 'The Golden Goose',
    color: 'vino',
    symbol: 'dragon',
    colors: Object.fromEntries(
      s.building.rooms.map((r) => [r.id, r.type === 'salon' ? 'vino' : 'ocre']),
    ),
    look: { ...s.custom.look, walls: 'ladrillo', roof: 'teja' },
  };
  s.building.rooms = s.building.rooms.filter((r) => r.floor < 3 && r.type !== 'roble' && r.col < 7);
  g.set(s);
});
await page.evaluate(() => window.__scene.setTime(0.86));
await mira(page, 300, 190, 1);
await page.evaluate(() => (window.__scene.outside = false));
await page.clock.runFor(3500);
await toma(page, 'rec/visita', 50, { cam: (k) => [150 + 230 * k, 190] });
await browser.close();
