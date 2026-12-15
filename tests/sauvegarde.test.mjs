import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync, constants as zlib } from 'node:zlib';
import { encoder, decoder, comprimer, decomprimer } from '../src/jeu/sauvegarde.js';
import { creerStockage, supportMemoire, supportNavigateur } from '../src/jeu/stockage.js';
import { creerMonde, champ, champOrganisme, etape, executeur, aLaNaissance, auDeces, creerOrganisme, arete, ajouter, retirer, ordre, soumettre, avancer,
  empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { creerAlea, empreinte } from '../src/logique/alea.js';

// ---------------------------------------------------------------- un monde jouet (celui de tests/monde.test.mjs, avec un peu plus d'état simple)

function mondeJouet(graine = 1, L = 24, H = 16) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: 2 });
  champ(monde, 'charge', { nutriment: true });
  champ(monde, 'lien', { par: 'arete' });
  champ(monde, 'sol', { nutriment: true, vivant: false });
  champ(monde, 'age', { type: Int32Array, defaut: -1 });
  champOrganisme(monde, 'envie');
  aLaNaissance(monde, (m, org, i) => { m.age[i] = m.tic; for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === org.id) m.lien[arete(m, i, d)] = 1; });
  auDeces(monde, (m, org, i) => { for (let k = 0; k < m.K; k++) m.sol[k][i] += m.charge[k][i]; org.etat.morts = (org.etat.morts || 0) + 1; org.etat.dernier = { tic: m.tic, cellule: i }; });
  executeur(monde, 'naitre', (m, c) => { if (ajouter(m, m.organismes[c.org], c.i)) { m.charge[0][c.i] = 1; m.apporte[0] += 1; } });
  executeur(monde, 'mourir', (m, c) => { retirer(m, c.i); });
  etape(monde, 'bruler', m => { for (const org of ordre(m)) for (let a = 0; a < org.n; a++) { const i = org.liste[a], x = 0.125 * m.charge[0][i] * m.alea.suivant(); m.charge[0][i] -= x; m.brule[0] += x; org.envie[i] += x; } });
  etape(monde, 'compter', m => { m.etat.secondes = (m.etat.secondes || 0) + 1; m.etat.saison = ['été', 'hiver 🌨️'][m.etat.secondes % 2]; }, { periode: 10, phase: 3 });
  creerOrganisme(monde, { nom: 'un', joueur: true, parametres: { a: 1, liste: [1, 2] } });
  creerOrganisme(monde, { nom: 'deux', etat: { humeur: 'curieuse' } });
  return monde;
}
const libre = (m, alea) => { for (;;) { const i = alea.entier(m.N); if (!m.mur[i]) return i; } };
function jouer(monde, tics, graineJoueur) {
  const alea = creerAlea(graineJoueur), empreintes = [];
  for (let t = 0; t < tics; t++) {
    for (let c = 0; c < 3; c++) soumettre(monde, { type: 'naitre', org: 1 + alea.entier(2), i: libre(monde, alea) });
    if (t % 3 === 0) soumettre(monde, { type: 'mourir', i: libre(monde, alea) });
    avancer(monde); empreintes.push(empreinteMonde(monde));
  }
  return empreintes;
}
// la partie de référence des essais : le monde jouet joué 200 tics, et son instantané encodé (calculé une fois)
const partieJouee = () => { const m = mondeJouet(2); jouer(m, 200, 6); return m; };
// la sauvegarde encode la forme compacte de l'instantané : ses champs restent des tableaux typés (monde.js, instantane)
const COMPACT = { tableaux: true };
let memoire;
const octetsPartie = () => memoire ??= encoder(instantane(partieJouee(), COMPACT));

// ---------------------------------------------------------------- outils

// Égalité stricte de deux instantanés : mêmes clés dans le même ordre, mêmes valeurs (−0 et NaN comptent), mêmes types
// de tableaux et mêmes octets.
function identiques(a, b, chemin = 'instantané') {
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    assert.ok(ArrayBuffer.isView(a) && ArrayBuffer.isView(b), `${chemin} : tableau typé des deux côtés`);
    assert.equal(a[Symbol.toStringTag], b[Symbol.toStringTag], `${chemin} : type du tableau`);
    assert.equal(a.length, b.length, `${chemin} : longueur`);
    assert.deepEqual(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), new Uint8Array(b.buffer, b.byteOffset, b.byteLength), `${chemin} : octets`);
  } else if (Array.isArray(a) || Array.isArray(b)) {
    assert.ok(Array.isArray(a) && Array.isArray(b), `${chemin} : liste des deux côtés`);
    assert.equal(a.length, b.length, `${chemin} : longueur`);
    a.forEach((v, i) => identiques(v, b[i], `${chemin}[${i}]`));
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    assert.deepEqual(Object.keys(a), Object.keys(b), `${chemin} : clés`);
    for (const cle of Object.keys(a)) identiques(a[cle], b[cle], `${chemin}.${cle}`);
  } else assert.ok(Object.is(a, b), `${chemin} : ${String(a)} au lieu de ${String(b)}`);
}
const allerRetour = valeur => { const relue = decoder(encoder(valeur)); identiques(relue, valeur); return relue; };
const refus = motif => ({ message: new RegExp(`^sauvegarde : .*${motif}`, 's') });   // toute erreur de ce module dit d'où elle vient

