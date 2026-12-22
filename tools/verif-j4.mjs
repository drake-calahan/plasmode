// PLASMODE v2 — le pilotage du J4 (cahier du J4, § 3.1, § 3.2, § 3.4, § 7.1 et § 7.3 ; J4-72 (a), (b), (d), (f) ;
// J4-16 (e) ; lot K4).
//
//   node tools/verif-j4.mjs --taches [--final] [--base 61ab479]   J4-72 (a), (b) : l'historique de j4 contre
//                                       docs/v2/j4/taches.md ; les commits venus de j3 par une fusion inscrite à FUSIONS_J3
//                                       (fusion^1..fusion^2) ne sont pas lus, la fusion est excusée sous « fusion » avec sa
//                                       décision ; une fusion non inscrite est relevée (code 1)
//   node tools/verif-j4.mjs --codes     J4-16 (e), J4-72 (f) : les codes de src/logique/trame-format.js contre les plages du
//                                       § 3.2 et les numéros du § 3.4 (aucun double, chaque code dans sa plage, la base de
//                                       61ab479 inchangée) ; code 1 sur un refus
//   node tools/verif-j4.mjs --batteries <plan.json|->   J4-72 (d) : aucun lieu non livré (docs/v2/j4/livraisons.json)
//                                       en batterie, hors la ligne B6 de sa tranche (J4-54, plan.lot = la tranche) ; code 1
//   node tools/verif-j4.mjs --matrice <plan.json>       la matrice de la poussée (une ligne JSON)
//   node tools/verif-j4.mjs --branche <base>            la branche de batteries n'ajoute que batteries/plan.json
//   node tools/verif-j4.mjs --livraisons                le registre des livraisons se tient (ordre des tranches, commit,
//                                       date, relecture neuve J4-69)
//   node tools/verif-j4.mjs --registre [--cahier <cahier du J4>]  le registre des critères contre la liste du cahier
//   node tools/verif-j4.mjs --cahier <cahier du J4> --liste       la liste des critères du cahier (tests/donnees/…tsv)
//   node tools/verif-j4.mjs --criteres-md                réécrit docs/v2/j4/criteres.md depuis docs/v2/j4/criteres.json
//
// Ce qui se lit tel quel vient de tools/verif-j3.mjs (§ 3.1) : matrice, verifierBranche, fichiersDepuis, lireCommits,
// lireTaches, sansBranchesExterieures, verifierTaches, registreMd, ETATS. Ce qui y porte en dur les lieux ou les
// identifiants du J3 a son pendant ici : lirePlanJ4 (lirePlan n'accepte que J1 à J3 et les lieux du J3), verifierPlanJ4
// (le J4 n'a pas de critère de livraison par lieu : un lieu est livré quand il est inscrit au registre des livraisons,
// § 4.1 et § 7.1), criteresDuCahierJ4 (titres « #### J4-nn Titre »), verifierRegistreJ4 (identifiants J4-nn) et
// registreMdJ4 (le titre de la table).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { idCase, TRANCHE, OUTILS } from './tranche-ci.mjs';
import {
  matrice, verifierBranche, fichiersDepuis, lireCommits, lireTaches, sansBranchesExterieures, verifierTaches, registreMd,
  ETATS, CASES_MAX,
} from './verif-j3.mjs';

export { matrice, verifierBranche, fichiersDepuis, lireCommits, lireTaches, sansBranchesExterieures, verifierTaches, registreMd, ETATS };

const RACINE = fileURLToPath(new URL('..', import.meta.url));

/** La tête de v2 dont part j4 (§ 3.1). */
export const BASE_J4 = '61ab479';
/** Le registre des lieux livrés du J4 (§ 4.1, § 7.1). */
export const FICHIER_LIVRAISONS_J4 = 'docs/v2/j4/livraisons.json';

const lieu = (nom, rang, acte, criteres) => Object.freeze({
  lieu: nom, rang, numero: rang + 1, acte, tranche: `L${rang + 1}`, criteres: Object.freeze(criteres),
  commande: `node tools/verif-lieux-j4.mjs --lieu ${nom}`,
});
/**
 * Les sept lieux des actes III et IV, dans l'ordre des tranches (§ 2.1, § 7.3) : rang de campagne 10 à 16, numéro de
 * lieu 11 à 17, tranche L11 à L17 ; les critères de lieu (J4-44 à J4-46 données et règles, J4-47 à J4-53 Scripté et parade,
 * J4-54 contournements) et la commande de l'outil du lieu (écrit à la tranche, § 3.5.4).
 */
