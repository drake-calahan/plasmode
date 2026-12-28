// PLASMODE v2 — rien de neuf depuis deux pouls (décision 242 c du cahier du J3, lot T3-3) : l'écran propose alors [× 4], et rend sa vitesse au jeu au premier événement. Un joueur neuf a regardé le dédale 113 s
// de suite sans avoir rien à décider.
//
// Le calme : tu as donné un ordre, il suit son cours, et depuis CALME tics rien n'a changé de ce qui se décide. Ce qui le rompt, chacun lu à l'écran ou dans la trame :
//   - ce que l'écran dit (`parle` : la ligne du bas, une bulle, une proposition) et ce que tu fais (`occupe` : une visée, une feuille, un aperçu) ;
//   - tes Appels libres, les flocons connus, tenus, vides, tes cœurs, ceux qui ont faim ou sont coupés de ton corps, ce qui arrête un Appel : quand l'un de ces comptes change ;
//   - un événement de EVENEMENTS_VIFS sur ton corps ;
//   - une coupe ou une fin de cœur datée contre toi (dangerDate) : jamais le calme tant qu'elle court.
// La phrase qui l'explique se dit une fois dans la campagne (`dite`), à la ligne du bas, quand rien d'autre n'y est ; ensuite, seul le bouton du temps s'allume. La toucher ou la suivre la fait taire pour de bon. Rien
// n'est alloué par trame.
import {
  JOUEUR, VIDE, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, JE_LIBRES, GI_NUMERO, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, tenuDe, CO_X, CO_FAIM, CO_LARGEUR, CO_LIGNES, EP_NUMERO, EP_LARGEUR, EP_LIGNES,
} from './lecteur-trame.js';
import { coeurCoupe, ordreDuCoeur } from './vue-ecran.js';
import { FAIM_AFFAME } from './observer.js';
import { dangerDate } from './propositions.js';
import { BULLE_CALME } from './textes/acte1.js';
import { DUREE_BULLE, LUE } from './rencontres.js';

/** Deux pouls, en tics. */
export const CALME = 120;
/** Les événements de la trame qui rompent le calme : 1, quel que soit leur auteur ; 2, sur ton corps seulement (a1). */
const V = EVENEMENTS, VIFS = new Uint8Array(256), COMPTES = 9;
for (const t of [V.gisementEpuise, V.intentionAtteinte, V.coeurPerdu, V.coeurSuccede, V.organismeMort, V.refus, V.objectifAtteint, V.coeurAMerci, V.sortAnnonce, V.annonce, V.telegraphe, V.contactNoue, V.merciLeve, V.devore, V.epargne, V.piocheOuverte,
  V.siteMur, V.organeEtiole, V.frontCommun, V.trocPropose, V.pacteRompu, V.raidAnnonce, V.raidFini, V.lysat]) VIFS[t] = 1;
for (const t of [V.coupe, V.rupture]) VIFS[t] = 2;
export const EVENEMENTS_VIFS = VIFS;

/** `dite` : la phrase a déjà été lue ou suivie dans cette campagne. */
export function creerCalme({ dite = false } = {}) {
  const avant = new Int32Array(COMPTES), ici = new Int32Array(COMPTES), bulle = { id: 'calme', titre: BULLE_CALME.titre, texte: BULLE_CALME.texte, partante: false, ordre: 'vitesse', ancre: { genre: 'place', x: 0, y: 0, place: 'temps' } };
  let depuis = -1, tic = -1, calme = false, cause = '', lue = dite, age = 0, instant = null, offert = false, version = 0;
  function compter(vue, arrets) {
    const G = vue.gisements, C = vue.coeurs; ici.fill(0); ici[0] = vue.jetons[JE_LIBRES];
    for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue; ici[1]++; if (tenuDe(G[b + GI_TENU_RAYON]) === 1) ici[2]++; if (!(G[b + GI_RESTE] > 0)) ici[3]++; }
    for (let r = 0; r < CO_LIGNES; r++) { const c = r * CO_LARGEUR; if (C[c + CO_X] < 0) continue; ici[4]++; if (C[c + CO_FAIM] >= FAIM_AFFAME) ici[5]++; if (ordreDuCoeur(vue, r) > 0) { ici[6]++; if (coeurCoupe(vue, r) > 0) ici[7]++; } }
    ici[8] = arrets;
  }
  const epingle = vue => { for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) return true; return false; };
  /** Ce qui rompt le calme à cette trame, ou ''. */
  function rompu(vue, parle, occupe) {
    if (occupe) return 'occupe'; if (parle) return 'dit'; if (dangerDate(vue)) return 'danger';
    if (ici[6] === 0 && !epingle(vue)) return 'sans ordre';
    for (let k = 0; k < COMPTES; k++) if (ici[k] !== avant[k]) return `compte ${k}`;
    const E = vue.evenements; for (let r = 0; r < EV_LIGNES; r++) { const b = r * EV_LARGEUR, v = VIFS[E[b + EV_TYPE] & 255]; if (v === 1 || (v === 2 && E[b + EV_A1] === JOUEUR)) return `evenement ${E[b + EV_TYPE]}`; }
    return '';
  }
  return {
    /** Une trame lue : `parle`, l'écran dit quelque chose ; `occupe`, le joueur fait quelque chose ; `arrets`, combien de ses Appels sont arrêtés. */
    trame(vue, parle = false, occupe = false, arrets = 0) {
      if (vue.tic < tic) depuis = -1;   // une partie reprise ou rejouée
      tic = vue.tic; compter(vue, arrets);
      const r = rompu(vue, parle, occupe); if (r !== '' || depuis < 0) { depuis = tic; cause = r; } avant.set(ici);
      calme = tic - depuis >= CALME; return calme;
    },
    calme: () => calme, cause: () => cause,
    /** Le temps passe : `offre`, le bouton du temps propose [× 4] à cette image ; `suivi`, le joueur l'a touché ; `cachee`, un ordre en cours. */
    avancer(temps, offre, suivi = false, cachee = false) {
      const dt = instant === null ? 0 : Math.max(0, temps - instant), vue = offert; instant = temps; offert = offre && !lue && !cachee;
      if (vue && offert) { age += dt; if (age >= DUREE_BULLE) { lue = true; offert = false; } } else if (vue && age >= LUE) { lue = true; offert = false; }
      if (suivi) { lue = true; offert = false; }
      if (offert !== vue) version++;
    },
    /** La phrase montrée, à la forme des bulles de rencontres.js, ou null. */
    bulle: () => (offert ? bulle : null),
    fermer() { if (offert) { lue = true; offert = false; version++; } },
    dite: () => lue, version: () => version,
  };
}