// Les pièces d'un fichier, d'après le format : en-tête de 16 octets (signature, version, taille totale, taille de la
// description), description en JSON, zone des tableaux à partir du multiple de 8 suivant, somme de contrôle sur 4 octets.
function pieces(octets) {
  const vue = new DataView(octets.buffer, octets.byteOffset, octets.byteLength), tailleDescription = vue.getUint32(12, true);
  const debut = 16 + tailleDescription + (-(16 + tailleDescription) & 7);
  return { vue, version: vue.getUint32(4, true), total: vue.getUint32(8, true), tailleDescription, debut, fin: octets.length - 4,
    description: new TextDecoder().decode(octets.subarray(16, 16 + tailleDescription)), somme: vue.getUint32(octets.length - 4, true) };
}
// Fabrique un fichier bien formé en surface (en-tête exact, somme de contrôle juste) autour d'une description et d'une
// zone de tableaux quelconques : de quoi présenter au décodeur des contenus hostiles qu'il ne peut pas écarter d'avance.
function fabriquer(description, zone = new Uint8Array(0), { version = 1, tailleDescription } = {}) {
  const texte = typeof description === 'string' ? new TextEncoder().encode(description) : description;
  const debut = 16 + texte.length + (-(16 + texte.length) & 7), fin = debut + zone.length;
  const octets = new Uint8Array(fin + 4), vue = new DataView(octets.buffer);
  octets.set([0x50, 0x4C, 0x53, 0x4D]); vue.setUint32(4, version, true); vue.setUint32(8, octets.length, true); vue.setUint32(12, tailleDescription ?? texte.length, true);
  octets.set(texte, 16); octets.set(zone, debut);
  vue.setUint32(fin, empreinte(octets.subarray(0, fin)), true);
  return octets;
}
const renvoi = (type, longueur, position) => `{"$tableau":{"type":${JSON.stringify(type)},"longueur":${longueur},"position":${position}}}`;
const hexa = octets => Array.from(octets, o => o.toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- la partie écrite et relue

test('sauvegarde : une partie de 200 tics, écrite puis relue dans un monde neuf, continue à l\'identique', () => {
  const m = partieJouee(), photo = instantane(m, COMPACT), octets = encoder(photo);
  assert.ok(octets instanceof Uint8Array && octets.length > 30000, `${octets.length} octets`);
  const relue = decoder(octets);
  identiques(relue, photo);
  assert.deepEqual(relue, photo);
  const n = restaurer(mondeJouet(99), relue);
  assert.equal(empreinteMonde(n), empreinteMonde(m));
  assert.deepEqual(jouer(n, 200, 12), jouer(m, 200, 12), 'les deux mondes continuent à l\'identique pendant 200 tics');
  assert.equal(n.tic, 400); assert.deepEqual(n.journal, m.journal); assert.deepEqual(n.etat, m.etat);
  assert.deepEqual(n.organismes[2].etat, m.organismes[2].etat);
  assert.deepEqual(encoder(instantane(n, COMPACT)), encoder(instantane(m, COMPACT)), 'et leurs sauvegardes sont les mêmes, octet pour octet');
});

test('sauvegarde : le fichier suit le format annoncé (signature, version, tailles, description, tableaux alignés sur 8, somme)', () => {
  const photo = { nom: 'été', t: new Uint8Array([1, 2, 3]), vide: new Float32Array(0), u: new Int16Array([-2]), f: new Float64Array([1.5]), fin: [new Uint8Array([9])] };
  const octets = encoder(photo), p = pieces(octets);
  assert.equal(String.fromCharCode(...octets.subarray(0, 4)), 'PLSM');
  assert.equal(p.version, 1); assert.equal(p.total, octets.length);
  assert.equal(p.description, '{"nom":"été","t":{"$tableau":{"type":"Uint8Array","longueur":3,"position":0}},"vide":{"$tableau":{"type":"Float32Array","longueur":0,"position":8}},'
    + '"u":{"$tableau":{"type":"Int16Array","longueur":1,"position":8}},"f":{"$tableau":{"type":"Float64Array","longueur":1,"position":16}},"fin":[{"$tableau":{"type":"Uint8Array","longueur":1,"position":24}}]}');
  assert.equal(p.tailleDescription, p.description.length + 2, 'la description est en UTF-8 : « é » y tient deux octets');
  assert.equal(p.debut % 8, 0); assert.equal(p.fin, p.debut + 32, 'quatre tableaux non vides, chacun dans sa tranche de 8 octets');
  // les octets des tableaux, petit-boutistes, le reste à zéro
  assert.equal(hexa(octets.subarray(p.debut, p.fin)), '0102030000000000' + 'feff000000000000' + '000000000000f83f' + '0900000000000000');
  for (let i = 16 + p.tailleDescription; i < p.debut; i++) assert.equal(octets[i], 0, 'bourrage à zéro entre la description et les tableaux');
  // la somme de contrôle est l'empreinte (FNV-1a sur 32 bits) de tout ce qui la précède
  assert.equal(p.somme, empreinte(octets.subarray(0, p.fin)));
  assert.deepEqual(fabriquer(p.description, octets.subarray(p.debut, p.fin)), octets, 'l\'outil des essais fabrique le même fichier');
  // un fichier de référence, octet pour octet : le format ne change pas sans changer de numéro de version
  assert.equal(hexa(encoder({ a: 1, t: new Uint16Array([0x1234, 0xABCD]) })),
    '504c534d' + '01000000' + '6c000000' + '49000000'
    + hexa(new TextEncoder().encode('{"a":1,"t":{"$tableau":{"type":"Uint16Array","longueur":2,"position":0}}}')) + '00000000000000'
    + '3412cdab00000000' + 'db973a5c');
});

test('sauvegarde : deux encodages du même instantané sont identiques, et rien n\'est partagé avec l\'instantané ni avec le fichier', () => {
  const photo = instantane(partieJouee(), COMPACT), octets = encoder(photo);
  assert.deepEqual(encoder(photo), octets);
  const relue = decoder(octets), temoin = decoder(octets);
  octets.fill(0xAA);                                             // le fichier peut être écrasé : l'instantané relu n'en dépend pas
  identiques(relue, temoin);
  relue.champs.charge[0].fill(7); relue.organismes[0].liste[0] = -5;
  identiques(decoder(encoder(photo)), temoin);                   // et modifier un instantané relu ne touche ni le fichier ni l'original
  for (const tableau of [relue.champs.mur, relue.champs.lien, relue.brule, relue.organismes[1].envie]) {
    assert.equal(tableau.byteOffset, 0); assert.equal(tableau.buffer.byteLength, tableau.byteLength, 'chaque tableau relu a son propre tampon');
  }
});

// ---------------------------------------------------------------- tout ce qu'un instantané peut contenir

test('sauvegarde : tous les types de tableaux typés, valeurs extrêmes comprises (−0, NaN, infinis, au bit près)', () => {
  const alea = creerAlea(77);
  const types = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array];
  if (globalThis.Float16Array) types.push(globalThis.Float16Array);
  const photo = { hasard: {}, vides: {}, extremes: {
    f64: new Float64Array([-0, 0, NaN, Infinity, -Infinity, Number.MIN_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE, Number.EPSILON, 0.1, -1 / 3]),
    f32: new Float32Array([-0, NaN, Infinity, -Infinity, 1.401298464324817e-45, 3.4028234663852886e38, 0.1]),
    // des NaN qui portent une charge, silencieux ou non : ils doivent revenir tels quels
    nan64: new Float64Array(new BigUint64Array([0x7FF8000000000001n, 0xFFF0000000000001n, 0x7FF4DEADBEEF0001n, 0x8000000000000000n]).buffer),
    nan32: new Float32Array(new Uint32Array([0x7FC00001, 0xFF800001, 0x7FA00000, 0x80000000]).buffer),
    i64: new BigInt64Array([-(2n ** 63n), 2n ** 63n - 1n, -1n, 0n]), u64: new BigUint64Array([2n ** 64n - 1n, 0n, 1n]),
    i32: new Int32Array([-(2 ** 31), 2 ** 31 - 1, -1]), u32: new Uint32Array([2 ** 32 - 1, 0]), i16: new Int16Array([-32768, 32767]), u16: new Uint16Array([65535, 0x0102]),
    i8: new Int8Array([-128, 127]), u8: new Uint8Array([255, 0]), u8c: new Uint8ClampedArray([255, 0, 128]),
  } };
  for (const Type of types) {
    const t = new Type(1 + alea.entier(40)), octets = new Uint8Array(t.buffer);
    for (let i = 0; i < octets.length; i++) octets[i] = alea.entier(256);   // des motifs de bits quelconques
    photo.hasard[Type.name] = t; photo.vides[Type.name] = new Type(0);
  }
  const relue = allerRetour(photo);
  assert.deepEqual(relue, photo);
  assert.ok(Object.is(relue.extremes.f64[0], -0) && Number.isNaN(relue.extremes.f64[2]) && relue.extremes.f64[3] === Infinity && relue.extremes.f64[4] === -Infinity);
  assert.equal(new BigUint64Array(relue.extremes.nan64.buffer)[2], 0x7FF4DEADBEEF0001n);
  for (const Type of types) { assert.ok(relue.hasard[Type.name] instanceof Type); assert.equal(relue.vides[Type.name].length, 0); assert.ok(relue.vides[Type.name] instanceof Type); }
  // un tableau typé seul, une liste de tableaux, un tableau au fond d'objets imbriqués
  allerRetour(new Float64Array([1, 2, 3])); allerRetour(new Uint8Array(0));
  allerRetour([new Uint8Array([1]), new Uint8Array([2, 3]), [new Int32Array([4])]]);
  allerRetour({ a: { b: { c: [{ d: new Float32Array([0.5]) }] } } });
});

