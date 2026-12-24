// contre-épreuve b de S1-2a2 : des parties aux ordres tirés au sort (Relier surtout) ; à un tic tiré au sort, on sauve (copierEtat), on copie
// dans une jumelle qui a déjà servi, puis on compare chaque tic pendant SUITE tics, les mêmes ordres donnés aux trois. Et le chemin de
// [Continuer] : une sauvegarde vieille de 1 à 100 tics, sa queue de commandes rejouée, comparée à la partie au même tic, puis suivie.
// usage : node alea.mjs <dépôt> <lieu> <graine> <reprises> <sortie>
import { appendFileSync } from 'node:fs';
const [, , R, lieu, g, nb, sortie] = process.argv, graine = +g;
const P$ = await import(`${R}/src/jeu/partie.js`), { empreinteMonde, soumettre } = await import(`${R}/src/logique/monde.js`), { jugerRelier } = await import(`${R}/src/logique/intention.js`), { lireLieu } = await import(`${R}/tests/aides/s1.mjs`);
let h = 1 + graine * 104729 + lieu.length * 7919; const tirer = n => { h = (h * 48271) % 2147483647; return Math.floor(h / 2147483647 * n); };
const source = lireLieu(lieu); let P = P$.creerPartie(source, { graine }), M = P$.mondeDe(P), org = M.organismes[1];
const J = P$.creerJumelle(P), xy = i => [i % M.L, Math.floor(i / M.L)], SUITE = 60, suivis = [];
const L = { lieu, graine, tics: 0, ordres: {}, reliers: 0, relies: 0, tombes: 0, reprises: 0, avecRelier: 0, avecPoussee: 0, ecartsReprise: 0, ecartsCopie: 0, queues: 0, queuesAvecRelier: 0, ecartsQueue: 0, premiers: [] };
const relie = () => org.etat.intentions.some(t => t.type === 7);
function ordre() {
  const J0 = org.etat.jetons, libre = J0.some(j => j.etat === 0), liste = org.etat.intentions, t = tirer(100);
  if (!org.n) return null;
  if (!libre && t < 60 && liste.length) { const q = liste.filter(x => x.type !== 7 || tirer(4) === 0); return q.length ? { type: 'rappeler', epingle: q[tirer(q.length)].n } : null; }
  if (t < 55) for (let k = 0; k < 400; k++) { const a = org.liste[tirer(org.n)], b = org.liste[tirer(org.n)]; if (jugerRelier(M, org, ...xy(a), ...xy(b)).cause === 0) { const [x, y] = xy(a), [x2, y2] = xy(b); return { type: 'appeler', ordre: 'relier', x, y, x2, y2 }; } }
  if (t < 70) { const c = org.liste[tirer(org.n)], [x, y] = xy(c), u = x + tirer(31) - 15, v = y + tirer(31) - 15; return { type: 'appeler', x: u, y: v, typeAppel: 'etendue' }; }
  if (t < 80 && liste.length) { const r = liste.find(q => q.type === 7) ?? liste[tirer(liste.length)]; return { type: 'pousser', epingle: r.n }; }
  if (t < 88 && liste.length) { const r = liste[tirer(liste.length)]; return { type: 'prioriser', epingle: r.n }; }
  if (t < 94 && liste.length) { const c = org.liste[tirer(org.n)], [x, y] = xy(c), q = liste.filter(z => z.type !== 7 || tirer(4) === 0); return q.length === 0 ? null : { type: 'remplacer', epingle: q[tirer(q.length)].n, x: x + tirer(21) - 10, y: y + tirer(21) - 10 }; }
  if (tirer(5) > 0) return null;
  const c = org.liste[tirer(org.n)], [x, y] = xy(c); return { type: 'deplacerCoeur', coeur: 0, x, y };
}
const saut = lieu === 'dedale' ? 200 : 400; P$.avancerPartie(P, saut); P$.evenements(P);
let complete = null;
const donner = c => { P$.soumettreJoueur(P, c); L.ordres[c.ordre ?? c.type] = (L.ordres[c.ordre ?? c.type] ?? 0) + 1; for (const s of suivis) { if (s.Q) P$.soumettreJoueur(s.Q, c); else soumettre(J.monde, { ...c, org: 1 }); } };
const LIMITE = Date.now() + 38 * 60000;
while (L.reprises < +nb && P$.etatPartie(P).issue !== 'gagne' && Date.now() < LIMITE) {
  if (org.n < 5 || M.tic > 14000) break;
  if (complete === null || (M.tic - complete.tic >= 100)) { const b = new ArrayBuffer(P$.tailleEtat(P)); P$.copierEtat(P, b); complete = { tic: M.tic, tampon: b, n: P$.journal(P).length }; }
  if (tirer(12) === 0 || (!relie() && tirer(4) === 0)) { const c = ordre(); if (c) donner(c); }
  if (!suivis.length && M.tic % 3 === tirer(3) && (relie() ? tirer(3) : tirer(900)) === 0) {
    const b = new ArrayBuffer(P$.tailleEtat(P)); P$.copierEtat(P, b);
    P$.copierDans(J, P); suivis.push({ Q: P$.restaurerPartie(source, b), genre: 'Reprise', t0: M.tic }, { Q: null, genre: 'Copie', t0: M.tic });
    L.reprises++; if (relie()) L.avecRelier++; if (M.etatJ2.poussees.some(p => p.org === 1 && M.tic < p.fin)) L.avecPoussee++;
    if (M.tic > complete.tic) {
      const queue = P$.journal(P).slice(complete.n), Q = P$.restaurerPartie(source, complete.tampon, { queue }); P$.avancerPartie(Q, M.tic - complete.tic); L.queues++; if (relie()) L.queuesAvecRelier++;
      suivis.push({ Q, genre: 'Queue', t0: M.tic });
      if (P$.empreintePartie(Q) !== P$.empreintePartie(P)) { suivis.at(-1).ecart = true; L.ecartsQueue++; if (L.premiers.length < 6) L.premiers.push(['Queue', M.tic, 0]); }
    }
  }
  const n = P$.avancerPartie(P, 1); if (n === 0) break; L.tics++;
  for (const e of P$.evenements(P)) { if (e.type === 'relie') L.relies++; if (e.type === 'relierTombe') L.tombes++; if (e.type === 'intention' || e.type === 'relierPose') L.reliers += 0; }
  if (suivis.length) {
    const e = P$.empreintePartie(P), age = M.tic - suivis[0].t0;
    for (const s of suivis) {
      if (s.Q) { P$.avancerPartie(s.Q, 1); P$.evenements(s.Q); } else P$.avancerJumelle(J, 1);
      if (!s.ecart && (s.Q ? P$.empreintePartie(s.Q) : empreinteMonde(J.monde)) !== e) { s.ecart = true; L[`ecarts${s.genre}`]++; if (L.premiers.length < 6) L.premiers.push([s.genre, s.t0, age]); }
    }
    if (age >= SUITE) {
      // un écart de forme : les champs d'une autre sorte d'épingle restés dans la jumelle, qu'aucune règle ne lit ; ôtés, l'empreinte revient
      if (suivis.some(q => !q.Q && q.ecart)) { for (const t of J.monde.organismes[1].etat.intentions) { if (t.type !== 7) { delete t.x2; delete t.y2; delete t.chemin; } if (t.type !== 4) { delete t.jalons; delete t.jalon; } } if (empreinteMonde(J.monde) === e) L.copieForme = (L.copieForme ?? 0) + 1; else L.copieJeu = (L.copieJeu ?? 0) + 1; }
      suivis.length = 0;
    }
  }
}
L.fin = M.tic;
appendFileSync(sortie, JSON.stringify(L) + '\n'); console.log(JSON.stringify(L));
