// PLASMODE v2 — le Scripté du Noir à l'arène et à l'outil du lieu (cahier du J4, § 4.7 ; lot L11, tâche 3), sur le modèle de
// creerScripteLieu (tools/automates/scriptes.mjs, que ce lot ne touche pas : fichier du J3). Il ne lit que la trame
// (prendreTrame, lue par le lecteur de l'interface ; distance d'écran, distancesCorps) et ne passe que par soumettreJoueur
// et choisirCarte. Il décide sur sa première trame (celle du tic 0 du lieu, datée 1 200 au Noir par le départ pré-simulé),
// sur celles des fins de pouls et quand la pioche est ouverte.
//
// creerScripteNoir(options, relever) rend `{ nom, avant(P), apres(P, evenements), decisions, memoire }` ; options : celles
// de politiqueNoir (parade, sansOeil, sansCalibre) ; `relever(vue, distances, tic)`, s'il est donné, reçoit la vue que le
// Scripté vient de lire, avant qu'il ne décide (le relevé de tools/verif-lieux-j4.mjs : il ne prend pas la trame lui-même,
// prendreTrame la consommant).
import { soumettreJoueur, prendreTrame, rendreTrame, etatPartie, choisirCarte } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { distancesCorps } from '../../src/interface/vue-ecran.js';
import { politiqueNoir, creerMemoireNoir } from '../../src/interface/automates/politique-noir.js';
import { decide } from '../../src/interface/automates/scripte.js';

/** Le Scripté du Noir (voir l'en-tête). */
export function creerScripteNoir(options = {}, relever = null) {
  const lecteur = creerLecteur(), sortie = [], decisions = [], memoire = creerMemoireNoir(options);
  let distances = null, premiere = true;
  return {
    nom: 'scripte', decisions, memoire,
    avant() {},
    apres(P) {
      const e = etatPartie(P), tic = e.tic;
      if (!premiere && !decide(tic) && !e.pioche) return;
      const t = prendreTrame(P);
      if (t === null) return;
      premiere = false;
      const vue = lecteur.lire(t.buffer);
      if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
      distancesCorps(vue, distances);
      if (relever !== null) relever(vue, distances, vue.tic);
      const n = politiqueNoir(vue, distances, sortie, memoire);
      rendreTrame(P, t.buffer);
      if (n > 0) decisions.push({ tic, commandes: sortie.slice(0, n).map(c => ({ ...c })) });
      for (let a = 0; a < n; a++) {
        const c = sortie[a];
        if (c.type === 'pioche') choisirCarte(P, { carte: c.carte }); else soumettreJoueur(P, c);
      }
    },
  };
}
