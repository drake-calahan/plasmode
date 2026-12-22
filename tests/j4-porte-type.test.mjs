// PLASMODE v2 — l'état porté type des actes III et IV (cahier du J4, § 3.18 ; décision ouverte 21, adoptée au § 0.5 ;
// J4-16 (d) et J4-17 (forme) ; lot K4, écrit et vu échouer en tête du lot).
//
// etatPorteType(acte) (src/jeu/porte-type.js) rend l'état porté type de l'acte 3 ou 4, gelé, lu dans
// assets/arene/porte-type.json (marqué « provisoire » jusqu'à la fusion qui livre L7 L'étau sur j3). Sa forme est celle de
// `campagne.porte` (src/jeu/campagne.js : porterDe, porterActeII), plus les champs des actes III et IV (héritages, trésor
// apporté, jetons, Léviathan en souche 5), qui n'ont pas encore d'octet dans le bloc de campagne (bloc version 3, lot H4).
//
// Les volets (§ 3.18, « Test ») :
//   (a) etatPorteType(3) survit à l'aller-retour du bloc de sauvegarde (ecrireBlocCampagneII, lireBlocCampagneII), champ
//       par champ ; les champs sans octet avant le bloc version 3 sont nommés (CHAMPS_SANS_OCTET) et vérifiés perdus, non
//       tus ; les valeurs gelées sont celles du tableau du § 3.18 ;
//   (b) chaque lieu des actes III et IV livré (docs/v2/j4/livraisons.json) se charge depuis l'état type et joue 600 tics
//       deux fois à la même empreinte ; au lot K4, aucun lieu n'est livré : l'état type se charge dans Le dédale (dernier
//       lieu livré de l'acte II) et y joue 600 tics deux fois à la même empreinte, ce qui éprouve sa forme ;
//   (c) une campagne factice, partie d'un bloc d'acte II fabriqué par ecrireBlocCampagneII, porte un état de même forme
//       (mêmes clés, hors CHAMPS_SANS_OCTET), dont chaque valeur est dans ses bornes (verifierPorte) ; le trésor y est au
//       plus le plafond de l'acte III (PLAFONDS[3] de src/logique/coeur.js) ;
//   (d) l'état type et celui de (c) donnent le même tic 0 au Noir, aux flottants près, sauf le génome : le volet s'ouvre
//       quand Le noir est livré (lot L11) ; avant, il vérifie que Le noir n'est pas au registre des livraisons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const lire = chemin => JSON.parse(readFileSync(new URL(chemin, racine), 'utf8'));

// Le tableau du § 3.18, recopié ici (l'essai ne relit pas porte-type.json pour savoir ce qu'il doit contenir).
const UNIFORMES = { profil: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], marques: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0] };
const EPARGNEE = { sort: 'epargnee', humeur: 0 };
const ATTENDU = {
  3: {
    genome: [0, 0, 0, 0, 0, 0, 0, 0], greffes: [0, 0], acquis: 0,
    heritages: ['provision', 'souvenirSel', 'jeton'], tresor: [60, 30, 0], jetons: 4, habSel: 0.5,
    rivales: { 2: EPARGNEE, 3: EPARGNEE, 4: EPARGNEE, 5: null },
  },
  4: {
    // l'Arborescence (greffe 1, Azur) en case 9 : greffes[0] (cases 9 et 10 du génome, org.greffes, corps.js) ; acquise
    // (bit 24 = 23 + 1, evolution/acquis.js)
    genome: [0, 0, 0, 0, 0, 0, 0, 0], greffes: [1, 0], acquis: 1 << 24,
    heritages: ['provision', 'souvenirSel', 'jeton'], tresor: [100, 40, 22.5], jetons: 4, habSel: 0.5,
    rivales: { 2: EPARGNEE, 3: EPARGNEE, 4: EPARGNEE, 5: EPARGNEE },
  },
};
// les champs de l'état type qui n'ont pas d'octet dans le bloc de campagne de l'acte II (version 2) : le bloc version 3
// (§ 3.13.2, lot H4) les écrira
const CHAMPS_SANS_OCTET = ['heritages', 'tresor', 'jetons', 'rivales.5'];

