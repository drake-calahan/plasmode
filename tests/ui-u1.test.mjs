// Lot U1a du J3 (décisions 125 et 126 ; audit-design.md § 3 et § 5) : la passe d'interface de l'acte I, sous Node.
// U1-1 l'échelle et les variables de style ; U1-2 le panneau Objectif ; U1-3 la cible de l'objectif (OB_GISEMENT, champ
// 14) ; U1-4 le panneau Menace et une seule heure partout. Le rendu à l'œil est vu au banc (tools/banc/ui-u1-captures.mjs).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { disposition, creerHud, STYLE, bandeau, modeleHud, marqueurMenace } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { echelleEcran, taillesEcran } from '../src/interface/echelle.js';
import { policeToile, scene, couchesJ2, tracerMenace, rayonMenace } from '../src/interface/lentilles.js';
import * as VE from '../src/interface/vue-ecran.js';

// U1-1 (125 e ; audit § 3.3, D10). Mutations qui doivent faire échouer l'essai : l'échelle non arrondie au vingtième ;
// le portrait mis à l'échelle ; les boutons à 76 px (56 × 1,35 arrondi) au lieu du pas de 8 ; une place qui garde sa
// taille de 823 × 707 en 1400 × 966 ; la variable --t non posée sur la racine du HUD.
test('U1-1 : l\'échelle e = clamp(1, H/707, 1,4) au vingtième ; 823 × 707 garde ses tailles, 1400 × 966 passe à 19 px et 72 px', () => {
  assert.equal(echelleEcran(823, 707), 1);
  assert.equal(echelleEcran(1400, 966), 1.35, '966 / 707 = 1,366, arrondi au vingtième');
  assert.equal(echelleEcran(1280, 720), 1, '720 / 707 = 1,018 : 1');
  assert.equal(echelleEcran(2560, 1440), 1.4, 'au plus 1,4');
  assert.equal(echelleEcran(640, 480), 1, 'au moins 1');
  assert.equal(echelleEcran(369, 905), 1, 'portrait : 1 (Choix au directeur, rapport lot-u1a)');
  assert.equal(echelleEcran(0, 0), 1);
  assert.deepEqual(taillesEcran(1), { e: 1, texte: 14, titre: 16, gros: 18, bouton: 56 });
  assert.deepEqual(taillesEcran(1.35), { e: 1.35, texte: 19, titre: 22, gros: 24, bouton: 72 }, 'le pas de 8 le plus proche de 75,6 : 72');
  // 823 × 707 : e = 1, les places d'aujourd'hui
  for (const j2 of [false, true]) {
    const d = disposition(823, 707, { j2 });
    assert.equal(d.e, 1); assert.deepEqual(d.tailles, taillesEcran(1));
    assert.deepEqual(d.places.lentille, { x: 0, y: 651, l: 56, h: 56 });
    assert.deepEqual(d.places.temps, { x: 711, y: 651, l: 112, h: 56 });
    assert.deepEqual(d.places.feuille, j2 ? { x: 64, y: 507, l: 583, h: 200 } : { x: 64, y: 507, l: 639, h: 200 });
  }
  // 1400 × 966 : e = 1,35 ; boutons de 72, étages de 54, feuille de 270, ligne du carnet de 54
  const d = disposition(1400, 966, { j2: true }), P = d.places;
  assert.equal(d.e, 1.35); assert.deepEqual(d.tailles, taillesEcran(1.35));
  assert.deepEqual(P.lentille, { x: 0, y: 894, l: 72, h: 72 });
  assert.deepEqual(P.pouls, { x: 0, y: 822, l: 72, h: 72 });
  assert.deepEqual(P.temps, { x: 1256, y: 894, l: 144, h: 72 });
  assert.deepEqual(P.plus, { x: 1328, y: 822, l: 72, h: 72 });
  assert.deepEqual(P.lame, { x: 1184, y: 894, l: 72, h: 72 });
  assert.equal(P.feuille.h, 270); assert.equal(P.feuille.y, 966 - 270);
  assert.equal(P.carnet.h, 54);
  // le portrait ne change pas
  assert.equal(disposition(369, 905, { j2: true }).e, 1);
  // la feuille de style lit les variables ; la racine du HUD les porte après disposer
  for (const v of ['--t', '--t-titre', '--t-gros', '--bouton']) assert.ok(STYLE.includes(`var(${v}`), v);
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle }).disposer(1400, 966);
  hud.disposer(1400, 966);
  const s = hud.racine.style;
  assert.deepEqual([s['--t'], s['--t-titre'], s['--t-gros'], s['--bouton'], s['--e']], ['19px', '22px', '24px', '72px', '1.35']);
  hud.disposer(823, 707);
  assert.deepEqual([s['--t'], s['--bouton'], s['--e']], ['14px', '56px', '1']);
  // la toile écrit ses étiquettes à la même échelle
  assert.match(policeToile(1), /^600 14px /);
  assert.match(policeToile(1.35), /^600 19px /);
});

// ---------------------------------------------------------------- U1-2 le panneau Objectif

