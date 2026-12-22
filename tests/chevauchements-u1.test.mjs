// Lot U1d du J3 (décisions 125 à 127 ; audit de la passe d'interface, § 3.6, M1, tâche U1-12 du § 5) : les
// chevauchements. Un ordre de priorité unique pour la toile — menace, objectif, cœur, Azur, puces de structure, chiffres
// de la lentille — appliqué par le mécanisme `eviter` de lentilles.js : une étiquette qui chevauche une étiquette plus
// forte se déplace de 18 px vers l'extérieur, puis se cache. La carte de lecture et le panneau Pouls ne se posent jamais
// sur une menace : ils passent du côté opposé du disque.
// Les trames sont celles du banc (tools/banc/ui-u1-captures.mjs, graine 2, le Scripté) : Le détour, Premier contact et La
// lampe rejoués par les journaux du Scripté à la graine 2 (tests/donnees/j2-<lieu>-g2.json), Éveil joué par son Scripté à
// la graine 2 ; dix trames par lieu (cinq au fil de la partie, les quatre premières apparitions de structure, la
// première annonce de l'observateur ; complétées à dix, s'il en manque, à 20, 40, 60, 80, 5 et 95 % de la durée), chacune
// sans lentille et sous la lentille Flux.
// Mutations qui doivent faire échouer ces essais : l'ordre de priorité inversé entre deux rangs ; le pas de 18 px vers
// l'intérieur ; une étiquette qui chevauche encore après son pas gardée au lieu d'être cachée ; les chiffres de la
// lentille qui ne cèdent pas aux puces ; une puce posée sur une étiquette plus forte faute de place libre ; la carte de
// lecture du côté de la menace ; le panneau Pouls gardé au bas de l'écran sous la cible de la lampe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { disposition, modeleHud, creerEmergences, carteDe, cransPouls } from '../src/interface/hud.js';
import { creerLentilles, scene, etiquettesScene, zonesMenace, rectanglesToile, cederAuxPuces, PRIORITES_TOILE, PAS_EVITER } from '../src/interface/lentilles.js';
import { LOUPE_RAYON } from '../src/interface/controle.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { observateurDe } from '../src/interface/vue-ecran.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const LIEUX = ['eveil', 'detour', 'contact', 'lampe'];

