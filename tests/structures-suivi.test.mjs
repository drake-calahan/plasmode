// Essais du suivi d'identité, des événements, du tableau de bord et de l'API des structures, sur des mondes dessinés :
// plafonds (chacun débordé exprès, signal compté, types suspendus), gisement posé en cours de partie (consigne d),
// fragments et dépendance au cœur indéfinie (consigne e), sursis et datation des fins (consigne f), poids des
// événements, calcul des chemins du tableau de bord (seulement si le graphe a changé, au plus une passe sur cinq), API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { poserGisement } from '../src/logique/sol.js';
import { instantane, restaurer } from '../src/logique/monde.js';
import { lireStructures, structureSous, premiereStructure, PARAMETRES, MESURES, TYPES } from '../src/logique/structures/index.js';
import { evenementsReseau } from '../src/logique/structures/tableau.js';
import { initialiserEtat, NE, E_TB, M, E_R_RELIES } from '../src/logique/structures/etat.js';
import { mondeDessin, vivant, poserArete, veine, grain, tissu, tuer, coeur, passer, lire, parType, mondeMaille } from './aides-structures.mjs';
import { E_NCELLULES } from '../src/logique/structures/etat.js';
import { couperSegment } from '../src/logique/coupe.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { ouverte } from '../src/logique/monde.js';

const annonces = (d, types) => d.evenements.filter(e => (e.genre === 'premier' || e.genre === 'naissance') && types.includes(e.structure)).length;
const reseau = (d, mesure) => d.evenements.filter(e => e.genre === 'reseau' && e.valeurs.mesure === mesure);
// coupe (D = 0) ou rétablit les arêtes d'une veine (cellules consécutives rendues par veine())
const regler = (d, cells, D, Q) => { for (let k = 0; k + 1 < cells.length; k++) poserArete(d, cells[k], cells[k + 1], D, Q); };
const SURSIS = PARAMETRES.sursis[0], MEMOIRE = PARAMETRES.memoire[0];

// deux gisements reliés par une veine droite, cœur sur le premier
function ligne(options = {}, y = 30, Q = 2) {
  const d = mondeDessin({ options }); grain(d, 15, y); grain(d, 55, y); coeur(d, 15, y);
  d.cells = veine(d, [[15, y], [55, y]], 40, Q); return d;
}
// étoile : gisement central, cinq feuilles
function etoile(options = {}) {
  const d = mondeDessin({ options }), c = [40, 30]; grain(d, ...c, 3); coeur(d, ...c);
  for (let k = 0; k < 5; k++) { const a = 2 * Math.PI * k / 5, f = [Math.round(40 + 22 * Math.cos(a)), Math.round(30 + 22 * Math.sin(a))]; grain(d, ...f); veine(d, [c, f], 40, 1); }
  return d;
}
// corps en haltère : deux carrés reliés par un couloir étroit (isthme)
function haltere(options = {}) {
  const d = mondeDessin({ options }); tissu(d, 5, 20, 19, 34); tissu(d, 20, 26, 29, 28); tissu(d, 30, 20, 44, 34); coeur(d, 12, 27);
  for (let y = 20; y <= 34; y++) for (let x = 5; x < 44; x++) { const i = y * d.monde.L + x; if (d.monde.proprio[i] && d.monde.proprio[i + 1]) poserArete(d, i, i + 1, 1, 0); }
  return d;
}

// ------------------------------------------------------------------------------------------------- plafonds

test('structures : chaque plafond débordé exprès est compté (cumul et dernière passe) et suspend les annonces de ses types', () => {
  const cas = [
    ['gisements', () => ligne({ maxGisements: 1 }), ['tronc', 'pont', 'delta', 'boucle', 'charniere', 'fragment', 'etoile']],
    ['noeuds', () => etoile({ maxNoeuds: 3 }), ['tronc', 'pont', 'etoile', 'charniere', 'fourche', 'plexus', 'boucle']],
    ['segments', () => etoile({ maxSegments: 2 }), ['tronc', 'pont', 'etoile', 'charniere', 'fourche', 'plexus', 'boucle']],
    ['faces', () => mondeMaille({ L: 100, H: 80, R: 22, S: 6, options: { maxFaces: 2 } }), ['boucle']],
    ['candidats', () => etoile({ maxCandidats: 1 }), ['pont', 'etoile']],
    ['cellulesCandidats', () => ligne({ cellulesCandidats: 0.001 }), ['tronc']],
    ['pistes', () => etoile({ maxPistes: 1 }), []],
    ['cellulesPistes', () => ligne({ cellulesPistes: 12 }), ['tronc', 'pont']],
    ['paires', () => etoile({ maxPaires: 1 }), ['tronc', 'pont']],
    ['noyaux', () => haltere({ maxNoyaux: 1 }), ['isthme']],
    ['terminaux', () => etoile({ maxTerminaux: 2 }), []],
  ];
  for (const [nom, faire, suspendus] of cas) {
    const d = faire(), r = passer(d, 14), D = r.tableau.debordements, Dp = r.tableau.debordementsPasse;
    assert.ok(D[nom] > 0 && Dp[nom] > 0, `${nom} : débordement compté (cumul ${D[nom]}, dernière passe ${Dp[nom]})`);
    for (const autre of Object.keys(D)) if (autre !== nom) assert.equal(D[autre], 0, `${nom} : pas d'autre débordement (${autre})`);
    assert.equal(annonces(d, suspendus), 0, `${nom} : aucune annonce pour ${suspendus.join(', ')}`);
  }
  // les mêmes mondes, aux capacités par défaut : rien ne déborde et les structures sont annoncées
  for (const [nom, faire, attendus] of [['ligne', () => ligne(), ['tronc', 'pont']], ['étoile', () => etoile(), ['pont', 'etoile']], ['haltère', () => haltere(), ['isthme']]]) {
    const d = faire(), r = passer(d, 14);
    assert.ok(Object.values(r.tableau.debordements).every(v => v === 0), `${nom} : aucun débordement aux capacités par défaut`);
    for (const t of attendus) assert.ok(annonces(d, [t]) >= 1, `${nom} : ${t} annoncé aux capacités par défaut`);
  }
  // le plafond des terminaux : les chemins du tableau de bord n'en prennent que maxTerminaux
  assert.equal(passer(etoile({ maxTerminaux: 2 }), 2).tableau.terminaux, 2);
  // pistes : la piste de trop n'est pas suivie ; réserve des empreintes trop petite : la piste qui n'y tient pas n'est pas
  // suivie (aucune empreinte n'est tronquée)
  const p = etoile({ maxPistes: 1 }); passer(p, 14);
  assert.equal(lireStructures(p.monde, p.org, []), 1, 'une seule piste suivie, donc une seule structure visible');
  const c = ligne({ cellulesPistes: 12 }); passer(c, 14);
  assert.deepEqual(c.evenements.map(e => e.genre), ['reseau'], 'réserve trop petite : ni annonce, ni perte, ni fin (seul le record des gisements reliés)');
});

// ------------------------------------------------------------------------------------------------- débordements : la politique

// croix : gisement du cœur au centre, trois gisements en file sur la branche est (numéros 2 à 4), un au bout de chaque autre
// branche (5 à 7) ; 12 des 15 paires de gisements (hors cœur) passent par le cœur : dépendance 0,8
function croix(options = {}) {
  const d = mondeDessin({ options }); grain(d, 40, 30); coeur(d, 40, 30);
  for (const x of [52, 63, 74]) grain(d, x, 30);
  grain(d, 6, 30); grain(d, 40, 5); grain(d, 40, 55);
  for (const bout of [[74, 30], [6, 30], [40, 5], [40, 55]]) veine(d, [[40, 30], bout], 40, 1);
  return d;
}
const CHEMINS = ['cout', 'longueur', 'detour', 'detourHydraulique', 'resistanceMoyenne', 'acm', 'dependanceCoeur'];
const finies = (d, r) => {
  const S = d.org.structEtat; for (let k = 0; k < S.length; k++) assert.ok(Number.isFinite(S[k]), `structEtat[${k}] = ${S[k]}`);
  for (const [k, v] of Object.entries(r.tableau)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `tableau.${k} = ${v}`);
  const X = d.X; for (let s = 0; s < X.nS; s++) assert.ok(Number.isFinite(X.sLen[s]) && Number.isInteger(X.sA[s]) && Number.isInteger(X.sB[s]) && X.sA[s] >= 0 && X.sB[s] >= 0 && X.sA[s] < X.nN && X.sB[s] < X.nN, `segment ${s} : ${X.sA[s]} → ${X.sB[s]}, longueur ${X.sLen[s]}`);
};

test('structures : terminaux au-delà de maxTerminaux : mesures des chemins nulles, aucun record qui en dérive ; le plafond par défaut couvre le graphe maillé', () => {
  const a = croix(), ra = passer(a, 14);
  assert.equal(ra.tableau.terminaux, 7); assert.ok(Math.abs(ra.tableau.dependanceCoeur - 0.8) < 1e-9, `dépendance ${ra.tableau.dependanceCoeur}`);
  for (const m of CHEMINS) assert.notEqual(ra.tableau[m], null, `${m} défini sans débordement`);
  assert.equal(reseau(a, 'dependanceCoeur').length, 0, 'dépendance 0,8 : pas de record');
  const b = croix({ maxTerminaux: 4 }), rb = passer(b, 14);
  assert.ok(rb.tableau.debordementsPasse.terminaux > 0, 'débordement des terminaux compté');
  for (const m of CHEMINS) assert.equal(rb.tableau[m], null, `${m} : nul quand les terminaux débordent (les 4 plus petits numéros donneraient une dépendance de 0)`);
  assert.equal(reseau(b, 'dependanceCoeur').length, 0, 'aucun record de dépendance tiré d\'une partie des gisements');
  assert.ok(rb.tableau.fragilite !== null && rb.tableau.maillage === ra.tableau.maillage, 'les mesures linéaires restent');
  const m = mondeMaille({ S: 5, G: 2 }), rm = passer(m, 3);
  assert.ok(rm.tableau.gisementsRelies >= 89 && rm.tableau.terminaux === rm.tableau.gisementsRelies && rm.tableau.debordements.terminaux === 0, `graphe maillé au pas 5 : ${rm.tableau.terminaux} terminaux pour ${rm.tableau.gisementsRelies} gisements reliés, débordement ${rm.tableau.debordements.terminaux}`);
  assert.ok(PARAMETRES.maxTerminaux[0] >= 1.4 * 89, `marge sur les 89 gisements du graphe maillé (${PARAMETRES.maxTerminaux[0]})`);
});