// la vue d'un lieu joué sans commande jusqu'au tic `tic` (graine 1), par sa vraie trame (avec `journal` : la partie du
// Scripté, tests/donnees/j2-<lieu>-g1.json), comme dans hud-j2.test.mjs
function vueDuLieu(nom, tic, journal = false) {
  const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  // (S1 § 0.4 : un journal enregistré se rejoue sans les données S1 du lieu ; ancienne forme : le lieu livré dans les deux cas)
  const livre = lire(`../src/logique/lieux/${nom}.json`);
  const P = creerPartie(journal ? sansS1(livre) : livre, { graine: 1, journal: journal ? lire(`./donnees/j2-${nom}-g1.json`).journal : undefined });
  avancerPartie(P, tic);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
const recouvre = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;

// U1-2 (audit D1, § 3.2, § 3.9 ; décision 125 c). Mutations qui doivent faire échouer l'essai : le panneau gardé à
// droite (x = L − 180) ; sa largeur non mise à l'échelle (262 en 1400 × 966) ; le décompte du prélèvement laissé dans
// l'objectif ; les prélèvements passés comptés aux annonces en cours (état 0) au lieu des annonces finies (état 2) ;
// la barre lue à OB_PROGRES sans OB_CIBLE ; la disposition de l'acte II ou du portrait changée par l'option u1.
test('U1-2 : la place du panneau Objectif en haut à gauche (262 px, 300 px en 1400 × 966), la Menace dessous ; acte II et portrait inchangés', () => {
  const d = disposition(823, 707, { j2: true, u1: true }), P = d.places;
  assert.equal(d.u1, true);
  // (Refondu avant le code : la forme d'avant attendait l'objectif { x: 8, y: 8, l: 262, h: 126 } et la menace
  // { x: 8, y: 142, l: 262, h: 104 }, la place de l'audit (D3 : 8, 142). Le banc (captures/u1-2, detour-03) mesure le
  // panneau rendu à 136 px de haut avec la barre du progrès (§ 3.9), que la maquette du début n'a pas : la menace descend
  // de 10 px, écart rapporté au directeur.)
  assert.deepEqual(P.objectif, { x: 8, y: 8, l: 262, h: 136 });
  assert.deepEqual(P.menace, { x: 8, y: 152, l: 262, h: 104 });
  const pc = disposition(1400, 966, { j2: true, u1: true }).places;
  assert.deepEqual(pc.objectif, { x: 12, y: 12, l: 300, h: 184 });
  assert.deepEqual([pc.menace.x, pc.menace.l], [12, 300]);
  // aucune place du bandeau ne recouvre l'objectif ni la menace, en 823 × 707 et 1400 × 966, Éveil (J1) compris
  for (const [L, H] of [[823, 707], [1400, 966]]) for (const j2 of [false, true]) {
    const Q = disposition(L, H, { j2, u1: true }).places;
    for (const nom of ['addition', 'alterne', 'tresor', 'lentille', 'pouls', 'carnet']) {
      if (!Q[nom]) continue;
      assert.ok(!recouvre(Q[nom], Q.objectif), `${L} × ${H}, j2 ${j2} : ${nom} sur l'objectif`);
      if (Q.menace) assert.ok(!recouvre(Q[nom], Q.menace), `${L} × ${H} : ${nom} sur la menace`);
    }
    if (Q.menace) assert.ok(!recouvre(Q.objectif, Q.menace));
  }
  // sans u1 (acte II) et au portrait : les places d'avant
  assert.equal(disposition(823, 707, { j2: true }).u1, false);
  assert.deepEqual(disposition(823, 707, { j2: true }).places.objectif, { x: 643, y: 40, l: 180, h: 57 });
  assert.deepEqual(disposition(369, 905, { j2: true, u1: true }).places, disposition(369, 905, { j2: true }).places);
  assert.equal(disposition(369, 905, { j2: true, u1: true }).u1, false);
});

test('U1-2 : le panneau de chaque type — but, condition, étape, temps restant, pastilles et progrès lus au champ 14 ; le décompte quitte l\'objectif', () => {
  const pan = (nom, tic, journal) => { const p = bandeau(vueDuLieu(nom, tic, journal), 0, { j2: true }).panneau; return p === null ? null : { ...p, pastilles: { ...p.pastilles } }; };
  const v0 = vueDuLieu('detour', 600), O = v0.objectif;
  // (refondu par le lot U1e, décision 138 b : le panneau porte `issue`, ce qui arrive à 0:00, vide au Détour. Forme
  // d'avant : le même objet sans « issue: '' ».)
  // (refondu par le lot U1e, décision 138 c : la condition dit le délai, `issue` ce qu'est un prélèvement. Forme d'avant :
  // condition: 'Garde-le relié après 2 prélèvements', … issue: ''.)
  // (lot U1e, vu au banc final-2 : le panneau à 193 px passait sous la Menace ; une ligne de condition, une d'issue, de 27
  // signes au plus pour tenir aussi en 1400 × 966 ; puis « Après un coup, relie-le en 1:30. », « Prélèvement : un coup de
  // scalpel. », sur deux lignes en 1400. Forme de c : condition: 'Après chaque prélèvement, relie-le dans la 1:30.', issue: 'Un prélèvement : le scalpel coupe ton
  // chemin le plus passant. Le compte monte à chaque coupe.')
  // (refondu par le lot T3-5, décision 254 c, 2 : le panneau porte `conseil`, le conseil d'un cœur lent, qui mène à son
  // bouton ; vide partout hors du Dédale. Forme d'avant : le même objet sans « conseil: '' ».)
  // (refondu par le lot T2b-23, décision 262 c : le panneau porte `retenu`, une merci qui retient la fin à 0:00, faux au Détour. Forme
  // d'avant : le même objet sans « retenu: false ».)
  assert.deepEqual(pan('detour', 600), { titre: 'Objectif', but: 'Relie le flocon riche', condition: 'Coupé ? Relie-le en 1:30.', conseil: '',
    etape: 'Prélèvements : 0 sur 2', temps: '', issue: 'Prélèvement : une coupe.', pastilles: { faites: 0, total: 2 }, progres: Math.round(1000 * O[1] / O[2]), retenu: false });
  // au tic 3 699 du Scripté : le prélèvement du tic 3 599 est passé (annonce à l'état 2), celui du tic 5 399 annoncé ;
  // son décompte (2:50) n'est plus dans l'objectif.
  // (Refondu avant le code : la forme d'avant lisait la vraie trame, `const p1 = pan('detour', 3700, true)`. Dans cette
  // partie, la sonde montre que le champ 26 au tic 3 699 ne porte que l'annonce du tic 5 399 (état 0) : la ronde du tic
  // 1 799 n'a rien annoncé, et le prélèvement passé ne se lit pas aux annonces. La lecture par la trame vraie passe à
  // U1-3 (OB_ETAPE, décision 125 b) ; ici, la ligne de l'annonce finie est posée dans la vue de ce tic.)
  const v1 = vueDuLieu('detour', 3700, true), A = v1.annonces, L = A.length / 4;
  for (let c = L; c < 2 * L; c++) A[c] = A[c - L];          // l'annonce du tic 5 399 passe à la ligne 1
  [1, 1799, 3599, 3599].forEach((x, c) => { A[c] = x; }); A[L - 1] = 2;   // la ligne 0 : le prélèvement du tic 3 599, fini
  const b1 = bandeau(v1, 0, { j2: true }).panneau, p1 = { ...b1, pastilles: { ...b1.pastilles } };
  assert.equal(p1.etape, 'Prélèvements : 1 sur 2'); assert.deepEqual(p1.pastilles, { faites: 1, total: 2 });
  assert.equal(p1.temps, '', 'le décompte du prélèvement quitte l\'objectif (audit D1)');
  const c = pan('contact', 600);
  // (lot V1, décision 148 b) les deux voies et leur progression, lues au champ 47 (pression 0 sur 6 sans contact, le reste
  // des cellules d'Azur). Forme d'avant : « assert.equal(c.but, 'Azur : l\'épargner, ou ne lui laisser aucune cellule');
  // assert.equal(c.condition, ''); »
  const vc = vueDuLieu('contact', 600);
  assert.ok(vc.voies[2] > 0, `reste ${vc.voies[2]}`);
  // (refondu au lot S1-1b, décision 153 a et c : le moyen de la merci, et les cellules qui restent dont celles que tu vois.
  // Forme d'avant : « assert.equal(c.but, 'Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur 6)');
  // assert.equal(c.condition, `ou ne lui laisse aucune cellule (reste ${vc.voies[2]})`); assert.equal(c.etape, ''); »)
  // (refondu à la décision 162 e : l'état de son cœur suit le moyen, lu au champ 51 ; forme d'avant : « assert.equal(c.condition,
  // 'Prive-la de flocons : 6 s de suite (0/6)'); »)
  assert.ok(vc.vivres[F.VI_RESTE] > 0, `à manger ${vc.vivres[F.VI_RESTE]}`);
  assert.equal(c.but, 'Mets Azur à ta merci, puis choisis'); assert.equal(c.condition, 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.', '(décision 260 d) forme d\'avant : « Son cœur est caché. Un seul flocon le nourrit. » ; (décision 253 d) et avant : « Il mange : encore 387 S. » ; (décision 232 d) et avant : « Son cœur mange : encore … »');   // (S1-2c2) forme d'avant : « 387 S » avec une espace ordinaire, qui se coupait à la ligne
  assert.equal(c.etape, 'ou presse son cœur, 6 s : il est caché.', '(décision 260 d) forme d\'avant : « ou tue toutes ses cellules (reste 47, dont 0 visible) »');
  assert.equal(c.temps, 'Temps restant 9:00', 'fin datée à 6 000'); assert.deepEqual(c.pastilles, { faites: 0, total: 0 });
  const l = pan('lampe', 600);
  // (refondu au lot S1-1d, SPEC S1 § 3.4 : les deux étapes numérotées. Forme d'avant : « 'Touche le flocon caché, puis tiens le
  // riche après la lampe' » ; puis au lot S1-1f, décision 154 h, la durée ôtée : « '2. Après la lampe, tiens le flocon riche 0:30.' »)
  assert.equal(l.but, '1. Trouve le flocon caché (la Curiosité aide).'); assert.equal(l.condition, '2. Après la lampe, tiens le flocon riche.'); assert.equal(l.temps, 'Temps restant 11:00');
  const e = pan('eveil', 600), vE = vueDuLieu('eveil', 600);
  assert.equal(e.but, 'Tiens 3 flocons à la fois'); assert.equal(e.condition, 'hors le premier');
  assert.equal(e.etape, `Flocons tenus : ${vE.objectif[1]} sur 3`); assert.deepEqual(e.pastilles, { faites: vE.objectif[1], total: 3 });
  assert.match(e.temps, /^Temps restant \d+:\d\d$/);
  for (const p of [c, l, e]) assert.ok(p.progres >= 0 && p.progres <= 1000);
  // le nombre de prélèvements écrit dans la condition est celui du lieu (detour.json)
  const detour = JSON.parse(readFileSync(new URL('../src/logique/lieux/detour.json', import.meta.url), 'utf8'));
  assert.equal(detour.objectif.prelevements.length, 2);
  // les textes neufs passent le lexique (décision 125 c)
  for (const p of [pan('detour', 600), p1, c, l, e]) for (const t of [p.titre, p.but, p.condition, p.etape, p.temps]) {
    if (!t) continue;
    const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m));
  }
});

// m1 de la contre-épreuve d'u1a (contre-u1a.md § 4) : le jeu reprend la même sortie d'un lieu à l'autre (modeleHud et sa
// sortie, principal.js), et le panneau Objectif est repris avec elle ; les essais ci-dessus passaient une sortie neuve à
// chaque appel. Mutation qui doit faire échouer l'essai : M3, la remise à zéro de l'étape et des pastilles ôtée de
// panneauDans (Premier contact garderait « Prélèvements : 1 sur 2 » du Détour).
test('U1-2 : la même sortie, du Détour (un prélèvement passé) à Premier contact puis La lampe : étape vide, pastilles à 0', () => {
  const vd = vueDuLieu('detour', 3700, true), vc = vueDuLieu('contact', 600), vl = vueDuLieu('lampe', 600);
  // par bandeau(), la sortie passée à chaque appel
  const s = { addition: '', alterne: null, tresor: null, jetons: [], decompte: null, objectif: null, panneau: null };
  assert.equal(bandeau(vd, 0, { j2: true }, s).panneau.etape, 'Prélèvements : 1 sur 2');
  assert.deepEqual({ ...s.panneau.pastilles }, { faites: 1, total: 2 });
  for (const [nom, v] of [['Premier contact', vc], ['La lampe', vl]]) {
    const p = bandeau(v, 0, { j2: true }, s).panneau;
    // (refondu au lot S1-1b, décision 153 c : Premier contact écrit à cette place sa seconde voie ; La lampe la laisse vide.
    // Forme d'avant, pour les deux : « assert.equal(p.etape, '', `${nom} : l'étape du Détour est restée`); »)
    if (v === vc) assert.match(p.etape, /^ou presse son cœur/, `${nom} : l'étape du Détour est restée`);
    else assert.equal(p.etape, '', `${nom} : l'étape du Détour est restée`);
    assert.deepEqual({ ...p.pastilles }, { faites: 0, total: 0 }, `${nom} : les pastilles du Détour sont restées`);
  }
  // par modeleHud et le DOM, comme le jeu : une sortie gardée d'une image à l'autre
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), d = hud.disposer(823, 707, { u1: true });
  const camera = creerCamera({ largeur: 114, hauteur: 114 }), sortie = modeleHud({ vue: vd, etat: {}, camera, disposition: d });
  hud.image(sortie);
  const o = role(document.body, 'objectif');
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : une espace ordinaire, ici et aux deux lectures du DOM qui suivent)
  assert.equal(role(o, 'objectif-etape').textContent, 'Prélèvements\u00a0: 1 sur 2');
  hud.image(modeleHud({ vue: vc, etat: {}, camera, disposition: d }, sortie));
  // (refondu au lot S1-1b, décision 153 c, comme plus haut ; forme d'avant : « assert.equal(sortie.bandeau.panneau.etape, '',
  // …) ; assert.ok(!visible(role(o, 'objectif-etape')) || role(o, 'objectif-etape').textContent === '', 'Premier contact :
  // pas d'étape au panneau'); »)
  assert.match(sortie.bandeau.panneau.etape, /^ou presse son cœur/, 'Premier contact, la sortie reprise : l\'étape du Détour est restée');
  assert.deepEqual({ ...sortie.bandeau.panneau.pastilles }, { faites: 0, total: 0 });
  assert.match(role(o, 'objectif-etape').textContent, /^ou presse son cœur/, 'Premier contact : pas d\'étape du Détour au panneau');
  assert.equal(chercher(role(o, 'objectif-pastilles'), e => e.getAttribute('data-faite') !== null).filter(visible).length, 0, 'Premier contact : pas de pastille');
});