// la caméra du J2 d'une vue, posée sur un écran L × H (comme le banc : boîte sur le disque du lieu)
function cameraDe(v, L, H) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
// deux rectangles (coin haut gauche) qui se coupent de plus de 1 px dans chaque sens (la règle du relevé du banc)
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const aire = (a, b) => Math.max(0, Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// une zone centrée { x, y, l, h } en coin haut gauche
const coin = z => ({ x: z.x - z.l / 2, y: z.y - z.h / 2, l: z.l, h: z.h });

// Les dix trames du banc d'un lieu : `[{ tic, vue, actives }]`, la partie du Scripté à la graine 2, une trame lue toutes
// les secondes (10 tics) pour suivre les premières apparitions (creerEmergences du J2) ; gardées : cinq au fil de la partie
// (10, 30, 50, 70 et 90 % de sa durée), deux secondes après chacune des quatre premières apparitions, une seconde après la
// première annonce de l'observateur. `actives` : les puces de cette trame (au temps de la trame, en secondes).
const TRAMES = new Map();
function tramesDuBanc(nom) {
  if (TRAMES.has(nom)) return TRAMES.get(nom);
  // Éveil est de l'acte I : ses puces sont celles du J1 (principal.js : creerEmergences({ j2: J2 && rangJ2 > 0 }))
  const lecteur = creerLecteur(), emergences = creerEmergences({ j2: nom !== 'eveil' }), ressenti = creerRessenti(), gardees = [], reserve = [];
  let duree, P = null;
  // (S1 § 0.4 : les trames du banc sont celles des lieux sans les données S1, sous lesquelles leurs journaux ont été enregistrés ;
  // ancienne forme : les lieux livrés tels quels)
  if (nom === 'eveil') duree = jouerScripte('eveil', { graine: 2, source: sansS1(lire('../src/logique/lieux/eveil.json')), duree: lire('../src/logique/lieux/eveil.json').fin }).ticGagne + 1;
  else { const J = lire(`./donnees/j2-${nom}-g2.json`); duree = J.duree; P = creerPartie(sansS1(lire(`../src/logique/lieux/${nom}.json`)), { graine: 2, journal: J.journal }); }
  const fixes = new Set([0.1, 0.3, 0.5, 0.7, 0.9].map(f => 10 * Math.round(f * duree / 10)));
  const voulus = new Set(fixes);
  // le complément, si le lieu n'a pas quatre apparitions et une annonce (Éveil n'a pas d'observateur) : 20, 40, 60 et
  // 80 % de la durée, puis 5 et 95 %, dans cet ordre, jusqu'à dix trames
  const complements = [0.2, 0.4, 0.6, 0.8, 0.05, 0.95].map(f => 10 * Math.round(f * duree / 10));
  let apparitions = 0, annonce = false;
  const suivre = (Pp, t) => {
    if (t % 10 !== 0) return;
    const T = prendreTrame(Pp), v = lecteur.lire(T.buffer.slice(0));
    rendreTrame(Pp, T.buffer);
    const temps = t / 10;
    emergences.trame(v, temps); ressenti.trame(v);
    const n = emergences.planche().length;
    while (apparitions < n) { if (apparitions < 4) voulus.add(t + 20); apparitions++; }
    if (!annonce && observateurDe(v).n > 0) { annonce = true; voulus.add(t + 10); }
    const garder = () => ({ tic: t, vue: v, actives: emergences.actives(v, temps, null).map(a => ({ ...a })), ressenti: structuredClone(ressenti.modele) });
    if (voulus.has(t) && gardees.length < 10) gardees.push(garder());
    else if (complements.includes(t)) reserve.push(garder());
  };
  if (P === null) jouerScripte('eveil', { graine: 2, duree, suivre: (Pp, ev, t) => suivre(Pp, t + 1) });
  else for (let t = 1; t < duree; t++) { if (avancerPartie(P, 1) === 0) break; suivre(P, t); }
  for (const c of complements) { if (gardees.length >= 10) break; const r = reserve.find(x => x.tic === c); if (r) gardees.push(r); }
  gardees.sort((a, b) => a.tic - b.tic);
  TRAMES.set(nom, gardees);
  return gardees;
}

// ce qu'une image pose sur la toile et dans le DOM, sous la grammaire u1 (comme principal.js) : la scène, les étiquettes
// fortes que les puces évitent, le modèle du HUD (les puces et la bulle), puis les chiffres de la lentille qui cèdent aux
// puces ; rend `{ s, m, R }`, R les rectangles de la toile par priorité (rectanglesToile)
// (lot S1-1d) `ressenti` : le modèle de ressenti.js de cette trame ; la toile est alors faite par dessiner() même, comme la page
// (toile sans contexte), les étiquettes du ressenti posées entre la scène et les puces
function image(v, actives, L, H, lentille, ressenti = null) {
  const d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(v, L, H), etat = { lentille };
  const eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  if (ressenti !== null) {
    let m = null;
    const avantTrace = s => { m = modeleHud({ vue: v, etat, camera, disposition: d, emergences: actives, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []) }, {}); return m.emergences; };
    const s = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 })
      .dessiner(v, etat, camera, { largeur: L, hauteur: H, emergences: actives, u1: true, echelle: d.e, eviter, avantTrace, ressenti });
    return { s, m, R: rectanglesToile(s, m.emergences, []) };
  }
  const s = scene(v, etat, camera, { emergences: actives, u1: true, echelle: d.e, eviter });
  const m = modeleHud({ vue: v, etat, camera, disposition: d, emergences: actives, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []) }, {});
  cederAuxPuces(s, m.emergences);
  return { s, m, R: rectanglesToile(s, m.emergences, []) };
}

