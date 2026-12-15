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
import { scene, etiquettesScene, zonesMenace, rectanglesToile, cederAuxPuces, PRIORITES_TOILE, PAS_EVITER } from '../src/interface/lentilles.js';
import { LOUPE_RAYON } from '../src/interface/controle.js';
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
  const lecteur = creerLecteur(), emergences = creerEmergences({ j2: nom !== 'eveil' }), gardees = [], reserve = [];
  let duree, P = null;
  if (nom === 'eveil') duree = jouerScripte('eveil', { graine: 2, duree: lire('../src/logique/lieux/eveil.json').fin }).ticGagne + 1;
  else { const J = lire(`./donnees/j2-${nom}-g2.json`); duree = J.duree; P = creerPartie(lire(`../src/logique/lieux/${nom}.json`), { graine: 2, journal: J.journal }); }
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
    emergences.trame(v, temps);
    const n = emergences.planche().length;
    while (apparitions < n) { if (apparitions < 4) voulus.add(t + 20); apparitions++; }
    if (!annonce && observateurDe(v).n > 0) { annonce = true; voulus.add(t + 10); }
    const garder = () => ({ tic: t, vue: v, actives: emergences.actives(v, temps, null).map(a => ({ ...a })) });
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
function image(v, actives, L, H, lentille) {
  const d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(v, L, H), etat = { lentille };
  const eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  const s = scene(v, etat, camera, { emergences: actives, u1: true, echelle: d.e, eviter });
  const m = modeleHud({ vue: v, etat, camera, disposition: d, emergences: actives, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []) }, {});
  cederAuxPuces(s, m.emergences);
  return { s, m, R: rectanglesToile(s, m.emergences, []) };
}

test('U1-12 : l\'ordre de priorité de la toile — menace, objectif, cœur, Azur, puces, chiffres de la lentille ; le pas de 18 px', () => {
  assert.deepEqual([...PRIORITES_TOILE], ['menace', 'objectif', 'coeur', 'azur', 'puce', 'lentille']);
  assert.equal(PAS_EVITER, 18);
});

test('U1-12 : sur dix trames du banc par lieu (823 × 707, Le détour aussi en 1400 × 966), sans lentille et sous Flux, aucun rectangle d\'étiquette de priorité plus faible ne coupe un plus fort', () => {
  const vus = Object.fromEntries(PRIORITES_TOILE.map(p => [p, 0]));
  const fautes = [];
  for (const nom of LIEUX) {
    const T = tramesDuBanc(nom);
    assert.equal(T.length, 10, `${nom} : dix trames (${T.map(t => t.tic).join(', ')})`);
    for (const [L, H] of nom === 'detour' ? [[823, 707], [1400, 966]] : [[823, 707]]) {
      for (const { tic, vue, actives } of T) {
        for (const lentille of [0, 1]) {
          const { R } = image(vue, actives, L, H, lentille);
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
  // l'essai n'est pas vide : chaque rang a paru sur ces trames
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
