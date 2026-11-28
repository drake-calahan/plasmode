// essai des systèmes de la version 2 : organes, amibes, obscurité, phage
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  await a.eval(`window.__noBlurPause = true; const g = window.__g; const lv = { ...g.LEVELS[2], id: 't', name: 'Essai', dark: !!${process.env.DARK ? 1 : 0}, amoebas: [{ x: 700, y: 560 }], organsAI: true, phage: { s: 3 }, events: { phage: { at: 1e9 } }, unlock: ['attract', 'repel', 'surge', 'toxin', 'bud', 'epine', 'sporange', 'ganglion'] }; g.start(lv, {}); g.bot({ aggression: 0.8, power: 0.6, delay: 3, tempo: 1.2 }); g.skipIntro(); 1`);
  await a.eval('window.__g.advance(34).then(() => 1)');
  const r = await a.eval(`(() => { const G = window.__g.game; const mine = G.nodes.filter(n => n.owner === 0 && !n.isHeart); return JSON.stringify([mine[0] && G.setOrgan(mine[0], 'epine'), mine[1] && G.setOrgan(mine[1], 'sporange'), mine[2] && G.setOrgan(mine[2], 'ganglion'), mine.length]); })()`);
  console.log('organes posés', r);
  await a.sleep(9000);
  await a.shot('v2-organs');
  console.log(await a.eval(`JSON.stringify({ organs: window.__g.game.nodes.filter(n => n.organ).map(n => [n.owner, n.organ, +n.growing.toFixed(1), +n.cdS.toFixed(1)]), spores: window.__g.game.spores.length, am: window.__g.game.amoebas.map(a => [Math.round(a.x), Math.round(a.y), +a.indig.toFixed(2), Math.round(a.inside || 0)]), info: window.__g.info().sp.map(s => [s.s, Math.round(s.n / 1000), s.nodes]) })`));
  // survol d'un nœud pour voir la bulle
  const p = JSON.parse(await a.eval(`(() => { const G = window.__g.game; const n = G.nodes.find(n => n.owner === 0 && !n.isHeart && n.organ); return JSON.stringify(n ? window.__g.ren.worldToScreen(n.x, n.y) : null); })()`));
  if (p) { await a.move(p[0] + 6, p[1] + 4); await a.sleep(700); await a.shot('v2-tip'); }
  // phage
  await a.eval(`(() => { const G = window.__g.game; const n = G.nodes.find(n => n.owner === 0 && !n.isHeart); G.outbreak(n.x + 40, n.y, 1800); })()`);
  await a.sleep(5000); await a.shot('v2-phage');
  console.log(await a.eval(`JSON.stringify(window.__g.info().sp.map(s => [s.s, Math.round(s.n / 1000), s.nodes]))`));
  await a.sleep(8000); await a.shot('v2-phage2');
  console.log(await a.eval(`JSON.stringify(window.__g.info().sp.map(s => [s.s, Math.round(s.n / 1000), s.nodes]))`));
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
