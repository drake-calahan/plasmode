// Décision 66 du cahier du jalon 2 (§ 0.11), J2-43 b : « aucune fonction d'une fois par seconde ou par passe ne dépend de
// sa compilation (recompterGisement, releverGisements, …) ». Mesuré dans la fenêtre du cahier (tics 2 000 à 7 000, scènes
// contact et duelMiroir nourri, tools/alloc.mjs) : l'étape des gisements (tic ≡ 9) allouait 416 octets à chaque seconde
// jusqu'à ce que le moteur compile recompterGisement, vers le tic 2 700 (scène contact : 29 536 octets en 71 secondes), et
// la croissance allouait à presque chaque naissance (duelMiroir nourri : 507 naissances, 34 576 à 70 576 octets), parce
// que les fonctions appelées une fois par naissance (le gagnant d'une cellule, l'arbitrage de la naissance disputée, la
// révélation autour de la neuve et l'annonce d'un gisement) restent dans l'interpréteur, qui met en boîte chaque décimal
// qu'il lit ou calcule : une naissance est un événement rare, comme une seconde.
// Mesure : l'étape (gisements ou croissance) entourée de trois relevés du tas (le coût du relevé déduit), les compilations
// faites en tâche de fond installées hors de la fenêtre (%DisableOptimizationFinalization) ; on compte les appels de
// l'étape qui allouent sans avoir publié d'événement, après 2 000 tics de chauffe, sur 3 000 tics. L'étape est mesurée
// dès le premier tic, et comptée à partir du 2 001e (refonte du montage, 09/12 : la sonde de b80c38d ne mesurait qu'à
// partir du 2 001e, « if (!actif) return f(mm) » ; le relevé, neuf à ce tic, et le changement de chemin de la sonde
// coûtaient à eux seuls 2 624 octets à chacune des trois premières secondes mesurées, que l'étape soit sans reste ou non :
// voir docs/v2/j2/lot-corps.md, section « Décision 66 (09/12) »).
// Seconde refonte du montage (09/12, reprise de la décision 66) : le relevé du tas, process.memoryUsage().heapUsed, allouait
// à chaque lecture (l'objet rendu), si bien que les intervalles d'étalonnage du relevé allouaient eux aussi ; sous charge,
// leur comptage variait de 8 à 72 octets une seconde sur 300 environ (7 reprises sur 45 en échec, scène contact), et une
// fonction témoin vide, mesurée de même, montrait la même signature (8 octets, qu'aucun objet ne peut avoir : sans
// compression des pointeurs, le plus petit fait 16 octets). Le relevé lit désormais le tampon des statistiques du tas de
// node (internalBinding('v8'), drapeau --expose-internals), rempli en C++ et lu par mots de 16 bits, sans allocation :
// même grandeur (used_heap_size), mêmes noms, même fenêtre, mêmes attendus. Voir docs/v2/j2/lot-corps.md, section
// « Décision 66 (09/12) ». Les drapeaux
// --turbo-filter=-f et --maglev-filter=-f interdisent aux deux compilateurs de compiler f : l'étape ne doit rien allouer
// même alors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const SONDE = (scene, etape) => `
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } = await import('./src/jeu/partie.js');
  const P = creerPartie(${scene === 'duelMiroir' ? "{ scene: 'duelMiroir', nourri: true }" : `{ scene: '${scene}' }`}, { graine: 1 }), m = mondeDe(P), A = { auDela: true };
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  // le tas occupé (used_heap_size, la grandeur de process.memoryUsage().heapUsed), relu sans rien allouer : le tampon des
  // statistiques de node, rempli en C++, lu par mots de 16 bits (entier exact d'un double positif sous 2^31, petit-boutiste)
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3);
  let actif = false, appels = 0, nonNuls = 0, octets = 0, avecEv = 0;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  for (const e of m.etapes) if (e.nom === '${etape}') {
    const f = e.fonction;
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { avecEv++; return; }
      if (x === x) { appels++; if (x > 0) { nonNuls++; octets += x; } }
    };
  }
  const pas = () => { avancerPartie(P, 1, A); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); };
  for (let t = 0; t < 2000; t++) pas();
  actif = true;
  let nees = 0; for (const o of m.organismes) if (o) nees -= o.etat.nees;
  for (let t = 0; t < 3000; t++) pas();
  for (const o of m.organismes) if (o) nees += o.etat.nees;
  console.log(JSON.stringify({ appels, nonNuls, octets, avecEv, nees }));