test('U1-2 : le DOM — le panneau Objectif en haut à gauche (fond, filet or, mot « Objectif », but en gros, pastilles, barre) ; les deux lignes d\'avant cachées', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const d = hud.disposer(823, 707, { u1: true }), v = vueDuLieu('detour', 600);
  assert.deepEqual(d.places.objectif, { x: 8, y: 8, l: 262, h: 136 });
  hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: v.L ?? 114, hauteur: v.H ?? 114 }), disposition: d }));
  const o = role(document.body, 'objectif');
  assert.ok(visible(o)); assert.match(o.className, /\bu1\b/);
  assert.equal(o.style.left, '8px'); assert.equal(o.style.top, '8px'); assert.equal(o.style.width, '262px');
  assert.equal(role(o, 'objectif-titre').textContent, 'Objectif');
  assert.equal(role(o, 'objectif-but').textContent, 'Relie le flocon riche');
  // (refondu par le lot U1e, décision 138 c. Forme d'avant : 'Garde-le relié après 2 prélèvements')
  // (lot U1e, vu au banc final-2 ; forme de c : 'Après chaque prélèvement, relie-le dans la 1:30.', puis 'Après un coup,
  // relie-le en 1:30.', sur deux lignes en 1400 × 966)
  assert.equal(role(o, 'objectif-condition').textContent, 'Coupé\u00a0? Relie-le en 1:30.');
  assert.equal(role(o, 'objectif-etape').textContent, 'Prélèvements\u00a0: 0 sur 2');
  assert.equal(chercher(role(o, 'objectif-pastilles'), e => e.getAttribute('data-faite') !== null).length, 2);
  assert.ok(visible(role(o, 'objectif-barre')));
  assert.ok(!visible(role(o, 'objectif-temps')), 'pas de temps restant au Détour');
  for (const sel of ['.hud .objectif.u1', 'border-left', '#ffd27a', 'rgba(12, 12, 10, 0.86)', 'letter-spacing: 0.12em']) assert.ok(STYLE.includes(sel), sel);
  // sans u1 : les deux lignes d'avant, sans le panneau
  const d2 = hud.disposer(823, 707);
  hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 114, hauteur: 114 }), disposition: d2 }));
  assert.doesNotMatch(o.className, /\bu1\b/);
  assert.ok(!visible(role(o, 'objectif-but')));
});

// ---------------------------------------------------------------- U1-3 la cible de l'objectif (champ 14)

// U1-3 (décision 125 b ; audit D1). Mutations qui doivent faire échouer l'essai : OB_GISEMENT écrit en numéro de 1 à n
// (g au lieu de g − 1) ; −1 oublié hors de relie et tenir ; OB_ETAPE compté aux fenêtres passées (fin de fenêtre) au
// lieu des prélèvements passés ; l'anneau posé sur le premier flocon révélé au lieu du gisement visé ; l'anneau absent
// quand le gisement n'est encore qu'une tache floue.
test('U1-3 : champ 14 — OB_GISEMENT (gisement de relie et tenir, −1 sinon) et OB_ETAPE (prélèvements passés) ; la trame grandit de 8 octets', () => {
  assert.equal(F.OB_GISEMENT, 4); assert.equal(F.OB_ETAPE, 5);
  const d = F.disposition(104, 104), c14 = d.champs[13];
  assert.deepEqual([c14.numero, c14.nom, c14.longueur], [14, 'objectif', 24]);
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861080, 'Éveil : 861 072 + 8 octets'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861096, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47)'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861504, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50)'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861728, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50), puis + 224 (champs 48 et 49)'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861752, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50), puis + 224 (champs 48 et 49), puis + 24 (champ 51)'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 872712, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50), puis + 224 (champs 48 et 49), puis + 24 (champ 51), puis + 144 et + 10 816 (champs 52 et 53)'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164, … + 240 (champ 56) »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50), puis + 224 (champs 48 et 49), puis + 24 (champ 51), puis + 144 et + 10 816 (champs 52 et 53), puis + 36 (champ 54), puis + 176 (champ 55), puis + 240 (champ 56)'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  assert.equal(F.tailleTrame(104, 104), 885604, 'Éveil : 861 072 + 8 octets, puis + 16 (champ 47), puis + 408 (champ 50), puis + 224 (champs 48 et 49), puis + 24 (champ 51), puis + 144 et + 10 816 (champs 52 et 53), puis + 36 (champ 54), puis + 176 (champ 55), puis + 240 (champ 56), puis + 432 (champ 59), et enfin + 116 (champ 63)');
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031120); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031136); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031544); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031768); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031792); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1044932); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  assert.equal(F.tailleTrame(114, 114), 1060004);
  const ob = (nom, tic, journal) => [...vueDuLieu(nom, tic, journal).objectif];
  assert.deepEqual(ob('detour', 1).slice(4), [3, 0], 'Le détour : le flocon riche, gisement 3 ; aucun prélèvement passé');
  assert.deepEqual(ob('lampe', 1).slice(4), [3, -1], 'La lampe : tenir le gisement 3 ; pas de prélèvement');
  assert.deepEqual(ob('contact', 1).slice(4), [-1, -1], 'Premier contact : pas de gisement visé');
  assert.deepEqual(ob('eveil', 1).slice(4), [-1, -1], 'Éveil : pas de gisement visé');
  // au tic 3 699 du Scripté (graine 1) : le prélèvement du tic 3 599 est passé (le champ 26 ne le porte pas, U1-2)
  assert.equal(ob('detour', 3700, true)[5], 1);
  assert.equal(ob('detour', 3500, true)[5], 0);
  const b = bandeau(vueDuLieu('detour', 3700, true), 0, { j2: true }).panneau;
  assert.equal(b.etape, 'Prélèvements : 1 sur 2'); assert.deepEqual({ ...b.pastilles }, { faites: 1, total: 2 });
});

test('U1-3 : sur la toile, l\'anneau or et l\'étiquette « Objectif · flocon riche » sur le centre du gisement visé, dès le tic 0 (tache floue), rayon 34 px à e = 1 et 40 px à e = 1,35', () => {
  const v = vueDuLieu('detour', 1), camera = creerCamera({ largeur: 114, hauteur: 114, j2: true });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 57, cy: 57, rayon: 55 });
  // le gisement 3 n'est qu'une tache floue au début : son centre est celui de la tache (champ 8)
  let cx = null, cy = null;
  for (let r = 0; r < v.taches.length / 5; r++) if (v.taches[5 * r] === 3) { cx = v.taches[5 * r + 1]; cy = v.taches[5 * r + 2]; }
  assert.notEqual(cx, null, 'la tache floue du gisement 3 au tic 0');
  const s = scene(v, {}, camera), p = versEcran(camera, cx + 0.5, cy + 0.5);
  assert.ok(s.objectif, 'l\'anneau de l\'objectif');
  assert.ok(Math.abs(s.objectif.x - p.x) < 1 && Math.abs(s.objectif.y - p.y) < 1, `centre ${s.objectif.x}, ${s.objectif.y} contre ${p.x}, ${p.y}`);
  assert.equal(s.objectif.r, 34); assert.equal(s.objectif.texte, 'Objectif · flocon riche');
  assert.equal(scene(v, {}, camera, { echelle: 1.35 }).objectif.r, 40);
  // sans gisement visé (Premier contact) : pas d'anneau
  assert.equal(scene(vueDuLieu('contact', 1), {}, camera).objectif, null);
  for (const t of ['Objectif · flocon riche']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

// ---------------------------------------------------------------- U1-4 la Menace (panneau, cercle, une seule heure)

// la caméra du J2 d'une vue, posée sur un écran L × H (comme le banc : boîte sur le disque du lieu)
function cameraDe(v, L, H) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}

