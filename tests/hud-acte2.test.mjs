// J3-86 Bandeau de l'acte II (cahier du jalon 3, partie 5 § 2.1 et § 10.A ; conception l. 1043 ; lot I1), sous Node avec
// tests/aides/dom.mjs. À K ≥ 2, l'étage 1 de gauche ne porte que l'addition complète du nutriment choisi (S au départ) ;
// les autres nutriments passent en puces « P + 3 » (surplus du dernier pouls arrondi, au ton de son signe, 48 × 40 px au
// moins), qui changent de nutriment au toucher sans commande de jeu ; le trésor passe en jauges (une par nutriment,
// trésor sur plafond) ; « Cœur repu » et la ligne Délié en icônes chiffrées. Portrait : l'addition raccourcie à l'étage
// 1, les puces à l'étage 2 de gauche, avant les icônes. Trames fabriquées à K = 2 et K = 3, surplus positif, nul et
// négatif. À K = 1 (acte I), le bandeau du J2 est inchangé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bandeau, disposition, modeleHud, creerHud, STYLE, TEXTE_MIN, PUCE_TOUCHER, ETAGE } from '../src/interface/hud.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { addition, additionCourte } from '../src/interface/textes/eveil.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const TERMES = (revenu, entretien, pertes, echanges) => ({ revenu, entretien, pertes, echanges, surplus: revenu + entretien + pertes + echanges });
const BILAN2 = { S: TERMES(15, -2, -1, 0), P: TERMES(5.2, -1, -0.8, 0) };   // surplus P : 3,4 → « P + 3 »
const COEURS2 = [
  { x: 52, y: 52, tresor: [40, 12, 0], plafond: [120, 60, 0], repu: [true, false] },
  { x: 60, y: 52, tresor: [120, 60, 0], plafond: [120, 60, 0], repu: [true, true] },
  { x: 56, y: 56, tresor: [3, 0, 0], plafond: [120, 60, 0], repu: [false, false] },
];
const vueDe = (o = {}) => creerLecteur().lire(trameEveil({ tic: 600, bilan: o.bilan ?? BILAN2, coeurs: o.coeurs ?? COEURS2, delie: o.delie ?? { n: 2, x: 14 } }));
const texteAddition = (t, portrait) => (portrait ? additionCourte(t) : addition(t));

test('J3-86 : à K = 2, l\'étage 1 ne porte que l\'addition du nutriment choisi (S au départ) ; une puce par autre nutriment, au surplus arrondi et au ton de son signe', () => {
  const v = vueDe();
  for (const portrait of [false, true]) {
    const b = bandeau(v, 0, { portrait });
    assert.ok(b.acte2, 'le bandeau de l\'acte II');
    assert.equal(b.acte2.K, 2); assert.equal(b.acte2.nutriment, 0, 'S au départ');
    assert.equal(b.addition, texteAddition(BILAN2.S, portrait), 'l\'addition de S');
    assert.deepEqual(b.acte2.puces.map(p => [p.k, p.lettre, p.texte, p.ton]), [[1, 'P', 'P + 3', 'hausse']]);
    const c = bandeau(v, 0, { portrait, nutriment: 1 });
    assert.equal(c.addition, texteAddition(BILAN2.P, portrait), 'l\'addition de P');
    assert.deepEqual(c.acte2.puces.map(p => [p.k, p.lettre, p.texte, p.ton]), [[0, 'S', 'S + 12', 'hausse']]);
  }
  // surplus négatif, nul (arrondi à 0), et le nutriment choisi hors du jeu revient à S
  const neg = bandeau(vueDe({ bilan: { S: BILAN2.S, P: TERMES(1, -2.6, -0.8, 0) } }), 0);
  assert.deepEqual(neg.acte2.puces.map(p => [p.texte, p.ton]), [['P − 2', 'baisse']]);
  const nul = bandeau(vueDe({ bilan: { S: BILAN2.S, P: TERMES(1, -0.7, -0.6, 0.1) } }), 0);
  assert.deepEqual(nul.acte2.puces.map(p => [p.texte, p.ton]), [['P ± 0', 'neutre']]);
  assert.equal(bandeau(v, 0, { nutriment: 2 }).acte2.nutriment, 0);
});

