// La barre d'ordres, sa place et son dessin (tâche S1-2c1 ; décision 161 a, b, e, i du cahier du J3 ; critère 2 : aucune case ne change
// de place dans un lieu, 54 px au moins, 0 panneau coupé, aux trois tailles). Sans navigateur : la disposition (hud.js), le DOM factice
// (barre.js, ecran-j2.js) et la toile (trace-ordres.js). Le relevé sur la vraie page est au banc (tools/sondes/ordres-s2c1.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { creerHud, disposition, modeleHud, placeCarnet, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { COULEURS_BARRE } from '../src/interface/barre.js';
import { casesBarre, ordreEnCours, CASES } from '../src/interface/ordres.js';
import { AIDE_GESTES } from '../src/interface/textes/acte1.js';
import { creerCamera, redimensionner, poserBoite, versEcran, changerPalier, animer, viser } from '../src/interface/camera.js';
import { creerLentilles, scene } from '../src/interface/lentilles.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { cederBulle } from '../src/interface/trace-ordres.js';
import { placerCamera } from './aides/barre-s2c1.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { banc, TOUT, CORPS, COEUR, JALONS, NU, FLOCON, LOIN, CORPS_NU, DEPART } from './aides/ordres-s2c1.mjs';

const TAILLES = [[1400, 966], [823, 707], [369, 905]];
const lieu = nom => { const l = JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')); return [...l.notions, ...(l.aides ?? [])]; };
const LIEUX = ['detour', 'contact', 'lampe', 'dedale', 'carmin'];
const coupent = (a, b, jeu = 0) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > jeu && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > jeu;
const plan = (l, h, notions, o = {}) => disposition(l, h, { j2: true, u1: true, barre: casesBarre(notions), ...o });

test('161 (i) : aux trois tailles, dans chaque lieu, la barre est au bas, ses cases ≥ 54 px (72 à 1 400), dans l\'ordre, hors de tout autre bouton et de tout panneau', () => {
  for (const [l, h] of TAILLES) for (const nom of LIEUX) {
    const d = plan(l, h, lieu(nom)), P = d.places, places = casesBarre(lieu(nom)).map(c => c.nom), min = l === 1400 ? 72 : 54, cas = `${l} × ${h}, ${nom}`;
    assert.deepEqual(Object.keys(P.cases), places, cas);
    for (const c of places) {
      const r = P.cases[c];
      assert.ok(Math.min(r.l, r.h) >= min, `${cas}, ${c} : ${r.l} × ${r.h}`);
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.l <= l && r.y + r.h <= h, `${cas}, ${c} dans la fenêtre`);
      assert.ok(r.x >= P.barre.x && r.x + r.l <= P.barre.x + P.barre.l && r.y >= P.barre.y && r.y + r.h <= P.barre.y + P.barre.h, `${cas}, ${c} dans la barre`);
      for (const autre of places) if (autre !== c) assert.ok(!coupent(r, P.cases[autre]), `${cas} : ${c} sur ${autre}`);
      for (const b of ['lentille', 'pouls', 'temps', 'pause', 'vitesse', 'plus', 'moins', 'feuille', 'puces', 'carnet', 'aide', 'legende', 'objectif', 'economie', 'menace']) if (P[b]) assert.ok(!coupent(r, P[b]), `${cas} : ${c} sur ${b}`);
    }
    // l'ordre de lecture : rang par rang, de gauche à droite
    for (let k = 1; k < places.length; k++) { const a = P.cases[places[k - 1]], b = P.cases[places[k]]; assert.ok(b.y > a.y || b.x > a.x, `${cas} : ${places[k]} après ${places[k - 1]}`); }
    assert.equal(P.lame === undefined, !places.includes('lame'), `${cas} : [Lame] n'est plus dans la colonne de droite`);
    if (places.includes('lame')) assert.deepEqual(P.lame, P.cases.lame);
  }
});

