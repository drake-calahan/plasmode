// PLASMODE v2 — le pilote de la page en mode fil (cahier du J3, partie 1 § 5.5 ; lot C4).
// La page du banc du J1 (principal.js, ?banc&fil=1) garde l'horloge au fil principal et demande avancer(n) au fil de la
// logique par le portail (portail.js). Ce module, sans DOM, porte la part de la boucle qui suit chaque réponse :
//   - la trame reçue (un tampon transféré) est lue (lecteur-trame.js) ; le tampon de la trame précédente est rendu au fil ;
//   - l'automate du banc (politique de B0) décide sur la trame des tics où l'arène le fait décider (eveil aux fins de pouls,
//     minimal aux tics ≡ 9 mod 10) : une demande de n tics est coupée à son prochain tic de décision, pour que la politique
//     lise la même trame que dans la boucle du J1 (un tic à la fois) ; ses commandes passent par le portail ;
//   - l'état et les mesures de la dernière réponse sont gardés (info() et la carte de fin les lisent sans attendre le fil).
// Une seule demande à la fois : la page attend la réponse (occupe()) avant d'en faire une autre.
import { creerLecteur } from '../interface/lecteur-trame.js';
import { distancesCorps } from '../interface/vue-ecran.js';
import { politiqueEveil } from '../interface/automates/politique-eveil.js';
import { politiqueMinimale } from '../interface/automates/politique-minimale.js';

/** Les politiques du banc (tools/automates/automates.mjs) : la fonction, la période et le reste de ses tics de décision. */
export const POLITIQUES_BANC = Object.freeze({
  eveil: Object.freeze({ f: politiqueEveil, periode: 60, reste: 59 }),
  minimal: Object.freeze({ f: politiqueMinimale, periode: 10, reste: 9 }),
});

/** Les tics à jouer après le tic `tic` jusqu'au prochain tic de décision de `politique` (au moins 1) ; Infinity sans politique. */
export function prochaineDecision(tic, politique) {
  if (politique === null || politique === undefined) return Infinity;
  const d = (((politique.reste - tic) % politique.periode) + politique.periode) % politique.periode;
  return d === 0 ? politique.periode : d;
}

/**
 * Le pilote : `{ demarrer(source, options), restaurer(source, sauvegarde, { queue }), avancer(n), occupe(), vue(), prise(),
 * etat(), mesures(), duree(), joues() }`. `surTrame(vue, prise, reponse)` est appelé à chaque trame reçue, après la politique.
 * `signaler(erreur)` reçoit les refus des commandes de la politique (par défaut : rien).
 */
export function creerPiloteFil({ portail, politique = null, auDela = false, surTrame = null, signaler = null }) {
  const lecteur = creerLecteur(), sortie = [];
  let distances = null, prise = null, vue = null, etat = null, mesures = null, duree = 0, joues = 0, enVol = false;
  const refus = e => { if (typeof signaler === 'function') signaler(e); };

  function decider() {
    if (politique === null || vue.tic % politique.periode !== politique.reste) return;
    if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
    distancesCorps(vue, distances);
    const n = politique.f(vue, distances, sortie);
    // l'ordre des commandes est gardé : le fil traite ses messages dans l'ordre d'arrivée, avant l'avancer suivant
    for (let a = 0; a < n; a++) Promise.resolve(portail.soumettre(sortie[a])).catch(refus);
  }
  function recevoir(r) {
    etat = r.etat; mesures = r.mesures;
    if (r.trame === null) return false;
    if (prise !== null) portail.rendre(prise.buffer);
    prise = r.trame; vue = lecteur.lire(prise.buffer);
    decider();
    if (typeof surTrame === 'function') surTrame(vue, prise, r);
    return true;
  }
  // la trame du tic 0 (une partie reprise en pause ou finie ne joue pas de tic : sa trame est republiée)
  async function premiere() {
    const r = await portail.avancer(1, { auDela });
    if (r.joues === 0 || !recevoir(r)) { await portail.republier(); recevoir(await portail.avancer(0, { auDela })); }
  }

  return {
    async demarrer(source, options = {}) { await portail.creer(source, options); await premiere(); },
    async restaurer(source, sauvegarde, o = {}) { await portail.restaurer(source, sauvegarde, o); await premiere(); },
    /** Joue au plus `n` tics (coupés aux tics de décision) : `{ joues, duree }` (duree : ms des tics dans le fil). */
    async avancer(n) {
      if (enVol) throw new Error('pilote : une demande est déjà en cours');
      enVol = true;
      try {
        let reste = n, total = 0, ms = 0;
        while (reste > 0) {
          const k = Math.min(reste, prochaineDecision(vue.tic, politique));
          const r = await portail.avancer(k, { auDela });
          recevoir(r);
          total += r.joues; ms += r.duree || 0; reste -= k;
          if (r.joues < k) break;   // la fin : les événements restants arrivent dans des trames du même état
        }
        if (n === 0) recevoir(await portail.avancer(0, { auDela }));
        joues = total; duree = ms;
        return { joues: total, duree: ms };
      } finally { enVol = false; }
    },
    occupe: () => enVol,
    vue: () => vue,
    prise: () => prise,
    etat: () => etat,
    mesures: () => mesures,
    duree: () => duree,
    joues: () => joues,
  };
}