export const LIEUX_J4 = Object.freeze([
  lieu('noir', 10, 3, ['J4-44', 'J4-45', 'J4-46', 'J4-47', 'J4-54']),
  lieu('leviathan', 11, 3, ['J4-44', 'J4-45', 'J4-46', 'J4-48', 'J4-54']),
  lieu('grandbac', 12, 3, ['J4-44', 'J4-45', 'J4-46', 'J4-49', 'J4-54']),
  lieu('couvercle', 13, 3, ['J4-44', 'J4-45', 'J4-46', 'J4-50', 'J4-54']),
  lieu('siphon', 14, 4, ['J4-44', 'J4-45', 'J4-46', 'J4-51', 'J4-54']),
  lieu('reserve', 15, 4, ['J4-44', 'J4-45', 'J4-46', 'J4-52', 'J4-54']),
  lieu('murs', 16, 4, ['J4-44', 'J4-45', 'J4-46', 'J4-53', 'J4-54']),
]);
const DE_LIEU = Object.fromEntries(LIEUX_J4.map(l => [l.lieu, l]));

/**
 * Les fusions de j3 dans j4 (§ 3.1 : F-1 à F-5, § 7.3), chacune { commit, tache : 'F-n', decision, raison }, inscrites par
 * le directeur à chaque fusion (forme de FUSIONS_EXTERIEURES, décision 143 du J3) : leurs commits fusion^1..fusion^2 ne
 * sont pas lus par --taches (ils sont tenus par le registre de j3), la fusion est excusée sous « fusion ». Vide au lot K4.
 */
export const FUSIONS_J3 = Object.freeze([]);
/** Les exceptions de J4-72 (a) hors fusions (forme de EXCEPTIONS_TACHES du J3, décision 69 f) : aucune au lot K4. */
export const EXCEPTIONS_TACHES_J4 = Object.freeze([]);

const HEX = /^[0-9a-f]{7,40}$/;
/** J4-72 (b) : chaque fusion inscrite a un commit, sa tâche F-n au registre des tâches et sa décision ; la liste des manques. */
export function verifierFusionsJ3(fusions, taches) {
  const sortie = [], vus = new Set();
  for (const f of fusions) {
    const c = String(f.commit ?? '');
    if (!HEX.test(c)) { sortie.push(`${c} : commit (7 à 40 chiffres hexadécimaux)`); continue; }
    if (vus.has(c)) { sortie.push(`${c} : deux fois dans FUSIONS_J3`); continue; }
    vus.add(c);
    if (!/^F-\d+$/.test(f.tache ?? '')) { sortie.push(`${c} : la tâche d'une fusion est F-n (${f.tache})`); continue; }
    if (typeof f.decision !== 'string' || !f.decision.trim()) { sortie.push(`${c} : décision manquante`); continue; }
    if (!taches.some(t => t.genre === 'tâche' && t.codes.includes(f.tache))) sortie.push(`${c} : tâche ${f.tache} absente du registre des tâches`);
  }
  return sortie;
}

/** Les commits de j4 depuis `base`, sans ceux des branches fusionnées par une entrée de `fusions` (fusion^1..fusion^2). */
export function lireCommitsJ4({ base = BASE_J4, tete = 'HEAD', depot = RACINE, fusions = FUSIONS_J3 } = {}) {
  return sansBranchesExterieures(lireCommits({ base, tete, depot }), { fusions, depot });
}

/** J4-72 (a) : verifierTaches du J3, avec les fusions de j3 inscrites excusées sous « fusion », et leur décision. */
export function verifierTachesJ4(taches, commits, { final = false, fusions = FUSIONS_J3, exceptions = EXCEPTIONS_TACHES_J4 } = {}) {
  const deFusions = fusions.map(f => ({ commit: String(f.commit).slice(0, 7), regle: 'fusion', raison: f.raison ?? `fusion de j3 (${f.tache})`, decision: f.decision }));
  return verifierTaches(taches, commits, { final, exceptions: [...exceptions, ...deFusions] });
}

// ------------------------------------------------------------------------------------------- les codes (§ 3.2, § 3.4)