`;
function sonder(scene, etape, drapeaux = []) {
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', ...drapeaux, '--input-type=module', '-e', SONDE(scene, etape)], { cwd: racine, encoding: 'utf8', timeout: 170000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
const interdire = f => f === null ? [] : [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`];

for (const f of [null, 'recompterGisement', 'releverGisements']) {
  test(`décision 66 : l'étape des gisements n'alloue rien dans la fenêtre de J2-43 b (scène contact, tics 2 000 à 5 000)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const { appels, nonNuls, octets } = sonder('contact', 'gisements', interdire(f));
    assert.ok(appels >= 290, `${appels} secondes sans événement`);
    assert.equal(nonNuls, 0, `${nonNuls} secondes sur ${appels} allouent (${octets} octets en tout)`);
  });
}

for (const f of [null, 'gagnant', 'arbitrageNaissance', 'revelerAutour', 'annoncerGisement']) {
  test(`décision 66 : la croissance n'alloue rien aux naissances dans la fenêtre de J2-43 b (duelMiroir nourri, tics 2 000 à 5 000)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const { appels, nonNuls, octets, nees } = sonder('duelMiroir', 'croissance', interdire(f));
    assert.ok(nees >= 200, `${nees} naissances dans la fenêtre`);
    assert.equal(nonNuls, 0, `${nonNuls} tics sur ${appels} allouent dans la croissance (${octets} octets en tout, ${nees} naissances)`);
  });
}

// Décision 70 du cahier du jalon 2 (§ 0.12) : l'intermittent de tests/tic.test.mjs (« explo graine 8 : 18 584 octets pour
// 3 événements, seuil 16 684 », essai des allocations avec la passe des structures). Rejoué 50 fois sous charge, il
// retombe (27 800 octets, 1 fois sur 50). Relevé tic par tic : 160 octets à chaque passe des structures (tic ≡ 1) à partir
// du tic 7 222, jusque vers le tic 10 410. L'organisme de l'exploration graine 8 n'a plus de cellule depuis le tic 7 213 ;
// preparer, pour un organisme sans cellule, appelle alors seuilsOrganisme elle-même (quatre produits et une racine,
// décimaux) au lieu de passer par noterCellule. Sous charge, la file des compilations de fond est pleine pendant la chauffe
// des structures : seuilsOrganisme y est marquée quatre fois sans être compilée, puis, fondue dans noterCellule compilée,
// n'est plus appelée seule tant que l'organisme vit ; à sa mort, elle tourne dans l'interpréteur, qui met ses décimaux en
// boîte (160 octets par passe), jusqu'à ce qu'elle redevienne chaude, 320 passes plus tard. Les drapeaux rendent le cas
// déterministe : aucun compilateur ne compile seuilsOrganisme. Mesure : l'étape « structures » entourée des trois relevés
// du tas d'alloc-rares (mêmes relevés sans allocation, même étalonnage), sur 200 passes à partir du 100e tic après la
// mort de l'organisme ; on compte les passes qui allouent sans avoir publié d'événement.
const SONDE_VIDE = `
  const { sceneReference } = await import('./src/logique/scenes.js');
  const { avancer } = await import('./src/logique/monde.js');
  const { monde: m, org } = sceneReference({ graine: 8, regles: {} });
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3);
  let actif = false, appels = 0, nonNuls = 0, octets = 0, avecEv = 0;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  for (const e of m.etapes) if (e.nom === 'structures') {
    const f = e.fonction;
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { avecEv++; return; }
      if (x === x) { appels++; if (x > 0) { nonNuls++; octets += x; } }
    };
  }
  while (org.n > 0 || m.tic < 7000) { avancer(m); if (m.tic > 12000) break; }
  const mort = m.tic;
  for (let t = 0; t < 100; t++) avancer(m);
  actif = true;
  for (let t = 0; t < 2000; t++) avancer(m);
  console.log(JSON.stringify({ mort, n: org.n, appels, nonNuls, octets, avecEv }));
`;
for (const f of [null, 'seuilsOrganisme']) {
  test(`décision 70 : la passe des structures d'un organisme sans cellule n'alloue rien (exploration graine 8, 200 passes après sa mort)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', ...interdire(f), '--input-type=module', '-e', SONDE_VIDE], { cwd: racine, encoding: 'utf8', timeout: 170000 });
    assert.equal(r.status, 0, r.stderr);
    const { mort, n, appels, nonNuls, octets } = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.ok(n === 0 && mort >= 7000 && mort <= 12000, `l'organisme n'a plus de cellule (tic ${mort}, ${n} cellules)`);
    assert.ok(appels >= 190, `${appels} passes sans événement`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sur ${appels} allouent (${octets} octets en tout)`);
  });
}

