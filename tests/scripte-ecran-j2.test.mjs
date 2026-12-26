// I8, passages finaux (cahier du jalon 2, § 7.9, tâche 9 ; décision 90 i 3) : J2-55, J2-57 et J2-58 sur les trames des
// parties du Scripté (tests/donnees/j2-<lieu>-g<n>.json, lot L), et non plus sur des trames fabriquées (selection-j2 et
// puces-j2 gardent leur forme fabriquée). Les parties : Le détour g2, Premier contact g3, La lampe g2
// (tests/aides/trames-scripte-j2.mjs, PARTIES_SCRIPTE), rejouées une fois chacune ; chaque trame lue comme sur la page.
// - J2-55 : 1 000 touchers bruités de ± 12 px par écran (paysage 823 × 707, portrait 369 × 905), palier × 1 et loupe, sur
//   les cibles lues dans dix états de chaque partie (épingles, épingles d'Azur, structures, structures d'Azur, cellules
//   d'Azur, Lame en travers d'une structure et d'un pont d'Azur, cartes de la pioche de La lampe, crans du Pouls) ; au
//   moins 95 % ouvrent la cible (D13), 100 % par la puce ou la loupe.
// - J2-57 : moins de 2 % de ces gestes donnent un résultat d'un autre type que le voulu (D13).
// - J2-58 : chaque première apparition d'une structure nommée par une puce au J2 (Pont, Boucle ou Anneau, Charnière, Isthme,
//   Fourche, Veine en déclin ; l'Empreinte n'en a plus, décision 190 h) a sa puce à moins d'une cellule de son empreinte (champ 4) à chaque image, pendant
//   au moins 3 s d'affichage, à × 1 et à × 4, en paysage et en portrait, la caméra changeant de palier et se déplaçant.
//   Écart publié (docs/v2/j2/lot-i8.md, au directeur) : une puce dont la structure quitte le champ 15 avant 3 s
//   d'affichage s'éteint avec elle (hud.js, actives : « dont la structure est encore visible ») ; sur ces trois parties,
//   le premier Tronc en sursis (Veine en déclin) quitte la liste 100 tics plus tard (sursis de 10 passes ; Détour g2 :
//   tics 711 à 810), soit 2,5 s à × 4. Ces puces écourtées sont listées (ECOURTEES) : la puce doit avoir duré toute la
//   présence de sa structure, et toute autre puce sous 3 s échoue.
//   Décision 91 a (§ 0.26 du cahier) : une puce garde 3 s au moins sur sa dernière cellule ; la liste ECOURTEES est vide, et
//   les images d'une puce dont la structure est partie sont sur la dernière cellule où elle l'a montrée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAlea } from '../src/logique/alea.js';
import { creerEmergences, pucesEcran, disposition, DUREE_PUCE } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versMonde, allerAuPalier, animer, deplacer } from '../src/interface/camera.js';
import { regleD13 } from './aides/touchers.mjs';
import { PARTIES_SCRIPTE, rejouerScripte, toucherGraineScripte } from './aides/trames-scripte-j2.mjs';

const IMAGES = 60, NOMS_J2 = ['Pont', 'Boucle', 'Anneau', 'Charnière', 'Isthme', 'Fourche', 'Veine en déclin'];   // (S1-2i, décision 190 h) forme d'avant : avec 'Empreinte'
const ECRANS = [[823, 707, 'paysage'], [369, 905, 'portrait']], VITESSES = [1, 4];
// les puces écourtées par la fin de leur structure (partie, nom, vitesse) ; refondu (décision 91 a, J2-58 : une puce garde
// 3 s au moins sur sa dernière cellule, sa structure partie) : aucune ; ancienne forme :
//   const ECOURTEES = [['j2-detour-g2', 'Veine en déclin', 4], ['j2-contact-g3', 'Veine en déclin', 4], ['j2-lampe-g2', 'Veine en déclin', 4]];
const ECOURTEES = [];

