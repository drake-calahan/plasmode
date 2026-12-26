// Une Poussée du plan, rejouée sans l'ordre et avec chaque variante de la règle ; le journal vient de la règle en ligne. node essais-p6.mjs <plan> <a-b> '<json des variantes>'
const D = new URL('../../', import.meta.url).href, [plan, ab, vs] = process.argv.slice(2), [a, b] = ab.split('-').map(Number), F = [60, 120, 240, 480], VARIANTES = JSON.parse(vs);
const PJ = await import(D + 'src/jeu/partie.js'), { soumettre } = await import(D + 'src/logique/monde.js'), { joueurDePlan } = await import(D + 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await import(D + 'tools/arene-ecran.mjs'), { lireLieu } = await import(D + 'tools/automates/scriptes.mjs');
const G = globalThis.PROTO, LIGNE = { AU_BOUT: 0, TIENT: 0, TENU: 0.5, CADENCE: 4, GAIN: 1, EVITE: 0 }; Object.assign(G, LIGNE);
function bfs(m, sources, ok) { const L = m.L, N = m.N, d = new Int32Array(N).fill(-1), q = [...sources]; for (const s of q) d[s] = 0;
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % L; for (let v = 0; v < 8; v++) { const j = i + m.voisin[v]; if (j < 0 || j >= N || Math.abs(j % L - x) > 1 || d[j] >= 0 || m.mur[j] || !ok(j)) continue; d[j] = d[i] + 1; q.push(j); } } return d; }
for (let g = a; g <= b; g++) {
  const J = joueurDePlan(plan); let P0; partieEcranJ2('contact', g, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } }); const jr = PJ.journal(P0), fin = PJ.mondeDe(P0).etat.lieu.issue?.tic ?? 6000;
  const P = PJ.creerPartie(lireLieu('contact'), { graine: g, journal: jr }), A = PJ.creerJumelle(P), m = PJ.mondeDe(P), K = jr.filter(e => e.commande.type === 'pousser' && (e.commande.org ?? 1) === 1);
  while (m.tic < fin) {
    for (const e of K) if (e.tic === m.tic) {
      const pin = m.organismes[1].etat.intentions.find(i => i.n === e.commande.epingle); if (!pin) continue;
      const av = new Uint8Array(m.N); for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1) av[i] = 1;
      const but = pin.y * m.L + pin.x, vers = bfs(m, [but], j => m.proprio[j] === 0 || av[j] === 1), avance = M => { let q = 1e9; for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && M.tDelie[i] < 0 && vers[i] >= 0 && vers[i] < q) q = vers[i]; return q === 1e9 ? -1 : q; };
      const depart = avance(m), r = { g, tic: m.tic, type: pin.type, ouvert: depart >= 0, depart, V: {} };
      for (const [nom, v] of [['sans', null], ...Object.entries(VARIANTES)]) {
        Object.assign(G, LIGNE, v ?? {}); PJ.copierDans(A, P); A.monde.travail.tientPoussee = undefined; if (v !== null) soumettre(A.monde, { org: 1, ...e.commande });
        const o = A.monde.organismes[1], tr = () => o.etat.coeurs.reduce((s, c) => s + (c.cellule >= 0 ? c.tresor[0] : 0), 0), S0 = tr(), W = [], chemin = new Set(), morts = {}; let refus = false;
        for (let t = 1; t <= 480; t++) {
          PJ.avancerJumelle(A, 1); const T = A.monde.travail.tientPoussee; if (T !== undefined && t <= 62) for (let i = 0; i < m.N; i++) if (T[i] > 0 && A.monde.proprio[i] === 1) chemin.add(i);
          for (const i of chemin) if (A.monde.proprio[i] !== 1) { const c = A.monde.travail.rupture.causes[i]; morts[c] = (morts[c] ?? 0) + 1; chemin.delete(i); }
          if (F.includes(t)) W.push([avance(A.monde), o.n, Math.round(tr()), chemin.size, { ...morts }]);
        }
        r.V[nom] = W;
      }
      Object.assign(G, LIGNE); console.log(JSON.stringify(r));
    }
    if (PJ.avancerPartie(P, 1) === 0) break;
  }
}
