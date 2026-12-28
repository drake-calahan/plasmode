// Lot P0, décision 6 ; tâche T1, décision 58 (voie a) : la seule différence d'empreinte du retrait de plafondActeI est la
// clé. Sur la copie du dépôt donnée en argument :
// - J2-38 (Scripté, graines 1 à 10, quatre lieux de l'acte I) : pour chaque partie, tic de victoire, issue, et toutes les
//   60 tics l'empreinte complète (empreinteMonde), l'empreinte sans les paramètres des organismes (org.P remplacé par {}
//   le temps du calcul) et l'empreinte sans la seule clé plafondActeI (org.P privé de cette clé le temps du calcul) ;
// - un journal enregistré (format de tools/journaux-j2.mjs : un lieu, ou une campagne `lieux: [...]` ; ou le journal du J1
//   tests/donnees/j1-01-g1.json, une empreinte par minute) : chaque bloc rejoué par creerPartie(lieu, { graine, porte,
//   journal }), et à la cadence du fichier les mêmes trois empreintes, puis celles de la partie finie.
// La preuve : l'empreinte sans la clé, relevée sur la copie d'avant, est l'empreinte complète relevée sur la copie d'après,
// à chaque point (--comparer, --comparer-journal) ; --refiger écrit dans un journal enregistré les empreintes complètes
// relevées sur la copie d'après, sans toucher au reste du fichier (journal, issue, porté) ; --lignes rejoue des parties
// de l'arène du J2 (lignes des batteries) et rend les trois empreintes de la partie finie.
// Usage : node tools/plafond-empreintes.mjs <racine> > sortie.jsonl
//         node tools/plafond-empreintes.mjs --comparer <avant.jsonl> <apres.jsonl>
//         node tools/plafond-empreintes.mjs --journal <racine> <fichier.json> > releve.json
//         node tools/plafond-empreintes.mjs --comparer-journal <avant.json> <apres.json>
//         node tools/plafond-empreintes.mjs --refiger <apres.json> <fichier.json>
//         node tools/plafond-empreintes.mjs --lignes <racine> <critere:lieu:automate:graine>…   (parties de l'arène du J2)
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { sansS1 } from './moteurs/lieux-s1.js';

/** La clé que la décision 58 retire de org.P. */
export const CLE = 'plafondActeI';

const lireJsonl = f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const lireJson = f => JSON.parse(readFileSync(f, 'utf8'));

/** Compare deux relevés du Scripté (avant, après) : parties gagnées, tics, empreintes. */
export function comparer(a, b) {
  let gagnees = 0, ticsEgaux = 0, sansEgales = 0, points = 0, completesEgales = 0, sansCleEgaux = 0, finsSansCle = 0;
  a.forEach((x, i) => {
    const y = b[i];
    if (x.issue === 'gagne' && y.issue === 'gagne') gagnees++;
    if (x.ticGagne === y.ticGagne) ticsEgaux++;
    if (JSON.stringify(x.sans) === JSON.stringify(y.sans) && x.finSans === y.finSans) sansEgales++;
    points += x.complete.length;
    x.complete.forEach((c, k) => { if (c === y.complete[k]) completesEgales++; });
    if (x.sansCle) x.sansCle.forEach((c, k) => { if (c === y.complete[k]) sansCleEgaux++; });
    if (x.finSansCle !== undefined && x.finSansCle === y.finComplete) finsSansCle++;
  });
  return { parties: a.length, gagneesDesDeuxCotes: gagnees, ticsEgaux, empreintesSansPEgales: sansEgales, points, pointsEmpreinteCompleteEgale: completesEgales, pointsSansCleAvantEgauxCompletApres: sansCleEgaux, finsSansCleAvantEgalesCompletApres: finsSansCle };
}

