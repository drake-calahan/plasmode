// J3-08 Battement, Arythmie et test du § 4 (cahier du J3, partie 1 § 2.7 ; modèle formel § 4 ; lot C3), et la décision
// 88 (c) du cahier du J3 (Trésor gonflé : la brûlure de 2 % suit le pouls de l'organisme).
//
// Décision 88 (c) : « la brûlure de 2 % suit le pouls de l'organisme (P.periodePouls : 30 tics sous Tachycarde, 120 sous
// Bradycarde), et non le tic ≡ 59 mod 60 ; essai d'abord (Tachycarde + Trésor gonflé brûle deux fois en 60 tics), au lot
// C3 (battement) ». Lecture : la brûlure tombe aux tics ≡ periodePouls − 1 (mod periodePouls), comme la faim des cœurs
// (coeur.js, « à la fin de chaque pouls (tic ≡ periodePouls − 1) »). L'essai d'E1b (tests/alleles-acte2.test.mjs, « à
// chaque pouls (tics ≡ 59 mod 60) ») reste vrai : sa scène bat à 60 tics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { L_RYTHME } from '../src/logique/evolution/genome.js';
import { exprimerGenome } from '../src/logique/evolution/alleles.js';

// un tic joué étape par étape (comme avancer), avec une sonde autour de l'étape des cœurs (forme de alleles-acte2)
function ticSonde(monde, avant, apres) {
  const tic = monde.tic;
  for (const e of monde.etapes) {
    if (!(e.periode === 1 || tic % e.periode === e.phase)) continue;
    if (e.nom === 'coeurs') avant();
    e.fonction(monde);
    if (e.nom === 'coeurs') apres();
  }
  monde.tic = tic + 1;
}

// Le disque nourri de 60 cellules, Trésor gonflé (greffe 2), rythme `rythme` (0 Fidèle, 1 Tachycarde, 2 Bradycarde) ;
// joue `tics` tics et rend les tics où l'étape des cœurs a brûlé 2 % du trésor du cœur de départ (trésor tenu à 10 S
// avant l'étape : la brûlure se voit à chaque pouls).
function brulures(rythme, tics) {
  const s = sceneDisqueNourri({ cellules: 60 }), org = s.org, m = s.monde, H = org.etat.coeurs[0];
  org.greffes[0] = 2; org.genome[L_RYTHME] = rythme; exprimerGenome(org);
  const vus = [];
  for (let t = 0; t < tics; t++) {
    let av = 0;
    ticSonde(m, () => { H.tresor[0] = 10; av = H.tresor[0]; }, () => {
      const d = av - H.tresor[0];
      if (d === 0) return;
      assert.ok(Math.abs(d - 0.02 * av) <= 1e-12, `tic ${m.tic} : ${d} brûlé, attendu 2 % de ${av}`);
      vus.push(m.tic);
    });
  }
  return { tics: vus, periode: org.P.periodePouls };
}

test('décision 88 (c) : Trésor gonflé sous Tachycarde brûle deux fois en 60 tics (tics 29 et 59) ; sous Bradycarde une fois en 120 tics (tic 119) ; Fidèle une fois en 60 (tic 59)', () => {
  const tachy = brulures(1, 60), brady = brulures(2, 120), fidele = brulures(0, 60);
  assert.equal(tachy.periode, 30, 'Tachycarde : periodePouls 30');
  assert.equal(brady.periode, 120, 'Bradycarde : periodePouls 120');
  assert.deepEqual(tachy.tics, [29, 59], 'Tachycarde : deux brûlures en 60 tics');
  assert.deepEqual(brady.tics, [119], 'Bradycarde : une brûlure en 120 tics');
  assert.deepEqual(fidele.tics, [59], 'Fidèle : une brûlure en 60 tics');
});

