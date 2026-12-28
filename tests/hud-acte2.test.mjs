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
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { addition, additionCourte } from '../src/interface/textes/eveil.js';
import { trameEveil, goutte, partsDeliees } from './aides/eveil-trame.mjs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const TERMES = (revenu, entretien, pertes, echanges) => ({ revenu, entretien, pertes, echanges, surplus: revenu + entretien + pertes + echanges });
const BILAN2 = { S: TERMES(15, -2, -1, 0), P: TERMES(5.2, -1, -0.8, 0) };   // surplus P : 3,4 → « P + 3 »
const COEURS2 = [
  { x: 52, y: 52, tresor: [40, 12, 0], plafond: [120, 60, 0], repu: [true, false] },
  { x: 60, y: 52, tresor: [120, 60, 0], plafond: [120, 60, 0], repu: [true, true] },
  { x: 56, y: 56, tresor: [3, 0, 0], plafond: [120, 60, 0], repu: [false, false] },
];
const vueDe = (o = {}) => creerLecteur().lire(trameEveil({ tic: 600, bilan: o.bilan ?? BILAN2, coeurs: o.coeurs ?? COEURS2, delie: o.delie ?? { n: 2, x: 14 }, corps: [...goutte(52, 52), ...partsDeliees((o.delie ?? { n: 2 }).n)] }));   // (T2b-4, décision 193 c) les parts que compte `delie` sont au corps, de cinq cellules chacune ; forme d'avant : le compte de la trame seul
// (refondu au lot S1-1d, SPEC S1 § 3.3 point 4 et S1-07 : en portrait à deux nutriments, chaque terme a son mot. Forme d'avant :
// « portrait ? additionCourte(t) : addition(t) », « + 15 − 3 = + 12 »)
const enMots = t => { const s = Math.round(t.revenu + t.entretien + t.pertes + t.echanges), r = Math.round(t.revenu); return `Revenu + ${r}\nDépensé − ${r - s}`; };   // (S1-05) sur deux lignes ; écrite d'abord avec « · », elle sortait de sa case (Revenu + 26 · Dépensé − 21)
const texteAddition = (t, portrait) => (portrait ? enMots(t) : addition(t));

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

test('J3-86 : à K = 1 (acte I), le bandeau du J2 est inchangé (pas de puces, le trésor en texte)', () => {
  const v = vueDe({ coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], repu: [true] }], bilan: { S: BILAN2.S } });
  const b = bandeau(v, 0);
  assert.equal(b.acte2, null);
  assert.equal(b.addition, addition(BILAN2.S)); assert.equal(b.tresor, 'Trésor 15 / 15 S', '(refondu, décision 249 c, T2b-19) formes d\'avant : « 15 / 15 S », et « Cœur repu » dessous'); assert.equal(b.alterne, '2 bras coupés, −14 S');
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