test('sauvegarde : données simples vides, imbriquées, booléens, null', () => {
  for (const valeur of [{}, [], '', 0, 1, -1, true, false, null, 'texte', [[]], [{}], { a: {} }, { a: [] }, [null, true, false, 0, ''], 1e21, 1e-7, 123456789.12345679, 2 ** 53, -(2 ** 53) - 2, 5e-324, 1.7976931348623157e308])
    allerRetour(valeur);
  allerRetour({ L: 24, H: 16, joueur: true, nom: 'un', rien: null, etat: { secondes: 20, liste: [1, [2, [3, [4, { cinq: [5] }]]]], vide: {}, autre: [] }, organismes: [{ id: 1, P: { a: 0.1 } }, { id: 2, P: {} }] });
  // 64 niveaux d'imbrication passent, c'est la limite
  let profond = 'fond'; for (let n = 0; n < 64; n++) profond = n % 2 ? [profond] : { a: profond };
  allerRetour(profond);
});

test('sauvegarde : textes et clés accentués, émojis, caractères difficiles', () => {
  const textes = ['été', 'cœur', 'Ça va où ?', 'naïve façon', '🦠', '👩‍🔬 fait pousser 🌱', '日本語', 'عربى', 'a\u0000b', 'ligne\nautre\ttab', 'guillemet " et barre \\', '  ', '﻿début',
    '\uD83E', '\uDDA0\uD83E', 'x'.repeat(10000), '🦠'.repeat(3000), '$tableau', '$nombre', '__proto__'];
  const relue = allerRetour({ textes, cles: Object.fromEntries(textes.map((t, i) => [t, i])), 'clé accentuée': { 'sous-clé 🌿': ['é', 'è'] }, '': 'clé vide' });
  assert.equal(relue.textes[3], 'naïve façon'); assert.equal(relue.textes[4], '🦠'); assert.equal(relue.textes[13], '\uD83E', 'même une moitié d\'émoji revient telle quelle');
  // la description est bien de l'UTF-8 : on y retrouve le texte tel quel
  assert.ok(pieces(encoder({ mot: 'cœur 🦠' })).description.includes('cœur 🦠'));
});

test('sauvegarde : les nombres non finis et −0 des données simples survivent aussi', () => {
  const relue = allerRetour({ a: NaN, b: Infinity, c: -Infinity, d: -0, e: 0, liste: [NaN, -0, Infinity, [-Infinity], { f: -0 }], P: { portee: Infinity } });
  assert.ok(Number.isNaN(relue.a) && relue.b === Infinity && relue.c === -Infinity && Object.is(relue.d, -0) && Object.is(relue.e, 0));
  for (const nombre of [NaN, Infinity, -Infinity, -0]) assert.ok(Object.is(decoder(encoder(nombre)), nombre));
  // dans le fichier, ils sont notés à part : le JSON reste du JSON
  assert.equal(pieces(encoder([NaN, -0, Infinity, -Infinity, 0])).description, '[{"$nombre":"NaN"},{"$nombre":"-0"},{"$nombre":"Infinity"},{"$nombre":"-Infinity"},0]');
});

