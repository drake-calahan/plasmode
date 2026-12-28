// J2-45 Déterminisme (cahier du jalon 2, § 2.3 E ; § 7.10, tâche 4 ; décision 90 h) : la partie J2 du harnais des moteurs.
// Le harnais rejoue graine et journal (D9) des journaux du lot L (tests/donnees/j2-<lieu>-g<n>.json, Scripté des lieux 2 à
// 4, et j2-campagne-g<n>.json, campagne jouée par les Scriptés d'Éveil à La lampe), le lieu chargé deux fois, et relit une
// sauvegarde (conteneur PLSM 2, sauvegarde.js) prise au milieu de chaque partie dans une page neuve. Seuil : mêmes
// empreintes de chaque seconde sous les 5 environnements, aux deux chargements et après la relecture.
// Ici, la version courte sous Node (parties tronquées) ; la version entière tourne dans .github/workflows/moteurs.yml
// (sur la copie de la branche essais/moteurs-j2, décision 90 h).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jouerJ2, reprendreJ2, fusionnerReprises, versBase64, depuisBase64 } from '../tools/moteurs/harnais-j2.js';
import { comparerJ2, lireJournauxJ2, lireLieuxJ2 } from '../tools/moteurs/node.mjs';

const lire = f => JSON.parse(readFileSync(new URL(`./donnees/${f}.json`, import.meta.url), 'utf8'));
const NOEUD = fileURLToPath(new URL('../tools/moteurs/node.mjs', import.meta.url));

test('J2-45 : le harnais du J2 ne touche à aucune API de Node ni du navigateur', () => {
  const source = readFileSync(new URL('../tools/moteurs/harnais-j2.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const mot of ['process', 'require(', 'node:', 'window', 'document', 'globalThis', 'performance', 'fetch(', 'Date', 'btoa', 'atob', 'Buffer']) {
    assert.ok(!source.includes(mot), `harnais-j2.js contient « ${mot} »`);
  }
});

test('J2-45 : base 64 aller et retour (les octets de la sauvegarde passent d\'une page à l\'autre)', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 255, 1000]) {
    const o = new Uint8Array(n);
    for (let i = 0; i < n; i++) o[i] = (i * 151 + 7) & 255;
    assert.deepEqual(depuisBase64(versBase64(o)), o);
  }
  assert.equal(versBase64(Uint8Array.of(0x50, 0x4C, 0x53, 0x4D)), 'UExTTQ==');
});

test('J2-45 : un journal de lieu rejoué deux fois, conforme à ses empreintes enregistrées, et la sauvegarde du milieu relue à l\'identique', () => {
  const lieux = lireLieuxJ2(), d = lire('j2-detour-g1'), avant = JSON.stringify(lieux);
  const r = jouerJ2(lieux, [{ nom: 'j2-detour-g1', donnees: d }], { tics: 300 });
  assert.equal(r.parties.length, 1);
  const p = r.parties[0];
  assert.equal(p.graine, 'j2-detour-g1');
  assert.equal(p.lieu, 'detour');
  assert.equal(p.tics, 300);
  assert.equal(p.empreintes.length, 30);
  assert.deepEqual(p.empreintes, d.empreintes.slice(0, 30), 'les empreintes de chaque seconde sont celles du journal');
  assert.deepEqual(p.journal, { conforme: true, seconde: -1 });
  assert.equal(p.chargementsIdentiques, true);
  assert.equal(p.issue, null, 'partie tronquée : aucune issue');
  assert.equal(r.sauvegardes.length, 1);
  assert.deepEqual({ cle: r.sauvegardes[0].cle, tic: r.sauvegardes[0].tic }, { cle: 'j2-detour-g1', tic: 150 });
  assert.equal(typeof r.sauvegardes[0].octets, 'string', 'octets en base 64');
  const o = depuisBase64(r.sauvegardes[0].octets);
  assert.deepEqual([...o.subarray(0, 4)], [0x50, 0x4C, 0x53, 0x4D], 'conteneur PLSM');
  assert.equal(new DataView(o.buffer).getUint32(4, true), 2, 'version 2 du conteneur');
  // la reprise, faite ici dans le même processus (le lanceur la fait dans un fil neuf, le navigateur dans une page neuve)
  const q = reprendreJ2(lieux, [{ nom: 'j2-detour-g1', donnees: d }], r.sauvegardes, { tics: 300 });
  assert.equal(q.reprises.length, 1);
  assert.equal(q.reprises[0].cle, 'j2-detour-g1');
  assert.equal(q.reprises[0].tic, 150);
  assert.deepEqual(q.reprises[0].empreintes, d.empreintes.slice(15, 30));
  fusionnerReprises(r, q);
  assert.deepEqual(p.relecture, { tic: 150, identique: true, seconde: -1 });
  assert.equal(JSON.stringify(lieux), avant, 'les lieux reçus restent intacts');
});