test('J3-86 : à K = 3, deux puces ; une jauge par nutriment égale à trésor sur plafond à 1 % près ; icônes chiffrées (cœurs repus, Délié)', () => {
  const coeurs = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: [200, 80, 45], repu: [false, true, true] }, { x: 60, y: 52, tresor: [200, 80, 45], plafond: [200, 80, 45], repu: [true, true, false] }];
  const bilan = { S: TERMES(4, -1, 0, 0), P: TERMES(2, -2, 0, 0), M: TERMES(0, -4.6, 0, 0) };
  const v = vueDe({ coeurs, bilan, delie: { n: 3, x: 20 } });
  const b = bandeau(v, 0, { nutriment: 1 });
  assert.equal(b.acte2.K, 3);
  assert.equal(b.addition, addition(bilan.P));
  assert.deepEqual(b.acte2.puces.map(p => [p.k, p.texte, p.ton]), [[0, 'S + 3', 'hausse'], [2, 'M − 5', 'baisse']]);
  // les jauges : celles du premier cœur (le trésor du bandeau du J2), une par nutriment
  assert.equal(b.acte2.jauges.length, 3);
  b.acte2.jauges.forEach((j, k) => {
    assert.equal(j.k, k); assert.equal(j.lettre, 'SPM'[k]);
    assert.ok(Math.abs(j.part - coeurs[0].tresor[k] / coeurs[0].plafond[k]) <= 0.01, `jauge ${k} : ${j.part}`);
    assert.equal(j.texte, `${coeurs[0].tresor[k]} ${'SPM'[k]}`);
  });
  // les icônes : cœurs repus dans le nutriment choisi (P : les deux), corps déliés du champ 13
  assert.deepEqual(b.acte2.icones, { repus: 2, delies: 3 });
  assert.equal(bandeau(v, 0, { nutriment: 2 }).acte2.icones.repus, 1);
  assert.equal(bandeau(v, 0, { nutriment: 0 }).acte2.icones.repus, 1);
  // à K ≥ 2, ni le texte du trésor ni l'alternance « Cœur repu » / Délié : jauges et icônes les remplacent
  assert.equal(b.tresor, null); assert.equal(b.alterne, null);
  // à K = 2 : deux jauges, les repus de S comptés sur les trois cœurs (deux)
  const v2 = bandeau(vueDe(), 0);
  assert.equal(v2.acte2.jauges.length, 2); assert.deepEqual(v2.acte2.icones, { repus: 2, delies: 2 });
});

test('J3-86 : à K = 1 (acte I), le bandeau du J2 est inchangé (pas de puces, le trésor en texte, l\'alternance)', () => {
  const v = vueDe({ coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], repu: [true] }], bilan: { S: BILAN2.S } });
  const b = bandeau(v, 0);
  assert.equal(b.acte2, null);
  assert.equal(b.addition, addition(BILAN2.S)); assert.equal(b.tresor, '15 / 15 S'); assert.equal(b.alterne, 'Cœur repu');
});

test('J3-86 : les puces mesurent au moins 48 × 40 px, en paysage à l\'étage 1 après l\'addition, en portrait à l\'étage 2 de gauche avant les icônes ; aucun texte sous 14 px', () => {
  const coeurs = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: [200, 80, 45] }];
  const v = vueDe({ coeurs, bilan: { S: TERMES(1, 0, 0, 0), P: TERMES(1, 0, 0, 0), M: TERMES(1, 0, 0, 0) } });
  for (const [L, H] of [[823, 707], [369, 905]]) {
    const d = disposition(L, H), b = bandeau(v, 0, { portrait: d.portrait }), A = d.places.addition, I = b.acte2.icones.place;
    assert.equal(b.acte2.puces.length, 2);
    b.acte2.puces.forEach((p, j) => {
      const r = p.place;
      assert.ok(r.l >= PUCE_TOUCHER && r.h >= 40, `${L} × ${H}, puce ${j} : ${r.l} × ${r.h}`);
      assert.ok(r.x >= 0 && r.x + r.l <= L, `${L} × ${H}, puce ${j} dans l'écran`);
      if (d.portrait) assert.equal(r.y, ETAGE, 'portrait : étage 2');
      else { assert.equal(r.y, 0, 'paysage : étage 1'); assert.ok(r.x >= A.x + A.l, 'après l\'addition'); }
      if (j > 0) assert.ok(r.x >= b.acte2.puces[j - 1].place.x + b.acte2.puces[j - 1].place.l, 'les puces ne se chevauchent pas');
    });
    if (d.portrait) assert.ok(I.x >= b.acte2.puces[1].place.x + b.acte2.puces[1].place.l && I.y === ETAGE, 'portrait : les icônes après les puces');
  }
  const tailles = [...STYLE.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]));
  assert.ok(tailles.every(t => t >= TEXTE_MIN), `tailles : ${tailles.join(', ')}`);
  for (const classe of ['nutriment', 'jauge', 'icone']) assert.match(STYLE, new RegExp(`\\.${classe}\\s*\\{[^}]*font-size:\\s*1[4-9]px`), `.${classe} : 14 px au moins`);
  // les textes neufs passent le relevé du lexique
  const b = bandeau(v, 0);
  for (const s of [...b.acte2.puces.map(p => p.texte), ...b.acte2.jauges.map(j => j.texte)]) { const m = relever(s); assert.equal(m.length, 0, decrireManques(s, m)); }
});

