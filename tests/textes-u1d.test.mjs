// Lot U1d du J3 (décisions 125 à 127 ; audit de la passe d'interface, M2, tâche U1-13 du § 5) : les textes des feuilles, de
// la carte de lecture et des crans. Sous la grammaire u1, chaque carte et chaque cran commence par une ligne en mots (16 px)
// et met les chiffres dessous (14 px) : carte d'un flocon « Flocon moyen, tenu : 668 S restent » puis « 8 S par pouls » ;
// cran « Franc » (16 px, gras) puis « veines + 3,0 S par pouls ». Aucun mot du moteur (« ronde », « calibre »,
// « concentration », « en amont ») ; les textes passent le lexique (relever) ; chaque chiffre reste lu dans la trame (J3-113).
// Hors de u1 (l'acte II), les textes d'avant restent. (Choix 8 du lot U1c) la feuille d'une rivale dit la borne de l'Humeur.
// Mutations qui doivent faire échouer ces essais : la ligne en mots après les chiffres ; un reste ou un débit écrit d'une
// autre grandeur que la trame ; « concentration » gardée sur la carte u1 ; le cran sans son nom en tête ; « en amont »
// gardé dans la feuille d'une structure sous u1 ; la carte gardée (carteDans) qui diffère de carteDe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  creerLecteur, GI_NUMERO, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, TB_APERCU_CRAN, TB_CRAN,
  ST_NUMERO, ST_LARGEUR, ST_LIGNES,
} from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { disposition, modeleHud, carteDe, panneauPouls, feuilleDe, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { NOMS_CRANS, feuilleRivale, feuilleTraiter } from '../src/interface/textes/acte1.js';
import { classeDe } from '../src/interface/textes/eveil.js';
import { relever } from './aides/lexique.mjs';
import { creerDocument } from './aides/dom.mjs';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const MOTEUR = /\b(ronde|calibre|concentration)\b|en amont/i;
// (corrigé avant le code) l'ancienne forme séparait les milliers d'une espace fine insécable (U+202F) ; les textes du jeu
// les séparent d'une espace insécable (U+00A0, entier de textes/structures.js : « 2 280 »)
const entier = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

// une trame du banc (graine 2, journal du Scripté) au tic `tic`
function trame(nom, tic) {
  const J = lire(`./donnees/j2-${nom}-g2.json`), P = creerPartie(sansS1(lire(`../src/logique/lieux/${nom}.json`)), { graine: 2, journal: J.journal });   // (S1 § 0.4 : journal d'avant les données S1)
  avancerPartie(P, tic);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
function cameraDe(v, L, H) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
const conforme = (t, ou) => { assert.doesNotMatch(t, MOTEUR, `${ou} : « ${t} »`); assert.deepEqual(relever(t), [], `${ou} : « ${t} »`); };

test('U1-13 : la carte de lecture d\'un flocon sous u1 — « Flocon moyen, tenu : 668 S restent » puis « 8 S par pouls », lus dans la trame', () => {
  const v = trame('detour', 3000), L = 823, H = 707, d = disposition(L, H, { j2: true, u1: true }), camera = cameraDe(v, L, H);
  const G = v.gisements;
  let vus = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0 || !(G[b + GI_RESTE] > 0)) continue;
    const p = versEcran(camera, G[b + GI_X] + 0.5, G[b + GI_Y] + 0.5);
    const c = carteDe(v, { x: Math.floor(p.x), y: Math.floor(p.y), doigt: false }, camera, d);
    if (c === null) continue;
    vus++;
    assert.equal(c.mots, 1, 'une ligne en mots en tête');
    assert.match(c.lignes[0], /^Flocon (petit|moyen|riche), (tenu|pas tenu) : .+ S restent$/, c.lignes[0]);
    assert.ok(c.lignes[0].includes(`: ${entier(G[b + GI_RESTE])} S restent`), `le reste lu au champ 14 : ${c.lignes[0]} / ${G[b + GI_RESTE]}`);
    assert.ok(c.lignes[0].startsWith(`Flocon ${['petit', 'moyen', 'riche'][classeDe(G[b + GI_RESTE_INITIAL])]}`), `la classe lue au reste initial : ${c.lignes[0]}`);
    assert.equal(c.lignes[1], `${entier(G[b + GI_DEBIT])} S par pouls`, 'le débit du dernier pouls, lu au champ 14');
    for (const t of c.lignes) conforme(t, 'carte d\'un flocon');
    // la carte gardée (modeleHud avec sa sortie) rend les mêmes lignes
    const m = modeleHud({ vue: v, etat: { lecture: { x: Math.floor(p.x), y: Math.floor(p.y), doigt: false } }, camera, disposition: d }, {});
    assert.deepEqual([...m.lecture.lignes], c.lignes, 'carteDans = carteDe');
    assert.equal(m.lecture.mots, 1);
  }
  assert.ok(vus > 0, 'au moins un flocon révélé lu');
});