test('structures : débordement des nœuds : un segment vers un proto-nœud sans nœud est abandonné (aucune valeur non finie) et aucun record n\'est annoncé', () => {
  const d = mondeDessin({ options: { maxNoeuds: 4 } }); grain(d, 15, 30); grain(d, 60, 30); coeur(d, 15, 30);
  veine(d, [[15, 30], [60, 30]], 40, 2); veine(d, [[25, 30], [25, 40]], 40, 1); veine(d, [[35, 30], [35, 20]], 40, 1); veine(d, [[45, 30], [45, 42]], 40, 1);
  for (let k = 0; k < 14; k++) { const r = passer(d, 1); assert.ok(r.tableau.debordementsPasse.noeuds > 0); finies(d, r); }
  assert.equal(reseau(d, 'gisementsRelies').length + reseau(d, 'dependanceCoeur').length + reseau(d, 'maillage').length, 0, 'aucun record pendant le débordement');
  // un débordement qui soude deux composantes : 3 gisements reliés au lieu de 2, jamais annoncé
  const e = mondeDessin({ options: { maxNoeuds: 7 } }); grain(e, 15, 15); grain(e, 60, 15); grain(e, 15, 45); coeur(e, 15, 15);
  veine(e, [[15, 15], [60, 15]], 40, 2); veine(e, [[30, 15], [30, 25]], 40, 1); veine(e, [[45, 15], [45, 5]], 40, 1); veine(e, [[15, 45], [55, 45]], 40, 1);
  const re = passer(e, 10); assert.ok(re.tableau.debordements.noeuds > 0); finies(e, re);
  assert.equal(reseau(e, 'gisementsRelies').length, 0, `aucun record des gisements reliés pendant le débordement (${reseau(e, 'gisementsRelies').map(x => x.valeurs.valeur)})`);
});

test('structures : une passe où une mesure est indéfinie interrompt la tenue de son record', () => {
  const S = new Float64Array(NE); initialiserEtat(S);
  const monde = { evenements: [], tic: 0 }, X = { id: 1, tic: 0 }; S[E_TB + M.gisementsRelies] = 5; S[E_R_RELIES] = 5;
  const jouer = (mesure, suite, avant = () => {}) => { monde.evenements.length = 0; for (const v of suite) { X.tic = monde.tic += 10; avant(); S[E_TB + M[mesure]] = v; evenementsReseau(monde, X, S); } return monde.evenements.filter(e => e.valeurs.mesure === mesure).length; };
  assert.equal(jouer('dependanceCoeur', [0.5, 0.5, 0.5, 0.5, -1, 0.5]), 0, 'dépendance : 4 passes sous 0,55, une indéfinie, une sous 0,55 : pas de record');
  assert.equal(jouer('dependanceCoeur', [0.5, 0.5, 0.5, 0.5, 0.5]), 1, 'cinq passes de suite : le record');
  S[E_TB + M.noeudsPrincipale] = 12;
  assert.equal(jouer('maillage', [0.25, 0.25, 0.25, 0.25, -1, 0.25]), 0, 'maillage : une passe indéfinie interrompt la tenue');
  assert.equal(jouer('maillage', [0.25, 0.25, 0.3]), 0, 'il faut cinq passes de suite après l\'interruption (une, puis trois)…');
  assert.equal(jouer('maillage', [0.25]), 1, '…la cinquième donne le record');
});

test('structures : débordement durable des gisements : les structures détruites quittent la liste visible ; un gisement ignoré hors du corps ne suspend rien', () => {
  for (const loin of [true, false]) {
    const d = mondeDessin({ options: { maxGisements: 2 } }); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
    const v = veine(d, [[15, 30], [55, 30]], 40, 2); tissu(d, 30, 45, 34, 49);
    passer(d, 14); assert.deepEqual(lire(d).structures.filter(s => s.type === 'tronc' || s.type === 'pont').map(s => s.id).sort(), ['P1', 'T1']);
    poserGisement(d.monde, { k: 0, x: loin ? 70 : 32, y: loin ? 52 : 47, rayon: 1, quantite: 50, odorat: 0 });   // 3e gisement : ignoré
    for (const i of v.slice(5, -5)) tuer(d, i);
    const r = passer(d, SURSIS + 3);
    assert.ok(r.tableau.debordements.gisements > 0, 'le gisement ignoré est compté');
    assert.deepEqual(r.structures.filter(s => s.type === 'tronc' || s.type === 'pont').map(s => s.id), [], `${loin ? 'loin du corps' : 'sous le corps'} : le tronc et le pont détruits ne sont plus visibles`);
    passer(d, MEMOIRE * 3 + 5);
    const fins = d.evenements.filter(e => e.genre === 'fin' && (e.structure === 'tronc' || e.structure === 'pont')).map(e => e.id).sort();
    assert.deepEqual(fins, loin ? ['P1', 'T1'] : [], loin ? 'hors du corps, rien n\'est suspendu : les fins sont annoncées' : 'sous le corps : la fin attend la fin du débordement');
  }
});

test('structures : réserve des empreintes pleine : aucune empreinte vide, une piste garde son identité et son ancienne empreinte', () => {
  const d = mondeDessin({ L: 100, H: 70, options: { cellulesPistes: 80 } }), L = d.monde.L;
  const bloc = (x0, y0, x1, y1) => { tissu(d, x0, y0, x1, y1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < x1) poserArete(d, y * L + x, y * L + x + 1, 1, 0); if (y < y1) poserArete(d, y * L + x, (y + 1) * L + x, 1, 0); } };
  bloc(5, 5, 40, 30); bloc(60, 5, 64, 10); passer(d, 10);
  grain(d, 8, 20); grain(d, 37, 20); coeur(d, 8, 20); veine(d, [[8, 20], [37, 20]], 40, 2); passer(d, 12);
  const avant = lire(d).structures.map(s => s.id).sort(); assert.deepEqual(avant, ['F1', 'P1', 'T1']);
  bloc(60, 5, 69, 17); let deb = 0;
  for (let k = 0; k < 4; k++) {
    const r = passer(d, 1); deb += r.tableau.debordementsPasse.cellulesPistes;
    assert.deepEqual(r.structures.map(s => s.id).sort(), avant, 'mêmes identités');
    for (const s of r.structures) assert.ok(s.nCellules > 0, `${s.id} : empreinte vide`);
    assert.ok(d.org.structEtat[E_NCELLULES] <= 80);
  }
  assert.ok(deb > 0, 'le débordement est compté');
  for (let y = 5; y <= 17; y++) for (let x = 60; x <= 69; x++) if (x > 64 || y > 10) tuer(d, y * L + x);
  const r = passer(d, 20);
  assert.deepEqual(r.structures.map(s => s.id).sort(), avant, 'après le débordement : toujours F1, T1, P1');
  assert.deepEqual(d.evenements.filter(e => e.genre === 'naissance' || e.genre === 'fin').map(e => e.id), [], 'ni naissance ni fin');
});

// ------------------------------------------------------------------------------------------------- consignes d, e, f

test('structures : un gisement posé en cours de partie, sous le corps vivant, compte dès la passe suivante', () => {
  const d = ligne(); let r = passer(d, 6);
  assert.equal(r.tableau.gisementsVivants, 2); assert.equal(d.X.nN, 2);
  poserGisement(d.monde, { k: 0, x: 35, y: 30, rayon: 1, quantite: 50, richesse: 1.5, odorat: 0 });
  r = passer(d, 1);
  assert.equal(r.tableau.gisementsVivants, 3, 'trois gisements vivants'); assert.equal(r.tableau.gisementsTouches, 3, 'le nouveau est sous le corps');
  assert.equal(d.X.nN, 3, 'il est un nœud du graphe'); assert.equal(r.tableau.gisementsRelies, 3, 'relié aux deux autres');
});

test('structures : corps mort, fragments = 0 ; cœur hors de la composante principale ou sur une branche élaguée, dépendance indéfinie et aucun événement', () => {
  // corps mort : 0 fragment (et non −1), aucune cellule
  const m = ligne(); passer(m, 3); for (let i = 0; i < m.monde.N; i++) tuer(m, i);
  const rm = passer(m, 1); assert.equal(rm.tableau.fragments, 0); assert.equal(rm.tableau.cellules, 0); assert.equal(rm.tableau.gisementsRelies, 0);
  // quatre gisements en ligne (composante principale)
  const quatre = () => { const d = mondeDessin(); for (const x of [8, 26, 44, 62]) grain(d, x, 20); veine(d, [[8, 20], [62, 20]], 40, 1); return d; };
  // cœur sur une veine à part, sans gisement
  const a = quatre(); veine(a, [[10, 45], [40, 45]], 40, 1); coeur(a, 25, 45);
  const ra = passer(a, 15);
  assert.equal(ra.tableau.gisementsRelies, 4); assert.equal(ra.tableau.coeurSurReseau, true, 'le cœur est sur une veine');
  assert.equal(ra.tableau.dependanceCoeur, null, 'cœur hors de la composante principale : dépendance indéfinie');
  assert.equal(reseau(a, 'dependanceCoeur').length, 0, 'aucun événement « cœur plus indispensable »');
  // cœur au bout d'une branche pendante sans gisement (élaguée de l'ossature)
  const b = quatre(); veine(b, [[35, 20], [35, 44]], 40, 1); coeur(b, 35, 44);
  const rb = passer(b, 15);
  assert.equal(rb.tableau.coeurSurReseau, true); assert.equal(rb.tableau.gisementsRelies, 4);
  assert.equal(rb.tableau.dependanceCoeur, null, 'cœur sur une branche élaguée : dépendance indéfinie');
  assert.equal(reseau(b, 'dependanceCoeur').length, 0, 'aucun événement « cœur plus indispensable »');
  // témoin : cœur sur le gisement d'un bout ; aucun chemin entre les trois autres ne passe par lui
  const c = quatre(); coeur(c, 8, 20);
  const rc = passer(c, 15); assert.equal(rc.tableau.dependanceCoeur, 0);
  const ev = reseau(c, 'dependanceCoeur'); assert.equal(ev.length, 1, 'un événement de décentralisation'); assert.equal(ev[0].valeurs.niveau, 2);
});

