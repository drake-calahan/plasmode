// équilibrage : fait jouer un bot à la place du joueur sur une liste de boîtes
// variables : LEVELS=2,3,4  PICKS='{"enzymes":1}'  BOT='{"aggression":0.8,...}'  MAXT=420  DIFF=1
export default async (a) => {
  const levels = (process.env.LEVELS || '2,3,4,5,6,7,8,9').split(',').map(Number);
  const picks = process.env.PICKS || '{}';
  const bot = process.env.BOT || '{"aggression":0.8,"power":0.6,"delay":3,"tempo":1.2}';
  const maxT = Number(process.env.MAXT || 420);
  await a.eval(`window.__noBlurPause = true; window.__g.save().opts.diff = ${Number(process.env.DIFF || 1)}; window.__bal = []; window.__runBal(${JSON.stringify(levels)}, null, ${bot}, ${maxT}, ${picks}); 1`);
  for (;;) {
    await a.sleep(5000);
    const r = JSON.parse(await a.eval('JSON.stringify({d: window.__balDone, b: window.__bal})'));
    if (r.d) return r.b.join('\n');
  }
};
