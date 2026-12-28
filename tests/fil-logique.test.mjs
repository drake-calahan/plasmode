// Le Worker de la logique (cahier du J3, partie 1 § 5.5 ; lot C4 ; J3-19 point 3, J3-13, décision ouverte 12 adoptée au
// § 0.8). La logique tourne dans un fil (src/jeu/fil-logique.js), piloté depuis le fil principal par src/jeu/portail.js,
// qui reprend l'API de partie.js en asynchrone. Sous Node, le fil est un Worker de node:worker_threads
// (tools/fil-node.mjs) ; au navigateur, un Worker de module (tools/banc/fil-logique.mjs le joue, J3-13 b).
//
// Ce que ces essais gardent :
// - J3-19 (3) : la trame écrite dans le Worker est identique, octet par octet, à celle du fil principal pour la même
//   partie (scène de la colonie, acte II, K = 2 : champs 36 à 38 compris ; commandes en cours de partie ; graines 1 à 3) ;
//   la même chose quand le fil joue n tics d'un coup (avancer(n)) ;
// - les messages du § 5.5 : creer, avancer {n}, commande, instantane, restaurer, fantome ; l'empreinte et le journal ;
// - les transferts : 3 tampons tournent ; si aucun n'est libre, le fil attend et ne joue pas d'avance ;
// - le repli (décision 12) : si la création du fil lève, ou s'il ne répond pas, le portail passe au fil principal
//   (mode « local ») et publie l'événement d'interface filIndisponible ; ?fil=0 garde le fil principal ;
// - le fantôme vit dans le fil (la jumelle aussi).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as PORTAIL from '../src/jeu/portail.js';
import { filNode } from '../tools/fil-node.mjs';
import {
  creerPartie, soumettreJoueur, avancerPartie, prendreTrame, rendreTrame, instantanePartie, restaurerPartie, empreintePartie, journal,
} from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome } from '../src/jeu/fantome.js';

const COLONIE = Object.freeze({ scene: 'colonie' });
const COMMANDES = [
  { tic: 40, commande: { type: 'retenue', gisement: 1, cran: 0 } },
  { tic: 130, commande: { type: 'retenue', gisement: 1, cran: 1 } },
  { tic: 200, commande: { type: 'regler', reglage: 'cran', valeur: 4 } },
];
const hache = u8 => createHash('sha256').update(u8).digest('hex');

// la trame du dernier tic joué par la partie du fil principal, copiée, et son tampon rendu
function trameLocale(P) {
  const t = prendreTrame(P);
  if (t === null) return null;
  const copie = new Uint8Array(t.buffer).slice();
  rendreTrame(P, t.buffer);
  return { octets: copie, tic: t.tic };
}

async function ouvrir() { return PORTAIL.ouvrirPortail({ fabrique: filNode }); }

test('portail : l\'API de partie.js en asynchrone, en mode fil sous Node', async () => {
  for (const nom of ['ouvrirPortail', 'filNavigateur', 'choisirFil']) assert.equal(typeof PORTAIL[nom], 'function', nom);
  const p = await ouvrir();
  try {
    assert.equal(p.mode, 'fil');
    for (const nom of ['creer', 'restaurer', 'avancer', 'rendre', 'soumettre', 'instantane', 'empreinte', 'journal', 'etat', 'porte',
      'republier', 'choisirCarte', 'etatCreux', 'fermer']) assert.equal(typeof p[nom], 'function', nom);
    for (const nom of ['lancer', 'avancer', 'resultat', 'ecrire', 'annuler']) assert.equal(typeof p.fantome[nom], 'function', `fantome.${nom}`);
    for (const nom of ['creer', 'copier', 'avancer', 'empreinte']) assert.equal(typeof p.jumelle[nom], 'function', `jumelle.${nom}`);
    const info = await p.creer(COLONIE, { graine: 1 });
    assert.equal(info.graine, 1);
    assert.ok(info.taille > 0, 'la taille de la trame');
    // rien n'est publié avant le premier tic
    const r0 = await p.avancer(0);
    assert.equal(r0.joues, 0); assert.equal(r0.trame, null);
    const r1 = await p.avancer(1);
    assert.equal(r1.joues, 1); assert.equal(r1.trame.tic, 0);
    assert.equal(r1.trame.buffer.byteLength, info.taille);
    assert.equal(r1.etat.etat, 'enCours'); assert.equal(r1.etat.tic, 0);
    assert.ok(Number.isFinite(r1.duree) && r1.duree >= 0, 'la durée des tics dans le fil');
    p.rendre(r1.trame.buffer);
  } finally { await p.fermer(); }
});

