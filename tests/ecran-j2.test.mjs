// L'écran du J2 sur la page (cahier du jalon 2, § 5.1, § 5.3, § 5.6, § 5.7 ; lot C2, contre-épreuve du lot C2, captures
// c2-3, c2-5, c2-7, c2-8, c2-10 et c2-12) : ce qui s'écrit l'un sur l'autre ou se coupe, lu sous Node sur le document
// factice (tests/aides/dom.mjs) et sur les places de hud.js. La taille d'un texte s'estime par largeurTexte (lentilles.js :
// 8 px par caractère, plus que la police de 14 px n'en prend), et une ligne de texte prend 17 px (line-height du HUD).
//   - § 5.1 : le marqueur de menace (90 × 40 px, à gauche) et « Cœur repu » / Délié (90 × 40 px, à sa droite) ne se
//     recouvrent pas, au paysage comme au portrait, une fois la page disposée (hud puis écran du J2) ;
//   - § 5.3 : chaque cran du panneau Pouls tient son texte (aperçu compris) dans sa case, et les cases dans la feuille ;
//   - § 6.3 : [Confirmer] du fantôme est une cible de doigt de 48 px au moins, comme les actions des feuilles ;
//   - § 5.6 : aucune carte de la pioche ne passe sous [Prendre] ; (décision 92 d) chaque carte tient son nom, son revers,
//     son aperçu, sa planche et [Fantôme 10 pouls] ; la carte en grand tient ses textes, ses chiffres et ses deux planches
//     au-dessus de [Prendre], et ses touchers passent au contrôle (planche, Fermer) ;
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
import { piocheModele, ZONE_PRENDRE } from '../src/interface/hud.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { readFileSync } from 'node:fs';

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