/** Les plages du § 3.2 (Choix A-1) : [premier, dernier], bornes comprises ; `j4` la réserve du J4, `j3` celle de j3. */
export const PLAGES_J4 = Object.freeze({
  CHAMPS: Object.freeze({ j4: [[60, 89]], j3: [[47, 59]] }),
  EVENEMENTS: Object.freeze({ j4: [[80, 119]], j3: [[56, 57], [60, 79]] }),
  RAISONS: Object.freeze({ j4: [[60, 89]], j3: [[33, 59]] }),
  COMMANDES: Object.freeze({ j4: [[40, 59]], j3: [[19, 39]] }),
  GENRES_INTENTION: Object.freeze({ j4: [[20, 29]], j3: [[12, 19]] }),
  OBJECTIFS: Object.freeze({ j4: [[20, 29]], j3: [[13, 19]] }),
  GENRES_ANNONCE: Object.freeze({ j4: [[10, 19]], j3: [[5, 9]] }),
  CAUSES_HUMEUR: Object.freeze({ j4: [[20, 29]], j3: [[10, 19]] }),
  CAUSES_PERTE: Object.freeze({ j4: [[20, 29]], j3: [[10, 19]] }),
  VOCATIONS_SITE: Object.freeze({ j4: [[7, 13]], j3: [] }),
});
const dans = (plages, c) => plages.some(([a, b]) => c >= a && c <= b);

/** Les codes du § 3.4 posés dans trame-format.js au lot K4. */
export const CODES_J4 = Object.freeze({
  RAISONS: Object.freeze({ chasse: 60, kysteTaille: 61, kysteVapeur: 62, cibleLoin: 63, nonRetour: 64, filePleine: 65, reflexesPleins: 66, pasDeGanglion: 67, victoireFigee: 79 }),
  EVENEMENTS: Object.freeze({
    kysteForme: 80, kysteSorti: 81, kysteJet: 82, sporeLachee: 83, sporeGerme: 84, sporePerdue: 85, sporeManquee: 86, chasseAnnoncee: 87,
    chasseDebut: 88, chasseFin: 89, exportPouls: 90, glucoseBrule: 91, carcasseEntamee: 92, reflexeDeclenche: 93, reflexeEcrit: 94,
    reflexeEfface: 95, arrivee: 96, oeilRevele: 100, entailleBlindage: 101, siegeDigere: 102, trocEntreRivales: 103, tributEntreRivales: 104,
    pacteEntreRivales: 105, pacteEntreRivalesRompu: 106, verdictTenu: 107, heritageApplique: 108, victoireChoisie: 110, glucoseAnnonce: 111,
    glucoseArrive: 112, jetMesure: 113, reservoirPerdu: 114, reprise: 115, javel: 116, chaleur: 117, anneauTenu: 118,
  }),
  COMMANDES: Object.freeze({ enkyster: 40, sortirKyste: 41, semer: 42, reflexe: 44, effacerReflexe: 45, choisirVictoire: 52 }),
  GENRES_ANNONCE: Object.freeze({ vapeur: 10, chasse: 11, glucose: 12, javel: 13, chaleur: 14 }),
  OBJECTIFS: Object.freeze({ revele: 20, affamer: 21, choix: 22, domination: 23, concorde: 24, gardee: 25, reservoirs: 26, export: 27, anneau: 28, verdict: 29 }),
  GENRES_INTENTION: Object.freeze({ morsureSiege: 20, acteEntreRivales: 21 }),
  CAUSES_HUMEUR: Object.freeze({ siege: 20, glande: 21 }),
});
/**
 * Les codes du § 3.4 qui viennent avec leur lot : les vocations 7 à 13. VOCATIONS_SITE vit dans
 * src/logique/organes/sites-organe.js (trame-format.js la réexporte, et tests/trame-acte2-i3.test.mjs la tient égale à la
 * table de l'acte II) ; l'événement siteMur passe à la base 16 au lot L11 (décision ouverte 2). Chaque vocation entre avec
 * l'organe qu'elle voue.
 */
