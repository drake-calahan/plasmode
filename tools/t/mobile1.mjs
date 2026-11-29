// version mobile : écran de téléphone couché émulé, doigts émulés, site construit servi tel quel (hors du lanceur)
export default async (a) => {
  const W = Number(process.env.MW || 915), H = Number(process.env.MH || 412);
  await a.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2.6, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } });
  await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await a.eval(`localStorage.clear(); 1`);
  await a.send('Page.navigate', { url: 'http://localhost:47900/?enligne=1&mute=1' }); await a.sleep(6000);
  const touchT = (type, pts) => a.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
  const info = JSON.parse(await a.eval(`(async () => { const reg = await navigator.serviceWorker.getRegistration(); const keys = await caches.keys(); let n = 0; for (const k of keys) n += (await (await caches.open(k)).keys()).length;
    return JSON.stringify({ touch: document.body.classList.contains('touch'), sw: !!reg, caches: keys, cached: n, canvas: [document.getElementById('c').width, document.getElementById('c').height], q: window.__g.save().opts.quality, agents: window.__g.sim.N, errs: window.__errs }); })()`));
  console.log(JSON.stringify(info));
  await a.shot('mob-titre');
  await a.eval(`window.__noBlurPause = true; window.__g.start(0); window.__g.skipIntro(); 1`); await a.sleep(2500);
  // un doigt : on part du cœur et on tire vers le premier nœud
  const P = async (x, y) => JSON.parse(await a.eval(`(() => { const G = window.__g, k = innerWidth / G.gl.canvas.width; return JSON.stringify(G.ren.worldToScreen(${x}, ${y}).map(v => Math.round(v * k))); })()`));
  const p0 = await P(260, 360), p1 = await P(540, 250);
  await touchT('touchStart', [p0]);
  for (let i = 1; i <= 12; i++) { await touchT('touchMove', [[p0[0] + (p1[0] - p0[0]) * i / 12, p0[1] + (p1[1] - p0[1]) * i / 12]]); await a.sleep(60); }
  await a.sleep(5000);
  const mid = JSON.parse(await a.eval(`JSON.stringify({ l: window.__g.game.P.willN, nodes: window.__g.game.species[0].nodeCount, fps: window.__g.info().fps })`));
  await a.shot('mob-jeu');
  await touchT('touchEnd', []);
  // deux doigts : zoom
  await touchT('touchStart', [[300, 200], [500, 200]]); await touchT('touchMove', [[220, 200], [580, 200]]); await a.sleep(300);
  const z = await a.eval('window.__g.cam.z'); await touchT('touchEnd', []);
  await a.eval('window.__g.advance(12).then(() => 1)');
  const end = JSON.parse(await a.eval(`JSON.stringify({ nodes: window.__g.game.species[0].nodeCount, fps: window.__g.info().fps, errs: window.__errs })`));
  console.log(JSON.stringify({ mid, z, end }));
  // lieu à hôte : le manche virtuel
  await a.eval(`window.__g.start(18); window.__g.skipIntro(); 1`); await a.sleep(3000);
  const c0 = JSON.parse(await a.eval('JSON.stringify([window.__g.game.hosts.ctrl.x, window.__g.game.hosts.ctrl.y])'));
  await touchT('touchStart', [[120, 300]]); await touchT('touchMove', [[190, 300]]); await a.sleep(1500); await a.shot('mob-hote');
  const c1 = JSON.parse(await a.eval('JSON.stringify([window.__g.game.hosts.ctrl.x, window.__g.game.hosts.ctrl.y])'));
  await touchT('touchEnd', []);
  console.log(JSON.stringify({ c0, c1, errs: await a.eval('window.__errs.join(" | ")') }));
  return 'fin';
};
