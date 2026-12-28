// PLASMODE v2 — lot T3-4 (docs/v2/s1/lot-t3-4.md) : ce qui n'est pas dans le jeu à Carmin, essayé en mémoire. Aucun fichier du jeu ne change :
// le texte de quelques modules est changé au chargement, et chaque motif doit y être une fois, sinon tout s'arrête. À charger avant la sonde :
//
//   node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t34.mjs …
//
//   scelle   le P d'une Citerne du joueur ne pourrit plus (le « sceller0 » du prototype B, travail/sprint-s1/proto-b : sans prix, dès le tic 0) ;
//   raid     quand Carmin peut lancer un raid, elle le lance, avant toute autre action (docs/v2/s1/SPEC.md § 2.12).
//   annonce  ses coupes annoncées se parent : une de ses cellules les porte, et la Lame du joueur sur les ciseaux les fait tomber (décision 215 d, sans le reste de la conduite d'Azur) ;
//   raidParable  la coupe de son raid s'annonce de même, six secondes avant (t_A + 180), et il n'y en a plus qu'une ; parée, elle tombe.
//   ecarts, garde (lot T3-6)  deux règles d'Azur sans le reste de sa conduite : ni étendue ni flair près d'une de ses épingles (décision 162 b) ; elle n'en pose que s'il lui reste un autre Appel (171 c).
//   parfaite (lot T3-6)  toute coupe annoncée contre le joueur tombe à son échéance, comme parée, sans qu'il y mette un Appel.
// Les sept se lisent à chaque partie dans globalThis.T34 ; éteintes, le jeu est au bit près celui du dépôt. Et un champ du lieu, lu sans drapeau : `rivales[].curiositeDepart`, la Curiosité de départ
// de cette rivale ; absent, c'est celle du lieu, comme aujourd'hui.
import { registerHooks } from 'node:module';

