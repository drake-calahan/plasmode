// Où naissent les cellules d'une Poussée ? Chaque Poussée du joueur est rejouée avec et sans l'ordre, 120 tics, rien d'autre ne change.
// node poussee2.mjs <depot/> <plan|fichier de journal> <a-b> : fenêtres de 60 à 480 tics, avance vers l'épingle, stock au cœur
const [D, plan, ab] = process.argv.slice(2), [a, b] = ab.split('-').map(Number), F = [60, 120, 240, 480];
const { readFileSync } = await import('node:fs'); const { joueurDePlan } = await import(D + 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await import(D + 'tools/arene-ecran.mjs');
const PJ = await import(D + 'src/jeu/partie.js'), { soumettre } = await import(D + 'src/logique/monde.js');
const { lireLieu } = await import(D + 'tools/automates/scriptes.mjs');
function bfs(m, sources, ok) { const L = m.L, N = m.N, d = new Int32Array(N).fill(-1), av = new Int32Array(N).fill(-1), q = [...sources]; for (const s of q) d[s] = 0;
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % L; for (let v = 0; v < 8; v++) { const j = i + m.voisin[v]; if (j < 0 || j >= N || Math.abs(j % L - x) > 1 || d[j] >= 0 || m.mur[j] || !ok(j)) continue; d[j] = d[i] + 1; av[j] = i; q.push(j); } } return { d, av }; }
const fichier = plan.endsWith('.json') ? JSON.parse(readFileSync(plan, 'utf8')) : null;
for (let g = a; g <= b; g++) {
  let jr, fin;
  if (fichier) { jr = fichier.ordres.map(([tic, commande]) => ({ tic, commande })); fin = fichier.fin; }
  else { const J = joueurDePlan(plan); let P0; partieEcranJ2('contact', g, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } }); jr = PJ.journal(P0); fin = PJ.mondeDe(P0).etat.lieu.issue?.tic ?? 6000; }
  const P = PJ.creerPartie(lireLieu('contact'), { graine: g, journal: jr }), A = PJ.creerJumelle(P), B = PJ.creerJumelle(P), m = PJ.mondeDe(P), K = jr.filter(e => e.commande.type === 'pousser' && (e.commande.org ?? 1) === 1);
  while (m.tic < fin) {
    for (const e of K) if (e.tic === m.tic) {
      const org = m.organismes[1], pin = org.etat.intentions.find(i => i.n === e.commande.epingle); if (!pin) { console.log(JSON.stringify({ g, tic: m.tic, sansEpingle: true })); continue; }
      PJ.copierDans(A, P); PJ.copierDans(B, P); soumettre(A.monde, { org: 1, ...e.commande });
      const av = new Uint8Array(m.N); let n0 = 0; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1) { av[i] = 1; n0++; }
      PJ.avancerJumelle(A, 1); PJ.avancerJumelle(B, 1); const L0 = A.monde.etatJ2.poussees.find(p => p.org === 1 && p.epingle === pin.n);
      if (L0 === undefined) { console.log(JSON.stringify({ g, tic: m.tic, refusee: true })); continue; }
      const but = pin.y * m.L + pin.x, vers = bfs(m, [but], j => m.proprio[j] === 0 || av[j] === 1), libre = bfs(m, [but], () => true);
      const avance = (M, d) => { let q = 1e9; for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && M.tDelie[i] < 0 && d[i] >= 0 && d[i] < q) q = d[i]; return q === 1e9 ? -1 : q; };
      const ouvert = avance(m, vers.d) >= 0, dd = ouvert ? vers.d : libre.d, W = []; let t = 1; for (const f of F) { PJ.avancerJumelle(A, f - t); PJ.avancerJumelle(B, f - t); t = f; const x = A.monde.organismes[1], y = B.monde.organismes[1]; W.push([f, x.n, y.n, avance(A.monde, dd), avance(B.monde, dd), Math.round(x.etat.coeurs.reduce((s, c) => s + (c.cellule >= 0 ? c.tresor[0] : 0), 0)), Math.round(y.etat.coeurs.reduce((s, c) => s + (c.cellule >= 0 ? c.tresor[0] : 0), 0))]); }
      console.log(JSON.stringify({ g, tic: m.tic, type: pin.type, atteignable: avance(m, vers.d) >= 0, n0, reste: avance(m, dd), q: Math.round(L0.reste), W }));
    }
    if (PJ.avancerPartie(P, 1) === 0) break;
  }
}
