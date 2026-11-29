// cadence réelle sur quelques lieux lourds : on charge, on attend, on lit le compteur d'images
export default async (a) => {
  const out = [];
  for (const L of (process.env.LEVELS || '16,18,19,21,22').split(',').map(Number)) {
    await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
    await a.sleep(9000);
    const r = JSON.parse(await a.eval(`(async () => { let n = 0; const t0 = performance.now(); await new Promise(res => { const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); return JSON.stringify({ id: window.__g.game.level.id, fps: Math.round(n / 4), n: Math.round(window.__g.game.species[0].count / 1000) }); })()`));
    out.push(r);
  }
  await a.eval(`window.__g.act('title'); 1`);
  return out;
};
