// acte V : gros plan sur les fourmis (ouvrière, soldat, reine) pour juger le dessin
export default async (a) => {
  const L = Number(process.env.LEVEL || 18);
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
  await a.sleep(6000);
  await a.shot('host3-a');
  const pos = JSON.parse(await a.eval(`(() => { const G = window.__g, k = innerWidth / G.gl.canvas.width; return JSON.stringify(G.game.hosts.list.map(c => [c.kind, c.state, ...G.ren.worldToScreen(c.x, c.y).map(v => Math.round(v * k))])); })()`));
  console.log(JSON.stringify(pos));
  const me = pos.find(p => p[1] === 'mine');
  if (me) await a.shot('host3-me', 92, [me[2] - 160, me[3] - 110, 320, 220, 3]);
  // vue forcée sur un soldat puis sur la reine
  for (const [kind, name, z] of [['soldier', 'sold', 5], ['queen', 'queen', 4], ['ant', 'ant', 6]]) {
    await a.eval(`(() => { const G = window.__g, c = G.game.hosts.list.find(c => c.kind === '${kind}' && c.state === 'wild'); if (c) G.view(c.x, c.y, ${z}); })()`);
    await a.sleep(500); await a.shot('host3-' + name, 92, [1720 - 500, 720 - 320, 1000, 640, 1]);
  }
  await a.eval(`window.__g.view()`);
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
