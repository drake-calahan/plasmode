// La jumelle (cahier du jalon 2, § 3.3) : creerJumelle, copierDans sans allocation, avancerJumelle qui rend l'empreinte
// que la partie rend après les mêmes tics, bordFige neutre tant que la région est nulle ; restaurerPartie d'un état de
// versionEtat 1 (tests/donnees/sauvegarde-j1-eveil.plsm, figé à la tâche 1 du lot 0a) ; l'instantané et l'empreinte
// comptent chaque champ déclaré neuf (§ 3.7), remis à 0 à la création de la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import {
  creerPartie, avancerPartie, creerJumelle, copierDans, avancerJumelle, restaurerPartie, copierEtat, empreintePartie, mondeDe,
  etatPartie, soumettreAutomate, porteePartie, tailleEtat,
} from '../src/jeu/partie.js';
import { decoder } from '../src/jeu/sauvegarde.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

// (refondu au lot S1-1a du sprint S1, § 0.4 : les journaux et la sauvegarde rejoués ici sont d'avant les données S1 des lieux ;
// ancienne forme : les lieux livrés tels quels ; la jumelle sous le service relatif : tests/appels-s1.test.mjs)
const eveil = () => sansS1(JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8')));
const ALLOC = fileURLToPath(new URL('./aides/allocations-jumelle.mjs', import.meta.url));

test('jumelle : après n tics, avancerJumelle rend l\'empreinte que la partie rend après les mêmes n tics', () => {
  for (const [source, t0, n] of [[{ scene: 'contact' }, 40, 25], [eveil(), 120, 40]]) {
    const P = creerPartie(source, { graine: 1 });
    avancerPartie(P, t0, { auDela: true });
    const J = creerJumelle(P);
    copierDans(J, P);
    assert.equal(empreinteMonde(J.monde), empreintePartie(P), 'la copie a l\'empreinte de la partie');
    avancerJumelle(J, n);
    avancerPartie(P, n, { auDela: true });
    assert.equal(empreinteMonde(J.monde), empreintePartie(P), `${source.scene ?? source.nom} : même empreinte après ${n} tics`);
    // une seconde copie dans la même jumelle repart de l'état de la partie
    copierDans(J, P);
    assert.equal(empreinteMonde(J.monde), empreintePartie(P));
  }
});

// Décision 91 a (recherche des autres champs que l'état ne portait pas, après sK) : copierMondeDans ne copiait pas
// monde.travail.sK non plus ; la jumelle de Premier contact (j2-contact-g1) copiée au tic 3 000 rendait, 300 tics plus
// loin, une autre empreinte que la partie (aux tics 1 000, 2 000 et 2 700, la même).
test('jumelle : Premier contact (j2-contact-g1), copiée aux tics 2 700 et 3 000, rend l\'empreinte de la partie 300 tics plus loin (le travail gardé, sK, est copié)', () => {
  const lieu = sansS1(JSON.parse(readFileSync(new URL('../src/logique/lieux/contact.json', import.meta.url), 'utf8')));
  const d = JSON.parse(readFileSync(new URL('./donnees/j2-contact-g1.json', import.meta.url), 'utf8'));
  for (const t of [2700, 3000]) {
    const P = creerPartie(lieu, { graine: d.graine, journal: d.journal });
    avancerPartie(P, t, { auDela: true });
    const J = creerJumelle(P);
    copierDans(J, P);
    for (let k = 0; k < J.monde.travail.sK.length; k++) assert.deepEqual(J.monde.travail.sK[k], mondeDe(P).travail.sK[k], `tic ${t} : sK[${k}] copié`);
    avancerJumelle(J, 300);
    avancerPartie(P, 300, { auDela: true });
    assert.equal(empreinteMonde(J.monde), empreintePartie(P), `tic ${t} : même empreinte 300 tics plus loin`);
  }
});

test('jumelle : bordFige est neutre tant que la région est nulle', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, 30, { auDela: true });
  const J1 = creerJumelle(P), J2 = creerJumelle(P);
  copierDans(J1, P);
  copierDans(J2, P, { region: new Uint8Array(mondeDe(P).N) });
  assert.equal(J1.monde.appels.bordFige, null, 'sans région : bordFige null');
  avancerJumelle(J1, 20); avancerJumelle(J2, 20);
  assert.equal(empreinteMonde(J2.monde), empreinteMonde(J1.monde));
});

