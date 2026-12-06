// Test 3 du cahier des charges : déterminisme. Mêmes graine et journal → mêmes empreintes à chaque seconde ; un
// instantané pris en cours de partie et restauré dans un monde neuf continue à l'identique (500 tics) ; rejouer le
// journal d'une partie redonne la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { creerJoueurPrototype } from '../src/logique/scenes.js';
import { reference, mondeAleatoire, jouerAuHasard } from './aides.mjs';

// la partie de référence, avec une coupe à 150 s ; rend l'empreinte de chaque seconde
function partieReference(tics, o = {}) {
  const { monde, org, joueur } = reference(o), empreintes = [];
  for (let t = 0; t < tics; t++) {
    joueur.tic();
    if (t === 1500) soumettre(monde, { type: 'couper', org: org.id, x0: 50, y0: 40, x1: 70, y1: 50 });
    avancer(monde);
    if (monde.tic % 10 === 0) empreintes.push(empreinteMonde(monde));
  }
  return { monde, org, empreintes };
}
// copie d'un instantané par JSON (comme une sauvegarde) : les tableaux typés sont écrits comme des listes
const versJSON = s => JSON.stringify(s, (k, v) => ArrayBuffer.isView(v) ? { __t: v.constructor.name, v: Array.from(v) } : v);
const depuisJSON = t => JSON.parse(t, (k, v) => v && v.__t ? new globalThis[v.__t](v.v) : v);

test('déterminisme : mêmes graine et journal, mêmes empreintes à chaque seconde (partie de référence)', () => {
  const a = partieReference(2400), b = partieReference(2400);
  assert.equal(a.empreintes.length, 240);
  assert.deepEqual(a.empreintes, b.empreintes);
  assert.equal(new Set(a.empreintes).size, a.empreintes.length, 'l\'empreinte change à chaque seconde');
  const c = partieReference(300, { graine: 8 });
  assert.notDeepEqual(c.empreintes, a.empreintes.slice(0, 30), 'une autre graine donne une autre partie');
});

test('déterminisme : parties à graine (deux organismes, deux nutriments, commandes au hasard) rejouées à l\'identique', () => {
  const jouer = graine => { const { monde, alea } = mondeAleatoire(graine), e = []; jouerAuHasard(monde, alea, 800, () => { if (monde.tic % 10 === 0) e.push(empreinteMonde(monde)); }); return { monde, e }; };
  const a = jouer(4), b = jouer(4);
  assert.deepEqual(a.e, b.e);
  assert.ok(a.monde.journal.length > 10, `des commandes ont été jouées (${a.monde.journal.length})`);
});

test('déterminisme : un instantané restauré dans un monde neuf continue à l\'identique pendant 500 tics', () => {
  const { monde, org, joueur } = reference();
  for (let t = 0; t < 1600; t++) { joueur.tic(); if (t === 1200) soumettre(monde, { type: 'couper', org: 1, x0: 40, y0: 30, x1: 60, y1: 45 }); avancer(monde); }
  const photo = versJSON(instantane(monde)), avant = empreinteMonde(monde);
  const suite = [];
  for (let t = 0; t < 500; t++) { joueur.tic(); if (t === 250) soumettre(monde, { type: 'couper', org: 1, x0: 55, y0: 40, x1: 65, y1: 50 }); avancer(monde); if (monde.tic % 10 === 0 || t === 499) suite.push(empreinteMonde(monde)); }
  const neuf = reference({ graine: 99 });          // un monde neuf, avec les mêmes règles
  restaurer(neuf.monde, depuisJSON(photo));
  assert.equal(empreinteMonde(neuf.monde), avant);
  const joueur2 = creerJoueurPrototype(neuf.monde, neuf.monde.organismes[1]), suite2 = [];
  for (let t = 0; t < 500; t++) { joueur2.tic(); if (t === 250) soumettre(neuf.monde, { type: 'couper', org: 1, x0: 55, y0: 40, x1: 65, y1: 50 }); avancer(neuf.monde); if (neuf.monde.tic % 10 === 0 || t === 499) suite2.push(empreinteMonde(neuf.monde)); }
  assert.ok(suite.length >= 50);
  assert.deepEqual(suite2, suite);
  assert.ok(org.n > 100);
});