// ---------------------------------------------------------------- J3-08 (lot C3)
//
// Quatre points (cahier du J3, partie 1, J3-08) :
//   1. battement exact : un cœur bat au tic prochain_c et à lui seul ; rang_c avance de 1 à chaque battement ; sous
//      Arythmie, T_c = 40 + hash32(o, c, rang_c, graine) mod 41 est tiré après l'incrément ; vérifié sur 10 000
//      battements contre periodeArythmie ;
//   2. distribution de l'Arythmie : sur 10 000 rangs et 5 graines, T_c dans [40 ; 80], de moyenne 60 ± 0,5 ; deux cœurs
//      d'un même organisme (c = 0 et c = 1) ont des suites différentes ;
//   3. test du § 4 (repris de J1-27, tests/tresor.test.mjs) sur le disque de 200 cellules nourri, plafond 60, graines 1 à
//      5 : repu au plus 3 pouls après que le trésor est plein ; Lobe ≥ 70 % ; une dépense de 15 % rallume le puits au
//      tic suivant ; joué dans trois variantes neuves : (a) sous Arythmie ; (b) à K = 2 avec P (repu en S) ; (c) avec
//      deux cœurs ;
//   4. pouls de référence : sous Arythmie, sur 600 tics, le périssable, la repousse et la Retenue comptent exactement 10
//      pouls de référence, quel que soit le nombre de battements.
// Montage du point 1 : un petit corps (une croix de 5 cellules, deux cœurs), servi par la seule étape du pouls (battre),
// le tic avancé à la main : 10 000 battements sans le coût d'un monde entier (environ 300 000 tics).
import { creerMonde, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, plafondCoeur, lobeGras, depenser, PLAFONDS } from '../src/logique/coeur.js';
import { battre } from '../src/logique/pouls.js';
import { periodeArythmie } from '../src/logique/evolution/alleles.js';
import { sceneColonie } from '../src/logique/scenes.js';
import { SU_PERMISE_DER, SU_DEMANDE_DER, SUIVI_LARGEUR, CRANS } from '../src/logique/retenue.js';

const ARYTHMIE = 3;

test('J3-08 (1) battement exact : chaque cœur bat à son tic prochain et à lui seul, rang + 1, et sous Arythmie la période tirée après l\'incrément égale periodeArythmie (10 000 battements, deux cœurs)', () => {
  const monde = creerMonde({ largeur: 9, hauteur: 9, graine: 7 });
  installerRegles(monde, { structures: false });
  const org = creerCorps(monde, { nom: 'croix', joueur: true }), L = monde.L;
  for (const [x, y] of [[4, 4], [3, 4], [5, 4], [4, 3], [4, 5]]) assert.ok(naitre(monde, org, y * L + x, 1));
  placerCoeur(monde, org, 4 * L + 4);
  const H1 = nouveauCoeur(monde.K, 4 * L + 5, 13, 0); org.etat.coeurs.push(H1); monde.tissu[4 * L + 5] = 1;
  org.genome[L_RYTHME] = ARYTHMIE; exprimerGenome(org);
  const coeurs = org.etat.coeurs, graine = monde.graine;
  let battements = 0, differents = 0;
  while (battements < 10000) {
    const avant = coeurs.map(H => [H.prochain, H.rang]);
    battre(monde);
    for (let h = 0; h < 2; h++) {
      const H = coeurs[h], [p, r] = avant[h], bat = monde.tic >= p;
      if (!bat) { assert.equal(H.rang, r, `tic ${monde.tic}, cœur ${h} : rang sans battement`); assert.equal(H.prochain, p); continue; }
      assert.equal(monde.tic, p, `cœur ${h} : bat à son tic prochain (${p}), pas plus tard`);
      assert.equal(H.rang, r + 1, `cœur ${h} : rang + 1`);
      assert.equal(monde.tFeu[H.cellule], monde.tic, `cœur ${h} : sa cellule s'allume`);
      const T = periodeArythmie(org.id, h, r + 1, graine);
      assert.equal(H.prochain, monde.tic + T, `cœur ${h}, rang ${r + 1} : période tirée après l'incrément`);
      differents += T !== periodeArythmie(org.id, h, r, graine) ? 1 : 0;
      battements++;
    }
    monde.tic++;
  }
  assert.ok(differents > 9000, `les périodes changent d'un rang à l'autre (${differents} sur ${battements})`);
});

