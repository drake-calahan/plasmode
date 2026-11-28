// mesure la vitesse réelle du jeu sur une fenêtre d'essai (temps de jeu écoulé par seconde réelle)
export default async (a) => {
  const t0 = await a.eval('window.__g.game.time'); const r0 = Date.now();
  await a.sleep(Number(process.env.WAIT || 15000));
  const t1 = await a.eval('window.__g.game.time');
  return { game: +(t1 - t0).toFixed(1), real: (Date.now() - r0) / 1000, mode: await a.eval('window.__g.info().mode') };
};
