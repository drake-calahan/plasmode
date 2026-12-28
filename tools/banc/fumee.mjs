// Essai de fumée du banc : quelle carte graphique, à quelle cadence, et une capture.
export default async (a) => {
  await a.sleep(1500);
  const carte = await a.eval(`(() => { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return 'pas de WebGL2'; const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'inconnue'; })()`);
  const jeu = await a.eval('!!window.__g');
  if (!jeu) return { carte, jeu, erreurs: await a.eval('(window.__errs || []).join(" | ")') };
  await a.eval('window.__noBlurPause = true; window.__g.start(0); window.__g.skipIntro(); 1');
  const t0 = Date.now();
  await a.eval('window.__g.advance(5).then(() => 1)');
  const ms = Date.now() - t0;
  await a.sleep(1500);
  const info = JSON.parse(await a.eval('JSON.stringify(window.__g.info())'));
  await a.shot('banc-fumee');
  return { carte, ms_pour_5s_de_jeu: ms, info, erreurs: await a.eval('window.__errs.join(" | ")') };
};
