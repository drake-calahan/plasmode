// Sprint S1, lot S1-1a (S1-13, docs/v2/s1/SPEC.md § 4.9) : aucune allocation dans le tic hors des événements, service
// relatif, prise et usure. La sonde est celle de tests/objectifs.test.mjs et tests/alloc-rares.test.mjs (relevé du tas sans
// allocation, %DisableOptimizationFinalization), sur les étapes que le lot touche : « intentions » (dmin_p, le maximum et
// l'usure une fois par seconde), « objectifs » (le relevé des tenues) et « transport » (le compte des pointes servies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// (refondu à la décision 162 : la partie se joue deux fois dans le même processus, et seule la seconde se mesure. Azur y pose sa
// première épingle sur un flocon au tic 1 072 ; la prise, jamais jouée avant, recevait du moteur ses vecteurs de profil au bout de cinq
// appels, 280 octets au tic 1 119, comptés au jeu. Ils disparaissent sous --no-lazy-feedback-allocation. Le monde de la seconde partie est
// neuf : ce que le jeu créerait au premier besoin se voit toujours. Forme d'avant : une seule partie, mesurée du tic 600 au tic 1 600.)
const racine = fileURLToPath(new URL('..', import.meta.url));
const SONDE = (nom, gestes) => `
  const { readFileSync } = await import('node:fs');
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, mondeDe } = await import('./src/jeu/partie.js');
  const { avecS1 } = await import('./tests/aides/s1.mjs');
  const d = avecS1(JSON.parse(readFileSync('./src/logique/lieux/${nom}.json', 'utf8')), { jetonsJoueur: 4 });
  for (let tour = 0; tour < 2; tour++) {
  const P = creerPartie(d, { graine: 1 }), m = mondeDe(P), org = m.organismes[1], A = { auDela: true };
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3), R = {};
  let actif = false;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  for (const e of m.etapes) if (['intentions', 'objectifs', 'transport'].includes(e.nom)) {
    const f = e.fonction, r = R[e.nom] = { appels: 0, nonNuls: 0, octets: 0, avecEv: 0, epingles: 0 };
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { r.avecEv++; return; }
      if (x === x) { r.appels++; r.epingles += org.etat.intentions.length; if (x > 0) { r.nonNuls++; r.octets += x; } }
    };
  }
  const gestes = ${JSON.stringify(gestes)};
  for (let t = 0; t < 1600; t++) {
    for (const [g, x, y] of gestes) if (g === t) soumettreJoueur(P, { type: 'appeler', x, y });
    if (t === 90) soumettreJoueur(P, { type: 'prioriser', epingle: 1 });
    actif = tour === 1 && t >= 600;
    avancerPartie(P, 1, A); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer);
  }
  if (tour === 1) console.log(JSON.stringify(R));
  }
`;
// (corrigé avec le code : à Premier contact, les quatre Appels d'abord écrits — [60, 34, 36], [70, 49, 57], [580, 34, 36], [590,
// 49, 57] — ne donnaient que 56 épingles relevées aux 96 secondes mesurées, sous le minimum de 80 que l'essai demande ; deux
// Appels lointains au tic 900 les complètent. Le minimum et le seuil, 0 octet, sont inchangés.)
// (refondu à la décision 199 (b) : un Appel va droit, il est servi plus tôt et son épingle s'éteint plus tôt : à Éveil, 64 épingles
// relevées sous le minimum de 80. Un Appel de plus, au tic 1 010, les complète ; minimum et seuil inchangés. Forme d'avant : la liste
// d'Éveil s'arrêtait à [1000, 30, 74].)
for (const [nom, gestes] of [['eveil', [[60, 68, 52], [70, 72, 30], [580, 68, 52], [590, 72, 30], [1000, 30, 74], [1010, 80, 80]]], ['contact', [[60, 34, 36], [70, 49, 57], [580, 34, 36], [590, 49, 57], [900, 80, 70], [910, 60, 20]]]]) {
  test(`S1-13 : les étapes intentions, objectifs et transport n'allouent rien hors événements sous les règles de S1 (${nom}, tics 600 à 1 600)`, () => {
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE(nom, gestes)], { cwd: racine, encoding: 'utf8', timeout: 170000 });
    assert.equal(r.status, 0, r.stderr);
    const R = JSON.parse(r.stdout.trim().split('\n').pop());
    for (const [etape, min] of [['intentions', 80], ['objectifs', 850], ['transport', 850]]) {
      const x = R[etape];
      assert.ok(x.appels >= min && x.epingles >= min, `${etape} : ${JSON.stringify(x)}`);
      assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
    }
  });
}

