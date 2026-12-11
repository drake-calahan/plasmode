// Essais des structures face au moteur JavaScript (défaut 3 du tour 1) : la passe ne doit pas allouer de mémoire hors
// des objets d'événements, y compris sur un monde neuf. Les mesures sont faites dans un processus neuf (drapeaux du
// moteur : une grande nouvelle génération, pour que les ramassages soient rares ; la syntaxe interne du moteur compare
// les formes d'objets, %HaveSameMap, et tient ses compilations en tâche de fond hors des fenêtres de mesure).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
function processus(script, drapeaux = [], delai = 100000) {
  const r = spawnSync(process.execPath, ['--max-semi-space-size=64', '--min-semi-space-size=64', '--allow-natives-syntax', ...drapeaux, '--input-type=module', '-e', script],
    { cwd: racine, encoding: 'utf8', timeout: delai });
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
    // reste mesuré : de 44 à 143 octets par passe en médiane, des nombres décimaux lus par des fonctions d'une fois par
    // passe sans boucle (evenementsReseau, reconnaitre) que le moteur ne compile qu'après un millier d'appels (docs,
    // § 10.3) ; une passe prend parfois de 11 à 41 Kio : du code compilé en tâche de fond (fonctions de l'essai comme
    // mondeMaille ou basculer, ou de la passe) installé pendant la fenêtre (total par monde : de 1,8 à 59 Kio sur 40 essais)
    assert.ok(mediane <= 256, `monde ${w + 1} : médiane ${mediane} octets par passe`);
    assert.ok(tri[Math.floor(0.9 * tri.length)] <= 2048, `monde ${w + 1} : 9e décile ${tri[Math.floor(0.9 * tri.length)]} octets`);
    assert.ok(total <= 65536, `monde ${w + 1} : ${total} octets en ${o.length} passes`);
  }
});

// Partie de référence neuve (graine 7, joueur scripté), 1 000 passes (10 000 tics). Octets alloués par chaque étape du tic
// et par le joueur : trois relevés de heapUsed faits par le même appel, dans une petite boucle, à vide (z), avant (a) et
// après l'étape (b) ; octets de l'étape : (b − a) − (a − z), le coût du relevé déduit tel qu'il est à cet endroit du code.
// Une fenêtre où le tas diminue (un ramassage y a eu lieu) n'est pas comptée. Les compilations faites en tâche de fond
// par le moteur sont attendues et installées hors des fenêtres (%DisableOptimizationFinalization avant l'étape,
// %FinalizeOptimization après) : le code compilé est un objet du tas qui n'est pas alloué par l'étape, et une vraie
// partie (une passe tous les dix tics, au rythme de l'affichage) laisse ces compilations finir entre deux passes, quand
// ici les passes s'enchaînent sans attente (même partie jouée avec une pause de 20 ms avant chaque passe, sans drapeau ni
// syntaxe interne : de 459 à 469 octets par passe sans événement contre 462, mêmes octets par tranche de 100 passes à
// partir de la 400e ; docs § 10.3).
// L'échec intermittent (1 099 octets par passe en intégration continue) avait deux causes. La mesure : une enveloppe
// étalonnée une fois, au départ, sur 2 000 relevés à vide ; le ramassage qui suit la chauffe, quand il finissait pendant
// l'étalonnage, rendait le relevé à vide négatif (jusqu'à −940 octets) et ajoutait autant à chaque passe et à chaque
// étape du tic (de 291 à 1 135 octets par passe sur 40 essais, dont 5 au-dessus de 1 024). Le code : la passe allouait
// selon la vitesse des compilations en tâche de fond — chemins des distances compilés pour le calculateur du monde de
// la chauffe et jetés avec lui, appel d'une table calculée à la demande dans l'amincissement, chemins de l'amincissement
// que la chauffe ne prenait qu'à la mort de ses mondes : la partie reprenait ces fonctions sans code compilé pendant 30 à
// 200 passes, une fois sur dix environ (de 579 à 815 octets par passe, jusqu'à 1,63 % du tic ; docs § 10.3).
const PARTIE = `
  const { sceneJeu } = await import('./tests/aides-structures.mjs');
  const { avancer } = await import('./src/logique/monde.js');
  const s = sceneJeu({ graine: 7 }), { monde } = s, tas = () => process.memoryUsage().heapUsed, T = new Float64Array(3);
  const mesurer = (g, m) => {
    %DisableOptimizationFinalization();
    for (let i = 0; i < 3; i++) { if (i === 2) g(m); T[i] = tas(); }
    %FinalizeOptimization();
    return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]);
  };
  const sans = [], sans300 = [], listeNonNuls = []; let tics = 0, passes = 0, structures = 0, corps = 0, ecartees = 0, apres = 0, nonNuls = 0, octetsApres = 0;
  for (const e of monde.etapes) {
    const f = e.fonction, nom = e.nom;
    e.fonction = m => {
      const n0 = m.evenements.length, x = mesurer(f, m), comptee = x === x;
      if (nom === 'structures') {
        passes++;
        if (comptee && m.evenements.length === n0) {
          sans.push(x); if (x > 0) listeNonNuls.push(passes, x); if (passes <= 300) sans300.push(x);
          else { apres++; if (x > 0) { nonNuls++; octetsApres += x; } }
        }
      }
      if (tics >= 3000) return;
      if (!comptee) ecartees++; else if (nom === 'structures') structures += x; else corps += x;
    };
  }
  const joueur = () => s.joueur.tic();
  while (passes < 1000) {
    const x = mesurer(joueur, monde);
    if (tics < 3000) { if (x === x) corps += x; else ecartees++; }
    avancer(monde); tics++; monde.evenements.length = 0;
  }
  const somme = t => t.reduce((x, y) => x + Math.max(0, y), 0), tri = [...sans].sort((x, y) => x - y);
  console.log(JSON.stringify({ n300: sans300.length, total300: somme(sans300), n: sans.length, moyenne: somme(sans) / sans.length, mediane: tri[tri.length >> 1],
    apres, nonNuls, octetsApres, structures, corps, ecartees, listeNonNuls }));
`;