// U1-4 (audit D3, M6, § 3.4 ; tâche U1-4 du § 5). Mutations qui doivent faire échouer l'essai : le titre gardé « Scalpel ·
// 2:59 » ; la toile qui lit le décompte (tEffet − tic) d'une lampe allumée au lieu de sa fin ; deux marques sur la même
// cible ; le rayon gardé à 3 cellules (10 px au moins) ; le rayon non mis à l'échelle ; la plaque sans le signe du scalpel.
test('U1-4 : marqueurMenace rend titre et ligne (« Scalpel dans 2:59 », « Il coupera le chemin où passe le plus. ») ; une seule heure au panneau et sur la toile (La lampe, tic 3 600 : 1:11 aux deux)', () => {
  // le Détour, partie du Scripté, tic 3 600 : le prélèvement du tic 5 399 annoncé (état 0)
  const vd = vueDuLieu('detour', 3601, true), md = marqueurMenace(vd);
  assert.equal(md.genre, 'scalpel');
  assert.equal(md.titre, 'Scalpel dans 2:59'); assert.equal(md.ligne, 'Il coupera le chemin où passe le plus.');
  // La lampe, tic 1 800 : la lampe du tic 3 599 annoncée
  const l1 = marqueurMenace(vueDuLieu('lampe', 1801, true));
  assert.deepEqual([l1.genre, l1.titre, l1.ligne], ['lampe', 'Lampe dans 2:59', 'Elle brûlera le flocon marqué.']);
  // La lampe, tic 3 600 : la lampe du tic 3 599 allumée jusqu'au tic 4 319, la suivante annoncée pour le tic 5 399, sur la
  // même cellule. Le bandeau disait 1:11 et la toile 2:59 (audit M6, lampe-16) : deux annonces, l'une allumée, l'autre
  // annoncée. Une seule fonction donne le temps qui reste à une annonce (état 0 : jusqu'à son effet ; état 1 : jusqu'à sa
  // fin), le panneau et la toile la lisent, et une cible ne porte qu'une marque, celle de l'annonce que montre le panneau.
  const vl = vueDuLieu('lampe', 3601, true), O = VE.observateurDe(vl);
  assert.equal(O.n, 2);
  assert.equal(typeof VE.resteMenace, 'function', 'resteMenace, dans vue-ecran.js');
  assert.deepEqual([VE.resteMenace(O.annonces[0], vl.tic), VE.resteMenace(O.annonces[1], vl.tic)], [719, 1799]);
  const ml = marqueurMenace(vl);
  assert.deepEqual([ml.genre, ml.titre, ml.ligne], ['lampe', 'Lampe allumée, encore 1:11', 'Elle brûle le flocon marqué.']);
  const c = couchesJ2(vl, {}, cameraDe(vl, 823, 707));
  assert.equal(c.menaces.length, 1, 'une seule marque sur la cible des deux annonces');
  assert.equal(c.menaces[0].texte, '1:11', 'la toile dit l\'heure du panneau');
  assert.equal(c.menaces[0].etiquette, 'Lampe 1:11');
  const cd = couchesJ2(vd, {}, cameraDe(vd, 823, 707));
  assert.equal(cd.menaces.length, 1); assert.equal(cd.menaces[0].etiquette, '✂ Scalpel 2:59');
  for (const t of [md.titre, md.ligne, l1.titre, l1.ligne, ml.titre, ml.ligne, 'Menace']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('U1-4 : le cercle de la menace — rayon d\'au moins 30 px à e = 1 et 46 px à e = 1,35, sur chaque cellule de la cible', () => {
  const vd = vueDuLieu('detour', 3601, true);
  const c1 = couchesJ2(vd, {}, cameraDe(vd, 823, 707)).menaces[0];
  assert.equal(c1.cellules.length, 3);
  for (const o of c1.cellules) assert.ok(o.r >= 30, `rayon ${o.r} à e = 1`);
  const c2 = couchesJ2(vd, {}, cameraDe(vd, 1400, 966), { echelle: 1.35 }).menaces[0];
  for (const o of c2.cellules) assert.ok(o.r >= 46, `rayon ${o.r} à e = 1,35`);
});

// un contexte 2D factice : il garde chaque arc tracé (centre, rayon, épaisseur, tirets) et chaque plaque
function contexteFactice() {
  const arcs = [], plaques = [], textes = [];
  let tirets = [];
  const ctx = {
    strokeStyle: '', fillStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    setLineDash(d) { tirets = [...d]; }, beginPath() {}, stroke() {},
    arc(x, y, r) { arcs.push({ x, y, r, epaisseur: this.lineWidth, tirets: tirets.length > 0 }); },
    fillRect(x, y, l, h) { plaques.push({ x, y, l, h }); },
    fillText(t, x, y) { textes.push({ t, x, y }); },
  };
  return { ctx, arcs, plaques, textes };
}

// D1 de la contre-épreuve d'u1a (contre-u1a.md § 4) : 927a9d4 a changé le tracé (un cercle par cible, m.x, m.y, m.r) sans
// essai ; l'essai du rayon ci-dessus lit cellules[k].r, que le tracé n'emploie plus. Celui-ci lit le cercle tracé : dans
// couchesJ2, un objet par cible, m.r ≥ rayonMenace(e) et le cercle couvre chaque cellule de la cible ; dans tracerMenace,
// un contexte factice compte les arcs et lit leur centre et leur rayon. Mutations qui doivent le faire échouer : M4 (le
// cercle tracé de 10 px, « m.r = 10 ») ; M10 (927a9d4 défait : un cercle par cellule dans tracerMenace) ; le cercle centré
// sur la première cellule ; la plaque posée sur le cercle au lieu d'au-dessus.
test('U1-4 : le cercle tracé — un seul cercle par cible (m.x, m.y, m.r), rayon d\'au moins 30 px à e = 1 et 46 px à e = 1,35, qui couvre chaque cellule ; tracerMenace en trace trois arcs (halo, liseré, tirets), la plaque au-dessus', () => {
  const vd = vueDuLieu('detour', 3601, true);
  for (const [L, H, e, rMin] of [[823, 707, 1, 30], [1400, 966, 1.35, 46]]) {
    const C = couchesJ2(vd, {}, cameraDe(vd, L, H), { echelle: e });
    assert.equal(C.menaces.length, 1, `${L} × ${H} : un objet par cible`);
    const m = C.menaces[0];
    assert.equal(m.cellules.length, 3, 'les trois cellules de la cible du scalpel');
    for (const k of ['x', 'y', 'r']) assert.ok(Number.isFinite(m[k]), `${L} × ${H} : m.${k} (le cercle de la cible)`);
    assert.equal(rayonMenace(e), rMin);
    assert.ok(m.r >= rMin, `${L} × ${H} : rayon tracé ${m.r} < ${rMin}`);
    // le centre est celui des cellules de la cible, et chaque cellule (son carré de côté l) tient dans le cercle
    const cx = m.cellules.reduce((s, o) => s + o.x, 0) / 3, cy = m.cellules.reduce((s, o) => s + o.y, 0) / 3;
    assert.ok(Math.abs(m.x - cx) < 1e-9 && Math.abs(m.y - cy) < 1e-9, `${L} × ${H} : le centre (${m.x}, ${m.y}) n'est pas celui de la cible (${cx}, ${cy})`);
    for (const o of m.cellules) assert.ok(Math.hypot(o.x - m.x, o.y - m.y) + o.l * Math.SQRT1_2 <= m.r, `${L} × ${H} : la cellule (${o.x}, ${o.y}) déborde le cercle`);
    // le tracé : trois arcs, tous sur ce cercle (halo de 18 px, liseré de 8 px, tirets de 4 px), une plaque au-dessus
    const f = contexteFactice();
    tracerMenace(f.ctx, m, e);
    assert.equal(f.arcs.length, 3, `${L} × ${H} : ${f.arcs.length} arcs tracés pour une cible (3 attendus : halo, liseré, tirets)`);
    for (const a of f.arcs) assert.deepEqual([a.x, a.y, a.r], [m.x, m.y, m.r], `${L} × ${H} : arc hors du cercle de la cible`);
    assert.deepEqual(f.arcs.map(a => [a.epaisseur, a.tirets]), [[18, false], [8, false], [4, true]]);
    assert.ok(f.arcs.every(a => a.r >= rMin), `${L} × ${H} : arc de rayon < ${rMin}`);
    assert.equal(f.plaques.length, 1); assert.equal(f.textes.length, 1);
    assert.equal(f.textes[0].t, '✂ Scalpel 2:59');
    const p = f.plaques[0];
    assert.ok(p.y + p.h <= m.y - m.r, `${L} × ${H} : la plaque (bas ${p.y + p.h}) sur le cercle (haut ${m.y - m.r})`);
    assert.ok(Math.abs(p.x + p.l / 2 - m.x) < 1e-9, 'la plaque centrée sur le cercle');
  }
  // au plus près (une boîte de 6 cellules sur la cible : 59 px par cellule), le rayon minimal ne couvre plus la cible ; le
  // cercle grandit pour la couvrir (mutation : le rayon minimal seul, sans la boucle des cellules)
  const zoom = creerCamera({ largeur: vd.W, hauteur: vd.H, j2: true }); redimensionner(zoom, 823, 707);
  const ann = VE.observateurDe(vd).annonces[0], ci = [0, 1, 2].map(j => ann.cellules[j]);
  poserBoite(zoom, { cx: ci.reduce((s, i) => s + i % vd.W, 0) / 3, cy: ci.reduce((s, i) => s + Math.floor(i / vd.W), 0) / 3, rayon: 6 });
  const mz = couchesJ2(vd, {}, zoom).menaces[0];
  assert.ok(mz.cellules[0].l > 50, `cellule de ${mz.cellules[0].l} px`);
  for (const o of mz.cellules) assert.ok(Math.hypot(o.x - mz.x, o.y - mz.y) + o.l * Math.SQRT1_2 <= mz.r, `au plus près : la cellule (${o.x}, ${o.y}) déborde le cercle de ${mz.r} px`);
  const fz = contexteFactice();
  tracerMenace(fz.ctx, mz, 1);
  assert.equal(fz.arcs.length, 3); assert.ok(fz.arcs.every(a => a.r === mz.r && a.x === mz.x && a.y === mz.y));
});

test('U1-4 : le DOM — le panneau Menace sous l\'objectif (fond rouge sombre, bord #ff6a4d, « ✂ Menace », titre, ligne) ; sans annonce, rien', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const d = hud.disposer(823, 707, { u1: true }), dj = ecran.disposer(823, 707, { u1: true });
  assert.deepEqual(dj.places.menace, { x: 8, y: 152, l: 262, h: 104 });
  const vd = vueDuLieu('detour', 3601, true);
  const image = v => ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: marqueurMenace(v), feuille: null, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  image(vd);
  const p = role(document.body, 'menace');
  assert.ok(visible(p)); assert.match(p.className, /\bu1\b/);
  assert.equal(p.style.left, '8px'); assert.equal(p.style.top, '152px'); assert.equal(p.style.width, '262px');
  assert.equal(role(p, 'menace-kicker').textContent, '✂ Menace');
  assert.equal(role(p, 'menace-titre').textContent, 'Scalpel dans 2:59');
  assert.equal(role(p, 'menace-ligne').textContent, 'Il coupera le chemin où passe le plus.');
  for (const sel of ['.hud .menace.u1', 'rgba(92, 20, 10, 0.92)', '#ff6a4d', '#fff1ec', '#ffd9cf']) assert.ok(STYLE.includes(sel), sel);
  image(vueDuLieu('detour', 600));
  assert.ok(!visible(p), 'sans annonce : pas de panneau');
  void d;
});

// ---------------------------------------------------------------- U1-5 l'Économie et les puces d'état (lot U1b)

// U1-5 (audit D6, D7, § 3.2, § 3.4, § 3.8 ; décision 125 c). Mutations qui doivent faire échouer l'essai : l'alternance
// gardée (une seule puce à la fois) ; le surplus laissé à la fin de l'addition (« = + 7 ») ; le ton du surplus lu à
// l'envers ; la ligne Délié d'avant (« Délié : 1 corps délié, −9 S ») ; le panneau gardé à la largeur fixe (une puce
// plus longue y serait coupée) ; la place gardée à gauche ; l'addition, le trésor et l'alternance d'avant laissés montrés
// sous u1.
import * as TE from '../src/interface/textes/eveil.js';

test('U1-5 : les textes de l\'Économie — surplus par pouls en tête, l\'addition sans total, « Trésor », « Appels libres », la puce Délié entière', () => {
  for (const f of ['surplusPouls', 'additionTermes', 'tresorNomme', 'appelsLibres', 'delieEtat']) assert.equal(typeof TE[f], 'function', `${f}, dans textes/eveil.js`);
  assert.equal(TE.surplusPouls(9), '+ 9 S par pouls');
  assert.equal(TE.surplusPouls(-1), '− 1 S par pouls');
  assert.equal(TE.surplusPouls(0), '± 0 S par pouls');
  assert.equal(TE.additionTermes({ revenu: 28, entretien: -16, pertes: -3, echanges: 0 }), '+ 28 − 16 − 3 ± 0');
  assert.equal(TE.additionTermes({ revenu: 12.4, entretien: -12.2, pertes: -0.6, echanges: 0.3 }), '+ 12 − 12 − 1 ± 0', 'chaque terme arrondi par rnd');
  assert.equal(TE.tresorNomme(15, 15), 'Trésor 15 / 15 S');
  assert.equal(TE.appelsLibres(2), 'Appels libres : 2');
  // (T2b-16, décision 244) Formes d'avant : « 1 corps délié »
  assert.equal(TE.delieEtat(1, 9), '1 bras coupé · −9 S par pouls');
  assert.equal(TE.delieEtat(2, -14.4), '2 bras coupés · −14 S par pouls');
  assert.equal(TE.delieEtat(1, 0.3), '1 bras coupé · ± 0 S par pouls');
  for (const t of [TE.surplusPouls(9), TE.surplusPouls(-1), TE.additionTermes({ revenu: 28, entretien: -16, pertes: -3 }), TE.tresorNomme(15, 15),
    TE.appelsLibres(2), TE.delieEtat(1, 9), TE.delieEtat(2, 14)]) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('U1-5 : bandeau().economie — surplus et son ton, addition, trésor et sa jauge, Appels libres, et Délié', () => {
  // le Détour, partie du Scripté, tic 3 899 : le cœur repu et un corps délié (sonde du lot, sonde-etats.mjs)
  const v = vueDuLieu('detour', 3900, true), B = v.bilan, r = TE.rnd;
  const termes = [B[0], B[1], B[2], B[3]].map(r), somme = termes.reduce((s, x) => s + x, 0);
  assert.ok(v.delieN >= 1, 'un corps délié à ce tic');
  const vues = [0, 3, 6].map(temps => { const e = bandeau(v, temps, { j2: true }).economie; return e === undefined ? undefined : JSON.parse(JSON.stringify(e)); });
  const e = vues[0];
  assert.ok(e, 'bandeau().economie');
  assert.equal(e.surplus, TE.surplusPouls(somme));
  assert.equal(e.ton, somme > 0 ? 'gain' : somme < 0 ? 'perte' : 'neutre');
  // (refondu par le lot U1e, décision 138 c : les quatre termes nommés, sur deux lignes. Forme d'avant :
  //   assert.equal(e.addition, TE.additionTermes({ revenu: B[0], entretien: B[1], pertes: B[2], echanges: B[3] }));)
  // (refondu, décision 249 c, 4, T2b-19 : ici rien n'est pris, et rien ne s'écrit ; forme d'avant : « · Échanges ± 0 » au bout)
  assert.equal(Math.round(B[3]), 0); assert.equal(e.addition, TE.additionNommee({ revenu: B[0], entretien: B[1], pertes: B[2], mot: '' }));
  assert.doesNotMatch(e.addition, /=|Échanges/, 'le surplus ne finit plus l\'addition : il est en tête');
  assert.match(e.tresor, /^Trésor \d+ \/ \d+ S$/);
  assert.ok(e.jauge >= 0 && e.jauge <= 1000);
  assert.match(e.appels, /^Appels libres : \d$/);
  assert.equal(e.puces.repu, undefined, '(refondu, décision 249 c, 5, T2b-19) forme d\'avant : vrai, la puce « Cœur repu » au-dessus de l\'autre');
  assert.equal(e.puces.delie, TE.delieEtat(Math.round(v.delieN), Math.abs(v.delieX)));
  for (const autre of vues.slice(1)) assert.deepEqual(autre.puces, e.puces, 'la même puce à tout instant (plus d\'alternance toutes les 3 s)');
  // avant le premier pouls : l'attente en tête, pas d'addition
  const d = bandeau(vueDuLieu('detour', 1), 0, { j2: true }).economie;
  assert.equal(d.surplus, 'Premier pouls dans 6 s'); assert.equal(d.ton, 'attente'); assert.equal(d.addition, '');
  // (refondu par S1-1a, décision 151 : le Détour ouvre à 3 jetons, donnée jetonsJoueur. Forme d'avant :
  //   assert.equal(d.appels, 'Appels libres : 2');)
  assert.equal(d.tresor, 'Trésor 0 / 15 S'); assert.equal(d.appels, 'Appels libres : 3');
  assert.deepEqual({ ...d.puces }, { delie: null });   // (refondu, décision 249 c, 5, T2b-19) forme d'avant : `repu: false` aussi
});

test('U1-5 : la place de l\'Économie en haut à droite (212 px à e = 1, 288 px à e = 1,35), sans toucher l\'Objectif ni la Menace', () => {
  const P = disposition(823, 707, { j2: true, u1: true }).places;
  assert.ok(P.economie, 'places.economie');
  assert.deepEqual([P.economie.x, P.economie.y, P.economie.l], [603, 8, 212]);
  const Q = disposition(1400, 966, { j2: true, u1: true }).places;
  assert.deepEqual([Q.economie.x, Q.economie.y, Q.economie.l], [1100, 12, 288]);
  for (const X of [P, Q]) for (const nom of ['objectif', 'menace', 'lentille', 'pouls', 'plus', 'moins']) assert.ok(!recouvre(X.economie, X[nom]), nom);
  // sans u1 : pas d'Économie
  assert.equal(disposition(823, 707, { j2: true }).places.economie, undefined);
});

test('U1-5 : le DOM — le panneau Économie ancré à droite, largeur au moins 246 px et libre au-delà (rien de coupé) ; l\'addition, le trésor et l\'alternance d\'avant cachés sous u1', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const d = hud.disposer(823, 707, { u1: true }); ecran.disposer(823, 707, { u1: true });
  const v = vueDuLieu('detour', 3900, true);
  hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: v.W, hauteur: v.H }), disposition: d }));
  const E = role(document.body, 'economie');
  assert.ok(E && visible(E), 'le panneau Économie');
  // (refondu, décision 194 a et c : « Trésor baisse à 10 / 15 S » et sa jauge, « Détail › » à côté du gain ; forme d'avant : au moins 212 px)
  assert.equal(E.style.right, '8px'); assert.equal(E.style.top, '8px'); assert.equal(E.style.minWidth, '246px');
  assert.ok(!E.style.left && !E.style.width, 'ni gauche ni largeur fixées : le panneau s\'élargit vers la gauche');
  const b = modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: v.W, hauteur: v.H }), disposition: d }).bandeau.economie;
  assert.equal(role(E, 'economie-surplus').textContent, b.surplus);
  assert.equal(role(E, 'economie-surplus').getAttribute('data-ton'), b.ton);
  assert.equal(role(E, 'economie-addition').textContent, b.addition);
  assert.equal(role(E, 'economie-tresor-texte').textContent, b.tresor);
  assert.ok(visible(role(E, 'economie-jauge')));
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `textContent` tel quel)
  assert.equal(role(E, 'economie-appels-texte').textContent.replaceAll('\u00a0', ' '), b.appels);
  assert.ok(chercher(role(E, 'economie-jetons'), x => x.getAttribute('data-etat') !== null).length >= 1, 'les jetons');
  assert.equal(role(E, 'puce-repu') ?? null, null);   // (249 c, 5) forme d'avant : « Cœur repu », visible
  assert.ok(visible(role(E, 'puce-delie')) && role(E, 'puce-delie').textContent === b.puces.delie);
  for (const r of ['addition', 'alterne', 'tresor']) assert.ok(!visible(role(document.body, r)), `${r} d'avant caché sous u1`);
  // (refondu, décision 249 c, 5, T2b-19) sans la puce « Cœur repu », ni son fond, rgba(255, 207, 90, 0.18)
  for (const sel of ['.hud .economie.u1', 'width: max-content', 'white-space: nowrap', '#9be8b0', '#ff9a86', '#ffcf5a', 'rgba(255, 154, 134, 0.15)']) assert.ok(STYLE.includes(sel), sel);
  assert.ok(!/\.hud \.economie[^{]*\{[^}]*overflow: hidden/.test(STYLE), 'rien de caché dans l\'Économie');
  // sans u1 : l'Économie cachée, l'addition d'avant montrée
  const d2 = hud.disposer(823, 707);
  hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: v.W, hauteur: v.H }), disposition: d2 }));
  assert.ok(!visible(E)); assert.ok(visible(role(document.body, 'addition')));
});

