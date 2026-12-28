// La chauffe des chemins rares neufs du corps de l'acte I (cahier du jalon 2, § 7.2, tâche 9 ; J2-43 b) : au chargement
// (la première partie créée ou restaurée dans le processus), la coupe étrangère, l'entaille, la merci, Dévorer, Épargner,
// le cœur tué, la Poussée et Rendre se jouent chacun au moins une fois, sur de petites scènes jetées ensuite (Choix de
// forme : comme le rodage des structures au J1 et la chauffe de l'évolution), sans toucher la partie : même empreinte avec
// et sans chauffe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, empreinteMonde } from '../src/logique/monde.js';
import { sceneContact, sceneDuelMiroir, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { creerPartie, restaurerPartie, avancerPartie, empreintePartie, instantanePartie } from '../src/jeu/partie.js';

const CHEMINS = ['coupeEtrangere', 'entaille', 'merci', 'devorer', 'epargner', 'coeurTue', 'poussee', 'rendre', 'promesses'];
// (par import dynamique : avant le module, chaque essai échoue pour lui-même)
const module = () => import('../src/logique/chauffe-corps.js');

/** Empreintes de trois parties jouées hors de partie.js (donc sans déclencher la chauffe). */
function empreintes() {
  const r = [];
  { const { monde } = sceneContact({ graine: 2 }); for (let t = 0; t < 400; t++) avancer(monde); r.push(empreinteMonde(monde)); }
  { const { monde } = sceneDuelMiroir({ graine: 1 }); for (let t = 0; t < 300; t++) avancer(monde); r.push(empreinteMonde(monde)); }
  { const { monde, org } = sceneReference({ graine: 7 }), j = creerJoueurPrototype(monde, org); for (let t = 0; t < 600; t++) { j.tic(); avancer(monde); } r.push(empreinteMonde(monde)); }
  return r;
}

test('chauffe du corps : chaque chemin rare joué au chargement, une fois par processus, sans toucher les parties', async () => {
  const { chauffeCorps } = await module();
  assert.equal(chauffeCorps().faite, false, 'rien avant la première partie');
  const avant = empreintes();
  const A = creerPartie({ scene: 'contact' }, { graine: 2 });
  const c = chauffeCorps();
  assert.equal(c.faite, true);
  for (const k of CHEMINS) assert.ok(c[k] >= 1, `${k} : ${c[k]}`);
  const B = creerPartie({ scene: 'contact' }, { graine: 2 });
  assert.deepEqual(chauffeCorps(), c, 'une seule fois par processus');
  restaurerPartie({ scene: 'contact' }, instantanePartie(A));
  assert.deepEqual(chauffeCorps(), c, 'restaurer ne la rejoue pas');
  assert.deepEqual(empreintes(), avant, 'les mêmes parties, jouées avant et après la chauffe, ont la même empreinte');
  avancerPartie(A, 300); avancerPartie(B, 300);
  assert.equal(empreintePartie(A), empreintePartie(B), 'après 300 tics');
});

test('chauffe du corps : restaurerPartie la joue aussi quand elle est la première du processus', () => {
  // l'instantané d'une partie, écrit en JSON, relu par un processus neuf qui ne crée aucune partie
  const A = creerPartie({ scene: 'reference', joueur: true }, { graine: 3 });
  avancerPartie(A, 20);
  const d = mkdtempSync(path.join(tmpdir(), 'chauffe-corps-')), f = path.join(d, 'instantane.json');
  writeFileSync(f, JSON.stringify(instantanePartie(A)));
  const racine = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + '/').href;
  const code = `const p = await import(${JSON.stringify(racine + 'src/jeu/partie.js')}); const c = await import(${JSON.stringify(racine + 'src/logique/chauffe-corps.js')});
    const fs = await import('node:fs'); const avant = c.chauffeCorps().faite;
    const P = p.restaurerPartie({ scene: 'reference', joueur: true }, JSON.parse(fs.readFileSync(${JSON.stringify(f)}, 'utf8')));
    console.log(JSON.stringify({ avant, apres: c.chauffeCorps(), empreinte: p.empreintePartie(P) }));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(o.avant, false);
  assert.equal(o.apres.faite, true);
  for (const k of CHEMINS) assert.ok(o.apres[k] >= 1, `${k} : ${o.apres[k]}`);
  assert.equal(o.empreinte, empreintePartie(A), 'la partie restaurée est celle sauvée');
});

test('chauffe du corps : le territoire à égalité (une cellule libre à la même distance de deux souches) est vu au chargement', async () => {
  // (chemin rare de calculerTerritoire : sans lui, la scène contact désoptimisait etapeTerritoires vers le tic 3 700,
  // tools/desopt.mjs --scene contact)
  const { chaufferCorps, chauffeCorps } = await module();
  chaufferCorps();
  assert.ok(chauffeCorps().territoireEgal >= 1, `cellules à égalité : ${chauffeCorps().territoireEgal}`);
});

// Décision 66 du cahier du jalon 2 (§ 0.11, J2-43 b) : les fonctions du tic appelées une fois par tic (naissances, par
// exemple) n'étaient compilées par le moteur que vers le tic 2 200 à 2 500 d'une partie, donc dans la fenêtre du budget
// (tics 2 000 à 7 000) : 26 tics de la croissance allouaient de 300 à 400 octets chacun (duelMiroir nourri). La chauffe
// fait tourner le tic entier (structures comprises) au moins 1 500 tics sur deux corps de souches différentes qui croissent
// vers des gisements (rodage du tic), et les naissances y sont nombreuses.
test('chauffe du corps : le tic entier tourne au moins 1 500 tics sur deux corps qui croissent (rodage du tic, décision 66)', async () => {
  const { chaufferCorps, chauffeCorps } = await module();
  chaufferCorps();
  const c = chauffeCorps();
  assert.ok(c.rodageTics >= 1500, `tics du rodage : ${c.rodageTics}`);
  assert.ok(c.rodageNaissances >= 200, `naissances du rodage : ${c.rodageNaissances}`);
  assert.ok(c.rodagePasses >= 100, `passes des structures du rodage : ${c.rodagePasses}`);
});