test('sauvegarde : les clés d\'un objet gardent leur ordre, quel qu\'il soit', () => {
  const alea = creerAlea(31);
  const cles = ['z', 'a', 'é', 'M', 'tic', 'L', '10', '2', '-1', '01', '1.5', ' ', 'à', '🌱', 'constructor', 'toString', 'hasOwnProperty', '__proto__x'];
  for (let essai = 0; essai < 50; essai++) {
    const ordre = cles.slice(); for (let i = ordre.length - 1; i > 0; i--) { const j = alea.entier(i + 1); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
    const objet = {}; ordre.forEach((cle, i) => { objet[cle] = i % 3 ? i : { [ordre[(i + 1) % ordre.length]]: i, [ordre[i]]: [i] }; });
    const relu = allerRetour(objet);                             // `identiques` compare les clés dans l'ordre
    assert.deepEqual(Object.keys(relu), Object.keys(objet));
  }
  // des clés qui ressemblent aux marques du format, ou au prototype : ce sont des clés comme les autres
  const pieges = [{ $tableau: { type: 'Uint8Array', longueur: 1, position: 0 } }, { $nombre: 'NaN' }, { $objet: { a: 1 } }, { $objet: { $objet: { $tableau: 1 } } }, { $inconnu: 1 },
    { $tableau: 1, autre: 2 }, { $: 0 }, { a: { $nombre: '-0' }, b: [{ $tableau: null }] }, JSON.parse('{"__proto__":{"a":1},"b":2}'), JSON.parse('{"a":{"__proto__":null}}'), { constructor: 1, prototype: 2 }];
  for (const piege of pieges) allerRetour(piege);
  const relu = allerRetour(JSON.parse('{"__proto__":{"polluee":true}}'));
  assert.ok(Object.hasOwn(relu, '__proto__') && Object.getPrototypeOf(relu) === Object.prototype && ({}).polluee === undefined);
  // un objet sans prototype est un objet simple ; il revient en objet ordinaire
  const nu = Object.assign(Object.create(null), { a: 1, b: [2] });
  assert.deepEqual(decoder(encoder(nu)), { a: 1, b: [2] });
});

test('sauvegarde : des vues sur un tampon partagé, avec un décalage, s\'écrivent et se relisent', () => {
  const tampon = new ArrayBuffer(64); new Uint8Array(tampon).set(Array.from({ length: 64 }, (_, i) => 255 - 3 * i));
  const photo = { a: new Float64Array(tampon, 8, 3), b: new Uint8Array(tampon, 3, 5), c: new Int16Array(tampon, 34, 4), d: new Uint8Array(tampon, 61), e: new Float32Array(tampon, 4, 0),
    f: new Uint32Array(tampon, 12, 2), morceau: new Float64Array(tampon).subarray(2, 5) };
  const relue = allerRetour(photo);
  assert.deepEqual(Array.from(relue.b), [246, 243, 240, 237, 234]); assert.deepEqual(Array.from(relue.d), [72, 69, 66]);
  for (const tableau of Object.values(relue)) { assert.equal(tableau.byteOffset, 0); assert.equal(tableau.buffer.byteLength, tableau.byteLength); }
  // deux vues de la même mémoire donnent deux tableaux indépendants
  relue.a[0] = 0; assert.notEqual(relue.morceau[0], 0);
  // un tampon partagé entre fils d'exécution s'écrit de même ; un Buffer de Node est un Uint8Array comme un autre
  const partage = new Int32Array(new SharedArrayBuffer(32), 8, 4); partage.set([1, -2, 3, -4]);
  assert.deepEqual(decoder(encoder({ partage })), { partage: new Int32Array([1, -2, 3, -4]) });
  assert.deepEqual(decoder(encoder({ b: Buffer.from([1, 2, 3]) })), { b: new Uint8Array([1, 2, 3]) });
  // et le fichier lui-même peut être une vue décalée dans un tampon plus grand, ou un Buffer
  const octets = encoder(photo);
  for (const decalage of [1, 3, 8, 13]) {
    const grand = new Uint8Array(octets.length + 32).fill(0xEE); grand.set(octets, decalage);
    identiques(decoder(grand.subarray(decalage, decalage + octets.length)), photo);
  }
  identiques(decoder(Buffer.from(octets)), photo);
  identiques(decoder(Buffer.concat([Buffer.from([7, 7, 7]), Buffer.from(octets)]).subarray(3)), photo);
});

test('sauvegarde : ce qui ne peut pas s\'écrire est refusé en disant où', () => {
  class Chose { constructor() { this.a = 1; } }
  const refuses = { 'undefined': { a: undefined }, 'trou dans une liste': [1, , 3], 'fonction': { f() {} }, 'symbole': { s: Symbol('x') }, 'grand entier': { g: 10n }, 'date': { d: new Date(0) },
    'Map': { m: new Map() }, 'Set': { s: new Set() }, 'DataView': { v: new DataView(new ArrayBuffer(8)) }, 'ArrayBuffer': { t: new ArrayBuffer(8) }, 'objet de classe': new Chose(),
    'expression': { r: /x/ }, 'racine indéfinie': undefined, 'promesse': [Promise.resolve(1)], 'erreur': { e: new Error('x') }, 'objet enveloppe': { n: new Number(3) } };
  for (const [nom, valeur] of Object.entries(refuses)) assert.throws(() => encoder(valeur), { name: 'TypeError', ...refus('non enregistrable') }, nom);
  assert.throws(() => encoder({ organismes: [{ etat: { 'clé': [0, undefined] } }] }), refus('organismes\\[0\\]\\.etat\\.clé\\[1\\]'));
  assert.throws(() => encoder({ a: { b: new Map() } }), refus('a\\.b.*Map'));
  assert.throws(() => encoder(() => {}), refus('la racine'));
  // une structure qui se contient elle-même, ou trop profonde
  const boucle = { nom: 'boucle', liste: [] }; boucle.liste.push({ retour: boucle });
  assert.throws(() => encoder(boucle), { name: 'RangeError', ...refus('imbrication') });
  let profond = 'fond'; for (let n = 0; n < 65; n++) profond = [profond];
  assert.throws(() => encoder(profond), { name: 'RangeError', ...refus('imbrication') });
});

// Transfère le tampon d'un tableau (à un worker, par exemple) : le tableau reste, détaché, sans plus aucun octet lisible.
const detacher = t => { structuredClone(t.buffer, { transfer: [t.buffer] }); return t; };

test('sauvegarde : un tableau dont le tampon a été transféré est refusé clairement, à l\'écriture, à la lecture et à la compression', async () => {
  assert.throws(() => encoder({ etat: { champ: detacher(new Float64Array(4)) } }), { name: 'TypeError', ...refus('non enregistrable à etat\\.champ \\(Float64Array détaché') });
  assert.throws(() => encoder([1, detacher(new Uint8Array(0))]), { name: 'TypeError', ...refus('à \\[1\\] \\(Uint8Array détaché') }, 'même vide');
  assert.throws(() => decoder(detacher(encoder({ a: 1 }))), { name: 'TypeError', ...refus('decoder .*transféré') });
  await assert.rejects(comprimer(detacher(new Uint8Array(8))), { name: 'TypeError', ...refus('comprimer .*transféré') });
  await assert.rejects(decomprimer(detacher(Uint8Array.of(0, 1, 2))), { name: 'TypeError', ...refus('decomprimer .*transféré') });
  // un tableau sur un tampon partagé ne se transfère pas : il s'écrit comme les autres
  assert.deepEqual(decoder(encoder({ p: new Uint8Array(new SharedArrayBuffer(2)) })), { p: new Uint8Array(2) });
});

test('sauvegarde : une partie de plus de 256 Mio est refusée avant toute copie', () => {
  // le même tableau d'un mégaoctet, renvoyé 257 fois : 257 Mio à écrire, mais un seul mégaoctet réservé par l'essai
  const morceau = new Uint8Array(1 << 20);
  assert.throws(() => encoder({ petit: new Uint8Array(3), liste: Array(257).fill(morceau) }), { name: 'RangeError', ...refus('trop grande') });
  assert.equal(decoder(encoder(Array(3).fill(morceau))).length, 3, 'sous la borne, tout passe');
});

// ---------------------------------------------------------------- les refus du décodeur

test('sauvegarde : refus d\'une signature fausse, d\'une version inconnue, d\'un fichier tronqué à n\'importe quelle longueur', () => {
  const octets = octetsPartie();
  const change = (position, valeur) => { const copie = octets.slice(); copie[position] = valeur; return copie; };
  for (let position = 0; position < 4; position++) assert.throws(() => decoder(change(position, octets[position] + 1)), { name: 'Error', ...refus('signature') });
  assert.throws(() => decoder(new TextEncoder().encode('Ceci est un texte, pas une partie.')), refus('signature'));
  assert.throws(() => decoder(new Uint8Array(4096)), refus('signature'));
  for (const version of [0, 2, 3, 255, 256, 0x01000000]) {
    const copie = octets.slice(); new DataView(copie.buffer).setUint32(4, version, true);
    assert.throws(() => decoder(copie), { name: 'Error', ...refus(`version.*\\(${version}\\)`) });
  }
  assert.throws(() => decoder(fabriquer('{"a":1}', undefined, { version: 2 })), refus('version'), 'même avec une somme de contrôle juste');
  for (let longueur = 0; longueur < octets.length; longueur++) {
    assert.throws(() => decoder(octets.subarray(0, longueur)), { name: 'Error', ...refus('tronqué') }, `longueur ${longueur}`);
  }
  // des octets en trop ne passent pas non plus
  const long = new Uint8Array(octets.length + 1); long.set(octets);
  assert.throws(() => decoder(long), refus('trop long'));
  // ce qui n'est pas une suite d'octets
  for (const autre of [undefined, null, 'PLSM', [80, 76, 83, 77], octets.buffer, new DataView(octets.buffer), new Uint16Array(8), {}])
    assert.throws(() => decoder(autre), { name: 'TypeError', ...refus('octets') });
});

test('sauvegarde : un bit retourné n\'importe où est refusé (200 positions tirées au sort, puis chaque zone du fichier)', () => {
  const alea = creerAlea(404), octets = octetsPartie(), p = pieces(octets);
  const attendu = position => position < 4 ? 'signature' : position < 8 ? 'version' : position < 12 ? '(tronqué|trop long)' : 'somme de contrôle';
  const retourner = (position, bit) => {
    const copie = octets.slice(); copie[position] ^= 1 << bit;
    assert.throws(() => decoder(copie), { name: 'Error', ...refus(attendu(position)) }, `bit ${bit} de l'octet ${position}`);
  };
  for (let essai = 0; essai < 200; essai++) retourner(alea.entier(octets.length), alea.entier(8));
  // sans rien laisser au tirage : tout l'en-tête, les bords de la description, le bourrage, les bords des tableaux, la somme
  const zones = [...Array(16).keys(), 16, 16 + p.tailleDescription - 1, p.debut - 1, p.debut, p.debut + 1, p.fin - 1, p.fin, p.fin + 1, p.fin + 2, p.fin + 3];
  for (const position of zones) for (let bit = 0; bit < 8; bit++) retourner(position, bit);
});

test('sauvegarde : contenus hostiles (longueurs géantes, positions hors du fichier, JSON invalide) : une erreur claire, rien de réservé', () => {
  const zone = Uint8Array.from({ length: 16 }, (_, i) => i + 1);
  // d'abord, le fichier fabriqué à la main est bien lu quand il est honnête
  assert.deepEqual(decoder(fabriquer(`{"a":${renvoi('Uint8Array', 3, 0)},"b":${renvoi('Float64Array', 1, 8)}}`, zone)), { a: new Uint8Array([1, 2, 3]), b: new Float64Array(zone.buffer, 8, 1) });
  const incoherent = (description, tableaux = zone, motif = 'description incohérente') =>
    assert.throws(() => decoder(fabriquer(description, tableaux)), { name: 'Error', ...refus(motif) }, typeof description === 'string' ? description.slice(0, 120) : 'octets');
  // longueurs géantes ou fausses
  for (const longueur of [17, 1e6, 2 ** 31, 2 ** 32, 1e15, 2 ** 53, 1e308, '1e999', -1, 2.5, '"3"', 'null', 'true', '[3]']) incoherent(renvoi('Uint8Array', longueur, 0));
  incoherent(renvoi('Float64Array', 3, 0)); incoherent(renvoi('BigInt64Array', 2 ** 50, 0));
  incoherent('{"$tableau":{"type":"Uint8Array","position":0}}');
  // positions hors du fichier, mal alignées, en désordre
  for (const position of [8, 16, 24, 1e9, 2 ** 53, -8, 4, 0.5, '"0"', 'null']) incoherent(renvoi('Uint8Array', 1, position));
  incoherent(`[${renvoi('Uint8Array', 8, 8)},${renvoi('Uint8Array', 8, 0)}]`);                    // dans le désordre
  incoherent(`[${renvoi('Uint8Array', 8, 0)},${renvoi('Uint8Array', 8, 0)}]`);                    // deux fois la même plage
  incoherent(`[${renvoi('Uint8Array', 3, 0)},${renvoi('Uint8Array', 3, 3)}]`);                    // sans alignement
  incoherent(`[${renvoi('Uint8Array', 8, 0)}]`);                                                  // des octets de tableaux que rien ne désigne
  incoherent('{"a":1}');
  incoherent(renvoi('Uint8Array', 3, 0), zone.subarray(0, 3));                                     // une zone qui ne finit pas sur un multiple de 8
  // types inconnus ou absents
  for (const type of ['Array', 'DataView', 'ArrayBuffer', 'Object', 'constructor', '__proto__', 'toString', 'uint8array', '', 'Float64']) incoherent(renvoi(type, 1, 0));
  for (const corps of ['null', '[]', '"Uint8Array"', '3', '{}', '{"type":3,"longueur":1,"position":0}', '{"type":null,"longueur":1,"position":0}']) incoherent(`{"$tableau":${corps}}`);
  // marques inconnues ou mal remplies
  for (const marque of ['{"$inconnu":1}', '{"$nombre":"12"}', '{"$nombre":12}', '{"$nombre":null}', '{"$nombre":"nan"}', '{"$nombre":"constructor"}', '{"$objet":3}', '{"$objet":null}', '{"$objet":[1]}', '{"$objet":"x"}'])
    incoherent(`{"a":[${marque}]}`, new Uint8Array(0));
  // une bombe : cent mille renvois vers la même plage ne réservent pas cent mille tableaux
  incoherent(`[${Array(100000).fill(renvoi('Uint8Array', 16, 0)).join(',')}]`);
  // une description trop imbriquée
  incoherent('['.repeat(65) + '1' + ']'.repeat(65), new Uint8Array(0), 'imbrication');
  incoherent('['.repeat(200000) + ']'.repeat(200000), new Uint8Array(0), 'imbrication');
  incoherent('{"a":'.repeat(5000) + '1' + '}'.repeat(5000), new Uint8Array(0), 'imbrication');
  assert.equal(decoder(fabriquer('['.repeat(64) + '1' + ']'.repeat(64))).flat(Infinity)[0], 1);
  // JSON invalide, UTF-8 invalide
  for (const texte of ['', ' ', '{"a":', '{"a":1}}', '{a:1}', "{'a':1}", '[1,]', 'undefined', 'NaN', '{"a":1}\u0000', '\u0000{"a":1}'])
    incoherent(texte, new Uint8Array(0), 'description illisible');
  incoherent(Uint8Array.of(0x22, 0xFF, 0xFE, 0x22), new Uint8Array(0), 'description illisible');   // "ÿþ" n'est pas de l'UTF-8
  incoherent(Uint8Array.of(0x22, 0xC3, 0x22), new Uint8Array(0), 'description illisible');         // un caractère coupé
  // une taille de description qui sort du fichier (la somme de contrôle est juste : c'est bien le contenu qui est refusé)
  for (const taille of [9, 100, 2 ** 31, 2 ** 32 - 1]) assert.throws(() => decoder(fabriquer('{"a":1}', undefined, { tailleDescription: taille })), refus('description'), `taille ${taille}`);
  // une taille totale géante : le fichier est simplement tronqué
  const menteur = fabriquer('{"a":1}'); new DataView(menteur.buffer).setUint32(8, 2 ** 32 - 1, true);
  assert.throws(() => decoder(menteur), refus('tronqué'));
  // ce que le JSON permet et que l'encodeur n'écrit pas ne casse rien : clés en double, grands exposants
  assert.deepEqual(decoder(fabriquer('{"a":1,"a":2,"b":1e999}')), { a: 2, b: Infinity });
});

test('sauvegarde : une description de plus de 8 Mio est refusée avant d\'être décodée, à la lecture comme à l\'écriture', () => {
  const borne = 8 * 1024 * 1024;
  // « [{},{},…] » est du JSON bien formé qui se déploie en mémoire en une vingtaine de fois sa taille : 128 Mio de ce
  // texte, qui tiennent en 127 Kio comprimés et passent la borne de decomprimer, épuisaient le tas. Au-delà de la borne,
  // le refus vient avant TextDecoder et JSON.parse, qu'on surveille ici
  const { parse } = JSON, Decodeur = globalThis.TextDecoder;
  let decodages = 0;
  JSON.parse = (...args) => { decodages++; return parse(...args); };
  globalThis.TextDecoder = class extends Decodeur { decode(...args) { decodages++; return super.decode(...args); } };
  try {
    for (const description of ['[' + '{},'.repeat((borne - 2) / 3 + 1) + '0]', '[' + ' '.repeat(borne - 1) + ']'])
      assert.throws(() => decoder(fabriquer(description)), { name: 'Error', ...refus(`description trop grande \\(${description.length} octets, au plus ${borne}\\)`) });
    assert.equal(decodages, 0, 'la description trop grande n\'a été ni décodée ni lue');
  } finally { JSON.parse = parse; globalThis.TextDecoder = Decodeur; }
  // juste à la borne, tout passe
  assert.deepEqual(decoder(fabriquer('[' + ' '.repeat(borne - 2) + ']')), []);
  // l'encodeur n'écrit pas ce que le décodeur refuserait
  assert.throws(() => encoder({ texte: 'é'.repeat(borne / 2) }), { name: 'RangeError', ...refus(`description trop grande \\(${borne + 12} octets, au plus ${borne}\\)`) });
  const juste = { t: 'x'.repeat(borne - 8) };
  assert.equal(pieces(encoder(juste)).tailleDescription, borne);
  assert.deepEqual(decoder(encoder(juste)), juste);
});

test('sauvegarde : essai aléatoire (500 instantanés tirés au sort, marques et pièges compris) : chacun revient identique', () => {
  const alea = creerAlea(2027);
  const types = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array];
  const mots = ['', 'a', 'é', '🦠', '$', '$tableau', '$objet', '$nombre', '__proto__', 'constructor', '10', '2', '-0', 'x y', '\u0000', '\uD83E'];
  const nombres = [NaN, Infinity, -Infinity, -0, 0, 5e-324, -1.5, 2 ** 53, 1e300, 0.1];
  const mot = () => mots[alea.entier(mots.length)] + (alea.suivant() < 0.5 ? '' : mots[alea.entier(mots.length)]);
  function valeur(profondeur) {
    switch (alea.entier(profondeur > 6 ? 5 : 8)) {
      case 0: return nombres[alea.entier(nombres.length)];
      case 1: return alea.suivant() * 1000 - 500;
      case 2: return mot();
      case 3: return [true, false, null][alea.entier(3)];
      case 4: { const t = new types[alea.entier(types.length)](alea.entier(9)), o = new Uint8Array(t.buffer); for (let i = 0; i < o.length; i++) o[i] = alea.entier(256); return t; }
      case 5: return Array.from({ length: alea.entier(5) }, () => valeur(profondeur + 1));
      default: {   // defineProperty : « __proto__ » doit rester une clé, pas changer le prototype
        const o = {};
        for (let n = alea.entier(5); n > 0; n--) Object.defineProperty(o, mot(), { value: valeur(profondeur + 1), enumerable: true, writable: true, configurable: true });
        return o;
      }
    }
  }
  for (let essai = 0; essai < 500; essai++) allerRetour(valeur(0));
});