test('161 (i) : les autres places se rangent autour d\'elle — boutons, feuille, puces, ligne du carnet, aide et [Carnet] dans la fenêtre, sans se couper', () => {
  // (les panneaux d'U1 au portrait n'existent qu'à l'acte II : portraitU1 de reglesPage, page.js)
  for (const [l, h] of TAILLES) for (const nom of LIEUX) for (const portraitU1 of nom === 'dedale' || nom === 'carmin' ? [false, true] : [false]) {
    const P = plan(l, h, lieu(nom), { portraitU1 }).places, cas = `${l} × ${h}, ${nom}`;
    const boutons = ['lentille', 'pouls', 'pause', 'vitesse', 'plus', 'moins'];
    for (const b of [...boutons, 'feuille', 'puces', 'carnet', 'aide']) assert.ok(P[b].x >= 0 && P[b].y >= 0 && P[b].x + P[b].l <= l && P[b].y + P[b].h <= h, `${cas} : ${b} dans la fenêtre`);
    for (const a of boutons) { for (const b of boutons) if (a < b) assert.ok(!coupent(P[a], P[b]), `${cas} : ${a} sur ${b}`); for (const b of ['feuille', 'aide', 'carnet']) assert.ok(!coupent(P[a], P[b]), `${cas} : ${a} sur ${b}`); }
    assert.ok(!coupent(P.feuille, P.puces), cas);
    // au paysage, la feuille garde sa hauteur ; au portrait, tout ce qui reste entre les boutons et la barre
    assert.ok(P.feuille.h >= (l > h ? 200 : 150), `${cas} : feuille de ${P.feuille.h} px`);
  }
});

// Relevé sur la vraie page (Premier contact, trois épingles) : la question a 228 px de contenu à l'échelle 1, 240 à 1,35 (deux lignes de 17 px à
// l'échelle, trois choix de 48 px et leurs marges, 32 px de bords) ; à 823 × 707, sa place en avait 200 et coupait le troisième choix.
test('critère 2, 161 (g) : « Remplacer quelle épingle ? » montre ses trois choix sans défiler, au ras de la barre, et la ligne du carnet monte au-dessus d\'elle', () => {
  assert.match(STYLE, /\.question \.choix \{[^}]*min-height: 48px; margin: 0 0 6px/);
  for (const [l, h] of [...TAILLES, [1024, 768], [1920, 1080]]) for (const nom of LIEUX) {
    // (l'acte II au portrait n'a que 154 px entre ses boutons et la barre, 160 avant elle : la question y défile, comme avant)
    const d = plan(l, h, lieu(nom)), P = d.places, cas = `${l} × ${h}, ${nom}`, contenu = 32 + 2 * 17 * (d.e ?? 1) + 3 * 54;
    assert.ok(P.question, cas); assert.ok(P.question.h >= contenu, `${cas} : ${P.question.h} px pour ${contenu}`);
    assert.deepEqual([P.question.x, P.question.l, P.question.y + P.question.h], [P.feuille.x, P.feuille.l, P.feuille.y + P.feuille.h], `${cas} : le bas et les bords de la feuille`);
    for (const b of ['lentille', 'pouls', 'pause', 'vitesse', 'plus', 'moins', 'objectif', 'economie']) if (P[b]) assert.ok(!coupent(P.question, P[b]), `${cas} : la question sur ${b}`);
    for (const c of Object.keys(P.cases)) assert.ok(!coupent(P.question, P.cases[c]), `${cas} : la question sur ${c}`);
    // (la ligne du carnet, au portrait aussi : relevé sur la vraie page à 369 × 905, elle s'écrivait sur la rangée des boutons ; forme d'avant : le paysage seul)
    for (const portraitU1 of [false, true]) for (const etat of [{ feuille: null, question: {} }, { feuille: { genre: 'epingle' }, question: null }]) {
      const e2 = plan(l, h, lieu(nom), { portraitU1 }), R = e2.places, q = placeCarnet(e2, etat, { x: 0, y: 0, l: 0, h: 0 }), quoi = `${cas}, portraitU1 ${portraitU1}, ${etat.question ? 'question' : 'feuille'} : la ligne du carnet`;
      assert.ok(q.y >= 0 && q.y + q.h <= (etat.question ? R.question : R.feuille).y, `${quoi} au-dessus`);
      for (const b of ['lentille', 'pouls', 'pause', 'vitesse', 'plus', 'moins']) assert.ok(!coupent(q, R[b]), `${quoi} sur ${b} : ${JSON.stringify([q, R[b]])}`);
    }
  }
  const p = page(823, 707), e = role(p.document.body, 'question'), P = p.d.places;
  assert.deepEqual(boite(e), { x: P.question.x, y: P.question.y, l: P.question.l, h: P.question.h });
});

