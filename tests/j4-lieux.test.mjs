// PLASMODE v2 — J4-44, données des lieux des actes III et IV et table de leurs notions (cahier du J4, § 2.5, § 4.2,
// § 4.5, § 4.9) ; lot L11, tâche 2 : la ligne du Noir (src/logique/lieux/noir.json, fiche § 4.9.1).
//
// Points de la mesure, pour Le noir :
//   1. noir.json passe verifierLieu ; un champ inconnu et une nature inconnue lèvent une erreur nommée ;
//   2. au plus 3 notions neuves ; chacune a sa ligne `necessite` et sa règle `regles` présente dans le JSON du lieu
//      (table des notions des actes III et IV, src/logique/lieux/notions-actes34.json, vérifiée par verifierNotions avec
//      celle des actes I et II) ;
//   3. aucune métrique (objectif, objectifVariante) ne nomme une notion de NOMS_NOTIONS ;
//   4. les quantités et positions de la table du § 4.9.1, recopiée ici, sont celles du JSON ;
//   5. le lieu se charge par chargerLieu et pose 60 cellules de départ (une goutte de 60) ; la borne de 2 s se mesure
//      hors de npm test (règle 6 du § 8 : aucun temps dans les essais ; docs/v2/j4/lot-l11-2.md) ;
//   6. au plus 4 organismes (ORGANISMES_MAX) ; la rivale porte le numéro qui suit le joueur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const lire = chemin => JSON.parse(readFileSync(new URL(chemin, racine), 'utf8'));
const noir = () => lire('src/logique/lieux/noir.json');

// La table du § 4.9.1 (repères), recopiée : numéro, position, quantité (un gisement de rayon 2 couvre 13 cellules :
// parCellule 23 → 299 ; 55 → 715 ; 76 → 988 ; 12 → 156), nature et odorat.
const REPERES = [
  { numero: 0, x: 57, y: 57, quantite: 299 },
  { numero: 1, x: 75, y: 50, quantite: 715 }, { numero: 2, x: 40, y: 72, quantite: 715 }, { numero: 7, x: 86, y: 24, quantite: 715 },
  { numero: 3, x: 57, y: 28, quantite: 299 },
  { numero: 4, x: 78, y: 82, colonie: { capacite: 120, taux1000: 150 } },
  { numero: 5, x: 92, y: 66, quantite: 988 }, { numero: 6, x: 22, y: 82, quantite: 988 }, { numero: 8, x: 102, y: 57, quantite: 988 },
  { numero: 9, x: 22, y: 30, quantite: 156, calcite: true }, { numero: 10, x: 30, y: 14, quantite: 156, calcite: true },
  { numero: 11, x: 57, y: 100, quantite: 715 },
];

test('J4-44 (1) : noir.json passe verifierLieu ; un champ inconnu et une nature inconnue lèvent une erreur nommée', async () => {
  const { verifierLieu } = await import('../src/logique/lieux/charger.js');
  assert.equal(verifierLieu(noir()), true);
  const inconnu = noir(); inconnu.brouillard = 3;
  assert.throws(() => verifierLieu(inconnu), e => e instanceof RangeError && /brouillard/.test(e.message), 'un champ inconnu est nommé');
  const nature = noir(); nature.gisements[9].nature = 'soufre';
  assert.throws(() => verifierLieu(nature), e => e instanceof RangeError && /nature du gisement 9/.test(e.message) && /soufre/.test(e.message));
  // les clés d'un gisement sont aussi vérifiées (un champ inconnu dans un gisement est nommé)
  const gis = noir(); gis.gisements[1].brillance = 2;
  assert.throws(() => verifierLieu(gis), e => e instanceof RangeError && /brillance/.test(e.message) && /gisement 1/.test(e.message));
});

test('J4-44 (2) : table des notions du Noir, au plus 3 neuves, chacune avec sa nécessité et sa règle dans le JSON du lieu', async () => {
  const { verifierNotions, NOMS_NOTIONS } = await import('../src/logique/lieux/charger.js');
  const t12 = lire('src/logique/lieux/notions.json'), t34 = lire('src/logique/lieux/notions-actes34.json');
  assert.ok(verifierNotions({ lieux: [...t12.lieux, ...t34.lieux] }), 'la table des actes III et IV suit celle des actes I et II');
  const l = t34.lieux.find(x => x.nom === 'noir');
  assert.ok(l, 'la ligne du Noir');
  assert.deepEqual(l.neuves, ['oeil'], 'une notion neuve, l\'Œil (§ 4.9.1, nécessité)');
  assert.ok(l.neuves.length <= 3);
  // la phrase de la courbe, mot pour mot (§ 4.9.1, « Nécessité »)
  assert.equal(l.necessite.oeil, 'Vue à 6 cellules, et les calcites n\'ont pas d\'odeur : seul le cône d\'un Œil, à 25 cellules, les révèle');
  const d = noir();
  for (const n of l.neuves) {
    assert.ok(NOMS_NOTIONS.includes(n), `${n} est une notion connue`);
    assert.ok(d.notions.includes(n), `${n} est ouverte au lieu`);
    const chemin = l.regles[n];
    assert.equal(typeof chemin, 'string');
    const v = chemin.split('.').reduce((o, c) => (o === undefined || o === null ? undefined : o[c]), d);
    assert.notEqual(v, undefined, `la règle de ${n} (${chemin}) est présente dans le JSON du lieu`);
    assert.ok(Array.isArray(l.criteres[n]) && l.criteres[n].length > 0);
  }
});