test('jumelle : copierDans n\'alloue rien (200 copies, processus à part)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, '200'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.ok(m.nouveaux <= 1024, `copierDans alloue ${m.nouveaux} octets sur 200 copies`);
  assert.equal(m.ramassages, 0);
});

test('jumelle : avancerJumelle ne publie rien à l\'interface', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, 5, { auDela: true });
  const J = creerJumelle(P); copierDans(J, P);
  const tic = etatPartie(P).tic;
  avancerJumelle(J, 10);
  assert.equal(etatPartie(P).tic, tic, 'la partie n\'a pas bougé');
  assert.equal(J.monde.evenements.length, 0, 'aucun événement gardé');
});

test('restaurerPartie : un état de versionEtat 1 (J1, Éveil) se relit ; les champs absents prennent leur valeur de chargement', () => {
  const brut = readFileSync(new URL('./donnees/sauvegarde-j1-eveil.plsm', import.meta.url));
  const d = decoder(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength));   // (decoder lit un Uint8Array)
  assert.equal(d.format, 'creux'); assert.equal(d.tic, 600);
  const octets = d.octets.buffer.slice(d.octets.byteOffset, d.octets.byteOffset + d.octets.byteLength);
  assert.equal(new DataView(octets).getUint32(4, true), 1, 'versionEtat 1');
  // la partie du J1 rejouée dans le J2 : même journal, même graine ; l'état relu reçoit en queue les commandes du journal
  // d'après sa sauvegarde (restaurerPartie ne rejoue que sa queue, comme au J1)
  const journal = JSON.parse(readFileSync(new URL('./donnees/j1-01-g1.json', import.meta.url), 'utf8')).journal;
  const P = restaurerPartie(eveil(), octets, { queue: journal.filter(e => e.tic >= 600) });
  assert.equal(etatPartie(P).tic, 599);
  assert.equal(mondeDe(P).tic, 600);
  const Q = creerPartie(eveil(), { graine: 1, journal });
  avancerPartie(Q, 600, { auDela: true });
  // Refondu après la contre-épreuve du lot corps (règle d'un essai qui cède, § 8). L'essai d'avant exigeait, au tic 600,
  // empreinte(état relu) = empreinte(partie rejouée), puis la même égalité au tic 1 200 et le littéral 270398188. Mais le
  // J2 déclare accusFlux (dépense, prélèvement, temps repu : § 3.7), compté dès le tic 0 d'Éveil (crediterTresor), donc
  // dans l'empreinte : l'état du J1 n'en a pas, et il prend sa valeur de chargement, 0 (§ 3.7, § 3.8). Le critère tel que
  // le cahier l'écrit : l'état relu est celui de la partie rejouée, hors des compteurs que le J1 n'a pas, qui partent de 0
  // et croissent ensuite des mêmes pas ; l'empreinte du tic 1 200 de la partie rejouée se lit dans le journal réenregistré
  // (empreintes de chaque minute, décision 53), non dans un nombre écrit ici.
  const enregistre = JSON.parse(readFileSync(new URL('./donnees/j1-01-g1.json', import.meta.url), 'utf8')).empreintes;
  const accus = X => mondeDe(X).organismes.slice(1).map(o => ({ ...o.etatJ2.accusFlux }));
  // l'empreinte de X calculée avec les accusFlux `a` (ceux de X sont remis ensuite)
  const empreinteAvec = (X, a) => {
    const os = mondeDe(X).organismes.slice(1), g = accus(X);
    os.forEach((o, i) => Object.assign(o.etatJ2.accusFlux, a[i]));
    const e = empreintePartie(X);
    os.forEach((o, i) => Object.assign(o.etatJ2.accusFlux, g[i]));
    return e;
  };
  for (const a of accus(P)) assert.deepEqual(a, { depense: 0, prelevement: 0, tempsRepu: 0 }, 'accusFlux absent du J1 : valeur de chargement');
  assert.equal(empreinteAvec(Q, accus(P)), empreintePartie(P), 'tic 600 : l\'état relu est celui de la partie rejouée, hors accusFlux');
  const ecart = (A, B) => A.map((a, i) => [a.depense - B[i].depense, a.prelevement - B[i].prelevement, a.tempsRepu - B[i].tempsRepu]);
  const ecart600 = ecart(accus(Q), accus(P));
  // refigé par la décision 58 du J3 : 1552108506 avant (la clé plafondActeI de la sauvegarde du J1 hachée), 427303872
  // après (la clé ignorée à la relecture) ; la seule différence est la clé : l'empreinte de l'état relu par le code d'avant,
  // la clé ôtée, vaut 427303872 (docs/v2/j3/lot-t1.md)
  assert.equal(empreintePartie(P), 427303872, 'tic 600 : l\'empreinte du J1');
  const m = mondeDe(P), n = mondeDe(Q);
  const sansAccus = t => { const u = structuredClone(t); for (const o of u.organismes ?? []) if (o && o.etatJ2) delete o.etatJ2.accusFlux; return u; };
  assert.deepEqual(sansAccus(instantane(m)).etatJ2, sansAccus(instantane(n)).etatJ2, 'état neuf : valeurs de chargement');
  avancerPartie(P, 600, { auDela: true }); avancerPartie(Q, 600, { auDela: true });
  assert.equal(empreinteAvec(Q, accus(P)), empreintePartie(P), 'tic 1 200, hors accusFlux');
  const ecart1200 = ecart(accus(Q), accus(P));
  for (let o = 0; o < ecart600.length; o++) for (let c = 0; c < 3; c++) assert.ok(Math.abs(ecart1200[o][c] - ecart600[o][c]) <= 1e-9, `accusFlux : mêmes pas de 600 à 1 200 (organisme ${o + 1}, compteur ${c})`);
  assert.equal(empreintePartie(Q), enregistre[1], 'tic 1 200 : la partie rejouée a l\'empreinte enregistrée de la minute 2');
  // et l'état du J2 se réécrit puis se relit (versionEtat 3). Refondu à la décision 91 a (sK gardé, l'état creux passe à
  // la version 3) ; la forme d'avant : « (versionEtat 2) … assert.equal(new DataView(tampon).getUint32(4, true), 2,
  // 'versionEtat 2') ». Refondu au lot C1 du jalon 3 (J3-02 : les champs de l'acte II, typeTissu et mtEcart, entrent dans
  // l'état creux, qui passe à la version 4) ; la forme d'avant : « assert.equal(new DataView(tampon).getUint32(4, true), 3,
  // 'versionEtat 3') ». Refondu au lot R5 du jalon 3 (décision 101 e : etatJ2.prise par paire, version 5) ; la forme
  // d'avant : « assert.equal(new DataView(tampon).getUint32(4, true), 4, 'versionEtat 4') ». Refondu au lot S1-1a du sprint S1
  // (champs du service des épingles, version 6) ; la forme d'avant : « assert.equal(new DataView(tampon).getUint32(4,
  // true), 5, 'versionEtat 5') ».
  const tampon = new ArrayBuffer(tailleEtat(P)), nb = copierEtat(P, tampon);
  assert.equal(new DataView(tampon).getUint32(4, true), 6, 'versionEtat 6');
  const R = restaurerPartie(eveil(), tampon.slice(0, nb));
  assert.equal(empreintePartie(R), empreintePartie(P));
});

