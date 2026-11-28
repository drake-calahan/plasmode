// acte V : premier coup d'œil. Charge le lieu, laisse tourner, mesure les densités autour des fourmis.
export default async (a) => {
  const L = Number(process.env.LEVEL || 17);
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
  await a.sleep(1500);
  await a.shot('host-' + L + '-a');
  await a.eval(`window.__g.advance(${Number(process.env.ADV || 20)})`);
  await a.shot('host-' + L + '-b');
  const info = await a.eval(`(() => { const g = window.__g.game, H = g.hosts; return JSON.stringify({ t: g.time, state: g.state, n: Math.round(g.species[0].count), cap: Math.round(g.species[0].cap),
    crit: H.list.map(c => [c.kind, c.state, Math.round(c.x), Math.round(c.y), +c.dens.toFixed(1), +c.inf.toFixed(2)]),
    heartDens: +H.dens(g.nodes[0].x, g.nodes[0].y, 25).toFixed(1), errs: window.__errs }); })()`);
  return info;
};
