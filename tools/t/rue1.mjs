// épilogue : premier coup d'œil sur « La rue » (vue d'ensemble, puis vue de jeu), et un peu de marche
export default async (a) => {
  await a.sleep(2500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(20); window.__g.skipIntro(); 1`);
  await a.sleep(3000);
  await a.eval(`window.__g.view(1720, 720, 1)`); await a.sleep(400); await a.shot('rue-a');
  await a.eval(`window.__g.view()`);
  await a.eval(`window.__g.hostGo(1000, 600)`); await a.sleep(5000); await a.shot('rue-b');
  const info = await a.eval(`(() => { const g = window.__g.game, H = g.hosts; return JSON.stringify({ t: g.time, n: Math.round(g.species[0].count), bodies: H.bodies().length, ctrl: H.ctrl && [H.ctrl.kind, Math.round(H.ctrl.x), Math.round(H.ctrl.y)],
    crit: H.list.map(c => [c.kind[0], c.state[0], Math.round(c.x), Math.round(c.y), +c.inf.toFixed(2)]), errs: window.__errs }); })()`);
  return info;
};
