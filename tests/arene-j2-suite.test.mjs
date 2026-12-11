// PLASMODE v2 — l'arène des batteries restantes du jalon 2 (cahier du jalon 2, § 2.1, § 2.3 ; § 7.7, tâche 9 (suite) du
// lot L ; décision 90 g) : tools/arene-j2-suite.mjs joue, sous tools/arene.mjs, les critères des nuits 2 et 3 (J2-34,
// J2-26, J2-03, J2-07, les parties de l'expert de J2-32 avec les relevés de J2-02 b, J2-18 a et c, J2-19 a, J2-21, J2-23 et
// J2-24, J2-13, J2-15, J2-16, J2-17 avec J2-18 b, J2-22 et J2-42, J2-25, J2-27, J2-53, J2-04 b, J2-12 a, J2-28 f), une
// ligne JSON par partie au format du § 2.1, et `agregerSuite` en tire les verdicts. Les tranches jouent ici une graine sur
// une durée courte ; les parties entières tournent dans les batteries (essais/batteries-j2, GitHub Actions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as S from '../tools/arene-j2-suite.mjs';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const lire = f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const ATTENDUS = {
  'J2-34': { reference: ['expert', 'chargesFixes'] },
  'J2-26': { detour: ['cran1', 'cran2', 'cran4'], contact: ['cran1', 'cran2', 'cran4'], lampe: ['cran1', 'cran2', 'cran4', 'curiosite0', 'curiosite1', 'curiosite2'] },
  // décision 91 (b) : les deux batteries avec la même souche s'ajoutent (ancienne forme : { duel: ['permutee', 'tournee'] })
  'J2-03': { duel: ['permutee', 'tournee', 'permuteeMeme', 'tourneeMeme'] },
  'J2-07': { detour: ['avec', 'sans'], contact: ['avec', 'sans'], lampe: ['avec', 'sans'] },
  'J2-18': { eveil: ['expert'], detour: ['expert'], contact: ['expert'], lampe: ['expert'] },
  'J2-13': { detour: ['scripte'], contact: ['scripte'], lampe: ['scripte'] },
  'J2-15': { lampe: ['complet', 'sansParade'] },
  'J2-16': { reference: ['calme', 'franc', 'fort'] },
  'J2-17': { reference: ['calme', 'calmeCoupes', 'calme3000', 'fort', 'fortCoupes'] },
  'J2-25': { detour: ['expert'], contact: ['expert'], lampe: ['expert'] },
  'J2-53': { campagne: ['symbiote', 'predateur'] },
  'J2-04': { contact: ['rotation'] },
  'J2-12': { contact: ['inerte'] },
  'J2-28': { lampe: ['scripte'] },
  // décision 91 (b) : J2-80 se joue enfin (décision 36 ; ancienne forme : pas d'entrée J2-80, le critère n'était dans
  // aucune table de l'arène)
  'J2-80': { detour: ['inerte', 'aleatoire', 'naif', 'scripte'], contact: ['inerte', 'aleatoire', 'naif', 'scripte'], lampe: ['inerte', 'aleatoire', 'naif', 'scripte'] },
};

test('arène J2, suite : les critères des nuits 2 et 3, leurs lieux et leurs variantes (§ 7.7, tâche 9)', () => {
  for (const [c, lieux] of Object.entries(ATTENDUS)) {
    const C = S.CRITERES_SUITE[c];
    assert.ok(C, c);
    assert.deepEqual(C.lieux, Object.keys(lieux), c);
    for (const [l, v] of Object.entries(lieux)) assert.deepEqual(C.variantes(l), v, `${c} ${l}`);
  }
  // J2-27 : le sauvage et les 11 allèles du lot de la première pioche, sur les lieux 2 à 4 (a) et sur la place de référence (b, c)
  const A = S.CRITERES_SUITE['J2-27'];
  assert.deepEqual(A.lieux, ['detour', 'contact', 'lampe', 'reference']);
  for (const l of A.lieux) { const v = A.variantes(l); assert.equal(v.length, 12, l); assert.equal(v[0], 'sauvage'); }
});

