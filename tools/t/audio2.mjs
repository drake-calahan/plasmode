// niveaux sonores des nouveaux lieux (la fenêtre d'essai est muette côté système, le graphe audio tourne quand même)
export default async (a) => {
  await a.send('Page.navigate', { url: 'http://127.0.0.1:47821/' }); await a.sleep(5000);
  const lvl = async (label, n = 14) => { let pk = 0, rms = 0; for (let i = 0; i < n; i++) { const r = JSON.parse(await a.eval('JSON.stringify(window.__g.audio.level())')); if (!r) return console.log(label, 'pas de contexte'); pk = Math.max(pk, r.peak); rms = Math.max(rms, r.rms); await a.sleep(150); } console.log(label, 'crête', pk.toFixed(3), 'efficace', rms.toFixed(3)); };
  await a.click(200, 200); await a.sleep(500);
  await lvl('titre');
  for (const [L, name] of [[18, 'fourmilière'], [21, 'rue'], [22, 'ville']]) {
    await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
    await a.sleep(5000); await lvl(name, 24);
  }
  for (const s of ['bite', 'tick', 'chitter', 'infect', 'spraying', 'step']) { await a.eval(`window.__g.audio.play('${s}'); 1`); await lvl('bruitage ' + s, 5); }
  const errs = await a.eval('window.__errs ? window.__errs.join(" | ") : ""');
  await a.send('Page.navigate', { url: 'http://127.0.0.1:47821/?mute=1' }); await a.sleep(2500);
  return errs || 'aucune erreur';
};