// un joueur de J2-58 : un écran, une vitesse, sa caméra qui bouge comme dans puces-j2, son suivi des émergences
function joueur(L, H, v, partie) {
  const cam = creerCamera({ largeur: partie.W, hauteur: partie.H, j2: true });
  redimensionner(cam, L, H, disposition(L, H, { j2: true }).marges); poserBoite(cam, partie.boite);
  return { L, H, v, cam, suivi: creerEmergences({ j2: true }), montrees: new Map(), derniers: new Map(), n: 0, jeu: 0 };
}
// la distance du point p à l'empreinte de la structure de rang `rang` au champ 15 : ses cellules du champ 4 et sa puce (le
// champ 4 ne porte, par cellule, que la première structure qui la couvre dans l'ordre de la Sélection, § 3.5 : un Pont
// posé sur un Tronc n'y a parfois aucune cellule ; la puce, cellule de l'empreinte par définition, la représente alors)
const distanceCellule = (p, x, y) => Math.hypot(Math.max(x - p.x, 0, p.x - (x + 1)), Math.max(y - p.y, 0, p.y - (y + 1)));
function distanceEmpreinte(vue, rang, p) {
  let d = distanceCellule(p, vue.structures[rang * 5 + 2], vue.structures[rang * 5 + 3]);
  for (let i = 0; i < vue.W * vue.H; i++) {
    if (vue.structure[i] !== rang + 1) continue;
    const x = i % vue.W, y = (i - x) / vue.W;
    d = Math.min(d, distanceCellule(p, x, y));
  }
  return d;
}
function jouerTic(j, vue, tic) {
  j.suivi.trame(vue, j.n / IMAGES);
  // les présences de chaque structure (t, numéro) au champ 15 : des suites de tics [début, fin]
  for (let r = 0; r < 64; r++) {
    const numero = vue.structures[r * 5];
    if (numero === -1) continue;
    const cle = `${vue.structures[r * 5 + 1] & 15}:${numero}`, l = j.derniers.get(cle) ?? [], d = l.at(-1);
    if (d && d[1] === tic - 1) d[1] = tic; else if (!d || d[1] !== tic) l.push([tic, tic]);
    j.derniers.set(cle, l);
  }
  while (j.jeu < tic + 1) {
    const temps = j.n / IMAGES, k = j.n % (12 * IMAGES);
    if (k === 2 * IMAGES) allerAuPalier(j.cam, 1, j.L / 2, j.H / 3);
    if (k > 3 * IMAGES && k < 5 * IMAGES && k % 30 === 0) deplacer(j.cam, 25, -15);
    if (k === 8 * IMAGES) allerAuPalier(j.cam, 2, j.L / 3, j.H / 2);
    if (k === 10 * IMAGES) allerAuPalier(j.cam, 0);
    animer(j.cam, 1 / IMAGES);
    // (chaque puce affichée, rangée par sa structure (t, numéro) : le nom d'une puce suit l'état de sa structure, un Tronc
    // en sursis se nomme Veine en déclin, puis Tronc à la sortie du sursis)
    // (décision 91 a, J2-58 : une puce dont la structure a quitté le champ 15 reste sur sa dernière cellule, rang −1 ; sa
    // distance se mesure alors à cette cellule, que l'image note)
    const A = j.suivi.actives(vue, temps, null), P = pucesEcran(vue, A, j.cam);
    for (let k = 0; k < P.length; k++) {
      const p = P[k], a = A[k], w = versMonde(j.cam, p.x, p.y), cle = `${p.t}:${p.numero}`;
      if (!j.montrees.has(cle)) j.montrees.set(cle, []);
      j.montrees.get(cle).push({ nom: p.nom, tic, temps, cellule: `${a.x},${a.y}`, partie: a.rang < 0, distance: a.rang >= 0 ? distanceEmpreinte(vue, a.rang, w) : distanceCellule(w, a.x, a.y) });
    }
    j.n++; j.jeu += j.v * 10 / IMAGES;
  }
}