test('arène J2, suite : le vainqueur du duel (Choix publié) et le gain apparié (§ 2.1, D13)', () => {
  assert.equal(S.vainqueurDuel({ n1: 0, n2: 10, b1: 0, b2: 5 }), 0, 'sans cellule, l\'organisme 1 perd');
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 0, b1: 5, b2: 0 }), 1);
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 6, b2: 5 }), 1, 'biomasse plus grande à la fin');
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 5, b2: 6 }), 0);
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 5, b2: 5 }), 0.5, 'nul');
  // gain apparié : moyenne des différences rapportée à la moyenne du témoin ; minimum et maximum des différences
  const g = S.gainApparie([10, 20, 30], [11, 22, 36]);
  assert.ok(Math.abs(g.gain - 9 / 3 / 20) < 1e-12, `${g.gain}`);
  assert.equal(g.min, 1); assert.equal(g.max, 6); assert.equal(g.n, 3);
  // une part de duel (nul compté un demi) se juge dans [40 %, 60 %] par D13
  assert.equal(S.regleBandeDemi([0.5, 0.5, 1, 0], 0.4, 0.6).k, 2);
});

test('duelMiroir : dispositions permutée (l\'organisme 1 part à l\'est) et tournée de 90° ((x, y) → (119 − y, x)) pour J2-03', () => {
  const coeur = (P, o) => { const m = mondeDe(P), i = m.organismes[o].etat.coeurs[0].cellule; return [i % m.L, (i / m.L) | 0]; };
  const base = creerPartie({ scene: 'duelMiroir' }, { graine: 1 });
  assert.deepEqual([coeur(base, 1), coeur(base, 2)], [[28, 60], [91, 60]]);
  const perm = creerPartie({ scene: 'duelMiroir', disposition: 'permutee' }, { graine: 1 });
  assert.deepEqual([coeur(perm, 1), coeur(perm, 2)], [[91, 60], [28, 60]]);
  const tour = creerPartie({ scene: 'duelMiroir', disposition: 'tournee' }, { graine: 1 });
  assert.deepEqual([coeur(tour, 1), coeur(tour, 2)], [[59, 28], [59, 91]]);
  // la goutte de chaque organisme suit la disposition : mêmes effectifs, cellules images
  const mb = mondeDe(base), mt = mondeDe(tour), L = mb.L;
  assert.equal(mt.organismes[1].n, mb.organismes[1].n);
  for (let a = 0; a < mb.organismes[1].n; a++) {
    const i = mb.organismes[1].liste[a], x = i % L, y = (i / L) | 0;
    assert.equal(mt.proprio[x * L + (119 - y)], 1, `cellule (${x}, ${y}) tournée`);
  }
  // les gisements tournés : la goutte de l'organisme 1 sous (59, 28)
  assert.ok(mt.gisement[28 * L + 59] > 0);
  assert.throws(() => creerPartie({ scene: 'duelMiroir', disposition: 'oblique' }, { graine: 1 }), RangeError);
});

// Décision 91 (b) : J2-03 se mesure avec la même souche aux deux organismes (option souche2 de duelMiroir ; défaut 3,
// décision 52). Deux organismes de même souche ne se touchent pas (ni contact, ni Morsure, ni merci) : la partie est une
// course, jugée comme le duel. Variantes de l'arène : permuteeMeme, tourneeMeme.
test('décision 91 (b), J2-03 : duelMiroir, option souche2 (l\'organisme 2 prend la souche de l\'organisme 1) ; l\'arène joue les deux batteries avec la même souche (permuteeMeme, tourneeMeme)', () => {
  const souches = P => [1, 2].map(o => mondeDe(P).organismes[o].etatJ2.souche);
  assert.deepEqual(souches(creerPartie({ scene: 'duelMiroir' }, { graine: 1 })), [1, 3]);
  assert.deepEqual(souches(creerPartie({ scene: 'duelMiroir', disposition: 'permutee', souche2: 1 }, { graine: 1 })), [1, 1]);
  assert.throws(() => creerPartie({ scene: 'duelMiroir', souche2: 2 }, { graine: 1 }), RangeError);
  assert.deepEqual(S.CRITERES_SUITE['J2-03'].variantes('duel'), ['permutee', 'tournee', 'permuteeMeme', 'tourneeMeme']);
});

