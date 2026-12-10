// L'écran du J2 sur la page (cahier du jalon 2, § 5.1, § 5.3, § 5.6, § 5.7 ; lot C2, contre-épreuve du lot C2, captures
// c2-3, c2-5, c2-7, c2-8, c2-10 et c2-12) : ce qui s'écrit l'un sur l'autre ou se coupe, lu sous Node sur le document
// factice (tests/aides/dom.mjs) et sur les places de hud.js. La taille d'un texte s'estime par largeurTexte (lentilles.js :
// 8 px par caractère, plus que la police de 14 px n'en prend), et une ligne de texte prend 17 px (line-height du HUD).
//   - § 5.1 : le marqueur de menace (90 × 40 px, à gauche) et « Cœur repu » / Délié (90 × 40 px, à sa droite) ne se
//     recouvrent pas, au paysage comme au portrait, une fois la page disposée (hud puis écran du J2) ;
//   - § 5.3 : chaque cran du panneau Pouls tient son texte (aperçu compris) dans sa case, et les cases dans la feuille ;
//   - § 6.3 : [Confirmer] du fantôme est une cible de doigt de 48 px au moins, comme les actions des feuilles ;
//   - § 5.6 : aucune carte de la pioche ne passe sous [Prendre] ;
//   - § 5.7 : au portrait, la ligne du carnet ne passe pas sous les boutons quand une feuille est ouverte, et chaque ligne
//     de l'acte I y tient.
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SEUIL_SANS_PANNEAU, SEUIL_AVEC_PANNEAU } from '../tools/balayage-allocations.mjs';
import assert from 'node:assert/strict';
import { creerDocument } from './aides/dom.mjs';
import { creerHud, disposition, cransPouls, cartesPioche, STYLE, placeCarnet, PUCE_TOUCHER } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { largeurTexte } from '../src/interface/lentilles.js';
import { apercuCran, apercuCuriosite, apercuGarde, LIGNES_ACTE_I, texteLigne, OBJECTIFS_ABREGES } from '../src/interface/textes/acte1.js';

const FORMES = [['paysage', 823, 707], ['portrait', 369, 905]];
const LIGNE = 17, PREND = 48 + 2 * 8;   // la hauteur d'une ligne ; la zone de [Prendre] (48 px et ses marges)
const lignes = (t, l) => Math.ceil(largeurTexte(t) / Math.max(1, l));
const rectDe = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });
const recouvre = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
function cherche(e, role) { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; }

function page(L, H) {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  // comme principal.js : le HUD, puis l'écran du J2
  hud.disposer(L, H);
  const d = ecran.disposer(L, H);
  return { document, hud, ecran, d };
}

test('§ 5.1 : le marqueur de menace et « Cœur repu » / Délié ne se recouvrent pas une fois la page disposée (c2-3, c2-8)', () => {
  for (const [forme, L, H] of FORMES) {
    const { hud, d } = page(L, H);
    const menace = rectDe(cherche(hud.racine, 'menace')), alterne = rectDe(cherche(hud.racine, 'alterne'));
    assert.deepEqual(alterne, d.places.alterne, `${forme} : « Cœur repu » à sa place du J2`);
    assert.ok(!recouvre(menace, alterne), `${forme} : menace ${JSON.stringify(menace)} et alterne ${JSON.stringify(alterne)}`);
  }
});

test('§ 5.3 : chaque cran du panneau Pouls tient son texte dans sa case, et les cases dans la feuille (c2-7)', () => {
  // les aperçus les plus longs qu'une partie écrit (Curiosité : « 12 exploratrices » ; écarts à deux chiffres)
  const textes = { cran: k => apercuCran(k, 17.9, 3.1), curiosite: k => apercuCuriosite(k, 12.6, 12), garde: k => apercuGarde(k, 10.4) };
  // la ligne et la marge verticale des crans, lues dans la feuille de style : une ligne d'au moins 16 px pour la police de
  // 14 px (rien de coupé en hauteur)
  const regle = /\.hud \.cran \{([^}]*)\}/.exec(STYLE)?.[1] ?? '';
  const ligne = Number(/line-height:\s*(\d+)px/.exec(regle)?.[1]), marge = Number(/padding:\s*(\d+)px/.exec(regle)?.[1]);
  assert.ok(ligne >= 16 && Number.isFinite(marge), `crans : line-height ${ligne}, padding ${marge}`);
  for (const [forme, L, H] of FORMES) {
    const d = disposition(L, H, { j2: true }), f = d.places.feuille;
    for (const c of cransPouls(d, ['cran', 'curiosite', 'garde'])) {
      const t = textes[c.parametre](c.valeur), n = lignes(t, c.l - 16);
      assert.ok(n * ligne + 2 * marge <= c.h, `${forme} : « ${t} » en ${n} lignes dans ${c.l} × ${c.h} px`);
      assert.ok(c.y >= f.y && c.y + c.h <= f.y + f.h, `${forme} : cran dans la feuille (${c.y + c.h} ≤ ${f.y + f.h})`);
    }
  }
});