export const CODES_J4_A_VENIR = Object.freeze({
  VOCATIONS_SITE: Object.freeze({
    oeil: Object.freeze({ code: 7, lot: 'L11' }), blindage: Object.freeze({ code: 8, lot: 'L12' }), siege: Object.freeze({ code: 9, lot: 'L12' }),
    glande: Object.freeze({ code: 10, lot: 'L13' }), sporange: Object.freeze({ code: 11, lot: 'L13' }),
    ganglion: Object.freeze({ code: 12, lot: 'L15' }), nerf: Object.freeze({ code: 13, lot: 'L16' }),
  }),
});
/** Les champs du J4 (§ 3.3), par numéro. */
export const CHAMPS_J4 = Object.freeze({
  60: 'cellulesM', 61: 'marquesJ4', 62: 'spores', 63: 'economieJ4', 64: 'gisementsJ4', 65: 'signal', 66: 'enRoute', 67: 'reflexes',
  68: 'phaseRelais', 69: 'humeursPaires', 70: 'verdict', 71: 'organesGuerre', 72: 'entreRivales', 73: 'lieuJ4', 74: 'reservoirs', 75: 'glucoseLieu',
});

/** Les tables de src/logique/trame-format.js à 61ab479 (relues dans l'historique par tests/j4-plages.test.mjs). */
export const BASE_CODES_J4 = Object.freeze({
  EVENEMENTS: Object.freeze({ gisementRevele: 1, gisementAtteint: 2, gisementEpuise: 3, intentionAtteinte: 4, coupe: 5, delie: 6, coeurAffame: 7,
    coeurDeplace: 8, coeurRepu: 9, coeurProvisoire: 10, coeurFondu: 11, coeurPerdu: 12, organismeMort: 13, refus: 14, structure: 15, debordement: 16,
    objectifAtteint: 17, floconTenu: 18, premierTronc: 19, lieuGagne: 20, lieuPerdu: 21, coeurAMerci: 22, sortAnnonce: 23, annonce: 24,
    intervention: 25, marque: 26, piocheOuverte: 27, telegraphe: 28, poussee: 29, retracte: 30, entaille: 31, expression: 32, humeur: 33,
    devore: 34, epargne: 35, contactNoue: 36, merciLeve: 37, coeurSuccede: 59, lysat: 39, typeEnAttente: 38, siteNe: 50, siteMur: 51, voeu: 52,
    organeActif: 53, organeEtiole: 54, sphincter: 55, mortPhage: 49, frontCommun: 48, trocPropose: 42, troc: 43, tribut: 44, pacte: 45,
    pacteRompu: 46, fusion: 47, raidAnnonce: 40, raidFini: 41, piochePassee: 58 }),
  RAISONS: Object.freeze({ notionFermee: 1, aucunJeton: 2, coeur: 3, commandeInconnue: 4, invalide: 5, verrou: 6, epingleInconnue: 7,
    organismeInconnu: 8, organismeMort: 9, horsDePortee: 10, horsTerritoire: 11, lieuGagne: 12, exclu: 13, pasAMerci: 14, dejaEpargnee: 15,
    structureInconnue: 16, tresorVide: 17, cibleInvalide: 18, pasDePioche: 19, expressionEnAttente: 20, greffeExclue: 29, alleleNonAcquis: 30,
    sitePasMur: 31, yChange: 21, trocRefuse: 22, pasDeContact: 23, humeurInsuffisante: 24, pasDeProposition: 25, tresorInsuffisant: 32,
    pacteEnCours: 28, fusionImpossible: 26, fusionDejaFaite: 27 }),
  COMMANDES: Object.freeze({ appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, autre: 7, rendre: 8, pousser: 9,
    mordre: 10, traiter: 11, exprimer: 12, pioche: 13, retenue: 14, accepter: 15, vouer: 16, fermer: 17, ouvrir: 18 }),
  GENRES_INTENTION: Object.freeze({ appelGisement: 1, appelEtendue: 2, appelFlair: 3, morsure: 4, poussee: 5, coupeEtrangere: 6, sort: 7,
    retracter: 8, cran: 9, raid: 10, trocPropose: 11 }),
  OBJECTIFS: Object.freeze({ flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5, stock: 7, rive: 8, sain: 9, poles: 10, sortie: 11, revenu: 12 }),
  GENRES_ANNONCE: Object.freeze({ prelevement: 1, lampe: 2, sel: 3, antibiotique: 4 }),
  CAUSES_HUMEUR: Object.freeze({ morsure: 1, coupe: 2, chevauchement: 3, retour: 4, epargner: 5, troc: 6, tribut: 7, pacteRompu: 8 }),
  CAUSES_PERTE: Object.freeze({ finDatee: 1, plusDeCellule: 2, plusDeCoeur: 3, objectifManque: 4, stockInsuffisant: 5, colonieSousSeuil: 6,
    fievreAuCoeur: 7, coeurDepartMort: 8, revenuEffondre: 9 }),
  VOCATIONS_SITE: Object.freeze({ citerne: 1, sphincter: 2, relais: 3, bouche: 4, jardin: 5, enclos: 6 }),
  CHAMPS: Object.freeze(Array.from({ length: 46 }, (_, k) => k + 1)),
});

