// Essais du suivi d'identité, des événements, du tableau de bord et de l'API des structures, sur des mondes dessinés :
// plafonds (chacun débordé exprès, signal compté, types suspendus), gisement posé en cours de partie (consigne d),
// fragments et dépendance au cœur indéfinie (consigne e), sursis et datation des fins (consigne f), poids des
// événements, calcul des chemins du tableau de bord (seulement si le graphe a changé, au plus une passe sur cinq), API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { poserGisement } from '../src/logique/sol.js';
import { lireStructures, structureSous, premiereStructure, PARAMETRES } from '../src/logique/structures/index.js';
import { mondeDessin, vivant, poserArete, veine, grain, tissu, tuer, coeur, passer, lire, parType, mondeMaille } from './aides-structures.mjs';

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
    ['gisements', () => ligne({ maxGisements: 1 }), ['tronc', 'pont', 'delta', 'boucle', 'articulation', 'fragment', 'etoile']],
    ['noeuds', () => etoile({ maxNoeuds: 3 }), ['tronc', 'pont', 'etoile', 'articulation', 'steiner', 'plexus', 'boucle']],
    ['segments', () => etoile({ maxSegments: 2 }), ['tronc', 'pont', 'etoile', 'articulation', 'steiner', 'plexus', 'boucle']],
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
  // pistes : la piste de trop n'est pas suivie ; empreintes tronquées : le type reste suspendu (aucune fin, aucune perte)
  const p = etoile({ maxPistes: 1 }); passer(p, 14);
  assert.equal(lireStructures(p.monde, p.org, []), 1, 'une seule piste suivie, donc une seule structure visible');
  const c = ligne({ cellulesPistes: 12 }); passer(c, 14);
  assert.deepEqual(c.evenements.map(e => e.genre), ['reseau'], 'empreintes tronquées : ni annonce, ni perte, ni fin (seul le record des gisements reliés)');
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