test('sauvegarde : description et zone mutées au hasard, somme de contrôle refaite : une partie lisible ou une erreur « sauvegarde : », jamais autre chose', () => {
  const alea = creerAlea(1234);
  const base = encoder({ a: [1, 'é', { $x: new Float64Array([1, NaN]) }, [[], {}]], b: new Uint8Array([1, 2, 3]), c: { d: -0, e: Infinity, f: null }, g: new Int16Array(0), h: true });
  const p = pieces(base), description = base.subarray(16, 16 + p.tailleDescription), zone = base.subarray(p.debut, p.fin);
  let lus = 0, refus = 0;
  for (let essai = 0; essai < 5000; essai++) {
    let d = description.slice(), z = zone.slice();
    for (let k = 1 + alea.entier(3); k > 0; k--) {
      if (alea.suivant() < 0.8) d[alea.entier(d.length)] = alea.suivant() < 0.5 ? alea.entier(256) : d[alea.entier(d.length)];   // un octet changé ou recopié d'ailleurs
      else if (alea.suivant() < 0.5) z[alea.entier(z.length)] = alea.entier(256);
      else d = d.subarray(0, alea.entier(d.length));                                                                            // une description coupée
    }
    try { decoder(fabriquer(d, z)); lus++; }
    catch (e) { assert.ok(e instanceof Error && /^sauvegarde : /.test(e.message), `essai ${essai} : ${e?.stack}`); refus++; }
  }
  assert.ok(lus > 100 && refus > 1000, `${lus} lus, ${refus} refusés`);
});