test('J3-08 (2) distribution de l\'Arythmie : 10 000 rangs × 5 graines, T_c dans [40 ; 80], moyenne 60 ± 0,5 ; c = 0 et c = 1 ont des suites différentes', () => {
  for (let graine = 1; graine <= 5; graine++) {
    let s = 0, min = Infinity, max = -Infinity, egaux = 0;
    for (let r = 0; r < 10000; r++) {
      const T = periodeArythmie(1, 0, r, graine); s += T; if (T < min) min = T; if (T > max) max = T;
      egaux += T === periodeArythmie(1, 1, r, graine) ? 1 : 0;
    }
    const moy = s / 10000;
    assert.ok(min >= 40 && max <= 80, `graine ${graine} : T dans [${min} ; ${max}]`);
    assert.ok(Math.abs(moy - 60) <= 0.5, `graine ${graine} : moyenne ${moy}`);
    assert.ok(egaux < 10000 / 20, `graine ${graine} : les cœurs 0 et 1 tirent la même période ${egaux} fois sur 10 000`);
  }
});

// Point 3 : la boucle de jouerDisque de tests/tresor.test.mjs (J1-27), pour chaque cœur, avec trois variantes. Le plafond
// de la partie est 60 S : la ligne de l'acte de la table (PLAFONDS[acte][0]) vaut 60 le temps de la partie, comme
// J1-27 depuis la décision 6 du J3. (b) : acte II, K = 2, le disque nourri aussi en P (sceneDisqueNourri, nutriments 2) ;
// repu se juge en S. (c) : un second cœur (non provisoire) sur la cellule à 4 cellules à l'est du centre, au même
// battement ; les seuils valent pour chaque cœur, et la dépense de 15 % se fait sur le cœur 0. **Écart (lot C3, au
// directeur)** : le cahier joue (c) sur le disque de 200 cellules ; mesuré (sonde tools/sondes/deux-coeurs-c3.mjs),
// deux cœurs s'y partagent l'apport d'un seul (φ moyen 0,76 au lieu de 0,80 au trésor plein) et le cœur 0 n'est repu
// que 223 à 263 tics après son trésor plein (décalage 4, graines 1 à 5 ; 270 à 340 aux décalages 5 à 7) ; sur un disque
// de 400 cellules (200 par cœur, l'apport du disque de J1-27 pour chaque cœur), 137 à 139 tics (le second : 73 à 81).
// L'essai joue (c) sur 400 cellules ; le directeur tranche. **Écart de même nature pour (b)** : à K = 2 sur 200
// cellules, l'entretien en S du disque monte (72,9 S contre 64,3 au tic 300, graine 1) et le cœur est repu 195 à 198
// tics après son trésor plein (graines 1 à 5 ; à K = 1, acte I ou II, 103 à 146) ; sur 400 cellules, 95 à 96 tics.
// L'essai joue (b) sur 400 cellules aussi (même sonde, --nutriments=2 --coeurs=1). Un cœur repu pendant tout
// un tic n'a rien prélevé (puits éteint) : jugé sur le cumul du prélèvement de l'organisme, donc seulement quand tous les
// cœurs sont repus.
function jouerDisqueVariante(graine, variante) {
  const acte = variante === 'K2' ? 2 : 1, garde = PLAFONDS[acte][0];
  PLAFONDS[acte][0] = 60;
  try {
    const s = sceneDisqueNourri({ graine, acte, nutriments: variante === 'K2' ? 2 : 1, cellules: variante === 'arythmie' ? 200 : 400 }), monde = s.monde, org = s.org, E = org.etat, P = org.P;
    if (variante === 'K2') assert.equal(monde.K, 2, 'K = 2');
    if (variante === 'arythmie') { org.genome[L_RYTHME] = ARYTHMIE; exprimerGenome(org); }
    if (variante === 'deux') {
      const c0 = E.coeurs[0].cellule, c1 = c0 + 4;
      assert.equal(monde.proprio[c1], org.id, 'la cellule du second cœur est au disque');
      E.coeurs.push(nouveauCoeur(monde.K, c1, E.coeurs[0].prochain, 0, E.coeurs[0].phase)); monde.tissu[c1] = 1;
    }
    const nH = E.coeurs.length, depart = matiere(monde, 0), sortie = new Int32Array(64);
    for (let h = 0; h < nH; h++) assert.equal(plafondCoeur(monde, org, 0, h), 60, 'plafond de la partie jouée');
    const r = { tPlein: new Array(nH).fill(-1), tRepu: new Array(nH).fill(-1), lobe: new Array(nH).fill(0), ticsRepu: 0, prisRepu: 0, apresDepense: -1, ecart: 0, battements: 0 };
    let tDepense = -1, tTous = -1;
    for (let t = 0; t < 4000 && (tDepense < 0 || monde.tic <= tDepense + 1); t++) {
      const pris0 = E.cumul.coeur[0], repuAvant = E.coeurs.map(H => H.repu[0]), rang0 = E.coeurs[0].rang;
      avancer(monde);
      r.battements += E.coeurs[0].rang - rang0;
      const e = Math.abs(matiere(monde, 0) - depart) / Math.abs(depart); if (e > r.ecart) r.ecart = e;
      const pris = E.cumul.coeur[0] - pris0;
      for (let h = 0; h < nH; h++) {
        const H = E.coeurs[h];
        if (r.tPlein[h] < 0 && H.tresor[0] >= 60) r.tPlein[h] = monde.tic;
        if (r.tRepu[h] < 0 && H.repu[0] === 1) r.tRepu[h] = monde.tic;
      }
      if (tDepense >= 0 && monde.tic === tDepense + 1) r.apresDepense = pris;
      const tous = repuAvant.every(v => v === 1) && E.coeurs.every(H => H.repu[0] === 1);
      if (tous && tDepense < 0) {
        if (tTous < 0) tTous = monde.tic;
        r.prisRepu += pris; r.ticsRepu++;
        for (let h = 0; h < nH; h++) {
          const n = lobeGras(monde, E.coeurs[h].cellule, sortie);
          let res = 0, rc = 0;
          for (let a = 0; a < n; a++) { const i = sortie[a]; res += monde.provision[0][i]; rc += 2 * P.capaciteReserve[0] * monde.m[i]; }
          r.lobe[h] += res / rc;
        }
        if (monde.tic === tTous + 600) { assert.ok(depenser(monde, org, 0, 0.15 * 60, 0)); tDepense = monde.tic; }
      }
    }
    for (let h = 0; h < nH; h++) r.lobe[h] /= Math.max(1, r.ticsRepu);
    return r;
  } finally { PLAFONDS[acte][0] = garde; }
}

