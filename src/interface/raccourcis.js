// PLASMODE v2 — les raccourcis d'une lettre se coupent (tâche S1-2c2, décision 164 h du cahier du J3, § 0.46 ; WCAG 2.1.4 : qui dicte à
// voix haute, ou tape à côté, donne sinon des ordres sans le vouloir). Le choix se prend à la page des gestes (ecran-j2.js, montrerAide),
// se garde sur la machine du joueur, et le contrôle l'applique (controle.js, `raccourcis`). Coupés : une lettre, un chiffre ou un signe
// ne fait plus rien ; Tab va d'une case à l'autre, Entrée la presse, Maj et une flèche posent la croix de visée ; les touches qui
// n'écrivent rien (Tab, Entrée, Échap, Espace, Suppr, Retour arrière, les flèches) restent.
import { memoireLocale } from './carnet.js';

/** La clé de la préférence, dans la mémoire locale du navigateur : 'coupes', ou 'actifs'. */
export const CLE_RACCOURCIS = 'plasmode.v2.raccourcis';
const SANS_CARACTERE = new Set(['Tab', 'Enter', 'NumpadEnter', 'Escape', 'Space', 'Delete', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight']);
/** La touche `code` écrit-elle une lettre, un chiffre ou un signe ? */
export const estCaractere = code => !SANS_CARACTERE.has(code);

/** Applique au contrôle le choix gardé dans `memoire` ({ lire, ecrire }) ; rend `{ actifs, changer }`. Une mémoire refusée : actifs, et le choix vaut la partie. */
export function creerRaccourcis({ controle, memoire = memoireLocale() }) {
  let garde = null; try { garde = memoire.lire(CLE_RACCOURCIS); } catch { garde = null; }
  controle.raccourcis(garde !== 'coupes');
  return {
    actifs: () => controle.raccourcis(),
    changer(oui) { controle.raccourcis(oui); try { memoire.ecrire(CLE_RACCOURCIS, oui ? 'actifs' : 'coupes'); } catch { /* stockage refusé : le choix vaut la partie */ } },
  };
}