// ---------------------------------------------------------------- comprimer

test('sauvegarde : comprimer puis décomprimer rend les mêmes octets ; un octet d\'en-tête dit comment', async t => {
  const octets = octetsPartie(), comprimes = await comprimer(octets);
  assert.ok(comprimes instanceof Uint8Array);
  assert.equal(comprimes[0], 1, 'sous Node, CompressionStream existe : le flux est comprimé');
  assert.deepEqual(new Uint8Array(inflateRawSync(comprimes.subarray(1))), octets, 'la suite est un flux deflate brut, lisible par n\'importe quel outil');
  assert.deepEqual(await decomprimer(comprimes), octets);
  assert.ok(comprimes.length < octets.length / 3, `${octets.length} octets comprimés en ${comprimes.length}`);
  t.diagnostic(`partie jouet de 24 × 16 cellules, 200 tics : ${octets.length} octets, ${comprimes.length} une fois comprimés (${(100 * comprimes.length / octets.length).toFixed(1)} %)`);
  // une maille de la taille d'un vrai lieu, peu peuplée : de longues plages de zéros
  const grand = mondeJouet(5, 130, 130); jouer(grand, 200, 9);
  const brut = encoder(instantane(grand, COMPACT)), serre = await comprimer(brut);
  assert.deepEqual(await decomprimer(serre), brut);
  assert.ok(serre.length < brut.length / 20, `${brut.length} octets comprimés en ${serre.length}`);
  t.diagnostic(`partie jouet de 130 × 130 cellules, 200 tics : ${brut.length} octets, ${serre.length} une fois comprimés (${(100 * serre.length / brut.length).toFixed(1)} %)`);
  // cas limites : rien, un octet, des octets que rien ne comprime, une vue décalée, un Buffer
  const alea = creerAlea(8), hasard = Uint8Array.from({ length: 5000 }, () => alea.entier(256));
  for (const cas of [new Uint8Array(0), Uint8Array.of(0), Uint8Array.of(1), hasard, hasard.subarray(17, 4001), Buffer.from(hasard.subarray(3, 300)), new Uint8Array(100000)]) {
    const aller = await comprimer(cas), retour = await decomprimer(aller);
    assert.equal(aller[0], 1); assert.deepEqual(retour, new Uint8Array(cas));
  }
  const zeros = await comprimer(new Uint8Array(1 << 20));
  assert.ok(zeros.length < 2000, `un mégaoctet de zéros tient en ${zeros.length} octets`);
});

test('sauvegarde : sans CompressionStream, les octets passent tels quels et se relisent', async () => {
  const octets = octetsPartie(), { CompressionStream: Compression, DecompressionStream: Decompression } = globalThis;
  const comprimes = await comprimer(octets);
  try {
    globalThis.CompressionStream = undefined; globalThis.DecompressionStream = undefined;
    const tels = await comprimer(octets);
    assert.equal(tels[0], 0); assert.equal(tels.length, octets.length + 1); assert.deepEqual(tels.subarray(1), octets);
    assert.deepEqual(await decomprimer(tels), octets, 'des octets non comprimés se relisent même là où rien ne sait décomprimer');
    await assert.rejects(decomprimer(comprimes), { name: 'Error', ...refus('ne sait pas décomprimer') });
    // un navigateur qui a CompressionStream mais ne connaît pas « deflate-raw »
    globalThis.CompressionStream = class { constructor(format) { throw new TypeError(`format ${format} inconnu`); } };
    assert.equal((await comprimer(octets))[0], 0);
  } finally { globalThis.CompressionStream = Compression; globalThis.DecompressionStream = Decompression; }
  assert.equal((await comprimer(octets))[0], 1);
  assert.deepEqual(await decomprimer(await comprimer(octets)), octets);
  // et des octets écrits tels quels se relisent là où la compression existe
  const tels = new Uint8Array(octets.length + 1); tels.set(octets, 1);
  identiques(decoder(await decomprimer(tels)), decoder(octets));
});