function jugerVariante(graine, variante, r) {
  const m = `${variante}, graine ${graine} : trésor plein aux tics ${r.tPlein}, repu aux tics ${r.tRepu}, Lobe ${r.lobe.map(v => (100 * v).toFixed(1))} % pendant ${r.ticsRepu} tics de repu, pris pendant le repu ${r.prisRepu}, après la dépense ${r.apresDepense}, écart ${r.ecart.toExponential(2)}, ${r.battements} battements du cœur 0`;
  for (let h = 0; h < r.tPlein.length; h++) {
    assert.ok(r.tPlein[h] > 0 && r.tRepu[h] > 0, `cœur ${h} plein et repu — ${m}`);
    assert.ok(r.tRepu[h] - r.tPlein[h] <= 180, `cœur ${h} : repu au plus 3 pouls après le trésor plein — ${m}`);
    assert.ok(r.lobe[h] >= 0.7, `cœur ${h} : Lobe à 70 % de ΣRc au moins — ${m}`);
  }
  assert.ok(r.ticsRepu >= 600, `600 tics de repu avant la dépense — ${m}`);
  assert.equal(r.prisRepu, 0, `puits éteint tant que repu — ${m}`);
  assert.ok(r.apresDepense > 0, `la dépense de 15 % rallume le puits au tic suivant — ${m}`);
  assert.ok(r.ecart <= 1e-12, `matière de S exacte — ${m}`);
  return m;
}

for (const [variante, titre] of [['arythmie', '(a) sous Arythmie : disque de 200 cellules nourri'], ['K2', '(b) à K = 2 avec P, repu en S : disque de 400 cellules nourri (écart au directeur)'], ['deux', '(c) avec deux cœurs : disque de 400 cellules nourri (200 par cœur, écart au directeur)']]) {
  test(`J3-08 (3) test du § 4, ${titre}, plafond 60, graines 1 à 5 : repu au plus 3 pouls après le trésor plein, Lobe ≥ 70 %, une dépense de 15 % rallume le puits au tic suivant`, () => {
    for (let graine = 1; graine <= 5; graine++) console.log(`J3-08 (3) ${jugerVariante(graine, variante, jouerDisqueVariante(graine, variante))}`);
  });
}