async function modules() {
  const pt = await import('../src/jeu/porte-type.js');
  const campagne = await import('../src/jeu/campagne.js');
  return { ...pt, ...campagne };
}

test('J4-16 (d), § 3.18 (a) : etatPorteType(3) et etatPorteType(4) rendent les valeurs du § 3.18, gelées, « provisoire »', async () => {
  const { etatPorteType, PORTE_TYPE } = await modules();
  const json = lire('assets/arene/porte-type.json');
  assert.equal(json.provisoire, true, 'porte-type.json est marqué « provisoire » jusqu\'à la fusion qui livre L7');
  assert.deepEqual(PORTE_TYPE, json, 'la copie de src/jeu/porte-type.js (lue par le navigateur, qui ne charge pas assets/) est celle du fichier');
  for (const acte of [3, 4]) {
    const p = etatPorteType(acte), a = ATTENDU[acte];
    assert.ok(Object.isFrozen(p) && Object.isFrozen(p.genome) && Object.isFrozen(p.rivales) && Object.isFrozen(p.tresor), `acte ${acte} : gelé`);
    for (const c of ['genome', 'greffes', 'acquis', 'heritages', 'tresor', 'jetons', 'habSel', 'rivales']) assert.deepEqual(p[c], a[c], `acte ${acte} : ${c}`);
    assert.deepEqual(p.profil, UNIFORMES.profil, `acte ${acte} : profil uniforme (une offerte et une obtenue par catégorie de fin)`);
    assert.deepEqual(p.marques, UNIFORMES.marques, `acte ${acte} : marques du lieu à 0 (porterDe), une marque de campagne par catégorie de fin`);
    assert.equal(p.marquesDepuisPioche, 0);
    assert.equal(p.expressionEnAttente, null);
    assert.deepEqual(p.azur, EPARGNEE, `acte ${acte} : azur suit rivales[2] (forme de porterActeII)`);
    assert.equal(etatPorteType(acte), p, 'le même objet gelé à chaque appel');
  }
  for (const faux of [0, 1, 2, 5, '3', null, undefined]) assert.throws(() => etatPorteType(faux), RangeError, `acte ${faux}`);
});

test('J4-16 (d), § 3.18 (a) : etatPorteType(3) survit à l\'aller-retour du bloc de campagne, champ par champ ; les champs sans octet sont nommés', async () => {
  const { etatPorteType, ecrireBlocCampagneII, lireBlocCampagneII, TAILLE_BLOC_CAMPAGNE_II, CHAMPS_SANS_OCTET: nommes } = await modules();
  assert.deepEqual(nommes, CHAMPS_SANS_OCTET, 'porte-type.js nomme les champs qui attendent le bloc version 3 (lot H4)');
  for (const acte of [3, 4]) {
    const p = etatPorteType(acte), vue = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
    // la campagne au rang 10 : l'acte II fini (LIEUX_CAMPAGNE.length), le rang le plus haut que le bloc de l'acte II tient
    ecrireBlocCampagneII({ rang: 10, graine: 7, essais: 0, porte: p }, vue, 0);
    const c = lireBlocCampagneII(vue, 0);
    assert.equal(c.rang, 10);
    const q = c.porte;
    const sansOctet = new Set(CHAMPS_SANS_OCTET.map(n => n.split('.')[0]));
    for (const cle of Object.keys(p)) {
      if (cle === 'provisoire') continue;
      if (cle === 'rivales') { for (const s of [2, 3, 4]) assert.deepEqual(q.rivales[s], p.rivales[s], `acte ${acte} : rivales.${s}`); continue; }
      if (sansOctet.has(cle)) { assert.equal(q[cle], undefined, `acte ${acte} : ${cle} n'a pas d'octet avant le bloc version 3`); continue; }
      assert.deepEqual(q[cle], p[cle], `acte ${acte} : ${cle}`);
    }
    assert.equal(q.rivales[5], undefined, `acte ${acte} : le Léviathan (souche 5) n'a pas d'octet avant le bloc version 3`);
  }
});