// Les champs déclarés neufs (§ 3.7) : chacun change l'empreinte et passe par l'instantané et par l'état creux.
const NEUFS = [
  ['territoire', m => { m.territoire[m.L + 1] = 1; }],
  ['contactN', m => { m.contactN[m.L + 2] = 3; }],
  ['cicatrice', m => { m.cicatrice[m.L + 3] = 900; }],
  ['entaillee', m => { m.entaillee[4 * (m.L + 4) + 1] = 1; }],
  ['rendue', m => { m.rendue[m.organismes[1].liste[0]] = 1; }],
  ['observateur', m => { m.etatJ2.observateur.points = 5; }],
  ['sorti', m => { m.etatJ2.sorti[0] = 0.25; }],
  ['poussees', m => { m.etatJ2.poussees[1].reste = 2; }],
  ['mercis', m => { m.etatJ2.mercis[2].compte = 1; }],
  ['pioche', m => { m.etatJ2.pioche.focus = 2; }],
  ['lieu.rang', m => { m.etatJ2.lieu.rang = 2; }],
  ['lieu.breche', m => { m.etatJ2.lieu.breche = { x0: 78, y0: 56, x1: 82, y1: 58 }; }],
  ['brecheE', m => { m.etatJ2.brecheE = 1; }],
  ['brecheC', m => { m.etatJ2.brecheC = 1; }],
  ['gisements[].sansTache', m => { m.etatJ2.sansTache[1] = 1; }],
  ['souche', m => { m.organismes[1].etatJ2.souche = 2; }],
  ['humeur', m => { m.organismes[1].humeur[0] = -3; }],
  ['epargnee', m => { m.organismes[1].etatJ2.epargnee = true; }],
  ['livre', m => { m.organismes[1].livre[m.organismes[1].liste[0]] = 0.5; }],
  ['couloir', m => { m.organismes[1].couloir[m.L + 5] = 4; }],
  ['touchees', m => { m.organismes[1].etatJ2.touchees = 2; }],
  ['pasContactSuite', m => { m.organismes[1].pasContactSuite[1] = 4; }],
  ['genome', m => { m.organismes[1].genome[3] = 2; }],
  ['parametresExprimes', m => { m.organismes[1].etatJ2.parametresExprimes.push({ Dmax: 1200 }); }],
  ['onde', m => { m.organismes[1].etatJ2.onde.rayon = 3; }],
  ['expressionEnAttente', m => { m.organismes[1].etatJ2.expressionEnAttente = { locus: 1, allele: 2 }; }],
  ['marques', m => { m.organismes[1].marques[5] = 1; }],
  ['profil', m => { m.organismes[1].profil[2] = 7; }],
  ['formes', m => { m.organismes[1].etatJ2.formes[0] = 100; }],
  ['accusFlux', m => { m.organismes[1].etatJ2.accusFlux.depense = 1.5; }],
  ['cause d\'un jeton', m => { m.organismes[1].etatJ2.jetons[0].cause = 3; }],
  ['fin d\'état d\'un jeton', m => { m.organismes[1].etatJ2.jetons[1].fin = 60; }],
  // (décision 45 : cellules nées d'une exploratrice sur un gisement, source du fait 9)
  ['evolution.exploration', m => { m.organismes[1].etatJ2.evolution.exploration = 1; }],
];