// Contre-épreuve du lot I1 (docs/v2/j3/contre-i1.md, défaut D1) : l'essai précédent lit les places dans la disposition du
// J1 (sans marqueur de menace) ; la page de l'acte II pose celle du J2 (principal.js : hud.disposer puis
// ecranJ2.disposer), où le marqueur de menace prend l'étage 2 de gauche (0 à 90 px) et l'objectif 189 à 369 px du même
// étage. À K = 2 et K = 3, dans les deux orientations et dans cette disposition, aucune puce ni les icônes ne coupent une
// autre place (objectif, trésor, menace, addition, boutons, feuille, carnet ; l'alternance exceptée, que les icônes
// remplacent), ni ne se coupent entre elles, et toutes restent dans l'écran ; au modèle (bandeau) comme à la page (DOM).
// Mutation qui le fait échouer : la place des icônes du portrait posée après les puces, sans borne (forme de 1adc282).
test('J3-86 : dans la disposition du J2 (marqueur de menace), à K = 2 et 3, en paysage et en portrait, ni les puces ni les icônes ne coupent l\'objectif, le trésor, la menace, l\'addition ni une autre place', () => {
  const coupe = (a, b) => Math.max(0, Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const T2 = { S: TERMES(15, -2, 0, 0), P: TERMES(5, -1, 0, 0) }, T3 = { ...T2, M: TERMES(1, -9, 0, 0) };
  const camera = banc().camera;
  for (const K of [2, 3]) {
    const coeurs = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: K === 2 ? [120, 60, 0] : [200, 80, 45], repu: [true, true, true] }];
    const v = creerLecteur().lire(trameEveil({ tic: 600, bilan: K === 2 ? T2 : T3, coeurs, delie: { n: 3, x: 20 }, corps: [...goutte(52, 52), ...partsDeliees(3)], objectif: { id: 1, progres: 0, cible: 3, fin: 6000 } }));
    for (const [L, H] of [[823, 707], [369, 905]]) {
      // le modèle : bandeau() dans la disposition du J2
      const d = disposition(L, H, { j2: true }), b = bandeau(v, 0, { portrait: d.portrait, j2: true, disposition: d });
      assert.equal(b.acte2.K, K);
      assert.equal(b.acte2.puces.length, K - 1);
      const miens = [...b.acte2.puces.map((p, j) => [`puce ${j}`, p.place]), ['icônes', b.acte2.icones.place]];
      for (const [n, r] of miens) {
        assert.ok(r.l > 0 && r.h > 0, `${L} × ${H}, K = ${K}, ${n} : une place`);
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.l <= L && r.y + r.h <= H, `${L} × ${H}, K = ${K}, ${n} dans l'écran : ${JSON.stringify(r)}`);
        for (const [m, q] of Object.entries(d.places)) {
          if (m === 'alterne') continue;
          assert.equal(coupe(r, q), 0, `${L} × ${H}, K = ${K} : ${n} ${JSON.stringify(r)} ∩ ${m} ${JSON.stringify(q)}`);
        }
      }
      for (let i = 0; i < miens.length; i++) for (let j = i + 1; j < miens.length; j++) assert.equal(coupe(miens[i][1], miens[j][1]), 0, `${L} × ${H}, K = ${K} : ${miens[i][0]} ∩ ${miens[j][0]}`);
      // la page : comme principal.js, hud.disposer puis ecranJ2.disposer, et le modèle de la disposition du J2
      const document = creerDocument(), controle = { bouton: () => true };
      const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
      hud.disposer(L, H);
      const dj = ecran.disposer(L, H);
      hud.image(modeleHud({ vue: v, etat: { nutriment: 0 }, camera, disposition: dj, notions: ['appel', 'retenue'] }));
      const boite = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });
      const racine = document.body;
      assert.ok(visible(role(racine, 'objectif')), 'l\'objectif est montré');
      const autres = ['objectif', 'menace', 'tresor', 'addition'].map(n => [n, boite(role(racine, n))]);
      const pieces = [['icônes', boite(role(racine, 'icones'))], ...[...role(racine, 'nutriments').children].map((c, j) => [`puce ${j}`, boite(c)])];
      assert.equal(pieces.length, K, `${L} × ${H}, K = ${K} : les icônes et ${K - 1} puce(s) à la page`);
      for (const [n, r] of pieces) for (const [m, q] of autres) assert.equal(coupe(r, q), 0, `page ${L} × ${H}, K = ${K} : ${n} ${JSON.stringify(r)} ∩ ${m} ${JSON.stringify(q)}`);
    }
  }
});

// Décision 82 (h) du cahier du J3 : au portrait du J2 à K = 2, la forme la plus proche de la lettre du § 2.1 de la
// partie 5, mesurée sans chevauchement et à 0 px² sur le disque (lot-i1.md, tableau des candidats ; contre-i1-b n2), est
// adoptée : la puce à l'étage 2 (x 90, la place de l'alternance), les icônes de 64 px sous la menace, en (0, 80). K = 3
// reste tel que livré (puces sous la menace en (0, 80) et (56, 80), icônes à l'alternance), tranché à I6 (J3-93). Le
// paysage ne change pas. Au modèle (bandeau) comme à la page (DOM).
// Mutation qui le fait échouer : la branche « portrait du J2 à K = 2 » ôtée de acte2Dans (forme de 5f7609c).
test('décision 82 (h) : au portrait du J2, à K = 2, la puce à l\'étage 2 (90, 40, 48 × 40) et les icônes de 64 px sous la menace (0, 80), à 0 px² sur le disque ; K = 3 et le paysage inchangés', () => {
  const T2 = { S: TERMES(15, -2, 0, 0), P: TERMES(5, -1, 0, 0) }, T3 = { ...T2, M: TERMES(1, -9, 0, 0) };
  const camera = banc().camera, sans = r => ({ x: r.x, y: r.y, l: r.l, h: r.h });
  const surDisque = (r, D) => {
    let n = 0;
    for (let i = Math.floor(r.x); i < r.x + r.l; i++) for (let j = Math.floor(r.y); j < r.y + r.h; j++) {
      const dx = i + 0.5 - D.cx, dy = j + 0.5 - D.cy;
      if (dx * dx + dy * dy < D.rayon * D.rayon) n++;
    }
    return n;
  };
  const ATTENDU = {
    '2 369': { puces: [{ x: 90, y: 40, l: 48, h: 40 }], icones: { x: 0, y: 80, l: 64, h: 40 } },
    '3 369': { puces: [{ x: 0, y: 80, l: 48, h: 40 }, { x: 56, y: 80, l: 48, h: 40 }], icones: { x: 90, y: 40, l: 90, h: 40 } },
    '2 823': { puces: [{ x: 248, y: 0, l: 48, h: 40 }], icones: { x: 90, y: 40, l: 90, h: 40 } },
    '3 823': { puces: [{ x: 248, y: 0, l: 48, h: 40 }, { x: 304, y: 0, l: 48, h: 40 }], icones: { x: 90, y: 40, l: 90, h: 40 } },
  };
  for (const K of [2, 3]) {
    const coeurs = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: K === 2 ? [120, 60, 0] : [200, 80, 45], repu: [true, true, true] }];
    const v = creerLecteur().lire(trameEveil({ tic: 600, bilan: K === 2 ? T2 : T3, coeurs, delie: { n: 3, x: 20 }, corps: [...goutte(52, 52), ...partsDeliees(3)], objectif: { id: 1, progres: 0, cible: 3, fin: 6000 } }));
    for (const [L, H] of [[823, 707], [369, 905]]) {
      const att = ATTENDU[`${K} ${L}`];
      const d = disposition(L, H, { j2: true }), b = bandeau(v, 0, { portrait: d.portrait, j2: true, disposition: d });
      assert.deepEqual(b.acte2.puces.map(p => sans(p.place)), att.puces, `${L} × ${H}, K = ${K} : places des puces (modèle)`);
      assert.deepEqual(sans(b.acte2.icones.place), att.icones, `${L} × ${H}, K = ${K} : place des icônes (modèle)`);
      if (K === 2 && d.portrait) {
        assert.equal([...att.puces, att.icones].reduce((s, r) => s + surDisque(r, d.disque), 0), 0, 'K = 2, portrait : 0 px² sur le disque');
      }
      const document = creerDocument(), controle = { bouton: () => true };
      const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
      hud.disposer(L, H);
      const dj = ecran.disposer(L, H);
      hud.image(modeleHud({ vue: v, etat: { nutriment: 0 }, camera, disposition: dj, notions: ['appel', 'retenue'] }));
      const boite = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });
      assert.deepEqual(boite(role(document.body, 'icones')), att.icones, `page ${L} × ${H}, K = ${K} : place des icônes`);
      assert.deepEqual([...role(document.body, 'nutriments').children].map(boite), att.puces, `page ${L} × ${H}, K = ${K} : places des puces`);
    }
  }
});