test('§ 6.3 : [Confirmer] du fantôme est une cible de doigt de 48 px au moins (c2-12 : 69 × 19 px)', () => {
  const regle = /\.hud \.fantome-j2 \.action \{[^}]*min-height:\s*(\d+)px/.exec(STYLE);
  assert.ok(regle && Number(regle[1]) >= PUCE_TOUCHER, `min-height de [Confirmer] : ${regle && regle[1]}`);
  for (const [forme, L, H] of FORMES) {
    const { hud } = page(L, H), boite = cherche(hud.racine, 'fantome');
    assert.ok(rectDe(boite).h >= PUCE_TOUCHER, `${forme} : boîte du fantôme de ${rectDe(boite).h} px`);
    assert.doesNotMatch(boite.style.cssText ?? '', /padding:\s*[1-9]\d*px\s/, `${forme} : pas de marge verticale qui rognerait le bouton`);
  }
});

test('§ 6.3, § 5.7 : au portrait, la boîte du fantôme tient son addition sur deux lignes au plus, sous les boutons (c2-5)', () => {
  const t = '+ 22 − 15 − 5 − 3 = − 1 · 10 meurent · 63 tombent', [, L, H] = FORMES[1];
  const { hud, d } = page(L, H), boite = rectDe(cherche(hud.racine, 'fantome'));
  assert.ok(lignes(t, boite.l - 96 - 30) * LIGNE <= boite.h, `addition en ${lignes(t, boite.l - 126)} lignes dans ${boite.l} × ${boite.h}`);
  for (const b of ['lentille', 'pouls', 'lame', 'temps']) assert.ok(!recouvre(boite, d.places[b]), `boîte et ${b}`);
});

test('§ 5.6 : aucune carte de la pioche ne passe sous [Prendre] (c2-10), à tout défilement', () => {
  for (const [forme, L, H] of FORMES) {
    const d = disposition(L, H, { j2: true });
    for (let dec = 0; dec <= 900; dec += 25) {
      for (const c of cartesPioche(d, 5, dec)) assert.ok(c.y + c.h <= H - PREND, `${forme}, défilement ${dec} : carte ${c.k} jusqu'à ${c.y + c.h} (> ${H - PREND})`);
    }
    assert.ok(cartesPioche(d, 5, 0).length >= 2, `${forme} : des cartes visibles sans défilement`);
  }
});

test('§ 5.7 : au portrait, la ligne du carnet reste au bas du disque quand une feuille est ouverte, et chaque ligne de l\'acte I y tient (c2-7)', () => {
  const [, L, H] = FORMES[1], d = disposition(L, H, { j2: true }), q = { x: 0, y: 0, l: 0, h: 0 };
  for (const etat of [{ feuille: null, question: null }, { feuille: { genre: 'epingle' }, question: null }]) {
    placeCarnet(d, etat, q);
    for (const b of ['lentille', 'pouls', 'lame', 'moins', 'plus', 'temps']) assert.ok(!recouvre(q, d.places[b]), `feuille ${!!etat.feuille} : carnet ${JSON.stringify(q)} et ${b}`);
    assert.ok(q.y + q.h <= d.disque.cy + d.disque.rayon, 'sur le disque');
  }
  for (const l of LIGNES_ACTE_I) {
    let t; try { t = String(texteLigne(l, {})); } catch { continue; }
    assert.ok(lignes(t, q.l) * 18 <= q.h, `« ${t.slice(0, 40)}… » en ${lignes(t, q.l)} lignes dans ${q.l} × ${q.h}`);
  }
  // au paysage, la feuille est sur le disque : la ligne monte au-dessus de la rangée de puces, comme au J1
  const p = disposition(823, 707, { j2: true });
  placeCarnet(p, { feuille: { genre: 'epingle' }, question: null }, q);
  assert.ok(q.y + q.h <= p.places.puces.y, 'paysage : au-dessus des puces');
});