test('structures : sursis (une structure annoncée reste visible sans « retour »), retour après la mémoire latente, fin datée de la dernière observation', () => {
  const d = ligne(); let r = passer(d, 12);
  const T = parType(r, 'tronc'); assert.equal(T.length, 1); const id = T[0].id, depuis = T[0].depuis;
  // absente pendant le sursis : toujours visible, même identité, pas de retour
  for (let k = 1; k <= SURSIS; k++) {
    r = passer(d, 1, () => { if (k === 1) regler(d, d.cells, 0, 0); });
    assert.deepEqual(parType(r, 'tronc').map(s => s.id), [id], `visible après ${k} passe(s) d'absence`);
    assert.equal(parType(r, 'tronc')[0].manques, k);
  }
  regler(d, d.cells, 40, 2); r = passer(d, 2);
  assert.deepEqual(parType(r, 'tronc').map(s => s.id), [id]); assert.equal(parType(r, 'tronc')[0].manques, 0);
  assert.equal(d.evenements.filter(e => e.structure === 'tronc' && e.genre === 'retour').length, 0, 'aucun retour pendant le sursis');
  // absente plus longtemps que le sursis : cachée (latente), puis retour annoncé avec la durée de l'absence
  const vu = d.monde.tic;
  regler(d, d.cells, 0, 0); r = passer(d, SURSIS + 1);
  assert.equal(parType(r, 'tronc').length, 0, 'latente : plus visible');
  regler(d, d.cells, 40, 2); r = passer(d, 1);
  const ret = d.evenements.filter(e => e.structure === 'tronc' && e.genre === 'retour');
  assert.equal(ret.length, 1); assert.equal(ret[0].id, id); assert.equal(ret[0].poids, 3);
  assert.equal(ret[0].valeurs.absence, (d.monde.tic - vu) * d.monde.dt, 'absence : depuis la dernière observation');
  // disparue pour de bon : la fin est datée de la dernière observation, sa durée aussi
  const dernier = d.monde.tic;
  regler(d, d.cells, 0, 0); passer(d, SURSIS + MEMOIRE + 2);
  const fin = d.evenements.filter(e => e.structure === 'tronc' && e.genre === 'fin');
  assert.equal(fin.length, 1); assert.equal(fin[0].id, id);
  assert.equal(fin[0].date, dernier, 'datée de la dernière observation'); assert.equal(fin[0].depuis, depuis);
  assert.equal(fin[0].duree, (dernier - depuis) * d.monde.dt, 'durée jusqu\'à la dernière observation');
  assert.ok(d.monde.tic - dernier > (SURSIS + MEMOIRE) * 10, 'publiée après la mémoire latente');
});

// Sursis selon D5 (cahier du jalon 1, § 7.4, lot 0b, tâche 13) : visible tant que l'absence ne dépasse pas 10 passes, pour
// tous les types ; latente de 11 à 25 passes (de 11 à 55 pour Pont et Charnière), puis finie ; fin immédiate si une cellule
// ou une arête de son empreinte a été coupée ou est morte depuis la dernière observation ; toute fin datée de la dernière
// observation. (Avant D5 : 4 passes de sursis pour les types autres que Tronc, Pont et Charnière, et pas de fin immédiate.)
test('structures : sursis D5, le même pour tous les types (un tronc et une empreinte absents restent visibles 10 passes, latents à la 11e)', () => {
  assert.equal(SURSIS, 10, 'D5 : 10 passes');
  // un tronc et une empreinte (chaîne de 12 cellules maigres qui ont servi), annoncés, disparaissent à la même passe, sans
  // qu'aucune de leurs cellules meure ni qu'aucune de leurs arêtes soit coupée
  const d = ligne(), L = d.monde.L; tissu(d, 10, 42, 50, 48); const emp = [];
  for (let x = 15; x < 27; x++) { const e = poserArete(d, 45 * L + x, 45 * L + x + 1, 2, 0); d.monde.empreinte[e] = 0.8; emp.push(e); }
  let r = passer(d, 12); assert.equal(parType(r, 'tronc').length, 1, 'un tronc'); assert.equal(parType(r, 'empreinte').length, 1, 'une empreinte');
  regler(d, d.cells, 0, 0); for (const e of emp) d.monde.empreinte[e] = 0;
  for (let k = 1; k <= SURSIS + 1; k++) {
    r = passer(d, 1);
    assert.equal(parType(r, 'tronc').length, k <= SURSIS ? 1 : 0, `tronc après ${k} passe(s) d'absence`);
    assert.equal(parType(r, 'empreinte').length, k <= SURSIS ? 1 : 0, `empreinte après ${k} passe(s) d'absence`);
  }
});

// chaque fin publiée depuis le rang n0 des événements cumulés est datée de la dernière observation de sa structure
// (derniers : identité → tic), et sa durée va de sa naissance à cette observation
function finsDatees(d, n0, derniers) {
  const fins = d.evenements.slice(n0).filter(e => e.genre === 'fin');
  for (const f of fins) {
    assert.ok(f.id in derniers, `fin inattendue de ${f.id}`);
    assert.equal(f.date, derniers[f.id], `${f.id} : fin datée de sa dernière observation`);
    assert.equal(f.duree, (f.date - f.depuis) * d.monde.dt, `${f.id} : durée jusqu'à sa dernière observation`);
  }
  return fins;
}

test('structures : sursis D5 — un tronc tranché sort de la liste visible à la passe suivante, sa fin datée de sa dernière observation', () => {
  // G1 – G2 par une veine de 15 cellules hors des disques : un tronc et un pont ; la coupe en détruit trois au milieu, les
  // deux morceaux sont trop courts pour être des troncs (troncLongBas) : le tronc est absent à la passe suivante
  const monde2 = () => { const d = mondeDessin(); grain(d, 15, 30); grain(d, 35, 30); coeur(d, 15, 30); d.cells = veine(d, [[15, 30], [35, 30]], 40, 2); return d; };
  const d = monde2(); let r = passer(d, 12);
  const T = parType(r, 'tronc'), P = parType(r, 'pont'); assert.equal(T.length, 1, 'un tronc'); assert.equal(P.length, 1, 'un pont');
  const dernier = d.monde.tic, n0 = d.evenements.length;
  assert.equal(couperSegment(d.monde, d.org, 25, 25, 25, 35), 3, 'trois cellules de la veine coupées');
  r = passer(d, 1);
  assert.equal(parType(r, 'tronc').length, 0, 'le tronc tranché quitte la liste visible à la passe suivante');
  assert.equal(parType(r, 'pont').length, 0, 'le pont tranché aussi');
  const fins = finsDatees(d, n0, { [T[0].id]: dernier, [P[0].id]: dernier });
  assert.deepEqual(fins.map(f => f.id).sort(), [P[0].id, T[0].id].sort(), 'leurs fins sont publiées à cette passe');
  assert.equal(fins.find(f => f.id === T[0].id).depuis, T[0].depuis);
  // la même absence sans coupe (la veine sort du masque, ses cellules restent) : le tronc reste visible, en sursis
  const s = monde2(); passer(s, 12); regler(s, s.cells, 0, 0); r = passer(s, 1);
  assert.deepEqual(parType(r, 'tronc').map(t => t.manques), [1], 'sans coupe : en sursis, toujours visible');
});

test('structures : sursis D5 — une arête de l\'empreinte coupée depuis la dernière observation (diagonale fermée par un autre organisme) finit la structure absente aussitôt', () => {
  // un tronc en diagonale ; sa veine sort du masque (absent) ; une cellule d'un autre organisme naît au coin d'une de ses
  // diagonales, qu'elle ferme (monde.js, fermerCoins)
  const essai = coin => {
    const d = mondeDessin(); const rival = creerCorps(d.monde, { nom: 'rival' });
    grain(d, 15, 20); grain(d, 32, 37); coeur(d, 15, 20); d.cells = veine(d, [[15, 20], [32, 37]], 40, 2);
    let r = passer(d, 12); const T = parType(r, 'tronc'), P = parType(r, 'pont'); assert.equal(T.length, 1, 'un tronc'); assert.equal(P.length, 1, 'un pont');
    const dernier = d.monde.tic, n0 = d.evenements.length, L = d.monde.L;
    regler(d, d.cells, 0, 0);
    r = passer(d, 1, () => { if (coin) naitre(d.monde, rival, 28 * L + 24, 1); });   // coin de la diagonale (23, 28) – (24, 29)
    assert.equal(ouverte(d.monde, 28 * L + 23, 4), !coin, coin ? 'la diagonale est fermée' : 'la diagonale est ouverte');
    const fins = finsDatees(d, n0, { [T[0].id]: dernier, [P[0].id]: dernier }).map(f => f.id).sort();
    return { visibles: r.structures.filter(s => s.type === 'tronc' || s.type === 'pont').map(s => s.id).sort(), fins, ids: [P[0].id, T[0].id].sort() };
  };
  const sans = essai(false), avec = essai(true);
  assert.deepEqual(sans.visibles, sans.ids, 'sans coupe : tronc et pont en sursis, toujours visibles'); assert.deepEqual(sans.fins, []);
  assert.deepEqual(avec.visibles, [], 'diagonale coupée : le tronc et le pont quittent la liste à la passe suivante');
  assert.deepEqual(avec.fins, avec.ids, 'leurs fins sont publiées à cette passe');
});

// une avancée : un front de six cellules qui gagne une colonne par passe (arêtes de conductance 2, sous le masque des
// veines), puis s'arrête ; ses cellules vieillissent (avanceeAge passes) et l'avancée n'est plus observée, sans qu'aucune
// de ses cellules meure ni qu'aucune de ses arêtes soit coupée
function avanceeQuiSArrete(colonnes) {
  const d = mondeDessin(); grain(d, 15, 30); coeur(d, 15, 30); passer(d, 1);
  const L = d.monde.L; let x = 20;
  passer(d, colonnes, () => {
    for (let y = 27; y <= 32; y++) { const i = vivant(d, x, y); if (y > 27) poserArete(d, i - L, i, 2); if (x > 20) poserArete(d, i - 1, i, 2); }
    x++;
  });
  return d;
}
test('structures : sursis D5 — une avancée absente 10 passes reste visible ; 11, latente ; 26, finie, datée de sa dernière observation', () => {
  const d = avanceeQuiSArrete(12);
  let r = lire(d); const A = parType(r, 'avancee'); assert.equal(A.length, 1, 'une avancée annoncée'); const id = A[0].id, n0 = d.evenements.length;
  let dernier = d.monde.tic, absence = 0;
  for (let k = 0; k < 60 && absence < 27; k++) {
    r = passer(d, 1);
    const a = parType(r, 'avancee').find(s => s.id === id), fin = d.evenements.slice(n0).filter(e => e.genre === 'fin' && e.id === id);
    if (absence === 0 && a && a.manques === 0) { dernier = d.monde.tic; continue; }   // encore observée (le front s'efface)
    absence = (d.monde.tic - dernier) / 10;
    if (absence <= 10) { assert.ok(a, `absente ${absence} passe(s) : visible`); assert.equal(a.manques, absence); }
    else assert.equal(a, undefined, `absente ${absence} passes : latente, plus visible`);
    assert.equal(fin.length, absence >= 26 ? 1 : 0, `absente ${absence} passes : ${absence >= 26 ? 'finie' : 'pas encore finie'}`);
  }
  assert.equal(absence, 27, 'suivie jusqu\'à 27 passes d\'absence');
  finsDatees(d, n0, { [id]: dernier });
});

