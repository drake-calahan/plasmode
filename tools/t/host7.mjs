// « Sous la plinthe » avec de vrais événements : clic maintenu sur la piste, la fourmi engluée, puis marche au clavier et phéromone
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(4500);
  await a.eval(`window.__noBlurPause = true; const s = window.__g.save(); s.unlocked = 20; window.__g.act('play', '17'); 1`); await a.sleep(1000);
  await a.eval(`window.__g.act('go'); 1`); await a.sleep(6500);
  const scr = async (x, y) => JSON.parse(await a.eval(`(() => { const G = window.__g, k = innerWidth / G.gl.canvas.width; return JSON.stringify(G.ren.worldToScreen(${x}, ${y}).map(v => Math.round(v * k))); })()`));
  const st = async () => JSON.parse(await a.eval(`(() => { const g = window.__g.game, H = g.hosts; return JSON.stringify({ t: Math.round(g.time), ctrl: H.ctrl ? [Math.round(H.ctrl.x), Math.round(H.ctrl.y)] : null, bodies: H.bodies().length, lure: !!H.lure, z: +window.__g.cam.z.toFixed(2),
    ants: H.wild('ant').filter(c => c.dens > 3).map(c => [Math.round(c.x), Math.round(c.y), +c.dens.toFixed(0), +c.inf.toFixed(2)]) }); })()`));
  let p = await scr(900, 610);
  await a.move(p[0], p[1]); await a.mouse('mousePressed', p[0], p[1]);
  let s, got = false;
  for (let i = 0; i < 120 && !got; i++) {
    await a.sleep(1000); s = await st();
    const t = s.ants.sort((u, v) => v[2] - u[2])[0];
    p = await scr(t ? t[0] : 900, t ? t[1] : 610); await a.move(p[0], p[1], 1);
    got = !!s.ctrl;
    if (i % 10 === 0) console.log(JSON.stringify(s));
  }
  await a.mouse('mouseReleased', p[0], p[1]);
  console.log('pris', JSON.stringify(s));
  await a.sleep(2500); await a.shot('h7-pris');
  await a.key('keyDown', 'd', 'KeyD', 68); await a.sleep(2500); await a.key('keyUp', 'd', 'KeyD', 68);
  await a.key('keyDown', 'r', 'KeyR', 82); await a.key('keyUp', 'r', 'KeyR', 82); await a.sleep(1200);
  await a.shot('h7-marche');
  console.log('après', JSON.stringify(await st()));
  await a.eval(`window.__g.act('title'); 1`);
  return await a.eval('window.__errs.join(" | ") || "aucune erreur"');
};
