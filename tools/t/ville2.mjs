// « La ville » : le ciel qui pâlit avant l'aube, puis la défaite au lever du jour
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(4500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(22); window.__g.skipIntro(); 1`);
  await a.eval('window.__g.advance(40).then(() => 1)');
  await a.eval(`window.__g.game.time = window.__g.game.level.dawn(window.__g.game) - 22; 1`);
  await a.sleep(14000); await a.shot('ville-aube');
  await a.sleep(16000); await a.shot('ville-perdu');
  await a.eval(`window.__g.act('title'); 1`);
  return await a.eval('window.__errs.join(" | ") || "aucune erreur"');
};