test('structures : sursis D5 — un pont absent 55 passes reste latent ; 56, il finit (le tronc à 26), datés de leur dernière observation', () => {
  const d = ligne(); let r = passer(d, 15);
  const P = parType(r, 'pont'), T = parType(r, 'tronc'); assert.equal(P.length, 1, 'un pont'); assert.equal(T.length, 1, 'un tronc');
  const dernier = d.monde.tic, n0 = d.evenements.length;
  regler(d, d.cells, 0, 0);                         // la veine sort du masque : ses cellules et ses arêtes restent
  for (let a = 1; a <= 57; a++) {
    r = passer(d, 1);
    const fins = finsDatees(d, n0, { [P[0].id]: dernier, [T[0].id]: dernier });
    assert.equal(parType(r, 'pont').length, a <= SURSIS ? 1 : 0, `pont absent ${a} passe(s)`);
    assert.equal(fins.filter(f => f.id === P[0].id).length, a >= 56 ? 1 : 0, `pont absent ${a} passe(s) : ${a >= 56 ? 'fini' : 'pas encore fini'}`);
    assert.equal(fins.filter(f => f.id === T[0].id).length, a >= 26 ? 1 : 0, `tronc absent ${a} passe(s) : ${a >= 26 ? 'fini' : 'pas encore fini'}`);
  }
});

// une coupe (pont, charnière) et une boucle visibles se démentent : celle que la passe observe l'emporte, celle qui est
// en sursis quitte la liste aussitôt ; « affichées ensemble » : une coupe visible à au plus 2 cellules d'une boucle visible
const ensemble = r => {
  let n = 0; const B = parType(r, 'boucle'), L = 80;
  for (const p of r.structures) if (p.type === 'pont' || p.type === 'charniere') for (const b of B) if (b.cellules.some(i => p.cellules.some(j => Math.abs(i % L - j % L) <= 2 && Math.abs(((i / L) | 0) - ((j / L) | 0)) <= 2))) n++;
  return n;
};
test('structures : un pont en sursis n\'est jamais affiché sur une boucle observée, ni une boucle en sursis sur un pont observé', () => {
  // G1 – G2 par une veine droite (un pont), puis un second chemin la double (un cycle), puis ce chemin est coupé
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 1);
  let r = passer(d, 15); const P = parType(r, 'pont'); assert.equal(P.length, 1, 'un pont'); const idP = P[0].id;
  const second = veine(d, [[15, 30], [20, 40], [50, 40], [55, 30]], 40, 1);
  let duo = 0, idB = null, k = 0;
  for (; k < 20 && !idB; k++) {
    r = passer(d, 1); duo += ensemble(r);
    if (parType(r, 'boucle').length) {
      idB = parType(r, 'boucle')[0].id; assert.ok(k + 3 < SURSIS, `boucle annoncée pendant le sursis du pont (passe ${k + 1})`);
      assert.equal(parType(r, 'pont').length, 0, 'le pont quitte la liste dès que la boucle est affichée, avant la fin de son sursis');
    }
  }
  r = passer(d, 2); duo += ensemble(r);
  assert.ok(idB, 'la boucle est annoncée'); assert.equal(duo, 0, 'cycle fermé : pont et boucle jamais affichés ensemble');
  // le second chemin est coupé avant la fin du sursis du pont : la boucle s'efface, le pont revient sans événement
  regler(d, second, 0, 0);
  for (let j = 0; j < 20; j++) {
    r = passer(d, 1); duo += ensemble(r);
    if (j === 0) { assert.equal(parType(r, 'boucle').length, 0, 'la boucle quitte la liste dès que le pont est de nouveau observé'); assert.deepEqual(parType(r, 'pont').map(p => p.id), [idP], 'le pont revient sous son nom'); }
  }
  assert.equal(duo, 0, 'cycle rompu : pont et boucle jamais affichés ensemble');
  assert.equal(d.evenements.filter(e => e.structure === 'pont' && (e.genre === 'fin' || e.genre === 'retour')).length, 0, 'ni fin ni retour du pont : il est revenu pendant son sursis');
});
// G1 – G2 par une veine droite (un pont) ; un détour ferme un cycle assez longtemps pour que le pont finisse ; puis
// l'une des deux veines est coupée : le pont revient sur la veine droite, ou naît sur le détour
function pontQuiRevient(options, couper, attente) {
  const LIMITE = SURSIS + PARAMETRES.memoireCoupe[0];
  const d = mondeDessin({ options }); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  const droite = veine(d, [[15, 30], [55, 30]], 40, 1);
  let r = passer(d, 15); const P = parType(r, 'pont'); assert.equal(P.length, 1, 'un pont');
  const detour = veine(d, [[15, 30], [20, 40], [50, 40], [55, 30]], 40, 1);
  passer(d, LIMITE + 5 + attente);
  assert.equal(d.evenements.filter(e => e.genre === 'fin' && e.id === P[0].id).length, 1, 'le cycle dure : fin du pont');
  const n0 = d.evenements.length;
  regler(d, couper === 'detour' ? detour : droite, 0, 0);
  r = passer(d, 15);
  const apres = d.evenements.slice(n0).filter(e => e.structure === 'pont');
  return { id: P[0].id, ponts: parType(r, 'pont').map(p => p.id), genres: apres.map(e => e.genre + ' ' + e.id), debordements: r.tableau.debordements };
}
test('structures : la même veine qui redevient un pont après sa fin reprend son nom ; une autre veine, ou une absence au-delà de memoireNom, prend un nom neuf', () => {
  const meme = pontQuiRevient({}, 'detour', 0);
  assert.deepEqual(meme.ponts, [meme.id], 'la veine droite redevient un pont : même nom');
  assert.deepEqual(meme.genres, ['retour ' + meme.id], 'un retour, pas une naissance');
  const autre = pontQuiRevient({}, 'droite', 0);
  assert.equal(autre.ponts.length, 1); assert.notEqual(autre.ponts[0], autre.id, 'le pont du détour est une autre structure');
  assert.deepEqual(autre.genres, ['naissance ' + autre.ponts[0]]);
  const tard = pontQuiRevient({ memoireNom: 5 }, 'detour', 10);
  assert.equal(tard.ponts.length, 1); assert.notEqual(tard.ponts[0], tard.id, 'au-delà de memoireNom, le nom est oublié');
  assert.deepEqual(tard.genres, ['naissance ' + tard.ponts[0]]);
});
test('structures : une piste éteinte (nom réservé) cède sa place aux pistes vivantes, sans débordement', () => {
  // table de 8 pistes : quand le pont revient, deux troncs, la boucle et le pont vivants en occupent plus de la moitié ;
  // le nom réservé est oublié plutôt que de prendre la place d'une piste vivante
  const petite = pontQuiRevient({ maxPistes: 8 }, 'detour', 0);
  assert.equal(petite.ponts.length, 1); assert.notEqual(petite.ponts[0], petite.id, 'nom oublié faute de place');
  assert.equal(petite.debordements.pistes, 0, 'aucune piste vivante sans place');
  assert.equal(petite.debordements.cellulesPistes, 0);
});
test('structures : sans démentis (réglage dementis 0, le prototype), le pont en sursis reste affiché sur la boucle', () => {
  const d = mondeDessin({ options: { dementis: 0 } }); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 1);
  let r = passer(d, 15); assert.equal(parType(r, 'pont').length, 1, 'un pont');
  veine(d, [[15, 30], [20, 40], [50, 40], [55, 30]], 40, 1);
  let duo = 0; for (let k = 0; k < 20; k++) { r = passer(d, 1); duo += ensemble(r); }
  assert.ok(duo > 0, 'pont et boucle affichés ensemble pendant le sursis du pont');
});
test('structures : une charnière en sursis n\'est pas affichée sur les boucles qui la contournent', () => {
  // une jonction J relie trois gisements (charnière) ; deux veines G1 – G2 et G2 – G3 ferment deux faces autour d'elle
  const d = mondeDessin(); const G = [[15, 30], [40, 8], [65, 30]], J = [40, 38];
  for (const g of G) { grain(d, ...g); veine(d, [J, g], 40, 1); } coeur(d, ...G[0]);
  let r = passer(d, 15); const C = parType(r, 'charniere'); assert.equal(C.length, 1, 'une charnière'); assert.equal(C[0].a.groupes, 3);
  veine(d, [G[0], G[1]], 40, 1); veine(d, [G[1], G[2]], 40, 1);
  let duo = 0, boucles = 0;
  for (let k = 0; k < 20; k++) {
    r = passer(d, 1); duo += ensemble(r);
    if (!boucles && parType(r, 'boucle').length) { assert.ok(k < SURSIS); assert.equal(parType(r, 'charniere').length, 0, 'la charnière quitte la liste dès que les boucles sont affichées, avant la fin de son sursis'); }
    boucles = Math.max(boucles, parType(r, 'boucle').length);
  }
  assert.equal(boucles, 2, 'deux boucles annoncées'); assert.equal(duo, 0, 'jamais affichées ensemble');
});
// une charnière posée sur un gisement n'a qu'une cellule, le centre du disque : à plus de deux cellules des boucles qui
// passent par le gisement dès le rayon 2 ; c'est le nœud (le disque entier) que la boucle traverse
test('structures : une charnière sur un gisement (rayon 0 à 3) et une boucle par ce gisement : celle qui est en sursis quitte la liste quand l\'autre est observée, dans les deux sens', () => {
  // sens 1 : J relie trois gisements (charnière) ; deux veines G1 – G2 et G2 – G3 ferment deux boucles par J
  for (const rj of [0, 1, 2, 3]) {
    const d = mondeDessin(); const G = [[15, 30], [40, 8], [65, 30]], J = [40, 38];
    if (rj) grain(d, ...J, rj);
    for (const g of G) { grain(d, ...g); veine(d, [J, g], 40, 1); } coeur(d, ...G[0]);
    let r = passer(d, 15); assert.equal(parType(r, 'charniere').length, 1, `rayon ${rj} : une charnière`);
    veine(d, [G[0], G[1]], 40, 1); veine(d, [G[1], G[2]], 40, 1);
    let duo = 0, boucles = 0;
    for (let k = 0; k < 20; k++) {
      r = passer(d, 1); const B = parType(r, 'boucle'); boucles = Math.max(boucles, B.length);
      if (B.length && parType(r, 'charniere').length) duo++;
    }
    assert.equal(boucles, 2, `rayon ${rj} : deux boucles annoncées`);
    assert.equal(duo, 0, `rayon ${rj} : la charnière en sursis n'est jamais affichée avec les boucles observées`);
  }
  // sens 2 : J relie G1 et G4 (charnière) et une veine part de J pour y revenir (une boucle par J). Observées toutes deux,
  // elles sont affichées toutes deux (un nœud peut séparer des gisements et être sur un cycle) ; la veine est coupée : la
  // boucle en sursis quitte la liste dès la passe suivante, la charnière est observée
  for (const rj of [1, 2, 3]) {
    const d = mondeDessin(); const J = [40, 34], G1 = [12, 34], G4 = [68, 34];
    grain(d, ...J, rj); grain(d, ...G1); grain(d, ...G4); veine(d, [G1, J], 40, 1); veine(d, [J, G4], 40, 1); coeur(d, ...G1);
    const lasso = veine(d, [J, [30, 20], [30, 8], [50, 8], [50, 20], J], 40, 1);
    let r = passer(d, 15);
    assert.equal(parType(r, 'charniere').length, 1, `rayon ${rj} : une charnière`); assert.equal(parType(r, 'boucle').length, 1, `rayon ${rj} : une boucle, affichée avec la charnière`);
    regler(d, lasso.slice(8, 12), 0, 0);
    for (let k = 1; k <= 6; k++) {
      r = passer(d, 1); assert.equal(parType(r, 'charniere').length, 1, `rayon ${rj} : charnière observée (passe ${k})`);
      assert.equal(parType(r, 'boucle').length, 0, `rayon ${rj} : boucle en sursis affichée sur la charnière observée (passe ${k})`);
    }
  }
});