test('U1-13 : la carte de lecture d\'une cellule du corps sous u1 commence par des mots, puis ses chiffres ; hors de u1, la carte d\'avant', () => {
  const v = trame('detour', 3000), L = 823, H = 707, camera = cameraDe(v, L, H);
  const du1 = disposition(L, H, { j2: true, u1: true }), d0 = disposition(L, H, { j2: true });
  let corps = 0;
  for (let gy = 0.2; gy < 0.85; gy += 0.05) for (let gx = 0.2; gx < 0.85; gx += 0.05) {
    const lecture = { x: Math.floor(gx * L), y: Math.floor(gy * H), doigt: false };
    const c = carteDe(v, lecture, camera, du1), avant = carteDe(v, lecture, camera, d0);
    // (corrigé avant le code) l'ancienne forme était « if (c === null) continue; » : la grille tombait sur un flocon, dont la
    // ligne en mots porte son reste (« Flocon moyen, tenu : 668 S restent », l'essai précédent) ; les flocons et les
    // taches sont lus par l'essai précédent, celui-ci lit les cellules
    if (c === null || /^(Flocon|Tache) /.test(c.lignes[0])) continue;
    assert.equal(c.mots, 1);
    assert.doesNotMatch(c.lignes[0], /\d/, `la ligne en mots n'a pas de chiffre : ${c.lignes[0]}`);
    for (const t of c.lignes) conforme(t, 'carte d\'une cellule');
    // (avant, la carte du J1 : biomasse, concentration, Stock, calibre)
    assert.match(avant.lignes[0], /^biomasse \d+ %$/);
    assert.match(avant.lignes[1], /^concentration /);
    if (/S par pouls$/.test(c.lignes[1]) && /de ton corps$/.test(c.lignes[0])) corps++;
  }
  assert.ok(corps > 0, 'au moins une cellule du corps dans une veine');
});

test('U1-13 : les crans du panneau Pouls — le nom en tête, puis « veines + 3,0 S par pouls » lu dans la trame ; le cran se dessine en deux lignes sous u1', () => {
  const v = trame('lampe', 2000), notions = [...lire('../src/logique/lieux/lampe.json').notions, ...lire('../src/logique/lieux/lampe.json').aides];
  const p = panneauPouls(v, notions), T = v.tableauBord;
  const R = p.rangees.find(r => r.parametre === 'cran');
  assert.ok(R, 'la rangée du cran');
  const k0 = R.crans.findIndex(c => c.courant), courant = T[TB_APERCU_CRAN + k0];
  assert.ok(k0 >= 0 && Number.isFinite(T[TB_CRAN]));
  R.crans.forEach((c, k) => {
    assert.equal(c.nom, NOMS_CRANS.cran[k]);
    const e = Math.round(10 * (T[TB_APERCU_CRAN + k] - courant)) / 10;
    // (corrigé avant le code) l'ancienne forme écrivait « e === 0 ? '± 0' : … » suivi des chiffres, soit « ± 00,0 » pour le
    // cran tenu : le signe nul est « ± », comme « + » et « − » (ecart de textes/acte1.js : « ± 0,0 »)
    const attendu = `veines ${e === 0 ? '± ' : e > 0 ? '+ ' : '− '}${Math.abs(e).toFixed(1).replace('.', ',')} S par pouls`;
    assert.equal(c.detail, attendu, `cran ${c.nom}`);
    conforme(c.nom, 'nom du cran'); conforme(c.detail, 'chiffres du cran');
  });
  for (const r of p.rangees) for (const c of r.crans) { assert.ok(c.nom && c.detail, `${r.parametre} : nom et chiffres`); conforme(c.nom, r.parametre); conforme(c.detail, r.parametre); }
  // le DOM : sous u1, le bouton du cran porte deux lignes, son nom (classe nom) puis ses chiffres (classe detail)
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707, { u1: true });
  ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: p, fantome: null, pioche: null }, null, null, {}, {});
  // (corrigé avant le code) l'ancienne forme cherchait data-role="cran" : les boutons de l'écran du J2 portent leur nom en
  // data-nom (bouton() d'ecran-j2.js), data-role nomme les conteneurs (le div des crans porte data-role="crans")
  const crans = [];
  (function chercher(e) { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-nom') === 'cran') crans.push(c); chercher(c); } })(document.body);
  assert.ok(crans.length >= 3, `${crans.length} crans`);
  const premier = crans.find(c => c.getAttribute('data-parametre') === 'cran');
  const enfants = premier.children.map(c => [c.className, c.textContent]);
  assert.deepEqual(enfants.slice(0, 2).map(x => x[0]), ['nom', 'detail'], JSON.stringify(enfants));
  assert.equal(enfants[0][1], R.crans[0].nom);
  assert.equal(enfants[1][1], R.crans[0].detail);
});