test('sauvegarde : décomprimer refuse clairement ce qu\'il ne sait pas lire', async () => {
  const octets = octetsPartie(), comprimes = await comprimer(octets);
  await assert.rejects(decomprimer(new Uint8Array(0)), { name: 'Error', ...refus('rien à décomprimer') });
  for (const mode of [2, 7, 0x78, 255]) { const copie = comprimes.slice(); copie[0] = mode; await assert.rejects(decomprimer(copie), { name: 'Error', ...refus(`compression inconnue.*${mode}`) }); }
  for (const autre of [undefined, null, 'texte', [1, 2], comprimes.buffer, {}]) {
    await assert.rejects(decomprimer(autre), { name: 'TypeError', ...refus('octets') });
    await assert.rejects(comprimer(autre), { name: 'TypeError', ...refus('octets') });
  }
  // un flux abîmé : ou bien il ne se décomprime pas, ou bien ce qui en sort n'est pas la partie (et le décodeur le voit)
  const alea = creerAlea(21);
  for (let essai = 0; essai < 60; essai++) {
    const copie = comprimes.slice(); copie[1 + alea.entier(copie.length - 1)] ^= 1 << alea.entier(8);
    await assert.rejects(async () => decoder(await decomprimer(copie)), refus('(comprimées illisibles|tronqué|trop long|somme de contrôle|signature|version)'), `essai ${essai}`);
  }
  for (const longueur of [1, 2, 10, comprimes.length >> 1, comprimes.length - 1])
    await assert.rejects(async () => decoder(await decomprimer(comprimes.subarray(0, longueur))), refus('(comprimées illisibles|tronqué)'), `longueur ${longueur}`);
  await assert.rejects(decomprimer(Uint8Array.of(1, 0xFF, 0xFF, 0xFF, 0xFF)), { name: 'Error', ...refus('comprimées illisibles') });
});

test('sauvegarde : une archive piégée ne fait pas réserver la mémoire sans borne', async () => {
  // un mégaoctet de zéros tient en un millier d'octets ; répété, ce bloc fait une archive minuscule qui se déploie sans fin
  const bloc = deflateRawSync(new Uint8Array(1 << 20), { finishFlush: zlib.Z_SYNC_FLUSH }), fin = deflateRawSync(new Uint8Array(0));
  const bombe = megaoctets => { const b = new Uint8Array(1 + megaoctets * bloc.length + fin.length); b[0] = 1; for (let i = 0; i < megaoctets; i++) b.set(bloc, 1 + i * bloc.length); b.set(fin, 1 + megaoctets * bloc.length); return b; };
  const huit = await decomprimer(bombe(8));
  assert.equal(huit.length, 8 << 20); assert.ok(huit.every(o => o === 0));
  // la borne se règle : au-delà, refus net, sans attendre la fin du flux
  await assert.rejects(decomprimer(bombe(8), 1 << 20), { name: 'RangeError', ...refus('une fois décomprimé') });
  assert.equal((await decomprimer(bombe(8), 8 << 20)).length, 8 << 20, 'juste à la borne, tout passe');
  await assert.rejects(decomprimer(bombe(8), (8 << 20) - 1), { name: 'RangeError', ...refus('une fois décomprimé') });
  for (const borne of [0, -1, NaN, 2.5, '10', null, Infinity]) await assert.rejects(decomprimer(bombe(1), borne), { name: 'RangeError', ...refus('borne') }, String(borne));
  // des octets non comprimés obéissent à la même borne
  await assert.rejects(decomprimer(Uint8Array.of(0, 1, 2, 3), 2), { name: 'RangeError', ...refus('une fois décomprimé') });
  assert.deepEqual(await decomprimer(Uint8Array.of(0, 1, 2, 3), 3), Uint8Array.of(1, 2, 3));
});

test('sauvegarde : comprimer refuse plus de 256 Mio, comme decomprimer : tout ce qu\'il écrit se relit', async () => {
  // le tableau n'est jamais lu : le refus vient avant, et ses pages restent sans mémoire derrière elles
  const trop = new Uint8Array(256 * 1024 * 1024 + 1), { CompressionStream: Compression } = globalThis;
  await assert.rejects(comprimer(trop), { name: 'RangeError', ...refus('plus de 268435456 octets à comprimer') });
  try {
    globalThis.CompressionStream = undefined;                    // tels quels, la borne est la même
    await assert.rejects(comprimer(trop), { name: 'RangeError', ...refus('plus de 268435456 octets à comprimer') });
  } finally { globalThis.CompressionStream = Compression; }
});

// ---------------------------------------------------------------- ranger

test('stockage : écrire, lire, lister, supprimer', async () => {
  const stockage = creerStockage(supportMemoire());
  assert.deepEqual(await stockage.lister(), []);
  assert.equal(await stockage.lire('partie'), null, 'rien sous cette clé');
  assert.equal(await stockage.ecrire('partie', Uint8Array.of(1, 2, 3)), undefined);
  assert.deepEqual(await stockage.lire('partie'), Uint8Array.of(1, 2, 3));
  await stockage.ecrire('partie', Uint8Array.of(4));                       // écrire remplace
  assert.deepEqual(await stockage.lire('partie'), Uint8Array.of(4));
  await stockage.ecrire('boîte du jour 🌱', new Uint8Array(0));             // une suite vide n'est pas une absence
  const vide = await stockage.lire('boîte du jour 🌱');
  assert.ok(vide instanceof Uint8Array && vide.length === 0);
  await stockage.ecrire('auto', Uint8Array.of(9)); await stockage.ecrire('Zèbre', Uint8Array.of(8)); await stockage.ecrire('10', Uint8Array.of(7)); await stockage.ecrire('9', Uint8Array.of(6));
  assert.deepEqual(await stockage.lister(), ['10', '9', 'Zèbre', 'auto', 'boîte du jour 🌱', 'partie'], 'les clés, triées');
  assert.equal(await stockage.supprimer('auto'), undefined);
  assert.equal(await stockage.lire('auto'), null);
  await stockage.supprimer('auto'); await stockage.supprimer('jamais écrite');   // supprimer ce qui n'existe pas ne fait rien
  assert.deepEqual(await stockage.lister(), ['10', '9', 'Zèbre', 'boîte du jour 🌱', 'partie']);
  for (const methode of ['ecrire', 'lire', 'supprimer', 'lister']) assert.ok(stockage[methode]('x', Uint8Array.of(1)) instanceof Promise, `${methode} est asynchrone`);
});

test('stockage : ce qui est rangé ne dépend plus de l\'appelant, ce qui est lu ne dépend plus du stockage', async () => {
  const support = supportMemoire(), stockage = creerStockage(support);
  const octets = Uint8Array.of(1, 2, 3, 4);
  await stockage.ecrire('a', octets);
  octets.fill(0);                                                // l'appelant réutilise son tableau
  const lu = await stockage.lire('a'); assert.deepEqual(lu, Uint8Array.of(1, 2, 3, 4));
  lu.fill(9);                                                    // ou modifie ce qu'il a lu
  assert.deepEqual(await stockage.lire('a'), Uint8Array.of(1, 2, 3, 4));
  // une vue décalée dans un grand tampon : seuls ses octets sont rangés, pas le tampon entier
  const grand = new Uint8Array(1000).fill(5); grand.set([7, 8, 9], 500);
  await stockage.ecrire('vue', grand.subarray(500, 503));
  const range = await support.lire('vue');
  assert.deepEqual(range, Uint8Array.of(7, 8, 9)); assert.equal(range.buffer.byteLength, 3);
  await stockage.ecrire('buffer', Buffer.from([1, 2]));
  const relu = await stockage.lire('buffer'); assert.deepEqual(relu, Uint8Array.of(1, 2)); assert.equal(relu.constructor, Uint8Array);
  // deux stockages sur le même support voient les mêmes parties ; sur deux supports, chacun les siennes
  assert.deepEqual(await creerStockage(support).lire('a'), Uint8Array.of(1, 2, 3, 4));
  assert.equal(await creerStockage(supportMemoire()).lire('a'), null);
});