// Contre-épreuve du lot I1 (docs/v2/j3/contre-i1.md, mineur m2 ; mutation C5 qui survivait) : lot-i1.md § 1.3 dit que le
// nutriment choisi revient à S quand il sort du jeu ; le contrôle le tient, lu à controle.etat().nutriment après une trame
// où K est plus petit (le bandeau, lui, retombe sur S de lui-même : l'essai lit l'état du contrôle, pas le bandeau).
// Mutation qui le fait échouer : la ligne « if (nutriment > 0 && nutriment >= nutrimentsEnJeu(v)) nutriment = 0; » ôtée.
test('J3-86 : le nutriment choisi revient à S, à l\'état du contrôle, quand une trame le sort du jeu (K plus petit) ; il reste quand il y est encore', () => {
  const { ctl, soumis } = banc();
  const coeurs3 = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: [200, 80, 45] }];
  const v3 = vueDe({ coeurs: coeurs3, bilan: { S: TERMES(4, -1, 0, 0), P: TERMES(2, -2, 0, 0), M: TERMES(0, -4.6, 0, 0) } });
  ctl.trame(v3);
  assert.equal(ctl.bouton('nutriment', 2), true, 'M est en jeu à K = 3');
  assert.equal(ctl.etat().nutriment, 2);
  ctl.trame(vueDe());   // K = 2 : M sort du jeu
  assert.equal(ctl.etat().nutriment, 0, 'M sorti du jeu : retour à S');
  assert.equal(ctl.bouton('nutriment', 1), true); assert.equal(ctl.etat().nutriment, 1);
  ctl.trame(vueDe());   // K = 2 encore : P reste choisi
  assert.equal(ctl.etat().nutriment, 1, 'P encore en jeu : gardé');
  ctl.trame(vueDe({ coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] }], bilan: { S: BILAN2.S } }));   // K = 1
  assert.equal(ctl.etat().nutriment, 0, 'K = 1 : retour à S');
  assert.deepEqual(soumis, [], 'aucune commande de jeu');
});

// J3-88 (objectif), lot I2b : l'objectif abrégé du bandeau se touche ; le toucher passe par controle.bouton('objectif'),
// qui ouvre la fiche (tests/gestes-acte2.test.mjs).
test('J3-88 (objectif) : le DOM — toucher l\'objectif abrégé passe par controle.bouton(\'objectif\')', () => {
  const document = creerDocument(), boutons = [];
  const controle = { bouton: (nom, k) => { boutons.push([nom, k]); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const d = hud.disposer(823, 707), camera = banc().camera;
  hud.image(modeleHud({ vue: vueDe(), etat: {}, camera, disposition: d }));
  role(document.body, 'objectif').declencher('click');
  assert.deepEqual(boutons, [['objectif', undefined]]);
});
