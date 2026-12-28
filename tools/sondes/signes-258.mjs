// PLASMODE v2 — les bornes de la décision 258 (e) du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : ce que l'écran dit de Carmin, contre ce qu'elle fait. La partie est celle de carmin-t36.mjs ; l'écran lit la trame
// de chaque tic, comme la page : le ressenti, puis le carnet, dont on ne compte que la ligne montrée.
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/signes-258.mjs <a-b> [--places A,mi,…] [--jeux nom,…]
//   nice -n 19 node tools/sondes/signes-258.mjs <a-b> --contact          Premier contact, joué par le Scripté : pas une ligne de plus
//   node tools/sondes/signes-258.mjs --lire fichier…                       le compte de ces lignes, par place
//
// Une ligne par partie :
//   pas      une par fois où elle pose sa première cellule sur un flocon où il reste du sucre, ou sur une colonie, après une demi-minute sans y être :
//            [numéro, tic, tes cases, de ton côté (le champ 62), tics depuis que la première ligne sur ce flocon s'est montrée, « elle vient » ou « elle mange », depuis qu'elle en est à
//            moins de seize cases (−1 : aucune)] ;
//   venues   une par ligne « elle vient » montrée : [numéro, tic, tics avant qu'elle y pose une cellule (−1 : pas dans les deux minutes), au plus près, en cases] ;
//   mange    les lignes « elle mange » : [numéro, tic, ses cellules y sont-elles] ;
//   parties  une par colonie dont plus une case ne compte, d'un tic au suivant (lu dans le monde) : [numéro, tic, la ligne montrée au même tic la dit, son mot est à l'Objectif] ;
//   chutes   les tics où le stock compté perd 5 P ou plus sans qu'une ligne « colonie » se montre : [tic, P] ;
//   lignes   combien de lignes de chaque sorte se sont montrées ; gagne, stock, n : ceux de carmin-t36.mjs.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { avecAnnonces, creerCarnetActe1, creerCarnetActe2 } from '../../src/interface/carnet.js';
import { ecranDuLieu } from '../../src/jeu/page.js';
import { mondeDe } from '../../src/jeu/partie.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { lecteurDuMonde } from '../../tests/aides/rejeu-neuf.mjs';
import { VN_NUMERO, VN_COTE, VN_LARGEUR, VN_LIGNES } from '../../src/logique/trame-format.js';

const ABSENCE = 300, SUITE = 1200, SEUIL = 5, LOIN = 16, PARTIE = 100, r1 = x => Math.round(10 * x) / 10;