test('160 (h) : [Confirmer] ne bouge pas quand le texte de l\'aperçu s\'allonge — il tient au bord droit de sa bande, le texte prend le reste', () => {
  // (Le détour, 1400 × 966 : à « aperçu 30 % », le bouton était à x = 737 ; l'addition écrite, à x = 929 ; le toucher visé au premier tombait à côté)
  for (const [forme, L, H] of FORMES) {
    const { hud } = page(L, H), boite = cherche(hud.racine, 'fantome'), dit = cherche(hud.racine, 'fantome-texte'), css = e => e.style.cssText ?? '';
    assert.match(css(boite), /display:\s*flex/, forme); assert.doesNotMatch(css(boite), /justify-content:\s*(center|space)/, forme);
    assert.match(css(dit), /flex:\s*1 1 0/, `${forme} : le texte prend la place qui reste, quelle que soit sa longueur`); assert.match(css(dit), /min-width:\s*0/, forme); assert.match(css(dit), /text-align:\s*right/, forme);
    // (refondu, S1-2c3, décision 172 b, 1 : [Appel ici] suit [Mordre], au bord droit lui aussi, caché sans un glisser. Forme d'avant : `children.at(-1)` est [Confirmer])
    // (décision 236 b : et le bouton de l'autre corps que croise un trait de la Lame, caché lui aussi. Forme d'avant : les deux premiers)
    const [bouton, ici, autre] = boite.children.slice(-3); assert.deepEqual([bouton, ici, autre].map(b => b.attributs.get('data-nom')), ['confirmer', 'appelIci', 'autreCorps'], `${forme} : les boutons finissent la bande`); assert.deepEqual([ici.hidden, autre.hidden], [true, true], forme); assert.ok(boite.children[0] === dit, forme);
  }
  assert.match(STYLE, /\.hud \.fantome-j2 \.action \{ flex: 0 0 auto;/);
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

// (décision 92 d) Une pioche de quatre cartes, une par locus du lot : (0, 3) Tranchante, (1, 3) Arythmie, (2, 1) Filamenteuse,
// (4, 2) Charognard, avec des aperçus aux écritures les plus longues qu'une partie donne (écarts à deux chiffres)
const PIOCHE_D92 = [1, 4, 0, 3, 0, 1, 3, 0, 2, 1, 0, 4, 2, 0, 0, 0, 0, -1, -1, -1];
const APERCUS_D92 = [0.333, 0.667, -12.34, -14.56, 123, 45, -10.12, -11.34, 0, 0, 0, 0];
const CHIFFRES = JSON.parse(readFileSync(new URL('../assets/pioche/chiffres.json', import.meta.url), 'utf8'));
const vuePioche = () => creerLecteur().lire(trameEveil({ j2: { pioche: [PIOCHE_D92], apercusCartes: [APERCUS_D92], profilFin: [[0.3, 0.1, 0.2, 0.25, 0.1, 0.05]] } }));
const L18 = 18;   // la ligne des cartes (.cartePioche : line-height 18px)

test('décision 92 (d), § 5.6 : chaque carte tient son nom, son revers, son aperçu, sa vignette de planche et [Fantôme 10 pouls]', () => {
  const regle = /\.hud \.pioche \.cartePioche \{([^}]*)\}/.exec(STYLE)?.[1] ?? '';
  assert.match(regle, /line-height:\s*18px/); assert.match(regle, /padding:\s*12px/);
  for (const [forme, L, H] of FORMES) {
    const d = disposition(L, H, { j2: true }), m = piocheModele(vuePioche(), d, { focus: -1 }, CHIFFRES);
    assert.ok(m.cartes.length >= 2, forme);
    for (const c of m.cartes) {
      const t = c.l - 24, haut = 24 + 26 + L18 * lignes(c.revers, t) + 6 + L18 * lignes(c.apercu, t) + 6 + c.vignette + (c.fantome ? 8 + 48 : 0);
      assert.ok(haut <= c.h, `${forme}, ${c.nom} : ${haut} px dans ${c.h}`);
    }
  }
});

test('décision 92 (d), § 5.6 : la carte en grand tient ses textes, ses chiffres et ses deux planches au-dessus de [Prendre] ; ses touchers vont au contrôle', () => {
  for (const [forme, L, H] of [...FORMES, ['souris', 1280, 720]]) {
    const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
    hud.disposer(L, H); const d = ecran.disposer(L, H);
    const pioche = piocheModele(vuePioche(), d, { focus: 1, grande: true, planche: 'B' }, CHIFFRES);
    ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche }, null, null, {}, {});
    const g = cherche(hud.racine, 'pioche-grande');
    assert.ok(g && !g.hidden, `${forme} : la carte en grand est montrée`);
    const r = rectDe(g), P = pioche.grande.place, c = pioche.grande.carte;
    assert.deepEqual(r, { x: Math.round(P.x), y: Math.round(P.y), l: Math.round(P.l), h: Math.round(P.h) }, forme);
    assert.ok(r.y + r.h <= H - ZONE_PRENDRE, `${forme} : au-dessus de [Prendre]`);
    const t = P.l - 24, haut = 24 + 26 + L18 * lignes(c.revers, t) + 6 + L18 * lignes(c.apercu, t) + 6 + 4 * L18 + 8 + L18 + pioche.grande.cote + 8 + 48;
    assert.ok(haut <= P.h, `${forme} : ${haut} px dans ${P.h}`);
    // les deux corps côte à côte, au même instant : A (sauvage) et B (l'allèle), B montrée
    const planche = cherche(g, 'planche-grande'), imgs = (planche?.children ?? []).flatMap(e => (e.tagName === 'IMG' ? [e] : e.children.filter(x => x.tagName === 'IMG')));
    assert.deepEqual(imgs.map(i => i.getAttribute('src')), [c.planche.a, c.planche.b], forme);
    assert.deepEqual(imgs.map(i => i.getAttribute('aria-pressed')), ['false', 'true'], `${forme} : B montrée`);
    assert.ok(imgs.every(i => parseFloat(i.style.width) === pioche.grande.cote), forme);
    planche.declencher('click');
    const fermer = cherche(g, 'fermer-grande'); assert.equal(fermer.textContent, 'Fermer'); fermer.declencher('click');
    assert.deepEqual(appels, [['planche'], ['fermer']], `${forme} : la planche bascule, [Fermer] referme`);
    // la vignette de chaque petite carte montre la planche B ; la toucher ouvre la carte comme ailleurs sur la carte (la
    // vignette couvre le milieu de la carte : au tour 1 du robot du lot d92, le toucher au centre de la carte basculait la
    // planche et n'ouvrait rien, et [Prendre] restait éteint). Forme d'avant (la vignette basculait, sans ouvrir) :
    //   appels.length = 0; vignettes[0].declencher('click'); assert.deepEqual(appels, [['planche']]);
    const vignettes = []; const voir = e => { for (const x of e.children ?? []) { if (x.getAttribute && x.getAttribute('data-role') === 'vignette') vignettes.push(x); voir(x); } };
    voir(cherche(hud.racine, 'cartes'));
    assert.equal(vignettes.length, pioche.cartes.length, forme);
    assert.deepEqual(vignettes.map(v => v.getAttribute('src')), pioche.cartes.map(k => k.planche.b));
    assert.ok(vignettes.every(v => !(v.ecouteurs.get('click') ?? []).length), `${forme} : la vignette n'a pas de toucher à elle`);
    appels.length = 0; vignettes[0].parentNode.declencher('click'); assert.deepEqual(appels, [['carte', pioche.cartes[0].k]]);
    // refermée : la carte en grand disparaît
    ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null,
      pioche: piocheModele(vuePioche(), d, { focus: 1, grande: false, planche: 'B' }, CHIFFRES) }, null, null, {}, {});
    assert.ok(g.hidden, `${forme} : refermée`);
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

// Décision 91 a (contrôle final, c2-6 paysage) : « la dernière ligne du Pourquoi est coupée » — la feuille Traiter, dans
// ses 200 px du paysage, rangeait Vu, Pourquoi et les deux décisions côte à côte (Pourquoi en 164 px environ, dix lignes).
// Au J2, la feuille porte la classe feuille-j2 et sa forme (data-forme) : les décisions s'empilent dans leur colonne,
// Pourquoi prend la part la plus large au paysage, et passe sur toute la largeur, sous Vu et les décisions, au portrait.
// Chaque ligne de Vu et du Pourquoi de la feuille Traiter (et de celle du marqueur de menace) y tient entière, sans
// défilement, au mot à mot à 8 px par caractère (largeurTexte), 17 px par ligne.
const motAMot = (t, l) => {
  let n = 1, ligne = '';
  for (const m of t.split(' ')) { const e = ligne ? `${ligne} ${m}` : m; if (!ligne || largeurTexte(e) <= l) ligne = e; else { n++; ligne = m; } }
  return n;
};
test('décision 91 a, c2-6 : au J2, Vu et le Pourquoi de la feuille Traiter tiennent entiers dans la feuille, au paysage comme au portrait', async () => {
  const { feuilleTraiter, feuilleObservateur, bouton: texteBouton } = await import('../src/interface/textes/acte1.js');
  const regle = s => { const r = new RegExp(`${s.replace(/[.[\]"=]/g, c => `\\${c}`)} \\{([^}]*)\\}`).exec(STYLE); return r ? r[1] : ''; };
  const feuille = regle('.hud .feuille');
  const [, pv, ph] = /padding:\s*(\d+)px\s+(\d+)px/.exec(feuille) ?? [];
  const ecart = Number(/gap:\s*(\d+)px/.exec(feuille)?.[1]);
  assert.ok(Number(pv) > 0 && Number(ph) > 0 && ecart > 0, `marges et écart de la feuille : ${feuille}`);
  const empile = regle('.hud .feuille-j2 section.decision > div');
  assert.match(empile, /flex-direction:\s*column/, 'les décisions du J2 s\'empilent dans leur colonne');
  const ecartDecisions = Number(/gap:\s*(\d+)px/.exec(empile)?.[1] ?? 0);
  const g = Number(/flex:\s*(\d+)/.exec(regle('.hud .feuille-j2 section.pourquoi'))?.[1] ?? 1);
  assert.ok(g >= 2, `au paysage, Pourquoi prend la part la plus large (flex ${g})`);
  const portrait = regle('.hud .feuille-j2[data-forme="portrait"]');
  assert.match(portrait, /flex-wrap:\s*wrap/, 'au portrait, la feuille passe à la ligne');
  const rangees = Number(/row-gap:\s*(\d+)px/.exec(portrait)?.[1] ?? ecart);
  assert.match(regle('.hud .feuille-j2[data-forme="portrait"] section.pourquoi'), /flex:\s*1 0 100%/, 'au portrait, Pourquoi sur toute la largeur');
  const titre = LIGNE + 6;   // le titre de section (h3 : 14 px, marge de 6 px)
  const decision = Math.max(...['devorer', 'epargner'].map(n => Math.max(96, largeurTexte(texteBouton(n)) + 28)));
  const hDecisions = titre + 2 * 48 + ecartDecisions;
  const feuilles = [
    feuilleTraiter({ souche: 2, reste: 120, cellules: 66, tresor: 10, humeur: -10 }),
    feuilleTraiter({ souche: 2, reste: 600, cellules: 1999, tresor: 199, humeur: 5 }),
    feuilleObservateur({ points: 99, niveau: 3, plafond: 9, annonce: 'Lampe · 3:00', gains: 12, part: 0.45, extraction: 12.5 }),
  ];
  for (const [forme, L, H] of FORMES) {
    const { hud, d } = page(L, H), f = d.places.feuille, el = cherche(hud.racine, 'feuille');
    assert.match(el.className, /\bfeuille-j2\b/, `${forme} : la feuille porte la classe du J2`);
    assert.equal(el.getAttribute('data-forme'), forme, `${forme} : la feuille dit sa forme`);
    const I = f.l - 2 * Number(ph), dedansH = f.h - 2 * Number(pv);
    for (const t of feuilles) {
      const n = (lignesT, l) => lignesT.reduce((s, x) => s + motAMot(x, l), 0);
      let besoin, detail;
      if (forme === 'paysage') {
        const reste = I - decision - 2 * ecart, vu = reste / (1 + g), pq = reste * g / (1 + g);
        besoin = Math.max(titre + n(t.vu, vu) * LIGNE, titre + n(t.pourquoi, pq) * LIGNE, hDecisions);
        detail = `Vu ${n(t.vu, vu)} lignes en ${Math.round(vu)} px, Pourquoi ${n(t.pourquoi, pq)} lignes en ${Math.round(pq)} px`;
      } else {
        const vu = I - decision - ecart, haut = Math.max(titre + n(t.vu, vu) * LIGNE, hDecisions), bas = titre + n(t.pourquoi, I) * LIGNE;
        besoin = haut + rangees + bas;
        detail = `Vu ${n(t.vu, vu)} lignes en ${Math.round(vu)} px, Pourquoi ${n(t.pourquoi, I)} lignes en ${I} px`;
      }
      assert.ok(besoin <= dedansH, `${forme} : « ${t.pourquoi[0].slice(0, 30)}… » demande ${besoin} px pour ${dedansH} (${detail})`);
    }
  }
});

// Décision 91 a (contrôle final, c2-8 portrait) : « l'étiquette “Cœur affamé” recouvre le temps de l'objectif en haut à
// droite ». L'étiquette de la flèche du cœur affamé (lentilles.js) se posait au-dessus du cœur sans voir le bandeau. Elle
// évite désormais les places du bandeau que principal.js passe à la toile (option `eviter` de dessiner et de scene) :
// au-dessus si c'est libre, sinon au-dessous, toujours près de son cœur.
test('décision 91 a, c2-8 : au portrait, l\'étiquette « Cœur affamé » ne couvre ni le temps de l\'objectif ni le bandeau', async () => {
  const { scene, creerLentilles, HAUTEUR_ETIQUETTE } = await import('../src/interface/lentilles.js');
  const { creerCamera, redimensionner, poserBoite, versEcran } = await import('../src/interface/camera.js');
  const { creerLecteur } = await import('../src/interface/lecteur-trame.js');
  const { trameEveil } = await import('./aides/eveil-trame.mjs');
  const { readFileSync } = await import('node:fs');
  const [, L, H] = FORMES[1], d = disposition(L, H, { j2: true }), lecteur = creerLecteur();
  const cam = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(cam, L, H, d.marges); poserBoite(cam, { cx: 52, cy: 52, rayon: 50 });
  const eviter = ['addition', 'alterne', 'tresor', 'objectif', 'menace'].map(k => d.places[k]).filter(Boolean);
  const boite = f => ({ x: f.x - f.l / 2, y: f.y - f.h / 2, l: f.l, h: f.h });
  // un cœur affamé sous la carte d'objectif : sans cible (l'étiquette seule) et avec une cible à sa gauche (la flèche)
  for (const coeur of [{ x: 70, y: 12, faim: 5 }, { x: 70, y: 12, faim: 5, cible: [50, 12] }]) {
    const v = lecteur.lire(trameEveil({ tic: 600, coeurs: [coeur] }));
    const avant = scene(v, { lentille: 0 }, cam).fleche;
    assert.ok(recouvre(boite(avant), d.places.objectif), 'le cas de c2-8 : sans rien à éviter, l\'étiquette couvre l\'objectif');
    const p = versEcran(cam, coeur.x + 0.5, coeur.y + 0.5);
    for (const f of [scene(v, { lentille: 0 }, cam, { eviter }).fleche,
      creerLentilles({ toile: creerDocument().createElement('canvas'), densite: () => 1 }).dessiner(v, { lentille: 0 }, cam, { largeur: L, hauteur: H, eviter }).fleche]) {
      for (const q of eviter) assert.ok(!recouvre(boite(f), q), `étiquette ${JSON.stringify(boite(f))} sur ${JSON.stringify(q)}`);
      assert.ok(Math.abs(f.y - ((f.y0 + f.y1) / 2)) <= 12 + HAUTEUR_ETIQUETTE && Math.abs(f.y - p.y) <= 3 * HAUTEUR_ETIQUETTE, `près de son cœur (${f.y} pour ${p.y})`);
    }
  }
  // principal.js passe les places du bandeau à la toile
  const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /entreeLentilles\.eviter\s*=/, 'principal.js donne à la toile les places à éviter');
});