// Contre-épreuve du lot C2 (mineur) : chaque redessin de l'écran du J2 allouait (clés faites par map/join et JSON.stringify,
// fermetures refaites à chaque dessin). Mesuré dans un processus à part (tests/aides/allocations-ecran-j2.mjs), après
// chauffe, avec les seuils de l'arbitrage du 08/12 (tools/balayage-allocations.mjs) : 96 octets par redessin sans panneau,
// 256 avec une feuille, le panneau Pouls ou la pioche, et aucun ramassage.
test('contre-épreuve C2 : un redessin de l\'écran du J2 n\'alloue presque rien (marqueur, feuille, Pouls, pioche)', () => {
  const aide = fileURLToPath(new URL('./aides/allocations-ecran-j2.mjs', import.meta.url));
  for (const variante of ['aucun', 'decisions', 'pouls', 'pioche']) {
    const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', '--min-semi-space-size=64', aide, variante, '2000'],
      { encoding: 'utf8', timeout: 120000 });
    assert.equal(r.status, 0, r.stderr);
    const m = JSON.parse(r.stdout.trim().split('\n').pop());
    const seuil = variante === 'aucun' ? SEUIL_SANS_PANNEAU : SEUIL_AVEC_PANNEAU;
    assert.ok(m.parRedessin <= seuil, `${variante} : ${m.parRedessin} octets par redessin (seuil ${seuil})`);
    assert.equal(m.ramassages, 0, `${variante} : ${m.ramassages} ramassages`);
  }
});

// § 5.1 : « Haut droite, étage 2 : objectif abrégé du lieu (§ 4), 40 caractères au plus, sur deux lignes ». Les captures
// c2-3, c2-4 et c2-12 du second passage coupaient « Flocon riche relié après 2 prélèvements » et « Azur : épargnée ou
// plus de cellule » au bord droit (une ligne sans retour, 180 px). L'objectif du J2 va à la ligne (deux lignes au plus,
// mot à mot, à 8 px par caractère), son temps restant dessous, et sa carte reste dans l'écran sans couvrir ses voisines.
test('§ 5.1 : l\'objectif abrégé de chaque lieu du J2 tient dans sa carte, temps restant compris (c2-3, c2-4, c2-12)', () => {
  const regle = /\.hud \.objectif-j2 \.ligne:first-child \{([^}]*)\}/.exec(STYLE)?.[1] ?? '';
  assert.match(regle, /white-space:\s*normal/, 'la première ligne de l\'objectif du J2 va à la ligne');
  const mots = (t, l) => {   // le nombre de lignes d'un retour mot à mot (chaque ligne mesurée entière par largeurTexte)
    let n = 1, ligne = '';
    for (const m of t.split(' ')) { const e = ligne ? `${ligne} ${m}` : m; if (!ligne || largeurTexte(e) <= l) ligne = e; else { n++; ligne = m; } }
    return n;
  };
  // la marge horizontale de la carte, lue dans la feuille de style (la règle du J2 si elle en donne une, sinon celle de l'étage)
  const marge = r => Number(/padding:\s*\d+px\s+(\d+)px/.exec(r)?.[1]);
  const mh = marge(/\.hud \.objectif-j2 \{([^}]*)\}/.exec(STYLE)?.[1] ?? '') || marge(/\.hud \.etage2 \{([^}]*)\}/.exec(STYLE)?.[1] ?? '');
  assert.ok(Number.isFinite(mh), 'la marge de la carte d\'objectif');
  for (const [forme, L, H] of FORMES) {
    const { hud, d } = page(L, H);
    const e = cherche(hud.racine, 'objectif'), r = rectDe(e);
    assert.match(e.className, /\bobjectif-j2\b/, `${forme} : la carte porte la classe du J2`);
    assert.ok(r.x >= 0 && r.x + r.l <= L && r.y >= 0, `${forme} : dans l'écran ${JSON.stringify(r)}`);
    for (const voisine of ['tresor', 'alterne', 'menace']) {
      const v = cherche(hud.racine, voisine);
      if (v && v.style.left !== undefined && v.style.left !== '') assert.ok(!recouvre(r, rectDe(v)), `${forme} : objectif et ${voisine}`);
    }
    for (const t of Object.values(OBJECTIFS_ABREGES)) {
      const n = mots(t, r.l - 2 * mh);
      assert.ok(n <= 2, `${forme} : « ${t} » sur ${n} lignes dans ${r.l - 2 * mh} px`);
      assert.ok((n + 1) * LIGNE + 2 * 3 <= r.h, `${forme} : « ${t} » et son temps restant (${n + 1} lignes) dans ${r.h} px`);
    }
  }
});