test('arène J2, suite : une graine de chaque critère, lieu et variante, en partie courte, écrit sa ligne au format du § 2.1 ; agregerSuite rend chaque verdict', async () => {
  const toutes = [];
  for (const [critere, C] of Object.entries(S.CRITERES_SUITE)) {
    for (const lieu of C.lieux) for (const variante of C.variantes(lieu)) {
      const lignes = await S.jouerTrancheSuite({ critere, lieu, variante, graines: [1, 1], duree: 60 }, () => {});
      assert.equal(lignes.length, 1, `${critere} ${lieu} ${variante}`);
      const L = lignes[0];
      assert.equal(L.critere, critere); assert.equal(L.lieu, lieu); assert.equal(L.variante, variante); assert.equal(L.graine, 1);
      assert.equal(typeof L.automate, 'string');
      assert.ok(L.issue && typeof L.issue.etat === 'string', `${critere} ${lieu} ${variante} : issue`);
      assert.equal(typeof L.gagne, 'boolean');
      assert.ok(L.score >= 0 && L.score < 2, `${critere} ${lieu} ${variante} : score ${L.score}`);
      assert.ok(L.temps > 0, 'temps de calcul en secondes');
      toutes.push(L);
    }
  }
  const a = S.agregerSuite(toutes);
  for (const c of Object.keys(ATTENDUS).concat('J2-27')) assert.ok(a[c] && typeof a[c].heures === 'number', `verdict de ${c}`);
  for (const c of ['J2-02b', 'J2-19', 'J2-21', 'J2-22', 'J2-23', 'J2-24', 'J2-42']) assert.ok(a[c], `verdict de ${c} (lu sur les parties d'un autre critère)`);
});

// décision 91 (b), J2-80 (décision 36) : par lieu, sur 20 graines, victoires inerte ≤ aléatoire ≤ naïf ≤ Scripté à une
// graine près ; le Scripté gagne au moins 18 graines ; le naïf perd au moins 6 graines dans au moins deux lieux sur trois ;
// l'aléatoire perd au moins 14 graines partout ; intervalles de Wilson à 95 % publiés.
test('décision 91 (b), J2-80 : agregerSuite juge le gradient de compétence (décision 36) sur des lignes fabriquées', () => {
  const VAR = ['inerte', 'aleatoire', 'naif', 'scripte'];
  const lignes = victoires => Object.entries(victoires).flatMap(([lieu, ks]) => VAR.flatMap((variante, q) => (ks[q] === undefined ? [] : Array.from({ length: 20 }, (_, i) => ({
    critere: 'J2-80', lieu, automate: variante, variante, graine: i + 1, gagne: i < ks[q], score: i < ks[q] ? 1.5 : 0.3, temps: 2 })))));
  // tenu : inerte 0, aléatoire 3 (17 défaites), naïf 12 (8 défaites), Scripté 19, dans chaque lieu ; l'aléatoire 1 et
  // l'inerte 2 à La lampe (ordre tenu à une graine près)
  const a = S.agregerSuite(lignes({ detour: [0, 3, 12, 19], contact: [0, 3, 12, 19], lampe: [2, 1, 12, 20] }))['J2-80'];
  assert.ok(a, 'verdict de J2-80');
  assert.deepEqual(VAR.map(v => a.lieux.detour[v].victoires), [0, 3, 12, 19]);
  assert.deepEqual(VAR.map(v => a.lieux.lampe[v].parties), [20, 20, 20, 20]);
  const w = a.lieux.detour.scripte.wilson;
  assert.ok(Math.abs(w[0] - 0.7639) < 1e-3 && Math.abs(w[1] - 0.9911) < 1e-3, `Wilson ${w}`);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => [a.lieux[l].ordre, a.lieux[l].scripte18, a.lieux[l].naifPerd6, a.lieux[l].aleatoirePerd14]),
    [[true, true, true, true], [true, true, true, true], [true, true, true, true]]);
  assert.deepEqual([a.lieuxNaifPerd6, a.passe, a.heures], [3, true, 240 * 2 / 3600]);
  // manqués, un seuil à la fois
  const juge = v => S.agregerSuite(lignes(v))['J2-80'];
  assert.equal(juge({ detour: [0, 5, 3, 19], contact: [0, 3, 12, 19], lampe: [0, 3, 12, 19] }).lieux.detour.ordre, false, 'aléatoire 5 > naïf 3 + 1');
  assert.equal(juge({ detour: [0, 5, 3, 19], contact: [0, 3, 12, 19], lampe: [0, 3, 12, 19] }).passe, false);
  assert.equal(juge({ detour: [0, 3, 12, 17], contact: [0, 3, 12, 19], lampe: [0, 3, 12, 19] }).passe, false, 'Scripté 17 sur 20');
  const n = juge({ detour: [0, 3, 15, 19], contact: [0, 3, 15, 19], lampe: [0, 3, 12, 19] });
  assert.deepEqual([n.lieuxNaifPerd6, n.passe], [1, false], 'le naïf ne perd 6 graines qu\'à La lampe');
  assert.equal(juge({ detour: [0, 3, 12, 19], contact: [0, 7, 12, 19], lampe: [0, 3, 12, 19] }).passe, false, 'l\'aléatoire ne perd que 13 graines');
  assert.equal(juge({ detour: [0, 3, 12, 19], contact: [0, 3, 12, 19], lampe: [0, 3, 12] }).passe, false, 'il manque le Scripté à La lampe');
});