// Relevé sur la vraie page : « Jalon 2 posé : touche pour le jalon 3, ou Envoyer · 1 Appel » fait 436 px à l'échelle 1 ; à 823 × 707, il lui en restait 417
// à côté d'[Annuler], et la consigne se pliait en deux lignes dans une plaque à moitié vide.
test('161 (i) : au paysage, la consigne de la Route tient sur une ligne à côté d\'[Annuler], centrée sur le disque', () => {
  for (const [l, h] of [[1400, 966], [823, 707]]) for (const nom of LIEUX) {
    const d = plan(l, h, lieu(nom)), e = d.e ?? 1, a = d.places.aide, cas = `${l} × ${h}, ${nom}`;
    assert.ok(a.l - 8 - 78 * e - 28 * e >= 436 * e, `${cas} : ${a.l} px`);
    assert.ok(Math.abs(a.x + a.l / 2 - l / 2) <= 1, `${cas} : centrée`);
    assert.deepEqual([a.y, a.h], [d.places.carnet.y, d.places.carnet.h], `${cas} : à la hauteur de la ligne du carnet`);
  }
});

test('161 (a), critère 2 : une case qui s\'ouvre en cours de lieu prend sa place sans qu\'aucune autre bouge ; sans la barre, la disposition d\'avant ne change pas', () => {
  for (const [l, h] of TAILLES) for (const nom of LIEUX) {
    const reservees = casesBarre(lieu(nom)), ouvertes = reservees.map(c => ({ ...c, ouverte: true }));
    assert.deepEqual(plan(l, h, null, { barre: ouvertes }).places, plan(l, h, null, { barre: reservees }).places, `${l}, ${nom}`);
  }
  for (const [l, h] of TAILLES) for (const o of [{ j2: true }, { j2: true, u1: true }, { j2: true, u1: true, portraitU1: true }, {}, { u1: true }]) {
    const avant = disposition(l, h, o); assert.deepEqual(disposition(l, h, { ...o, barre: [] }), avant); assert.equal(avant.places.barre, undefined);
  }
  assert.deepEqual(disposition(823, 707, { j2: true, u1: true }).places.lame, { x: 655, y: 651, l: 56, h: 56 });
});

test('161 (i) : toute cellule du disque peut être amenée au-dessus de la barre, aux trois tailles et à chaque palier', () => {
  for (const [l, h] of TAILLES) {
    const d = plan(l, h, TOUT), haut = d.places.barre.y;
    assert.ok(d.disque.cy + d.disque.rayon <= haut, `${l} : le disque finit à ${d.disque.cy + d.disque.rayon}, la barre commence à ${haut}`);
    // vue entière, sans rien viser : la carte sait que la barre la couvre
    const entiere = placerCamera(l, h, d, 0); for (const [x, y] of [[52, 102], [30, 96], [74, 96]]) assert.ok(versEcran(entiere, x, y).y <= haut, `${l}, vue entière, (${x}, ${y})`);
    for (const palier of [0, 1, 2]) for (const [x, y] of [[52, 101], [20, 88], [84, 88], [52, 90]]) {
      const c = placerCamera(l, h, d, palier); viser(c, { cx: x + 0.5, cy: y + 0.5 }); for (let k = 0; k < 200; k++) animer(c, 0.05);
      const q = versEcran(c, x + 0.5, y + 0.5); assert.ok(q.y <= haut, `${l}, palier ${palier}, (${x}, ${y}) : ${q.y} sous ${haut}`);
    }
  }
});

// ---------------------------------------------------------------- le DOM

function page(l, h, notions = TOUT) {
  const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), barre = casesBarre(notions);
  hud.disposer(l, h, { u1: true, barre });
  const d = ecran.disposer(l, h, { u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const vue = creerLecteur().lire(trameEveil({ corps: CORPS, coeurs: [COEUR], jetons: { libres: 1 }, tic: 300 }));
  const montrer = etat => { const m = modeleHud({ vue, etat, camera, disposition: d, notions }); hud.image(m); ecran.image(m, vue, camera, etat, {}); return m; };
  return { document, appels, d, montrer, caseDe: nom => role(document.body, nom === 'lame' ? 'lame' : `ordre-${nom}`) };
}
const REPOS = { arme: null, lame: false, jalons: [], jalonRefuse: null, clavier: false, croix: null, visee: null };
const boite = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });

test('161 (a) et (e) : le DOM — une barre d\'outils nommée, une case par ordre ouvert avec signe et mot, [Appel] pressé au repos ; la case touchée va au contrôle', () => {
  const p = page(823, 707); p.montrer(REPOS);
  const barre = role(p.document.body, 'barre-ordres'); assert.equal(barre.getAttribute('role'), 'toolbar'); assert.ok(barre.getAttribute('aria-label').length > 3);
  assert.equal(barre.style.pointerEvents ?? /pointer-events:\s*none/.test(barre.style.cssText) ?? '', /pointer-events:\s*none/.test(barre.style.cssText ?? '') ? true : 'none', 'les trous laissent passer le toucher');
  for (const c of CASES) {
    const e = p.caseDe(c.nom);
    if (!c.ecrite) { assert.ok(e === null || !visible(e), `${c.nom} : place vide`); continue; }
    assert.ok(visible(e), c.nom); assert.equal(e.tagName, 'BUTTON');
    assert.deepEqual(boite(e), { x: p.d.places.cases[c.nom].x, y: p.d.places.cases[c.nom].y, l: p.d.places.cases[c.nom].l, h: p.d.places.cases[c.nom].h }, c.nom);
    assert.equal(e.getAttribute('aria-pressed'), c.nom === 'appel' ? 'true' : 'false', c.nom);
    assert.ok(chercher(e, x => x.className === 'mot')[0].textContent.includes(c.mot), c.nom);
    if (c.lettre) assert.equal(e.getAttribute('aria-keyshortcuts'), c.lettre);
    p.appels.length = 0; e.declencher('click'); assert.deepEqual(p.appels, [c.nom === 'lame' ? ['lame'] : ['ordre', c.nom]], c.nom);
  }
  // une seule case pressée, celle de l'ordre armé
  for (const [etat, nom] of [[{ arme: 'tenir' }, 'tenir'], [{ arme: 'dabord' }, 'dabord'], [{ arme: 'route' }, 'route'], [{ lame: true }, 'lame']]) {
    p.montrer({ ...REPOS, ...etat });
    assert.deepEqual(CASES.filter(c => c.ecrite && p.caseDe(c.nom).getAttribute('aria-pressed') === 'true').map(c => c.nom), [nom]);
  }
});

test('161 (c) : dès le premier jalon la case [Route] devient [Envoyer], à la même place, et reste pressée ; la ligne d\'aide porte [Annuler], 44 px au moins', () => {
  for (const [l, h] of TAILLES) {
    const p = page(l, h); p.montrer({ ...REPOS, arme: 'route' });
    const e = p.caseDe('route'), avant = boite(e); assert.match(e.textContent, /Route/);
    const m = p.montrer({ ...REPOS, arme: 'route', jalons: JALONS.slice(0, 1) });
    assert.match(e.textContent, /Envoyer/); assert.deepEqual(boite(e), avant); assert.equal(e.getAttribute('aria-pressed'), 'true');
    p.appels.length = 0; e.declencher('click'); assert.deepEqual(p.appels, [['ordre', 'route']]);
    const aide = role(p.document.body, 'aide-ordre'), annuler = role(p.document.body, 'annuler-ordre');
    assert.ok(visible(aide)); assert.equal(aide.getAttribute('role'), 'status'); assert.match(aide.textContent, /Jalon 1 posé/); assert.ok(m !== null);
    assert.ok(visible(annuler)); assert.match(annuler.textContent, /Annuler/);
    assert.ok(Math.min(parseFloat(annuler.style.minWidth), parseFloat(annuler.style.minHeight)) >= 44, `${annuler.style.minWidth} × ${annuler.style.minHeight}`);
    p.appels.length = 0; annuler.declencher('click'); assert.deepEqual(p.appels, [['annulerOrdre']]);
    p.montrer({ ...REPOS, arme: 'tenir' }); assert.equal(visible(annuler), false); assert.match(aide.textContent, /^Tenir/);
    p.montrer(REPOS); assert.equal(visible(aide), false); assert.match(e.textContent, /Route/);
  }
});

