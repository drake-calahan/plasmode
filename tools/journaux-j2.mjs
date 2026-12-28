// PLASMODE v2 — enregistrement des journaux du J2 (cahier du jalon 2, J2-45 ; § 7.7, tâche 5 du lot L).
//
//   nice -n 19 node tools/journaux-j2.mjs --lieu detour|contact|lampe --graine n [--sortie f.json]
//   nice -n 19 node tools/journaux-j2.mjs --campagne --graine n [--sortie f.json]
//
// Un lieu est joué par son Scripté (tools/automates/scriptes.mjs, options par défaut) jusqu'à son issue, la pioche de fin
// comprise, ou 7 200 tics. Le fichier (tests/donnees/j2-<lieu>-g<n>.json) porte :
//   { critere : 'J2-45', lieu, automate : 'scripte', options, graine, porte, duree, pas, journal, empreintes,
//     empreinteFin, issue, ticGagne, matiere : { ecartMax } }
// - `duree` : les tics joués ; `pas` : 10 (une empreinte par seconde, la cadence de J2-45), `empreintes[j]` l'empreinte
//   après le tic 10·(j + 1) − 1 ; `empreinteFin` : celle de la partie finie, après le choix de la pioche ;
// - `matiere.ecartMax` : le plus grand |matiere(k) − matiere₀(k)| / max(1, |matiere₀(k)|) relevé à chaque seconde, pour
//   chaque nutriment (seuil 1e-12, vérifié avant l'écriture).
// Une campagne (j2-campagne-g<n>.json) joue Éveil puis Le détour, Premier contact et La lampe par leurs Scriptés
// (campagne.js : graine du lieu graineDuLieu(graine, rang), état porté du lieu gagné), et s'arrête à la première défaite :
//   { critere : 'J2-45', campagne : graine, lieux : [ le bloc d'un lieu, comme ci-dessus, sans critere ], rang, essais }.
// Le rejeu (tests/journaux-j2.test.mjs) recrée chaque partie avec creerPartie(lieu, { graine, porte, journal }).
import { writeFileSync } from 'node:fs';
import { jouerScripte, lireLieu } from './automates/scriptes.mjs';
import { sansS1 } from './moteurs/lieux-s1.js';
import { empreintePartie, mondeDe, porteePartie } from '../src/jeu/partie.js';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { matiere } from '../src/logique/monde.js';

/** La cadence des empreintes (tics) : une par seconde. */
export const PAS = 10;
/** La durée la plus longue d'un lieu (tics). */
export const DUREE = 7200;
/** L'écart de matière toléré, relatif. */
export const SEUIL_MATIERE = 1e-12;

// une copie JSON simple de l'état porté (null à Éveil)
const copiePorte = p => (p === null ? null : JSON.parse(JSON.stringify(p)));

/** Joue le lieu `nom` à la graine `graine` (état porté `porte`, null hors campagne) ; rend son bloc (voir l'en-tête). */
export function enregistrerLieu(nom, graine, { porte = null, options = {} } = {}) {
  const empreintes = [];
  let m0 = null, ecartMax = 0, joues = 0;
  const suivre = (P, ev, t) => {
    const m = mondeDe(P);
    if (m0 === null) m0 = Array.from(m.brule, (_, k) => matiere(m, k));
    joues = t + 1;
    if (t % PAS === PAS - 1) {
      empreintes.push(empreintePartie(P));
      for (let k = 0; k < m0.length; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(m, k) - m0[k]) / Math.max(1, Math.abs(m0[k])));
    }
  };
  // (les journaux du J2 : les données du lieu sans celles du sprint S1, comme au rejeu)
  const r = jouerScripte(nom, { graine, source: sansS1(lireLieu(nom)), duree: DUREE, options, suivre, porte: porte ?? undefined });
  if (!(ecartMax <= SEUIL_MATIERE)) throw new Error(`journaux : ${nom}, graine ${graine} : écart de matière ${ecartMax}`);
  const bloc = {
    lieu: nom, automate: 'scripte', options, graine, porte: copiePorte(porte), duree: joues, pas: PAS,
    journal: r.journal, empreintes, empreinteFin: empreintePartie(r.P), issue: r.issue, ticGagne: r.ticGagne, matiere: { ecartMax },
  };
  return { bloc, P: r.P };
}

/** Le fichier d'un lieu hors campagne. */
export function journalLieu(nom, graine) {
  return { critere: 'J2-45', ...enregistrerLieu(nom, graine).bloc };
}

/** Le fichier d'une campagne de graine `graine`, d'Éveil à La lampe, arrêtée à la première défaite. */
export function journalCampagne(graine) {
  const lieux = {};
  for (const n of LIEUX_ACTE_I) lieux[n] = sansS1(lireLieu(n));
  const c = creerCampagne({ graine, lieux }), blocs = [];
  while (c.rang < LIEUX_ACTE_I.length) {
    const nom = LIEUX_ACTE_I[c.rang], g = graineDuLieu(graine, c.rang);
    const { bloc, P } = enregistrerLieu(nom, g, { porte: c.porte });
    bloc.rang = c.rang;
    blocs.push(bloc);
    if (bloc.issue.etat !== 'gagne') { if (bloc.issue.etat === 'perdu') finirLieu(c, P); break; }
    finirLieu(c, P);
    bloc.porteApres = copiePorte(porteePartie(P));
  }
  return { critere: 'J2-45', campagne: graine, lieux: blocs, rang: c.rang, essais: c.essais };
}

function lireArgs(argv) {
  const o = { lieu: null, campagne: false, graine: 1, sortie: null };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--lieu') o.lieu = argv[++a];
    else if (v === '--campagne') o.campagne = true;
    else if (v === '--graine') o.graine = Number(argv[++a]);
    else if (v === '--sortie') o.sortie = argv[++a];
    else throw new RangeError(`journaux : argument inconnu « ${v} »`);
  }
  if (o.campagne === (o.lieu !== null)) throw new RangeError('journaux : --lieu nom ou --campagne, l\'un des deux');
  return o;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const o = lireArgs(process.argv.slice(2)), t0 = performance.now();
  const d = o.campagne ? journalCampagne(o.graine) : journalLieu(o.lieu, o.graine);
  const texte = JSON.stringify(d) + '\n';
  if (o.sortie) writeFileSync(o.sortie, texte);
  const blocs = o.campagne ? d.lieux : [d];
  for (const b of blocs) {
    console.log(`${b.lieu} graine ${b.graine} : ${b.issue.etat} (${b.issue.cause ?? '-'}) au tic ${b.issue.tic}, lieuGagne ${b.ticGagne}, ${b.duree} tics, ${b.journal.length} commandes, matière ${b.matiere.ecartMax.toExponential(2)}`);
  }
  console.log(`${o.sortie ?? '(sans fichier)'} : ${texte.length} octets, ${((performance.now() - t0) / 1000).toFixed(1)} s sous charge`);
}
