// les victoires par la faim où la trame d'avant un des six pas la montre encore à manger (la forme d'avant de la carte y lisait « ou le cœur pressé »)
const T = process.cwd() + '/', { mesurerCoups } = await import(T + 'tools/sondes/coups-194.mjs'), { jouer, juger } = await import(T + 'tools/sondes/verite-194.mjs'), { VI_RESTE } = await import(T + 'src/interface/lecteur-trame.js');
const [plan, l] = process.argv.slice(2);
for (const g of l.split(',').flatMap(x => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, k) => a + k); })) {
  const V = new Map(); let m = null, M = -1;
  const r = mesurerCoups(plan, g, { fin: null, voir: v => { V.set(v.tic, v.vivres[VI_RESTE]); }, suivre: (P, monde) => { if (m !== null) return; m = monde; const pas = m.etapes.find(e => e.nom === 'contacts'), f = pas.fonction; pas.fonction = q => { f(q); if (M < 0 && q.etatJ2.mercis.some(x => x.org === 2 && x.attaquant === 1 && x.fin >= 0)) M = q.tic; }; } });
    const avant = M < 0 ? null : [5, 4, 3, 2, 1, 0].map(k => V.get(M - 10 * k - 1) ?? V.get(M - 10 * k - 2)), p = jouer(plan, g);
  console.log(JSON.stringify({ plan, graine: g, etat: r.issue.etat, M, avant, fausses: juger(p), carte: p.carte.filter(c => !/^Pour gagner/.test(c)), petites: p.faits.morsures.filter(m => m.pris < 3).map(m => [m.tic, m.pris, m.reste]) }));
}
