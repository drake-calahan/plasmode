// PLASMODE v2 — lot L11, tâche 5 : le Noir joué à l'écran (cahier du J4, § 5.3, J4-65 pour le Noir) : la politique à
// l'écran du Noir (creerPolitiqueEcran('noir') : le Scripté du Noir sur la vue observée), chaque commande par ses gestes
// au contrôle (creerAutomateEcran, parGestes, bruit 12 px), sur la partie du Noir lancée seule (partieSeuleActes34 :
// porté type de l'acte III), comme partieEcranActe2 de tools/verifier-ecran.mjs (qui crée la partie sans le porté).
// Une ligne JSON par graine (1 à 10 par défaut) : issue, tic de victoire, avancement, commandes soumises et jouées par
// gestes, directes (doit être 0), refus, gisements de la liste révélés et calcites reliées à la fin (champ 44), la
// première calcite vue (tic, numéro).
//   nice -n 19 node tools/sondes/noir-ecran-l115.mjs [--graines 1-10] > docs/v2/j4/verif-noir-l11-5-ecran.jsonl
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, choisirCarte, mondeDe, journal, evenements } from '../../src/jeu/partie.js';
import { partieSeuleActes34 } from '../../src/jeu/campagne-actes34.js';
import { disposition } from '../../src/interface/hud.js';
import { goal } from '../../src/logique/lieux/objectifs.js';
import { creerLecteur, OA_VUS, OA_RELIEES, GI_NUMERO, GI_LARGEUR, GI_LIGNES, GJ_NATURE, GJ_LARGEUR, VIDE } from '../../src/interface/lecteur-trame.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../../src/interface/camera.js';
import { creerAutomateEcran } from '../../src/interface/automates/ecran.js';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { libelleCommande, compterRefus, seuilsPartie } from '../verifier-ecran.mjs';

const source = JSON.parse(readFileSync(new URL('../../src/logique/lieux/noir.json', import.meta.url), 'utf8'));

/** Le Noir joué à l'écran sur la graine `graine` : la ligne du relevé. */
export function partieEcranNoir({ graine = 1, largeur = 823, hauteur = 707, bruit = 12 } = {}) {
  const t0 = performance.now(), lieu = structuredClone(source), P = partieSeuleActes34(lieu, { graine }), lecteur = creerLecteur();
  const notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, largeur, hauteur, disposition(largeur, hauteur, { j2: true }).marges); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  const soumises = {}, commandes = {}, refus = { notion: 0, autres: 0 };
  let parControle = 0, ticGagne = null, pioche = null, vus = 0, reliees = 0, premiereDecision = null, calcite = null;
  const soumettre = c => {
    soumises[c.type] = (soumises[c.type] ?? 0) + 1; parControle++;
    const l = libelleCommande(c);
    if (l !== null) commandes[l] = (commandes[l] ?? 0) + 1;
    if (c.type === 'pioche') { pioche = c.carte; choisirCarte(P, { carte: c.carte }); } else soumettreJoueur(P, c);
  };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  const pol = creerPolitiqueEcran('noir');
  const decider = (o, s) => { const n = pol.decider(o, s); if (n > 0 && premiereDecision === null) premiereDecision = o.tic; return n; };
  // (corrections après la contre-épreuve, m7) la première trame (tic 1 200) décidée, comme le Scripté et comme la page
  const automate = creerAutomateEcran({ controle, camera, graine, bruit, notions, decider, parGestes: true, premiereTrame: true });
  const fin = (lieu.fin ?? 0) + 60;
  evenements(P);
  for (let tic = 0; tic < fin; tic++) {
    const e = etatPartie(P);
    if (e.etat !== 'enCours' && !e.pioche) break;
    avancerPartie(P, 1);
    for (const ev of evenements(P)) if (ev.type === 'lieuGagne' && ticGagne === null) ticGagne = ev.tic;
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer);
      compterRefus(vue, refus); vus = vue.objectifActe[OA_VUS]; reliees = vue.objectifActe[OA_RELIEES];
      // la première calcite vue (champ 7, nature 1 au champ 64)
      for (let r = 0; calcite === null && r < GI_LIGNES; r++) { const g = vue.gisements[r * GI_LARGEUR + GI_NUMERO]; if (g !== VIDE && g >= 0 && vue.gisementsJ4[g * GJ_LARGEUR + GJ_NATURE] === 1) calcite = { tic: vue.tic, gisement: g }; }
      controle.trame(vue); automate.trame(vue);
      rendreTrame(P, pris.buffer);
    }
    if (etatPartie(P).pioche && pioche !== null) break;
  }
  const issue = etatPartie(P), b = automate.bilan(), g = goal(mondeDe(P), 1);
  const r = { lieu: 'noir', graine, gagne: issue.etat === 'gagne' || ticGagne !== null, ticGagne,
    issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null }, avancement: g.avancement ?? null, vus, reliees, calcite, premiereDecision,
    soumises, commandes, jouees: b.jouees, decidees: b.decidees, manques: b.manques.length, directes: journal(P).length - parControle, refus,
    temps: Math.round(performance.now() - t0) };
  r.manquements = seuilsPartie(r);
  return r;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const i = process.argv.indexOf('--graines'), [a, z] = i > 0 ? process.argv[i + 1].split('-').map(Number) : [1, 10];
  console.log(JSON.stringify({ entete: { outil: 'tools/sondes/noir-ecran-l115.mjs', lieu: 'noir', porte: 'etatPorteType(3)', bruit: 12, ecran: '823 × 707', note: 'temps en ms, sous charge' } }));
  for (let g = a; g <= (z ?? a); g++) console.log(JSON.stringify(partieEcranNoir({ graine: g })));
}
