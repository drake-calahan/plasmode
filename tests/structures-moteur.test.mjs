// Essais des structures face au moteur JavaScript (défaut 3 du tour 1) : la passe ne doit pas allouer de mémoire hors
// des objets d'événements, y compris sur un monde neuf. Les mesures sont faites dans un processus neuf (drapeaux du
// moteur : une grande nouvelle génération, pour qu'aucun ramassage ne tombe dans une passe mesurée ; la syntaxe interne
// %HaveSameMap compare les formes d'objets).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
function processus(script) {
  const r = spawnSync(process.execPath, ['--max-semi-space-size=64', '--min-semi-space-size=64', '--allow-natives-syntax', '--input-type=module', '-e', script],
    { cwd: racine, encoding: 'utf8', timeout: 100000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').pop());
}

// Trois graphes maillés l'un après l'autre, dans le même processus. Octets alloués par chaque passe (heapUsed autour
// de la passe, relevé à vide déduit), passes sans événement, à partir de la dixième passe de chaque monde.
const MAILLES = `
  const { mondeMaille } = await import('./tests/aides-structures.mjs');
  const { passeStructures } = await import('./src/logique/structures/index.js');
  const tas = () => process.memoryUsage().heapUsed;
  let vide = 0; for (let k = 0; k < 200; k++) { const a = tas(); const b = tas(); vide += b - a; } vide /= 200;
  const X = [], octets = [];
  for (let w = 0; w < 3; w++) {
    const d = mondeMaille({ L: 120, H: 100, R: 40, S: 6, graine: 100 + w }), { monde } = d, o = [];
    X.push(monde.travail.structures);
    for (let p = 0; p < 50; p++) {
      monde.tic += 10; d.basculer(20);
      const a = tas(); passeStructures(monde); const b = tas();
      if (p >= 10 && !monde.evenements.length) o.push(Math.max(0, b - a - vide));
      monde.evenements.length = 0;
    }
    octets.push(o);
  }
  console.log(JSON.stringify({ memeForme: %HaveSameMap(X[0], X[1]) && %HaveSameMap(X[1], X[2]), octets }));
`;

test('les tableaux de travail de deux mondes ont la même forme d\'objet, et la passe d\'un monde neuf n\'alloue presque rien', () => {
  const { memeForme, octets } = processus(MAILLES);
  // un littéral de plus de 127 propriétés recevait une forme neuve à chaque monde : tout le code compilé pour le premier
  // se désoptimisait sur le suivant (11 Mio alloués sur 28 passes du deuxième monde)
  assert.equal(memeForme, true);
  for (const w of [1, 2]) {
    const o = octets[w], total = o.reduce((s, x) => s + x, 0), tri = [...o].sort((x, y) => x - y), mediane = tri[tri.length >> 1];
    assert.ok(o.length >= 20, `monde ${w + 1} : ${o.length} passes sans événement`);
    // reste mesuré : 144 à 192 octets par passe, des nombres décimaux lus par des fonctions d'une fois par passe sans
    // boucle (evenementsReseau, reconnaitre) que le moteur ne compile qu'après un millier d'appels (docs, § 10.3) ; une
    // passe sur trois essais environ prend jusqu'à 22 Kio (une compilation en tâche de fond pas encore installée)
    assert.ok(mediane <= 256, `monde ${w + 1} : médiane ${mediane} octets par passe`);
    assert.ok(tri[Math.floor(0.9 * tri.length)] <= 2048, `monde ${w + 1} : 9e décile ${tri[Math.floor(0.9 * tri.length)]} octets`);
    assert.ok(total <= 65536, `monde ${w + 1} : ${total} octets en ${o.length} passes`);
  }
});

// Partie de référence neuve (graine 7, joueur scripté), 1 000 passes (10 000 tics). Octets alloués par chaque étape du tic
// (heapUsed autour de l'étape, relevé à vide de la même enveloppe déduit ; une étape pendant laquelle un ramassage a eu
// lieu, le tas diminue, n'est pas comptée) ; pour la passe des structures, octets de chaque passe sans événement.
const PARTIE = `
  const { sceneJeu } = await import('./tests/aides-structures.mjs');
  const { avancer } = await import('./src/logique/monde.js');
  const s = sceneJeu({ graine: 7 }), { monde } = s, tas = () => process.memoryUsage().heapUsed, vide = () => {};
  let v = 0; for (let k = 0; k < 2000; k++) { const a = tas(); vide(); const b = tas(); v += b - a; } v /= 2000;
  const sans = [], sans300 = []; let tics = 0, passes = 0, structures = 0, corps = 0;
  for (const e of monde.etapes) {
    const f = e.fonction, nom = e.nom;
    e.fonction = m => {
      const n0 = m.evenements.length, a = tas(); f(m); const b = tas(); const x = b - a - v;
      if (nom === 'structures') { passes++; if (b >= a && m.evenements.length === n0) { sans.push(x); if (passes <= 300) sans300.push(x); } }
      if (b < a || tics >= 3000) return;
      if (nom === 'structures') structures += x; else corps += x;
    };
  }
  while (passes < 1000) { const a = tas(); s.joueur.tic(); const b = tas(); if (b >= a && tics < 3000) corps += b - a - v; avancer(monde); tics++; monde.evenements.length = 0; }
  const somme = t => t.reduce((x, y) => x + Math.max(0, y), 0);
  console.log(JSON.stringify({ n300: sans300.length, total300: somme(sans300), n: sans.length, moyenne: somme(sans) / sans.length, structures, corps }));
`;

test('une partie neuve : la passe alloue au plus 1 Kio par passe sans événement sur ses 1 000 premières passes, et presque rien de ce que le tic alloue', () => {
  const { n300, total300, n, moyenne, structures, corps } = processus(PARTIE);
  assert.ok(n300 >= 250 && n >= 800, `${n300} passes sans événement sur les 300 premières, ${n} sur 1 000`);
  // décision 8 c du directeur : au plus 1 Kio par passe en moyenne hors des événements, après la chauffe, sur 1 000 passes
  // (mesuré : de 396 à 634 octets sur 5 essais ; 2 292 avant les corrections du tour 2 — chauffe dans le bon ordre,
  // démentis, bilan, plexus et brèches sans chemin rare qui désoptimise : docs § 10.3)
  assert.ok(moyenne <= 1024, `${moyenne.toFixed(0)} octets par passe sans événement en moyenne sur ${n} passes`);
  // 300 premières passes : sans chauffe ni formes d'objets partagées, 18 Mio ; tour 1, de 1,1 à 2,2 Mio (tolérance 4 Mio) ;
  // mesuré : de 274 à 420 Kio sur 5 essais ; tolérance : le double du pire
  assert.ok(total300 <= 840 * 1024, `${(total300 / 1024).toFixed(0)} Kio en ${n300} passes`);
  // et pas plus de 10 % de ramassages mineurs que le corps seul sur 3 000 tics : la passe (événements compris) alloue
  // une part négligeable de ce qu'allouent les autres étapes du tic et le joueur (mesuré : de 0,43 à 0,86 % sur 5 essais ;
  // tolérance : le double du pire)
  assert.ok(structures <= 0.0172 * corps, `structures ${(structures / 1024).toFixed(0)} Kio, reste du tic ${(corps / 1024).toFixed(0)} Kio`);
});

test('la chauffe du moteur ne change rien à ce que la reconnaissance trouve', () => {
  // le même dessin, d'abord sans chauffe (premier monde du processus), puis avec (la chauffe a lieu à son installation)
  const r = processus(`
    const { mondeMaille } = await import('./tests/aides-structures.mjs');
    const { passeStructures } = await import('./src/logique/structures/index.js');
    const h = (t, x) => { const u = new Uint8Array(t.buffer, t.byteOffset, t.byteLength); for (let i = 0; i < u.length; i++) x = Math.imul(x ^ u[i], 16777619); return x >>> 0; };
    const jouer = options => {
      const d = mondeMaille({ L: 120, H: 100, R: 40, S: 6, options }), { monde, org } = d; let ev = '';
      for (let p = 0; p < 40; p++) { monde.tic += 10; d.basculer(20); passeStructures(monde); for (const e of monde.evenements) ev += JSON.stringify(e); monde.evenements.length = 0; }
      return [ev.length, h(org.structEtat, h(org.structPistes, h(org.structCellules, h(monde.masqueVeine, 0x811c9dc5)))), ev];
    };
    const froid = jouer({ chauffe: 0 }), chaud = jouer({});
    console.log(JSON.stringify({ froid: froid.slice(0, 2), chaud: chaud.slice(0, 2), memesEvenements: froid[2] === chaud[2] }));
  `);
  assert.ok(r.froid[0] > 0, 'des événements sont publiés');
  assert.equal(r.memesEvenements, true);
  assert.deepEqual(r.chaud, r.froid);
});