// Décision 93 (a) du J2 (dette du premier lot d'interface, docs/v2/j3/dette.md § 3 ; décision 82 k du J3) : AIDE_GESTES
// a son écran. La carte de titre de chaque lieu (l'accueil du lieu) porte [Gestes] ; le toucher ouvre la carte « Les
// gestes », qui écrit chaque geste de AIDE_GESTES dans son ordre, et [Fermer] rend la carte de titre telle qu'elle était
// ([Continuer] compris). Les textes passent le relevé du lexique. (Choix : l'écran est une carte pleine de l'écran du J2,
// ouverte depuis la carte de titre ; au directeur, lot-i1.md, seconde partie.)
// Mutation qui le fait échouer : le bouton [Gestes] ôté de la carte de titre, ou une ligne de AIDE_GESTES sautée.
test('décision 93 (a) du J2 : la carte de titre porte [Gestes], qui ouvre l\'aide des gestes (AIDE_GESTES, dans son ordre) ; [Fermer] rend la carte de titre', async () => {
  const { AIDE_GESTES, AIDE_TITRE, bouton: texteDe } = await import('../src/interface/textes/acte1.js');
  const { relever, decrireManques } = await import('./aides/lexique.mjs');
  const { chercher, role, visible } = await import('./aides/dom.mjs');
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  // (refondu au lot U1d, U1-14 : l'aide filtre aussi l'acte I par les notions du lieu ; la carte porte donc toutes les
  // notions de l'acte I et la pioche, pour que chaque geste de AIDE_GESTES s'écrive ; forme d'avant :
  //     const t = { rang: 1, lieu: 'detour', titre: 'Acte I · Le détour', question: 'Où vas-tu ?', page: { titre: 'Jour 2', texte: 'La page.' }, boutons: ['commencer'] };)
  const t = { rang: 1, lieu: 'detour', titre: 'Acte I · Le détour', question: 'Où vas-tu ?', page: { titre: 'Jour 2', texte: 'La page.' }, boutons: ['commencer'],
    // (S1-2c1 : la Route a sa ligne ; forme d'avant : la même liste sans 'route')
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'rendre', 'garde', 'route'], pioche: true };
  const nommes = (racine, n) => chercher(racine, e => e.getAttribute && e.getAttribute('data-nom') === n);
  for (const sauvegarde of [false, true]) {
    ecran.titre(t, { sauvegarde });
    const carte = role(document.body, 'titre-j2'), aide = role(document.body, 'aide-gestes');
    assert.ok(aide, 'la carte de l\'aide des gestes existe');
    const [g] = nommes(carte, 'gestes');
    assert.ok(g, '[Gestes] sur la carte de titre');
    assert.equal(g.textContent, texteDe('gestes'));
    assert.ok(!visible(aide));
    g.declencher('click');
    assert.equal(ecran.carteMontree(), 'aide');
    assert.ok(visible(aide) && !visible(carte), 'l\'aide remplace la carte de titre');
    assert.equal(role(aide, 'aide-titre').textContent, AIDE_TITRE);
    const lignes = chercher(aide, e => e.getAttribute && e.getAttribute('data-role') === 'geste');
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `e.textContent` tel quel)
    // (refondu à la tâche S1-2i, décision 190 g : les ordres de la barre d'abord ; forme d'avant : Object.values(AIDE_GESTES) et Object.keys(AIDE_GESTES), dans leur ordre)
    // (refondu à la tâche T2b-20, décision 260 e : déplacer la vue a sa ligne ; forme d'avant : sans 'vue')
    const ORDRE = ['barre', 'appel', 'route', 'lame', 'vue', 'appelFlocon', 'feuille', 'morsure', 'pouls', 'pioche', 'lire', 'croix'];
    assert.deepEqual([...ORDRE].sort(), Object.keys(AIDE_GESTES).sort(), 'chaque geste de AIDE_GESTES, une fois');
    assert.deepEqual(lignes.map(e => e.textContent.replaceAll('\u00a0', ' ')), ORDRE.map(c => AIDE_GESTES[c]), 'la barre, ses ordres, puis les autres gestes');
    assert.deepEqual(lignes.map(e => e.getAttribute('data-geste')), ORDRE);
    const [f] = nommes(aide, 'fermer');
    assert.equal(f.textContent, texteDe('fermer'));
    f.declencher('click');
    assert.equal(ecran.carteMontree(), 'titre');
    assert.ok(visible(role(document.body, 'titre-j2')) && !visible(aide), '[Fermer] rend la carte de titre');
    assert.equal(nommes(role(document.body, 'titre-j2'), 'continuer').length, sauvegarde ? 1 : 0, '[Continuer] comme avant');
    assert.equal(nommes(role(document.body, 'titre-j2'), 'gestes').length, 1);
  }
  for (const x of [AIDE_TITRE, texteDe('gestes')]) { const m = relever(x); assert.equal(m.length, 0, decrireManques(x, m)); }
  // l'aide ne s'ouvre pas sur une autre carte : cacher() la ferme
  ecran.aide();
  assert.equal(ecran.carteMontree(), 'aide');
  ecran.cacher();
  assert.ok(!visible(role(document.body, 'aide-gestes')) && ecran.carteMontree() === null);
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d92.md, défaut 7 :
// à la souris (1 280 × 720), la rangée des 5 cartes n'était pas centrée (248 px à gauche, 50 px à droite) : elle se
// centrait sur 4 cartes quelle que soit la largeur. La rangée se centre sur les cartes qui tiennent (toutes, si elles
// tiennent) : à 1 280 × 720, les marges gauche et droite des 5 cartes sont égales à 1 px près ; à 823 × 707 (4 cartes
// tiennent) et au portrait, les places ne changent pas ; 3 cartes à la souris sont centrées de même.
// Mutation qui le fait échouer : x0 = (largeur − 4 l − 3 ECART) / 2 (la forme d'avant).
test('décision 93 (c) du J2, contre-d92 défaut 7 : à la souris (1 280 × 720), la rangée des cartes de la pioche est centrée ; paysage et portrait du J2 inchangés', () => {
  const marges = (cs, L) => [cs[0].x, L - (cs[cs.length - 1].x + cs[cs.length - 1].l)];
  const d = disposition(1280, 720, { j2: true });
  for (const n of [5, 3]) {
    const cs = cartesPioche(d, n, 0);
    assert.equal(cs.length, n, `${n} cartes visibles à la souris`);
    const [g, dr] = marges(cs, 1280);
    assert.ok(Math.abs(g - dr) <= 1, `${n} cartes : ${g} px à gauche, ${dr} px à droite`);
  }
  // 823 × 707 : quatre cartes tiennent, la rangée garde ses places (x0 = 19,5)
  assert.deepEqual(cartesPioche(disposition(823, 707, { j2: true }), 5, 0).map(c => c.x), [19.5, 217.5, 415.5, 613.5]);
  assert.deepEqual(cartesPioche(disposition(369, 905, { j2: true }), 5, 0).map(c => [c.x, c.y]).slice(0, 2), [[8.5, 80], [188.5, 80]]);
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d92.md, défaut 6 :
// la carte en grand avait un fond rgba(24, 20, 15, 0.98), et les noms et revers des petites cartes se devinaient sous sa
// table et sous la planche A. Son fond est opaque (alpha 1, ou une couleur sans alpha).
// Mutation qui le fait échouer : le fond rgba(24,20,15,0.98) (la forme d'avant).
test('décision 93 (c) du J2, contre-d92 défaut 6 : la carte en grand de la pioche a un fond opaque', async () => {
  const { role } = await import('./aides/dom.mjs');
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle });
  const g = role(document.body, 'pioche-grande');
  const css = String(g.style.cssText ?? ''), fond = /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(css);
  assert.ok(fond, `un fond déclaré : ${css}`);
  const v = fond[1].trim(), a = /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/.exec(v);
  assert.ok(a === null || Number(a[1]) === 1, `fond opaque : ${v}`);
  assert.ok(!/transparent|hsla|\/\s*0?\.\d/.test(v), `fond opaque : ${v}`);
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; controle-final-3.md : au
// portrait, la carte de fin coupait « 80 S » entre deux lignes (« son prix : 80 » / « S au trésor de Carmin »), et le
// dernier « % » du profil de la pioche, seul sur sa troisième ligne, touchait le haut des cartes. Les nombres et leur unité
// sont liés par une espace insécable (U+00A0) : « 80 S » dans ligneAttenteFin et attenteCarte, chaque article du profil
// (« Réseau 8 % ») insécable, coupé seulement aux « · » ; et l'en-tête de la pioche (titre et profil, lus à leurs
// line-height et marges) tient au-dessus de la première carte au portrait, le profil le plus long (« 88 % » partout) pris
// sur la largeur estimée (largeurTexte : 8 px par signe et 8) et coupé aux « · ».
// Mutation qui le fait échouer : l'espace ordinaire remise devant « S » ou « % », ou la marge haute du titre à 8 px.
test('décision 93 (c) du J2, contrôle final 3 : « 80 S » et « 8 % » insécables ; au portrait, l\'en-tête de la pioche tient au-dessus des cartes', async () => {
  const A = await import('../src/interface/textes/acte1.js');
  const { role } = await import('./aides/dom.mjs');
  for (const t of [A.ligneAttenteFin(1, 1), A.attenteCarte()]) {
    assert.ok(t.includes('80 S'), `« 80 S » insécable : ${JSON.stringify(t)}`);
    assert.ok(!/80 S/.test(t), t);
  }
  for (let k = 0; k < 6; k++) {
    const l = A.ligneProfil(k, 884);
    assert.equal(l, `${A.CATEGORIES_PROFIL[k]} 88 %`, 'un article du profil, insécable');
  }
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle });
  const pioche = role(document.body, 'pioche'), titre = pioche.children.find(e => e.tagName === 'H2'), profil = role(pioche, 'profil');
  const lu = (e, p) => { const m = new RegExp(`(?:^|;)\\s*${p}\\s*:\\s*([^;]+)`).exec(String(e.style.cssText ?? '')); assert.ok(m, `${p} déclaré : ${e.style.cssText}`); return m[1].trim().split(/\s+/).map(parseFloat); };
  const [mtTitre] = lu(titre, 'margin'), [lhTitre] = lu(titre, 'line-height'), [mtProfil, mxProfil] = lu(profil, 'margin'), [lhProfil] = lu(profil, 'line-height');
  for (const [forme, L, H] of FORMES) {
    const largeur = L - 2 * mxProfil, articles = A.CATEGORIES_PROFIL.map((_, k) => A.ligneProfil(k, 884));
    let n = 1, ligne = '';
    for (const a of articles) {
      const essai = ligne ? `${ligne} · ${a}` : a;
      if (ligne && largeurTexte(essai) > largeur) { n++; ligne = a; } else ligne = essai;
    }
    const bas = mtTitre + lhTitre + mtProfil + n * lhProfil, haut = cartesPioche(disposition(L, H, { j2: true }), 5, 0)[0].y;
    assert.ok(bas <= haut, `${forme} : l'en-tête finit à ${bas} px (${n} lignes de profil), la première carte commence à ${haut} px`);
  }
});