// Décision 74 (g) du cahier du jalon 2 (§ 0.14) : le message d'échec de R2 liste les passes non nulles, chacune par son
// numéro (rang de la passe dans la partie) et ses octets, pour qu'une rechute rare se diagnostique du premier coup
// (listeNonNuls : paires numéro, octets, des passes sans événement comptées qui allouent). Changement du message seul :
// ni seuil, ni montage, ni mesure ne changent.
const passesNonNulles = (liste, depuis = 0) => {
  const t = [];
  for (let k = 0; k < liste.length; k += 2) if (liste[k] > depuis) t.push(`${liste[k]} : ${liste[k + 1]} o`);
  return `passes non nulles${depuis > 0 ? ` après la ${depuis}e` : ''} (numéro : octets) : ${t.length > 0 ? t.join(', ') : 'aucune'}`;
};

// La partie des essais R2, mesurée sur `mesure` passes après la 300e, précédée de `prefixe` ; et la vérification commune
// des essais R2 : l'état établi atteint, assez de passes mesurées, aucune passe qui alloue ensuite (et la médiane nulle).
const partieR2 = (mesure, prefixe = '') => prefixe + PARTIE.replace('while (passes < 1000)', `while (passes < ${300 + mesure})`);
function exigerR2(r, min, { mediane = false } = {}) {
  assert.ok(r.etabli === true, `aucun état établi en ${r.passes} passes`);
  assert.ok(r.apres >= min, `${r.apres} passes sans événement mesurées`);
  if (mediane) assert.equal(r.mediane, 0, `médiane ${r.mediane} octets par passe sans événement`);
  assert.equal(r.nonNuls, 0, `${r.nonNuls} passes sans événement sur ${r.apres} allouent encore (${r.octetsApres} octets en tout)`);
}