test('J3-19 (3) : la trame écrite dans le Worker est identique, octet par octet, à celle du fil principal (colonie, acte II, graines 1 à 3)', async () => {
  for (const graine of [1, 2, 3]) {
    const P = creerPartie(COLONIE, { graine });
    const p = await ouvrir();
    try {
      await p.creer(COLONIE, { graine });
      let k = 0;
      for (let t = 0; t < 300; t++) {
        while (k < COMMANDES.length && COMMANDES[k].tic === t) { soumettreJoueur(P, COMMANDES[k].commande); p.soumettre(COMMANDES[k].commande); k++; }
        assert.equal(avancerPartie(P, 1), 1);
        const a = trameLocale(P), r = await p.avancer(1);
        assert.equal(r.joues, 1);
        assert.equal(r.trame.tic, a.tic, `graine ${graine}, tic ${t}`);
        const b = new Uint8Array(r.trame.buffer);
        if (t % 50 === 49 || t < 3) assert.equal(hache(b), hache(a.octets), `graine ${graine}, tic ${t} : empreinte de la trame`);
        assert.equal(Buffer.compare(Buffer.from(b), Buffer.from(a.octets)), 0, `graine ${graine}, tic ${t} : octet par octet`);
        p.rendre(r.trame.buffer);
      }
      assert.equal(await p.empreinte(), empreintePartie(P), `graine ${graine} : empreinte du monde`);
      assert.deepEqual(await p.journal(), journal(P));
    } finally { await p.fermer(); }
  }
});

test('J3-19 (3) : avancer(n) joue n tics d\'un coup et rend la trame du dernier, la même que sur le fil principal', async () => {
  const P = creerPartie(COLONIE, { graine: 2 });
  const p = await ouvrir();
  try {
    await p.creer(COLONIE, { graine: 2 });
    for (const n of [1, 7, 13, 60, 2]) {
      avancerPartie(P, n);
      const a = trameLocale(P), r = await p.avancer(n);
      assert.equal(r.joues, n);
      assert.equal(r.trame.tic, a.tic);
      assert.equal(Buffer.compare(Buffer.from(new Uint8Array(r.trame.buffer)), Buffer.from(a.octets)), 0, `avancer(${n})`);
      p.rendre(r.trame.buffer);
    }
  } finally { await p.fermer(); }
});

test('portail : 3 tampons tournent ; sans tampon libre, le fil attend et ne joue pas d\'avance', async () => {
  const p = await ouvrir();
  try {
    await p.creer(COLONIE, { graine: 1 });
    const tenus = [];
    for (let k = 0; k < 3; k++) { const r = await p.avancer(1); tenus.push(r.trame.buffer); assert.equal(r.trame.tic, k); }
    assert.equal(new Set(tenus).size, 3, 'trois tampons distincts');
    let fini = false;
    const quatrieme = p.avancer(1).then(r => { fini = true; return r; });
    // la commande soumise après l'avance en attente passe après elle (l'ordre des messages est gardé)
    p.soumettre({ type: 'retenue', gisement: 1, cran: 0 });
    await new Promise(r => setTimeout(r, 150));
    assert.equal(fini, false, 'aucun tampon libre : le fil attend');
    // (une lecture comme etat() attendrait elle aussi derrière l'avance : toute la file attend, dans l'ordre)
    const taille = tenus[1].byteLength;
    p.rendre(tenus[1]);   // (transféré : tenus[1] est détaché de ce fil)
    assert.equal(tenus[1].byteLength, 0);
    const r = await quatrieme;
    assert.equal(r.trame.tic, 3, 'il n\'a pas joué d\'avance : la quatrième trame est celle du tic 3');
    assert.equal(r.etat.tic, 3);
    assert.equal(r.trame.buffer.byteLength, taille);
    assert.deepEqual((await p.journal()).map(e => e.tic), [4], 'la commande est inscrite après le tic 3');
  } finally { await p.fermer(); }
});

