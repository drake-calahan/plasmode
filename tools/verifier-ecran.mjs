// PLASMODE v2 — `npm run verifier-ecran` (cahier du jalon 3, partie 5 § 10.D, J3-100 ; décision 46 du cahier : hors de
// `npm test`, lancé à la tâche 4 de chaque lot de lieu et en Z1). La chaîne de l'automate à l'écran à l'acte II : pour
// chaque lieu de l'acte II livré, graine 1, la politique écran du lieu joue la partie par observer(), les gestes bruités
// de ± 12 px et controle.js (src/interface/automates/ecran.js, option parGestes), au téléphone cible (823 × 707). Les
// seuils du § 10.D, par lieu : chaque commande soumise vient d'une suite de gestes passée par controle.js (aucune
// commande directe, et autant de commandes soumises que jouées, type par type) ; aucun refus « notion fermée » ; la partie
// de la graine 1 se gagne ; et, sur l'ensemble des lieux, chaque commande de l'acte II paraît au moins une fois là où sa
// notion est ouverte.
//
// Lot I2b : aucun lieu de l'acte II n'est livré (données des lots L2 à L7) et aucune politique écran de lieu n'est écrite
// (lots L, tâche 4). L'outil le dit lieu par lieu, puis joue la chaîne sur le couloir des essais de sortie
// (tests/aides/couloir-sortie.mjs) avec la politique écran de la sortie des aides (tests/aides/politique-couloir.mjs). Un
// lieu livré sans politique écran est un échec (« politique écran absente ») ; tant qu'aucun n'est livré, la sortie vaut
// celle du couloir. Les commandes de l'acte II dont les gestes manquent (vouer, fermer, ouvrir, Troc, Accepter, Tribut,
// Pacte, Fusionner, ambition) attendent leurs écrans (lots I3, I4) : leur absence est dite, non comptée en échec, tant
// qu'aucun lieu n'ouvre leur notion.
//
// Usage : node tools/verifier-ecran.mjs [--graine g] [--duree t] [--json]
//   (défaut : graine 1, la durée du lieu + 60 tics ; code 0 si tous les seuils tiennent, 1 sinon)
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, choisirCarte, mondeDe, journal, evenements } from '../src/jeu/partie.js';
import { disposition } from '../src/interface/hud.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { creerLecteur, EVENEMENTS, RAISONS, EV_LARGEUR, EV_LIGNES } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { lieuChargeable, LOT_DU_LIEU } from './arene-acte2.mjs';
import { lieuCouloir } from '../tests/aides/couloir-sortie.mjs';
import { creerPolitiqueCouloir } from '../tests/aides/politique-couloir.mjs';

/** Les commandes de l'acte II que J3-100 veut voir paraître (§ 10.D), avec leur notion. */
export const COMMANDES_ACTE2 = Object.freeze({ retenue: 'retenue', vouer: 'citerne', fermer: 'sphincter', ouvrir: 'sphincter', deplacerCoeur: 'deplacerCoeur',
  troc: 'troc', accepter: 'troc', tribut: 'tribut', pacte: 'pacte', fusionner: 'fusionner', ambition: 'ambition', passer: 'troc' });
/** Les politiques écran des lieux de l'acte II (lots L, tâche 4) : aucune au lot I2b. */
export const POLITIQUES_ECRAN_ACTE2 = Object.freeze({});

/**
 * Une partie de l'acte II jouée par l'automate à l'écran : `source` (données de lieu), `graine`, `decider(o, sortie)` (la
 * politique sur observer()), `duree` (tics ; la fin du lieu + 60 par défaut). La caméra de la page au téléphone cible
 * (823 × 707, disposition du J2), le contrôle avec les notions et les aides du lieu, l'automate par gestes (parGestes).
 * Rend { gagne, ticGagne, issue, avancement, soumises, jouees, decidees, manques, directes, refus, pasCoeur, notions,
 * temps } ; `directes` : les commandes du journal de la partie que le contrôle n'a pas soumises (0 attendu).
 */
export function partieEcranActe2({ source, graine = 1, decider, duree = null, largeur = 823, hauteur = 707, bruit = 12 }) {
  const t0 = performance.now(), lieu = structuredClone(source), P = creerPartie(lieu, { graine }), lecteur = creerLecteur();
  const notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, largeur, hauteur, disposition(largeur, hauteur, { j2: true }).marges); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  const soumises = {}, refus = { notion: 0, autres: 0 };
  let parControle = 0, ticGagne = null, pasCoeur = 0, pioche = null;
  const soumettre = c => {
    soumises[c.type] = (soumises[c.type] ?? 0) + 1; parControle++;
    if (c.type === 'pioche') { pioche = c.carte; choisirCarte(P, { carte: c.carte }); } else soumettreJoueur(P, c);
  };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  const automate = creerAutomateEcran({ controle, camera, graine, bruit, notions, decider, parGestes: true });
  const fin = duree ?? (lieu.fin ?? 0) + 60;
  evenements(P);
  for (let tic = 0; tic < fin; tic++) {
    const e = etatPartie(P);
    if (e.etat !== 'enCours' && !e.pioche) break;
    avancerPartie(P, 1);
    for (const ev of evenements(P)) {
      if (ev.type === 'lieuGagne' && ticGagne === null) ticGagne = ev.tic;
      if (ev.type === 'coeurDeplace' && ev.org === 1 && ev.cause === 'commande') pasCoeur++;
    }
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer), E = vue.evenements;
      for (let r = 0; r < EV_LIGNES; r++) {
        const b = r * EV_LARGEUR;
        if (E[b] === EVENEMENTS.refus) { if (E[b + 2] === RAISONS.notionFermee) refus.notion++; else refus.autres++; }
      }
      controle.trame(vue); automate.trame(vue);
      rendreTrame(P, pris.buffer);
    }
    if (etatPartie(P).pioche && pioche !== null) break;
  }
  const issue = etatPartie(P), b = automate.bilan(), g = goal(mondeDe(P), 1);
  return { lieu: lieu.nom, graine, duree: fin, gagne: issue.etat === 'gagne' || ticGagne !== null, ticGagne,
    issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null }, avancement: g.avancement ?? null,
    soumises, jouees: b.jouees, decidees: b.decidees, manques: b.manques.length, directes: journal(P).length - parControle,
    refus, pasCoeur, notions, temps: Math.round(performance.now() - t0) };
}

