// dernier lieu, « La ville » : premier coup d'œil, puis quelques secondes de jeu sans rien faire
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(4500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(22); window.__g.skipIntro(); 1`);
  await a.sleep(2500); await a.shot('ville-a');
  await a.eval('window.__g.advance(25).then(() => 1)'); await a.sleep(500); await a.shot('ville-b');
  return await a.eval(`(() => { const g = window.__g.game, H = g.hosts; return JSON.stringify({ t: Math.round(g.time), n: Math.round(g.species[0].count / 1000), cap: Math.round(g.species[0].cap / 1000), linked: g.level.linked(g), nodes: g.nodes.filter(n => n.owner === 0).length,
    mine: H.mine().length, wild: H.wild().length, state: g.state, errs: window.__errs }); })()`);
};
