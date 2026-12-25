// décision 182 (f) : combien de temps un Appel du joueur est-il arrêté par une plaie (cicatrice) qu'un détour contournerait ?
// node plaie.mjs <depot/> <plan> <a-b> : par Appel, la durée, les tics où la tête (la cellule du corps qui tient à un cœur, la plus proche de l'épingle) est une pointe prête
// dont la cellule visée est dans une plaie, et parmi eux ceux où une voisine libre hors plaie rapproche encore de l'épingle ; un Appel sur le corps ou un flocon tenu ne compte pas
const [D, plan, ab] = process.argv.slice(2), [a, b] = ab.split('-').map(Number);
const { joueurDePlan } = await import(D + 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await import(D + 'tools/arene-ecran.mjs');
const PJ = await import(D + 'src/jeu/partie.js'), { lireLieu } = await import(D + 'tools/automates/scriptes.mjs');
for (let g = a; g <= b; g++) {
  const J = joueurDePlan(plan); let P0; partieEcranJ2('contact', g, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } });
  const P = PJ.creerPartie(lireLieu('contact'), { graine: g, journal: PJ.journal(P0) }), m = PJ.mondeDe(P), L = m.L, A = new Map(), plaie = i => { const c = m.cicatrice[i]; if (c === 0) return false; const r = (c - m.tic) & 0xffff; return r > 0 && r <= 1800; };
  while (PJ.avancerPartie(P, 1) !== 0) {
    const org = m.organismes[1]; if (!org) break;
    for (const e of org.etat.intentions) {
      if (e.type === 3) continue; const k = `${e.n}`; let r = A.get(k); if (!r) { r = { g, n: e.n, type: e.type, tic: m.tic, x: e.x, y: e.y, duree: 0, arrete: 0, detour: 0, suite: 0, max: 0, atteint: false }; A.set(k, r); }
      const loin = i => { const x = Math.abs(i % L - e.x), y = Math.abs(((i / L) | 0) - e.y); return 5 * Math.max(x, y) + 2 * Math.min(x, y); };
      let t = -1, dt = 1e9; for (let a2 = 0; a2 < org.n; a2++) { const i = org.liste[a2]; if (m.tDelie[i] >= 0) continue; const d = loin(i); if (d < dt) { dt = d; t = i; } }
      if (dt === 0) r.atteint = true; if (r.atteint || t < 0) continue; r.duree++;
      const j = t + m.voisin[m.bdir[t] & 7], libre = i => !m.mur[i] && m.proprio[i] === 0;
      if (m.front[t] === 1 && libre(j) && plaie(j)) { r.arrete++; r.suite++; if (r.suite > r.max) r.max = r.suite; let det = false; for (let v = 0; v < 8; v++) { const q = t + m.voisin[v]; if (libre(q) && !plaie(q) && loin(q) <= dt) det = true; } if (det) r.detour++; } else r.suite = 0;
    }
  }
  for (const r of A.values()) console.log(JSON.stringify(r));
}