/** Un observateur de partie : `voir(monde)` après chaque tic, `rendre()` à la fin. */
export function creerObservateur(lieu, donnees) {
  const ecran = ecranDuLieu(donnees), ressenti = creerRessenti(ecran), acteII = donnees.objectif.type === 'stock' || donnees.objectif.type === 'sortie', carnet = avecAnnonces((acteII ? creerCarnetActe2 : creerCarnetActe1)({ lieu })), ctx = { notions: donnees.notions ?? [] };
  const pas = [], venues = [], mange = [], parties = [], chutes = [], lignes = { venue: 0, mange: 0, colonie: 0, autres: 0 }; let lire = null, stock = -1, montree = '', nees = new Map();
  let vue1 = null, compteesAvant = null, vuLe = null, ditLe = null, cote = null, pres = null, pretLe = null;
  function voir(m) {
    if (lire === null) { lire = lecteurDuMonde(m); const n = m.etat.gisements.length; compteesAvant = new Int32Array(n); vuLe = new Int32Array(n).fill(-ABSENCE); ditLe = new Int32Array(n).fill(-1); cote = new Int32Array(n); pres = new Float64Array(n); pretLe = new Int32Array(n); }
    const vue = vue1 = lire(), temps = m.tic / 10, G = m.etat.gisements, A = m.organismes[1], B = m.organismes[2];
    carnet.trame(vue, temps, ctx); ressenti.trame(vue); for (const a of ressenti.annonces()) { nees.set(a.texte, a.cle); carnet.annoncer(a, temps); }
    const l = carnet.ligne(), texte = l === null ? '' : l.texte, neuve = texte !== montree && texte !== ''; montree = texte;
    const cle = nees.get(texte), ici = ressenti.modele.venues.ici;
    // ses cellules et les tiennes sur chaque gisement
    const n = new Int32Array(G.length), tiens = new Int32Array(G.length); if (B) for (let a = 0; a < B.n; a++) { const i = B.liste[a], g = m.gisement[i]; if (g > 0 && m.tDelie[i] < 0) n[g]++; } if (A) for (let a = 0; a < A.n; a++) { const g = m.gisement[A.liste[a]]; if (g > 0) tiens[g]++; }
    // (sa halte autour d'un flocon finit quand plus une de ses cellules reliées n'en est à LOIN cases, dix secondes de suite : ce qui s'y est dit ne compte plus)
    pres.fill(1e9); if (B) for (let a = 0; a < B.n; a++) { const i = B.liste[a]; if (m.tDelie[i] < 0) for (let g = 1; g < G.length; g++) { const u = i % m.L - G[g].x, w = (i - i % m.L) / m.L - G[g].y, d = u * u + w * w; if (d < pres[g]) pres[g] = d; } }
    for (let g = 1; g < G.length; g++) if (pres[g] <= LOIN * LOIN) pretLe[g] = m.tic; else if (m.tic - pretLe[g] > PARTIE) ditLe[g] = -1;
    cote.fill(0); for (let r = 0; r < VN_LIGNES; r++) { const g = vue.venues[r * VN_LARGEUR + VN_NUMERO]; if (g >= 0) cote[g + 1] = vue.venues[r * VN_LARGEUR + VN_COTE] === 1 ? 1 : 0; }
    if (neuve) {
      const vient = / vient (au|à) /.test(texte) && cle === 'venue', sorte = cle === 'colonie' ? 'colonie' : cle === 'venue' ? (vient ? 'venue' : 'mange') : 'autres'; lignes[sorte]++;
      if ((sorte === 'venue' || sorte === 'mange') && ici.numero >= 0 && ditLe[ici.numero + 1] < 0) ditLe[ici.numero + 1] = m.tic;
      if (sorte === 'venue' && ici.numero >= 0) venues.push([ici.numero, m.tic, -1, 99]); else if (sorte === 'mange' && ici.numero >= 0) mange.push([ici.numero, m.tic, n[ici.numero + 1] > 0 ? 1 : 0]);
    }
    for (let g = 1; g < G.length; g++) {
      if (n[g] === 0) continue; if (m.tic - vuLe[g] >= ABSENCE && G[g].reste > 0) pas.push([g - 1, m.tic, tiens[g], cote[g], ditLe[g] >= 0 ? m.tic - ditLe[g] : -1]);
      vuLe[g] = m.tic; for (const v of venues) if (v[0] === g - 1 && v[2] < 0 && m.tic - v[1] <= SUITE) v[2] = m.tic - v[1];
    }
    for (const v of venues) if (v[2] < 0 && m.tic - v[1] <= SUITE) { const d = Math.sqrt(pres[v[0] + 1]); if (d < v[3]) v[3] = r1(d); }
    // les colonies que ton stock compte, lues dans le monde : stockCompte vient de marquer son corps
    if (!A || donnees.objectif.type !== 'stock') return;
    const s = stockCompte(m, A, 1), X = m.travail.acte2, comptees = new Int32Array(G.length); for (let a = 0; a < A.n; a++) { const i = A.liste[a], g = m.gisement[i]; if (g > 0 && X.vu[i] === X.gen) comptees[g]++; }
    for (const c of ressenti.modele.venues.colonies) { const g = c.numero + 1; if (compteesAvant[g] > 0 && comptees[g] === 0) parties.push([c.numero, m.tic, cle === 'colonie' ? 1 : 0, c.partie ? 1 : 0]); }
    if (stock >= 0 && stock - s >= SEUIL && cle !== 'colonie') chutes.push([m.tic, r1(stock - s)]);
    stock = s; compteesAvant = comptees;
  }
  return { voir, rendre: () => ({ pas, venues, mange, parties, chutes, lignes }) };
}

