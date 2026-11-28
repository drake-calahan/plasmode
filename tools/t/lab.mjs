// premier regard sur le laboratoire : la boîte à l'échelle 2, un bot aux commandes
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  const L = Number(process.env.LEVEL || 14);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}, {enzymes:2,membrane:2,fertile:2,cils:1,coeur:1,symbiose:1}); window.__g.bot({ aggression: 0.8, power: 0.6, delay: 3, tempo: 1.2 }); 1`);
  await a.sleep(2500); await a.shot('lab-intro');
  await a.sleep(5000);
  await a.eval('window.__g.advance(40).then(() => 1)'); await a.sleep(1500); await a.shot('lab-40');
  console.log(await a.eval('JSON.stringify(window.__g.info())'));
  await a.eval('window.__g.advance(80).then(() => 1)'); await a.sleep(1500); await a.shot('lab-120');
  console.log(await a.eval('JSON.stringify(window.__g.info())'));
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