test('J2-45 : un journal falsifié est relevé à sa première seconde fausse, une reprise fausse aussi', () => {
  const lieux = lireLieuxJ2(), d = lire('j2-contact-g1');
  d.empreintes[7] ^= 1;
  const r = jouerJ2(lieux, [{ nom: 'j2-contact-g1', donnees: d }], { tics: 120 });
  assert.deepEqual(r.parties[0].journal, { conforme: false, seconde: 7 });
  assert.equal(r.parties[0].chargementsIdentiques, true);
  const q = reprendreJ2(lieux, [{ nom: 'j2-contact-g1', donnees: d }], r.sauvegardes, { tics: 120 });
  q.reprises[0].empreintes[2] ^= 1;
  fusionnerReprises(r, q);
  assert.deepEqual(r.parties[0].relecture, { tic: 60, identique: false, seconde: 8 });
});

test('J2-45 : une campagne rejouée lieu après lieu avec l\'état porté (finirLieu), conforme à l\'état enregistré à l\'entrée, et sa sauvegarde relue avec le bloc de campagne', () => {
  const lieux = lireLieuxJ2(), d = lire('j2-campagne-g1');
  const r = jouerJ2(lieux, [{ nom: 'j2-campagne-g1', donnees: d }], { tics: 1500 });
  // Éveil (1 411 tics) va au bout et se gagne ; Le détour s'arrête à 1 500 tics ; la campagne s'arrête là
  assert.deepEqual(r.parties.map(p => p.graine), ['j2-campagne-g1/0-eveil', 'j2-campagne-g1/1-detour']);
  const [eveil, detour] = r.parties;
  assert.deepEqual(eveil.issue, d.lieux[0].issue);
  assert.equal(eveil.empreinteFin, d.lieux[0].empreinteFin);
  assert.equal(eveil.tics, d.lieux[0].duree);
  assert.equal(detour.tics, 1500);
  for (const p of r.parties) {
    assert.deepEqual(p.journal, { conforme: true, seconde: -1 }, p.graine);
    assert.equal(p.chargementsIdentiques, true, p.graine);
    assert.equal(p.porteConforme, true, `${p.graine} : l'état porté à l'entrée est celui du journal`);
  }
  assert.deepEqual(r.sauvegardes.map(s => [s.cle, s.tic]), [['j2-campagne-g1/0-eveil', 700], ['j2-campagne-g1/1-detour', 750]]);
  const q = reprendreJ2(lieux, [{ nom: 'j2-campagne-g1', donnees: d }], r.sauvegardes, { tics: 1500 });
  assert.deepEqual(q.reprises.map(x => x.campagne), [
    { rang: 0, graine: 1, essais: 0, porteConforme: true },
    { rang: 1, graine: 1, essais: 0, porteConforme: true },
  ]);
  assert.equal(q.reprises[0].empreinteFin, d.lieux[0].empreinteFin, 'Éveil repris finit sur la même empreinte');
  fusionnerReprises(r, q);
  for (const p of r.parties) assert.equal(p.relecture.identique, true, p.graine);
});

test('J2-45 : les journaux du J2 lus par le lanceur sont les 9 des lieux et les 3 des campagnes', () => {
  const j = lireJournauxJ2();
  assert.deepEqual(j.map(f => f.nom), [
    'j2-detour-g1', 'j2-detour-g2', 'j2-detour-g3', 'j2-contact-g1', 'j2-contact-g2', 'j2-contact-g3',
    'j2-lampe-g1', 'j2-lampe-g2', 'j2-lampe-g3', 'j2-campagne-g1', 'j2-campagne-g2', 'j2-campagne-g3',
  ]);
  assert.deepEqual(Object.keys(lireLieuxJ2()), ['eveil', 'detour', 'contact', 'lampe']);
});