// (Lot P1 du J3, décision 122 c) La carte de fin et la pioche de fin de lieu viennent l'une après l'autre, dans l'ordre du
// cahier du J2 (« À la victoire, la pioche s'ouvre en pause … puis la carte « Fin de l'acte I » ») : la pioche d'abord
// (seance.issue() rend null tant qu'elle est ouverte, page.js), la carte ensuite ; aucune ne se voit à travers l'autre.
// Vu au conteneur (lot L2-5) : le Scripté choisit sa carte dans lirePause (principal.js, decider), la trame republiée
// n'était plus lue (la carte de fin montrée, enJeu faux) et l'écran gardait la pioche du contrôle derrière la carte.
// Deux gardes : l'écran ne montre jamais la pioche sous une carte pleine, et lirePause relit la trame après le choix.
test('décision 122 (c) : sous la carte de fin (lieu ou acte), la pioche ne se montre pas, même si le contrôle la garde', async () => {
  const { role, visible } = await import('./aides/dom.mjs');
  const fins = [
    ['fin-j2', e => e.fin({ genre: 'lieu', victoire: true, cause: 'objectif', tic: 5760, pic: 285, rang: 2, boutons: ['continuer', 'rejouer'] })],
    ['fin-acte', e => e.finActe({ genre: 'acte', sort: 'sans', profil: [0.3, 0.1, 0.2, 0.25, 0.1, 0.05], locus: null, allele: null, boutons: ['rejouerActe'] })],
  ];
  for (const [nom, montrerFin] of fins) for (const [forme, L, H] of FORMES) {
    const { document, ecran, d } = page(L, H);
    const m = { boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null,
      pioche: piocheModele(vuePioche(), d, { focus: -1 }, CHIFFRES) };
    ecran.image(m, null, null, {}, {});
    const pioche = role(document.body, 'pioche');
    assert.ok(visible(pioche), `${nom}, ${forme} : la pioche ouverte d'abord`);
    montrerFin(ecran);
    assert.ok(visible(role(document.body, nom)), `${nom}, ${forme} : la carte de fin`);
    assert.ok(!visible(pioche), `${nom}, ${forme} : la pioche cachée sous la carte de fin`);
    // le contrôle qui garde sa pioche (la trame d'avant le choix) ne la remontre pas par-dessus la carte
    ecran.image(m, null, null, {}, {});
    assert.ok(!visible(pioche), `${nom}, ${forme} : une image de plus ne remontre pas la pioche sous la carte`);
    assert.ok(visible(role(document.body, nom)), `${nom}, ${forme} : la carte reste`);
  }
});