function banc() {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 52, cy: 52, rayon: 30 });
  const soumis = [], lances = [];
  const ctl = creerControle({ camera, notions: ['appel', 'retenue'], soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  return { camera, ctl, soumis, lances };
}

test('J3-86 : toucher une puce change le nutriment choisi, sans commande de jeu ; le modèle suit ; une puce hors du jeu est refusée', () => {
  const { camera, ctl, soumis, lances } = banc(), v = vueDe();
  ctl.trame(v);
  assert.equal(ctl.etat().nutriment, 0, 'S au départ');
  const d = disposition(823, 707);
  const m0 = modeleHud({ vue: v, etat: ctl.etat(), camera, disposition: d, notions: ['appel', 'retenue'] });
  assert.equal(m0.bandeau.addition, addition(BILAN2.S));
  assert.equal(ctl.bouton('nutriment', 1), true);
  assert.equal(ctl.etat().nutriment, 1);
  const m1 = modeleHud({ vue: v, etat: ctl.etat(), camera, disposition: d, notions: ['appel', 'retenue'] });
  assert.equal(m1.bandeau.addition, addition(BILAN2.P));
  assert.deepEqual(m1.bandeau.acte2.puces.map(p => p.texte), ['S + 12']);
  assert.equal(ctl.bouton('nutriment', 0), true); assert.equal(ctl.etat().nutriment, 0);
  assert.equal(ctl.bouton('nutriment', 2), false, 'M n\'est pas en jeu à K = 2');
  assert.equal(ctl.bouton('nutriment', -1), false);
  assert.equal(ctl.etat().nutriment, 0);
  assert.deepEqual(soumis, [], 'aucune commande de jeu'); assert.deepEqual(lances, [], 'aucun fantôme');
});

test('J3-86 : le DOM — une puce par autre nutriment (son texte, son ton), les jauges et les icônes ; toucher la puce passe par controle.bouton(\'nutriment\', k)', () => {
  const document = creerDocument(), boutons = [];
  const controle = { bouton: (nom, k) => { boutons.push([nom, k]); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const d = hud.disposer(823, 707), v = vueDe(), camera = banc().camera;
  hud.image(modeleHud({ vue: v, etat: { nutriment: 0 }, camera, disposition: d }));
  const racine = document.body, puces = chercher(role(racine, 'nutriments'), e => e.getAttribute('data-nutriment') !== null);
  assert.ok(visible(role(racine, 'nutriments')));
  assert.deepEqual(puces.map(p => [p.textContent, p.getAttribute('data-ton')]), [['P + 3', 'hausse']]);
  const jauges = chercher(role(racine, 'jauges'), e => e.getAttribute('data-jauge') !== null);
  assert.deepEqual(jauges.map(j => j.textContent), ['40 S', '12 P']);
  assert.equal(role(racine, 'icones').textContent.replace(/\s+/g, ''), '22');
  assert.ok(!visible(role(racine, 'alterne')), 'l\'alternance du J2 cachée à K ≥ 2');
  puces[0].declencher('click');
  assert.deepEqual(boutons, [['nutriment', 1]]);
  // à K = 1 : rien de l'acte II
  hud.image(modeleHud({ vue: vueDe({ coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] }], bilan: { S: BILAN2.S } }), etat: {}, camera, disposition: d }));
  assert.ok(!visible(role(racine, 'nutriments')) && !visible(role(racine, 'jauges')) && !visible(role(racine, 'icones')));
});