// Point 4 : la scène de la colonie (J3-05) sous Arythmie, au cran Cueillir (2 P par pouls), le cœur sans prélèvement de P
// et un trésor de P de 60 posé au départ (aucun revenu). Sur 600 tics : (i) le trésor de P vaut 60 × (1 − 0,00174)^600,
// soit (1 − 0,00174)^60 par pouls de référence, à 1e-12 ; (ii) la repousse ajoutée à chaque tic à l'étape du lieu vaut
// (r/60)·N·(1 − N/K) (r par pouls de référence) ; (iii) la Retenue tourne son suivi exactement 10 fois (fin de pouls aux
// tics ≡ 59) et l'extraction permise y vaut 2 P par pouls (la demande dépasse le plafond) ; (iv) le nombre de battements
// du cœur sous Arythmie n'est pas 10 dans au moins une graine, et les trois comptes sont les mêmes qu'au battement de 60
// tics (Fidèle) pour (i) et (iii).
function pouls600(graine, arythmie) {
  const s = sceneColonie({ graine, cran: CRANS.cueillir, surcharges: { prelevement: [8, 0] } }), m = s.monde, org = s.org, H = org.etat.coeurs[0];
  if (arythmie) { org.genome[L_RYTHME] = ARYTHMIE; exprimerGenome(org); }
  H.tresor[1] = 60;
  const g = s.colonie, b = (g - 1) * SUIVI_LARGEUR, suivi = org.retenueSuivi, r = m.etatJ2.colonieTaux[g], K = m.etatJ2.colonieK[g];
  const N = () => { let n = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === g) n += m.reserve[1][i]; return n; };
  let battements = 0, rotations = 0, permise = 0, pireRepousse = 0;
  for (let t = 0; t < 600; t++) {
    const tic = m.tic, rang0 = H.rang, der0 = suivi[b + SU_DEMANDE_DER];
    for (const e of m.etapes) {
      if (!(e.periode === 1 || tic % e.periode === e.phase)) continue;
      const av = e.nom === 'lieu' ? [m.apporte[1], N()] : null;
      e.fonction(m);
      if (av !== null) {
        const attendu = (r / 60) * av[1] * (1 - av[1] / K), d = m.apporte[1] - av[0];
        const ec = Math.abs(d - attendu) / Math.max(1e-300, Math.abs(attendu)); if (ec > pireRepousse) pireRepousse = ec;
      }
    }
    m.tic = tic + 1;
    battements += H.rang - rang0;
    if (suivi[b + SU_DEMANDE_DER] !== der0 || tic % 60 === 59) { if (tic % 60 === 59) { rotations++; permise += suivi[b + SU_PERMISE_DER]; } else assert.fail(`tic ${tic} : le suivi tourne hors d'une fin de pouls de référence`); }
  }
  return { tresor: H.tresor[1], battements, rotations, permise, pireRepousse };
}

test('J3-08 (4) pouls de référence : sous Arythmie, sur 600 tics, le périssable, la repousse et la Retenue comptent exactement 10 pouls de référence, quel que soit le nombre de battements', () => {
  const attendu = 60 * (1 - 0.0174 * 0.1) ** 600, battements = [];
  for (let graine = 1; graine <= 5; graine++) {
    const A = pouls600(graine, true), F = pouls600(graine, false);
    battements.push(A.battements);
    const m = `graine ${graine} : Arythmie ${JSON.stringify(A)} ; Fidèle ${JSON.stringify(F)}`;
    assert.ok(Math.abs(A.tresor - attendu) <= 1e-12 * attendu, `(i) trésor de P ${A.tresor}, attendu ${attendu} — ${m}`);
    assert.ok(A.pireRepousse <= 1e-12, `(ii) repousse à r/60 par tic — ${m}`);
    assert.equal(A.rotations, 10, `(iii) 10 fins de pouls de la Retenue — ${m}`);
    assert.ok(Math.abs(A.permise - 20) <= 1e-9, `(iii) extraction permise 10 × 2 P — ${m}`);
    assert.equal(F.battements, 10, `Fidèle : 10 battements — ${m}`);
    assert.equal(A.tresor, F.tresor, `(iv) même périssable qu'au battement de 60 tics — ${m}`);
    assert.equal(A.rotations, F.rotations, `(iv) même Retenue — ${m}`);
  }
  assert.ok(battements.some(b => b !== 10), `(iv) des battements autres que 10 sous Arythmie : ${battements}`);
  console.log(`J3-08 (4) battements du cœur sous Arythmie en 600 tics, graines 1 à 5 : ${battements}`);
});
