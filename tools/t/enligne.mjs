// le site publié, sous un écran de téléphone émulé : démarrage, service worker, fiche d'installation, un lieu qui tourne, puis hors connexion
export default async (a) => {
  const URL0 = process.env.SITE || 'https://drake-calahan.github.io/plasmode/';
  await a.send('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 2.6, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } });
  await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await a.send('Page.navigate', { url: URL0 + '?mute=1' }); await a.sleep(8000);
  const info = await a.eval(`(async () => { const reg = await navigator.serviceWorker.getRegistration(); const keys = await caches.keys(); let n = 0; for (const k of keys) n += (await (await caches.open(k)).keys()).length;
    const m = await (await fetch('manifest.webmanifest')).json();
    return JSON.stringify({ url: location.href, touch: document.body.classList.contains('touch'), sw: !!reg && !!reg.active, caches: keys, cached: n, manifest: [m.name, m.display, m.icons.length], levels: window.__g.LEVELS.length, errs: window.__errs }); })()`);
  console.log(info);
  const inst = await a.send('Page.getInstallabilityErrors'); console.log('installabilité', JSON.stringify(inst.result));
  await a.eval(`window.__noBlurPause = true; window.__g.start(0); window.__g.skipIntro(); 1`); await a.eval('window.__g.advance(8).then(() => 1)');
  console.log(await a.eval(`JSON.stringify({ n: Math.round(window.__g.game.species[0].count), fps: window.__g.info().fps, errs: window.__errs })`));
  // hors connexion : on coupe le réseau et on recharge
  await a.send('Network.enable'); await a.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await a.send('Page.navigate', { url: URL0 + '?mute=1' }); await a.sleep(6000);
  console.log('hors connexion', await a.eval(`JSON.stringify({ ok: !!window.__g, levels: window.__g ? window.__g.LEVELS.length : 0, errs: window.__errs || null })`));
  await a.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await a.shot('enligne');
  return 'fin';
};