test('J2-45 : le lanceur Node joue les journaux, reprend chaque sauvegarde dans un fil neuf, et la comparaison relève chargement, journal, relecture et écart entre environnements', () => {
  const dossier = mkdtempSync(path.join(tmpdir(), 'moteurs-j2-'));
  try {
    const sortie = path.join(dossier, 'a.json');
    const x = spawnSync(process.execPath, [NOEUD, '--j2', '--journaux', 'j2-lampe-g2', '--tics', '200', '--sortie', sortie], { encoding: 'utf8' });
    assert.equal(x.status, 0, x.stderr);
    const a = JSON.parse(readFileSync(sortie, 'utf8'));
    assert.equal(a.j2, true);
    assert.match(a.reprise, /fil neuf/);
    assert.equal(a.parties.length, 1);
    assert.deepEqual(a.parties[0].relecture, { tic: 100, identique: true, seconde: -1 });
    assert.equal(comparerJ2([a, a]).identiques, true);
    // un autre environnement dont une seconde diffère, un chargement différent, une relecture fausse, un journal non conforme
    const b = JSON.parse(JSON.stringify(a)); b.environnement = 'b'; b.parties[0].empreintes[3] ^= 1;
    const c = JSON.parse(JSON.stringify(a)); c.environnement = 'c'; c.parties[0].chargementsIdentiques = false;
    c.parties[0].relecture.identique = false; c.parties[0].journal = { conforme: false, seconde: 4 };
    const r = comparerJ2([a, b, c]);
    assert.equal(r.identiques, false);
    assert.deepEqual(r.ecarts.map(e => [e.environnement, e.graine, e.seconde]), [['b', 'j2-lampe-g2', 3]]);
    assert.deepEqual(r.chargements, [{ environnement: 'c', graine: 'j2-lampe-g2' }]);
    assert.deepEqual(r.relectures, [{ environnement: 'c', graine: 'j2-lampe-g2', tic: 100 }]);
    assert.deepEqual(r.journaux, [{ environnement: 'c', graine: 'j2-lampe-g2', seconde: 4 }]);
    // la comparaison en ligne de commande sort en erreur
    const fb = path.join(dossier, 'b.json');
    writeFileSync(fb, JSON.stringify(b));
    const y = spawnSync(process.execPath, [NOEUD, '--comparer-j2', sortie, fb], { encoding: 'utf8' });
    assert.equal(y.status, 1);
    const z = spawnSync(process.execPath, [NOEUD, '--comparer-j2', sortie, sortie], { encoding: 'utf8' });
    assert.equal(z.status, 0, z.stdout + z.stderr);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('J2-45 : le workflow « moteurs » joue la partie J2 sous Node (22 et 24) et sous les trois navigateurs, puis la compare', () => {
  const w = readFileSync(new URL('../.github/workflows/moteurs.yml', import.meta.url), 'utf8');
  assert.match(w, /node tools\/moteurs\/node\.mjs --j2 [^\n]*--sortie moteurs-j2-node\$\{\{ matrix\.node \}\}\.json/);
  assert.match(w, /node tools\/moteurs\/navigateurs\.mjs --j2 [^\n]*--navigateurs \$\{\{ matrix\.navigateur \}\}/);
  assert.match(w, /navigateur:\s*\[chromium, firefox, webkit\]/);
  assert.match(w, /node tools\/moteurs\/node\.mjs --comparer-j2 resultats\/moteurs-j2-node22\.json resultats\/moteurs-j2-node24\.json resultats\/moteurs-j2-chromium\.json resultats\/moteurs-j2-firefox\.json resultats\/moteurs-j2-webkit\.json/);
});

// Vu au premier passage sur essais/moteurs-j2 (run 48643797564) : ubuntu-latest est ubuntu-26.04, où
// « npx playwright install --with-deps » de Playwright 1.49.1 échoue (libicu74, libvpx9, libx264-164 introuvables).
test('J2-45 : les tâches des navigateurs du workflow « moteurs » tournent sur ubuntu-24.04 (Playwright 1.49.1 y installe ses dépendances)', () => {
  const w = readFileSync(new URL('../.github/workflows/moteurs.yml', import.meta.url), 'utf8');
  const taches = w.split(/\n  (?=[\w-]+:\n)/).filter(t => t.includes('playwright install'));
  assert.equal(taches.length, 2, 'navigateurs et navigateurs-j2');
  for (const t of taches) assert.match(t, /runs-on: ubuntu-24\.04/, t.split('\n')[0]);
});

// Décision 91 a (coût de J2-45 : environ 1,0 heure-cœur par passe, Chromium et Firefox 20 à 23 min chacun, lot I8) : les
// navigateurs ne rejouent qu'une partie par lieu, la campagne j2-campagne-g1 (Éveil, Le détour, Premier contact, La lampe,
// l'état porté composé lieu après lieu) ; Node rejoue tous les journaux, et comparer-j2 porte chaque partie des navigateurs
// sur celle de Node 22.
test('J2-45 : dans le workflow « moteurs », les navigateurs rejouent une partie par lieu (j2-campagne-g1), Node tous les journaux', () => {
  const w = readFileSync(new URL('../.github/workflows/moteurs.yml', import.meta.url), 'utf8');
  const ligne = motif => w.split('\n').find(l => motif.test(l)) ?? '';
  assert.match(ligne(/navigateurs\.mjs --j2/), /--journaux j2-campagne-g1(\s|$)/);
  assert.doesNotMatch(ligne(/node\.mjs --j2/), /--journaux/);
  const parLieu = lireJournauxJ2(['j2-campagne-g1'])[0].donnees.lieux.map(b => b.lieu);
  assert.deepEqual(parLieu, ['eveil', 'detour', 'contact', 'lampe'], 'une partie par lieu');
});

test('J2-45 : comparerJ2 accepte un environnement qui ne rejoue qu\'une partie des journaux de la référence', () => {
  const partie = (graine, e) => ({ graine, empreintes: e, chargementsIdentiques: true, journal: { conforme: true, seconde: -1 }, relecture: { tic: 10, identique: true, seconde: -1 } });
  const ref = { environnement: 'node', parties: [partie('a', [1, 2]), partie('b/0-eveil', [3, 4]), partie('b/1-detour', [5])] };
  const sous = { environnement: 'nav', parties: [partie('b/0-eveil', [3, 4]), partie('b/1-detour', [5])] };
  assert.equal(comparerJ2([ref, sous]).identiques, true);
  const faux = { environnement: 'nav', parties: [partie('b/0-eveil', [3, 9])] };
  assert.equal(comparerJ2([ref, faux]).identiques, false);
});
