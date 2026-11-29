// écrans de fin : bilan d'un lieu à hôtes, carnet à vingt et une pages, fin de la culture après « La rue »
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(4500);
  await a.eval(`window.__noBlurPause = true; const s = window.__g.save(); s.unlocked = 20; for (const l of window.__g.LEVELS) { s.done[l.id] = 1; s.best[l.id] = 200; } 1`);
  await a.eval(`window.__g.start(18); window.__g.skipIntro(); 1`); await a.sleep(3000);
  await a.eval(`window.__g.game.level.goal = () => true; 1`); await a.sleep(7000); await a.shot('h8-bilan');
  await a.eval(`window.__g.act('title'); window.__g.act('carnet'); 1`); await a.sleep(1500); await a.shot('h8-carnet');
  await a.eval(`window.__g.act('title'); window.__g.start(22); window.__g.skipIntro(); 1`); await a.sleep(3000);
  await a.eval(`window.__g.game.level.goal = () => true; 1`); await a.sleep(7500); await a.shot('h8-fin');
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(3000);
  return await a.eval('window.__errs.join(" | ") || "aucune erreur"');
};