// le nœud d'un gisement absorbe les jonctions voisines reliées au disque par une seule cellule (fusion par un segment
// court) : une boucle qui passe par ces jonctions passe par le nœud du gisement, parfois à trois cellules du disque (cas
// réel : obstacle, graine 8, CH1 aux tics 5 059 et 5 069 ; cahier du jalon 1, § 7.4, restes du contrôle des structures).
// J, gisement de rayon 2 ; KN et KS, jonctions à deux cellules du disque ; les veines des autres gisements en partent en
// diagonale (diagonales) ou à l'horizontale (droites : à deux cellules du disque, déjà vues par le disque dilaté).
function charniereFusionnee(variante) {
  const d = mondeDessin(), X = d.X, L = d.monde.L;
  const J = [40, 34], KN = [40, 30], KS = [40, 38], G1 = [20, 14], G3 = [60, 14], G2 = [20, 54], G4 = [60, 54];
  for (const g of [J, G1, G2, G3, G4]) grain(d, ...g, 2);
  veine(d, [J, KN], 40, 1); veine(d, [J, KS], 40, 1);
  const dx = variante === 'diagonales' ? 4 : 10, dy = variante === 'diagonales' ? 4 : 0;
  veine(d, [KN, [40 - dx, 30 - dy], G1], 40, 1); veine(d, [KN, [40 + dx, 30 - dy], G3], 40, 1);
  veine(d, [KS, [40 - dx, 38 + dy], G2], 40, 1); veine(d, [KS, [40 + dx, 38 + dy], G4], 40, 1);
  coeur(d, ...G1);
  const fermer = () => [veine(d, [G1, [10, 34], G2], 40, 1), veine(d, [G3, [70, 34], G4], 40, 1), veine(d, [G1, [40, 4], G3], 40, 1)];
  // cellules du nœud de J à la dernière passe : son disque, et les proto-nœuds qu'il a absorbés
  const noeudJ = () => {
    const g = X.siteGis[1], v = X.gNoeud[g], disque = [], absorbes = [];
    for (let k = X.siteDeb[g]; k < X.siteDeb[g + 1]; k++) disque.push(X.siteCells[k]);
    for (let a = 0; a < X.nProto; a++) if (X.pnId[a] === v && X.pnCell[a] >= 0) absorbes.push(X.pnCell[a]);
    return { disque, absorbes };
  };
  const ecart = (A, B) => { let m = Infinity; for (const i of A) for (const j of B) m = Math.min(m, Math.max(Math.abs(i % L - j % L), Math.abs(((i / L) | 0) - ((j / L) | 0)))); return m; };
  return { d, fermer, noeudJ, ecart, xy: i => [i % L, (i / L) | 0] };
}
test('structures : une charnière sur un gisement et une boucle par une jonction que son nœud a absorbée : celle qui est en sursis quitte la liste quand l\'autre est observée, dans les deux sens', () => {
  for (const variante of ['diagonales', 'droites']) {
    // sens 1 : J sépare les quatre gisements (charnière) ; trois veines extérieures ferment trois boucles par KN et KS
    {
      const { d, fermer, noeudJ, ecart, xy } = charniereFusionnee(variante);
      let r = passer(d, 15); assert.equal(parType(r, 'charniere').length, 1, `${variante} : une charnière`);
      const { disque, absorbes } = noeudJ();
      assert.deepEqual(absorbes.map(xy), variante === 'diagonales' ? [[40, 30], [40, 38]] : [[40, 31], [40, 37]], `${variante} : le nœud de J a absorbé les deux jonctions`);
      fermer();
      let duo = 0, boucles = 0;
      for (let k = 0; k < 20; k++) {
        r = passer(d, 1); const B = parType(r, 'boucle'); boucles = Math.max(boucles, B.length);
        for (const b of B) {
          assert.equal(ecart(b.cellules, absorbes), 1, `${variante} : ${b.id} passe par une jonction absorbée`);
          if (variante === 'diagonales') assert.ok(ecart(b.cellules, disque) >= 3, `${variante} : ${b.id} à trois cellules du disque au moins (${ecart(b.cellules, disque)})`);
        }
        if (B.length && parType(r, 'charniere').length) duo++;
      }
      assert.equal(boucles, 3, `${variante} : trois boucles annoncées`);
      assert.equal(duo, 0, `${variante} : la charnière en sursis n'est jamais affichée avec les boucles observées (${duo} passes)`);
    }
    // sens 2 : les trois boucles d'abord ; la veine nord coupée, J sépare {G1, G2} de {G3, G4} (une charnière, sans pont :
    // les boucles ouest et est restent, observées, affichées avec elle) ; la boucle nord, en sursis, passe par KN : elle
    // quitte la liste dès que la charnière est affichée (8 s de tenue, avant la fin de son sursis de 10 passes)
    {
      const { d, fermer } = charniereFusionnee(variante); const exterieures = fermer();
      let r = passer(d, 15);
      assert.equal(parType(r, 'boucle').length, 3, `${variante} : trois boucles`); assert.equal(parType(r, 'charniere').length, 0, `${variante} : pas de charnière`);
      regler(d, exterieures[2].slice(8, 12), 0, 0);
      let duo = 0, vue = 0, sursis = 0;
      for (let k = 0; k < 20; k++) {
        r = passer(d, 1); const C = parType(r, 'charniere'), Bs = parType(r, 'boucle').filter(b => b.manques > 0);
        vue += C.length ? 1 : 0; sursis += Bs.length ? 1 : 0;
        assert.equal(parType(r, 'pont').length, 0, `${variante} : aucun pont (passe ${k + 1})`);
        if (C.length && Bs.length) duo++;
      }
      assert.ok(sursis > 0, `${variante} : la boucle nord est en sursis`); assert.ok(vue > 0, `${variante} : la charnière est affichée`);
      assert.equal(duo, 0, `${variante} : la boucle en sursis n'est jamais affichée avec la charnière observée (${duo} passes)`);
    }
  }
});

test('structures : une empreinte n\'est jamais sur une veine encore dans le masque, ni affichée avec le tronc de la même veine', () => {
  // un tronc dont la conductance retombe dans la bande d'hystérésis (entre les seuils de sortie et d'entrée) en gardant
  // son débit, sur une veine qui a servi (empreinte 0,8) : il porte encore, ce n'est pas une empreinte
  const d = ligne(); let r = passer(d, 12); const T = parType(r, 'tronc'); assert.equal(T.length, 1, 'un tronc');
  const aretes = []; for (let k = 0; k + 1 < d.cells.length; k++) { const e = poserArete(d, d.cells[k], d.cells[k + 1], 6, 2); d.monde.empreinte[e] = 0.8; aretes.push(e); }
  for (let k = 0; k < 12; k++) { r = passer(d, 1); assert.equal(parType(r, 'empreinte').length, 0, `veine gardée par l'hystérésis : pas une empreinte (passe ${k + 1})`); }
  assert.deepEqual(parType(r, 'tronc').map(s => s.id), [T[0].id], 'le tronc porte encore');
  // la conductance passe sous le seuil de sortie : la veine ne porte plus ; quand l'empreinte est annoncée, le tronc en
  // sursis sur ses cellules s'efface
  for (const e of aretes) d.monde.D[e] = 2;
  let duo = 0, vue = false;
  for (let k = 0; k < 20; k++) { r = passer(d, 1); const E = parType(r, 'empreinte'); if (E.length) { vue = true; if (parType(r, 'tronc').length) duo++; } }
  assert.ok(vue, 'une empreinte est annoncée'); assert.equal(duo, 0, 'tronc et empreinte jamais affichés ensemble');
});

// ------------------------------------------------------------------------------------------------- événements

test('structures : événements (premier puis naissance, champs, fin courte et fin, changement de classe, records du réseau)', () => {
  const d = mondeDessin(); grain(d, 10, 12); grain(d, 45, 12); grain(d, 10, 45); grain(d, 45, 45); coeur(d, 10, 12);
  const A = veine(d, [[10, 12], [45, 12]], 40, 1), B = veine(d, [[10, 45], [45, 45]], 40, 3);
  passer(d, 12);
  const nais = d.evenements.filter(e => e.structure === 'tronc' && (e.genre === 'premier' || e.genre === 'naissance'));
  assert.deepEqual(nais.map(e => [e.genre, e.poids, e.id]), [['premier', 1, 'T1'], ['naissance', 2, 'T2']], 'le premier tronc, puis un tronc de plus');
  const e1 = nais[0];
  assert.equal(e1.org, d.org.id); assert.equal(e1.numero, 1); assert.equal(e1.duree, null); assert.ok(e1.depuis < e1.date, 'née avant d\'être annoncée');
  assert.equal(e1.date - e1.depuis, 50, 'annoncée après la durée minimale (5 s)');
  for (const k of ['longueur', 'flux', 'part', 'conductance', 'conductanceMoy', 'largeur', 'segments', 'de', 'vers', 'partLissee']) assert.ok(k in e1.valeurs, `valeur ${k}`);
  assert.equal(e1.classe, 'tronc', 'part 1/8 : un tronc'); assert.equal(nais[1].classe, 'artere', 'part 3/8 : une artère');
  // la veine B s'affaiblit : la part de A monte au-dessus de 0,30, A devient une artère (poids 1), B redevient un tronc
  regler(d, B, 40, 0.5); passer(d, 14);
  const cl = d.evenements.filter(e => e.genre === 'classe');
  const clA = cl.find(e => e.id === 'T1'), clB = cl.find(e => e.id === 'T2');
  assert.ok(clA && clA.classe === 'artere' && clA.valeurs.avant === 'tronc' && clA.poids === 1, 'T1 : tronc → artère, poids 1');
  assert.ok(clB && clB.classe === 'tronc' && clB.valeurs.avant === 'artere' && clB.poids === 3, 'T2 : artère → tronc, poids 3');
  // records du réseau : gisements reliés (deux), tenus trois passes
  const rel = reseau(d, 'gisementsRelies'); assert.equal(rel.length, 1); assert.equal(rel[0].valeurs.valeur, 2);
  assert.equal(rel[0].id, null); assert.equal(rel[0].poids, 1);
  // fin d'un tronc qui a vécu plus de 30 s : poids du type ; fin d'un tronc né tard et coupé vite : poids 3 (détail)
  passer(d, 8); regler(d, A, 0, 0); passer(d, SURSIS + MEMOIRE + 2);
  const finA = d.evenements.find(e => e.genre === 'fin' && e.id === 'T1'); assert.ok(finA && finA.duree >= 30 && finA.poids === 2, `fin de T1 : poids 2 (${finA && finA.duree} s)`);
  const g = grain(d, 70, 12); const C = veine(d, [[45, 12], [70, 12]], 40, 2); passer(d, 8);
  const T3 = d.evenements.find(e => e.genre === 'naissance' && e.structure === 'tronc' && e.numero === 3); assert.ok(T3, 'troisième tronc annoncé');
  regler(d, C, 0, 0); passer(d, SURSIS + MEMOIRE + 2);
  const finC = d.evenements.find(e => e.genre === 'fin' && e.id === 'T3'); assert.ok(finC && finC.duree < 30 && finC.poids === 3, 'fin courte : poids 3');
  assert.ok(g > 0);
});