test('161 (e) : la lettre de chaque case se lit quand un clavier a servi, jamais au doigt', () => {
  const p = page(823, 707), lettres = () => CASES.filter(c => c.ecrite && c.lettre).map(c => { const k = chercher(p.caseDe(c.nom), x => x.className === 'touche')[0]; return k && visible(k) ? k.textContent : null; });
  // (refondu à la tâche S1-2c3 : quatre lettres, F, T, J et L, avant que [Relier] s'ouvre ; [Cœur] n'a pas de touche, C est la croix de visée)
  p.montrer(REPOS); assert.deepEqual(lettres(), [null, null, null, null, null]);
  p.montrer({ ...REPOS, clavier: true }); assert.deepEqual(lettres(), ['F', 'T', 'J', 'R', 'L']);
});

test('161 (a) et (i) : la barre se cache sous la pioche ; à l\'Éveil et sans notion d\'ordre, elle n\'existe pas', () => {
  const p = page(823, 707); p.montrer({ ...REPOS, pioche: { focus: -1, defilement: 0, nombre: 4, planche: 'A', grande: false } });
  assert.equal(visible(role(p.document.body, 'barre-ordres')), false);
  const q = page(823, 707, ['appel', 'priorite']); q.montrer(REPOS); const b = role(q.document.body, 'barre-ordres'); assert.ok(b === null || !visible(b));
});

test('161 (i) : la ligne du carnet et la bulle de première rencontre se taisent tant qu\'un ordre est armé — la page lit ordreEnCours', () => {
  assert.equal(ordreEnCours(REPOS), false);
  for (const e of [{ arme: 'tenir' }, { arme: 'route', jalons: JALONS }, { lame: true }]) assert.equal(ordreEnCours({ ...REPOS, ...e }), true, JSON.stringify(e));
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /ordreEnCours\(/); assert.match(src, /casesBarre\(/); assert.match(src, /barre/);
  // (la suite n'ouvre pas principal.js : ses deux règles s'y lisent) la ligne se tait, et le temps de la bulle attend la fin de l'ordre
  // (refondu, décisions 206 d et 208 b 4 : la ligne passe par ligneDuBas ; forme d'avant : « dite = vise ? null : carnet.ligne() »)
  assert.match(src, /vise = ordreEnCours\(etat\), bulleVue = rencontres && !vise \?/); assert.match(src, /ligne = vise \? null : dite/);
  // (refondu, S1-2c3, 161 h : le temps de la bulle attend aussi la fin d'une proposition. Forme d'avant : rencontres.avancer(temps, e.pause || ordreEnCours(e)))
  // (215 d, T2b-9) elle attend aussi sous la ligne d'une coupe annoncée ; forme d'avant : « … || propositions.proposition() !== null) »
  // (226 b, T2b-12) et tant qu'une feuille est ouverte dont elle couvrirait le trait ; forme d'avant : « … || cede(rencontres.bulle())) »
  assert.match(src, /rencontres\.avancer\(temps, e\.pause \|\| ordreEnCours\(e\) \|\| propositions\.proposition\(\) !== null \|\| cede\(rencontres\.bulle\(\)\) \|\| bulleCede\.cede\(\)\)/);
});

// ---------------------------------------------------------------- l'accessibilité (WCAG 1.4.1, 1.4.3, 1.4.11)

test('161, accessibilité : contraste ≥ 4,5:1 des mots et ≥ 3:1 des bords ; la case armée se distingue aussi par sa forme ; texte ≥ 14 px', () => {
  const lin = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const lum = c => { const n = parseInt(c.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const K = COULEURS_BARRE;
  for (const [t, f] of [[K.texte, K.fond], [K.texteArmee, K.fondArmee], [K.texte, K.fondAide], [K.lettre, K.fond], [K.lettreArmee, K.fondArmee]]) assert.ok(contraste(t, f) >= 4.5, `${t} sur ${f} : ${contraste(t, f).toFixed(2)}`);
  for (const [t, f] of [[K.bord, K.fond], [K.bordArmee, K.fond], [K.bordArmee, K.fondArmee]]) assert.ok(contraste(t, f) >= 3, `bord ${t} sur ${f} : ${contraste(t, f).toFixed(2)}`);
  for (const c of Object.values(K)) assert.ok(STYLE.includes(c), `${c} vient de la feuille de style`);
  assert.match(STYLE, /\.ordre\[aria-pressed="true"\][^}]*border-width: 3px/, 'armée : un bord de 3 px, pas la couleur seule');
  assert.doesNotMatch(STYLE.slice(STYLE.indexOf('.barreOrdres')).split('\n').filter(x => /\.ordre|\.barreOrdres|\.aideOrdre/.test(x)).join('\n'), /font-size: (\d|1[0-3])px/);
});

test('§ 6.5 : l\'aide des gestes dit la barre et la croix du clavier', () => {
  const lignes = Object.values(AIDE_GESTES).join('\n');
  assert.match(lignes, /barre/); assert.match(lignes, /Maj tenue/); assert.match(lignes, /croix/);
});

// ---------------------------------------------------------------- la toile

const ecranDe = (b, o = {}) => scene(b.vue, b.etat(), b.camera, { u1: true, ...o }).ordres;
test('161 (c) : la toile montre le chemin entier de l\'esquisse, ses jalons numérotés, le jalon refusé à sa place avec sa cause', () => {
  const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]).clic([8, 70]);
  const S = ecranDe(b); assert.deepEqual(S.jalons.map(j => [j.rang, j.genre]), [[1, 'pose'], [2, 'pose'], [3, 'refuse']]);
  const q = b.ecran([8, 70]); assert.ok(Math.hypot(S.jalons[2].x - q.x, S.jalons[2].y - q.y) < 2); assert.match(S.jalons[2].texte.replaceAll('\u00a0', ' '), /^Jalon 3 : trop loin$/);
  assert.ok(S.chemins.length === 1 && S.chemins[0].n > 15, 'le chemin d\'un trait'); assert.equal(S.chemins[0].genre, 'esquisse');
  b.survol(JALONS[2]); assert.ok(ecranDe(b).chemins[0].n > S.chemins[0].n, 'jusqu\'au point visé');
});

