// Les deux parties de Premier contact du quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md), rejouées hors écran : ses ordres aux mêmes
// tics (tests/donnees/neuf-d-contact-13.json et -14.json), sur le lieu livré. Décision 163 du cahier du J3 (§ 0.45, critère 163-5).
// Sous la règle d'avant (793778c), chaque cellule du rejeu est celle de son écran ; une règle qui change la partie la fait diverger après.
// (décision 172) `joueur: 'e'` : celles du cinquième (docs/v2/s1/neuf-s1-1-e.md), graines 21 et 22, neuf-e-contact-21.json et -22.json ; sur la
// règle de 0686d939, ses 800 relevés d'écran se rejouent sans un écart de cellule. Le tic T de son écran est celui d'une partie à m.tic = T + 1.
// (S1-2c3) Ils ont joué avant la décision 161 (k) : l'étape « odeurs » se tait ici, sans quoi leurs Appels posés sur une odeur suivraient le flocon
// et la suite ne serait plus leur partie.
// (Décision 186 i) Ils ont joué contre l'Azur de leur jour. Ses ordres, relevés une fois sur la version qu'ils ont jouée (tools/sondes/ordres-azur.mjs, champ
// `azur`), sont rendus au même tic par les exécuteurs de la règle ; sa conduite se tait. Forme d'avant : elle décidait encore, et la partie cessait d'être la
// leur dès que sa conduite changeait (171, 175 à 179). `empreintes` : toutes les cellules, tous les PAS_EMPREINTE tics (tests/rejeu-neuf.test.mjs).
// (Décision 182, lot T2b-1a) Ils ont joué avec la Poussée de leur jour : min(40 ; trésor S) versé au cœur en 60 tics, sans chemin, celle que le raid de Carmin
// garde (poussee.js, `quantiteRaid`). Leurs Poussées et celles d'Azur la suivent donc ici, comme Azur suit ses ordres de ce jour-là. Forme d'avant : la commande
// `pousser` telle que la règle la joue, qui était encore la leur. (Décision 191 a) Leur cœur affamé marchait de lui-même : jusqu'au même tic, `coeurFixe` vaut 0.
// (Décision 199) `joueur: 'g'` : la partie 42 du septième (docs/v2/s1/neuf-s1-1-g.md), jouée sur 86a410d9, jusqu'à 7:00. `regle` dans son fichier : elle porte déjà ces trois règles
// (161 k, 182, 191 a), rien n'y est remis à l'ancienne ; ses 180 relevés d'écran se rejouent sans un écart de cellule.
// (Décision 199 b, lot T2b-1c) Les Appels de toutes ces parties, et ceux d'Azur, n'avaient pas de passage : jusqu'au même tic, le lieu n'a pas `appelDroit` ; il le prend ensuite,
// comme une vieille sauvegarde. Forme d'avant : ils suivaient la règle du jour, et la partie n'aurait plus été la leur dès le premier Appel.
// (Décision 224 a, lot T2b-10) Leur Lame n'avait pas de bout : jusqu'au même tic, leurs traits chez une rivale coupent sur toute leur longueur ; l'écran et l'aperçu suivent la règle du jour.
// (Décision 253 a, lot T2b-2) Le lieu qu'ils ont joué : le flocon du centre à 108 S par cellule, celui d'Azur à 40 (avant253).
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, soumettreJoueur, mondeDe } from '../../src/jeu/partie.js';
import { publier } from '../../src/logique/monde.js';
import { pousser } from '../../src/logique/poussee.js';
import { prendreAppelDroit } from '../../src/logique/intention.js';
import { couperSansPortee } from '../../src/logique/coupe.js';
import { suivreCoupes } from '../../src/logique/rivales/rivale.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { tailleTrame } from '../../src/logique/trame-format.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { avant253 } from '../../tools/moteurs/lieux-s1.js';
import { lireLieu } from './s1.mjs';

/** Les tics entre deux empreintes, et l'empreinte de toutes les cellules (à qui est chacune : FNV-1a, en base 36). */
export const PAS_EMPREINTE = 10;
export function empreinteCellules(m) { let h = 0x811c9dc5; const p = m.proprio; for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p[i], 0x01000193); return (h >>> 0).toString(36); }

/**
 * (Décision 186 i) Les ordres d'Azur `azur` ([[tic, acte], …]) rendus au monde `m` ; sa conduite se tait jusqu'au tic `jusqua` compris, puis reprend.
 * Le suivi de ses vivres, que l'écran lit (champ 51), continue. Les Poussées, d'Azur et du joueur, suivent jusque-là la règle de ce jour (182 : `pousser` et sa
 * quantité, celle du raid). `regle` : les fonctions de la règle qu'il lui faut (viser-163.mjs, dont le texte passe
 * dans la page, et cause-163.mjs, qui lit un autre dépôt, donnent les leurs).
 */
