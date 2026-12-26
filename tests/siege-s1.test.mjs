// Sprint S1, lot S1-1b, paire B (docs/v2/s1/SPEC.md § 2.9 et § 2.10 ; décision 151 b ; S1-11, S1-13, S1-15).
// - § 2.9 le siège sans brèche : donnée `siege` de l'objectif rivale, « breche » (par défaut, la décision 86 a) ou
//   « sansBreche » : un pas de contact sans pression compte pour le joueur contre la souche visée dès qu'elle est assiégée
//   (aucune de ses cellules sur un gisement dont une réserve n'est pas vide), brèche coupée ou non ; tout le reste de la
//   merci est inchangé (6 pas de suite, 180 tics, un pas sans rien remet le compte à 0).
// - § 2.10 la riposte : donnée `riposte10` du lieu, le facteur en dixièmes (les nombres d'un lieu sont entiers, et le
//   Choix A5 prévoit × 1,5) ; absente : 1. Tant que la souche visée est assiégée, U de chacun de ses candidats Appel dont la
//   cible est une cellule d'un gisement non vide où le joueur a au moins une cellule est multipliée, si U > 0.
// Mutations qui doivent faire échouer un essai : la condition de brèche remise ; le siège sans assiegee ; la riposte hors
// siège ; la riposte sur tout Appel ; la riposte sur une utilité négative.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, avancer, empreinteMonde, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { etapeContacts } from '../src/logique/contact.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { estimerAvancement } from '../src/logique/lieux/objectifs.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { candidatsRivale, listeCandidats } from '../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { lireLieu } from './aides/s1.mjs';

const OBJECTIF = siege => ({ type: 'rivale', souche: 2, breche: { x0: 28, y0: 1, x1: 28, y1: 2 }, ...(siege === undefined ? {} : { siege }) });

/** La scène de J2-10 (tests/traiter.test.mjs) : joueur en x 3..9, Azur en x 10..16, y 5..9 ; cœurs en (4, 7) et (11, 7). */
function scene(siege) {
  const monde = creerMonde({ largeur: 30, hauteur: 15, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * 30 + x;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const i = ix(x, y); naitre(monde, x <= 9 ? a : b, i, x <= 9 ? 1 : 3);
    monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2;
  }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, ix(11, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF(siege) });
  return { monde, a, b, ix };
}
/** Un pas de contact au tic t, sans aucune force livrée : aucune pression. */
function pasMuet(s, t) {
  const { monde, a, b } = s;
  monde.tic = t; a.livre.fill(0); b.livre.fill(0);
  etapeContacts(monde);
}
const ligneDe = (monde, q, o) => monde.etatJ2.mercis.find(l => l.org === q && l.attaquant === o);
const mercisDe = monde => monde.evenements.filter(e => e.type === 'coeurAMerci').map(e => [e.tic, e.org, e.attaquant]);

test('S1 § 2.9 : siège sans brèche — brèche intacte et Azur sur aucun gisement nourri, six pas sans pression donnent la merci au joueur ; sous « breche » ou sans donnée, rien', () => {
  const s = scene('sansBreche');
  for (let p = 0; p < 6; p++) {
    pasMuet(s, 1 + 10 * p);
    if (p < 5) assert.equal(ligneDe(s.monde, 2, 1)?.compte, p + 1, `pas ${p + 1}`);
  }
  assert.equal(s.monde.etatJ2.brecheC, 0, 'la brèche est intacte');
  assert.deepEqual(mercisDe(s.monde), [[51, 2, 1]], 'à merci au sixième pas, du joueur seulement');
  assert.equal(ligneDe(s.monde, 2, 1).fin, 51 + 180, 'pendant 180 tics, comme avant');
  assert.equal(s.monde.etatJ2.mercis.filter(l => l.org === 1).length, 0, 'le siège ne vaut que pour le joueur');
  // « breche », la donnée par défaut : l'état est celui d'un lieu sans donnée, au bit près (la donnée du lieu à part)
  const t = scene('breche'), u = scene(undefined);
  for (let p = 0; p < 6; p++) { pasMuet(t, 1 + 10 * p); pasMuet(u, 1 + 10 * p); }
  for (const x of [t, u]) { assert.deepEqual(mercisDe(x.monde), []); assert.equal(ligneDe(x.monde, 2, 1), undefined); }
  const etat = x => { const i = JSON.parse(JSON.stringify(instantane(x.monde))); delete i.etat.lieu.objectif.siege; return JSON.stringify(i); };
  assert.equal(etat(t), etat(u));
  // la brèche coupée : les trois données donnent la merci au sixième pas (la décision 86 a tient)
  for (const siege of ['sansBreche', 'breche', undefined]) {
    const c = scene(siege); c.monde.etatJ2.brecheC = 1;
    for (let p = 0; p < 6; p++) pasMuet(c, 1 + 10 * p);
    assert.deepEqual(mercisDe(c.monde), [[51, 2, 1]], String(siege));
  }
});

