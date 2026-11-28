// équilibrage avec le génome attendu à chaque stade
const GENOME = {
  4: { enzymes: 1, membrane: 1, fertile: 1, cils: 1 },
  5: { enzymes: 1, membrane: 1, fertile: 1, cils: 1, coeur: 1 },
  6: { enzymes: 1, membrane: 1, fertile: 1, cils: 1, coeur: 1, symbiose: 1 },
  7: { enzymes: 2, membrane: 1, fertile: 1, cils: 1, coeur: 1, symbiose: 1 },
  8: { enzymes: 2, membrane: 2, fertile: 1, cils: 1, coeur: 1, symbiose: 1 },
  9: { enzymes: 2, membrane: 2, fertile: 2, cils: 1, coeur: 1, symbiose: 1 },
};
export default async (a) => {
  const levels = (process.env.LEVELS || '4,5,6,7,8,9').split(',').map(Number);
  const maxT = Number(process.env.MAXT || 420);
  const bot = process.env.BOT || '{"aggression":0.8,"power":0.6,"delay":3,"tempo":1.2}';
  await a.eval(`window.__noBlurPause = true; window.__g.save().opts.diff = ${Number(process.env.DIFF || 1)}; window.__bal = []; 1`);
  const out = [];
  for (const i of levels) {
    await a.eval(`window.__runBal([${i}], null, ${bot}, ${maxT}, ${JSON.stringify(GENOME[i] || {})}); 1`);
    for (;;) { await a.sleep(4000); if (await a.eval('window.__balDone')) break; }
    const line = await a.eval('window.__bal[window.__bal.length-1]');
    console.log(line); out.push(line);
  }
  return 'fini';
};