test('U1-13 : la feuille d\'une structure sous u1 ne dit plus « en amont » ; la feuille d\'une rivale dit la borne de son Humeur (Choix 8 du lot U1c)', () => {
  const v = trame('detour', 3000), notions = [...lire('../src/logique/lieux/detour.json').notions, 'rendre'];
  let vues = 0;
  for (let r = 0; r < ST_LIGNES; r++) {
    const numero = v.structures[r * ST_LARGEUR + ST_NUMERO];
    if (!(numero >= 0)) continue;
    const f = feuilleDe(v, { genre: 'structure', numero, t: 0 }, { notions, u1: true });
    if (f === null) continue;
    vues++;
    for (const t of [...f.vu, ...f.pourquoi]) conforme(t, 'feuille d\'une structure');
  }
  assert.ok(vues > 0, 'au moins une feuille de structure');
  const f = feuilleRivale({ souche: 2, cellules: 40, humeur: 2, u1: true });
  // (S1-2c2, vu aux captures : la feuille d'Azur coupait la ligne entre « + » et « 5 » ; forme d'avant : /au plus \+ 5/, avec une espace ordinaire)
  // (T2b-16, décision 244 ; forme d'avant : « Humeur + 2 envers toi · au plus + 5 ») rien à − 4 et au-dessus ; à − 5 et moins, ce qu'elle change
  assert.ok(![...f.vu, ...f.pourquoi].some(t => /Humeur|en veut/.test(t)), JSON.stringify(f)); assert.ok(feuilleRivale({ souche: 2, cellules: 40, humeur: -5, u1: true }).pourquoi.some(t => /^Azur t'en veut : /.test(t)));
  for (const t of f.vu) assert.deepEqual(relever(t), [], t);
});

// (corrections après la contre-épreuve d'u1d, m3) 3e3813a avait changé la feuille de style des crans sans essai : au banc
// (lampe-26-pouls, 823 × 707), la seconde ligne des chiffres de Curiosité débordait sous le cran, et le relevé du banc ne
// compte un débordement vertical que si l'élément cache ce qui déborde, ce que le cran ne fait pas. Cet essai lit la
// feuille de style : un cran en mots (son nom, puis deux lignes de chiffres, comme la Curiosité) tient, marges comprises,
// dans la hauteur d'un cran de la feuille (cransPouls : HAUTEUR_CRAN = 56 px × e). Forme de 1fa4fd2 (avant 3e3813a) :
// marges de 4 px, nom sur 20 px, chiffres sur 18 px, soit 64 px : l'essai échoue.
import { STYLE, HAUTEUR_CRAN, cransPouls } from '../src/interface/hud.js';
test('U1d, m3 : un cran en mots (nom et deux lignes de chiffres, la Curiosité) tient dans la hauteur d\'un cran de la feuille, à e = 1 et à e = 1,35 ; le cran porte la classe des mots sous u1', () => {
  // le bloc d'une règle de STYLE (son sélecteur exact), ou null
  const regle = sel => { const i = STYLE.indexOf(`${sel} {`); return i < 0 ? null : STYLE.slice(i + sel.length + 2, STYLE.indexOf('}', i)); };
  // une longueur « N px » ou « calc(N px * var(--e, 1)) » à l'échelle e
  const longueur = (v, e) => { const m = /calc\(([\d.]+)px \* var\(--e, 1\)\)/.exec(v); if (m) return Number(m[1]) * e; const n = /^([\d.]+)px$/.exec(v.trim()); assert.ok(n, `longueur illisible : ${v}`); return Number(n[1]); };
  const propriete = (bloc, nom) => { const m = new RegExp(`(?:^|;)\\s*${nom}:\\s*([^;]+)`).exec(bloc); return m ? m[1].trim() : null; };
  const cran = regle('.hud .cran'), mots = regle('.hud .cran.mots'), nom = regle('.hud .cran .nom'), detail = regle('.hud .cran .detail');
  assert.ok(cran && nom && detail, 'les règles du cran');
  // la marge verticale du cran en mots (la sienne, sinon celle du cran) : « haut droite » ou « haut droite bas gauche »
  const marge = propriete(mots ?? '', 'padding') ?? propriete(cran, 'padding');
  const parts = marge.match(/calc\([^)]*\)\)|[\d.]+px/g);
  for (const e of [1, 1.35]) {
    const haut = longueur(parts[0], e), bas = longueur(parts.length >= 3 ? parts[2] : parts[0], e);
    const total = haut + longueur(propriete(nom, 'line-height').match(/calc\([^)]*\)\)|[\d.]+px/g).pop(), e) + 2 * longueur(propriete(detail, 'line-height').match(/calc\([^)]*\)\)|[\d.]+px/g).pop(), e) + bas;
    const d = disposition(e === 1 ? 823 : 1400, e === 1 ? 707 : 966, { j2: true, u1: true });
    const hc = Math.min(...cransPouls(d, ['cran', 'curiosite', 'garde']).map(c => c.h));
    assert.ok(hc >= Math.round(HAUTEUR_CRAN * e), `les crans de la feuille : ${hc} px`);
    assert.ok(total <= hc, `e = ${e} : un cran en mots demande ${total.toFixed(1)} px, la feuille en donne ${hc}`);
  }
  // le cran sous u1 porte la classe des mots (la règle .cran.mots s'applique)
  assert.ok(mots, 'la règle .hud .cran.mots');
  const source = readFileSync(new URL('../src/interface/ecran-j2.js', import.meta.url), 'utf8');
  assert.match(source, /if \(d\.u1 && cr\.nom\) \{ b\.className \+= ' mots';/, 'ecran-j2.js : la classe mots posée sur un cran en mots');
});