test('158 (c) et 161 : une Route posée garde son chemin et ses jalons sur la toile, le jalon courant se distingue, les passés s\'effacent ; envoyée et pas encore publiée, elle est en tirets', () => {
  const b = banc(); b.trame({ epingles: [{ numero: 5, x: 76, y: 24, t0: 100, type: 4 }], s1: { ordres: [[4, 0, 2, 0, 0, 2, 3, ...JALONS[0], ...JALONS[1], ...JALONS[2], -1, -1, 1, 600]] } });
  const S = ecranDe(b); assert.deepEqual(S.jalons.map(j => [j.rang, j.genre]), [[1, 'passe'], [2, 'courant'], [3, 'suite']]); assert.equal(S.chemins[0].genre, 'route'); assert.ok(S.chemins[0].n > 10);
  const c = banc(); c.ordre('route'); c.clic(JALONS[0]).clic(JALONS[1]); c.ordre('route');
  const T = ecranDe(c); assert.equal(T.chemins[0].genre, 'attendue'); assert.deepEqual(T.jalons.map(j => j.genre), ['attendu', 'attendu']);
});

test('161 (b) et (e) : la toile montre le disque de Tenir, la croix et la bulle de visée ; rien au repos', () => {
  const b = banc(); let S = ecranDe(b); assert.deepEqual([S.jalons.length, S.chemins.length, S.disque, S.croix, S.bulle], [0, 0, null, null, null]);
  b.ordre('tenir'); b.survol(CORPS_NU); S = ecranDe(b); const q = b.ecran(CORPS_NU);
  assert.ok(Math.hypot(S.disque.x - q.x, S.disque.y - q.y) < 2); assert.ok(Math.abs(S.disque.r - 6.5 * b.camera.echelle) < 0.01, 'le disque de l\'épingle posée (S1-1b : le rayon 6 et une demi-cellule), pas un autre'); assert.match(S.bulle.texte, /^Tenir ce bras$/);
  b.survol(NU); S = ecranDe(b); assert.equal(S.disque, null); assert.equal(S.bulle.refus, true);
  b.touche('KeyC'); S = ecranDe(b); assert.ok(S.croix !== null);
});