// Lot S1-1b, paire T (§ 2.7) : deux épingles Tenir à Premier contact, l'une sur le corps (le masque de descente de Z, étape
// « veines », à chaque tic), l'autre sur le flocon du départ (l'attrait et le relevé des tenues, une fois par seconde), et
// l'étape du siège (« contacts ») : rien n'est alloué hors événements.
// (refondu au lot S1-1f, décision 154 a : sans Appel, le corps du joueur ne sort plus de son flocon, et au tic 300 aucune de ses
// cellules n'en est dehors : la première épingle se posait nulle part. La partie se joue sans la donnée pousseChoisie ; les
// sondes d'Éveil et de Carmin, ci-dessus et ci-dessous, mesurent la règle livrée. Forme d'avant : « { ...d0, aides: ['rendre', 'tenir'] } » ; refondu à la tâche S1-2a2, décision 158 b :
// Premier contact ouvre aussi Relier, une aide que ses `ordres` nomment ; forme d'avant : « aides: ['rendre', 'tenir'], pousseChoisie: undefined »)
const SONDE_T = `${SONDE('contact', [])}`
  .replace("const d = avecS1(", "const d0 = avecS1(").replace("{ jetonsJoueur: 4 });", "{ jetonsJoueur: 4 }), d = { ...d0, aides: ['rendre', 'relier', 'tenir'], pousseChoisie: undefined };")
  .replace("['intentions', 'objectifs', 'transport']", "['intentions', 'objectifs', 'veines', 'contacts']")
  .replace("if (t === 90) soumettreJoueur(P, { type: 'prioriser', epingle: 1 });",
    "if (t === 300) { let c = -1, g = -1; for (let a = 0; a < org.n; a++) { const i = org.liste[a], k = m.gisement[i]; if (k === 0) c = i; else if (m.etat.gisements[k].reste > 0) g = i; } for (const i of [c, g]) soumettreJoueur(P, { type: 'appeler', x: i % m.L, y: Math.floor(i / m.L), ordre: 'tenir' }); }");
test('S1-13 (S1-1b) : le masque de Tenir, l\'attrait et le relevé d\'une épingle Tenir, et le siège n\'allouent rien hors événements (contact, tics 600 à 1 600)', () => {
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE_T], { cwd: racine, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const R = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [etape, min] of [['intentions', 80], ['objectifs', 850], ['veines', 850], ['contacts', 80]]) {
    const x = R[etape];
    assert.ok(x !== undefined && x.appels >= min && x.epingles >= 2 * min, `${etape} : ${JSON.stringify(x)}`);
    assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
  }
});

// Lot S1-1c (§ 2.16 et § 2.17) : l'étape « enterrer » (les morts relevées, leurs causes, le parcours des ruptures) et l'étape
// « observateur » (le budget du pouls : deux parcours du corps, des sommes de décimaux, une fois par pouls) n'allouent rien
// hors événements, à Éveil et à Carmin (deux nutriments), l'essai à blanc des premiers tics passé.
for (const nom of ['eveil', 'carmin']) {
  test(`S1-13 (S1-1c) : ruptures et budget du pouls n'allouent rien hors événements (${nom}, tics 600 à 1 600)`, () => {
    const code = SONDE(nom, []).replace("['intentions', 'objectifs', 'transport']", "['enterrer', 'observateur']")
      .replace('if (!actif) return;', 'if (!actif) return; if (mm.tic % 60 === 59 && x === x) r.pouls = (r.pouls ?? 0) + 1;');
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', code], { cwd: racine, encoding: 'utf8', timeout: 240000 });
    assert.equal(r.status, 0, r.stderr);
    const R = JSON.parse(r.stdout.trim().split('\n').pop());
    for (const etape of ['enterrer', 'observateur']) {
      const x = R[etape];
      assert.ok(x !== undefined && x.appels >= 850, `${etape} : ${JSON.stringify(x)}`);
      assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
    }
    assert.ok(R.observateur.pouls >= 14, `les fins de pouls sont mesurées : ${JSON.stringify(R.observateur)}`);
  });
}

// Tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.8) : une Route au Détour (son champ de distance dans le couloir, refait à chaque passage d'un
// jalon ; le relevé de ses tenues au dernier) n'alloue rien hors événements, passages compris : un passage ne publie rien. Avant le tic
// 600, la sonde remet chaque seconde la Route à son premier jalon, puis à son dernier : le code du passage, joué trop rarement en 60 s
// pour que V8 l'ait compilé, est chaud quand la mesure commence (le compilateur alloue une fois par processus, pas par passage).
// (refondu à la décision 199 (b) : une Route suit son tracé et s'achève plus tôt : 61 épingles relevées sous le minimum de 80. Ses deux
// derniers jalons sont plus loin ; minimum et seuil inchangés. Forme d'avant : [64, 36], [70, 44] et [48, 36], [44, 46].)
const SONDE_R = SONDE('detour', [])
  .replace("if (t === 90) soumettreJoueur(P, { type: 'prioriser', epingle: 1 });",
    "if (t % 20 === 10 && !org.etat.intentions.some(e => e.type === 4)) { const X = t % 40 === 10 ? [[50, 24], [57, 32], [66, 36], [76, 46]] : [[64, 24], [57, 32], [46, 36], [36, 46]]; soumettreJoueur(P, { type: 'appeler', ordre: 'route', jalons: X }); } if (t < 600 && t % 10 === 8) for (const e of org.etat.intentions) if (e.type === 4) { const r = t % 20 === 8 ? 1 : 4; e.jalon = r; e.x = e.jalons[2 * r]; e.y = e.jalons[2 * r + 1]; }")
  .replace('const n0 = mm.evenements.length, x = mesurer(f, mm);', 'const n0 = mm.evenements.length, j0 = org.etat.intentions[0]?.jalon, x = mesurer(f, mm);')
  .replace('if (x === x) {', 'if (x === x && org.etat.intentions[0]?.jalon !== j0) r.passages = (r.passages ?? 0) + 1; if (x === x) {');
test('S1-13 (S1-2a1) : une Route, ses passages d\'un jalon au suivant compris, n\'alloue rien hors événements (detour, tics 600 à 1 600)', () => {
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE_R], { cwd: racine, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const R = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [etape, min] of [['intentions', 80], ['objectifs', 850], ['transport', 850]]) {
    const x = R[etape];
    assert.ok(x.appels >= min && x.epingles >= min, `${etape} : ${JSON.stringify(x)}`);
    assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
  }
  assert.ok(R.intentions.passages >= 2, `des passages sont mesurés : ${JSON.stringify(R.intentions)}`);
});