test('U1-12 : l\'ordre de priorité de la toile — menace, objectif, cœur, Azur, puces, chiffres de la lentille ; le pas de 18 px', () => {
  // (refondu au lot S1-1d : les étiquettes du ressenti, SPEC S1 § 3.3 ; forme d'avant : « ['menace', 'objectif', 'coeur', 'azur',
  // 'puce', 'lentille'] »)
  assert.deepEqual([...PRIORITES_TOILE], ['menace', 'objectif', 'coeur', 'azur', 'ressenti', 'puce', 'lentille']);
  assert.equal(PAS_EVITER, 18);
});

test('U1-12 : sur dix trames du banc par lieu (823 × 707, Le détour aussi en 1400 × 966), sans lentille et sous Flux, aucun rectangle d\'étiquette de priorité plus faible ne coupe un plus fort', () => {
  const vus = Object.fromEntries(PRIORITES_TOILE.map(p => [p, 0]));
  const fautes = [];
  for (const nom of LIEUX) {
    const T = tramesDuBanc(nom);
    assert.equal(T.length, 10, `${nom} : dix trames (${T.map(t => t.tic).join(', ')})`);
    for (const [L, H] of nom === 'detour' ? [[823, 707], [1400, 966]] : [[823, 707]]) {
      for (const { tic, vue, actives, ressenti } of T) {
        for (const lentille of [0, 1]) {
          const { R } = image(vue, actives, L, H, lentille, ressenti);
          for (const r of R) { assert.ok(PRIORITES_TOILE.includes(r.priorite), r.priorite); vus[r.priorite]++; }
          for (let a = 0; a < R.length; a++) for (let b = 0; b < R.length; b++) {
            const pa = PRIORITES_TOILE.indexOf(R[a].priorite), pb = PRIORITES_TOILE.indexOf(R[b].priorite);
            if (pa < pb && coupe(R[a], R[b])) fautes.push(`${nom} ${L}×${H} tic ${tic} lentille ${lentille} : ${R[b].priorite} « ${R[b].texte ?? ''} » (${Math.round(R[b].x)}, ${Math.round(R[b].y)}, ${Math.round(R[b].l)} × ${Math.round(R[b].h)}) coupe ${R[a].priorite} « ${R[a].texte ?? ''} » (${Math.round(R[a].x)}, ${Math.round(R[a].y)}, ${Math.round(R[a].l)} × ${Math.round(R[a].h)})`);
          }
        }
      }
    }
  }
  assert.deepEqual(fautes, []);
  // l'essai n'est pas vide : chaque rang a paru sur ces trames (lot S1-1d : « ressenti » compris)
  for (const p of PRIORITES_TOILE) assert.ok(vus[p] > 0, `${p} : ${vus[p]} rectangles`);
});

test('U1-12 : une étiquette plus faible qui coupe une plus forte se déplace de 18 px vers l\'extérieur, puis se cache (le Revenu sous le cœur, dans le cercle du scalpel)', () => {
  // Le détour, banc : la première annonce du scalpel ; le Revenu « + 28 S repu » écrit sous le cœur tombe dans son cercle
  // (audit M1, detour-23) ; sous Flux, les chiffres qui coupent la menace sont déplacés ou cachés, jamais posés dessus
  const T = tramesDuBanc('detour');
  let vu = 0;
  for (const { vue, actives } of T) {
    const { s } = image(vue, actives, 823, 707, 1);
    if (!s.menaces || s.menaces.length === 0 || !s.etiquettes) continue;
    vu++;
    const Z = zonesMenace(s, []).map(coin);
    for (const e of s.etiquettes.posees) for (const z of Z) assert.ok(!coupe(coin(e), z), `« ${e.texte} » posé sur la menace`);
  }
  assert.ok(vu > 0, 'au moins une trame du banc du Détour sous une menace');
});