test('état déclaré neuf : chacun compte dans l\'empreinte, passe par l\'instantané et l\'état creux ; à 0 à la création', () => {
  const base = creerPartie({ scene: 'contact' }, { graine: 1 }), m0 = mondeDe(base);
  // remis à 0 (ou à leur valeur de chargement) à la création (le territoire, règle de la tâche 3 du lot 0a, est calculé
  // dès la passe du tic 1 : il se lit à la création, avant tout tic)
  assert.ok(m0.territoire.every(v => v === 0), 'territoire à 0 à la création');
  avancerPartie(base, 12, { auDela: true });
  const e0 = empreinteMonde(m0), s0 = instantane(m0);
  assert.ok(m0.contactN.every(v => v === 0) && m0.cicatrice.every(v => v === 0));
  assert.deepEqual([m0.etatJ2.brecheE, m0.etatJ2.brecheC, m0.etatJ2.lieu.breche], [0, 0, null]);
  assert.ok(m0.etatJ2.sansTache.every(v => v === 0));
  assert.equal(m0.organismes[2].etatJ2.epargnee, false);
  for (const [nom, changer] of NEUFS) {
    const P = creerPartie({ scene: 'contact' }, { graine: 1 }), m = mondeDe(P);
    avancerPartie(P, 12, { auDela: true });
    assert.equal(empreinteMonde(m), e0, `${nom} : même partie, même empreinte`);
    changer(m);
    const e = empreinteMonde(m);
    assert.notEqual(e, e0, `${nom} : l'empreinte le compte`);
    // instantané : restaurer la base puis l'instantané changé redonne l'empreinte changée
    const s = instantane(m);
    restaurer(m, s0); assert.equal(empreinteMonde(m), e0, `${nom} : instantané de base`);
    restaurer(m, JSON.parse(JSON.stringify(s))); assert.equal(empreinteMonde(m), e, `${nom} : l'instantané le garde`);
    // état creux (versionEtat 2)
    const tampon = new ArrayBuffer(tailleEtat(P)), nb = copierEtat(P, tampon);
    const R = restaurerPartie({ scene: 'contact' }, tampon.slice(0, nb));
    assert.equal(empreintePartie(R), e, `${nom} : l'état creux le garde`);
  }
});

test('partie : soumettreAutomate joue pour l\'organisme donné ; porteePartie rend l\'état à porter', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  soumettreAutomate(P, 2, { type: 'rappeler', tout: true });
  avancerPartie(P, 1);
  assert.equal(mondeDe(P).journal.at(-1).org, 2);
  const p = porteePartie(P);
  assert.deepEqual(Object.keys(p), ['genome', 'expressionEnAttente', 'marques', 'profil', 'azur', 'devoresAPorter']);
  assert.deepEqual(Object.keys(p.azur), ['sort', 'humeur']);
  assert.equal(p.azur.sort, null);
});