test('arène J2, suite : tools/arene.mjs joue une tranche d\'un critère de la suite et --agreger rend ses verdicts', () => {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'arene-j2-suite-'));
  try {
    const f = path.join(dossier, 'J2-34.jsonl');
    const r = spawnSync(process.execPath, [ARENE, '--critere', 'J2-34', '--lieu', 'reference', '--variante', 'chargesFixes', '--graines', '1-2', '--duree', '120', '--sortie', f], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(lire(f).map(l => l.graine), [1, 2]);
    assert.match(r.stdout, /"resume"/);
    const g = spawnSync(process.execPath, [ARENE, '--agreger', f], { encoding: 'utf8' });
    assert.equal(g.status, 0, g.stderr);
    assert.match(g.stdout, /"J2-34"/);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

// Corrections après la contre-épreuve (docs/v2/j2/contre-batteries.md, défaut 1, « même forme pour agregerSuite ») : l'essai
// ci-dessus ne vérifie que la présence de chaque verdict. Celui-ci donne à agregerSuite les relevés de la base de la nuit 2
// (runs 48625385640 et 48625466781) et vérifie les valeurs publiées dans docs/v2/j2/batteries.md.
test('agregerSuite sur les relevés de la nuit 2 (docs/v2/j2/batteries/n2-*) : les verdicts publiés dans batteries.md', () => {
  const dossier = fileURLToPath(new URL('../docs/v2/j2/batteries/', import.meta.url));
  const fichiers = readdirSync(dossier).filter(f => /^n2-J2-.*-run4862(5385640|5466781)\.jsonl$/.test(f));
  assert.equal(fichiers.length, 15);
  const a = S.agregerSuite(fichiers.flatMap(f => lire(path.join(dossier, f))));
  const pres = (x, v, eps = 5e-4) => assert.ok(x !== null && Math.abs(x - v) <= eps, `${x} au lieu de ${v}`);
  // J2-34 : l'expert 0 sur 100 (bande 35 à 65 %) ; charges fixes, 100 défaites sur 100 (au plus 10 % de victoires)
  assert.deepEqual([a['J2-34'].expert.victoires, a['J2-34'].expert.parties, a['J2-34'].expert.d13.decision], [0, 100, 'echoue']);
  assert.deepEqual([a['J2-34'].chargesFixes.d13.k, a['J2-34'].chargesFixes.d13.decision, a['J2-34'].passe], [100, 'passe', false]);
  // J2-26 : meilleur cran 2, 2, 1 ; le cran 4 nulle part ; Curiosité 2 meilleure dans 15 graines sur 20
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => a['J2-26'].lieux[l].meilleur), [2, 2, 1]);
  assert.deepEqual([a['J2-26'].cran.valeursGagnantes, a['J2-26'].curiosite.meilleure1, a['J2-26'].curiosite.meilleure2, a['J2-26'].passe], [[1, 2], 5, 15, false]);
  // J2-03 : part de l'organisme 1, 96 et 94 sur 100, 5 extinctions par batterie
  assert.deepEqual(['permutee', 'tournee'].map(v => { const b = a['J2-03'].batteries[v]; return [b.d13.k, b.parties, b.extinctions, b.d13.decision]; }), [[96, 100, 5, 'echoue'], [94, 100, 5, 'echoue']]);
  // J2-07 : 20 paires identiques sur 20 dans chaque lieu, perte 0
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => [a['J2-07'].lieux[l].identiques, a['J2-07'].lieux[l].perte === 0, a['J2-07'].lieux[l].passe]), [[20, true, false], [20, true, false], [20, true, false]]);
  // J2-18 a, J2-19 a, J2-21, J2-23, J2-24, J2-02b (parties de l'expert, 4 lieux × 100)
  assert.deepEqual([a['J2-18'].a.au300, a['J2-18'].a.structures, a['J2-18'].a.passe], [3377, 4872, false]);
  assert.deepEqual([a['J2-19'].a.retours, a['J2-19'].a.troncsAnnonces, a['J2-19'].a.passe], [317, 1993, true]);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => Object.values(a['J2-21'].lieux[l]).map(x => x.atteintes)), [[58, 10, 3], [96, 13, 1], [3, 0, 0]]);
  assert.equal(a['J2-21'].passe, false);
  pres(a['J2-23'].rapport.moyenne, 0.585); assert.equal(a['J2-23'].passe, true);
  pres(a['J2-24'].lieux.detour.moyenne, 0.674); pres(a['J2-24'].lieux.contact.moyenne, 0.294); pres(a['J2-24'].lieux.lampe.moyenne, 0.055);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => a['J2-24'].lieux[l].passe), [false, true, true]);
  assert.deepEqual([a['J2-02b'].episodes, a['J2-02b'].figes, a['J2-02b'].passe], [7, 0, true]);
  // J2-13, J2-15
  assert.deepEqual([a['J2-13'].parties.length, a['J2-13'].passe], [9, true]);
  pres(a['J2-15'].sansParade.moyenne, 0.358); pres(a['J2-15'].avecParade.moyenne, 0.0106, 5e-5);
  assert.deepEqual([a['J2-15'].sansParade.n, a['J2-15'].avecParade.n, a['J2-15'].sansLampe, a['J2-15'].passe], [95, 98, 7, true]);
  // J2-16, J2-18 b, J2-22, J2-17
  pres(a['J2-16'].calme.ponts, 0.999); assert.deepEqual([a['J2-16'].franc.boucles, a['J2-16'].fort.boucles, a['J2-16'].passe], [0.01, 0.01, false]);
  assert.deepEqual([a['J2-18b'].boucles, a['J2-18b'].medianeVie, a['J2-18b'].passe], [197, 330, false]);
  pres(a['J2-22'].medianeDesGraines, 3.507); assert.equal(a['J2-22'].grainesAvecAlpha, 61);
  pres(a['J2-17'].a.sansCoupe.gain, -0.306); pres(a['J2-17'].a.avecCoupes.gain, 0.520);
  assert.deepEqual([a['J2-17'].b.moyennePlusLongueSuite, a['J2-17'].passe], [4.6, false]);
  // J2-25 : aucune part à 95 % ; J2-27 (a) tenue par fidèle, fermentation et charognard ; (b) manquée par arythmie et fermentation
  assert.deepEqual(Object.values(a['J2-25'].parReglage).map(x => x.tenus), [150, 111, 90, 109, 146, 117, 99, 141, 245]);
  assert.equal(a['J2-25'].passe, false);
  const al = a['J2-27'].alleles;
  assert.deepEqual(Object.keys(al).filter(k => al[k].a), ['fidele', 'fermentation', 'charognard']);
  assert.deepEqual(Object.keys(al).filter(k => !al[k].b), ['arythmie', 'fermentation']);
  // J2-53 : « dévor » dans la page du Symbiote de la graine 1 ; J2-04 b, J2-12 a tenus ; J2-28 f manqué
  assert.deepEqual([a['J2-53'].symbiote.avecDevor, a['J2-53'].predateur.avecEpargn, a['J2-53'].passe], [[1], [], false]);
  assert.deepEqual([a['J2-04'].b.map(x => x.ecarts), a['J2-04'].passe], [[0, 0, 0], true]);
  assert.deepEqual([a['J2-12'].a.boucles, a['J2-12'].a.naissancesDeuxArcs, a['J2-12'].a.naissances, a['J2-12'].passe], [0, 0, 3287, true]);
  assert.equal(a['J2-28'].passe, false);
});