/** Les seuils du § 10.D sur une partie : la liste des manquements (vide si tout tient). */
export function seuilsPartie(r) {
  const m = [];
  if (r.directes !== 0) m.push(`${r.directes} commande(s) directe(s)`);
  for (const t of new Set([...Object.keys(r.soumises), ...Object.keys(r.jouees)])) {
    if ((r.soumises[t] ?? 0) !== (r.jouees[t] ?? 0)) m.push(`${t} : ${r.soumises[t] ?? 0} soumise(s), ${r.jouees[t] ?? 0} jouée(s) par gestes`);
  }
  if (r.refus.notion !== 0) m.push(`${r.refus.notion} refus « notion fermée »`);
  if (!r.gagne) m.push(`partie non gagnée (${r.issue.etat}${r.issue.cause ? `, ${r.issue.cause}` : ''}, avancement ${r.avancement})`);
  return m;
}

/** Les commandes de l'acte II ouvertes sur les parties jouées et jamais soumises (le seuil « chaque commande paraît »). */
export function commandesAbsentes(parties) {
  const absentes = [];
  for (const [type, notion] of Object.entries(COMMANDES_ACTE2)) {
    const ouverte = parties.some(r => r.notions.includes(notion));
    if (ouverte && !parties.some(r => (r.soumises[type] ?? 0) > 0)) absentes.push(type);
  }
  return absentes;
}

function principal(args) {
  const o = { graine: 1, duree: null, json: false };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--json') o.json = true;
    else if (v === '--graine' && /^\d+$/.test(args[a + 1] ?? '')) o.graine = Number(args[++a]);
    else if (v === '--duree' && /^\d+$/.test(args[a + 1] ?? '')) o.duree = Number(args[++a]);
    else { console.error('usage : node tools/verifier-ecran.mjs [--graine g] [--duree t] [--json]'); return 2; }
  }
  const ecrire = x => console.log(o.json ? JSON.stringify(x) : typeof x === 'string' ? x : JSON.stringify(x));
  const parties = [], manquements = [];
  for (const nom of LIEUX_ACTE_II) {
    if (!lieuChargeable(nom)) { ecrire(o.json ? { lieu: nom, livre: false, lot: LOT_DU_LIEU[nom] } : `${nom} : pas encore livré (lot ${LOT_DU_LIEU[nom]})`); continue; }
    if (!POLITIQUES_ECRAN_ACTE2[nom]) { manquements.push(`${nom} : politique écran absente (lot ${LOT_DU_LIEU[nom]}, tâche 4)`); ecrire(o.json ? { lieu: nom, livre: true, politique: false } : `${nom} : livré, politique écran absente`); }
  }
  if (parties.length === 0) {
    const r = partieEcranActe2({ source: lieuCouloir(), graine: o.graine, decider: creerPolitiqueCouloir(), duree: o.duree });
    parties.push(r);
    const m = seuilsPartie(r);
    for (const x of m) manquements.push(`couloir : ${x}`);
    ecrire(o.json ? { ...r, substitut: 'couloir', manquements: m } : `couloir (aucun lieu de l'acte II livré ; politique des aides) : ${r.gagne ? `gagnée au tic ${r.ticGagne}` : `${r.issue.etat}, avancement ${r.avancement}`} ; soumises ${JSON.stringify(r.soumises)} ; manquées ${r.manques} ; pas du cœur ${r.pasCoeur} ; refus ${JSON.stringify(r.refus)} ; ${r.temps} ms (sous charge)`);
  }
  const absentes = commandesAbsentes(parties);
  for (const t of absentes) manquements.push(`commande ${t} ouverte et jamais soumise`);
  const sansNotion = Object.keys(COMMANDES_ACTE2).filter(t => !parties.some(r => r.notions.includes(COMMANDES_ACTE2[t])));
  ecrire(o.json ? { resume: { parties: parties.length, manquements, sansNotion } }
    : `résumé : ${parties.length} partie(s) ; commandes sans notion ouverte (non comptées) : ${sansNotion.join(', ')} ; ${manquements.length ? `manquements : ${manquements.join(' ; ')}` : 'tous les seuils tiennent'}`);
  return manquements.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = principal(process.argv.slice(2));