test('U1-12 : la carte de lecture se pose du côté du disque opposé à la menace, sans la couvrir ; sans menace, à sa place d\'avant', () => {
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const T = tramesDuBanc('detour'), t = T.find(x => zonesMenace(image(x.vue, [], L, H, 0).s, []).length > 0);
    assert.ok(t, 'une trame du banc du Détour sous une menace');
    const v = t.vue, d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(v, L, H);
    const zones = zonesMenace(image(v, [], L, H, 0).s, []), Z = zones.map(coin), mz = zones[0];
    // (corrigé avant son code : la première forme ne comptait que les doigts à plus de 160 + LOUPE_RAYON px de la menace
    // en x avec la place d'une carte du côté opposé ; en 823 × 707 la menace du Détour est au milieu du disque, aucun
    // doigt n'y répondait, « 0 points essayés ». Le côté opposé est exigé là où il tient, l'absence de chevauchement
    // partout.)
    let essayes = 0, opposes = 0;
    for (let gx = 0.1; gx < 0.95; gx += 0.08) for (let gy = 0.15; gy < 0.9; gy += 0.08) {
      const px = gx * L, py = gy * H;
      // le doigt sur la menace ou à moins d'une loupe d'elle : pas de place sans la couvrir de la loupe
      if (Z.some(z => px > z.x - LOUPE_RAYON && px < z.x + z.l + LOUPE_RAYON && py > z.y - LOUPE_RAYON && py < z.y + z.h + LOUPE_RAYON)) continue;
      const c = carteDe(v, { x: px, y: py, doigt: true }, camera, d, zones);
      if (c === null) continue;
      essayes++;
      for (const z of Z) assert.ok(!coupe({ x: c.x, y: c.y, l: c.l, h: c.h }, z), `${L}×${H} doigt (${Math.round(px)}, ${Math.round(py)}) : la carte (${Math.round(c.x)}, ${Math.round(c.y)}) couvre la menace`);
      const gauche = mz.x > px, place = gauche ? px - LOUPE_RAYON - 8 - 240 >= 0 : px + LOUPE_RAYON + 8 + 240 <= L;
      if (!place) continue;
      opposes++;
      const cx = c.x + c.l / 2;
      assert.ok(gauche ? cx < px : cx > px, `${L}×${H} doigt (${Math.round(px)}, ${Math.round(py)}), menace à x ${Math.round(mz.x)} : carte à x ${Math.round(c.x)}`);
    }
    assert.ok(essayes >= 10, `${essayes} points essayés`);
    if (L === 1400) assert.ok(opposes >= 5, `${opposes} doigts avec la place du côté opposé`);
    // sans menace : la carte à droite de la loupe, comme avant
    // (corrigé avant son code : le point (200, 400) de la première forme tombe hors du disque en 1400 × 966 ; c'est le
    // premier point du disque à gauche du centre, à mi-hauteur)
    let x0 = 0;
    while (x0 < L / 2 && carteDe(v, { x: x0, y: H / 2, doigt: true }, camera, d) === null) x0 += 10;
    const sans = carteDe(v, { x: x0, y: H / 2, doigt: true }, camera, d, []), avant = carteDe(v, { x: x0, y: H / 2, doigt: true }, camera, d);
    assert.deepEqual([sans.x, sans.y], [avant.x, avant.y]);
    assert.ok(sans.x > x0);
  }
});

