// revient au jeu de bureau servi par le lanceur : enlève l'émulation de téléphone et recharge
export default async (a) => {
  await a.send('Emulation.clearDeviceMetricsOverride'); await a.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await a.send('Page.navigate', { url: 'http://127.0.0.1:47821/?mute=1' }); await a.sleep(4000);
  return await a.eval(`JSON.stringify({ touch: document.body.classList.contains('touch'), agents: window.__g.sim.N, errs: window.__errs })`);
};