// ---------------------------------------------------------------- U1-6 le carnet au-dessus des boutons, conseils réécrits

// (Lot U1b, U1-6 ; audit-design.md C3/D8, D9, § 3.8 ; décision 125 c) En paysage de l'acte I (option u1), la place du
// carnet monte au-dessus de la seconde rangée de boutons : son bas à H − 2 × BOUTON − 8 (y 587 en 823 × 707, y 814 en
// 1400 × 966), sa largeur bornée à 530 px à e = 1 et 540 px à e = 1,35 (l'écart entre les colonnes de boutons), centrée
// sur le disque ; aucun rectangle de bouton ne la coupe, avec et sans Lame (l'essai disp.mjs de l'audit rendait 40 × 40 px
// de recouvrement avec la Lame en 823). La ligne a une plaque rgba(10, 9, 7, 0.78) à coins de 10 px, son texte en 16 px
// (22 px en 1400 : la variable --t-titre). Le Détour sort une ligne au tic 0 (detour.debut, voix de l'instinct) ; trois
// conseils sont réécrits (§ 3.8), le premier avec le temps qui reste au scalpel, lu dans la trame (grandeur `scalpel`).
// Mutations qui doivent faire échouer l'essai : le bas du carnet à H − BOUTON − 8 (sous la Lame) ; la largeur 1,6 × rayon
// sans borne ; la plaque absente du style ; l'ancrage de detour.debut sur un événement ; la grandeur `scalpel` lue au
// tEffet sans retrancher le tic ; « ronde » gardé dans le conseil de l'annonce.
import { placeCarnet } from '../src/interface/hud.js';
import { creerCarnetActe1, grandeursTrame, ANCRAGES_ACTE_I } from '../src/interface/carnet.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';