test('U1-12 : le panneau Pouls ne se pose pas sur la cible de la lampe (La lampe, banc, la lampe allumée) ; sans menace, à la place de la feuille', () => {
  const notions = [...new Set([...lire('../src/logique/lieux/lampe.json').notions, ...lire('../src/logique/lieux/lampe.json').aides])];
  const T = tramesDuBanc('lampe');
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    let vu = 0;
    for (const { tic, vue } of T) {
      const d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(vue, L, H), etat = { feuille: { genre: 'pouls' } };
      const s = scene(vue, etat, camera, { u1: true, echelle: d.e }), zones = zonesMenace(s, []);
      const m = modeleHud({ vue, etat, camera, disposition: d, etiquettes: etiquettesScene(s, []), menaces: zones, notions }, {});
      assert.ok(m.pouls && m.pouls.rangees.length > 0, `${tic} : le panneau Pouls`);
      const p = m.pouls.place;
      assert.ok(p, 'la place du panneau');
      if (zones.length === 0) { assert.deepEqual(p, d.places.feuille, `${L}×${H} tic ${tic} : sans menace, la feuille`); continue; }
      vu++;
      for (const z of zones.map(coin)) assert.ok(!coupe(p, z), `${L}×${H} tic ${tic} : le panneau (${p.x}, ${p.y}, ${p.l} × ${p.h}) sur la menace (${Math.round(z.x)}, ${Math.round(z.y)}, ${Math.round(z.l)} × ${Math.round(z.h)})`);
      // il ne couvre ni l'objectif, ni la menace, ni l'Économie ; ses crans tiennent dedans, d'au moins 48 px
      for (const k of ['objectif', 'menace', 'economie']) assert.ok(!coupe(p, d.places[k]), `${L}×${H} tic ${tic} : le panneau sur ${k}`);
      for (const c of cransPouls(d, m.pouls.rangees.map(r => r.parametre), p)) {
        assert.ok(c.y >= p.y && c.y + c.h <= p.y + p.h && c.h >= 48, `cran ${c.parametre} ${c.valeur} (${c.y}, ${c.h}) hors de (${p.y}, ${p.h})`);
      }
    }
    assert.ok(vu > 0, `${L}×${H} : au moins une trame sous la lampe`);
  }
});

// ---------------------------------------------------------------- corrections après la contre-épreuve d'u1d (m1, m2)
// (contre-u1d.md, m1) L'en-tête nomme « le pas de 18 px vers l'intérieur » et « une puce posée sur une étiquette plus forte
// faute de place libre » parmi les mutations qui doivent faire échouer ces essais ; elles survivaient (N2, N5) : les
// essais ci-dessus ne regardent que l'absence de recouvrement, que cacher suffit à donner. (m2) Ni l'ordre entre le cœur
// et Azur (O1 : Azur posée avant le cœur), ni l'état gardé d'une image à l'autre (E1, E2 : la remise à zéro de `cachee`
// ôtée de l'objectif ou d'Azur) n'étaient éprouvés : chaque essai appelait scene() sans sortie, donc avec un travail neuf,
// alors que creerLentilles garde la même sortie d'une image à l'autre.
import { pucesEcran } from '../src/interface/hud.js';
import { cellule } from '../src/interface/camera.js';
import { celluleAzur } from '../src/interface/vue-ecran.js';
import * as F from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

// deux étiquettes centrées qui se coupent de plus de 1 px dans chaque sens (coupeCentres de lentilles.js)
const coupeC = (o, q) => coupe(coin(o), coin(q));