test('stockage : clés et octets invalides refusés, support défaillant signalé', async () => {
  const stockage = creerStockage(supportMemoire());
  for (const cle of [undefined, null, '', 3, {}, ['a'], Symbol('a')]) {
    await assert.rejects(stockage.ecrire(cle, Uint8Array.of(1)), { name: 'TypeError', message: /^stockage : .*clé/ });
    await assert.rejects(stockage.lire(cle), { name: 'TypeError', message: /^stockage : .*clé/ });
    await assert.rejects(stockage.supprimer(cle), { name: 'TypeError', message: /^stockage : .*clé/ });
  }
  for (const octets of [undefined, null, 'texte', [1, 2], new ArrayBuffer(4), new Uint16Array(2), new DataView(new ArrayBuffer(2)), {}])
    await assert.rejects(stockage.ecrire('a', octets), { name: 'TypeError', message: /^stockage : .*octets/ });
  assert.deepEqual(await stockage.lister(), [], 'rien n\'a été rangé');
  // un support qui rend autre chose que des octets (une base abîmée, une autre version du jeu)
  const abime = creerStockage({ ...supportMemoire(), lire: async () => 'pas des octets' });
  await assert.rejects(abime.lire('a'), { name: 'Error', message: /^stockage : .*« a »/ });
  // une panne du support remonte telle quelle
  const panne = creerStockage({ ...supportMemoire(), ecrire: async () => { throw new Error('disque plein'); } });
  await assert.rejects(panne.ecrire('a', Uint8Array.of(1)), /disque plein/);
  // des octets dont le tampon a été transféré ne se rangent pas, et ne se rendent pas
  await assert.rejects(stockage.ecrire('a', detacher(Uint8Array.of(1, 2))), { name: 'TypeError', message: /^stockage : .*transféré/ });
  assert.deepEqual(await stockage.lister(), []);
  const transfere = creerStockage({ ...supportMemoire(), lire: async () => detacher(Uint8Array.of(1)) });
  await assert.rejects(transfere.lire('a'), { name: 'Error', message: /^stockage : .*« a ».*transféré/ });
});

test('stockage : seul supportNavigateur touche à indexedDB', async () => {
  let acces = 0;
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, get() { acces++; return undefined; } });
  try {
    const stockage = creerStockage(supportMemoire());
    await stockage.ecrire('a', Uint8Array.of(1)); await stockage.lire('a'); await stockage.lister(); await stockage.supprimer('a');
    assert.equal(acces, 0);
    assert.equal(typeof supportNavigateur, 'function');          // il existe, mais ne se valide que sur une vraie page : on ne l'appelle pas ici
  } finally { delete globalThis.indexedDB; }
});

test('sauvegarde et stockage : de la partie à la partie, en passant par les octets comprimés et rangés', async () => {
  const m = partieJouee(), stockage = creerStockage(supportMemoire());
  await stockage.ecrire('partie en cours', await comprimer(encoder(instantane(m, COMPACT))));
  const n = restaurer(mondeJouet(1), decoder(await decomprimer(await stockage.lire('partie en cours'))));
  assert.equal(empreinteMonde(n), empreinteMonde(m));
  assert.deepEqual(jouer(n, 50, 3), jouer(m, 50, 3));
});

// ---------------------------------------------------------------- J3-18 (3) et (4) : instantané de l'acte II (lot C3)
// (cahier du jalon 3, partie 1, J3-18 : un instantané pris au tic 1 500 d'une partie de l'acte II, puis restauré, est
// rejoué jusqu'au tic 3 000 avec une empreinte identique à la partie non interrompue ; il porte une Retenue non défaut,
// un changement de type en attente, une colonie entamée et un départ pré-simulé ; la restauration ne rejoue pas
// departSimule. Graines 1 à 3, n sur n. Le changement de type est demandé à la main au tic 1 500, juste avant
// l'instantané, dans la partie qui continue comme dans celle qu'on restaure : l'essai porte sur l'instantané, pas sur la
// règle qui demande un type, lot C1.)
import { creerPartie, avancerPartie, instantanePartie, restaurerPartie } from '../src/jeu/partie.js';
import { populationColonie, estColonie } from '../src/logique/retenue.js';
import { typeEnAttente } from '../src/logique/tissu.js';
import { departsJoues } from '../src/logique/depart.js';
import { lieuDepart } from './aides/lieu-depart.mjs';

test('J3-18 (3, 4) : un instantané au tic 1 500 de l\'acte II (Retenue non défaut, type en attente, colonie entamée, départ pré-simulé), restauré, rejoue jusqu\'au tic 3 000 à l\'identique ; la restauration ne rejoue pas departSimule (graines 1 à 3)', () => {
  for (let graine = 1; graine <= 3; graine++) {
    const lieu = lieuDepart(300);
    const journalPartie = [{ tic: 400, commande: { type: 'retenue', gisement: 5, cran: 0 } }];
    const A = creerPartie(lieu, { graine, journal: journalPartie });
    assert.equal(A.monde.tic, 300, 'le départ pré-simulé est joué au chargement');
    avancerPartie(A, 1200, { auDela: true });
    const m = A.monde, j = m.organismes[1];
    assert.equal(m.tic, 1500);
    // ce que porte l'instantané
    assert.ok([...j.retenue].some(c => c === 0), `graine ${graine} : une Retenue non défaut (Cueillir)`);
    const colonies = [];
    for (let g = 1; g < m.etat.gisements.length; g++) if (estColonie(m, g)) colonies.push(g);
    assert.equal(colonies.length, 1);
    const N = populationColonie(m, colonies[0]), K = m.etatJ2.colonieK[colonies[0]];
    assert.ok(N < K - 1, `graine ${graine} : la colonie est entamée (N ${N.toFixed(2)} < K ${K})`);
    const i = j.liste[0], vise = m.typeTissu[i] === 1 ? 2 : 1;
    m.typeCible[i] = vise;
    assert.ok(typeEnAttente(m, i), `graine ${graine} : un changement de type en attente`);
    const S = instantanePartie(A);
    const avant = departsJoues();
    const B = restaurerPartie(lieu, JSON.parse(JSON.stringify(S)));
    assert.equal(departsJoues(), avant, `graine ${graine} : la restauration ne rejoue pas departSimule`);
    assert.equal(B.monde.tic, 1500);
    assert.ok(typeEnAttente(B.monde, i), `graine ${graine} : le type en attente est restauré`);
    assert.equal(empreinteMonde(B.monde), empreinteMonde(m), `graine ${graine} : empreinte au tic 1 500`);
    avancerPartie(A, 1500, { auDela: true }); avancerPartie(B, 1500, { auDela: true });
    assert.equal(A.monde.tic, 3000); assert.equal(B.monde.tic, 3000);
    assert.equal(empreinteMonde(B.monde), empreinteMonde(A.monde), `graine ${graine} : empreinte au tic 3 000, partie restaurée = partie non interrompue`);
  }
});