// Décision 91 (b) : les relevés de la nuit 3 (essais/batteries-j2, runs 48694055722 et 48696586848 ; passe de l'expert,
// J2-03 avec la même souche porté à 240 graines, J2-80) donnés à agregerSuite et à agregerJ2 rendent les verdicts et les
// chiffres publiés dans docs/v2/j2/batteries.md (section « Nuit 3 »). L'essai de la nuit 2 ci-dessus reste tel quel.
test('décision 91 (b) : agregerSuite et agregerJ2 sur les relevés de la nuit 3 (docs/v2/j2/batteries/n3-*) : les verdicts publiés dans batteries.md', async () => {
  const { agregerJ2 } = await import('../tools/arene-j2.mjs');
  const dossier = fileURLToPath(new URL('../docs/v2/j2/batteries/', import.meta.url));
  const fichiers = readdirSync(dossier).filter(f => /^n3-J2-.*-run4869(4055722|6586848)\.jsonl$/.test(f));
  assert.equal(fichiers.length, 13);
  const L = fichiers.flatMap(f => lire(path.join(dossier, f)));
  assert.equal(L.length, 3810);
  const a = S.agregerSuite(L), j = agregerJ2(L);
  const pres = (x, v, eps = 5e-4) => assert.ok(x !== null && Math.abs(x - v) <= eps, `${x} au lieu de ${v}`);
  // J2-34 : l'expert 0 sur 100, charges fixes 100 défaites sur 100
  assert.deepEqual([a['J2-34'].expert.victoires, a['J2-34'].expert.d13.decision, a['J2-34'].chargesFixes.d13.k, a['J2-34'].passe], [0, 'echoue', 100, false]);
  // J2-03 : souches 1 et 3, 46 et 47 sur 100 ; même souche, 128 et 111 sur 240 : tenu
  assert.deepEqual(['permutee', 'tournee', 'permuteeMeme', 'tourneeMeme'].map(v => { const b = a['J2-03'].batteries[v]; return [b.d13.k, b.parties, b.d13.decision]; }),
    [[46, 100, 'porter a 240'], [47, 100, 'porter a 240'], [128, 240, 'passe'], [111, 240, 'passe']]);
  assert.deepEqual([a['J2-03'].jugees, a['J2-03'].passe], [['permuteeMeme', 'tourneeMeme'], true]);
  // J2-07 : perte (M_avec − M_sans)/M_avec : Détour −0,288, Premier contact −0,056, La lampe +0,128
  pres(a['J2-07'].lieux.detour.perte, -0.2878); pres(a['J2-07'].lieux.contact.perte, -0.0557); pres(a['J2-07'].lieux.lampe.perte, 0.1279);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => [a['J2-07'].lieux[l].identiques, a['J2-07'].lieux[l].passe]), [[1, false], [1, false], [4, true]]);
  // J2-26 : meilleur cran 2, 2, 1 (le cran 4 nulle part) ; Curiosité 1 meilleure 9 fois, 2 11 fois : tenue
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => a['J2-26'].lieux[l].meilleur), [2, 2, 1]);
  assert.deepEqual([a['J2-26'].curiosite.meilleure1, a['J2-26'].curiosite.meilleure2, a['J2-26'].curiosite.passe, a['J2-26'].passe], [9, 11, true, false]);
  // J2-16, J2-18 b, J2-22, J2-17
  pres(a['J2-16'].calme.ponts, 0.9982); assert.deepEqual([a['J2-16'].franc.boucles, a['J2-16'].fort.boucles, a['J2-16'].passe], [0.01, 0.03, false]);
  assert.deepEqual([a['J2-18b'].boucles, a['J2-18b'].medianeVie, a['J2-18b'].grainesSansBoucle, a['J2-18b'].passe], [119, 140, 38, false]);
  pres(a['J2-22'].medianeDesGraines, 3.4415); assert.equal(a['J2-22'].grainesAvecAlpha, 60);
  pres(a['J2-17'].a.sansCoupe.gain, -0.3149); pres(a['J2-17'].a.avecCoupes.gain, 0.4431);
  assert.deepEqual([a['J2-17'].b.moyennePlusLongueSuite, a['J2-17'].b.passe, a['J2-17'].passe], [5.5, true, false]);
  // J2-18 a et ses relevés
  assert.deepEqual([a['J2-18'].a.au300, a['J2-18'].a.structures, a['J2-18'].a.passe], [3035, 4887, false]);
  assert.deepEqual([a['J2-19'].a.retours, a['J2-19'].a.troncsAnnonces, a['J2-19'].a.passe], [318, 2253, true]);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => Object.values(a['J2-21'].lieux[l]).map(x => x.atteintes)), [[55, 3, 0], [97, 5, 0], [3, 0, 0]]);
  pres(a['J2-23'].rapport.moyenne, 0.5879); assert.equal(a['J2-23'].passe, true);
  pres(a['J2-24'].lieux.detour.moyenne, 0.7253); pres(a['J2-24'].lieux.contact.moyenne, 0.3543); pres(a['J2-24'].lieux.lampe.moyenne, 0.0811);
  assert.deepEqual([a['J2-02b'].episodes, a['J2-02b'].figes, a['J2-02b'].passe], [11, 0, true]);
  // J2-80 : Le détour et La lampe tiennent chaque ligne ; Premier contact manque (Scripté 17, naïf 15, aléatoire 8 victoires)
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => ['inerte', 'aleatoire', 'naif', 'scripte'].map(v => a['J2-80'].lieux[l][v].victoires)), [[0, 4, 6, 20], [0, 8, 15, 17], [0, 3, 10, 20]]);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => { const x = a['J2-80'].lieux[l]; return [x.ordre, x.scripte18, x.naifPerd6, x.aleatoirePerd14]; }),
    [[true, true, true, true], [true, false, false, false], [true, true, true, true]]);
  assert.deepEqual([a['J2-80'].lieuxNaifPerd6, a['J2-80'].passe], [2, false]);
  // agregerJ2 : J2-32 manqué, J2-36, J2-38 et J2-39 tenus
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(l => [j['J2-32'].lieux[l].novice.victoires, j['J2-32'].lieux[l].expert.victoires]), [[61, 72], [49, 29], [87, 89], [85, 79]]);
  assert.deepEqual(['J2-32', 'J2-36', 'J2-38', 'J2-39'].map(c => j[c].passe), [false, true, true, true]);
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(l => [j['J2-36'].lieux[l].victoires, j['J2-36'].lieux[l].gardeFou.victoires]), [[100, 10], [82, 9], [86, 9], [80, 9]]);
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => [j['J2-38'].lieux[l].dix.tenues, j['J2-38'].lieux[l].victoires, j['J2-38'].lieux[l].dansLeSeuil]), [[10, 98, 98], [10, 90, 84], [10, 93, 91]]);
});