test('portail : instantane et restaurer dans le fil (la partie reprend comme sur le fil principal)', async () => {
  const P = creerPartie(COLONIE, { graine: 3 });
  const p = await ouvrir();
  try {
    await p.creer(COLONIE, { graine: 3 });
    soumettreJoueur(P, COMMANDES[0].commande); p.soumettre(COMMANDES[0].commande);
    avancerPartie(P, 150); p.rendre((await p.avancer(150)).trame.buffer);
    const iFil = await p.instantane(), iLoc = instantanePartie(P);
    assert.deepEqual(JSON.parse(JSON.stringify(iFil)), JSON.parse(JSON.stringify(iLoc)));
    // restaurée dans le fil, la partie rejoue 100 tics comme celle du fil principal restaurée de même
    const Q = restaurerPartie(COLONIE, iLoc);
    await p.restaurer(COLONIE, iFil);
    avancerPartie(Q, 100);
    const a = trameLocale(Q), r = await p.avancer(100);
    assert.equal(Buffer.compare(Buffer.from(new Uint8Array(r.trame.buffer)), Buffer.from(a.octets)), 0);
    assert.equal(await p.empreinte(), empreintePartie(Q));
    // l'état au format creux (la sauvegarde, § 3.8) se lit aussi depuis le fil
    const creux = await p.etatCreux();
    assert.ok(creux instanceof ArrayBuffer && creux.byteLength > 0);
    const R = restaurerPartie(COLONIE, creux);
    assert.equal(empreintePartie(R), empreintePartie(Q));
  } finally { await p.fermer(); }
});

test('portail : le fantôme et la jumelle vivent dans le fil (même trame republiée que sur le fil principal)', async () => {
  const P = creerPartie(COLONIE, { graine: 1 });
  const p = await ouvrir();
  try {
    await p.creer(COLONIE, { graine: 1 });
    avancerPartie(P, 120); trameLocale(P);
    p.rendre((await p.avancer(120)).trame.buffer);
    const commande = { type: 'retenue', gisement: 1, cran: 0 };
    const F = lancerFantome(P, commande, { mode: 'complet', tics: 10 });
    while (!avancerFantome(F, 1e9).fini);
    ecrireFantome(P, F);
    const a = trameLocale(P);
    await p.fantome.lancer(commande, { mode: 'complet', tics: 10 });
    let s; do s = await p.fantome.avancer(1e9); while (!s.fini);
    assert.equal(s.progression, 1);
    assert.ok((await p.fantome.resultat()) !== null, 'le résultat du fantôme');
    await p.fantome.ecrire();
    const r = await p.avancer(0);   // la trame republiée, sans tic
    assert.equal(r.joues, 0);
    assert.equal(Buffer.compare(Buffer.from(new Uint8Array(r.trame.buffer)), Buffer.from(a.octets)), 0, 'la trame du fantôme');
    p.rendre(r.trame.buffer);
    // la jumelle : copiée de la partie, elle joue sans toucher à la partie
    const e0 = await p.empreinte();
    await p.jumelle.creer(); await p.jumelle.copier(); await p.jumelle.avancer(20);
    assert.notEqual(await p.jumelle.empreinte(), e0);
    assert.equal(await p.empreinte(), e0, 'la partie n\'a pas bougé');
  } finally { await p.fermer(); }
});