const BOUTONS_COIN = ['lentille', 'pouls', 'lame', 'temps', 'pause', 'vitesse', 'plus', 'moins'];

test('U1-6 : la place du carnet au-dessus des boutons, en 823 × 707 et 1400 × 966, avec et sans Lame ; largeur bornée, centrée sur le disque', () => {
  for (const [L, H, borne] of [[823, 707, 530], [1400, 966, 540]]) {
    for (const j2 of [false, true]) {
      const d = disposition(L, H, { j2, u1: true }), P = d.places, B = d.tailles.bouton;
      const q = placeCarnet(d, { feuille: null, question: null }, { x: 0, y: 0, l: 0, h: 0 });
      const cas = `${L} × ${H}, ${j2 ? 'avec' : 'sans'} Lame`;
      for (const b of BOUTONS_COIN) if (P[b]) assert.ok(!recouvre(q, P[b]), `${cas} : le carnet ${JSON.stringify(q)} coupe ${b} ${JSON.stringify(P[b])}`);
      assert.equal(q.y + q.h, H - 2 * B - 8, `${cas} : le bas du carnet à H − 2 × BOUTON − 8`);
      assert.ok(q.l <= borne, `${cas} : largeur ${q.l} ≤ ${borne}`);
      assert.ok(q.l >= borne - 2, `${cas} : la largeur prend l'écart (${q.l})`);
      assert.ok(Math.abs(q.x + q.l / 2 - d.disque.cx) <= 1, `${cas} : centré sur le disque`);
      assert.ok(q.h >= 3 * Math.round(1.35 * d.tailles.titre), `${cas} : trois lignes de ${d.tailles.titre} px au moins (${q.h})`);
      // (corrigé avant son code : sans Lame, disposition() n'a pas de place menace)
      for (const nom of ['objectif', 'menace', 'economie']) if (P[nom]) assert.ok(!recouvre(q, P[nom]), `${cas} : ${nom}`);
    }
  }
  // sans u1 (portrait, acte II) : la place d'avant
  const avant = disposition(823, 707, { j2: true });
  assert.deepEqual(avant.places.carnet, { x: 129, y: 659, l: 566, h: 40 }, 'sans u1, la place d\'avant ne change pas');
});

test('U1-6 : le DOM — la ligne du carnet sur sa plaque (16 px, 22 px en 1400), à sa place au-dessus des boutons', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const v = vueDuLieu('detour', 1);
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = hud.disposer(L, H, { u1: true }); ecran.disposer(L, H, { u1: true });
    const ligne = { id: 'detour.debut', voix: 'conseil', texte: 'Le flocon riche est derrière la pierre.', debut: 0 };
    const m = modeleHud({ vue: v, etat: {}, ligne, camera: creerCamera({ largeur: v.W, hauteur: v.H }), disposition: d });
    hud.image(m);
    const c = role(document.body, 'carnet');
    assert.ok(c && visible(c), 'la ligne du carnet');
    assert.ok(c.className.split(' ').includes('u1'), `classe u1 (${c.className})`);
    const t = role(c, 'carnet-texte');
    assert.ok(t, 'le texte du carnet sur sa plaque (data-role carnet-texte)');
    assert.equal(t.textContent, ligne.texte);
    assert.equal(c.style.top, `${m.carnet.place.y}px`);
    assert.equal(m.carnet.place.y + m.carnet.place.h, H - 2 * d.tailles.bouton - 8);
  }
  for (const sel of ['.hud .carnet.u1', 'rgba(10, 9, 7, 0.78)', 'justify-content: flex-end']) assert.ok(STYLE.includes(sel), sel);
  const regle = STYLE.match(/\.hud \.carnet\.u1 \{[^}]*\}/);
  assert.ok(regle, 'la règle .hud .carnet.u1');
  assert.match(regle[0], /font-size: var\(--t-titre/, 'texte 16 px (22 px en 1400)');
  assert.match(regle[0], /overflow: visible/, 'rien de coupé');
  const plaque = STYLE.match(/\.hud \.carnet\.u1 > span \{[^}]*\}/);
  assert.ok(plaque, 'la plaque');
  assert.match(plaque[0], /background: rgba\(10, 9, 7, 0\.78\)/); assert.match(plaque[0], /border-radius: 10px/);
  // sans u1, pas de classe u1
  hud.disposer(823, 707);
  assert.ok(!role(document.body, 'carnet').className.split(' ').includes('u1'));
});

test('U1-6 : le carnet du Détour sort sa ligne au tic 0 ; les conseils réécrits du § 3.8 ; chaque texte passe le relevé du lexique', () => {
  const DEBUT = "Le flocon riche est derrière la pierre. Glisse vers lui par un côté, puis par l'autre.";
  const l = id => LIGNES_ACTE_I.find(x => x.id === id);
  assert.ok(l('detour.debut'), 'la ligne detour.debut');
  assert.equal(l('detour.debut').voix, 'conseil'); assert.equal(texteLigne(l('detour.debut')), DEBUT);
  assert.deepEqual(ANCRAGES_ACTE_I['detour.debut'], { debut: true }, 'ancrée à la première trame du lieu');
  // (corrigé avant son code : la partie ne rend pas de trame avant son premier tic ; la première trame du lieu est celle du
  // tic 1, la première que la page prend)
  const c = creerCarnetActe1({ lieu: 'detour' });
  c.trame(vueDuLieu('detour', 1), 0, { notions: [] });
  assert.equal(c.ligne()?.id, 'detour.debut', 'la ligne du tic 0');
  assert.equal(c.ligne().texte, DEBUT);
  // les conseils réécrits (§ 3.8, D9 ; maquettes/textes.mjs)
  const annonce = l('detour.annonce.conseil');
  assert.ok(annonce.grandeurs.includes('scalpel'), 'le conseil de l\'annonce attend le temps qui reste au scalpel');
  assert.equal(texteLigne(annonce, { scalpel: 1799 }), 'Dans 2:59, le scalpel coupera ce pont. Un second chemin autour de la pierre te garde relié.');
  // (refondu par le lot U1e, décision 138 c : l'épingle dite. Forme d'avant : « Ton cœur est repu. Touche une épingle : sa
  // feuille s'ouvre, et [Poussée] y envoie 40 S. » ; décision 249 c, 5, T2b-19 : « repu » n'est plus un mot de l'écran ; forme d'avant : « Ton cœur est repu : ton Trésor est plein. »)
  assert.equal(texteLigne(l('detour.repu')), "Ton Trésor est plein : ton cœur n'en prend plus. Avec un Appel libre, la feuille d'une épingle offre [Poussée] : elle y pousse jusqu'à 15 cellules en 6 s.");   // (182 a, lot T2b-1a) avant : « elle y envoie 40 S. »   // (157 j) avant : « Touche une épingle, la marque d'un Appel : sa feuille s'ouvre, et [Poussée] y envoie 40 S. »
  // (refondu au lot S1-1b, décision 153 a : le moyen de la merci, puis le geste. Forme d'avant : « Glisse depuis ton corps
  // jusqu'à Azur : une Morsure. Elle tient un jeton tant que tu la gardes ; Humeur d'Azur − 2 par pouls. »)
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « elle tient un jeton. »)
  assert.equal(texteLigne(l('contact.noue.conseil')), "Prive Azur de flocons, 6 s de suite : elle est à ta merci. Glisser de ton corps jusqu'à elle, c'est une Morsure : elle garde un Appel.");
  for (const t of [DEBUT, texteLigne(annonce, { scalpel: 1799 }), texteLigne(l('detour.repu')), texteLigne(l('contact.noue.conseil'))]) {
    const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m));
    assert.doesNotMatch(t, /ronde/, 'pas de mot de mécanique non montré (§ 3.8)');
  }
  // la grandeur `scalpel`, lue dans la trame : le temps qui reste au prélèvement annoncé (resteMenace, comme le panneau
  // Menace) ; null sans annonce
  assert.equal(grandeursTrame(vueDuLieu('detour', 1)).scalpel, null, 'pas d\'annonce au tic 1');
  // (corrigé avant son code : la partie sans commande n'annonce rien au tic 1 800 ; la vue est celle de l'essai U1-4, la
  // partie du Scripté au tic 3 600, le prélèvement du tic 5 399 annoncé)
  const v = vueDuLieu('detour', 3601, true), o = VE.observateurDe(v, {});
  const a = o.annonces.slice(0, o.n).find(x => x.etat !== 2);
  assert.ok(a, 'l\'annonce du prélèvement du tic 5 399');
  assert.equal(grandeursTrame(v).scalpel, VE.resteMenace(a, v.tic));
  assert.equal(grandeursTrame(v).scalpel, 1799);
  assert.equal(marqueurMenace(v).titre, 'Scalpel dans 2:59', 'la même heure que le panneau Menace');
});

// ---------------------------------------------------------------- U1-7 « Cœur repu » et « Cœur affamé » jamais ensemble

