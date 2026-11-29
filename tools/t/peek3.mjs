// gros plan sur un point du monde : LEVEL, X, Y, Z
export default async (a) => {
  const { LEVEL = '17', X = '1500', Y = '500', Z = '3' } = process.env;
  await a.eval(`window.__noBlurPause = true; window.__g.start(${LEVEL}); window.__g.skipIntro(); window.__g.view(${X}, ${Y}, ${Z}); 1`);
  await a.sleep(1500);
  await a.shot('peek3', 90, [1720 - 700, 720 - 400, 1400, 800, 1]);
  await a.eval('window.__g.view()');
  return 'ok';
};