test('161 (i) : un tracé d\'ordre passe sous les étiquettes, jamais dessus ; la bulle de visée reste dans l\'écran', () => {
  const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); b.survol(JALONS[2]);
  const document = creerDocument(), toile = document.createElement('canvas'), L = creerLentilles({ toile });
  L.dessiner(b.vue, { ...b.etat(), lentille: 1 }, b.camera, { largeur: 823, hauteur: 707, u1: true, echelle: 1, eviter: [], eviterRessenti: [] });
  const A = toile.getContext('2d').appels, trait = A.findLastIndex(a => a[0] === '=strokeStyle' && a[1] === '#ffd27a'), numeros = A.findIndex(a => a[0] === 'fillText' && a[1] === '1');
  const bulle = A.findIndex(a => a[0] === 'fillText' && /^Jalon 3/.test(a[1]));
  assert.ok(numeros >= 0, 'les jalons sont numérotés'); assert.ok(bulle > numeros, 'la bulle après le tracé'); assert.ok(trait >= 0);
  const etiquettes = A.map((a, k) => [a, k]).filter(([a]) => a[0] === 'fillText' && a[1].length > 3 && !/^Jalon/.test(a[1])).map(([, k]) => k);
  // le dernier tracé de l'ordre est le rang du jalon visé, le 3 ; toute étiquette vient après lui. Forme d'avant (contre-s1-2c1.md, m2, X4) :
  // « s'il y a des étiquettes, la première vient après le premier trait de la toile », un trait du corps : l'ordre tracé par-dessus elles passait
  const dernier = A.findLastIndex(a => a[0] === 'fillText' && a[1] === '3');
  assert.ok(dernier > numeros && etiquettes.length > 0, `le jalon visé est numéroté, et la toile porte des étiquettes : ${JSON.stringify(etiquettes.map(k => A[k][1]))}`);
  assert.ok(Math.min(...etiquettes) > dernier, `les étiquettes après l'ordre : ${JSON.stringify([etiquettes, dernier])}`);
  for (const c of [[2, 52], [101, 52], [52, 3], [52, 100]]) { b.survol(c); const S = ecranDe(b); if (S.bulle) assert.ok(S.bulle.x - S.bulle.l / 2 >= 0 && S.bulle.x + S.bulle.l / 2 <= 823 && S.bulle.y - S.bulle.h / 2 >= 0 && S.bulle.y + S.bulle.h / 2 <= 707, JSON.stringify(S.bulle)); }
  assert.ok(FLOCON && LOIN && DEPART && changerPalier);
});

// ---------------------------------------------------------------- une seule consigne à la fois, et une bonne nouvelle n'est pas un refus

test('161 (i) : un ordre armé fait taire « Aucun Appel : … Touche un endroit pour l\'y envoyer. » — deux consignes à la fois se contredisent', () => {
  // vu sur la vraie page à Premier contact (captures 003 et portrait) : Tenir armé, « touche ton corps » au bas et « touche un endroit » en haut
  const l = 1400, h = 966, d = plan(l, h, TOUT), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const vue = creerLecteur().lire(trameEveil({ corps: CORPS, coeurs: [COEUR], jetons: { libres: 1 }, tic: 300, s1: { budget: [0, 0, 0, 0, 0, 0, 0, 3] } }));
  const dit = etat => { const m = modeleHud({ vue, etat, camera, disposition: d, notions: TOUT }); return [m.etatCorps?.texte ?? null, m.bandeau.economie?.corps ?? null]; };
  assert.match(dit(REPOS)[0], /^Aucun Appel : ton corps attend/);
  for (const o of [{ arme: 'tenir' }, { arme: 'dabord' }, { arme: 'route' }, { lame: true }]) assert.deepEqual(dit({ ...REPOS, ...o }), [null, null], JSON.stringify(o));
});

test('161 (g) : « Un Appel s\'est libéré : le tien est parti. » a la couleur d\'un état, pas celle d\'un refus', () => {
  const p = page(823, 707), ligne = () => role(p.document.body, 'refus').style.color;
  for (const cle of ['ordreServi', 'morsureServie']) { p.montrer({ ...REPOS, message: { cle } }); assert.equal(ligne(), '#f1ead6', cle); }
  for (const cle of ['tenirCible', 'mur']) { p.montrer({ ...REPOS, message: { cle } }); assert.equal(ligne(), '#f0c0a8', cle); }
});