test('portail : une erreur dans le fil est rendue en rejet, en français, sans tuer le fil', async () => {
  const p = await ouvrir();
  try {
    await assert.rejects(p.creer({ scene: 'inconnue' }, { graine: 1 }), /scène inconnue/);
    await assert.rejects(p.avancer(1), /aucune partie/);
    await p.creer(COLONIE, { graine: 1 });
    await assert.rejects(p.avancer(-1), /entier/);
    const r = await p.avancer(1);
    assert.equal(r.joues, 1);
  } finally { await p.fermer(); }
});

test('repli (décision 12) : la création du fil lève, ou il ne répond pas : mode local et événement filIndisponible ; fil=0 garde le fil principal', async () => {
  const vus = [];
  const p1 = await PORTAIL.ouvrirPortail({ fabrique: () => { throw new Error('pas de Worker de module'); }, surEvenement: e => vus.push(e) });
  assert.equal(p1.mode, 'local');
  assert.deepEqual(vus.map(e => e.type), ['filIndisponible']);
  assert.match(vus[0].raison, /pas de Worker de module/);
  // un fil muet : le portail n'attend pas plus que `attente` ms
  const muet = () => ({ envoyer() {}, ecouter() {}, erreur() {}, fermer() {} });
  const p2 = await PORTAIL.ouvrirPortail({ fabrique: muet, attente: 100, surEvenement: e => vus.push(e) });
  assert.equal(p2.mode, 'local');
  assert.equal(vus.length, 2);
  // le mode local joue la même partie que partie.js
  const P = creerPartie(COLONIE, { graine: 1 });
  await p1.creer(COLONIE, { graine: 1 });
  avancerPartie(P, 30);
  const a = trameLocale(P), r = await p1.avancer(30);
  assert.equal(Buffer.compare(Buffer.from(new Uint8Array(r.trame.buffer)), Buffer.from(a.octets)), 0);
  p1.rendre(r.trame.buffer);
  await p1.fermer(); await p2.fermer();
  // l'adresse : fil=0 garde le fil principal ; fil=1 demande le fil ; sans fil=, le choix par défaut
  assert.equal(PORTAIL.choisirFil(new URLSearchParams('fil=0'), 'fil'), 'local');
  assert.equal(PORTAIL.choisirFil(new URLSearchParams('fil=1'), 'local'), 'fil');
  assert.equal(PORTAIL.choisirFil(new URLSearchParams('banc'), 'local'), 'local');
  assert.equal(PORTAIL.choisirFil(new URLSearchParams('banc'), 'fil'), 'fil');
});

test('tools/fil-node.mjs, importé depuis un autre Worker (celui de tools/tests-fil.mjs), ne s\'installe pas sur son port : ce Worker sort', async () => {
  const { Worker } = await import('node:worker_threads');
  const source = `import { ouvrirPortail } from ${JSON.stringify(new URL('../src/jeu/portail.js', import.meta.url).href)};
import { filNode } from ${JSON.stringify(new URL('../tools/fil-node.mjs', import.meta.url).href)};
const p = await ouvrirPortail({ fabrique: filNode });
if (p.mode !== 'fil') throw new Error('mode ' + p.mode);
await p.fermer();`;
  const w = new Worker(new URL(`data:text/javascript,${encodeURIComponent(source)}`));
  const code = await new Promise((ok, ko) => {
    const minuterie = setTimeout(() => { w.terminate(); ko(new Error('le Worker ne sort pas en 20 s : un port reste ouvert')); }, 20000);
    w.on('exit', c => { clearTimeout(minuterie); ok(c); });
    w.on('error', e => { clearTimeout(minuterie); ko(e); });
  });
  assert.equal(code, 0);
});