// Défaut 20 de la contre-épreuve du lot corps (cinquième, docs/v2/j2/contre-corps.md) : la décision 70 dans un monde à
// deux organismes. Tant que l'autre organisme vit, il réécrit les seuils de la passe à chacune de ses passes ; l'organisme
// mort ne doit pas les recalculer à chacune des siennes. Scène duelMiroir (graines 1 à 3, sans nourriture), jusqu'à la
// mort des deux organismes (12 000 tics au plus) ; on mesure les seules passes d'un organisme sans cellule pendant que
// l'autre en a (tic ≡ 2o − 1 mod 10), avec les mêmes relevés du tas que la sonde précédente, et l'on compte celles qui
// allouent sans avoir publié d'événement.
const SONDE_DEUX = `
  const { sceneDuelMiroir } = await import('./src/logique/scenes.js');
  const { avancer } = await import('./src/logique/monde.js');
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3);
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  const res = [];
  for (const graine of [1, 2, 3]) {
    const { monde: m, orgs } = sceneDuelMiroir({ graine });
    const [o1, o2] = orgs; let appels = 0, nonNuls = 0, octets = 0, avecEv = 0;
    for (const e of m.etapes) if (e.nom === 'structures') {
      const f = e.fonction;
      e.fonction = mm => {
        const n0 = mm.evenements.length, x = mesurer(f, mm);
        const o = mm.tic % 10 === 1 ? o1 : mm.tic % 10 === 3 ? o2 : null; if (!o) return;
        const autre = o === o1 ? o2 : o1;
        if (o.n !== 0 || autre.n === 0) return;
        if (mm.evenements.length !== n0) { avecEv++; return; }
        if (x === x) { appels++; if (x > 0) { nonNuls++; octets += x; } }
      };
    }
    while (m.tic < 12000 && (o1.n > 0 || o2.n > 0)) { avancer(m); m.evenements.length = 0; }
    res.push({ graine, fin: m.tic, appels, nonNuls, octets, avecEv });
  }
  console.log(JSON.stringify(res));
`;
for (const f of [null, 'seuilsOrganisme']) {
  test(`décision 70, deux organismes (défaut 20) : la passe d'un organisme sans cellule n'alloue rien pendant que l'autre vit (duelMiroir graines 1 à 3)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', ...interdire(f), '--input-type=module', '-e', SONDE_DEUX], { cwd: racine, encoding: 'utf8', timeout: 170000 });
    assert.equal(r.status, 0, r.stderr);
    const res = JSON.parse(r.stdout.trim().split('\n').pop());
    const appels = res.reduce((s, x) => s + x.appels, 0), nonNuls = res.reduce((s, x) => s + x.nonNuls, 0), octets = res.reduce((s, x) => s + x.octets, 0);
    assert.ok(appels >= 100, `${appels} passes d'un organisme mort pendant que l'autre vit (${JSON.stringify(res)})`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sur ${appels} allouent (${octets} octets en tout ; ${JSON.stringify(res)})`);
  });
}

// Décision 91 (b) du cahier du jalon 2 (§ 0.26), J2-43 b : crediterTresor (coeur.js), publiée parmi les allocateurs des
// batteries (docs/v2/j2/batteries.md, nuit 2), passe à des tampons préalloués : appelée par le transport pour chaque cœur
// à chaque tic, elle ne lit ni ne calcule elle-même un décimal hors d'une primitive compilée. Même sonde que l'étape des
// gisements (scène contact, tics 2 000 à 5 000, étape « transport ») : aucun tic sans événement n'alloue dans le transport,
// même quand aucun compilateur ne compile crediterTresor.
test('décision 91 (b), J2-43 b : le transport n\'alloue rien dans la fenêtre de J2-43 b (scène contact, tics 2 000 à 5 000) même quand aucun compilateur ne compile crediterTresor', () => {
  const { appels, nonNuls, octets } = sonder('contact', 'transport', interdire('crediterTresor'));
  assert.ok(appels >= 2900, `${appels} tics sans événement`);
  assert.equal(nonNuls, 0, `${nonNuls} tics sur ${appels} allouent dans le transport (${octets} octets en tout)`);
});