test('U1d, m1 (N2) : une étiquette de la lentille qui coupe une plus forte s\'en écarte d\'un pas, vers l\'extérieur (sur l\'axe où les centres s\'éloignent le plus) ; trames du banc, sous Flux', () => {
  let deplaces = 0;
  const fautes = [];
  for (const nom of ['detour', 'contact', 'lampe']) {
    for (const [L, H] of nom === 'detour' ? [[823, 707], [1400, 966]] : [[823, 707]]) {
      for (const { tic, vue } of tramesDuBanc(nom)) {
        const d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(vue, L, H), etat = { lentille: 1 };
        const eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
        const s = scene(vue, etat, camera, { u1: true, echelle: d.e, eviter });
        // les mêmes chiffres avant l'ordre de priorité : la scène hors de u1 (etiquettesFlux ne dépend que de la caméra)
        const s0 = scene(vue, etat, cameraDe(vue, L, H), { u1: false, echelle: d.e, eviter });
        if (!s.etiquettes || !s0.etiquettes) continue;
        const pas = s.pas, F0 = s.fortes.slice(0, s.nFortes), avant = s0.etiquettes.posees.map(e => ({ texte: e.texte, x: e.x, y: e.y, l: e.l, h: e.h, pris: false }));
        // chaque chiffre posé sous u1 : à sa place d'avant, ou à un pas d'elle ; les déplacés d'abord par leur place d'avant
        for (const e of s.etiquettes.posees) {
          const meme = avant.find(a => !a.pris && a.texte === e.texte && a.x === e.x && a.y === e.y);
          if (meme) { meme.pris = true; continue; }
          const a = avant.find(q => !q.pris && q.texte === e.texte && Math.abs(Math.abs(q.x - e.x) + Math.abs(q.y - e.y) - pas) < 1e-9 && (q.x === e.x || q.y === e.y));
          if (!a) { fautes.push(`${nom} ${L}×${H} tic ${tic} : « ${e.texte} » en (${e.x}, ${e.y}) n'est ni à sa place d'avant ni à un pas d'elle`); continue; }
          a.pris = true; deplaces++;
          // la plus forte qu'il coupait à sa place d'avant (la première, dans l'ordre où l'écart les lit)
          const f = F0.find(q => coupeC(a, q));
          if (!f) { fautes.push(`${nom} tic ${tic} : « ${e.texte} » déplacé sans couper une plus forte`); continue; }
          const dx = a.x - f.x, dy = a.y - f.y;
          const attendu = Math.abs(dy) >= Math.abs(dx) ? [a.x, a.y + (dy >= 0 ? pas : -pas)] : [a.x + (dx >= 0 ? pas : -pas), a.y];
          if (e.x !== attendu[0] || e.y !== attendu[1]) fautes.push(`${nom} ${L}×${H} tic ${tic} : « ${e.texte} » de (${a.x}, ${a.y}) à (${e.x}, ${e.y}) ; vers l'extérieur de (${Math.round(f.x)}, ${Math.round(f.y)}) : (${attendu.join(', ')})`);
        }
      }
    }
  }
  assert.deepEqual(fautes, []);
  assert.ok(deplaces >= 5, `${deplaces} chiffres déplacés d'un pas sur ces trames`);
});

test('U1d, m1 (N5) : une puce dont aucune place n\'évite une étiquette plus forte se cache ; hors de u1 (aucune forte), la règle d\'avant la pose', () => {
  const { vue } = tramesDuBanc('detour')[0], camera = cameraDe(vue, 823, 707);
  const x = Math.round(vue.W / 2), y = Math.round(vue.H / 2), p = versEcran(camera, x + 0.5, y + 0.5);
  const actives = [{ numero: 1, t: 0, rang: 0, nom: 'Tronc', x, y }];
  // une étiquette forte de 400 × 400 px centrée sur la pointe de la puce : ses quatre places la coupent
  const etiquettes = [{ texte: 'menace', x: p.x, y: p.y, l: 400, h: 400 }];
  etiquettes.fortes = 1;
  assert.deepEqual(pucesEcran(vue, actives, camera, etiquettes, []), [], 'sans place hors de la forte, la puce se cache');
  // la même étiquette, non forte (hors de u1) : la puce est posée là où elle couvre le moins (la règle d'avant)
  const faibles = [{ texte: 'chiffre', x: p.x, y: p.y, l: 400, h: 400 }];
  faibles.fortes = 0;
  assert.equal(pucesEcran(vue, actives, camera, faibles, []).length, 1, 'hors de u1, la puce reste posée');
  // une forte petite, sur la seule place « dessus » : la puce prend une autre place, qui ne la coupe pas
  const petite = [{ texte: 'objectif', x: p.x, y: p.y - 6 - 24, l: 120, h: 48 }];
  petite.fortes = 1;
  const [pu] = pucesEcran(vue, actives, camera, petite, []);
  assert.ok(pu && pu.place !== 'dessus', `la puce ailleurs (${pu && pu.place})`);
  assert.ok(!coupe(pu.boite, coin(petite[0])), 'sans couper la forte');
});