// ------------------------------------------------------------------------------------------------- tableau de bord

test('structures : un mur posé en cours de partie compte dans les distances entre gisements ; l\'original égale sa copie restaurée', () => {
  function faire() {
    const d = mondeDessin({ options: { tableauPeriode: 1 } });
    grain(d, 10, 20); grain(d, 40, 20); grain(d, 25, 56); coeur(d, 25, 56);
    veine(d, [[10, 20], [25, 56]], 40, 1); d.v2 = veine(d, [[25, 56], [40, 20]], 40, 1);
    return d;
  }
  const A = faire(), acm0 = passer(A, 8).tableau.acm;
  // mur vertical x = 25, y de 1 à 45 : coupe la ligne droite G1–G2 (y = 20), ne touche ni le corps ni les veines
  for (let y = 1; y <= 45; y++) A.monde.mur[y * A.monde.L + 25] = 1;
  const B = faire(); restaurer(B.monde, instantane(A.monde));
  // même changement du graphe dans les deux mondes : une veine coupée puis rétablie (les chemins sont refaits)
  const couper = (d, D) => { for (let k = 6; k < 12; k++) poserArete(d, d.v2[k], d.v2[k + 1], D, 1); };
  for (const d of [A, B]) { couper(d, 0); passer(d, 2); couper(d, 40); passer(d, 3); }
  const tA = passer(A, 1).tableau, tB = passer(B, 1).tableau;
  assert.ok(tA.acm > acm0, `l'arbre couvrant contourne le mur (${acm0} → ${tA.acm})`);
  for (const m of ['acm', 'cout', 'detour', 'longueur']) assert.equal(tA[m], tB[m], m);
  assert.ok(A.org.structEtat.every((v, i) => Object.is(v, B.org.structEtat[i])), 'même état des structures');
});
test('structures : chemins du tableau de bord recalculés seulement si l\'ossature change, au plus une passe sur cinq', () => {
  const d = mondeDessin(); for (const x of [10, 30, 50]) grain(d, x, 20); const V = veine(d, [[10, 20], [50, 20]], 40, 1); coeur(d, 10, 20);
  const tics = []; let r;
  for (let k = 0; k < 20; k++) { r = passer(d, 1); tics.push(r.tableau.calculChemins); }
  assert.ok(tics.every(t => t === tics[0]) && tics[0] === 10, `graphe immobile : un seul calcul, à la première passe (${[...new Set(tics)]})`);
  const R0 = r.tableau.resistanceMoyenne;
  // une branche vers un quatrième gisement : recalcul à la passe suivante (plus de cinq passes depuis le dernier)
  grain(d, 30, 45); const B = veine(d, [[30, 20], [30, 45]], 40, 1);
  r = passer(d, 1); assert.equal(r.tableau.calculChemins, d.monde.tic, 'recalcul quand l\'ossature change'); assert.equal(r.tableau.terminaux, 4);
  const t1 = d.monde.tic;
  // un nouveau changement tout de suite après : attendu cinq passes après le dernier calcul
  regler(d, B, 0, 0);
  for (let k = 1; k <= 4; k++) { r = passer(d, 1); assert.equal(r.tableau.calculChemins, t1, `pas de recalcul ${k} passe(s) après`); }
  r = passer(d, 1); assert.equal(r.tableau.calculChemins, t1 + 50, 'recalcul cinq passes après'); assert.equal(r.tableau.terminaux, 3);
  // même forme, conductances plus fortes de 20 % (résistance −17 %) : recalcul ; dérive de 2 % : non
  const t2 = d.monde.tic; regler(d, V, 40 * 1.02, 1); for (let k = 0; k < 6; k++) r = passer(d, 1);
  assert.equal(r.tableau.calculChemins, t2, 'dérive de 2 % : pas de recalcul');
  regler(d, V, 48, 1); r = passer(d, 1);
  assert.equal(r.tableau.calculChemins, d.monde.tic, 'dérive de 17 % : recalcul');
  assert.ok(r.tableau.resistanceMoyenne < R0, 'résistance moyenne plus faible');
});

// ------------------------------------------------------------------------------------------------- API

test('structures : API (structureSous : la plus proche, puis la plus petite empreinte ; premiereStructure)', () => {
  const d = mondeDessin(); grain(d, 10, 20); grain(d, 40, 20); grain(d, 10, 40); grain(d, 60, 40); coeur(d, 10, 20);
  veine(d, [[10, 20], [40, 20]], 40, 1); veine(d, [[10, 40], [60, 40]], 40, 1);
  assert.equal(premiereStructure(d.monde, d.org, 'tronc'), -1, 'avant toute passe');
  const r = passer(d, 12), T = parType(r, 'tronc'); assert.equal(T.length, 2);
  assert.equal(premiereStructure(d.monde, d.org, 'tronc'), T[0].depuis + 50); assert.equal(premiereStructure(d.monde, d.org, 0), T[0].depuis + 50);
  assert.equal(premiereStructure(d.monde, d.org, 'boucle'), -1);
  assert.throws(() => premiereStructure(d.monde, d.org, 'arbre'), RangeError);
  assert.equal(structureSous(d.monde, d.org, 70, 5, 4), null, 'rien à moins de 4 cellules');
  const s1 = structureSous(d.monde, d.org, 25, 23, 5); assert.ok(s1 && s1.a.de !== undefined, 'une structure sous le point');
  assert.ok(s1.cellules.some(i => i === 20 * d.monde.L + 25), 'la plus proche : celle de la veine du haut');
  // à égale distance (y = 30, entre les deux veines) : la plus petite empreinte (la veine courte, du haut)
  const s2 = structureSous(d.monde, d.org, 25, 30, 12), courte = Math.min(...T.map(t => t.nCellules));
  assert.equal(s2.nCellules <= courte, true, `la plus petite empreinte (${s2.type} ${s2.id}, ${s2.nCellules} cellules)`);
});
test('structures : API, entrées refusées et objets réutilisés (rien d\'une passe précédente dans la sortie ; rayon et type vérifiés)', () => {
  const d = mondeDessin(); grain(d, 10, 20); grain(d, 40, 20); grain(d, 10, 40); grain(d, 60, 40); coeur(d, 10, 20);
  veine(d, [[10, 20], [40, 20]], 40, 1); const bas = veine(d, [[10, 40], [60, 40]], 40, 1);
  passer(d, 12);
  const sortie = [], n1 = lireStructures(d.monde, d.org, sortie), objets = sortie.slice();
  assert.ok(n1 >= 3, `structures visibles (${n1})`); assert.equal(sortie.length, n1);
  // la veine du bas s'éteint : ses structures quittent la liste ; la sortie ne garde rien d'avant
  regler(d, bas, 0, 0); passer(d, SURSIS + 2);
  const n2 = lireStructures(d.monde, d.org, sortie);
  assert.ok(n2 < n1, `moins de structures (${n1} → ${n2})`);
  assert.equal(sortie.length, n2, 'sortie ramenée au nombre rendu'); assert.deepEqual([...sortie].map(s => s.id), sortie.slice(0, n2).map(s => s.id));
  assert.ok(sortie.every(o => objets.includes(o)), 'objets réutilisés');
  // elle revient : les objets mis de côté resservent
  regler(d, bas, 40, 1); passer(d, 12);
  const n3 = lireStructures(d.monde, d.org, sortie);
  assert.equal(sortie.length, n3); assert.ok(n3 > n2); assert.ok(sortie.every(o => objets.includes(o)), 'aucun objet neuf tant que la réserve suffit');
  // structureSous : rayon négatif, NaN ou absent, coordonnées non finies : RangeError ; rayon infini : la plus proche
  for (const r of [-3, NaN, undefined, '5']) assert.throws(() => structureSous(d.monde, d.org, 25, 23, r), RangeError, `rayon ${r}`);
  assert.throws(() => structureSous(d.monde, d.org, NaN, 23, 5), RangeError);
  assert.equal(structureSous(d.monde, d.org, 25, 23, Infinity).id, structureSous(d.monde, d.org, 25, 23, 5).id);
  const o = {}, s = structureSous(d.monde, d.org, 25, 23, 5, o); assert.equal(s, o, 'objet de sortie facultatif');
  assert.equal(structureSous(d.monde, d.org, 25, 23, 5, o), o, 'réutilisé');
  // premiereStructure : type non entier ou hors bornes : RangeError
  for (const t of [1.5, -1, TYPES.length, NaN]) assert.throws(() => premiereStructure(d.monde, d.org, t), RangeError, `type ${t}`);
});

// ------------------------------------------------------------------------------------------------- jalon 2, lot 0b