globalThis.T34 = { scelle: false, raid: false, annonce: false, raidParable: false, parfaite: false, ecarts: false, garde: false, prix: 15, delai: 0, rendue: false, prochaine: 0, approche: false, approches: [], valeur: -1 };
export const MOTIFS = Object.freeze([
  ['/src/logique/lieux/charger.js', 'poserRivale(monde, d, r, curiosite, ouvertes);', 'poserRivale(monde, d, r, r.curiositeDepart ?? curiosite, ouvertes);'],
  ['/src/logique/rivales/rivale.js', ': reglee ? jetonsDisponibles(org) > 0 :', ': (reglee || globalThis.T34.annonce) ? jetonsDisponibles(org) > 0 :'],
  ['/src/logique/rivales/rivale.js', 'acte === 0 && conduite(monde)) porter(', 'acte === 0 && (conduite(monde) || globalThis.T34.annonce)) porter('],
  ['/src/logique/rivales/rivale.js', '  if (!conduite(monde)) return;\n  const O = monde.organismes;\n  for (let o = 1; o < O.length; o++) {', '  if (!conduite(monde) && !globalThis.T34.annonce) return;\n  const O = monde.organismes;\n  for (let o = 1; o < O.length; o++) {'],
  ['/src/logique/rivales/rivale.js', 'if (conduite(monde) && genre !== G.sort && refuseDepuis', 'if ((conduite(monde) || globalThis.T34.annonce) && genre !== G.sort && refuseDepuis'],
  ['/src/logique/rivales/rivale.js', '    } else if (genre === G.coupeEtrangere) {\n', '    } else if (genre === G.coupeEtrangere && globalThis.T34.parfaite && cible === 1) {\n      const C = org.etatJ2.coupe; C.paree = Math.round((y + y1) / 2) * L + Math.round((x + x1) / 2); C.fin = payerCoupe(monde, org); publier(monde, \'annonceTombee\', { org: o, x, y, genre });\n    } else if (genre === G.coupeEtrangere) {\n'],
  ['/src/logique/rivales/rivale.js', 'if (!(reglee && dejaAppele(I, x, y))) ajouter(', 'if (!((reglee || globalThis.T34.ecarts) && dejaAppele(I, x, y))) ajouter('],
  ['/src/logique/rivales/rivale.js', 'if (reglee && dejaAppele(I, t.cx, t.cy)) {', 'if ((reglee || globalThis.T34.ecarts) && dejaAppele(I, t.cx, t.cy)) {'],
  ['/src/logique/rivales/rivale.js', 'const garde = reglee && !faim', 'const garde = !reglee && globalThis.T34.garde && jetonsDisponibles(org) < 2 || reglee && !faim'],
  ['/src/logique/rivales/estimateurs.js', '{ c.prix = D.prixCoupe; return; }', '{ c.prix = (org.etatJ2.souche | 0) === 3 ? globalThis.T34.prix : D.prixCoupe; return; }'],
  ['/src/logique/rivales/rivale.js', "if (nAdv > 0 && libre && notionOuverte(monde, 'coupe') && !enAttente(org, G.coupeEtrangere)) for", "if (nAdv > 0 && libre && notionOuverte(monde, 'coupe') && !enAttente(org, G.coupeEtrangere) && monde.tic >= globalThis.T34.prochaine) for"],
  ['/src/logique/rivales/rivale.js', "    publier(monde, 'telegraphe', { org: org.id, genre, x, y, cible, tEffet: l.tEffet });", "    if (genre === G.coupeEtrangere && globalThis.T34.delai > 0) globalThis.T34.prochaine = monde.tic + globalThis.T34.delai;\n    publier(monde, 'telegraphe', { org: org.id, genre, x, y, cible, tEffet: l.tEffet });"],
  ['/src/logique/rivales/rivale.js', '      C.paree = Math.round((l.y + l.y1) / 2)', '      if (globalThis.T34.rendue) { const j = O[1].etat.jetons, k = O[1].etatJ2.jetons; for (let b = 0; b < j.length; b++) if (k[b].cause === 2 && j[b].fin - monde.tic >= 178) { j[b].fin = monde.tic + 1; k[b].fin = monde.tic + 1; } }\n      C.paree = Math.round((l.y + l.y1) / 2)'],
  // (décision 263 b) `approche` : aucune coupe à portée du trait, une utile vue plus loin : un Appel part au bord de ce bras, de son côté, et vaut ce que vaut la coupe. Un second Appel libre, ou, si elle n'a plus que
  // celui qu'elle garde pour couper, son plus vieil Appel d'étendue, déplacé là ; un Appel déjà à deux cases d'un de ces bords : elle est en route. (x1 : l'épingle à déplacer ; y1 : 1, un Appel d'approche)
  ['/src/logique/rivales/rivale.js', '      cand.x1 = T.pX1[p]; cand.y1 = T.pY1[p];\n    }\n', '      cand.x1 = T.pX1[p]; cand.y1 = T.pY1[p];\n    }\n    if (globalThis.T34.approche && !reglee && nc === 0) approcher(monde, org, q, np, T, w, g);\n'],
  ['/src/logique/rivales/rivale.js', 'const c = T.candidats[a]; estimerCandidat(monde, o, c, g); utiliteDans(c, g, w); }\n  // (décision 171 a)', 'const c = T.candidats[a]; estimerCandidat(monde, o, c, g); utiliteDans(c, g, w); if (c.genre === G.appelEtendue && c.y1 === 1) c.U = globalThis.T34.valeur; }\n  // (décision 171 a)'],
  ['/src/logique/rivales/rivale.js', "'gisement' : 'etendue';\n      executer(monde, c); break;", "'gisement' : 'etendue';\n      if (k.genre === G.appelEtendue && k.y1 === 1) { noterApproche(monde, org, k); if (k.x1 >= 0) { executer(monde, { type: 'remplacer', org: o, epingle: k.x1, x: k.x, y: k.y }); break; } }\n      executer(monde, c); break;"],
  ['/src/logique/rivales/rivale.js', '// (décision 162 b) une de ses épingles à CONDUITE.ecart', `function noterApproche(monde, org, k) { const L = monde.L; let d = 99; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const x = k.x + a, y = k.y + b; if (x >= 0 && y >= 0 && x < L && y < monde.H && monde.proprio[y * L + x] === k.cible) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); } globalThis.T34.approches.push([monde.tic, k.x, k.y, k.x1 >= 0 ? 1 : 0, jetonsDisponibles(org) - (k.x1 >= 0 ? 0 : 1), d]); }
function approcher(monde, org, q, np, T, w, g) {
  const L = monde.L, I = org.etat.intentions, J = org.etat.jetons, c = T.candidats[T.n]; if (T.n >= CANDIDATS_MAX) return;
  const la = (E, x, y) => { for (let a = 0; a < E.length; a++) if (E[a].x >= 0 && Math.abs(E[a].x - x) <= 2 && Math.abs(E[a].y - y) <= 2) return true; return false; };
  let U = 0, i = -1, vieil = -1;
  for (let p = 0; p < np && p < COUPES_MAX; p++) {
    let v = -1, dv = Infinity; for (let e = 0; e < 8; e++) { const j = T.pMi[p] + monde.voisin[e]; if (monde.proprio[j] !== 0 || monde.mur[j]) continue; const d = distanceRivale(monde, j); if (d < dv) { dv = d; v = j; } }
    if (v < 0) continue; const x = v % L; if (la(I, x, (v - x) / L) || la(J, x, (v - x) / L)) return;
    c.genre = G.coupeEtrangere; c.cible = q; c.x = T.pX0[p]; c.y = T.pY0[p]; c.x1 = T.pX1[p]; c.y1 = T.pY1[p]; estimerCandidat(monde, org.id, c, g); utiliteDans(c, g, w); if (c.U > U) { U = c.U; i = v; }
  }
  if (i < 0) return;
  if (jetonsDisponibles(org) < 2) { for (let a = 0; a < I.length; a++) if (I[a].type === 2 && (vieil < 0 || I[a].n < vieil)) vieil = I[a].n; if (vieil < 0) return; }
  const x = i % L, k = ajouter(T, G.appelEtendue, q, x, (i - x) / L, i); k.x1 = vieil; k.y1 = 1; globalThis.T34.valeur = U;
}
// (décision 162 b) une de ses épingles à CONDUITE.ecart`],
  ['/src/logique/rivales/rivale.js', 'const lacher = C => {', 'globalThis.T34.telegraphier = telegraphier;\nconst lacher = C => {'],
  ['/src/logique/rivales/carmin.js', 'R.phase = 2;', 'R.phase = 2; if (globalThis.T34.raidParable) globalThis.T34.telegraphier(monde, org, G.coupeEtrangere, R.x0, R.y0, 1, R.x1, R.y1, 0);'],
  ['/src/logique/rivales/carmin.js', 'function couperRaid(monde, r, R, T, pacte) {', 'function couperRaid(monde, r, R, T, pacte) {\n  if (globalThis.T34.raidParable) return;'],
  ['/src/logique/organes/organes.js', 'monde.travail.organes.citerne[i] === 1 ? PERTE_CITERNE : taux;', 'monde.travail.organes.citerne[i] === 1 ? (globalThis.T34.scelle && monde.proprio[i] === 1 ? 0 : PERTE_CITERNE) : taux;'],
  ['/src/logique/rivales/rivale.js', 'const c = T.candidats[T.n++]; utiliteDans(c, g, w); }\n  // le Front commun', 'const c = T.candidats[T.n++]; utiliteDans(c, g, w); if (globalThis.T34.raid) c.U = 1e9; }\n  // le Front commun'],
]);
registerHooks({
  load(url, contexte, suite) {
    const r = suite(url, contexte), m = MOTIFS.filter(q => url.endsWith(q[0])); if (m.length === 0) return r;
    let texte = typeof r.source === 'string' ? r.source : Buffer.from(r.source).toString('utf8');
    for (const [fichier, avant, apres] of m) { if (texte.split(avant).length !== 2) throw new Error(`rustine morte : ${fichier}`); texte = texte.replace(avant, () => apres); }
    return { ...r, source: texte };
  },
});