/** Les tables de codes d'un module de format (trame-format.js), et les numéros de ses champs (CHAMPS). */
export function tablesDe(F) {
  const sortie = {};
  for (const t of Object.keys(PLAGES_J4)) {
    if (t === 'CHAMPS') sortie.CHAMPS = F.disposition(4, 4).champs.map(c => c.numero);
    else sortie[t] = { ...F[t] };
  }
  return sortie;
}

/**
 * Les codes d'un module de format contre les plages (§ 3.2) et les numéros (§ 3.4) : { ok, refus: [{ table, nom, code,
 * regle }] }, regle valant
 *   base (un code de 61ab479 a bougé ou disparu), numero (un code du § 3.4 à un autre numéro), recouvrement (un code neuf
 *   qui n'est pas du § 3.4 dans la plage du J4), hors plage (un code neuf hors des plages du J4 et de j3), double (un
 *   numéro déjà pris dans la table : le nom de la base, puis celui du § 3.4, garde le numéro), manquant (un code du § 3.4
 *   posé au lot K4 absent) ;
 *   pour les champs (table CHAMPS) : ordre (numéros non croissants ou doublon), hors plage (au-delà de 46, hors de 47 à 59
 *   et de 60 à 89), nom (un champ de la plage du J4 qui n'est pas celui du § 3.3).
 */
export function verifierCodes(F) {
  const refus = [];
  const r = (table, nom, code, regle) => refus.push({ table, nom, code, regle });
  for (const [t, plages] of Object.entries(PLAGES_J4)) {
    if (t === 'CHAMPS') continue;
    const table = F[t] ?? {}, base = BASE_CODES_J4[t], j4 = CODES_J4[t] ?? {}, aVenir = CODES_J4_A_VENIR[t] ?? {};
    const attendu = n => (n in j4 ? j4[n] : n in aVenir ? aVenir[n].code : undefined);
    for (const [n, c] of Object.entries(base)) if (table[n] !== c) r(t, n, table[n] ?? null, 'base');
    for (const n of Object.keys(j4)) if (!(n in table)) r(t, n, j4[n], 'manquant');
    // le propriétaire d'un numéro : le nom de la base, puis celui du § 3.4, puis le premier venu
    const rangDe = n => (n in base ? 0 : attendu(n) !== undefined ? 1 : 2);
    const proprio = new Map();
    for (const [n, c] of Object.entries(table)) {
      const p = proprio.get(c);
      if (p === undefined || rangDe(n) < rangDe(p)) proprio.set(c, n);
    }
    for (const [n, c] of Object.entries(table)) {
      if (n in base) continue;
      const a = attendu(n);
      if (a !== undefined) { if (c !== a) r(t, n, c, 'numero'); }
      else if (dans(plages.j4, c)) r(t, n, c, 'recouvrement');
      else if (!dans(plages.j3, c)) r(t, n, c, 'hors plage');
      if (proprio.get(c) !== n) r(t, n, c, 'double');
    }
  }
  const champs = F.disposition(4, 4).champs;
  champs.forEach((c, k) => {
    if (k > 0 && c.numero <= champs[k - 1].numero) r('CHAMPS', c.nom, c.numero, 'ordre');
    else if (k < 46 ? c.numero !== k + 1 : !(dans(PLAGES_J4.CHAMPS.j3, c.numero) || dans(PLAGES_J4.CHAMPS.j4, c.numero))) r('CHAMPS', c.nom, c.numero, 'hors plage');
    else if (dans(PLAGES_J4.CHAMPS.j4, c.numero) && CHAMPS_J4[c.numero] !== c.nom) r('CHAMPS', c.nom, c.numero, 'nom');
  });
  return { ok: refus.length === 0, refus };
}

// ------------------------------------------------------------------------------- les livraisons (§ 4.1, § 7.1)

