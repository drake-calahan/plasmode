// le récit : page qui ouvre un acte, consigne, carnet complet, fin
export default async (a) => {
  await a.send('Emulation.clearDeviceMetricsOverride'); await a.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await a.send('Page.navigate', { url: 'http://127.0.0.1:47821/?mute=1' }); await a.sleep(4500);
  await a.eval(`window.__noBlurPause = true; const s = window.__g.save(); s.unlocked = 22; for (const l of window.__g.LEVELS) { s.done[l.id] = 1; s.best[l.id] = 200; } window.__g.act('title'); 1`);
  await a.eval(`window.__g.act('play', '17'); 1`); await a.sleep(1200); await a.shot('recit-page-acte5');
  await a.eval(`window.__g.act('page'); 1`); await a.sleep(1000); await a.shot('recit-consigne');
  await a.eval(`window.__g.act('title'); window.__g.act('play', '21'); 1`); await a.sleep(1200); await a.shot('recit-page-epilogue');
  await a.eval(`window.__g.act('title'); window.__g.act('carnet'); 1`); await a.sleep(1000);
  await a.eval(`document.querySelector('.carnet').scrollTop = 1e6; 1`); await a.sleep(500); await a.shot('recit-carnet-fin');
  await a.eval(`window.__g.act('title'); window.__g.ui.ending(window.__g.save()); 1`); await a.sleep(1200); await a.shot('recit-fin');
  await a.eval(`window.__g.act('title'); 1`);
  return await a.eval('window.__errs.join(" | ") || "aucune erreur"');
};
