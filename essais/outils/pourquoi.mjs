// pourquoi un Appel du joueur n'avance plus : node pourquoi.mjs <depot/> <plan|journal.json> <a-b>
// Par Appel (Atteindre, Prendre) jamais arrivé, chaque tranche de 10 s où la distance de son bras à l'épingle ne baisse pas, et l'état le plus fréquent de la tête (la cellule du
// corps qui tient à un cœur, la plus proche de l'épingle) pendant la tranche : plaie, corps d'une rivale, mur, bras coupé (une part déliée est plus près), attend des S (nourrie ou non), usé (une cellule y naît et meurt)
const [D, plan, ab] = process.argv.slice(2), [a, b] = ab.split('-').map(Number), { readFileSync } = await import('node:fs');
const { joueurDePlan } = await import(D + 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await import(D + 'tools/arene-ecran.mjs');
const PJ = await import(D + 'src/jeu/partie.js'), { lireLieu } = await import(D + 'tools/automates/scriptes.mjs'), fichier = plan.endsWith('.json') ? JSON.parse(readFileSync(plan, 'utf8')) : null;
for (let g = a; g <= b; g++) {
  let jr; if (fichier) jr = fichier.ordres.map(([tic, commande]) => ({ tic, commande })); else { const J = joueurDePlan(plan); let P0; partieEcranJ2('contact', g, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } }); jr = PJ.journal(P0); }
  const P = PJ.creerPartie(lireLieu('contact'), { graine: g, journal: jr }), m = PJ.mondeDe(P), L = m.L, A = new Map(), plaie = i => { const c = m.cicatrice[i]; if (c === 0) return 0; const r = (c - m.tic) & 0xffff; return r > 0 && r <= 1800 ? r : 0; };
  while (PJ.avancerPartie(P, 1) !== 0) {
    const org = m.organismes[1]; if (!org) break;
    for (const e of org.etat.intentions) {
      if (e.type !== 1 && e.type !== 2) continue; let r = A.get(e.n); if (!r) { r = { g, n: e.n, type: e.type, tic: m.tic, vie: 0, atteint: false, d: 1e9, depuis: 0, E: {}, T: [] }; A.set(e.n, r); }
      if (r.atteint) continue; r.vie++;
      const loin = i => { const x = Math.abs(i % L - e.x), y = Math.abs(((i / L) | 0) - e.y); return 5 * Math.max(x, y) + 2 * Math.min(x, y); };
      let t = -1, dt = 1e9, dd = 1e9; for (let k = 0; k < org.n; k++) { const i = org.liste[k], d = loin(i); if (m.tDelie[i] >= 0) { if (d < dd) dd = d; continue; } if (d < dt) { dt = d; t = i; } }
      if (dt === 0) { r.atteint = true; continue; } if (t < 0) continue;
      if (dt < r.d) { r.d = dt; r.depuis = 0; r.E = {}; continue; }
      let corps = 0, mur = 0, pl = 0, lib = 0; for (let v = 0; v < 8; v++) { const q = t + m.voisin[v]; if (loin(q) >= dt) continue; if (m.mur[q]) mur++; else if (m.proprio[q] !== 0 && m.proprio[q] !== 1) corps++; else if (plaie(q)) pl++; else if (m.proprio[q] === 0) lib++; }
      const vise = t + m.voisin[m.bdir[t] & 7], prix = org.P.composition[0] * org.P.mNeuve;
      const s = dd < dt ? 'bras coupé' : m.front[t] === 1 && plaie(vise) ? 'plaie' : lib === 0 && pl > 0 ? 'plaie' : lib === 0 && corps > 0 ? 'rivale' : lib === 0 && mur > 0 ? 'mur' : m.tic - m.ne[t] < 40 ? 'neuve ou usée' : m.front[t] !== 1 ? 'éteinte' : m.chantier[0][t] < prix ? 'attend des S' : 'prête';
      r.E[s] = (r.E[s] ?? 0) + 1; r.depuis++;
      if (r.depuis === 100) { r.T.push(Object.entries(r.E).sort((x, y) => y[1] - x[1])[0][0]); r.depuis = 0; r.E = {}; }
    }
  }
  for (const r of A.values()) console.log(JSON.stringify({ g: r.g, n: r.n, type: r.type, tic: r.tic, vie: r.vie, atteint: r.atteint, T: r.T }));
}