/** Le registre des livraisons (docs/v2/j4/livraisons.json) : { titre, source, champs, livraisons: [...] }. */
export function lireDocLivraisonsJ4() {
  const u = new URL(`../${FICHIER_LIVRAISONS_J4}`, import.meta.url);
  return JSON.parse(readFileSync(u, 'utf8'));
}
/** Les lieux livrés, dans l'ordre du registre : [{ lieu, commit, date, tache, relecture }]. */
export function lireLivraisonsJ4() {
  const doc = lireDocLivraisonsJ4();
  const manques = verifierLivraisonsJ4(doc);
  if (manques.length) throw new Error(`${FICHIER_LIVRAISONS_J4} : ${manques.join(' ; ')}`);
  return doc.livraisons.map(l => ({ ...l }));
}
/**
 * Le registre des livraisons se tient : chaque lieu est un lieu du J4, livré une fois, dans l'ordre des tranches (le lieu
 * suivant ne commence qu'après la livraison du précédent, § 4.1), avec son commit, sa date (AAAA-MM-JJ), sa tâche et sa
 * relecture neuve (J4-69). Rend la liste des manques.
 */
export function verifierLivraisonsJ4(doc) {
  if (!doc || !Array.isArray(doc.livraisons)) return ['livraisons : un tableau'];
  const sortie = [], vus = [];
  for (const l of doc.livraisons) {
    const L = DE_LIEU[l.lieu];
    if (!L) { sortie.push(`${l.lieu} : lieu inconnu de LIEUX_J4`); continue; }
    if (vus.includes(l.lieu)) { sortie.push(`${l.lieu} : livré deux fois`); continue; }
    const avant = LIEUX_J4[vus.length];
    if (avant.lieu !== l.lieu) sortie.push(`${l.lieu} : livré avant ${avant.lieu} (l'ordre des tranches, § 7.1)`);
    vus.push(l.lieu);
    if (!HEX.test(String(l.commit ?? ''))) sortie.push(`${l.lieu} : commit (7 à 40 chiffres hexadécimaux)`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(l.date ?? ''))) sortie.push(`${l.lieu} : date (AAAA-MM-JJ)`);
    if (typeof l.tache !== 'string' || !l.tache.trim()) sortie.push(`${l.lieu} : tâche de livraison non nommée`);
    if (typeof l.relecture !== 'string' || !l.relecture.trim()) sortie.push(`${l.lieu} : relecture neuve (J4-69) non nommée`);
  }
  return sortie;
}

// ------------------------------------------------------------------------------------------- le plan (J4-72 d)

/**
 * Lit et valide un plan de batteries du J4 (forme de celui du J3, partie 5 § 7.2 du J3 ; § 2.7 du J4) : { lot, poussee?,
 * cases: [{ critere, lieu, automate?, variante?, outil?, graines: [a, b], poussee? }] } ; les critères du J4 (J4-nn) ou du
 * J1 au J3 rejoués, les lieux du J4, une case d'au plus 25 graines, au plus 250 cases par poussée.
 */
export function lirePlanJ4(texte) {
  const p = JSON.parse(texte);
  if (!p || typeof p.lot !== 'string' || !p.lot) throw new Error('plan : il faut un lot (« lot »)');
  if (!Array.isArray(p.cases) || !p.cases.length) throw new Error('plan : aucune case');
  const poussee = p.poussee ?? 1, vues = new Set();
  for (const c of p.cases) {
    if (typeof c.critere !== 'string' || !/^J[1-4]-[0-9]{1,3}[a-z]?$/.test(c.critere)) throw new Error(`plan : critère ${JSON.stringify(c.critere)} (attendu J4-n, ou J1-n à J3-n)`);
    if (c.lieu === undefined || c.lieu === null || c.lieu === '') throw new Error(`plan : case ${c.critere} sans lieu : chaque case nomme son lieu, que J4-72 (d) vérifie`);
    if (!DE_LIEU[c.lieu]) throw new Error(`plan : lieu inconnu ${c.lieu} (${LIEUX_J4.map(l => l.lieu).join(', ')})`);
    if (c.outil !== undefined && !OUTILS[c.outil]) throw new Error(`plan : outil ${c.outil} inconnu`);
    const g = c.graines;
    if (!Array.isArray(g) || g.length !== 2 || !Number.isInteger(g[0]) || !Number.isInteger(g[1]) || g[0] < 1 || g[1] < g[0]) throw new Error(`plan : graines ${JSON.stringify(g)} de ${c.critere}`);
    if (g[1] - g[0] + 1 > TRANCHE) throw new Error(`plan : ${c.critere} ${g[0]}-${g[1]} : une case vaut au plus ${TRANCHE} graines`);
    const id = idCase(c);
    if (vues.has(id)) throw new Error(`plan : la case ${id} est deux fois au plan`);
    vues.add(id);
  }
  const n = p.cases.filter(c => (c.poussee ?? 1) === poussee).length;
  if (n > CASES_MAX) throw new Error(`plan : ${n} cases dans la poussée ${poussee}, au plus ${CASES_MAX} cases par poussée`);
  if (!n) throw new Error(`plan : aucune case dans la poussée ${poussee}`);
  return { ...p, poussee };
}