/** Compare deux relevés d'un journal (avant, après) : la seule différence est-elle la clé ? */
export function comparerJournal(a, b) {
  const r = { fichier: a.fichier, blocs: a.blocs.length, points: 0, completesEgales: 0, sansCleAvantEgauxCompletApres: 0, sansPEgales: 0, finsSansCle: 0, enregistreesAvantEgales: 0 };
  a.blocs.forEach((x, i) => {
    const y = b.blocs[i];
    r.points += x.complete.length;
    x.complete.forEach((c, k) => { if (c === y.complete[k]) r.completesEgales++; if (x.sansCle[k] === y.complete[k]) r.sansCleAvantEgauxCompletApres++; if (x.sans[k] === y.sans[k]) r.sansPEgales++; if (x.enregistrees && x.enregistrees[k] === c) r.enregistreesAvantEgales++; });
    if (x.finSansCle === y.finComplete) r.finsSansCle++;
  });
  r.seuleDifferenceLaCle = r.sansCleAvantEgauxCompletApres === r.points && r.sansPEgales === r.points && r.finsSansCle === r.blocs;
  return r;
}

/** Écrit dans le journal `d` (objet) les empreintes complètes du relevé `apres` ; rend [{ bloc, ancienne, nouvelle }] (premières et fins). */
export function refiger(d, apres) {
  const blocs = Array.isArray(d.lieux) ? d.lieux : [d], cites = [];
  if (blocs.length !== apres.blocs.length) throw new Error(`refiger : ${blocs.length} blocs pour ${apres.blocs.length} relevés`);
  blocs.forEach((b, i) => {
    const r = apres.blocs[i];
    if (b.empreintes.length !== r.complete.length) throw new Error(`refiger : bloc ${i}, ${b.empreintes.length} empreintes pour ${r.complete.length}`);
    cites.push({ bloc: i, lieu: b.lieu, premiere: [b.empreintes[0], r.complete[0]], derniere: [b.empreintes[b.empreintes.length - 1], r.complete[r.complete.length - 1]], fin: b.empreinteFin === undefined ? null : [b.empreinteFin, r.finComplete] });
    b.empreintes = r.complete.slice();
    if (b.empreinteFin !== undefined) b.empreinteFin = r.finComplete;
  });
  return cites;
}

async function modules(racine) {
  const imp = p => import(pathToFileURL(`${racine}/${p}`).href);
  const { empreinteMonde } = await imp('src/logique/monde.js');
  const partie = await imp('src/jeu/partie.js');
  return { empreinteMonde, partie, imp };
}

// les trois empreintes d'un monde : complète, sans org.P, sans la clé
function trois(empreinteMonde, monde) {
  const os = monde.organismes, gardes = os.map(o => o && o.P);
  const avec = f => { for (let id = 1; id < os.length; id++) os[id].P = f(gardes[id]); try { return empreinteMonde(monde); } finally { for (let id = 1; id < os.length; id++) os[id].P = gardes[id]; } };
  return { complete: empreinteMonde(monde), sans: avec(() => ({})), sansCle: avec(P => { const Q = { ...P }; delete Q[CLE]; return Q; }) };
}

/** Rejoue le journal `fichier` sur la copie `racine` ; rend { fichier, blocs: [{ lieu, graine, pas, complete, sans, sansCle, enregistrees, finComplete, finSansCle }] }. */
export async function releverJournal(racine, fichier) {
  const { empreinteMonde, partie } = await modules(racine);
  const { creerPartie, avancerPartie, mondeDe } = partie;
  const d = lireJson(fichier), blocs = Array.isArray(d.lieux) ? d.lieux : [d], sortie = [];
  for (const b of blocs) {
    const lieu = sansS1(lireJson(`${racine}/src/logique/lieux/${b.lieu}.json`));   // (journaux enregistrés avant le sprint S1)
    const j1 = b.pas === undefined, pas = j1 ? 600 : b.pas;   // le journal du J1 : une empreinte par minute, au-delà de l'issue
    const P = creerPartie(lieu, { graine: b.graine, porte: b.porte ?? undefined, journal: b.journal });
    const r = { lieu: b.lieu, graine: b.graine, pas, complete: [], sans: [], sansCle: [], enregistrees: b.empreintes.slice() };
    for (let t = 0; t < b.duree; t++) {
      avancerPartie(P, 1, j1 ? { auDela: true } : undefined);
      if (t % pas === pas - 1) { const e = trois(empreinteMonde, mondeDe(P)); r.complete.push(e.complete); r.sans.push(e.sans); r.sansCle.push(e.sansCle); }
    }
    if (!j1) avancerPartie(P, 1);   // la partie finie : le choix de la pioche inscrit au journal se rejoue
    const f = trois(empreinteMonde, mondeDe(P));
    r.finComplete = f.complete; r.finSansCle = f.sansCle;
    sortie.push(r);
  }
  return { fichier, blocs: sortie };
}