// une trame du banc du Détour où le cœur est affamé (son étiquette « Cœur affamé → flocon » montrée) et sans menace
function trameAffamee() {
  for (const t of tramesDuBanc('detour')) {
    const s = scene(t.vue, {}, cameraDe(t.vue, 823, 707), { u1: true });
    if (s.fleche && s.fleche.texte !== '' && s.menaces.length === 0) return t.vue;
  }
  return null;
}
// une copie de la vue (ses tableaux copiés) où Azur a une cellule révélée en (x, y) : sa ligne du champ 23 posée, comme à la
// première trame qui la voit (l'organisme 2, la deuxième ligne ; azur-u1.test.mjs)
function avecAzur(v, x, y) {
  const w = {};
  for (const k of Object.keys(v)) w[k] = ArrayBuffer.isView(v[k]) ? v[k].slice() : v[k];
  const b = F.SO_LARGEUR;
  w.souches[b + F.SO_NUMERO] = 2; w.souches[b + F.SO_SOUCHE] = F.SOUCHE_AZUR;
  w.proprio[y * w.W + x] = 2;
  return w;
}

test('U1d, m2 (O1) : quand l\'étiquette d\'Azur coupe celle du cœur, c\'est Azur qui cède ; l\'étiquette du cœur reste à sa place', () => {
  const v = trameAffamee();
  assert.ok(v, 'une trame du banc du Détour au cœur affamé, sans menace');
  const camera = cameraDe(v, 823, 707), seul = scene(v, {}, camera, { u1: true }), f0 = { x: seul.fleche.x, y: seul.fleche.y, l: seul.fleche.l, h: seul.fleche.h };
  // la cellule d'Azur dont l'étiquette (à droite de l'anneau, centrée sur sa hauteur) tombe sur celle du cœur
  let essai = null;
  for (let y = 0; y < v.H && !essai; y++) for (let x = 0; x < v.W && !essai; x++) {
    if (v.proprio[y * v.W + x] !== F.PROPRIO_LIBRE) continue;
    const w = avecAzur(v, x, y);
    if (celluleAzur(w) !== y * v.W + x) continue;
    // la place d'avant de son étiquette, calculée comme anneauAzurDans (à droite de l'anneau, à e = 1)
    const p = versEcran(camera, x + 0.5, y + 0.5), A = scene(w, {}, cameraDe(v, 823, 707), { u1: true }).azur;
    if (!A) continue;
    const ex = Math.round(p.x + A.r + 8 + A.etiquette.l / 2), ey = Math.round(p.y);
    if (Math.abs(ex - f0.x) < 6 && Math.abs(ey - f0.y) < 4) essai = { x, y, w };
  }
  assert.ok(essai, 'une cellule d\'Azur dont l\'étiquette tombe sur celle du cœur');
  const s = scene(essai.w, {}, cameraDe(v, 823, 707), { u1: true });
  assert.ok(s.fleche && s.fleche.texte !== '', 'l\'étiquette du cœur est montrée');
  assert.deepEqual([s.fleche.x, s.fleche.y], [f0.x, f0.y], 'l\'étiquette du cœur n\'a pas bougé');
  assert.ok(s.azur.etiquette.cachee || !coupeC(s.azur.etiquette, s.fleche), 'Azur s\'est écartée ou cachée');
  const R = rectanglesToile(s, []);
  assert.ok(R.some(r => r.priorite === 'coeur'), 'le cœur dans les rectangles de la toile');
});