/**
 * J4-72 (d), règle 11 du § 8 : chaque lieu du plan (poussée en cours) est livré (registre des livraisons), sauf les cases
 * de la ligne B6 de sa propre tranche : critère J4-54 sous le lot de la tranche du lieu (plan.lot = « L11 » pour Le noir).
 * Rend { ok, lieux, refus: [{ lieu, raisons }] }.
 */
export function verifierPlanJ4(plan, { livraisons = null } = {}) {
  const livres = new Set((livraisons ?? lireLivraisonsJ4()).map(l => l.lieu));
  const cases = matrice(plan), lieux = [...new Set(cases.map(c => c.lieu))], refus = [];
  for (const l of lieux) {
    if (livres.has(l)) continue;
    const L = DE_LIEU[l];
    const horsB6 = cases.filter(c => c.lieu === l && !(c.critere === 'J4-54' && plan.lot === L.tranche));
    if (horsB6.length) refus.push({ lieu: l, raisons: [`${l} non livré (${FICHIER_LIVRAISONS_J4})`] });
  }
  return { ok: refus.length === 0, lieux, refus };
}

// ------------------------------------------------------------------------ le registre des critères du J4

const ID = /^J4-\d{2}$/;
/** Les critères du cahier du J4 : titres « #### J4-nn Titre » en début de ligne. */
export function criteresDuCahierJ4(texte) {
  const sortie = [];
  for (const l of texte.split('\n')) { const m = /^#### (J4-\d+) (.+)$/.exec(l); if (m) sortie.push({ id: m[1], titre: m[2].trim() }); }
  return sortie;
}
/** Le registre (docs/v2/j4/criteres.json) contre la liste du cahier (forme de verifierRegistre du J3, identifiants J4-nn). */
export function verifierRegistreJ4(registre, { cahier }) {
  const C = registre.criteres ?? [], vus = new Map(), doublons = [], incomplets = [];
  for (const c of C) {
    if (vus.has(c.id)) doublons.push(c.id); else vus.set(c.id, c);
    const vide = x => typeof x !== 'string' || !x.trim();
    if (!ID.test(c.id ?? '') || vide(c.titre) || !Number.isInteger(c.partie) || vide(c.lots) || vide(c.commande) || !ETATS.includes(c.etat)) incomplets.push(c.id);
  }
  const ids = new Set(cahier.map(x => x.id));
  const manquants = cahier.filter(x => !vus.has(x.id)).map(x => x.id);
  const titres = cahier.filter(x => vus.has(x.id) && vus.get(x.id).titre !== x.titre).map(x => x.id);
  const horsCahier = [...vus.keys()].filter(id => !ids.has(id) && !incomplets.includes(id));
  return { ok: !manquants.length && !titres.length && !incomplets.length && !doublons.length && !horsCahier.length, manquants, titres, incomplets, doublons, horsCahier };
}
/** La table lisible du registre du J4 (docs/v2/j4/criteres.md) : celle du J3, titre et commande du J4. */
export function registreMdJ4(registre) {
  return registreMd(registre)
    .replace('# Registre des critères du jalon 3', '# Registre des critères du jalon 4')
    .replace('`docs/v2/j3/criteres.json` par `node tools/verif-j3.mjs --criteres-md` (lot K1)', '`docs/v2/j4/criteres.json` par `node tools/verif-j4.mjs --criteres-md` (lot K4)')
    .replace('(tests/criteres-j3.test.mjs)', '(tests/j4-pilotage.test.mjs)')
    .replace('au verdict de chaque critère (J3-114)', 'au verdict de chaque critère (contrôle final Z4)');
}

// ----------------------------------------------------------------------------------- ligne de commande

const lireF = f => (f === '-' ? readFileSync(0, 'utf8') : readFileSync(f, 'utf8'));
const lireRegistre = () => JSON.parse(readFileSync(new URL('../docs/v2/j4/criteres.json', import.meta.url), 'utf8'));
/** Le registre des tâches du J4 (docs/v2/j4/taches.md), lu par lireTaches du J3 ; [] s'il manque. */
export function lireTachesJ4() {
  const u = new URL('../docs/v2/j4/taches.md', import.meta.url);
  return existsSync(u) ? lireTaches(readFileSync(u, 'utf8')) : [];
}
const lireCahierTsv = () => readFileSync(new URL('../tests/donnees/criteres-cahier-j4.tsv', import.meta.url), 'utf8')
  .split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [id, titre] = l.split('\t'); return { id, titre }; });

