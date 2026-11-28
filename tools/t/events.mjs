export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  await a.eval('window.__noBlurPause = true; window.__g.start(6, {}); window.__g.bot({aggression:0.8,power:0.6,delay:3,tempo:1.2}); 1');
  await a.eval('window.__g.advance(25).then(()=>1)');
  await a.eval('window.__g.game.ev.sugarT = 0.1; window.__g.game.ev.antiT = 0.1; 1');
  await a.sleep(2500); await a.shot('ev-warn');
  await a.sleep(4000); await a.shot('ev-toxin');
  const st = await a.eval('JSON.stringify({nodes: window.__g.game.nodes.length, warn: window.__g.game.warnings.length, tox: window.__g.game.toxins.map(t=>t.s), errs: window.__errs})');
  return st;
};
