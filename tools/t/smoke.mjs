// essai de fumée : charge chaque lieu de la campagne, le laisse tourner quelques secondes, et relève les erreurs
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(4000);
  await a.eval('window.__noBlurPause = true; 1');
  const n = await a.eval('window.__g.LEVELS.length');
  const out = [];
  for (let i = 0; i < n; i++) {
    await a.eval(`window.__g.start(${i}); window.__g.skipIntro(); 1`);
    await a.eval('window.__g.advance(6).then(() => 1)');
    const r = JSON.parse(await a.eval(`JSON.stringify({ id: window.__g.game.level.id, st: window.__g.game.state, n: Math.round(window.__g.game.species[0].count / 1000), errs: window.__errs.length })`));
    out.push(`${i}:${r.id}:${r.st}:${r.n}k:${r.errs}`);
  }
  await a.eval(`window.__g.act('title'); 1`);
  const errs = await a.eval('window.__errs.join(" | ")');
  return out.join('  ') + '\n' + (errs || 'aucune erreur');
};