// R8 (cahier du jalon 2, § 0.2 et § 7.3, tâche 1) : un tronc confirmé perdu par sa part (part lissée sous troncPartBas,
// flux sous troncGarde de celui de sa confirmation) est absent ; il ne revient que s'il passe de nouveau le seuil
// d'entrée (part lissée ≥ troncPart), et la garde ne vaut que pour un tronc présent. Sans cette hystérésis de retour, un
// tronc dont la part oscille autour de troncPartBas sort de la liste et y revient : c'était la cause des retours des Troncs
// de la partie de référence (0,32 par vie à la fin du J1). Les durées de D5 ne changent pas.
test('structures : J2-19 (b), R8 — un tronc perdu par sa part ne revient qu\'au seuil d\'entrée (troncPart), sans garde pendant son absence', () => {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); grain(d, 15, 50); coeur(d, 15, 30);
  const A = veine(d, [[15, 30], [55, 30]], 40, 2), B = veine(d, [[15, 33], [15, 50]], 40, 0.5);
  let r = passer(d, 12);
  const T = parType(r, 'tronc').find(s => s.cellules.includes(30 * d.monde.L + 35)); assert.ok(T, 'le tronc de la veine A est annoncé');
  const id = T.id, tronc = () => parType(r, 'tronc').find(s => s.id === id);
  // sa part tombe vers 0,035 et son flux à 0,075 de celui de sa confirmation : perdu, puis latent au bout du sursis
  regler(d, A, 40, 0.15); regler(d, B, 40, 4);
  let perdu = -1;
  for (let k = 0; k < 28; k++) { r = passer(d, 1); if (perdu < 0 && tronc() && tronc().manques > 0) perdu = k; }
  assert.ok(perdu > 0, 'perdu par sa part');
  assert.equal(tronc(), undefined, 'latent : hors de la liste');
  const n0 = d.evenements.length;
  // sa part remonte vers 0,065 (entre troncPartBas et troncPart), son flux reste sous la garde : il ne revient pas
  regler(d, A, 40, 0.3);
  for (let k = 0; k < 8; k++) {
    r = passer(d, 1);
    assert.equal(tronc(), undefined, `part lissée sous troncPart (passe ${k + 1}) : toujours absent`);
  }
  assert.equal(d.evenements.slice(n0).filter(e => e.id === id && e.genre === 'retour').length, 0, 'aucun retour');
  // elle passe troncPart : il revient, sous son nom, pendant sa mémoire latente
  regler(d, A, 40, 2);
  let revenu = -1;
  for (let k = 0; k < 6 && revenu < 0; k++) { r = passer(d, 1); if (tronc()) revenu = k; }
  assert.ok(revenu >= 0, 'revenu au seuil d\'entrée');
  assert.ok(tronc().partLissee >= PARAMETRES.troncPart[0], `part lissée ${tronc().partLissee} au retour`);
  assert.equal(d.evenements.slice(n0).filter(e => e.id === id && e.genre === 'retour').length, 1, 'un retour, publié');
});

// R3 (cahier du jalon 2, § 0.2) : les retours se lisent strictement — un nom repris moins de 30 s après sa sortie de la
// liste visible est un retour, qu'il revienne de sa mémoire latente ou après sa fin (nom réservé) ; repris 30 s ou plus
// après, c'est une vie neuve. Le relevé de tools/stabilite-structures.mjs (releveRetours) le compte ainsi.
test('structures : R3 — lecture stricte des retours (nom repris moins de 30 s après sa sortie de la liste visible)', async () => {
  const { releveRetours } = await import('../tools/stabilite-structures.mjs');
  const R = releveRetours({ dt: 0.1 });
  for (let p = 1; p <= 80; p++) {
    const vis = [];
    // T1 : visible aux passes 1 à 5, absent de 6 à 20 (15 s), revenu à 21 : un retour ; absent de 22 à 60 (39 s), revenu
    // à 61 : une vie neuve ; absent de 62 à 90 : rien de plus
    if (p <= 5 || p === 21 || p === 61) vis.push({ id: 'T1', type: 'tronc' });
    // T2 : sorti à 10, revenu à 39 (29 s d'absence) : un retour
    if (p <= 9 || p >= 39) vis.push({ id: 'T2', type: 'tronc' });
    // P1 : toujours visible
    vis.push({ id: 'P1', type: 'pont' });
    R.passe(10 * p, vis);
  }
  const b = R.bilan();
  assert.deepEqual({ vies: b.tronc.vies, retours: b.tronc.retours }, { vies: 3, retours: 2 }, 'troncs : 3 vies (T1 deux fois, T2), 2 retours');
  assert.deepEqual({ vies: b.pont.vies, retours: b.pont.retours }, { vies: 1, retours: 0 });
  assert.equal(b.tronc.parVie, 2 / 3);
});

// ---------------------------------------------------------------------------------------------- J2-20 (c), Anneau
// Veine en déclin (cahier du jalon 2, § 3.10.12) : une chaîne du squelette (segment entre deux nœuds) d'au moins 8
// cellules, dont la part du flux de l'organisme (Σ|Qm| de ses arêtes sur Σ|Qm| de toutes) reste sous 2 % pendant 3
// passes, et dont l'imp (monde.empreinte) moyen est sous 0,5. Dessin : un tronc de 40 cellules entre deux gisements
// (Q 2), et une branche morte qui en part vers le sud, de n cellules hors du tronc, de débit q et d'empreinte imp.
function branche({ n = 8, q = 0.05, imp = 0 } = {}) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  d.tronc = veine(d, [[15, 30], [55, 30]], 40, 2);
  d.branche = veine(d, [[35, 30], [35, 30 + n]], 40, q);     // la première cellule est celle du tronc
  const e = d.monde.empreinte;
  for (let k = 0; k + 1 < d.branche.length; k++) e[poserArete(d, d.branche[k], d.branche[k + 1], 40, q)] = imp;
  return d;
}
const declins = r => parType(r, 'declin');

test('structures : J2-20 (c) — une branche de 8 cellules sous 2 % du flux pendant 3 passes, imp sous 0,5, est une Veine en déclin', () => {
  assert.equal(TYPES[12] && TYPES[12].nom, 'declin', 'rang 12 de TYPES');
  const d = branche({ n: 8, q: 0.05 });          // part : 8 × 0,05 / (40 × 2 + 8 × 0,05) ≈ 0,5 %
  let r = passer(d, 2);
  assert.equal(declins(r).length, 0, 'deux passes : pas encore');
  r = passer(d, 1);
  const V = declins(r); assert.equal(V.length, 1, 'troisième passe : détectée');
  const v = V[0];
  assert.ok(v.a.longueur >= 8, `au moins 8 cellules (${v.a.longueur})`);
  assert.ok(v.a.part < 0.02, `part ${v.a.part}`); assert.ok(v.a.imp < 0.5, `imp ${v.a.imp}`);
  for (const i of d.branche.slice(1)) assert.ok(v.cellules.includes(i), `la cellule ${i} de la branche est dans son empreinte`);
  assert.equal(annonces(d, ['declin']), 1, 'annoncée une fois');
  // ses compteurs vivent dans org.structJ2 (numéro, premier tic + 1), la disposition de structEtat restant celle du J1
  assert.equal(premiereStructure(d.monde, d.org, 'declin'), d.monde.tic, 'premier tic : celui de la troisième passe');
  assert.equal(v.id, 'VD1');
  // structureSous la rend : sur la branche, au milieu
  const s = structureSous(d.monde, d.org, 35, 34, 0);
  assert.ok(s && s.type === 'declin' && s.id === v.id, `structureSous rend la Veine en déclin (${s && s.type})`);
  // rendre l'accepte (§ 3.10.5) : une structure visible de l'organisme, dont l'empreinte ne porte aucune cellule de cœur
  const coeurs = d.org.etat.coeurs.map(c => c.cellule);
  assert.ok(r.structures.some(x => x.id === v.id), 'visible');
  assert.ok(!v.cellules.some(i => coeurs.includes(i)), 'aucune cellule de cœur');
  // elle reste tant que sa part et son empreinte restent basses
  r = passer(d, 10); assert.equal(declins(r).length, 1, 'toujours là dix passes plus tard');
});

test('structures : J2-20 (c) — 7 cellules, part à 3 %, imp à 0,6, ou part remontée avant la 3e passe : pas de Veine en déclin', () => {
  for (const [texte, o] of [['7 cellules', { n: 7, q: 0.05 }], ['part à 3 %', { n: 8, q: 0.31 }], ['imp à 0,6', { n: 8, q: 0.05, imp: 0.6 }]]) {
    const d = branche(o), r = passer(d, 12);
    assert.equal(declins(r).length, 0, `${texte} : pas de Veine en déclin`);
    assert.equal(annonces(d, ['declin']), 0, `${texte} : rien d'annoncé`);
  }
  // part sous 2 % deux passes, au-dessus à la troisième, puis de nouveau dessous : le compte repart de zéro
  const d = branche({ n: 8, q: 0.05 });
  passer(d, 2); regler(d, d.branche, 40, 0.31); passer(d, 1); regler(d, d.branche, 40, 0.05);
  let r = passer(d, 2); assert.equal(declins(r).length, 0, 'deux passes basses après la remontée : pas encore');
  r = passer(d, 1); assert.equal(declins(r).length, 1, 'trois passes basses de suite : détectée');
});

// Anneau (§ 3.10.12) : une Boucle qui enferme au moins 3 cellules de mur (drapeau enferme : 'obstacle', ENFERME) ; à 2
// cellules de mur, l'intérieur fait de tissu, c'est une Boucle simple.
test('structures : Anneau — une Boucle autour de 3 cellules de mur est un Anneau qui enferme un obstacle ; autour de 2, une Boucle', () => {
  for (const murs of [3, 2]) {
    const d = mondeDessin(), c = [40, 30], R = 9, pts = [];
    for (let k = 0; k < murs; k++) d.monde.mur[c[1] * d.monde.L + c[0] - 1 + k] = 1;
    for (let k = 0; k <= 48; k++) { const a = 2 * Math.PI * k / 48; pts.push([Math.round(c[0] + R * Math.cos(a)), Math.round(c[1] + R * Math.sin(a))]); }
    const G = [0, 16, 32].map(k => pts[k]); for (const g of G) grain(d, g[0], g[1]); veine(d, pts, 30, 1); coeur(d, G[0][0], G[0][1]);
    tissu(d, c[0] - 5, c[1] - 5, c[0] + 5, c[1] + 5);   // l'intérieur : du tissu sans veine, autour des murs
    const r = passer(d), B = parType(r, 'boucle');
    assert.equal(B.length, 1, `${murs} murs : une boucle`);
    if (murs === 3) { assert.equal(B[0].classe, 'anneau'); assert.equal(B[0].a.enferme, 'obstacle'); assert.equal(B[0].a.murs, 3); }
    else { assert.equal(B[0].classe, 'boucle'); assert.notEqual(B[0].a.enferme, 'obstacle'); assert.equal(B[0].a.murs, 2); }
  }
});