test('S1 § 2.9 : le siège sans brèche demande des pas de suite sans flocon — une cellule d\'Azur sur un gisement nourri remet le compte à 0 ; vidé, le compte repart de 1', () => {
  const s = scene('sansBreche'), { monde, ix } = s;
  for (let p = 0; p < 4; p++) pasMuet(s, 1 + 10 * p);
  assert.equal(ligneDe(monde, 2, 1)?.compte, 4);
  poserGisement(monde, { k: 0, x: 15, y: 7, rayon: 0, quantite: 50 });
  pasMuet(s, 41);
  assert.equal(ligneDe(monde, 2, 1), undefined, 'nourrie : le compte tombe');
  monde.reserve[0][ix(15, 7)] = 0;
  for (let p = 5; p < 11; p++) { pasMuet(s, 1 + 10 * p); if (p === 5) assert.equal(ligneDe(monde, 2, 1).compte, 1, 'le gisement vide ne nourrit plus'); }
  assert.deepEqual(mercisDe(monde), [[101, 2, 1]], 'six nouveaux pas de suite');
});

test('S1 § 2.9 : le siège sans brèche ne compte que pour le joueur — une troisième souche, présente, n\'a ni compte ni merci sur Azur assiégée (mutation B3)', () => {
  const s = scene('sansBreche'), t = creerCorps(s.monde, { nom: 'tiers', surcharges: { gExploratrice: 0 } });
  t.etatJ2.souche = 3;
  for (let y = 5; y <= 9; y++) for (let x = 24; x <= 27; x++) { const i = s.ix(x, y); naitre(s.monde, t, i, 1); s.monde.phi[0][i] = 0.5; s.monde.provision[0][i] = 0.2; }
  placerCoeur(s.monde, t, s.ix(25, 7));
  for (let p = 0; p < 6; p++) { t.livre.fill(0); pasMuet(s, 1 + 10 * p); }
  assert.deepEqual(mercisDe(s.monde), [[51, 2, 1]]);
  assert.deepEqual(s.monde.etatJ2.mercis.filter(l => l.org !== 0).map(l => [l.org, l.attaquant]), [[2, 1]]);
});

test('S1 § 2.9 : l\'estimateur de l\'expert lit la même règle — Azur assiégée à ses yeux vaut m = 6 sans la brèche ; sous « breche », rien', () => {
  const valeur = siege => { const s = scene(siege); return estimerAvancement(s.monde.etat.lieu, s.monde, null, 1); };
  assert.ok(Math.abs(valeur('sansBreche') - 0.6) < 1e-9, `sansBreche : ${valeur('sansBreche')}`);
  assert.ok(Math.abs(valeur('breche')) < 1e-9 && Math.abs(valeur(undefined)) < 1e-9, 'breche : 0');
});

