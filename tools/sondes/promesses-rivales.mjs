// Sonde de la décision 162 (cahier du jalon 3, § 0.44 ; sa fumée vit dans tests/sondes-s1.test.mjs) : une rivale tient-elle
// ce que l'écran annonce ? Chaque Morsure, Poussée ou coupe étrangère d'une rivale est télégraphiée (événement
// `telegraphe`, tEffet = 60 tics plus tard) et l'écran l'affiche (« Coupe d'Azur dans 5 s »). La sonde joue des parties à
// l'écran (partieEcranJ2, comme merci-contact-v1.mjs) et dit, pour chaque annonce, ce qui est arrivé à son échéance :
//   faite     : la commande est passée ;
//   <raison>  : elle est refusée, avec la raison publiée (« aucun jeton », « hors territoire », « cible invalide »…) ;
//   tombée    : rien n'est arrivé à l'échéance (la rivale est morte, ou la partie finie : `finie`).
// Une ligne JSON par partie, puis un résumé par joueur et par genre.
//   node tools/sondes/promesses-rivales.mjs [--lieu contact] [--graines 1-10] [--joueurs ecran,naif,inerte] [--json]
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerNaifContact } from '../automates/naif-contact-ecran.mjs';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';

export const JOUEURS = Object.freeze(['ecran', 'naif', 'inerte']);
const GENRES = { [GENRES_INTENTION.morsure]: ['morsure', 'mordre'], [GENRES_INTENTION.poussee]: ['poussee', 'pousser'], [GENRES_INTENTION.coupeEtrangere]: ['coupe', 'couper'] };

/** Une partie du lieu à cette graine, jouée par `joueur` ; `{ graine, joueur, issue, annonces: [{ tic, org, genre, sort }] }`. */
export function mesurerPromesses(graine, { lieu = 'contact', joueur = 'ecran', duree = null } = {}) {
  if (!JOUEURS.includes(joueur)) throw new RangeError(`promesses-rivales : joueur « ${joueur} » (${JOUEURS.join(', ')})`);
  const annonces = [], attente = [];
  const suivre = P => {
    const m = mondeDe(P), neufs = evenements(P);
    for (const e of neufs) {
      if (e.type === 'telegraphe' && GENRES[e.genre] !== undefined) attente.push({ tic: e.tic, org: e.org, genre: GENRES[e.genre][0], commande: GENRES[e.genre][1], tEffet: e.tEffet, refus: null });
      else if (e.type === 'refus') { const l = attente.find(q => q.org === e.org && q.commande === e.commande && q.tEffet === e.tic); if (l !== undefined) l.refus = e.raison; }
    }
    for (let a = 0; a < attente.length;) {
      const l = attente[a], org = m.organismes[l.org];
      if (l.tEffet >= m.tic) { a++; continue; }
      annonces.push({ tic: l.tic, org: l.org, genre: l.genre, sort: l.refus !== null ? l.refus : org && org.n > 0 ? 'faite' : 'tombée' });
      attente.splice(a, 1);
    }
  };
  const decider = joueur === 'ecran' ? null : joueur === 'inerte' ? (o, sortie) => { sortie.length = 0; return 0; } : creerNaifContact({ variante: 'etiquette', tenir: false }).decider;
  const p = partieEcranJ2(lieu, graine, { duree, decider, suivre });
  for (const l of attente) annonces.push({ tic: l.tic, org: l.org, genre: l.genre, sort: 'finie' });
  return { graine, joueur, lieu, issue: p.issue, annonces };
}

/** Le compte des sorts par genre : `{ joueur, parties, coupe: { faite: 3, 'aucun jeton': 5 }, … }`. */
export function resumer(joueur, lignes) {
  const L = lignes.filter(l => l.joueur === joueur), r = { resume: true, joueur, parties: L.length, gagnees: L.filter(l => l.issue.etat === 'gagne').length };
  for (const l of L) for (const a of l.annonces) { r[a.genre] ??= {}; r[a.genre][a.sort] = (r[a.genre][a.sort] ?? 0) + 1; }
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; };
  const [a, b] = opt('--graines', '1-10').split('-').map(Number), lieu = opt('--lieu', 'contact'), lignes = [];
  for (const joueur of opt('--joueurs', JOUEURS.join(',')).split(',')) {
    for (let g = a; g <= (b ?? a); g++) { const l = mesurerPromesses(g, { lieu, joueur }); lignes.push(l); console.log(JSON.stringify(l)); }
    console.log(JSON.stringify(resumer(joueur, lignes)));
  }
}
