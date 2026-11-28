// mesure le niveau sonore réel : titre, puis en partie, puis bruitages
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  const lvl = async (label, n = 12) => { let pk = 0, rms = 0, st = ''; for (let i = 0; i < n; i++) { const r = JSON.parse(await a.eval('JSON.stringify(window.__g.audio.level())')); if (!r) return console.log(label, 'pas de contexte'); pk = Math.max(pk, r.peak); rms = Math.max(rms, r.rms); st = r.state; await a.sleep(250); } console.log(label, 'crête', pk, 'rms max', rms, st); };
  await a.click(200, 200); await a.sleep(500);
  await lvl('titre');
  await a.eval('window.__noBlurPause = true; window.__g.start(2, {}); window.__g.bot({aggression:0.8,power:0.6,delay:3,tempo:1.2}); 1');
  await a.sleep(4000); await lvl('debut de partie');
  await a.eval('window.__g.advance(40).then(()=>1)'); await a.sleep(3000); await lvl('milieu de partie', 20);
  for (const s of ['capture', 'lost', 'sever', 'surge', 'toxin', 'eliminated', 'won', 'dead', 'mutate', 'cut', 'bud', 'alarm', 'click']) {
    await a.eval(`window.__g.audio.play('${s}'); 1`); await lvl('bruitage ' + s, 5);
  }
  const errs = await a.eval('window.__errs ? window.__errs.join(" | ") : "aucune erreur"');
  return errs;
};
