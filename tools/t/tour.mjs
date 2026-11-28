// tour visuel : lance chaque boîte, laisse un bot jouer T secondes, capture l'écran réel
export default async (a) => {
  const levels = (process.env.LEVELS || '1,2,3,4,5,6,7,8,9').split(',').map(Number);
  const T = Number(process.env.T || 45);
  await a.eval('window.__noBlurPause = true; 1');
  for (const i of levels) {
    await a.eval(`window.__g.start(${i}, {}); window.__g.bot({aggression:0.8,power:0.6,delay:3,tempo:1.2}); 1`);
    await a.eval(`window.__g.advance(${T}).then(()=>1)`);
    await a.sleep(5200);
    await a.shot('tour-' + i);
    console.log(i, await a.eval('JSON.stringify(window.__g.info())'));
  }
  return 'fini';
};
