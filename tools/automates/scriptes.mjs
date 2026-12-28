// PLASMODE v2 — les Scriptés des lieux du J2 à l'arène et aux essais (cahier du jalon 2, § 2.2, § 4 ; lot L, tâche 5).
// Un Scripté ne lit que la trame (prendreTrame au tic 0 et à chaque fin de pouls, lue par le lecteur de l'interface ; sa
// distance est la distance d'écran, distancesCorps) et ne passe que par soumettreJoueur, avec les commandes de
// l'interface (§ 3.4) ; le choix de la pioche passe par choisirCarte. Il ne joue aucun fantôme.
//
// creerScripteLieu(nom, options) rend `{ nom, avant(P), apres(P, evenements), decisions }` (le contrat des automates de
// tools/automates/automates.mjs) ; `decisions` : [{ tic, commandes }] de chaque trame où il a décidé quelque chose.
// options : celles de la politique (contact : sort ; lampe : curiosite, avance ; dedale : parade, sansDeplacer, autoCoupe,
// zone — lot L2, tâche 2 ; carmin : parade, jardinier, sansCiterne, cran — lot L3, tâche 2) et `envelopper(vue, tic)` → la vue que lit la politique (un relevé, J2-52), null par défaut.
// Et `changer(commandes, vue, tic)` → les commandes à soumettre à la place (tâche S1-2a1 : la Route contre un Appel,
// tools/sondes/route-s1.mjs), null par défaut.
import { soumettreJoueur, prendreTrame, rendreTrame, etatPartie, choisirCarte, creerPartie, avancerPartie, evenements, empreintePartie, journal, mondeDe } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { distancesCorps } from '../../src/interface/vue-ecran.js';
import { politiqueDetour, creerMemoireDetour } from '../../src/interface/automates/politique-detour.js';
import { politiqueContact, creerMemoireContact } from '../../src/interface/automates/politique-contact.js';
import { politiqueLampe, creerMemoireLampe } from '../../src/interface/automates/politique-lampe.js';
import { politiqueEveil } from '../../src/interface/automates/politique-eveil.js';
import { politiqueDedale, creerMemoireDedale } from '../../src/interface/automates/politique-dedale.js';
import { politiqueCarmin, creerMemoireCarmin } from '../../src/interface/automates/politique-carmin.js';
import { decide } from '../../src/interface/automates/scripte.js';
import { readFileSync } from 'node:fs';

/** Les lieux dont un Scripté existe (Éveil : politiqueEveil, aux fins de pouls seulement, comme au J1). */
export const SCRIPTES = Object.freeze(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']);

/** Les données d'un lieu de l'acte I (src/logique/lieux/<nom>.json). */
export const lireLieu = nom => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

function politiqueDe(nom, options) {
  switch (nom) {
    case 'eveil': return { decider: (vue, d, s) => (vue.tic % 60 === 59 ? politiqueEveil(vue, d, s) : (s.length = 0)), memoire: null };
    case 'detour': { const m = creerMemoireDetour(); return { decider: (vue, d, s) => politiqueDetour(vue, d, s, m), memoire: m }; }
    case 'contact': { const m = creerMemoireContact(options); return { decider: (vue, d, s) => politiqueContact(vue, d, s, m), memoire: m }; }
    case 'lampe': { const m = creerMemoireLampe(options); return { decider: (vue, d, s) => politiqueLampe(vue, d, s, m), memoire: m }; }
    case 'dedale': { const m = creerMemoireDedale(options); return { decider: (vue, d, s) => politiqueDedale(vue, d, s, m), memoire: m }; }
    // (lot L3, tâche 4) envelopper est une option de la boucle, non du Scripté de Carmin, qui refuse une option inconnue
    case 'carmin': { const { envelopper, changer, ...o } = options; const m = creerMemoireCarmin(o); return { decider: (vue, d, s) => politiqueCarmin(vue, d, s, m), memoire: m }; }
    default: throw new RangeError(`Scripté inconnu « ${nom} » (${SCRIPTES.join(', ')})`);
  }
}

/** Le Scripté du lieu `nom` (voir l'en-tête). */
export function creerScripteLieu(nom, options = {}) {
  const lecteur = creerLecteur(), sortie = [], decisions = [], { decider, memoire } = politiqueDe(nom, options);
  const envelopper = options.envelopper ?? null, changer = options.changer ?? null;
  let distances = null;
  return {
    nom, decisions, memoire,
    avant() {},
    apres(P) {
      const e = etatPartie(P), tic = e.tic;
      if (!decide(tic) && !e.pioche) return;
      const t = prendreTrame(P);
      if (t === null) return;
      const lue = lecteur.lire(t.buffer);
      if (distances === null || distances.length < lue.N) distances = new Int32Array(lue.N);
      distancesCorps(lue, distances);
      const vue = envelopper === null ? lue : envelopper(lue, tic);
      let n = decider(vue, distances, sortie);
      if (changer !== null) { const c = changer(sortie.slice(0, n), vue, tic); sortie.length = 0; n = sortie.push(...c); }
      rendreTrame(P, t.buffer);
      if (n > 0) decisions.push({ tic, commandes: sortie.slice(0, n).map(c => ({ ...c })) });
      for (let a = 0; a < n; a++) {
        const c = sortie[a];
        if (c.type === 'pioche') choisirCarte(P, { carte: c.carte }); else soumettreJoueur(P, c);
      }
    },
  };
}

/**
 * Joue le lieu `nom` (ou `source`, ses données) à la graine `graine` avec son Scripté, jusqu'à l'issue ou `duree` tics ;
 * `suivre(P, ev, tic)` après chaque tic. Rend `{ P, scripte, ticGagne, issue, empreintes (chaque minute), journal }`.
 */
export function jouerScripte(nom, { graine = 1, source = null, duree = 7200, options = {}, suivre = null, porte } = {}) {
  const P = creerPartie(source ?? lireLieu(nom), { graine, porte }), A = creerScripteLieu(nom, options), empreintes = [];
  let ticGagne = null;
  A.avant(P);
  for (let t = 0; t < duree; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    if (suivre !== null) suivre(P, ev, t);
    A.apres(P, ev);
    if (t % 600 === 599) empreintes.push(empreintePartie(P));
    if (etatPartie(P).etat !== 'enCours' && !etatPartie(P).pioche) break;
  }
  return { P, scripte: A, ticGagne, issue: etatPartie(P), empreintes, journal: journal(P), monde: mondeDe(P) };
}
