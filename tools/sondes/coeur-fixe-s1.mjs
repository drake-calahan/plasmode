// Sonde de la décision 155 (c) du J3 (défaut D2 du joueur neuf de S1-1 ; sa fumée : tests/sondes-s1.test.mjs) : à l'acte I, le
// cœur du joueur doit-il encore marcher seul quand sa cellule n'a plus de sucre ? Elle joue un lieu avec son Scripté
// (jouerScripte) ou à l'écran (la politique du lieu par ses gestes, partieEcranJ2 de tools/arene-ecran.mjs), jusqu'à la fin du
// lieu + 60 tics, deux fois : « marche », sans la donnée `coeurFixe` (la règle d'avant), et « fixe », avec `coeurFixe` 1. Elle
// relève, sans rien changer à la partie :
//   - gagnee et ticGagne (événement lieuGagne) ;
//   - surplus : la somme des surplus de S affichés à chaque pouls (bilan.js) ; encaisse : le sucre entré dans le trésor des
//     cœurs du joueur (la somme des hausses du trésor S, tic par tic) ;
//   - mortsCoeur (événement coeurPerdu du joueur) ; pasFaim (coeurDeplace, cause faim) ; faim3 : les pouls finis avec un cœur
//     affamé (faim ≥ 3) ; ordresCoeur (S1-2a2) : les ordres « deplacerCoeur » du joueur, lus au journal.
// Un résumé par lieu, joueur et règle : victoires, durée médiane des victoires (la plus haute des deux du milieu), sommes. Puis le verdict de la règle
// écrite : adoptée si aucune victoire du Scripté n'est perdue (graine par graine) et si la durée médiane du lieu, pour chacun
// des deux joueurs, ne s'allonge pas de plus de 15 %.
//   nice -n 19 node tools/sondes/coeur-fixe-s1.mjs [--lieux a,b] [--graines a-b] [--joueurs scripte,ecran] [--duree n] [--json]
import { fileURLToPath } from 'node:url';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

export const LIEUX_155 = Object.freeze(['eveil', 'detour', 'contact', 'lampe']), REGLES = Object.freeze(['marche', 'fixe']);
/** Le plus long allongement permis de la durée médiane d'un lieu (décision 155 c). */
export const ALLONGEMENT = 0.15;

/** Les données du lieu `nom` sous la règle `regle` : « marche » (sans `coeurFixe`) ou « fixe » (`coeurFixe` 1). */
export function donneesDe(nom, regle) {
  if (!REGLES.includes(regle)) throw new RangeError(`coeur-fixe-s1 : règle « ${regle} » (${REGLES.join(', ')})`);
  const { coeurFixe, ...lieu } = lireLieu(nom);
  return regle === 'fixe' ? { ...lieu, coeurFixe: 1 } : lieu;
}

/** La ligne d'une partie (voir l'en-tête). */
export function mesurer(nom, graine, { joueur = 'scripte', regle = 'marche', duree = null } = {}) {
  const source = donneesDe(nom, regle), fin = duree ?? source.fin + 60;
  const r = { lieu: nom, graine, joueur, regle, gagnee: false, ticGagne: null, tics: 0, surplus: 0, encaisse: 0, mortsCoeur: 0, pasFaim: 0, faim3: 0, ordresCoeur: 0 };
  let avant = null, partie = null;
  // (le Scripté donne les événements du tic, déjà pris de la partie ; l'écran les laisse prendre)
  const suivre = (P, ev = null) => {
    const M = mondeDe(P), org = M.organismes[1], coeurs = org.etat.coeurs;
    r.tics++; partie = P;
    let tresor = 0;
    for (const h of coeurs) tresor += h.tresor[0];
    if (avant !== null && tresor > avant) r.encaisse += tresor - avant;
    avant = tresor;
    if (M.tic % 60 === 0) { r.surplus += org.etat.bilan.surplus[0]; if (coeurs.some(h => h.faim >= 3)) r.faim3++; }
    for (const e of ev ?? evenements(P)) {
      if (e.org === 1 && e.type === 'coeurPerdu') r.mortsCoeur++;
      if (e.org === 1 && e.type === 'coeurDeplace' && e.cause === 'faim') r.pasFaim++;
      if (e.type === 'lieuGagne' && r.ticGagne === null) { r.ticGagne = e.tic; r.gagnee = true; }
    }
  };
  if (joueur === 'scripte') jouerScripte(nom, { graine, source, duree: fin, suivre });
  else if (joueur === 'ecran') partieEcranJ2(nom, graine, { source, duree: fin, suivre });
  else throw new RangeError(`coeur-fixe-s1 : joueur « ${joueur} » (scripte, ecran)`);
  r.encaisse = Math.round(r.encaisse);
  if (partie !== null) r.ordresCoeur = partie.journal.filter(e => e.commande.org === 1 && e.commande.type === 'deplacerCoeur').length;
  return r;
}