test('J4-16 (d), § 3.18 (b) : chaque lieu livré des actes III et IV joue 600 tics deux fois à la même empreinte depuis l\'état type ; au lot K4, Le dédale', async (t) => {
  const { etatPorteType } = await modules();
  const { creerPartie, avancerPartie, empreintePartie } = await import('../src/jeu/partie.js');
  const { lireLivraisonsJ4, LIEUX_J4 } = await import('../tools/verif-j4.mjs');
  const jouer = (d, porte) => {
    const P = creerPartie(d, { graine: 1, porte });
    const e0 = empreintePartie(P);
    avancerPartie(P, 600);
    return [e0, empreintePartie(P)];
  };
  const livres = lireLivraisonsJ4().map(l => l.lieu);
  t.diagnostic(`lieux livrés des actes III et IV : ${livres.join(', ') || 'aucun'}`);
  for (const lieu of livres) {
    const L = LIEUX_J4.find(l => l.lieu === lieu);
    const d = lire(`src/logique/lieux/${lieu}.json`);
    assert.deepEqual(jouer(d, etatPorteType(L.acte)), jouer(d, etatPorteType(L.acte)), `${lieu} : même empreinte au tic 0 et au tic 600`);
  }
  // la forme : l'état type se charge dans un lieu de l'acte II (le seul chargeur qui existe au lot K4) et le jeu reste
  // déterministe ; la partie part bien de l'état type (Azur épargnée, habSel, profil)
  const dedale = lire('src/logique/lieux/dedale.json');
  const a = jouer(dedale, etatPorteType(3)), b = jouer(dedale, etatPorteType(3));
  assert.deepEqual(a, b, 'Le dédale depuis etatPorteType(3) : même empreinte au tic 0 et au tic 600');
  assert.notEqual(a[0], jouer(dedale, null)[0], 'l\'état type change la partie du tic 0 (il est appliqué)');
});