// les trois parties rejouées une fois : états de J2-55 et joueurs de J2-58
const parties = [], joueurs = [];
for (const def of PARTIES_SCRIPTE) {
  const tete = rejouerScripte({ ...def, fin: 1 }, { instants: 0 });   // (les dimensions et la boîte du lieu)
  const js = [];
  for (const [L, H, ecran] of ECRANS) for (const v of VITESSES) js.push({ ecran, v, j: joueur(L, H, v, tete) });
  const p = rejouerScripte(def, { instants: 10, chaqueTic: (vue, tic) => { for (const x of js) jouerTic(x.j, vue, tic); } });
  parties.push(p);
  for (const x of js) joueurs.push({ partie: p.nom, ecran: x.ecran, v: x.v, planche: x.j.suivi.planche(), montrees: x.j.montrees, derniers: x.j.derniers });
}
const pioche = parties.find(p => p.lieu === 'lampe').derniere;

test('I8 : les parties du Scripté rejouées — dix états chacune, la pioche de La lampe ouverte à la fin', () => {
  assert.deepEqual(parties.map(p => [p.nom, p.etats.length]), [['j2-detour-g2', 10], ['j2-contact-g3', 10], ['j2-lampe-g2', 10]]);
  assert.ok(pioche.pioche !== undefined);
});

const SEUIL = 0.95, pc = x => `${(100 * x).toFixed(1)} %`;
const mesures = {};
function mesurer(ecran) {
  if (mesures[ecran]) return mesures[ecran];
  const total = { n: 0, ouvre: 0, atteint: 0, loupes: 0, mauvaisType: 0, parGenre: {}, nonAtteints: [], echecs: [] };
  const r = regleD13(g => {
    const b = toucherGraineScripte(g, creerAlea(1000 + g), ecran, parties, pioche);
    for (const k of ['n', 'ouvre', 'atteint', 'loupes', 'mauvaisType']) total[k] += b[k];
    for (const [genre, v] of Object.entries(b.parGenre)) { const t = total.parGenre[genre] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 }; for (const k in v) t[k] += v[k]; }
    total.echecs.push(...b.echecs.map(e => ({ graine: g, ...e })));
    return { n: b.n, s: b.ouvre };
  }, SEUIL);
  return (mesures[ecran] = { r, total });
}

for (const [, , ecran] of ECRANS) {
  test(`J2-55 (I8, parties du Scripté) : 1 000 touchers bruités de ± 12 px en ${ecran}, palier × 1 et loupe — au moins 95 % ouvrent la cible (D13), 100 % par la puce ou la loupe`, t => {
    const { r, total } = mesurer(ecran);
    t.diagnostic(`${ecran} : touchers ${r.n} (graines 1 à ${r.graines}) : ouvrent ${r.s} (${pc(r.part)}), Wilson [${r.intervalle.map(x => x.toFixed(4)).join(', ')}], ${r.verdict} ; atteintes ${total.atteint} ; loupes ${total.loupes}`);
    for (const [genre, v] of Object.entries(total.parGenre)) t.diagnostic(`  ${genre} : ${v.ouvre}/${v.n} ouvrent, ${v.atteint}/${v.n} atteintes, ${v.loupes} loupes`);
    for (const e of total.echecs.slice(0, 30)) t.diagnostic(`  manqué : graine ${e.graine}, ${e.partie} tic ${e.tic}, ${e.cible.genre}${e.cible.numero !== undefined ? ' ' + e.cible.numero : ''}, bruit (${e.bx.toFixed(1)}, ${e.by.toFixed(1)}), atteinte ${e.atteint}, obtenu ${e.type}`);
    for (const g of ['epingle', 'structure', 'rivale', 'epingleRivale', 'structureAutre', 'lame', 'carte', 'cran']) assert.ok(total.parGenre[g]?.n > 0, `${ecran} : des cibles « ${g} »`);
    assert.equal(r.verdict, 'passe', `part ${r.part}`);
    assert.equal(total.atteint, total.n, '100 % par la puce ou la loupe');
  });
}