/** Le résumé des lignes d'un lieu, d'un joueur et d'une règle. */
export function resumer(lignes, lieu, joueur, regle) {
  const L = lignes.filter(l => l.lieu === lieu && l.joueur === joueur && l.regle === regle), somme = c => L.reduce((a, l) => a + l[c], 0);
  const durees = L.filter(l => l.gagnee).map(l => l.ticGagne).sort((a, b) => a - b);
  return { resume: true, lieu, joueur, regle, parties: L.length, victoires: durees.length, dureeMediane: durees.length ? durees[durees.length >> 1] : null,
    ...Object.fromEntries(['surplus', 'encaisse', 'mortsCoeur', 'pasFaim', 'faim3', 'ordresCoeur'].map(c => [c, somme(c)])) };
}

/** Le verdict de la règle écrite (décision 155 c) pour `lieu`, sur les lignes des deux règles : `{ adoptee, perdues, allongements }`. */
export function juger(lignes, lieu) {
  const de = (joueur, regle) => lignes.filter(l => l.lieu === lieu && l.joueur === joueur && l.regle === regle);
  const fixe = new Map(de('scripte', 'fixe').map(l => [l.graine, l.gagnee]));
  const perdues = de('scripte', 'marche').filter(l => l.gagnee && fixe.get(l.graine) !== true).map(l => l.graine);
  const allongements = {};
  for (const joueur of ['scripte', 'ecran']) {
    const a = resumer(lignes, lieu, joueur, 'marche').dureeMediane, b = resumer(lignes, lieu, joueur, 'fixe').dureeMediane;
    if (a !== null) allongements[joueur] = b === null ? Infinity : b / a - 1;
  }
  return { verdict: true, lieu, adoptee: perdues.length === 0 && Object.values(allongements).every(x => x <= ALLONGEMENT), perdues, allongements };
}

function options(args) {
  const o = { lieux: LIEUX_155, a: 1, b: 10, joueurs: ['scripte', 'ecran'], duree: null, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i], v = args[i + 1] ?? '';
    if (x === '--json') { o.json = true; continue; }
    i++;
    if (x === '--lieux' && v.split(',').every(l => LIEUX_155.includes(l))) o.lieux = v.split(',');
    else if (x === '--graines' && /^\d+-\d+$/.test(v)) [o.a, o.b] = v.split('-').map(Number);
    else if (x === '--joueurs' && v.split(',').every(j => j === 'scripte' || j === 'ecran')) o.joueurs = v.split(',');
    else if (x === '--duree' && /^[1-9]\d*$/.test(v)) o.duree = Number(v);
    else return null;
  }
  return o.a >= 1 && o.b >= o.a ? o : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = options(process.argv.slice(2));
  if (o === null) { console.error('usage : coeur-fixe-s1.mjs [--lieux a,b] [--graines a-b] [--joueurs scripte,ecran] [--duree n] [--json]'); process.exit(2); }
  const lignes = [], dire = l => console.log(o.json ? JSON.stringify(l) : Object.entries(l).map(([c, v]) => `${c} ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · '));
  for (const lieu of o.lieux) {
    for (const joueur of o.joueurs) {
      for (const regle of REGLES) {
        for (let g = o.a; g <= o.b; g++) { const l = mesurer(lieu, g, { joueur, regle, duree: o.duree }); lignes.push(l); dire(l); }
        dire(resumer(lignes, lieu, joueur, regle));
      }
    }
    dire(juger(lignes, lieu));
  }
}