test('décision 122 (c) : principal.js relit la trame après le choix de carte du Scripté, avant que le contrôle la lise', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  const corps = /function lirePause\(\) \{([\s\S]*?)\n  \}/.exec(src)?.[1] ?? '';
  assert.ok(corps, 'lirePause dans principal.js');
  assert.match(corps, /if \(conseil !== null && seance\.pause\(\) === 'pioche'\) \{ decider\(\); prendre\(\); \}/,
    'après decider (le Scripté choisit, la trame se republie), prendre() relit la trame');
  assert.ok(corps.indexOf('prendre(); }') < corps.indexOf('controle.trame(vue)'), 'relue avant que le contrôle la lise');
});

// Décision 144 (d) (lot L3, tâche 4) : l'écran des deux cartes que la séance rend désormais (page.js) — la carte « Fin de
// l'acte I » montre [Continuer] (vers Carmin, quand il est livré à l'écran) avant [Rejouer l'acte], seulement si la carte
// l'offre ; la carte de fin d'un lieu « à suivre » (`aSuivre`) dit « À suivre » (A_SUIVRE, textes/acte2.js) et n'offre
// que [Rejouer]. Mutations : [Continuer] toujours montré, ou jamais ; la ligne « à suivre » ôtée.
test('décision 144 (d) : la carte « Fin de l\'acte I » montre [Continuer] quand la séance l\'offre ; la carte de fin « à suivre » le dit', async () => {
  const { chercher, role } = await import('./aides/dom.mjs');
  const { carteFinLieuModele } = await import('../src/interface/ecran-j2.js');
  const T = await import('../src/interface/textes/acte2.js');
  assert.equal(typeof T.A_SUIVRE, 'string');
  assert.ok(T.A_SUIVRE.length > 0);
  const nomme = (racine, n) => chercher(racine, e => e.getAttribute('data-nom') === n);
  for (const [boutons, attendu] of [[['continuer', 'rejouerActe'], 1], [['rejouerActe'], 0]]) {
    const document = creerDocument(), controle = { bouton: () => true }, rappels = [];
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { continuer: () => rappels.push('continuer'), rejouerActe: () => rappels.push('rejouerActe') } });
    hud.disposer(823, 707); ecran.disposer(823, 707);
    ecran.finActe({ genre: 'acte', sort: 'sans', profil: [300, 100, 200, 250, 100, 50], locus: null, allele: null, boutons });
    const carte = role(document.body, 'fin-acte');
    assert.equal(nomme(carte, 'continuer').length, attendu, `boutons ${boutons.join(', ')}`);
    assert.equal(nomme(carte, 'rejouerActe').length, 1, '[Rejouer l\'acte] reste');
    if (attendu) { nomme(carte, 'continuer')[0].declencher('click'); assert.deepEqual(rappels, ['continuer']); }
  }
  // la carte « à suivre » : la ligne A_SUIVRE, après celles d'avant ; sans aSuivre, les lignes d'avant seules
  const R = 4, base = { genre: 'lieu', victoire: true, cause: 'objectif', tic: 6000, pic: 300, rang: R, boutons: ['rejouer'] };
  const avant = carteFinLieuModele(base).lignes;
  assert.deepEqual(carteFinLieuModele({ ...base, aSuivre: false }).lignes, avant);
  assert.deepEqual(carteFinLieuModele({ ...base, aSuivre: true }).lignes, [...avant, T.A_SUIVRE]);
  const { document, ecran } = page(823, 707);
  ecran.fin({ ...base, aSuivre: true });
  const fin = role(document.body, 'fin-j2');
  assert.ok(chercher(fin, e => e.textContent === T.A_SUIVRE).length >= 1, 'la ligne « à suivre » sur la carte');
  assert.equal(nomme(fin, 'continuer').length, 0);
  assert.equal(nomme(fin, 'rejouer').length, 1);
});