/**
 * Rejoue sur la copie `racine` des parties de l'arène du J2 (jouerLieu de tools/arene-j2.mjs, la partie d'une ligne des
 * batteries) : `cas` = [{ critere, lieu, automate, graine }] ; rend une ligne par cas, avec les trois empreintes de la
 * partie finie (l'empreinte d'une ligne des batteries est celle de la partie finie).
 */
export async function releverLignes(racine, cas) {
  const { empreinteMonde, partie, imp } = await modules(racine);
  const { jouerLieu } = await imp('tools/arene-j2.mjs');
  return cas.map(c => {
    const { P, ticGagne } = jouerLieu({ lieu: c.lieu, graine: c.graine, automate: c.automate });
    return { ...c, ticGagne, ...trois(empreinteMonde, partie.mondeDe(P)) };
  });
}

/**
 * Joue le Scripté de chaque lieu de SCRIPTES (tools/automates/scriptes.mjs : les quatre lieux de l'acte I, et le Dédale
 * depuis le lot L2, tâche 2), graines 1 à 10, sur la copie `racine` ; écrit une ligne JSON par partie.
 */
export async function releverScriptes(racine, { graines = 10, ecrire = l => console.log(l) } = {}) {
  const { empreinteMonde, partie, imp } = await modules(racine);
  const { jouerScripte, SCRIPTES } = await imp('tools/automates/scriptes.mjs');
  for (const nom of SCRIPTES) for (let graine = 1; graine <= graines; graine++) {
    const complete = [], sans = [], sansCle = [];
    const r = jouerScripte(nom, { graine, suivre: (P, ev, t) => { if (t % 60 === 59) { const e = trois(empreinteMonde, partie.mondeDe(P)); complete.push(e.complete); sans.push(e.sans); sansCle.push(e.sansCle); } } });
    const f = trois(empreinteMonde, r.monde);
    ecrire(JSON.stringify({ lieu: nom, graine, ticGagne: r.ticGagne, issue: r.issue.etat, ticFin: r.monde.tic, complete, sans, sansCle, finComplete: f.complete, finSans: f.sans, finSansCle: f.sansCle }));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, a, b] = process.argv.slice(2);
  if (mode === '--comparer') console.log(JSON.stringify(comparer(lireJsonl(a), lireJsonl(b))));
  else if (mode === '--comparer-journal') {
    const r = comparerJournal(lireJson(a), lireJson(b));
    console.log(JSON.stringify(r));
    process.exitCode = r.seuleDifferenceLaCle ? 0 : 1;
  } else if (mode === '--journal') console.log(JSON.stringify(await releverJournal(a, b)));
  else if (mode === '--lignes') {   // --lignes <racine> <critere:lieu:automate:graine>…
    const cas = process.argv.slice(4).map(x => { const [critere, lieu, automate, graine] = x.split(':'); return { critere, lieu, automate, graine: +graine }; });
    for (const l of await releverLignes(a, cas)) console.log(JSON.stringify(l));
  }
  else if (mode === '--refiger') {
    const d = lireJson(b), cites = refiger(d, lireJson(a)), brut = readFileSync(b, 'utf8');
    const retrait = /^\{\n( +)/.exec(brut)?.[1].length;   // la mise en forme du fichier gardée (j1-01-g1 : retrait de 1)
    writeFileSync(b, JSON.stringify(d, null, retrait) + (brut.endsWith('\n') ? '\n' : ''));
    console.log(JSON.stringify({ fichier: b, cites }));
  } else if (mode && !mode.startsWith('--')) await releverScriptes(mode);
  else { console.error('usage : voir l\'en-tête de tools/plafond-empreintes.mjs'); process.exitCode = 2; }
}