export function rendreAzur(m, azur, jusqua = Infinity, regle = { publier, suivreCoupes, pousser, prendreAppelDroit, couperSansPortee }) {
  const AZUR = 2, { publier, suivreCoupes, pousser, prendreAppelDroit, couperSansPortee } = regle, coupe = m.executeurs.couper, etape = m.etapes.find(e => e.nom === 'rivales'), decide = etape.fonction, pousse = m.executeurs.pousser;
  if (pousser !== undefined) m.executeurs.pousser = (monde, c) => { if (monde.tic > jusqua) pousse(monde, c); else pousser(monde, c, 40); };
  if (couperSansPortee !== undefined) m.executeurs.couper = (monde, c) => { if (monde.tic > jusqua || c.cible === undefined || c.cible === c.org) coupe(monde, c); else couperSansPortee(monde, c); };
  const lieu = m.etatJ2.lieu, fixe = pousser === undefined ? 0 : lieu.coeurFixe, droit = lieu.appelDroit;   // (sans `pousser` : une partie jouée sur la réunion de T2b, ces règles déjà là)
  delete lieu.appelDroit;
  if (fixe === 1) lieu.coeurFixe = 0;
  let k = 0;
  etape.fonction = monde => {
    if (fixe === 1 && monde.tic >= jusqua) lieu.coeurFixe = 1;   // (dès ce tic : un état pris juste après porte la règle d'aujourd'hui)
    if (droit === 1 && monde.tic >= jusqua && prendreAppelDroit !== undefined) prendreAppelDroit(monde);
    if (monde.tic > jusqua) { decide(monde); return; }
    const org = monde.organismes[AZUR], T = org.etatJ2.telegraphes;
    suivreCoupes(monde);
    for (; k < azur.length && azur[k][0] <= monde.tic; k++) {
      const { annonce, echue, dit, ...acte } = azur[k][1];
      if (dit !== undefined) { const { type, ...suite } = dit; publier(monde, type, suite); }
      else if (echue !== undefined) Object.assign(T[echue], { genre: 0, x: -1, y: -1, cible: -1, tEffet: -1, x1: -1, y1: -1, acte: 0 });
      else if (annonce !== undefined) { Object.assign(T[annonce], acte); publier(monde, 'telegraphe', { org: AZUR, genre: acte.genre, x: acte.x, y: acte.y, cible: acte.cible, tEffet: acte.tEffet }); }
      else monde.executeurs[acte.type](monde, { ...acte, org: AZUR });
    }
  };
}

/** Sa partie : { graine, fin, ordres: [[tic, commande], …], azur: [[tic, acte], …], empreintes }. */
export const partieNeuve = (graine, joueur = 'd') => JSON.parse(readFileSync(new URL(`../donnees/neuf-${joueur}-contact-${graine}.json`, import.meta.url), 'utf8'));

/**
 * Rejoue sa partie `graine` jusqu'au tic `fin` (le dernier de son relevé par défaut) ; `garder(ordre)` : ne garder que certains ordres ;
 * `suivre(monde, P)`, après chaque tic ; rendre false arrête ; `avant(commande, monde, P)`, juste avant chaque ordre, la partie comme il la
 * voyait en le donnant ; `azur` : le dernier tic où Azur suit les ordres relevés, sa conduite reprenant après (Infinity : toute la partie). Rend la partie.
 */
export function rejouerNeuf(graine, { fin = null, garder = () => true, suivre = () => true, avant = () => {}, joueur = 'd', azur = Infinity } = {}) {
  const d = partieNeuve(graine, joueur), ordres = d.ordres.filter(garder), P = creerPartie(avant253(lireLieu(d.lieu)), { graine: d.graine }), m = mondeDe(P);
  if (d.regle === undefined) m.etapes.find(e => e.nom === 'odeurs').periode = 1 << 30;
  rendreAzur(m, d.azur, azur, d.regle === undefined ? { publier, suivreCoupes, pousser, prendreAppelDroit, couperSansPortee } : { publier, suivreCoupes, prendreAppelDroit, couperSansPortee });
  let k = 0;
  while (m.tic < (fin ?? d.fin)) {
    while (k < ordres.length && ordres[k][0] <= m.tic) { avant(ordres[k][1], m, P); soumettreJoueur(P, ordres[k++][1]); }
    if (avancerPartie(P, 1) === 0 || suivre(m, P) === false) break;
  }
  return P;
}

/** Un lecteur de la trame du monde `m`, écrite à la demande (hors de la partie : rien n'y change). */
export function lecteurDuMonde(m) {
  const tampon = new ArrayBuffer(tailleTrame(m.L, m.H)), E = creerEcrivain(m, [tampon]), l = creerLecteur();
  return () => { ecrireTrame(E, 0); return l.lire(tampon); };
}