test('S1 § 0.4 : le chargeur lit `siege` à l\'objectif rivale et `riposte10` au lieu, et refuse le reste en le nommant ; Premier contact est en siège sans brèche', () => {
  const d = lireLieu('contact');
  assert.equal(d.objectif.siege, 'sansBreche', 'la donnée de Premier contact (décision 151, proposition 10)');
  const avec = (objectif, plus = {}) => { const l = structuredClone(d); delete l.riposte10; Object.assign(l.objectif, objectif); return Object.assign(l, plus); };
  for (const siege of ['breche', 'sansBreche']) assert.equal(verifierLieu(avec({ siege })), true);
  for (const siege of ['oui', 1, null]) assert.throws(() => verifierLieu(avec({ siege })), /siege/, String(siege));
  const eveil = lireLieu('eveil'); eveil.objectif.siege = 'sansBreche';
  assert.throws(() => verifierLieu(eveil), /siege/, 'à un objectif qui n\'est pas rivale : refusé');
  for (const riposte10 of [10, 15, 20, 30]) assert.equal(verifierLieu(avec({}, { riposte10 })), true, String(riposte10));
  for (const riposte10 of [9, 0, 1.5, '20', 101]) assert.throws(() => verifierLieu(avec({}, { riposte10 })), /riposte10/, String(riposte10));
  const e2 = lireLieu('eveil'); e2.riposte10 = 20;
  assert.throws(() => verifierLieu(e2), /riposte10/, 'sans souche visée : refusé');
  assert.equal(chargerLieu(avec({}, { riposte10: 20 }), { graine: 1 }).etatJ2.lieu.riposte10, 20);
  assert.equal(chargerLieu(avec({}), { graine: 1 }).etatJ2.lieu.riposte10, undefined, 'posée seulement si le lieu la donne');
});

test('S1 : sansS1 ôte aussi le siège sans brèche et la riposte (les journaux gelés se rejouent sur les données d\'avant)', () => {
  const d = lireLieu('contact'); d.riposte10 = 20; d.objectif.siege = 'sansBreche';
  const s = sansS1(d);
  assert.deepEqual([s.riposte10, s.objectif.siege], [undefined, undefined]);
  assert.deepEqual(s.objectif, { type: 'rivale', souche: 2, breche: { x0: 78, y0: 56, x1: 82, y1: 57 } }, 'l\'objectif du J2');
  assert.equal(d.objectif.siege, 'sansBreche', 'le lieu donné n\'est pas touché');
});

// ------------------------------------------------------------------------------------------------- § 2.10 la riposte

/** Azur (x 28..32, y 18..22) entre des gisements : 1, à l'ouest, où le joueur a une cellule ; 2, à l'est, libre ; 3, loin et pauvre, où
 * le joueur a une cellule hors du centre (un centre occupé n'est pas un candidat : distanceRivale) ; `nourrie` : un gisement 4 sous Azur. */
function sceneRiposte({ riposte10, nourrie = false } = {}) {
  const monde = creerMonde({ largeur: 90, hauteur: 40, graine: 1, notions: ['appel'] });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (let i = 0; i < monde.N; i++) azur.revele[i] = 1;   // (avant les gisements : ils lui sont révélés à leur pose)
  poserGisement(monde, { k: 0, x: 18, y: 20, rayon: 2, quantite: 600, richesse: 1.5 });
  poserGisement(monde, { k: 0, x: 42, y: 20, rayon: 2, quantite: 600, richesse: 1.5 });
  poserGisement(monde, { k: 0, x: 56, y: 6, rayon: 1, quantite: 0.5, richesse: 1.5 });
  if (nourrie) poserGisement(monde, { k: 0, x: 30, y: 20, rayon: 1, quantite: 600, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, y * L + x, 1);
  for (let y = 18; y <= 22; y++) for (let x = 10; x <= 16; x++) naitre(monde, joueur, y * L + x, 1);
  naitre(monde, joueur, 6 * L + 57, 1);
  placerCoeur(monde, azur, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 12);
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF('sansBreche') });
  if (riposte10 !== undefined) monde.etatJ2.lieu.riposte10 = riposte10;
  monde.tic = 4;
  return { monde, azur, L };
}
const lire = s => { const n = candidatsRivale(s.monde, s.azur.id); return listeCandidats(s.monde).slice(0, n).map(c => ({ genre: c.genre, cible: c.cible, x: c.x, y: c.y, U: c.U })); };
const cle = c => `${c.genre} ${c.cible}`;