// (Lot U1b, U1-7 ; audit-design.md D7, maquette detour-2-scalpel-823) Un cœur repu (CO_REPU, bit du nutriment S) et affamé
// (CO_FAIM ≥ FAIM_AFFAME) à la fois : la puce « Cœur repu » du panneau Économie le dit ; sur la toile, la flèche de faim
// reste, sans texte, à 50 % d'opacité, et n'entre pas dans les étiquettes que les puces évitent. Sans trait (pas de cible),
// rien. Le cœur affamé non repu garde sa flèche et son texte. Mutations qui doivent faire échouer l'essai : flecheFaim qui
// ne lit pas CO_REPU ; le texte gardé ; l'opacité laissée à 1 ; l'étiquette vide gardée dans etiquettesScene.
import { trameEveil } from './aides/eveil-trame.mjs';
import { etiquettesScene, creerLentilles } from '../src/interface/lentilles.js';

// refondu à la décision 184 (h), cahier du J3, § 0.66 : un cœur repu qui marche dit pourquoi, lui aussi, « Ton cœur part manger » ; sa flèche reste à 50 %, le mot
// se lit en plein et entre dans les étiquettes. Forme d'avant : « la flèche sans texte, à 50 % d'opacité, hors des étiquettes »
test('U1-7 : un cœur repu et affamé — la flèche à 50 % d\'opacité et son mot court, « Ton cœur part manger », sans « a faim » ; sans cible, rien ; affamé seul, inchangé', () => {
  const lecteur = creerLecteur(), vueDe = o => lecteur.lire(trameEveil(o));
  const cam = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(cam, 823, 707, disposition(823, 707).marges); poserBoite(cam, { cx: 52, cy: 52, rayon: 50 });
  const coeur = { x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], faim: 5, cible: [68, 52] };
  const repu = vueDe({ tic: 600, coeurs: [{ ...coeur, repu: 1 }] }), affame = vueDe({ tic: 600, coeurs: [{ ...coeur, repu: 0 }] });
  const s = scene(repu, { lentille: 0 }, cam);
  assert.ok(s.fleche, 'la flèche reste');
  assert.equal(s.fleche.trait, true);
  assert.equal(s.fleche.texte.replaceAll('\u00a0', ' '), 'Ton cœur part manger', '« Cœur affamé » se tait quand le cœur est repu');
  assert.equal(s.fleche.repu, true, 'la flèche marquée repu (50 % au dessin)');
  assert.ok(etiquettesScene(s, []).includes(s.fleche), 'une étiquette que les puces évitent');
  // sans cible ni flocon : pas de trait, donc rien
  assert.equal(scene(vueDe({ tic: 600, coeurs: [{ ...coeur, cible: undefined, repu: 1 }] }), { lentille: 0 }, cam).fleche, null);
  // affamé seul : la flèche et son texte, comme avant
  const a = scene(affame, { lentille: 0 }, cam).fleche;
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « /^Ton cœur → flocon/ »
  // (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part vers ce qui te nourrit »), ici et plus bas
  assert.match(a.texte, /^Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit$/); assert.ok(!a.repu);
  // au dessin : le trait or à 50 % d'opacité, aucun « Cœur affamé » écrit ; affamé seul, à 100 % avec son texte
  const traits = v => {
    const toile = creerDocument().createElement('canvas');
    creerLentilles({ toile, densite: () => 1 }).dessiner(v, { lentille: 0 }, cam, { largeur: 823, hauteur: 707 });
    const A = toile.getContext('2d').appels, l = [], ecrits = [];
    let style = null, alpha = 1, epaisseur = 1;
    for (const x of A) {
      if (x[0] === '=strokeStyle') style = x[1];
      else if (x[0] === '=globalAlpha') alpha = x[1];
      else if (x[0] === '=lineWidth') epaisseur = x[1];
      else if (x[0] === 'stroke' && style === '#ffcf5a' && epaisseur === 3) l.push(alpha);
      else if (x[0] === 'fillText') ecrits.push(x[1]);
    }
    return { l, ecrits };
  };
  const r = traits(repu), n = traits(affame);
  assert.ok(r.l.length >= 1 && r.l.every(x => x === 0.5), `le trait de la flèche du cœur repu à 0,5 (${r.l})`);
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « /Cœur affamé|Ton cœur →/ »
  // (refondu à la décision 184 (h) ; forme d'avant : « /Cœur affamé|Ton cœur/ », aucun texte)
  assert.ok(!r.ecrits.some(t => /[Aa]ffamé|a faim/.test(t)), 'aucun texte de faim écrit'); assert.ok(r.ecrits.some(t => t.replaceAll('\u00a0', ' ') === 'Ton cœur part manger'), r.ecrits.join(' | '));
  assert.ok(n.l.length >= 1 && n.l.every(x => x === 1), `affamé seul : le trait à 1 (${n.l})`);
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « /Ton cœur → flocon/ »
  assert.ok(n.ecrits.some(t => /Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit/.test(t.replaceAll('\u00a0', ' '))), 'affamé seul : sa flèche nommée (décision 157 e ; avant : « Cœur affamé → flocon »)');
});

// (Lot U1b, U1-6, banc) Le banc du Détour (rapport du lot u1b) montre le conseil de l'annonce « Dans 3:00, … » au tic 1 880,
// quand le panneau Menace dit 2:52 : la ligne était écrite à l'instant où elle entrait dans la file (tic 1 800), et
// l'aparté de l'annonce passe d'abord, 6 s. Le conseil qui montre le temps du scalpel le suit donc tant qu'il est à
// l'écran : son texte est relu à chaque trame, à la seconde (une chaîne neuve par seconde, pas par image). Mutations qui
// doivent faire échouer l'essai : le texte gardé de l'entrée dans la file ; relu à l'entrée à l'écran seulement.
import { segment } from './aides/eveil-trame.mjs';
import { GENRES_ANNONCE, GENRES, TYPES_STRUCTURE, coderStructure } from '../src/interface/lecteur-trame.js';

test('U1-6 : le conseil de l\'annonce suit le temps qui reste au scalpel tant qu\'il est à l\'écran (la même heure que le panneau Menace)', () => {
  const lecteur = creerLecteur(), corps = [...segment(44, 52, 60, 52), ...segment(44, 53, 60, 53)];
  const lire = (tic, evenements = []) => lecteur.lire(trameEveil({ tic, corps, evenements,
    j2: { territoire: () => 1, annonces: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], structuresAutres: [], tableauBord: [new Array(24).fill(0)] } }));
  // le prélèvement du tic 3 600 : la grandeur lue à chaque trame
  const c = creerCarnetActe1({ lieu: 'detour', grandeurs: v => ({ r80: null, r60: null, e2: null, scalpel: 3600 - v.tic }) });
  c.trame(lire(1), 0, { notions: [] });
  const annonce = { type: 'annonce', a1: GENRES_ANNONCE.prelevement, a2: 1000, a3: 5 };
  const pont = { type: 'structure', a1: GENRES.premier, a2: 4, a3: coderStructure(TYPES_STRUCTURE.pont, 0) };
  const vus = new Map();
  for (let k = 0; k <= 200; k++) {
    const temps = 10 + k / 10, tic = 1800 + k;
    c.trame(lire(tic, k === 0 ? [pont, annonce] : []), temps, { notions: [] });
    c.avancer(temps);
    const l = c.ligne();
    if (l && l.id === 'detour.annonce.conseil' && Number.isInteger(temps)) vus.set(temps, l.texte);
  }
  assert.ok(vus.size >= 5, `le conseil à l'écran (${[...vus.keys()]})`);
  for (const [temps, texte] of vus) {
    const tic = 1800 + Math.round((temps - 10) * 10);
    assert.equal(texte, texteLigne(LIGNES_ACTE_I.find(x => x.id === 'detour.annonce.conseil'), { scalpel: 3600 - tic }), `au temps ${temps} (tic ${tic})`);
  }
});

// (Lot U1b, U1-6, banc) Le banc du Détour (detour-13-feuille-epingle-repu, rapport du lot u1b) montre la ligne du carnet
// remontée sur la toile au-dessus de la feuille ouverte, sur l'épingle et l'anneau de l'objectif : le défaut D9 de
// l'audit, que la règle du § 3.6 interdit (« Le carnet ne passe jamais sous un bouton ni sur la toile au-dessus d'une
// feuille ouverte »). Sous u1, la ligne se tait tant qu'une feuille ou une question est ouverte (son temps court) ; le
// portrait et l'acte II gardent la règle d'avant (au-dessus de la rangée de puces). Mutations qui doivent faire échouer
// l'essai : la ligne montée au-dessus des puces sous u1 ; la ligne cachée aussi sans u1.
test('U1-6 : sous u1, la ligne du carnet se tait quand une feuille ou une question est ouverte (ni sous la feuille, ni sur la toile au-dessus)', () => {
  const v = vueDuLieu('detour', 1), cam = creerCamera({ largeur: v.W, hauteur: v.H });
  const ligne = { id: 'detour.repu', voix: 'conseil', texte: 'Ton cœur est repu.', debut: 0 };
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true });
    assert.ok(modeleHud({ vue: v, etat: {}, ligne, camera: cam, disposition: d }).carnet, `${L} × ${H} : sans feuille, la ligne`);
    for (const etat of [{ feuille: { genre: 'coeur', rang: 0 } }, { question: { genre: 'remplacer' } }])
      assert.equal(modeleHud({ vue: v, etat, ligne, camera: cam, disposition: d }).carnet, null, `${L} × ${H} : ${Object.keys(etat)[0]} ouverte`);
  }
  // sans u1 : la règle d'avant, la ligne au-dessus de la rangée de puces
  const d0 = disposition(823, 707, { j2: true });
  const m0 = modeleHud({ vue: v, etat: { feuille: { genre: 'coeur', rang: 0 } }, ligne, camera: cam, disposition: d0 });
  assert.ok(m0.carnet && m0.carnet.place.y + m0.carnet.place.h <= d0.places.puces.y, 'sans u1 : au-dessus des puces, comme avant');
});

// ---------------------------------------------------------------- U1-8 la légende de lentille