// (corrections après la contre-épreuve d'u1d, m4) « au plus + 5 » n'est pas lu dans la trame : HUMEUR_BORNE est écrite dans
// textes/acte1.js, la règle a la sienne dans src/jeu/campagne.js (que l'interface ne peut pas importer, J1-12). La trame
// ne la porte pas, et U1 ne change pas src/logique hors du champ 14 (décision 125 b) : la porter est au directeur
// (lot-u1d.md, corrections). En attendant, cet essai garde les deux égales. Mutation qui le fait échouer : la borne de
// l'écran changée seule (4 ou 6).
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
test('U1d, m4 : la borne de l\'Humeur que l\'écran écrit est celle de la règle (src/jeu/campagne.js)', () => {
  const source = readFileSync(new URL('../src/jeu/campagne.js', import.meta.url), 'utf8');
  const m = /\bHUMEUR_BORNE = (\d+)\b/.exec(source);
  assert.ok(m, 'campagne.js : HUMEUR_BORNE');
  // (T2b-16, décision 244) la feuille d'Azur ne l'écrit plus (formes d'avant : HUMEUR_BORNE de textes/acte1.js, et « au plus + 5 ») ; la feuille Traiter sans la grammaire u1 l'écrit encore
  assert.ok(feuilleTraiter({ souche: 2, humeur: 0 }).pourquoi[1].endsWith(`bornée à + ${m[1]}`));
});