async function principal() {
  const a = process.argv.slice(2), val = (n, d = null) => { const k = a.indexOf(n); return k >= 0 ? a[k + 1] : d; };
  if (a.includes('--codes')) {
    const F = await import('../src/logique/trame-format.js');
    const r = verifierCodes(F);
    console.log(JSON.stringify({ ok: r.ok, refus: r.refus, tables: Object.keys(PLAGES_J4) }));
    for (const x of r.refus) console.error(`code refusé : ${x.table}.${x.nom} = ${x.code} (${x.regle})`);
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--taches')) {
    const taches = lireTachesJ4();
    const fusions = verifierFusionsJ3(FUSIONS_J3, taches);
    const r = verifierTachesJ4(taches, lireCommitsJ4({ base: val('--base', BASE_J4) }), { final: a.includes('--final') });
    const ok = r.ok && fusions.length === 0;
    console.log(JSON.stringify({ ...r, ok, fusions }, null, 1));
    process.exitCode = ok ? 0 : 1;
  } else if (a.includes('--batteries')) {
    let plan;
    try { plan = lirePlanJ4(lireF(val('--batteries'))); } catch (e) { console.error(e.message); process.exitCode = 1; return; }
    const r = verifierPlanJ4(plan);
    console.log(JSON.stringify({ lot: plan.lot, poussee: plan.poussee, cases: matrice(plan).length, lieux: r.lieux, ok: r.ok, refus: r.refus }));
    for (const x of r.refus) console.error(`lieu non livré : ${x.lieu} : ${x.raisons.join(' ; ')}`);
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--matrice')) {
    console.log(JSON.stringify(matrice(lirePlanJ4(lireF(val('--matrice'))))));
  } else if (a.includes('--branche')) {
    const base = val('--branche');
    let r;
    try { r = { base, ...verifierBranche(fichiersDepuis(base)) }; } catch (e) { r = { base, ok: false, fichiers: [], refus: [e.message] }; }
    console.log(JSON.stringify(r));
    for (const x of r.refus) console.error(`branche refusée : ${x}`);
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--livraisons')) {
    const manques = verifierLivraisonsJ4(lireDocLivraisonsJ4());
    console.log(JSON.stringify({ ok: !manques.length, manques }));
    process.exitCode = manques.length ? 1 : 0;
  } else if (a.includes('--liste')) {
    for (const c of criteresDuCahierJ4(readFileSync(val('--cahier'), 'utf8'))) console.log(`${c.id}\t${c.titre}`);
  } else if (a.includes('--registre')) {
    const cahier = val('--cahier') ? criteresDuCahierJ4(readFileSync(val('--cahier'), 'utf8')) : lireCahierTsv();
    const registre = lireRegistre(), r = verifierRegistreJ4(registre, { cahier }), parEtat = {};
    for (const c of registre.criteres) parEtat[c.etat] = (parEtat[c.etat] ?? 0) + 1;
    console.log(JSON.stringify({ ...r, criteres: cahier.length, parEtat }));
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--criteres-md')) {
    writeFileSync(new URL('../docs/v2/j4/criteres.md', import.meta.url), registreMdJ4(lireRegistre()));
  } else {
    console.error('verif-j4 : --codes, --taches, --batteries, --matrice, --branche, --livraisons, --registre, --liste ou --criteres-md');
    process.exitCode = 2;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal();