// (Lot U1b, U1-8 ; audit-design.md D4, L2, maquette detour-3-flux-joueur-1400) Tant qu'une lentille est allumée (acte I,
// paysage : u1), une légende : « Lentille Flux », « Ce que portent tes veines », trois rangées (échantillon de plaque et
// sens) ; la Solidité : « Lentille Solidité », « Ce qui tombe si on coupe ici ». Elle reste les 10 premières secondes de
// chaque allumage (DUREE_LEGENDE), puis se replie en une ligne (« Flux », « Solidité ») qu'un toucher rouvre (10 s de
// plus). Place : en 1400 × 966, au coin bas droit au-dessus des boutons (x 1072, 316 px, bas à H − 2 × BOUTON − 8) ; en
// 823 × 707, à gauche au-dessus du bouton Lentille (x 8, 262 px), son bas au-dessus du carnet (le coin droit n'a pas la
// place à côté du carnet). Mutations qui doivent faire échouer l'essai : la légende montrée sans lentille ; jamais repliée ;
// repliée dès l'allumage ; le repli gardé à un nouvel allumage ; le toucher sans effet ; la place sur le carnet en 823.
import * as HUD from '../src/interface/hud.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
const rouvrirLegende = m => HUD.rouvrirLegende(m);

test('U1-8 : les textes de la légende (Flux, Solidité) passent le relevé du lexique', () => {
  const L = TE.LEGENDES_LENTILLE;
  assert.ok(L && Object.isFrozen(L), 'LEGENDES_LENTILLE, gelée, dans textes/eveil.js');
  assert.deepEqual({ titre: L[1].titre, ligne: L[1].ligne, repli: L[1].repli }, { titre: 'Lentille Flux', ligne: 'Ce que portent tes veines', repli: 'Flux' });
  assert.deepEqual(L[1].rangs.map(r => [...r]), [['1 256 S', 'ce qui reste dans un flocon'], ['3', 'S par pouls dans la veine'], ['+ 28 S', 'Revenu du dernier pouls, sous le cœur']]);
  assert.deepEqual({ titre: L[2].titre, ligne: L[2].ligne, repli: L[2].repli }, { titre: 'Lentille Solidité', ligne: 'Ce qui tombe si on coupe ici', repli: 'Solidité' });
  for (const k of [1, 2]) for (const t of [L[k].titre, L[k].ligne, L[k].repli, ...L[k].rangs.map(r => `${r[0]} : ${r[1]}`)]) {
    const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m));
  }
});

test('U1-8 : la légende existe si et seulement si une lentille est allumée ; repliée après 10 s de chaque allumage ; un toucher la rouvre', () => {
  assert.equal(HUD.DUREE_LEGENDE, 10, 'DUREE_LEGENDE, dans hud.js');
  assert.equal(typeof HUD.rouvrirLegende, 'function', 'rouvrirLegende, dans hud.js');
  const v = vueDuLieu('detour', 1), cam = creerCamera({ largeur: v.W, hauteur: v.H });
  const d = disposition(823, 707, { j2: true, u1: true });
  const m = modeleHud({ vue: v, etat: { lentille: 0 }, temps: 0, camera: cam, disposition: d });
  const voir = (lentille, temps) => modeleHud({ vue: v, etat: { lentille }, temps, camera: cam, disposition: d }, m).legende;
  assert.equal(m.legende, null, 'sans lentille, pas de légende');
  let l = voir(1, 100);
  assert.ok(l, 'Flux allumée : la légende');
  assert.equal(l.titre, 'Lentille Flux'); assert.equal(l.rangs.length, 3); assert.equal(l.replie, false);
  assert.equal(voir(1, 109.9).replie, false, 'les 10 premières secondes');
  assert.equal(voir(1, 110).replie, true, 'repliée après 10 s');
  assert.equal(voir(1, 110).repli, 'Flux');
  rouvrirLegende(m);
  assert.equal(voir(1, 111).replie, false, 'un toucher la rouvre');
  assert.equal(voir(1, 120.9).replie, false);
  assert.equal(voir(1, 121).replie, true, '10 s après le toucher, repliée');
  l = voir(2, 122);
  assert.equal(l.titre, 'Lentille Solidité'); assert.equal(l.replie, false, 'un nouvel allumage : dépliée');
  assert.equal(voir(0, 123), null, 'éteinte : rien');
  assert.equal(voir(1, 130).replie, false, 'rallumée : dépliée');
  // sans u1 (portrait, acte II) : pas de légende
  assert.equal(modeleHud({ vue: v, etat: { lentille: 1 }, temps: 0, camera: cam, disposition: disposition(823, 707, { j2: true }) }).legende, null);
});

test('U1-8 : la place de la légende — 1400 × 966 au coin bas droit (x 1072, 316 px) ; 823 × 707 à gauche (x 8, 262 px) au-dessus du carnet ; sans rien couvrir', () => {
  const P = disposition(823, 707, { j2: true, u1: true }).places, Q = disposition(1400, 966, { j2: true, u1: true }).places;
  assert.ok(P.legende && Q.legende, 'places.legende');
  assert.deepEqual([Q.legende.x, Q.legende.l, Q.legende.y + Q.legende.h], [1072, 316, 966 - 2 * 72 - 8]);
  assert.deepEqual([P.legende.x, P.legende.l, P.legende.y + P.legende.h], [8, 262, P.carnet.y - 8]);
  for (const X of [P, Q]) for (const nom of ['carnet', 'objectif', 'menace', 'economie', ...BOUTONS_COIN]) if (X[nom]) assert.ok(!recouvre(X.legende, X[nom]), nom);
  assert.equal(disposition(823, 707, { j2: true }).places.legende, undefined, 'sans u1 : pas de place');
});

test('U1-8 : le DOM — la légende ancrée par son bas, ses rangées, son repli en une ligne ; un toucher la rouvre', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const d = hud.disposer(1400, 966, { u1: true }); ecran.disposer(1400, 966, { u1: true });
  const v = vueDuLieu('detour', 1), cam = creerCamera({ largeur: v.W, hauteur: v.H });
  const m = modeleHud({ vue: v, etat: { lentille: 1 }, temps: 0, camera: cam, disposition: d });
  hud.image(m);
  const G = role(document.body, 'legende');
  assert.ok(G && visible(G), 'la légende');
  assert.equal(G.style.left, '1072px'); assert.equal(G.style.bottom, `${966 - (d.places.legende.y + d.places.legende.h)}px`);
  assert.equal(G.style.width, '316px');
  assert.equal(role(G, 'legende-titre').textContent, 'Lentille Flux');
  assert.equal(role(G, 'legende-ligne').textContent, 'Ce que portent tes veines');
  const rangs = chercher(G, x => x.getAttribute && x.getAttribute('data-role') === 'legende-rang');
  assert.deepEqual(rangs.filter(visible).map(r => r.textContent), ['1 256 Sce qui reste dans un flocon', '3S par pouls dans la veine', '+ 28 SRevenu du dernier pouls, sous le cœur']);
  assert.ok(!visible(role(G, 'legende-repli')));
  // repliée : une ligne
  hud.image(modeleHud({ vue: v, etat: { lentille: 1 }, temps: 10, camera: cam, disposition: d }, m));
  assert.ok(visible(role(G, 'legende-repli')) && role(G, 'legende-repli').textContent === 'Flux');
  assert.ok(!visible(role(G, 'legende-titre')) && !visible(role(G, 'legende-ligne')), 'le reste caché');
  // un toucher la rouvre
  G.declencher('click');
  hud.image(modeleHud({ vue: v, etat: { lentille: 1 }, temps: 11, camera: cam, disposition: d }, m));
  assert.ok(visible(role(G, 'legende-titre')), 'rouverte');
  // éteinte : cachée
  hud.image(modeleHud({ vue: v, etat: { lentille: 0 }, temps: 12, camera: cam, disposition: d }, m));
  assert.ok(!visible(G));
  for (const sel of ['.hud .legende', 'rgba(12, 12, 10, 0.86)']) assert.ok(STYLE.includes(sel), sel);
});

// (Lot U1b, U1-6, second banc) Le banc rejoué à 6947e81 montre encore « Dans 3:00 » au tic 1 880 (panneau Menace : 2:51) :
// la ligne sort dans avancer(), entre deux trames, et la capture est prise en pause, avant la trame suivante. Le texte
// d'une ligne vivante est donc écrit dès sa sortie, avec la grandeur de la dernière trame lue. Mutation : le texte relu
// à la trame seulement.
test('U1-6 : le conseil de l\'annonce, sorti entre deux trames, porte déjà le temps de la dernière trame lue', () => {
  const lecteur = creerLecteur(), corps = [...segment(44, 52, 60, 52), ...segment(44, 53, 60, 53)];
  const lire = (tic, evenements = []) => lecteur.lire(trameEveil({ tic, corps, evenements,
    j2: { territoire: () => 1, annonces: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], structuresAutres: [], tableauBord: [new Array(24).fill(0)] } }));
  const c = creerCarnetActe1({ lieu: 'detour', grandeurs: v => ({ r80: null, r60: null, e2: null, scalpel: 3600 - v.tic }) });
  c.trame(lire(1), 0, { notions: [] });
  const annonce = { type: 'annonce', a1: GENRES_ANNONCE.prelevement, a2: 1000, a3: 5 };
  const pont = { type: 'structure', a1: GENRES.premier, a2: 4, a3: coderStructure(TYPES_STRUCTURE.pont, 0) };
  // les trames du tic 1 800 au tic 1 859 (temps 10 à 15,9) : l'aparté de l'annonce à l'écran
  for (let k = 0; k < 60; k++) { c.trame(lire(1800 + k, k === 0 ? [pont, annonce] : []), 10 + k / 10, { notions: [] }); c.avancer(10 + k / 10); }
  assert.equal(c.ligne()?.id, 'detour.annonce.aparte');
  // le temps 16 sans trame (la pause) : le conseil sort, au temps de la trame du tic 1 859 (1 741 tics : 2:54)
  const l = c.avancer(16);
  assert.equal(l?.id, 'detour.annonce.conseil');
  assert.equal(l.texte, texteLigne(LIGNES_ACTE_I.find(x => x.id === 'detour.annonce.conseil'), { scalpel: 3600 - 1859 }));
});