/** Le compte de ces lignes, par place : ce que la décision 258 (e) borne. */
export function resumer(L) {
  const R = {};
  for (const r of L) {
    const q = R[r.place] ??= { parties: 0, gagnees: 0, siennes: [0, 0, 0], tenus: [0, 0, 0], delais: [], venues: [0, 0, 0], mange: [0, 0], sorties: [0, 0, 0], chutes: 0, lignes: 0, minutes: 0 }; q.parties++; q.gagnees += r.gagne ?? 0; q.minutes += r.tic / 600;
    for (const [, , tiens, cote, depuis] of r.pas) { for (const [T, oui] of [[q.tenus, tiens >= 3], [q.siennes, tiens > 0 || cote === 1]]) if (oui) { T[0]++; if (depuis >= 0) T[1]++; if (depuis >= 80) T[2]++; } if (tiens >= 3) q.delais.push(depuis); }
    for (const [, , apres, pres] of r.venues) { q.venues[0]++; if (apres >= 0) q.venues[1]++; else if (pres <= 7) q.venues[2]++; }
    for (const [, , oui] of r.mange) { q.mange[0]++; q.mange[1] += oui; }
    for (const [, , ligne, mot] of r.parties) { q.sorties[0]++; q.sorties[1] += ligne; q.sorties[2] += mot; }
    q.chutes += r.chutes.length; q.lignes += r.lignes.venue + r.lignes.mange + r.lignes.colonie;
  }
  for (const k in R) { const q = R[k], D = q.delais.sort((a, b) => a - b); q.delais = D.length === 0 ? null : { median: D[D.length >> 1], dixieme: D[Math.floor(D.length / 10)] }; q.parMinute = r1(q.lignes / q.minutes); q.minutes = r1(q.minutes); }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1].split(','); };
  if (A[0] === '--lire') { const L = A.slice(1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))); for (const [k, q] of Object.entries(resumer(L))) console.log(k, JSON.stringify(q)); process.exit(0); }
  const g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''); if (g === null) { console.error('usage : node [--import ./tools/sondes/rustines-t34.mjs] tools/sondes/signes-258.mjs <a-b> [--places A,mi] [--jeux nom] | --contact | --lire fichier…'); process.exit(2); }
  if (A.includes('--contact')) {
    const { lireLieu, jouerScripte } = await import('../automates/scriptes.mjs'), d = lireLieu('contact');
    for (let k = Number(g[1]); k <= Number(g[2]); k++) { const o = creerObservateur('contact', d), r = jouerScripte('contact', { graine: k, suivre: P => o.voir(mondeDe(P)) }); console.log(JSON.stringify({ place: 'contact', graine: k, tic: r.monde.tic, ...o.rendre() })); }
  } else {
    const T34 = await import('./carmin-t34.mjs'), { placeDe, PLEIN } = await import('./carmin-t36.mjs'), places = opt('--places', ['A']), jeux = opt('--jeux', [PLEIN]);
    for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const p of places) for (const j of jeux) {
      process.env.PLACES = JSON.stringify(placeDe(p)); const regle = placeDe(p).livre === 1 ? 'livre' : 'course', o = creerObservateur('carmin', T34.lieuDe(regle)), r = T34.jouer('ecran', regle, k, { jeu: j, voirChaque: (P, m) => o.voir(m) });
      console.log(JSON.stringify({ place: p, jeu: j, graine: k, tic: r.tic ?? 5400, gagne: r.stock >= (placeDe(p).but ?? 100) && Math.min(...(r.n ?? [0, 0])) >= 60 ? 1 : 0, stock: r1(r.stock), n: r.n, ...o.rendre() }));
    }
  }
}
