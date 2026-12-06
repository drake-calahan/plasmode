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

// Partie de référence neuve (graine 7, joueur scripté) : octets alloués par chacune des 300 premières passes (heapUsed
// autour de l'étape, relevé à vide de la même enveloppe déduit), passes sans événement.
const PARTIE = `
  const { sceneJeu } = await import('./tests/aides-structures.mjs');
  const { avancer } = await import('./src/logique/monde.js');
  const s = sceneJeu({ graine: 7 }), { monde } = s, etape = monde.etapes.find(e => e.nom === 'structures'), f = etape.fonction;
  const tas = () => process.memoryUsage().heapUsed, vide = () => {}, o = [];
  let v = 0; for (let k = 0; k < 2000; k++) { const a = tas(); vide(); const b = tas(); v += b - a; } v /= 2000;
  etape.fonction = m => { const n0 = m.evenements.length, a = tas(); f(m); const b = tas(); if (m.evenements.length === n0) o.push(b - a - v); };
  while (monde.tic < 3000) { s.joueur.tic(); avancer(monde); monde.evenements.length = 0; }
  console.log(JSON.stringify({ n: o.length, total: o.reduce((x, y) => x + Math.max(0, y), 0) }));
`;

test('les 300 premières passes d\'une partie neuve allouent peu : la chauffe a compilé la passe avant la première seconde', () => {
  const { n, total } = processus(PARTIE);
  assert.ok(n >= 250, `${n} passes sans événement`);
  // sans chauffe ni formes d'objets partagées : 18 Mio ; mesuré : de 1,1 à 2,2 Mio, des fonctions d'une fois par passe
  // compilées après quelques centaines de passes et des chemins rares qu'une partie emprunte pour la première fois
  assert.ok(total <= 4 * 1048576, `${(total / 1048576).toFixed(2)} Mio en ${n} passes`);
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
