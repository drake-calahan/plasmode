// PLASMODE v2 — les textes du ressenti (sprint S1, lot S1-1d ; docs/v2/s1/SPEC.md § 3.2 à § 3.4 ; décisions 152 et 153 d, e).
// Chaque texte dit ce qui s'est passé, pourquoi, et comment réparer (audit A2 ; design:ux-copy), sans mot du code
// (critère S1-07). Données et fonctions pures ; aucun accès au navigateur. Voix : l'instinct (tu).
import { RAISONS, COMMANDES } from '../lecteur-trame.js';
import { TEXTES_REFUS, annonceRefus } from './acte2.js';

const gele = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) gele(v); }
  return o;
};

/** Combien de temps (ms) reste écrit ce qu'un geste raté dit. */
export const DUREE_MESSAGE = 3000;
/** (§ 3.2, règles de geste) Ce que dit un geste qui ne donne rien, par sa clé (controle.js, etat().message). */
export const MESSAGES_GESTE = gele({
  depart: 'Pars de ton corps pour appeler.',
  mur: 'Un mur : aucun chemin par là.',
  dehors: 'Hors du lieu : relâche sur le sol.',
  corps: 'C\'est ton corps : glisse d\'ici vers le sol ou un flocon pour appeler.',
  ouverture: 'Un instant : le lieu s\'ouvre.',
  sansEpingle: 'Aucune épingle choisie : mets la souris dessus. Tab va aussi de l\'une à l\'autre.',
  // une Morsure sans Appel libre et sans épingle à lever : tous les jetons sont verrouillés
  sansJeton: 'Aucun Appel libre : attends la fin du verrou d\'un jeton, puis mords.',
  // l'épingle choisie est levée pour une Morsure ; son jeton est verrouillé un pouls
  morsureDue: 'Épingle levée : l\'aperçu de la Morsure s\'ouvre dès que son jeton est libre, dans 1 pouls.',
  // la cible de cette Morsure n'est plus là quand le jeton se libère
  cibleMorsure: 'Morsure annulée : la cible n\'est plus là. Choisis-en une autre.',
  // le mot « Azur » touché avant qu'elle soit vue
  azurCachee: 'Azur est par là, pas encore vue : pousse vers elle pour la voir.',
});
/** Le texte d'un message `{ cle }` du contrôle ; null sans message. */
export const texteGeste = message => (message ? MESSAGES_GESTE[message.cle] ?? null : null);

// ---------------------------------------------------------------- les refus nommés (§ 2.15, § 3.4 ; 151 g, 153 d)

const C = COMMANDES, R = RAISONS;
// par commande, puis par raison ; `*` : la raison pour toute commande
const REMEDES = {
  '*': {
    [R.aucunJeton]: 'Aucun Appel libre : lève une épingle d\'abord.',
    [R.epingleInconnue]: 'Cette épingle n\'est plus là : choisis-en une autre.',
    [R.horsDePortee]: 'Trop loin : pose d\'abord un Appel plus près.',
    [R.notionFermee]: 'Pas encore dans ce lieu : ce geste s\'ouvre plus loin.',
  },
  [C.appeler]: { [R.invalide]: 'Rien à appeler ici : vise le sol ou un flocon que tu sens.' },
  [C.prioriser]: { [R.epingleInconnue]: 'Rien à mettre d\'abord : choisis l\'épingle d\'un Appel.' },
  [C.remplacer]: { [R.invalide]: 'Rien à appeler ici : vise le sol ou un flocon que tu sens.' },
  [C.pousser]: { [R.tresorVide]: 'Trésor trop bas : il faut 5 S dans ce cœur pour pousser.', [R.invalide]: 'Rien à pousser : cette épingle n\'attire aucune veine.' },
  [C.mordre]: { [R.invalide]: 'Rien à mordre ici : vise une cellule de la rivale que tu vois.' },
  [C.regler]: { [R.verrou]: 'Réglage verrouillé : attends la fin du verrou, écrite au panneau Pouls.' },
  [C.couper]: { [R.coeur]: 'Coupe arrêtée au cœur : trace-la plus loin de lui.', [R.invalide]: 'Rien à couper ici : traverse une veine.' },
  [C.rendre]: { [R.structureInconnue]: 'Cette forme n\'est plus là : choisis-en une autre.', [R.cibleInvalide]: 'Cette forme ne se rétracte pas : choisis-en une autre.' },
  [C.traiter]: {
    [R.pasAMerci]: 'Plus à ta merci : son cœur s\'est dégagé. Entoure-le encore.',
    [R.dejaEpargnee]: 'Déjà épargnée : elle ne se dévore plus.',
    [R.cibleInvalide]: 'Trop tard : elle n\'est plus là.',
  },
  [C.exprimer]: { [R.expressionEnAttente]: 'Une carte attend déjà : elle vient au prochain pouls.', [R.tresorVide]: 'Trésor trop bas : laisse-le monter, puis exprime.' },
  [C.deplacerCoeur]: { [R.cibleInvalide]: 'Trop loin : ton cœur n\'atteint que les cellules éclairées. Touche l\'une d\'elles.' },
  [C.retenue]: { [R.invalide]: 'Rien à régler ici : cette colonie n\'est plus là.' },
};
gele(REMEDES);
/**
 * Le refus `raison` de la commande `commande` (codes du champ 17), en mots : la cause et le remède. Sans texte écrit pour ce
 * couple, celui de textes/acte2.js (« Refus : … »).
 */
export const texteRefus = (commande, raison) => REMEDES[commande]?.[raison] ?? REMEDES['*'][raison] ?? annonceRefus(raison);

/** Tous les textes de geste et de refus (essai S1-07). */
export function tousLesTextesDeGeste() {
  const t = [...Object.values(MESSAGES_GESTE)];
  for (const g of Object.values(REMEDES)) t.push(...Object.values(g));
  for (const r of Object.keys(TEXTES_REFUS)) if (Number(r) >= 21) t.push(annonceRefus(Number(r)));
  return [...new Set(t)];
}