// Tâche S1-2a2 (décision 158 d du J3) : un Relier au Détour, entre deux bras posés à la main : ses têtes à chaque tic (étape « jetons »),
// l'état de son passage et son usure une fois par seconde (« intentions »), n'allouent rien hors événements. Dès que six cellules du
// passage sont poussées, la sonde les ôte : le Relier dure, et ses têtes avancent et reculent. Un passage coupé, lui, se refait dans une
// liste neuve : une fois par coupure, pas par tic ; aucune ici.
const SONDE_L = SONDE('detour', [])
  .replace("['intentions', 'objectifs', 'transport']", "['jetons', 'intentions', 'transport']")
  .replace("if (t === 90) soumettreJoueur(P, { type: 'prioriser', epingle: 1 });", `
    const L = m.L, c0 = org.etat.coeurs[0].cellule, x0 = c0 % L, y0 = Math.floor(c0 / L);
    if (t === 2) { const S1 = await import('./tests/aides/s1.mjs'); globalThis.oterS1 = S1.oter; const l = [];
      for (let k = -7; k <= 7; k++) l.push([x0, y0 + k]); for (let k = 1; k <= 18; k++) l.push([x0 + k, y0 - 7], [x0 + k, y0 + 7]);
      S1.poser(m, org, l.filter(([x, y]) => m.proprio[y * L + x] === 0)); for (let a = 0; a < org.n; a++) m.phi[0][org.liste[a]] = 1; }
    if (t % 10 === 5) { const e = org.etat.intentions.find(q => q.type === 7);
      if (e === undefined) soumettreJoueur(P, { type: 'appeler', ordre: 'relier', x: x0 + 18, y: y0 - 7, x2: x0 + 18, y2: y0 + 7 });
      else { const p = e.chemin.slice(1, -1).filter(i => m.proprio[i] === 1); if (p.length >= 6) globalThis.oterS1(m, org, p.map(i => [i % L, Math.floor(i / L)])); } }`)
  .replace('if (x === x) {', 'if (x === x && org.etat.intentions[0]?.type === 7) r.relier = (r.relier ?? 0) + 1; if (x === x) {');
test('S1-13 (S1-2a2) : un Relier, ses têtes à chaque tic et son passage relevé chaque seconde, n\'alloue rien hors événements (detour, tics 600 à 1 600)', () => {
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE_L], { cwd: racine, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const R = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [etape, min] of [['jetons', 850], ['intentions', 80], ['transport', 850]]) {
    const x = R[etape];
    assert.ok(x.appels >= min && x.relier >= min, `${etape} : ${JSON.stringify(x)}`);
    assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
  }
});

// Tâche S1-2a3 (décision 164 f du J3) : le même Relier, sa jonction faite : l'ordre tient le passage jusqu'à [Lever]. La descente freinée de ses
// cellules à chaque tic (étape « veines »), ses têtes, son relevé d'une fois par seconde n'allouent rien hors événements. Jusqu'au tic 500, la sonde
// laisse le passage ouvert comme la précédente (le code des têtes, qu'un passage tenu ne joue plus que si l'une de ses cellules meurt, est chaud
// quand la mesure commence) ; puis elle pose ses cellules, garde le corps nourri, et repose celles qui meurent : le passage reste tenu.
const SONDE_LT = SONDE_L
  .replace("['jetons', 'intentions', 'transport']", "['jetons', 'intentions', 'veines']")
  .replace("else { const p =", "else if (t < 500) { const p =")
  .replace("if (p.length >= 6) globalThis.oterS1(m, org, p.map(i => [i % L, Math.floor(i / L)])); } }", `if (p.length >= 6) globalThis.oterS1(m, org, p.map(i => [i % L, Math.floor(i / L)])); }
      else { const S1 = await import('./tests/aides/s1.mjs'), v = e.chemin.filter(i => m.proprio[i] === 0); if (v.length > 0) S1.poser(m, org, v.map(i => [i % L, Math.floor(i / L)])); }
      for (let a = 0; a < org.n; a++) m.phi[0][org.liste[a]] = 1; }`)
  .replace("org.etat.intentions[0]?.type === 7)", "org.etat.intentions[0]?.type === 7 && org.etat.intentions[0].tenu === 1)");
test('S1-13 (S1-2a3) : un Relier tenu, la descente freinée de son passage à chaque tic, n\'alloue rien hors événements (detour, tics 600 à 1 600)', () => {
  assert.ok(['veines', 't < 500', 'S1.poser(m, org, v.map', '.tenu === 1'].every(q => SONDE_LT.includes(q)), 'la sonde de S1-2a2, ses quatre remplacements faits');
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE_LT], { cwd: racine, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const R = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [etape, min] of [['jetons', 850], ['intentions', 80], ['veines', 850]]) {
    const x = R[etape];
    assert.ok(x.appels >= min && x.relier >= min, `${etape} : ${JSON.stringify(x)}`);
    assert.equal(x.nonNuls, 0, `${etape} : ${x.nonNuls} appels sur ${x.appels} allouent (${x.octets} octets en tout)`);
  }
});