test('U1d, m2 (E1, E2) : une scène gardée d\'une image à l\'autre (comme creerLentilles) rend ce que rend une scène neuve : une étiquette cachée à une trame (objectif, Azur) revient à la suivante', () => {
  // la trame du banc du Détour sous la menace du scalpel
  const T = tramesDuBanc('detour'), t = T.find(x => scene(x.vue, {}, cameraDe(x.vue, 823, 707), { u1: true }).menaces.length > 0);
  assert.ok(t, 'une trame sous une menace');
  const v = t.vue, camera = cameraDe(v, 823, 707);
  const s1 = scene(v, {}, camera, { u1: true }), Z = s1.menaces[0].zone, o = s1.objectif;
  assert.ok(o && !o.etiquette.cachee, 'l\'étiquette de l\'objectif montrée sur la trame telle quelle');
  // A : la menace posée sur l'étiquette de l'objectif (la cellule de sa cible sous le centre de l'étiquette) ; Azur révélée
  // sous la même menace ; B : la trame telle quelle, Azur loin de tout
  // (cible : la cellule sous un point de l'écran, comme cellule() de camera.js)
  const A = avecAzur(v, 0, 0), cible = (x, y) => cellule(camera, x, y);
  for (let r = 0; r < F.AN_LIGNES; r++) {
    const b = r * F.AN_LARGEUR;
    if (A.annonces[b + F.AN_GENRE] === F.GENRES_ANNONCE.prelevement && A.annonces[b + F.AN_ETAT] === 0) A.annonces[b + F.AN_C0] = cible(o.etiquette.x, o.etiquette.y);
  }
  A.proprio[0] = F.PROPRIO_LIBRE;
  const sa = scene(A, {}, cameraDe(v, 823, 707), { u1: true });
  // Azur dans la menace : la cellule sous un point à 30 px à gauche du centre de sa zone
  const za = sa.menaces[0].zone, ia = cible(za.x - 30, za.y);
  A.proprio[ia] = 2;
  const sA = scene(A, {}, cameraDe(v, 823, 707), { u1: true });
  assert.ok(sA.objectif.etiquette.cachee, 'A : l\'étiquette de l\'objectif cachée par la menace');
  assert.ok(sA.azur && sA.azur.etiquette.cachee, 'A : l\'étiquette d\'Azur cachée par la menace');
  const B = avecAzur(v, 0, 0);
  B.proprio[0] = F.PROPRIO_LIBRE;
  let ib = -1;
  for (let i = 0; i < B.N && ib < 0; i++) {
    if (B.proprio[i] !== F.PROPRIO_LIBRE) continue;
    const q = versEcran(camera, (i % v.W) + 0.5, Math.floor(i / v.W) + 0.5);
    if (Math.hypot(q.x - Z.x, q.y - Z.y) > 250 && Math.hypot(q.x - o.x, q.y - o.y) > 150 && q.x > 150 && q.x < 600 && q.y > 150 && q.y < 550) ib = i;
  }
  B.proprio[ib] = 2;
  const neuve = scene(B, {}, cameraDe(v, 823, 707), { u1: true });
  assert.ok(!neuve.objectif.etiquette.cachee && neuve.azur && !neuve.azur.etiquette.cachee, 'B (scène neuve) : objectif et Azur montrés');
  // la même suite A puis B dans une scène gardée
  const sortie = {};
  scene(A, {}, cameraDe(v, 823, 707), { u1: true, sortie });
  const gardee = scene(B, {}, cameraDe(v, 823, 707), { u1: true, sortie });
  assert.equal(gardee.objectif.etiquette.cachee, false, 'B (scène gardée) : l\'objectif revient');
  assert.equal(gardee.azur.etiquette.cachee, false, 'B (scène gardée) : Azur revient');
  assert.deepEqual(rectanglesToile(gardee, []), rectanglesToile(neuve, []), 'B : la scène gardée rend les rectangles de la scène neuve');
});