test('J4-16 (d), § 3.18 (c) : une campagne factice partie d\'un bloc d\'acte II fabriqué porte un état de même forme, dans ses bornes, trésor au plus le plafond de l\'acte III', async () => {
  const { etatPorteType, verifierPorte, ecrireBlocCampagneII, lireBlocCampagneII, TAILLE_BLOC_CAMPAGNE_II } = await modules();
  const { PLAFONDS } = await import('../src/logique/coeur.js');
  assert.deepEqual(PLAFONDS[3], [200, 80, 45]);
  // l'état d'acte II fabriqué, dans la forme que porterActeII écrit : un génome non sauvage, une greffe en case 10, Azur
  // épargnée, Carmin dévorée, le Lichen jamais rencontré, des marques et un profil quelconques
  const porteII = {
    genome: [1, 0, 2, 0, 0, 3, 0, 0], expressionEnAttente: null, marques: [0, 0, 0, 0, 0, 0, 0, 3, 1, 0, 2, 4, 0, 1],
    profil: [3, 2, 1, 4, 2, 1, 1, 1, 0, 2, 1, 0], azur: { sort: 'epargnee', humeur: 2 }, devoresAPorter: 1,
    rivales: { 2: { sort: 'epargnee', humeur: 2 }, 3: { sort: 'devoree', humeur: 0 }, 4: null },
    lampeEvitee: 1, fievre: 0, marquesDepuisPioche: 2, habSel: Math.fround(0.375),
    acquis: (1 << 0) | (1 << 7) | (1 << 17) | (1 << 25), greffes: [0, 2], greffeOfferte: 0, fusionFaite: 0,
  };
  const vue = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
  ecrireBlocCampagneII({ rang: 10, graine: 3, essais: 2, porte: porteII }, vue, 0);
  const factice = lireBlocCampagneII(vue, 0).porte;
  const type = etatPorteType(3);
  const sansOctet = new Set(CHAMPS_SANS_OCTET.map(n => n.split('.')[0]));
  const cles = o => Object.keys(o).filter(c => c !== 'provisoire' && !sansOctet.has(c)).sort();
  assert.deepEqual(cles(factice), cles(type), 'même forme : les clés de l\'état type sont celles du porté relu, hors des champs sans octet');
  assert.deepEqual(Object.keys(type.rivales).sort(), ['2', '3', '4', '5']);
  // le porté factice, complété des champs qu'il n'a pas encore (ceux de l'état type), est dans ses bornes
  const complet = { ...factice, heritages: type.heritages, tresor: type.tresor, jetons: type.jetons, rivales: { ...factice.rivales, 5: null } };
  assert.deepEqual(verifierPorte(complet, 3), [], 'le porté factice est dans ses bornes');
  for (const acte of [3, 4]) assert.deepEqual(verifierPorte(etatPorteType(acte), acte), [], `etatPorteType(${acte}) est dans ses bornes`);
  for (const acte of [3, 4]) for (let k = 0; k < 3; k++) assert.ok(etatPorteType(acte).tresor[k] <= PLAFONDS[3][k], `acte ${acte} : trésor ${k} au plus le plafond de l'acte III`);
  // les bornes mordent : chaque valeur hors bornes est nommée
  const hors = (champ, valeur) => verifierPorte({ ...etatPorteType(3), [champ]: valeur }, 3);
  assert.deepEqual(hors('tresor', [201, 30, 0]), ['tresor']);
  assert.deepEqual(hors('tresor', [60, -1, 0]), ['tresor']);
  assert.deepEqual(hors('genome', [0, 0, 0, 4, 0, 0, 0, 0]), ['genome']);
  assert.deepEqual(hors('genome', [0, 0, 0]), ['genome']);
  assert.deepEqual(hors('habSel', 1.5), ['habSel']);
  assert.deepEqual(hors('jetons', 7), ['jetons']);
  assert.deepEqual(hors('heritages', ['provision', 'provision', 'jeton']), ['heritages']);
  assert.deepEqual(hors('heritages', ['provision', 'jeton']), ['heritages']);
  assert.deepEqual(hors('heritages', ['provision', 'jeton', 'autre']), ['heritages']);
  assert.deepEqual(hors('greffes', [8, 0]), ['greffes']);
  assert.deepEqual(hors('rivales', { 2: { sort: 'epargnee', humeur: 6 }, 3: null, 4: null, 5: null }), ['rivales']);
  assert.deepEqual(hors('rivales', { 2: { sort: 'inconnu', humeur: 0 }, 3: null, 4: null, 5: null }), ['rivales']);
  assert.deepEqual(hors('profil', [1, 1, 1]), ['profil']);
  assert.deepEqual(hors('marques', [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 256]), ['marques']);
});

test('J4-16 (d), § 3.18 (d) : l\'état type et le porté de (c) donnent le même tic 0 au Noir, sauf le génome ; ouvert à la livraison du Noir (L11)', async (t) => {
  const { lireLivraisonsJ4 } = await import('../tools/verif-j4.mjs');
  const livre = lireLivraisonsJ4().some(l => l.lieu === 'noir');
  // Au lot K4, Le noir n'est pas livré (src/logique/lieux/noir.json n'existe pas) : le volet attend le lot L11, qui écrit
  // ici la comparaison du tic 0 (la trame de creerPartie(noir, { porte: etatPorteType(3) }) contre celle du porté de (c)
  // passé par campagne-actes34.js, aux flottants près, hors des colonnes du génome). Inscrire Le noir livré sans l'avoir
  // écrite fait échouer cet essai.
  t.diagnostic(livre ? 'Le noir est livré' : 'Le noir n\'est pas livré : le volet (d) s\'ouvre au lot L11');
  assert.equal(livre, false, 'Le noir est livré : écrire le volet (d) (lot L11) avant de l\'inscrire à docs/v2/j4/livraisons.json');
});
