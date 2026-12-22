// PLASMODE v2 — l'arène des lieux des actes III et IV (cahier du J4, § 4.1 point 2 et § 3.18 ; J4-17) ; lot L11, tâche 2 :
// `tools/arene.mjs --lieu noir`, le lieu lancé seul depuis l'état porté type (partieSeuleActes34,
// src/jeu/campagne-actes34.js). Le parseur est celui de tools/arene.mjs (lireOptions) ; ce module joue les parties.
//
//   nice -n 19 node tools/arene.mjs --lieu noir [--automate inerte|minimal] [--graines a-b] [--duree t] [--sortie f.jsonl]
//
// Automates : inerte (par défaut : le corps sans joueur), minimal (le scripté minimal du J1, tools/automates/automates.mjs) et
// scripte (lot L11, tâche 3 : le Scripté du lieu, politique-noir.js par tools/automates/scripte-noir.mjs, options
// `scripte` : parade, sansOeil, sansCalibre ; au Noir seulement). Une ligne par partie : lieu, automate,
// graine (de campagne : la graine du lieu est graineDuLieu(graine, rang)), duree, issue, ticGagne, cellules, azur, empreinte0
// (au tic 0, après le départ pré-simulé) et empreinte (à la fin), temps (s, sous charge) ; puis { resume }.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { avancerPartie, evenements, etatPartie, empreintePartie, mondeDe } from '../src/jeu/partie.js';
import { partieSeuleActes34, LIEUX_SEULS_ACTES_34 } from '../src/jeu/campagne-actes34.js';
import { creerAutomate } from './automates/automates.mjs';
import { creerScripteNoir } from './automates/scripte-noir.mjs';
import { prendrePiochePassable } from './automates/pioche-passable.mjs';
import { goal } from '../src/logique/lieux/objectifs.js';
import { RefusArene } from './arene-acte2.mjs';

/** Les automates de l'arène des actes III et IV à ce lot. */
export const AUTOMATES_ACTES34 = Object.freeze(['inerte', 'minimal', 'scripte']);
/** Les Scriptés des lieux des actes III et IV à ce lot (lot L11, tâche 3) : fabrique(options, relever). */
export const SCRIPTES_ACTES34 = Object.freeze({ noir: creerScripteNoir });

const cheminLieu = nom => fileURLToPath(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url));

/** Les données du lieu `nom` des actes III et IV (refus propre d'un lieu sans données). */
export function lireLieuActes34(nom) {
  if (!LIEUX_SEULS_ACTES_34.includes(nom) || !existsSync(cheminLieu(nom))) throw new RefusArene(`arène : le lieu « ${nom} » des actes III et IV n'a pas encore ses données (${LIEUX_SEULS_ACTES_34.join(', ')})`);
  return JSON.parse(readFileSync(cheminLieu(nom), 'utf8'));
}

/**
 * Joue une partie du lieu `source` lancé seul (graine de campagne `graine`, porté type), par l'automate `automate`,
 * `duree` tics (la fin du lieu + 10 par défaut), jusqu'à la durée ou l'issue « perdu » (une victoire n'arrête pas :
 * auDela, comme jouer de tools/arene.mjs). `auDepart(P)` au tic 0, avant tout tic ; `suivre(P, ev, t)` après chaque
 * tic. `scripte` : les options du Scripté du lieu ; `relever(vue, distances, tic)` : le relevé de la vue qu'il lit ; `garder` :
 * la ligne garde l'automate sous `automateGarde` (ses décisions ; non sérialisable ; après la contre-épreuve de L11-3, m6 : la
 * forme d'avant, `{ automate: A }`, écrasait le nom de l'automate). Rend la ligne de la partie.
 */
export function jouerPartieActes34({ source, graine, automate = 'inerte', duree = null, suivre = null, auDepart = null, scripte = {}, relever = null, garder = false }) {
  if (!AUTOMATES_ACTES34.includes(automate)) throw new RefusArene(`arène : automate « ${automate} » aux actes III et IV (${AUTOMATES_ACTES34.join(', ')})`);
  if (automate === 'scripte' && !Object.hasOwn(SCRIPTES_ACTES34, source.nom)) throw new RefusArene(`arène : le lieu « ${source.nom} » n'a pas encore de Scripté (${Object.keys(SCRIPTES_ACTES34).join(', ')})`);
  const t0 = performance.now(), fin = duree ?? (source.fin ?? 0) + 10;
  const P = partieSeuleActes34(structuredClone(source), { graine }), A = automate === 'scripte' ? SCRIPTES_ACTES34[source.nom](scripte, relever) : creerAutomate(automate);
  const empreinte0 = empreintePartie(P);
  if (auDepart !== null) auDepart(P);
  let ticGagne = null;
  evenements(P);
  A.avant(P);
  for (let t = 0; t < fin; t++) {
    avancerPartie(P, 1, { auDela: true });
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    if (suivre !== null) suivre(P, ev, t);
    A.apres(P, ev);
    prendrePiochePassable(P);
    if (etatPartie(P).etat === 'perdu') break;
  }
  const monde = mondeDe(P), issue = etatPartie(P), org = monde.organismes[1];
  return {
    lieu: source.nom, automate, graine, duree: fin, issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null },
    ticGagne, avancement: goal(monde, 1).avancement, cellules: org ? org.n : 0, azur: monde.organismes[2] ? monde.organismes[2].n : 0,
    empreinte0, empreinte: empreintePartie(P), temps: (performance.now() - t0) / 1000,
    ...(garder ? { automateGarde: A } : {}),
  };
}

/** Joue la tranche de graines des options `o` sur le lieu `o.lieu` ; écrit une ligne par partie ; rend les lignes. */
export function jouerTrancheActes34(o, ecrire, { source = null } = {}) {
  const d = source ?? lireLieuActes34(o.lieu), [g0, g1] = o.graines ?? [1, 1], automate = o.automate ?? 'inerte', lignes = [];
  for (let g = g0; g <= g1; g++) { const l = jouerPartieActes34({ source: d, graine: g, automate, duree: o.duree ?? null }); ecrire(l); lignes.push(l); }
  return lignes;
}

/** Le résumé d'une tranche : parties et victoires (aucun verdict). */
export const resumeActes34 = (o, lignes) => ({ lieu: o.lieu, automate: o.automate ?? 'inerte', parties: lignes.length, victoires: lignes.filter(l => l.ticGagne !== null).length });