// ---------------------------------------------------------------------------------------------- passes à plusieurs organismes
// (cahier du jalon 2, § 3.10.12 et § 7.3, lot 0b, tâche 3 ; partie de J2-04) : la passe de l'organisme o tombe aux tics
// ≡ 2o − 1 (mod 10), le territoire de o est calculé après elle ; le champ 32 liste les Ponts, Charnières, Isthmes et
// Troncs visibles des organismes 2 à 4, dans cet ordre puis par identité (organisme, numéro), avec la normale unitaire
// au squelette à la puce (millièmes), les gisements servis (bits des numéros 0 à 31 du champ 7) et les cellules que la
// coupe de la structure délierait de leur cœur.
test('structures : passes à plusieurs organismes — org 2 au tic ≡ 3, territoires après la passe, champ 32 rempli et trié', async () => {
  const { creerCorps } = await import('../src/logique/corps.js');
  const { passeDuTic } = await import('../src/logique/structures/installation.js');
  const { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const F = await import('../src/logique/trame-format.js');
  const d = mondeDessin({ L: 80, H: 64 }), orgs = [d.org], L = d.monde.L;
  for (const nom of ['b', 'c']) orgs.push(creerCorps(d.monde, { nom, surcharges: { Dmax: 400 } }));
  const lignes = [];
  orgs.forEach((o, k) => {   // pour chaque organisme, une veine droite entre deux gisements, cœur sur le premier
    d.org = o; const y = 10 + 20 * k;
    const ga = grain(d, 15, y), gb = grain(d, 55, y); coeur(d, 15, y); veine(d, [[15, y], [55, y]], 40, 2);
    lignes.push({ o, y, ga, gb });
  });
  d.org = orgs[0];
  // 1. la passe de chaque organisme à son tic, et le territoire juste après (ordre des étapes)
  const noms = d.monde.etapes.map(e => e.nom);
  assert.ok(noms.indexOf('territoires') > noms.indexOf('structures'), `territoires après structures (${noms.join(', ')})`);
  const passes = () => orgs.map(o => o.structEtat[1]);
  for (let t = 1; t <= 10; t++) {
    d.monde.tic = 100 + t; const avant = passes(); passeDuTic(d.monde); const apres = passes();
    const r = t % 10;
    assert.deepEqual(apres.map((p, k) => p - avant[k]), orgs.map((o, k) => (r === 2 * (k + 1) - 1 ? 1 : 0)), `tic ≡ ${r}`);
  }
  // 2. le champ 32, après douze passes de chacun
  passer(d, 12);
  d.org.revele.fill(1);
  const tampon = new ArrayBuffer(F.tailleTrame(d.monde.L, d.monde.H)), E = creerEcrivain(d.monde, [tampon]);
  ecrireTrame(E, 0);
  const sa = E.places[0].structuresAutres, rangees = [];
  for (let r = 0; r < F.SA_LIGNES; r++) { const b = r * F.SA_LARGEUR; if (sa[b + F.SA_ORG] !== F.VIDE) rangees.push(Array.from(sa.subarray(b, b + F.SA_LARGEUR))); }
  const T = n => F.TYPES_STRUCTURE[n];
  // chaque ligne de gisements donne un pont et un tronc ; ordre : ponts (org 2, puis 3), puis troncs (org 2, puis 3)
  assert.deepEqual(rangees.map(l => [F.typeDeCode(l[F.SA_TYPE]), l[F.SA_ORG]]), [[T('pont'), 2], [T('pont'), 3], [T('tronc'), 2], [T('tronc'), 3]],
    JSON.stringify(rangees));
  for (const l of rangees) {
    const { y, gb } = lignes[l[F.SA_ORG] - 1];
    // normale unitaire au squelette horizontal : (0, ±1000), dans le sens des y croissants
    assert.deepEqual([l[F.SA_NX], l[F.SA_NY]], [0, 1000], `normale de ${JSON.stringify(l)}`);
    assert.equal(l[F.SA_Y], y);
    // gisement servi : celui du bout (numéro gb dans le monde, gb − 1 dans le champ 7)
    assert.equal(l[F.SA_GISEMENTS], 1 << (gb - 1), `gisements servis de ${JSON.stringify(l)}`);
    // cellules déliées : celles du disque du second gisement, au-delà de la veine coupée
    assert.ok(l[F.SA_CELLULES] >= 13, `cellules déliées ${l[F.SA_CELLULES]}`);
  }
  // une structure de l'organisme 1 n'y est jamais
  assert.ok(rangees.every(l => l[F.SA_ORG] >= 2));
  void L;
});

// Le champ 32 se lit à chaque tic, alors que les lignes des autres souches ne sont refaites qu'au tic de la passe de leur
// organisme : org.structAutres est un état véritable (contre-épreuve du lot 0b, défaut 3). Copié par instantane et
// restaurer, ou par copierMondeDans (la jumelle), entre deux passes d'un organisme ≥ 2, il rend le même champ 32, octet
// pour octet, que la partie continue, avant la passe suivante comme après.
test('structures : passes à plusieurs organismes — le champ 32 d\'un monde restauré ou copié entre deux passes égale celui de la partie continue', async () => {
  const { creerCorps } = await import('../src/logique/corps.js');
  const { passeDuTic } = await import('../src/logique/structures/installation.js');
  const { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const { copierMondeDans } = await import('../src/logique/monde.js');
  const F = await import('../src/logique/trame-format.js');
  const faire = () => {
    const d = mondeDessin({ L: 80, H: 64 }), orgs = [d.org];
    for (const nom of ['b', 'c']) orgs.push(creerCorps(d.monde, { nom, surcharges: { Dmax: 400 } }));
    orgs.forEach((o, k) => { d.org = o; const y = 10 + 20 * k; grain(d, 15, y); grain(d, 55, y); coeur(d, 15, y); veine(d, [[15, y], [55, y]], 40, 2); });
    d.org = orgs[0]; return d;
  };
  const champ32 = d => {
    for (const o of d.monde.organismes.slice(1)) o.revele.fill(1);
    const E = creerEcrivain(d.monde, [new ArrayBuffer(F.tailleTrame(d.monde.L, d.monde.H))]);
    ecrireTrame(E, 0);
    const sa = E.places[0].structuresAutres;
    return Array.from(new Uint8Array(sa.buffer, sa.byteOffset, sa.byteLength));
  };
  const A = faire(); passer(A, 12);
  A.monde.tic = 203; passeDuTic(A.monde);            // la passe de l'organisme 2 (tic ≡ 3) : celle de 3 suit au tic ≡ 5
  const reference = champ32(A);
  assert.ok(reference.some(x => x !== 0 && x !== 255), 'le champ 32 de la partie continue a des lignes');
  const B = faire(); restaurer(B.monde, instantane(A.monde));
  const C = faire(); copierMondeDans(C.monde, A.monde);
  assert.deepEqual(champ32(B), reference, 'restauré entre deux passes : même champ 32');
  assert.deepEqual(champ32(C), reference, 'copié entre deux passes : même champ 32');
  // puis la passe de l'organisme 3, et la suivante de l'organisme 2, dans les trois mondes
  for (const t of [205, 213]) for (const d of [A, B, C]) { d.monde.tic = t; passeDuTic(d.monde); }
  const apres = champ32(A);
  assert.deepEqual(champ32(B), apres, 'restauré, après les passes suivantes');
  assert.deepEqual(champ32(C), apres, 'copié, après les passes suivantes');
});

// La normale du champ 32 sur des squelettes vertical et obliques (contre-épreuve du lot 0b, défaut 7 : l'essai ci-dessus
// ne voit que des squelettes horizontaux). Sens : y croissants, puis x croissants (autres.js).
test('structures : passes à plusieurs organismes — normale du champ 32 sur un squelette vertical, diagonal et antidiagonal', async () => {
  const { creerCorps } = await import('../src/logique/corps.js');
  const { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const F = await import('../src/logique/trame-format.js');
  const d = mondeDessin({ L: 110, H: 80 }), orgs = [d.org];
  for (const nom of ['b', 'c', 'e']) orgs.push(creerCorps(d.monde, { nom, surcharges: { Dmax: 400 } }));
  // organisme 1 : horizontal (hors du champ 32) ; 2 : vertical ; 3 : diagonal (x et y croissent ensemble) ; 4 : antidiagonal
  const traces = [[[10, 6], [40, 6]], [[20, 16], [20, 66]], [[35, 16], [75, 56]], [[60, 70], [100, 30]]];
  orgs.forEach((o, k) => { d.org = o; const [a, b] = traces[k]; grain(d, ...a); grain(d, ...b); coeur(d, ...a); veine(d, [a, b], 40, 2); });
  d.org = orgs[0];
  passer(d, 12);
  for (const o of orgs) o.revele.fill(1);
  const E = creerEcrivain(d.monde, [new ArrayBuffer(F.tailleTrame(d.monde.L, d.monde.H))]);
  ecrireTrame(E, 0);
  const sa = E.places[0].structuresAutres, vues = new Map();
  for (let r = 0; r < F.SA_LIGNES; r++) {
    const b = r * F.SA_LARGEUR; if (sa[b + F.SA_ORG] === F.VIDE) continue;
    const o = sa[b + F.SA_ORG], n = [sa[b + F.SA_NX], sa[b + F.SA_NY]];
    if (!vues.has(o)) vues.set(o, []);
    vues.get(o).push(n);
  }
  const attendu = { 2: [1000, 0], 3: [-707, 707], 4: [707, 707] };
  for (const o of [2, 3, 4]) {
    assert.ok(vues.has(o) && vues.get(o).length >= 1, `organisme ${o} : au moins une ligne (${JSON.stringify([...vues])})`);
    for (const n of vues.get(o)) assert.deepEqual(n, attendu[o], `organisme ${o} : normale ${JSON.stringify(n)}`);
  }
});

// La sélection du joueur (selLignes, selRang, selN : monde.travail.structures), déduite de ses pistes à sa passe, est
// refaite après une copie dans la jumelle (installation.js, apresCopie ; décision 59), comme après une restauration
// (essai de fcfa854). Aucune trame n'est encore écrite d'une jumelle : la mutation « sélection non refaite après une
// copie » ne faisait tomber aucun essai (contre-épreuve du lot corps, défaut 11, mutation E2). Un monde copié entre deux
// passes écrit les mêmes champs 15 (structures) et 4 (structure) que la partie continue, sans passe entre la copie et la
// trame.
test('structures : un monde copié (jumelle) entre deux passes écrit les mêmes champs 15 et 4 que la partie continue (sélection refaite après la copie)', async () => {
  const { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const { copierMondeDans } = await import('../src/logique/monde.js');
  const F = await import('../src/logique/trame-format.js');
  const faire = () => { const d = mondeDessin({ L: 80, H: 40 }); grain(d, 15, 20); grain(d, 60, 20); coeur(d, 15, 20); veine(d, [[15, 20], [60, 20]], 40, 2); return d; };
  const champs = d => {
    d.monde.organismes[1].revele.fill(1);
    const E = creerEcrivain(d.monde, [new ArrayBuffer(F.tailleTrame(d.monde.L, d.monde.H))]);
    ecrireTrame(E, 0);
    const v = E.places[0], octets = a => Array.from(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
    return { structures: octets(v.structures), structure: octets(v.structure) };
  };
  const A = faire(); passer(A, 12);
  const reference = champs(A);
  assert.ok(reference.structure.some(x => x !== 0), 'la partie continue a des structures sélectionnées (champ 4)');
  const C = faire(); copierMondeDans(C.monde, A.monde);
  const copie = champs(C);
  assert.deepEqual(copie.structures, reference.structures, 'copié : même champ 15');
  assert.deepEqual(copie.structure, reference.structure, 'copié : même champ 4');
});