test('J2-57 (I8, parties du Scripté) : moins de 2 % des gestes de J2-55 donnent un résultat d\'un autre type que le voulu (D13 sur la part juste, seuil 0,98)', t => {
  for (const [, , ecran] of ECRANS) {
    const r = regleD13(g => { const b = toucherGraineScripte(g, creerAlea(2000 + g), ecran, parties, pioche); return { n: b.n, s: b.n - b.mauvaisType }; }, 0.98);
    t.diagnostic(`${ecran} : ${r.n - r.s} gestes d'un autre type sur ${r.n} (${pc(1 - r.part)}), ${r.verdict}`);
    assert.equal(r.verdict, 'passe', `${ecran} : part juste ${r.part}`);
  }
});

for (const [, , ecran] of ECRANS) {
  for (const v of VITESSES) {
    test(`J2-58 (I8, parties du Scripté) : ${ecran}, × ${v} — chaque première apparition d'un nom du J2 a sa puce à moins d'une cellule de l'empreinte à chaque image, 3 s au moins`, t => {
      const vus = new Set();
      const ecourtees = [];
      for (const x of joueurs.filter(y => y.ecran === ecran && y.v === v)) {
        for (const e of x.planche.filter(e => NOMS_J2.includes(e.nom))) {
          vus.add(e.nom);
          // les images de la puce de cette apparition : celles de sa structure, de son tic à DUREE_PUCE plus tard
          const toutes = (x.montrees.get(`${e.t}:${e.numero}`) ?? []).filter(m => m.tic >= e.tic);
          const images = toutes.filter(m => m.temps - toutes[0].temps < DUREE_PUCE - 1e-9);
          const duree = images.length / IMAGES, pire = Math.max(...images.map(m => m.distance));
          const sousSonNom = images.filter(m => m.nom === e.nom).length / IMAGES;
          t.diagnostic(`${x.partie} : ${e.nom} ${e.numero} au tic ${e.tic} : puce ${duree.toFixed(2)} s (sous le nom « ${e.nom} » ${sousSonNom.toFixed(2)} s), pire distance ${pire.toFixed(2)} cellule`);
          assert.ok(images.length > 0, `${x.partie}, ${e.nom} : une puce`);
          for (const m of images) assert.ok(m.distance < 1, `${x.partie}, ${e.nom} : puce à ${m.distance.toFixed(2)} cellule (tic ${m.tic})`);
          assert.ok(duree <= DUREE_PUCE + 1e-9, `${x.partie}, ${e.nom} : ${duree.toFixed(2)} s d'affichage`);
          // (décision 91 a) sa structure partie, la puce reste sur la dernière cellule où elle l'a montrée
          const apres = images.filter(m => m.partie);
          if (apres.length > 0) t.diagnostic(`  structure partie : ${e.nom} ${e.numero}, la puce reste ${(apres.length / IMAGES).toFixed(2)} s en ${apres[0].cellule}`);
          for (let k = 0; k < images.length; k++) {
            if (!images[k].partie) continue;
            assert.ok(k > 0 && images[k].cellule === images[k - 1].cellule, `${x.partie}, ${e.nom} : la puce reste sur sa dernière cellule (image ${k})`);
          }
          if (duree >= 3 - 1e-9) continue;
          // ancienne forme (la puce écourtée avait duré toute la vie de sa structure) :
          //   const fin = (x.derniers.get(`${e.t}:${e.numero}`) ?? []).find(([a, b]) => a <= e.tic && e.tic <= b)?.[1];
          //   assert.equal(images.at(-1).tic, fin, `${x.partie}, ${e.nom} : ${duree.toFixed(2)} s d'affichage, sa structure vit encore après`);
          t.diagnostic(`  écourtée : ${e.nom} ${e.numero}, ${duree.toFixed(2)} s`);
          ecourtees.push([x.partie, e.nom, v]);
        }
      }
      assert.deepEqual(ecourtees, ECOURTEES.filter(c => c[2] === v), 'les puces sous 3 s d\'affichage');
      // les noms du J2 que montrent ces parties (Isthme et Boucle n'y paraissent pas : la Boucle y naît Anneau)
      assert.deepEqual([...vus].sort(), ['Anneau', 'Charnière', 'Fourche', 'Pont', 'Veine en déclin']);   // (S1-2i, décision 190 h : l'Empreinte n'a plus de puce ; forme d'avant : avec 'Empreinte')
    });
  }
}