test('une partie neuve : la passe alloue au plus 1 Kio par passe sans événement sur ses 1 000 premières passes, et presque rien de ce que le tic alloue', () => {
  const { n300, total300, n, moyenne, mediane, apres, nonNuls, octetsApres, structures, corps, listeNonNuls } = processus(PARTIE);
  assert.ok(n300 >= 250 && n >= 800, `${n300} passes sans événement sur les 300 premières, ${n} sur 1 000`);
  // décision 8 c du directeur : au plus 1 Kio par passe en moyenne hors des événements, après la chauffe, sur 1 000 passes
  // (mesuré : de 456 à 485 octets sur 99 essais, dont 53 sous une charge de 5 à 15 et 20 sur deux cœurs ; avant les
  // corrections ci-dessus, de 291 à 1 135 ; 2 292 avant celles du tour 2 — chauffe dans le bon ordre, démentis, bilan,
  // plexus et brèches sans chemin rare qui désoptimise : docs § 10.3)
  assert.ok(moyenne <= 1024, `${moyenne.toFixed(0)} octets par passe sans événement en moyenne sur ${n} passes`);
  // 300 premières passes : sans chauffe ni formes d'objets partagées, 18 Mio ; tour 1, de 1,1 à 2,2 Mio (tolérance 4 Mio) ;
  // mesuré : de 256 à 266 Kio sur 99 essais (avant : de 204 à 562 Kio) ; tolérance : le double du pire du tour 2 (420 Kio)
  assert.ok(total300 <= 840 * 1024, `${(total300 / 1024).toFixed(0)} Kio en ${n300} passes`);
  // et pas plus de 10 % de ramassages mineurs que le corps seul sur 3 000 tics : la passe (événements compris) alloue
  // une part négligeable de ce qu'allouent les autres étapes du tic et le joueur (mesuré : de 1,14 à 1,20 % sur 99 essais,
  // le reste du tic allouant de 33,2 à 33,4 Mio ; l'ancienne mesure lui comptait de 43,8 à 84,6 Mio, d'où de 0,45 à
  // 1,32 % ; tolérance : le double du pire du tour 2, 0,86 %, mesuré avec l'ancienne mesure)
  assert.ok(structures <= 0.0172 * corps, `structures ${(structures / 1024).toFixed(0)} Kio, reste du tic ${(corps / 1024).toFixed(0)} Kio`);
  // zéro allocation par passe (cahier du jalon 1, § 7.4, lot 0b, tâche 12) : la passe sans événement n'alloue rien en
  // médiane, et plus rien du tout à partir de la 301e passe, quand ont servi les chemins que la chauffe ne prend pas
  // encore (mesuré : aucun octet sur les 633 passes sans événement qui suivent la 300e, médiane nulle ; avant la tâche,
  // 15 passes de 400 à 960 octets après la 300e, de 456 à 485 octets par passe en moyenne au début du lot)
  assert.equal(mediane, 0, `médiane ${mediane} octets par passe sans événement ; ${passesNonNulles(listeNonNuls)}`);
  assert.ok(apres >= 500, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2 rendu déterministe (contre-épreuve du lot 0b du jalon 2, défaut 1) : l'essai ci-dessus échouait une fois sur trois
// sous charge, par une suite de passes à 176 octets (11 attributs de 16 octets) qui commençait à la passe 448, deux passes
// après la naissance de deux Veines en déclin. Cause : la copie des attributs d'un candidat dans sa piste (lier, suivi.js),
// quand elle passe par un appel que le moteur n'a ni intégré à l'appelant ni compilé — selon l'ordre des compilations en
// tâche de fond, donc selon la charge — lit des nombres décimaux d'un Float64Array dans l'interpréteur, qui les met en
// boîte sur le tas. Le drapeau --turbo-filter=-lier interdit au moteur de compiler lier : la même partie, jouée ainsi,
// montrait cette suite à chaque fois (126 passes sur 300 à 176 octets). La passe ne doit rien allouer même alors.
test('R2 : la passe n\'alloue rien après la 300e même quand le moteur ne compile pas la copie des attributs (lier)', () => {
  const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, ['--turbo-filter=-lier']);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, second reste (contre-épreuve du lot 0b du jalon 2, troisième passage, défaut 1) : l'essai d'une partie neuve
// échouait environ une fois sur trente sous charge, toujours avec la même signature, « 267 passes sans événement sur 596
// allouent encore après la 300e (6144 octets en tout) », de la passe 407 à la fin, par 16, 32, 48 ou 64 octets. Le
// drapeau --concurrent-recompilation-delay=15 la reproduit une fois sur deux ou trois. Cause : la longueur d'un lien
// direct entre une cellule-nœud et un site (auCentre, appelée par tracer) est un nombre décimal rendu par une fonction ;
// quand la compilation en tâche de fond de auCentre finit avant celle de tracer, tracer l'appelle sans la fondre en
// elle, et chaque décimal rendu est mis en boîte (16 octets par lien direct vers un site ; le premier paraît à la passe
// 407 de la partie). Le drapeau --turbo-filter=-tracer (tracer jamais compilée) montre ce reste à chaque fois : la
// passe ne doit rien allouer même alors.
test('R2 : la passe n\'alloue rien après la 300e même quand le moteur ne compile pas le traçage des segments (tracer)', () => {
  const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, ['--turbo-filter=-tracer']);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, troisième reste (même chasse) : une fois le reste de tracer corrigé, le drapeau --concurrent-recompilation-delay=15
// montrait encore, une partie sur quatre environ, « 39 passes sans événement sur 596 allouent encore après la 300e
// (12736 octets en tout) », par 176 octets ou plus, aux passes 697 à 714, 898 à 912 et 968 à 984 : celles où la partie
// a des Fragments. Cause : fragments, compilée tôt (quand il n'y avait encore aucun fragment), est rendue à
// l'interpréteur au premier fragment, et y copie les décimaux de position (cSx, cSy) dans les attributs du candidat en
// les mettant en boîte, jusqu'à sa recompilation. Le drapeau --turbo-filter=-fragments (fragments jamais compilée) le
// montre à chaque fois, sur les 1 000 passes de la partie (le premier fragment est à la passe 697) : la passe ne doit
// rien allouer même alors.
test('R2 : la passe n\'alloue rien après la 300e même quand le moteur ne compile pas les Fragments (fragments)', () => {
  const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE, ['--turbo-filter=-fragments']);
  assert.ok(apres >= 500, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, quatrième et cinquième restes (décision 60 du cahier du jalon 2 : la passe ne doit rien allouer quel que soit l'état
// du compilateur). Sous un délai de compilation imposé (--concurrent-recompilation-delay=50), deux fonctions d'une fois par
// passe tournaient encore sans code compilé après la 300e passe : isthmes, qui lisait la biomasse (un décimal mis en boîte,
// 16 octets à chaque passe), et cheminsChanges, qui comparait la signature et la résistance de l'ossature à celles du
// cache (32 à 128 octets aux passes où les chemins sont dus). Une sous-charge réelle l'a montré deux fois sur 60, puis une
// fois sur 115. Les drapeaux --turbo-filter=-<fonction> et --maglev-filter=-<fonction> (aucun des deux compilateurs n'a le
// droit de la compiler) le rendent déterministe : avant la correction, « 590 passes sans événement sur 590 allouent encore
// après la 300e (9440 octets en tout) » pour isthmes, et 150 passes sur 590 (15 552 octets) pour cheminsChanges, sur 1 000
// passes ; sur les 600 passes de l'essai, 264 sur 264 (4 224 octets) et 68 sur 264 (6 112 octets). La passe ne doit rien
// allouer même alors.
for (const f of ['isthmes', 'cheminsChanges']) {
  test(`R2 : la passe n'alloue rien après la 300e même quand aucun compilateur ne compile ${f} (décision 60)`, () => {
    const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
    const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`]);
    assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
  });
}

// R2, sixième à huitième restes (décision 60, même chasse : les deux restes ci-dessus corrigés, le délai imposé de 50 ms
// montrait encore, une partie sur trois environ, trois signatures). (a) « 305:3344 312:3344 … 337:4464 » aux passes où les
// chemins du tableau de bord sont refaits : distancesSites (sites.js), compilée tard, recopiait sans code compilé les
// distances entre gisements (décimaux mis en boîte ; 85 passes sur 590, 158 432 octets, sur 1 000 passes, quand aucun
// compilateur n'a le droit de la compiler). (b) « 670:128 … 688:128 » : boucles (mailles.js), compilée tard, sommait le
// périmètre d'une maille et recopiait son centre sans code compilé dès la première boucle de la partie, à la passe 670
// (80 passes sur 590, 10 496 octets, quand aucun compilateur ne la compile). (c) « 301:288 … 337:288 » : la boucle des
// cellules de l'Empreinte (qualifierEmpreinte, lignes.js) n'avait que son code compilé en cours d'exécution (OSR), et
// chaque appel faisait son début dans l'interpréteur, qui mettait en boîte les décimaux de la première cellule (288
// octets) ; les drapeaux ne l'y forcent pas, parce qu'elle est fondue dans empreintes : %NeverOptimizeFunction(empreintes)
// laisse empreintes à l'interpréteur, qui l'appelle à part (avant la correction, « 588 passes sur 588 », de 35 à 87 Kio
// par passe, quand de plus aucun compilateur ne compile qualifierEmpreinte).
for (const [f, n] of [['distancesSites', 600], ['boucles', 1000]]) {
  test(`R2 : la passe n'alloue rien après la 300e même quand aucun compilateur ne compile ${f} (décision 60)`, () => {
    const P = PARTIE.replace('while (passes < 1000)', `while (passes < ${n})`);
    const { apres, nonNuls, octetsApres, listeNonNuls } = processus(P, [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`]);
    assert.ok(apres >= (n === 600 ? 250 : 500), `${apres} passes sans événement après la 300e`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
  });
}
test('R2 : la passe n\'alloue rien après la 300e même quand la boucle des cellules de l\'Empreinte n\'est ni compilée ni fondue (décision 60)', () => {
  const P = `const { empreintes: e0 } = await import('./src/logique/structures/lignes.js'); %NeverOptimizeFunction(e0);\n`
    + PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, listeNonNuls } = processus(P, ['--turbo-filter=-qualifierEmpreinte', '--maglev-filter=-qualifierEmpreinte']);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, neuvième reste (décision 60, boucle de 30 sous charge après les corrections ci-dessus) : un essai sur 30 de la seconde
// série a échoué, « médiane 16 octets par passe sans événement ». Le délai imposé de 100 ms le reproduit une partie sur
// deux environ (16 octets à chaque passe dès la passe 157 ou 219, jusqu'à la fin) : etatSites (sites.js), appelée une
// fois par passe, n'était jamais compilée (marquée 5 et 43 fois, jamais compilée, deux journaux --trace-opt), et lisait
// dans l'interpréteur les réserves des cellules des gisements, des décimaux mis en boîte dès qu'un gisement est entamé.
// %NeverOptimizeFunction(etatSites) (ni compilée, ni fondue dans son appelant) la laisse à l'interpréteur pour toute la
// partie : avant la correction, « 590 passes sur 590, 2 936 248 octets », 5 792 octets par passe, sur 1 000 passes.
test('R2 : la passe n\'alloue rien après la 300e même quand l\'état des gisements (etatSites) n\'est jamais compilé (décision 60)', () => {
  const P = `const { etatSites: e0 } = await import('./src/logique/structures/sites.js'); %NeverOptimizeFunction(e0);\n`
    + PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, mediane, listeNonNuls } = processus(P);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(mediane, 0, `médiane ${mediane} octets par passe sans événement ; ${passesNonNulles(listeNonNuls)}`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, dixième reste (même chasse) : le délai imposé de 100 ms laissait encore, une partie sur deux ou trois, 16 octets à
// chaque passe dès la passe 216 ou 219. %GetOptimizationStatus relevé à la 600e passe sur toutes les fonctions exportées
// des structures : couperTroncons (troncons.js) restait non optimisée dans la partie qui alloue, et compilée dans celle qui
// n'alloue pas ; appelée une fois par passe, sa boucle peut n'avoir que son code compilé en cours d'exécution, et chaque
// appel faisait le début de la boucle (le premier segment : somme des sections et moyenne, des décimaux) sans code
// compilé. %NeverOptimizeFunction(couperTroncons) la laisse à l'interpréteur toute la partie : avant la correction,
// « 590 passes sur 590, 4 979 568 octets », de 5 024 à 6 576 octets par passe, sur 1 000 passes.
test('R2 : la passe n\'alloue rien après la 300e même quand la découpe des tronçons (couperTroncons) n\'est jamais compilée (décision 60)', () => {
  const P = `const { couperTroncons: e0 } = await import('./src/logique/structures/troncons.js'); %NeverOptimizeFunction(e0);\n`
    + PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, mediane, listeNonNuls } = processus(P);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(mediane, 0, `médiane ${mediane} octets par passe sans événement ; ${passesNonNulles(listeNonNuls)}`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// R2, onzième reste (même chasse, échantillons pris aux passes 150 à 240 sous délai imposé de 100 ms) : dans la partie
// propre, la passe tombe de 32 octets à 0 entre la 218e et la 219e, quand reconnaitre est compilée avec suivre fondue en
// elle ; dans la partie qui alloue, suivre n'est ni compilée ni fondue et la passe garde 16 octets. Cause : toute lecture
// d'un élément de Float64Array sans code optimisé rend un nombre en boîte (16 octets), entier ou non ; suivre lit
// S[E_NPISTES] et reconnaitre S[E_PASSE] une fois par passe. Avant la correction, %NeverOptimizeFunction(suivre) :
// « 264 passes sur 264, 4 224 octets », 16 par passe ; %NeverOptimizeFunction(reconnaitre) : 32 par passe (sa lecture et
// celle de suivre, qui ne peut plus être fondue en elle), sur 600 passes.
for (const [f, m] of [['suivre', 'suivi'], ['reconnaitre', 'installation']]) {
  test(`R2 : la passe n'alloue rien après la 300e même quand ${f} n'est jamais compilée (décision 60)`, () => {
    const P = `const { ${f}: e0 } = await import('./src/logique/structures/${m}.js'); %NeverOptimizeFunction(e0);\n`
      + PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
    const { apres, nonNuls, octetsApres, mediane, listeNonNuls } = processus(P);
    assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
    assert.equal(mediane, 0, `médiane ${mediane} octets par passe sans événement ; ${passesNonNulles(listeNonNuls)}`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
  });
}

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

// R2, reste de la contre-épreuve du lot corps (défaut 4) : sous la charge d'un `npm test` en boucle, l'essai « … quand
// aucun compilateur ne compile isthmes » a échoué 2 fois sur 60, « 225 passes sans événement sur 264 allouent encore après
// la 300e (12256 octets en tout) », soit 54 octets par passe : isthmes interdite de compilation, noyaux (tissus.js) ne s'y
// fond plus et doit être compilée seule ; sous charge elle ne l'était pas encore, et chaque appel faisait son début dans
// l'interpréteur, qui mettait en boîte le seuil des parts (part × biomasse : trois décimaux, 48 octets). Le délai imposé
// et 20 reprises sous une charge de processus de calcul ne le reproduisent pas ; les drapeaux le rendent déterministe :
// quand aucun compilateur ne compile noyaux, avant la correction, « 264 passes sans événement sur 264 allouent encore
// après la 300e (205152 octets en tout) » (les sommes de masse et la lecture des arêtes, décimales, dans l'interpréteur).
// La passe ne doit rien allouer même alors (décision 60 : ni décimal lu ni décimal calculé dans une fonction d'une fois
// par passe).
test('R2 : la passe n\'alloue rien après la 300e même quand aucun compilateur ne compile noyaux (décision 60, contre-épreuve du lot corps)', () => {
  const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
  const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, ['--turbo-filter=-noyaux', '--maglev-filter=-noyaux']);
  assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
  assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
});

// Décision 66 du cahier du jalon 2 (§ 0.11) : le remède de la décision 60 (aucune fonction d'une fois par passe ne dépend
// de sa propre compilation) s'étend aux fonctions que la décision nomme : preparer, tableau, evenementsReseau et
// rangerTroncons (la passe des structures ; lot-0b.md, § 15.4, les relevait sans leur code). Même partie, mêmes drapeaux :
// aucun des deux compilateurs n'a le droit de compiler la fonction. La passe ne doit rien allouer même alors.
for (const f of ['preparer', 'tableau', 'evenementsReseau', 'rangerTroncons']) {
  test(`R2 : la passe n'alloue rien après la 300e même quand aucun compilateur ne compile ${f} (décision 66)`, () => {
    const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
    const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`]);
    assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
  });
}

// Décision 91 (b) du cahier du jalon 2 (§ 0.26), J2-43 b : les allocateurs que les batteries ont publiés dans la passe
// (docs/v2/j2/batteries.md, nuit 2 : chaine, lignes.js ; sommerSegment, tableau.js ; sectionSegment, extraction.js ;
// renommer, suivi.js) passent à des tampons préalloués : aucune ne lit ni ne calcule elle-même un décimal hors d'une
// primitive compilée (decimaux.js, remède des décisions 60 et 66). Même partie, mêmes drapeaux que les essais R2 : aucun
// des deux compilateurs n'a le droit de compiler la fonction ; la passe ne doit rien allouer même alors.
for (const f of ['chaine', 'sommerSegment', 'sectionSegment', 'renommer']) {
  test(`R2 : la passe n'alloue rien après la 300e même quand aucun compilateur ne compile ${f} (décision 91 b, J2-43 b)`, () => {
    const PARTIE600 = PARTIE.replace('while (passes < 1000)', 'while (passes < 600)');
    const { apres, nonNuls, octetsApres, listeNonNuls } = processus(PARTIE600, [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`]);
    assert.ok(apres >= 250, `${apres} passes sans événement après la 300e`);
    assert.equal(nonNuls, 0, `${nonNuls} passes sans événement sur ${apres} allouent encore après la 300e (${octetsApres} octets en tout) ; ${passesNonNulles(listeNonNuls, 300)}`);
  });
}

// Décision 60 du cahier du jalon 3 (§ 0.9 ; tâche C1-0) : le harnais des essais R2 chauffe jusqu'à ce que la passe soit
// stable (une fenêtre de 100 passes sans événement de suite qui n'allouent rien, après la 300e, au plus 2 000 passes)
// avant de mesurer, à condition qu'une mutation qui alloue dans la passe (un tableau neuf par passe) fasse toujours
// échouer l'essai : l'intention de R2 est l'état établi, pas la durée de compilation de la machine. Ces deux essais
// tiennent le contrat du harnais lui-même. (1) Une passe qui alloue un tableau neuf à chaque appel n'atteint jamais
// l'état établi : la partie s'arrête à 2 000 passes, `etabli` est faux, et la vérification des essais R2 échoue.
// (2) Le compilateur retardé de tools/repro-r2.mjs (--concurrent-recompilation-delay=100, qui faisait allouer chaque
// passe après la 300e dans les quatre cas de l'outil : lot P0, docs/v2/j3/lot-p0.md § 2) ne fait plus tomber les essais :
// chaque cas atteint l'état établi, et plus aucune passe n'alloue ensuite.
test('R2, harnais (décision 60 du J3) : une passe qui alloue un tableau neuf à chaque appel n\'atteint jamais l\'état établi, et l\'essai R2 échoue', { timeout: 400000 }, () => {
  const injection = `const passe0 = (await import('./src/logique/structures/index.js')).passeStructures;\n`;
  // la mutation : l'étape « structures » du monde appelle la passe puis garde un tableau neuf à chaque appel (gardé dans
  // un objet global, pour que le moteur ne puisse pas l'effacer)
  const P = partieR2(300, injection).replace('const f = e.fonction, nom = e.nom;',
    'const f0 = e.fonction, nom = e.nom, f = nom === \'structures\' ? (m => { f0(m); globalThis.__garde = new Array(6); }) : f0;');
  assert.ok(P.includes('globalThis.__garde'), 'la mutation est posée');
  const r = processus(P, [], 400000);
  assert.equal(r.etabli, false, `état établi à la passe ${r.debut}`);
  assert.equal(r.passes, 2000, `${r.passes} passes jouées`);
  assert.throws(() => exigerR2(r, 250, { mediane: true }), /état établi/);
});

test('R2, harnais (décision 60 du J3) : sous le compilateur retardé de 100 ms (tools/repro-r2.mjs), les quatre cas atteignent l\'état établi et n\'allouent plus rien ensuite', { timeout: 900000 }, () => {
  for (const essai of ['aucun', 'distancesSites', 'empreinte', 'reconnaitre']) {
    const r = spawnSync(process.execPath, ['tools/repro-r2.mjs', racine, essai, '100', '1'], { cwd: racine, encoding: 'utf8', timeout: 400000 });
    assert.equal(r.status, 0, r.stderr);
    const l = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.equal(l.erreur, undefined, `${essai} : ${l.erreur}`);
    assert.equal(l.etabli, true, `${essai} : aucun état établi (${JSON.stringify(l)})`);
    assert.ok(l.apres >= 250, `${essai} : ${l.apres} passes mesurées`);
    assert.equal(l.nonNuls, 0, `${essai} : ${l.nonNuls} passes sur ${l.apres} allouent après l'état établi (passe ${l.debut}) ; ${l.premieres}`);
  }
});