test('S1 § 2.10 : la riposte — pendant le siège, U × 2 sur les seuls Appels d\'Azur vers un gisement non vide où le joueur a une cellule, si U > 0 ; hors siège, rien', () => {
  const sans = lire(sceneRiposte()), avec = lire(sceneRiposte({ riposte10: 20 })), triple = lire(sceneRiposte({ riposte10: 30 })), demi = lire(sceneRiposte({ riposte10: 15 }));
  assert.deepEqual(avec.map(cle), sans.map(cle), 'les mêmes candidats');
  const s = sceneRiposte(), m = s.monde, tenu = g => { for (let i = 0; i < m.N; i++) if (m.gisement[i] === g && m.proprio[i] === 1) return true; return false; };
  let doubles = 0, negatives = 0, libres = 0;
  for (let a = 0; a < sans.length; a++) {
    const c = sans[a], g = c.x >= 0 ? m.gisement[c.y * s.L + c.x] : 0;
    const vise = [G.appelGisement, G.appelEtendue, G.appelFlair].includes(c.genre) && g !== 0 && tenu(g);
    if (vise && c.U > 0) {
      doubles++;
      assert.ok(Math.abs(avec[a].U - 2 * c.U) < 1e-12, `${cle(c)} : ${avec[a].U} pour 2 × ${c.U}`);
      assert.ok(Math.abs(triple[a].U - 3 * c.U) < 1e-12 && Math.abs(demi[a].U - 1.5 * c.U) < 1e-12, `${cle(c)} : le facteur est la donnée, en dixièmes`);
    } else {
      if (vise) negatives++; else libres++;
      assert.equal(avec[a].U, c.U, `${cle(c)} (${c.x}, ${c.y}) : inchangé`);
    }
  }
  assert.ok(doubles >= 1 && negatives >= 1 && libres >= 2, JSON.stringify({ doubles, negatives, libres, sans }));
  assert.ok(sans.some(c => c.genre === G.appelGisement && c.cible === 2 && c.U > 0), 'le témoin : le gisement libre, U > 0, inchangé');
  // hors siège : Azur a une cellule sur un gisement nourri, la donnée ne change rien
  assert.deepEqual(lire(sceneRiposte({ riposte10: 20, nourrie: true })), lire(sceneRiposte({ nourrie: true })), 'hors siège');
  // la donnée à 10 (× 1) est l'absence de riposte
  assert.deepEqual(lire(sceneRiposte({ riposte10: 10 })), sans);
});

test('S1-13 : siège sans brèche et riposte — mêmes événements et même empreinte dans les trois ordres de service, matière à 1e-12 (Premier contact, 1 200 tics, Azur affamée dès le départ)', () => {
  const parties = [[1, 0], [-1, 0], [1, 1]].map(([sens, decalage]) => {
    const l = lireLieu('contact'); l.riposte10 = 20; l.objectif.siege = 'sansBreche';
    const m = chargerLieu(l, { graine: 1 });
    // le siège dès le départ : la réserve sous Azur vidée, et une goutte du joueur sur un gisement qu'Azur peut viser
    for (let i = 0; i < m.N; i++) if (m.gisement[i] !== 0 && m.gisement[i] === m.gisement[57 * m.L + 92]) m.reserve[0][i] = 0;
    m.sensRotation = sens; m.decalageRotation = decalage;
    return m;
  });
  const M0 = matiere(parties[0], 0); let mercis = 0;
  for (let t = 1; t <= 1200; t++) {
    for (const m of parties) avancer(m);
    const ev = parties.map(m => JSON.stringify(m.evenements));
    assert.equal(ev[1], ev[0], `tic ${t}`); assert.equal(ev[2], ev[0], `tic ${t}`);
    mercis += parties[0].evenements.filter(e => e.type === 'coeurAMerci').length;
    for (const m of parties) m.evenements.length = 0;
    assert.ok(Math.abs(matiere(parties[0], 0) - M0) / M0 <= 1e-12, `tic ${t} : matière`);
  }
  assert.equal(new Set(parties.map(m => empreinteMonde(m))).size, 1);
  assert.ok(mercis >= 1, `${mercis} merci`);
});