test('J4-44 (3) : aucune métrique du Noir ne nomme une notion de NOMS_NOTIONS', async () => {
  const { NOMS_NOTIONS, verifierLieu } = await import('../src/logique/lieux/charger.js');
  const d = noir(), noms = [];
  const parcourir = v => { if (typeof v === 'string') noms.push(v); else if (Array.isArray(v)) v.forEach(parcourir); else if (v && typeof v === 'object') for (const [c, e] of Object.entries(v)) { noms.push(c); parcourir(e); } };
  parcourir(d.objectif); parcourir(d.objectifVariante);
  assert.deepEqual(noms.filter(n => NOMS_NOTIONS.includes(n)), []);
  const faux = noir(); faux.objectif = { ...faux.objectif, oeil: 1 };
  assert.throws(() => verifierLieu(faux), /nomme « oeil »/);
});

test('J4-44 (4) : la table du § 4.9.1 recopiée est celle de noir.json', () => {
  const d = noir();
  assert.equal(d.nom, 'noir'); assert.equal(d.rang, 10); assert.equal(d.acte, 3); assert.equal(d.nutriments, 3);
  assert.deepEqual([d.largeur, d.hauteur], [114, 114]);
  assert.deepEqual(d.murs, { boiteRonde: { cx: 57, cy: 57, rayon: 55 } }, 'boîte ronde, sans mur intérieur');
  assert.deepEqual(d.depart, { x: 57, y: 57 }); assert.equal(d.goutte, 60); assert.equal(d.vue, 6);
  assert.deepEqual(d.plafond, [200, 80, 45]); assert.equal(d.fin, 7200);
  assert.deepEqual(d.departSimule.journal.map(e => [e.tic, e.commande.x, e.commande.y, e.commande.typeAppel]), [[0, 42, 40, 'etendue'], [0, 38, 50, 'etendue']]);
  assert.equal(d.departSimule.tics, 1200);
  assert.equal(d.gisements.length, REPERES.length);
  for (const r of REPERES) {
    const g = d.gisements[r.numero];
    assert.deepEqual([g.x, g.y, g.rayon], [r.x, r.y, 2], `gisement ${r.numero} : position`);
    if (r.colonie) { assert.deepEqual(g.colonie, r.colonie, 'colonie de P, capacité 120, r 0,15 par pouls'); continue; }
    assert.equal(g.parCellule * 13, r.quantite, `gisement ${r.numero} : quantité`);
    if (r.calcite) { assert.equal(g.nature, 'calcite'); assert.equal(g.k, 2); assert.equal(g.odorat, 0); }
    else { assert.equal(g.nature, undefined); assert.equal(g.odorat, 6); }
  }
  // les calcites sont à 30 cellules au moins de tout autre gisement (§ 4.9.1)
  for (const c of [9, 10]) for (const g of d.gisements) if (g.numero !== 9 && g.numero !== 10) {
    const a = d.gisements[c];
    assert.ok(Math.hypot(a.x - g.x, a.y - g.y) >= 30, `calcite ${c} à 30 cellules au moins du gisement ${g.numero}`);
  }
  assert.deepEqual(d.objectif, { type: 'revele', gisements: [1, 2, 3, 4, 5, 6, 7, 8], n: 6, calcites: [9, 10], dCalibre: 100 });
  assert.deepEqual(d.objectifVariante, { ...d.objectif, dCalibre: 0 });
  assert.equal(d.rivales.length, 1);
  const az = d.rivales[0];
  assert.deepEqual([az.souche, az.numero, az.depart.x, az.depart.y, az.goutte, az.gisementSous, az.humeur, az.genome], [2, 2, 57, 100, 60, 11, 0, 'sauvage']);
  assert.equal(d.observateur, null);
});

test('J4-44 (5, 6) : chargerLieu pose 60 cellules de départ ; au plus 4 organismes, la rivale au numéro qui suit le joueur', async () => {
  const { chargerLieu } = await import('../src/logique/lieux/charger.js');
  const { ORGANISMES_MAX } = await import('../src/logique/monde.js');
  const m = chargerLieu(noir(), { graine: 1, jouerDepart: false });
  assert.equal(m.tic, 0);
  assert.equal(m.organismes[1].n, 60, 'la goutte de 60 cellules du joueur');
  assert.ok(m.organismes.length - 1 <= ORGANISMES_MAX && ORGANISMES_MAX === 4);
  assert.equal(m.organismes.length - 1, 2, 'le joueur et Azur');
  assert.equal(m.organismes[2].etatJ2.souche, 2, 'Azur au numéro 2');
  assert.equal(m.organismes[2].n, 60);
  assert.equal(m.etat.acte, 3); assert.equal(m.K, 3);
});