// J3-15 (b) (cahier du J3, partie 1 ; lot C4) : les étapes neuves de l'acte II, « 0 octet alloué par tic, au sens des
// tests existants » (le relevé et le comptage ci-dessus : un appel de l'étape qui alloue sans avoir publié d'événement).
// Étapes et ce qu'elles portent : lieu (la repousse des colonies, retenue.js), transport (la Retenue, le périssable
// étendu au chantier et au trésor par perirHorsTissu, la matière par mt), tissu (le changement de type), tissusPassifs
// (les tissus passifs), avec croissance et morts. Scènes à K = 2, acte II : la colonie (Retenue au cran 2, Piller ; puis
// au cran 0 et 1 dans la fenêtre, et le cran de transport à 4), et grandCorps (5 000 cellules nourries, 100 × 100).
const SONDE_ACTE2 = (scene, chauffe, fenetre) => `
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe, soumettreJoueur } = await import('./src/jeu/partie.js');
  const P = creerPartie(${JSON.stringify(scene)}, { graine: 1 }), m = mondeDe(P), A = { auDela: true };
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3);
  let actif = false;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  const res = {};
  for (const e of m.etapes) if (['lieu', 'transport', 'tissu', 'tissusPassifs', 'croissance', 'morts'].includes(e.nom)) {
    const f = e.fonction, r = res[e.nom] = { appels: 0, nonNuls: 0, octets: 0, avecEv: 0 };
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { r.avecEv++; return; }
      if (x === x) { r.appels++; if (x > 0) { r.nonNuls++; r.octets += x; } }
    };
  }
  const pas = () => { avancerPartie(P, 1, A); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); };
  for (let t = 0; t < ${chauffe}; t++) pas();
  actif = true;
  for (let t = 0; t < ${fenetre}; t++) {
    if (t === 100) soumettreJoueur(P, { type: 'retenue', gisement: 1, cran: 0 });
    if (t === 300) soumettreJoueur(P, { type: 'retenue', gisement: 1, cran: 1 });
    if (t === 500) soumettreJoueur(P, { type: 'regler', reglage: 'cran', valeur: 4 });
    pas();
  }
  let vivantes = 0; for (let i = 0; i < m.N; i++) if (m.proprio[i] !== 0) vivantes++;
  console.log(JSON.stringify({ res, vivantes, acte: m.etat.acte, K: m.K }));
`;
for (const [nom, scene, chauffe, fenetre] of [['colonie', { scene: 'colonie' }, 2000, 3000], ['grandCorps', { scene: 'grandCorps', cellules: 5000, K: 2 }, 2000, 1000]]) {
  test(`J3-15 (b) : les étapes neuves de l'acte II (repousse, Retenue, périssable étendu, changement de type, tissus passifs, matière par mt) n'allouent rien par tic (${nom}, K = 2, tics ${chauffe} à ${chauffe + fenetre})`, { timeout: 600000 }, () => {
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE_ACTE2(scene, chauffe, fenetre)], { cwd: racine, encoding: 'utf8', timeout: 590000 });
    assert.equal(r.status, 0, r.stderr);
    const { res, vivantes, acte, K } = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.equal(acte, 2, "l'acte II");
    assert.equal(K, 2);
    assert.ok(vivantes > 0, 'des cellules vivantes');
    for (const etape of ['lieu', 'transport', 'tissu', 'tissusPassifs', 'croissance', 'morts']) {
      const e = res[etape];
      assert.ok(e, `l'étape ${etape} existe`);
      const attendus = etape === 'tissusPassifs' ? fenetre / 10 : fenetre;
      assert.ok(e.appels >= 0.9 * attendus - e.avecEv, `${etape} : ${e.appels} appels sans événement (${e.avecEv} avec)`);
      assert.equal(e.nonNuls, 0, `${etape} : ${e.nonNuls} appels sur ${e.appels} allouent (${e.octets} octets en tout)`);
    }
  });
}