test('déterminisme : rejouer le journal d\'une partie redonne la partie', () => {
  const { monde, alea } = mondeAleatoire(5);
  const empreintes = [];
  jouerAuHasard(monde, alea, 900, () => { if (monde.tic % 10 === 0) empreintes.push(empreinteMonde(monde)); });
  const journal = monde.journal.map(c => ({ ...c }));
  assert.ok(journal.length > 10);
  const rejeu = mondeAleatoire(5).monde, e2 = [];
  let c = 0;
  for (let t = 0; t < 900; t++) {
    while (c < journal.length && journal[c].tic === t) { const { tic, ...commande } = journal[c++]; soumettre(rejeu, commande); }
    avancer(rejeu);
    if (rejeu.tic % 10 === 0) e2.push(empreinteMonde(rejeu));
  }
  assert.deepEqual(e2, empreintes);
  // et la partie de référence, rejouée depuis son journal, sans le joueur scripté
  const ref = partieReference(1800), rj = reference().monde, jr = ref.monde.journal;
  let r = 0;
  for (let t = 0; t < 1800; t++) { while (r < jr.length && jr[r].tic === t) { const { tic, ...commande } = jr[r++]; soumettre(rj, commande); } avancer(rj); }
  assert.equal(empreinteMonde(rj), empreinteMonde(ref.monde));
});

test('déterminisme : un instantané est fait de données simples ; passé par JSON brut, il continue la partie à l\'identique (300 tics)', () => {
  const { monde, joueur } = reference();
  for (let t = 0; t < 900; t++) { joueur.tic(); avancer(monde); }
  const s = instantane(monde);
  const typés = []; const parcourir = (v, chemin) => { if (ArrayBuffer.isView(v)) typés.push(chemin); else if (Array.isArray(v)) v.forEach((x, i) => parcourir(x, `${chemin}[${i}]`)); else if (v && typeof v === 'object') for (const c of Object.keys(v)) parcourir(v[c], `${chemin}.${c}`); };
  parcourir(s, 's');
  assert.deepEqual(typés.slice(0, 5), [], 'aucun tableau typé dans un instantané');
  const texte = JSON.stringify(s), avant = empreinteMonde(monde);
  const suite = [];
  for (let t = 0; t < 300; t++) { joueur.tic(); avancer(monde); suite.push(empreinteMonde(monde)); }
  const neuf = reference({ graine: 99 });
  restaurer(neuf.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(neuf.monde), avant);
  const joueur2 = creerJoueurPrototype(neuf.monde, neuf.monde.organismes[1]), suite2 = [];
  for (let t = 0; t < 300; t++) { joueur2.tic(); avancer(neuf.monde); suite2.push(empreinteMonde(neuf.monde)); }
  assert.deepEqual(suite2, suite);
});

test('déterminisme : restaurer refuse un instantané faux (type, longueur, valeur) avec une erreur claire, sans toucher au monde', () => {
  const { monde, joueur } = reference();
  for (let t = 0; t < 300; t++) { joueur.tic(); avancer(monde); }
  const bon = JSON.stringify(instantane(monde));
  const cible = reference({ graine: 3 }).monde, empreinteCible = empreinteMonde(cible);
  const fautes = [
    ['champ en objet (tableau typé passé par JSON)', s => { s.champs.m = Object.fromEntries(s.champs.m.map((v, i) => [i, v])); }],
    ['champ trop court', s => { s.champs.m.pop(); }],
    ['valeur non finie', s => { s.champs.m[5] = null; }],
    ['entier attendu', s => { s.champs.tissu[7] = 0.5; }],
    ['entier hors du type', s => { s.champs.proprio[7] = 300; }],
    ['champ par nutriment absent', s => { s.champs.phi = [s.champs.phi[0].slice(0, 3)]; }],
    ['champ manquant', s => { delete s.champs.vol; }],
    ['liste hors de la maille', s => { s.organismes[0].liste[0] = -4; }],
    ['liste qui ne dit pas comme proprio', s => { const i = s.organismes[0].liste[0]; s.champs.proprio[i] = 0; }],
    ['nombre de cellules faux', s => { s.organismes[0].n += 1; }],
    ['brûlé faux', s => { s.brule = 'beaucoup'; }],
    ['tic faux', s => { s.tic = -1; }],
  ];
  for (const [quoi, abimer] of fautes) {
    const s = JSON.parse(bon); abimer(s);
    assert.throws(() => restaurer(cible, s), /instantané/, quoi);
    assert.equal(empreinteMonde(cible), empreinteCible, `${quoi} : le monde n'a pas changé`);
  }
  assert.doesNotThrow(() => restaurer(cible, JSON.parse(bon)));
});