// Relevé sur la vraie page (Le détour, 823 × 707, l'épingle 1) en corrigeant D1 : « Déjà servie d'abord : ne plus l'être » s'écrivait sous le
// panneau de l'objectif, son début caché ; à gauche, on ne lisait que « abord : ne plus l'être ». Tout panneau du bandeau, bouton de coin et barre compte.
test('161 (b), (i), trouvé en corrigeant D1 : la bulle de visée et la cause d\'un jalon refusé ne passent sous aucun panneau, et restent au droit du point visé', () => {
  const PANNEAUX = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'barre', 'carnetPage'];
  const b = banc(), toile = creerDocument().createElement('canvas'); let ech = 1;
  toile.getContext('2d').measureText = () => ({ width: 6.7 * ech });   // une lettre en moyenne, relevée sur la vraie page (252 px pour cette bulle à l'échelle 1)
  const L = creerLentilles({ toile });
  const boite = B => ({ x: B.x - B.l / 2, y: B.y - B.h / 2, l: B.l, h: B.h });
  let lues = 0, poussees = 0;
  for (const [l, h] of TAILLES) for (const nom of ['detour', 'contact']) for (const palier of [0, 2]) {
    const d = plan(l, h, lieu(nom)), places = PANNEAUX.map(k => [k, d.places[k]]).filter(([, r]) => r), camera = placerCamera(l, h, d, palier); ech = d.e ?? 1;
    const loin = (q, r, m) => q.x < r.x - m || q.x > r.x + r.l + m || q.y < r.y - m || q.y > r.y + r.h + m;
    for (let y = 4; y < 104; y += 5) for (let x = 4; x < 104; x += 5) {
      const q = versEcran(camera, x + 0.5, y + 0.5);
      if (q.x < 20 || q.y < 20 || q.x > l - 20 || q.y > h - 20 || !places.every(([, r]) => loin(q, r, 20))) continue;   // un point qu'on peut viser, sa goutte hors des panneaux
      for (const [mot, refus] of [['Déjà servie d\'abord : ne plus l\'être', false], ['Tenir ce bras', false], ['Jalon 3 : trop loin', true]]) {
        const etat = refus ? { ...b.etat(), arme: 'route', jalons: [], visee: null, jalonRefuse: { x, y, rang: 3, cause: 'portee' } } : { ...b.etat(), arme: 'dabord', visee: { nom: 'dabord', x, y, mot, refus: false, disque: 0, chemin: null, envoi: false } };
        const S = L.dessiner(b.vue, etat, camera, { largeur: l, hauteur: h, u1: true, echelle: ech, eviter: places.filter(([k]) => PANNEAUX.indexOf(k) < 6).map(([, r]) => r), eviterRessenti: places.map(([, r]) => r) }).ordres;
        const B = boite(refus ? S.jalons.find(j => j.genre === 'refuse').bulle : S.bulle), cas = `${l} × ${h}, ${nom}, palier ${palier}, (${x}, ${y}) à ${JSON.stringify(q)}, « ${mot} » : ${JSON.stringify(B)}`;
        for (const [k, r] of places) assert.ok(!coupent(B, r), `${cas} sous ${k} ${JSON.stringify(r)}`);
        assert.ok(B.x >= 0 && B.y >= 0 && B.x + B.l <= l && B.y + B.h <= h, `${cas} dans la fenêtre`);
        assert.ok(q.x >= B.x - 8 && q.x <= B.x + B.l + 8, `${cas} : au droit du point`); assert.ok(q.y < B.y || q.y > B.y + B.h, `${cas} : elle ne couvre pas le point`);
        lues++; if (Math.abs(B.x + B.l / 2 - q.x) > 2) poussees++;
      }
    }
  }
  assert.ok(lues > 3000 && poussees > 50, `${lues} bulles lues, ${poussees} écartées`);
});

test('161 (i) : la bulle qui cède à l\'étiquette de l\'objectif ne va pas pour autant sous un panneau', () => {
  const camera = { largeurEcran: 823, hauteurEcran: 707 }, E = { x: 400, y: 100, l: 180, h: 24, cachee: false }, panneau = { x: 300, y: 190, l: 200, h: 60 };
  const ceder = eviter => { const o = { bulle: { x: 400, y: 100, l: 120, h: 24 }, yVise: 152 }; cederBulle(o, E, camera, eviter); return o.bulle.y; };
  assert.equal(ceder([]), 204, 'de l\'autre côté du point visé'); assert.equal(ceder([{ ...panneau, x: 470 }]), 204, 'un panneau à côté ne la gêne pas');
  assert.equal(ceder([panneau]), 100, 'elle reste : sous le panneau, elle ne se lirait plus du tout');
});
