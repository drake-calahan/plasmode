// PLASMODE v2 — les bulles de première rencontre des actes III et IV (cahier du J4, § 5.2 ; J4-62 ; lot L11, tâche 5) :
// celles d'avant (rencontres.js, BULLES : dont Azur, à sa première cellule révélée, une seule fois par campagne), puis
// celles des notions neuves, une seule à la fois, après celles d'avant quand elles tombent ensemble :
// - oeil : le premier événement oeilRevele (100, champ 17) ; ancrée sur l'Œil (champ 41, vocation 7) s'il se lit, sinon
//   sur la cellule de l'événement (a1, a2).
// Le masque des vues prolonge celui d'avant (bit k : BULLES_J4[k]) : la sauvegarde le garde comme avant.
import { EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, EVENEMENTS } from './lecteur-trame.js';
import { creerRencontres, BULLES, DUREE_BULLE } from './rencontres.js';
import { oeilsDe } from './ecran-j4.js';
import { BULLE_OEIL } from './textes/acte3.js';

/** Les bulles, celles d'avant puis celles des actes III et IV ; le bit k du masque des vues est BULLES_J4[k]. */
export const BULLES_J4 = Object.freeze([...BULLES, 'oeil']);
const AVANT = (1 << BULLES.length) - 1, BIT_OEIL = 1 << BULLES.length;

// l'ancre de l'Œil : le premier Œil lu, sinon la cellule du premier événement oeilRevele ; null sans l'événement
function oeilRevele(vue, a) {
  const E = vue.evenements;
  if (!E) return false;
  for (let r = 0; r < EV_LIGNES; r++) {
    const b = r * EV_LARGEUR;
    if (E[b + EV_TYPE] !== EVENEMENTS.oeilRevele) continue;
    const L = oeilsDe(vue);
    if (L.length > 0) { a.x = L[0].x; a.y = L[0].y; } else { a.x = E[b + EV_A1]; a.y = E[b + EV_A2]; }
    return true;
  }
  return false;
}

/** Les bulles des actes III et IV : la même forme que creerRencontres (trame, avancer, bulle, fermer, vues, version). */
export function creerRencontresJ4({ vues = 0, lieu = null, notions = null } = {}) {
  const base = creerRencontres({ vues: (Number.isInteger(vues) ? vues : 0) & AVANT, lieu, notions });
  let vu = (Number.isInteger(vues) ? vues : 0) & BIT_OEIL, attente = 0, montree = false, depuis = 0, version = 0;
  const ancre = { x: 0, y: 0 };
  const sortie = { id: 'oeil', titre: BULLE_OEIL.titre, texte: '', ancre: { genre: 'monde', x: 0, y: 0, place: null } };
  // la bulle de l'Œil vient quand aucune bulle d'avant n'est montrée
  function suivante(temps) {
    if (!montree && attente !== 0 && base.bulle() === null) { attente = 0; vu |= BIT_OEIL; montree = true; depuis = temps; version++; }
  }
  function finir() { montree = false; version++; }
  return {
    trame(vue, temps, etat) {
      if (!vue) return;
      if (((vu | attente) & BIT_OEIL) === 0 && oeilRevele(vue, ancre)) attente = BIT_OEIL;
      if (montree) {
        if (Number.isFinite(temps) && temps - depuis >= DUREE_BULLE) finir();
        else if (etat && etat.feuille && etat.feuille.genre === 'organe') finir();
        return;
      }
      base.trame(vue, temps, etat);
      suivante(temps);
    },
    avancer(temps) {
      if (!Number.isFinite(temps)) return;
      if (montree) { if (temps - depuis >= DUREE_BULLE) finir(); return; }
      base.avancer(temps);
      suivante(temps);
    },
    bulle() {
      if (!montree) return base.bulle();
      sortie.texte = BULLE_OEIL.texte(); sortie.ancre.x = ancre.x; sortie.ancre.y = ancre.y;
      return sortie;
    },
    fermer() { if (montree) finir(); else base.fermer(); },
    vues: () => base.vues() | vu,
    version: () => base.version() + version,
  };
}
