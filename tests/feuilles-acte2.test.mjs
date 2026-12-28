// J3-88, feuille du gisement à colonie et Retenue (cahier du jalon 3, partie 5 § 10.A et § 2.3 ; lot I1) : toucher la
// source d'un gisement à colonie ouvre sa feuille ; elle dit le reste du gisement (champ 7), la colonie N, le cran tenu,
// l'équilibre N* au rythme prévu et l'épuisement en pouls (champ 38), et porte [Cueillir] [Récolter] [Piller], chacun
// avec son aperçu, si la notion 'retenue' est ouverte dans le lieu. Les autres feuilles du § 2.3 (rivale, épingle avec
// proposition, site, organe, cœur, ambition, pioche passable, objectif) sont aux lots I2 à I4.
// Mesure : trames fabriquées (tests/aides/fabrique-trame.mjs, clé `j3`), ouverture par le contrôle, lecture du modèle
// de feuille (hud.js, feuilleDe) et de la page (ecran-j2.js sur le document factice).
// Seuils (§ 10.A, J3-88) : chaque chiffre de la feuille égale le champ dont il vient ; chaque bouton n'apparaît que si sa
// notion est ouverte ; les aperçus de la Retenue égalent RE_PREVU et RE_EQUILIBRE ; la feuille tient dans 200 px en
// paysage et 344 px en portrait. La hauteur s'estime comme aux essais de l'écran du J2 (tests/ecran-j2.test.mjs) : 8 px
// par signe (largeurTexte), une ligne de 17 px, et la feuille de style du HUD (marges de 10 et 14 px, titres de 20 px,
// boutons de 48 px séparés de 6 px, sections séparées de 14 px ; en portrait, Pourquoi passe sous Vu et Décision, à
// 10 px).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { CRANS_POULS } from '../src/logique/retenue.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { feuilleDe, disposition, creerHud, STYLE } from '../src/interface/hud.js';
import { selectionnerJ2 } from '../src/interface/selection.js';
import { creerControle } from '../src/interface/controle.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { largeurTexte } from '../src/interface/lentilles.js';
import { CRANS_RETENUE, BOUTONS_RETENUE } from '../src/interface/textes/acte2.js';
import { creerDocument } from './aides/dom.mjs';
import { relever } from './aides/lexique.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { bandeau } from '../src/interface/hud.js';
import { duree, dixieme } from '../src/interface/textes/eveil.js';
import { NOMS_NOTIONS } from '../src/logique/lieux/charger.js';
import { virgule as virguleN } from '../src/interface/textes/acte1.js';
import * as A2 from '../src/interface/textes/acte2.js';   // (lot I3) les textes des sites et des organes
import { siteDe } from '../src/interface/vue-ecran.js';
import { nomStructure } from '../src/interface/textes/eveil.js';
/** Le texte dit-il `n` secondes après `mot` : « 54 s », puis « environ 2 min 40 », à dix secondes près ? */
const enSecondes = (t, mot, n) => { const m = new RegExp(`${mot}(?:(\\d+) s|environ (\\d+) min(?: (\\d+))?)`).exec(t.replaceAll('\u00a0', ' ')); return m !== null && Math.abs((m[1] ? +m[1] : 60 * +m[2] + +(m[3] ?? 0)) - n) <= (n < 60 ? 0 : 5); };

const f32 = Math.fround;
const CARTE = [
  '############',
  '#1111......#',
  '#1111......#',
  '#11........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
const W = 12, H = 8;
// les lignes du champ 7 et du champ 38 vont ensemble : la ligne r de l'un est la ligne r de l'autre
const GISEMENTS = [
  { numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 },
  { numero: 3, x: 8, y: 5, reste: 40, rayon: 2 },
  { numero: 1, x: 4, y: 5, reste: 33.3, rayon: 2 },
];
// [cran, plafond, colonie, équilibre, épuisement, prévu]
const RETENUE = [
  [1, 4, 80.5, 79.6, -1, 3.94],
  null,
  [2, -1, 33.3, -1, 17, 6.46],
];
const TOUTES = ['appel', 'retenue'];

function vue(o = {}) {
  return creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic: 600, revele: true, gisements: o.gisements ?? GISEMENTS,
    coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }],
    j3: { retenue: o.retenue ?? RETENUE },
  }));
}
const ligneDe = (v, numero) => { for (let r = 0; r < F.GI_LIGNES; r++) if (v.gisements[r * F.GI_LARGEUR + F.GI_NUMERO] === numero) return r; return -1; };
const champ38 = (v, r, c) => v.retenue[r * F.RE_LARGEUR + c];
// (refondu à la tâche I1b : l'aperçu de N* et [Appel] comptent ; forme d'avant : « [...f.vu, ...f.pourquoi,
// ...f.decisions.flatMap(d => [d.texte, d.apercu])] »)
const textes = f => [...f.vu, ...f.pourquoi, ...f.decisions.flatMap(d => [d.texte, d.apercu, d.apercuEquilibre].filter(t => t !== undefined)), ...(f.appel ? [f.appel.texte] : [])];
const virgule = x => String(Math.round(10 * x) / 10).replace('.', ',');

test('J3-88 (gisement) : chaque chiffre de la feuille égale le champ dont il vient (champs 7 et 38)', () => {
  const v = vue();
  for (const numero of [0, 1]) {
    const r = ligneDe(v, numero), f = feuilleDe(v, { genre: 'gisement', numero }, { notions: TOUTES });
    assert.ok(f, `gisement ${numero} : une feuille`);
    assert.equal(f.genre, 'gisement');
    const g = f.gisement, reste = v.gisements[r * F.GI_LARGEUR + F.GI_RESTE];
    assert.deepEqual(g, {
      numero, reste, cran: champ38(v, r, F.RE_CRAN), plafond: champ38(v, r, F.RE_PLAFOND), colonie: champ38(v, r, F.RE_COLONIE),
      equilibre: champ38(v, r, F.RE_EQUILIBRE), epuisement: champ38(v, r, F.RE_EPUISEMENT), prevu: champ38(v, r, F.RE_PREVU),
    }, `gisement ${numero} : les nombres de la feuille`);
    assert.equal(reste, f32(GISEMENTS[r].reste));
    const t = [...f.vu, ...f.pourquoi].join('\n');
    assert.ok(t.includes(`reste ${Math.round(reste)} P`), `gisement ${numero} : le reste écrit (${t})`);
    assert.ok(t.includes(`colonie : ${Math.round(g.colonie)} P`), `gisement ${numero} : la colonie écrite`);
    assert.ok(t.includes(`Retenue ${BOUTONS_RETENUE[CRANS_RETENUE[g.cran]]}`), `gisement ${numero} : le cran tenu écrit`);
    assert.ok(g.equilibre < 0 ? t.includes('aucun équilibre') : t.includes(`tient à ${Math.round(g.equilibre)} P`), `gisement ${numero} : l'équilibre écrit`);
    // (refondu au lot S1-1d, S1-07 : « lysat » est un mot du code. Forme d'avant : « 'jamais lysat' » et « `Lysat dans ${…} pouls` »)
    assert.ok(g.epuisement < 0 ? t.includes('elle ne s\'épuise pas') : enSecondes(t, 'Vide dans ', 6 * Math.round(g.epuisement)), `gisement ${numero} : l'épuisement écrit (${t})`);
  }
  // un gisement sans colonie (ligne du champ 38 à −1) n'a pas de feuille de Retenue ; un numéro absent non plus
  assert.equal(feuilleDe(v, { genre: 'gisement', numero: 3 }, { notions: TOUTES }), null);
  assert.equal(feuilleDe(v, { genre: 'gisement', numero: 9 }, { notions: TOUTES }), null);
});

test('J3-88 (Retenue) : les aperçus égalent RE_PREVU et RE_EQUILIBRE ; chaque bouton porte le plafond de son cran (RE_POULS = CRANS_POULS)', () => {
  assert.deepEqual(F.RE_POULS, CRANS_POULS.map(p => (p === Infinity ? -1 : p)), 'la table des plafonds de l\'écran égale celle de la règle');
  const v = vue();
  for (const numero of [0, 1]) {
    const r = ligneDe(v, numero), f = feuilleDe(v, { genre: 'gisement', numero }, { notions: TOUTES });
    const prevu = champ38(v, r, F.RE_PREVU), equilibre = champ38(v, r, F.RE_EQUILIBRE), cran = champ38(v, r, F.RE_CRAN);
    assert.deepEqual(f.apercu, { cran, prevu, equilibre }, `gisement ${numero} : l'aperçu du champ 38`);
    const t = f.pourquoi.join('\n');
    // (T3-6, exigence du directeur sur [Piller]) sous [Piller], sur une colonie que tu ne couvres pas entière, « environ » et des P entiers : le prévu n'y tombe à 10 % près que quatre fois sur cinq. Forme d'avant : « prévu » au dixième partout
    assert.ok(t.includes(cran === 2 ? `environ ${Math.round(prevu)} P par pouls` : `prévu ${virgule(prevu)} P par pouls`), `gisement ${numero} : le P prévu écrit (${t})`);
    assert.deepEqual(f.decisions.map(d => d.nom), [...CRANS_RETENUE], 'Cueillir, Récolter, Piller');
    assert.deepEqual(f.decisions.map(d => d.texte), CRANS_RETENUE.map(n => BOUTONS_RETENUE[n]));
    assert.deepEqual(f.decisions.map(d => d.cran), [0, 1, 2]);
    assert.deepEqual(f.decisions.map(d => d.plafond), F.RE_POULS, 'le plafond de chaque cran');
    // refondu à la tâche I1b du J3 (décision 82 d : chaque bouton porte son plafond et son N* ; le plafond s'écrit sur une
    // ligne plus courte, N* sur la suivante, essai de la décision 82 d plus bas) ; forme d'avant : « ['2 P par pouls au
    // plus', '4 P par pouls au plus', 'sans plafond'] »
    assert.deepEqual(f.decisions.map(d => d.apercu), ['≤ 2 P par pouls', '≤ 4 P par pouls', 'sans plafond']);
    assert.deepEqual(f.decisions.map(d => d.tenu), [0, 1, 2].map(k => k === cran), 'le cran tenu est marqué');
    assert.equal(f.decisions[cran].plafond, champ38(v, r, F.RE_PLAFOND), 'le plafond du cran tenu égale RE_PLAFOND');
  }
});

test('J3-88 (Retenue) : les boutons n\'apparaissent que si la notion retenue est ouverte dans le lieu', () => {
  const v = vue();
  const sans = feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions: ['appel'] });
  assert.ok(sans && sans.vu.length > 0, 'la feuille s\'ouvre quand même');
  assert.deepEqual(sans.decisions, [], 'aucun bouton sans la notion retenue');
  assert.equal(sans.decision, null);
  const avec = feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions: TOUTES });
  assert.equal(avec.decisions.length, 3);
  assert.equal(avec.decision, avec.decisions[0]);
});

// Refondu à la tâche I1b du J3 (décision 82 d et f : chaque bouton de la Retenue porte son plafond et son N* sur deux
// lignes d'aperçu, et la feuille porte [Appel]). Les boutons à aperçu se rangent sur deux colonnes (data-grille="1" sur la
// feuille, CSS grid) ; au portrait, Vu, puis les boutons, puis Pourquoi, chacun sur toute la largeur. Un bouton fait 48 px
// au moins, 17 px par ligne (nom, plafond, N*). Forme d'avant : boutons empilés en une colonne, « const n =
// f.decisions.length, lBouton = Math.max(96, 2 * MARGE_H + Math.max(...f.decisions.flatMap(d => [largeurTexte(d.texte),
// largeurTexte(d.apercu)]))) ; const hDecision = TITRE + n * BOUTON + (n - 1) * ECART_BOUTONS », et au portrait « h = 2 *
// MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), hDecision) + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile) » avec
// « lVu = utile - lBouton - ECART ».
test('J3-88 (gisement) : la feuille tient dans 200 px en paysage et 344 px en portrait, ses textes passent le lexique', () => {
  // la feuille de style lue : marges de la feuille, boutons, la grille des boutons à aperçu
  const regle = nom => new RegExp(`\\.hud ${nom.replace(/\./g, '\\.')} \\{([^}]*)\\}`).exec(STYLE)?.[1] ?? '';
  assert.match(regle('.feuille'), /padding: 10px 14px/); assert.match(regle('.feuille'), /gap: 14px/);
  assert.match(regle('.feuille .action'), /min-height: 48px/); assert.match(regle('.feuille .action'), /min-width: 96px/);
  assert.ok(STYLE.includes('.hud .feuille-j2[data-grille="1"] section.decision > div { display: grid; grid-template-columns: repeat(2, max-content); gap: 6px; }'), 'la grille des boutons à aperçu');
  assert.ok(STYLE.includes('.hud .feuille-j2[data-forme="portrait"][data-grille="1"] section.vu { flex: 1 0 100%; }'), 'au portrait, Vu sur toute la largeur');
  assert.ok(STYLE.includes('.hud .feuille-j2[data-forme="portrait"][data-grille="1"] section.decision { flex: 1 0 100%; order: 2; }'), 'au portrait, les boutons sous Vu');
  const LIGNE = 17, TITRE = 20, BOUTON = 48, ECART_BOUTONS = 6, ECART = 14, MARGE_V = 10, MARGE_H = 14;
  const lignes = (liste, l) => liste.reduce((n, t) => n + Math.max(1, Math.ceil(largeurTexte(t) / Math.max(1, l))), 0);
  // les cas les plus longs : de grands nombres, le P prévu à une décimale, l'épuisement au plus long, N* à cinq chiffres
  const cas = [
    vue(),
    vue({ gisements: [{ numero: 0, x: 8, y: 2, reste: 99999, rayon: 2 }], retenue: [[0, 2, 99999, 99999, 600, 12.5, 99999, 99999, 99999]] }),
    vue({ gisements: [{ numero: 0, x: 8, y: 2, reste: 99999, rayon: 2 }], retenue: [[2, -1, 99999, -1, 600, 99.9, -1, -1, -1]] }),
  ];
  let vues = 0;
  for (const [k, v] of cas.entries()) for (const numero of k === 0 ? [0, 1] : [0]) {
    const f = feuilleDe(v, { genre: 'gisement', numero }, { notions: TOUTES });
    assert.ok(f, `cas ${k}, gisement ${numero} : une feuille`);
    vues++;
    assert.deepEqual(textes(f).flatMap(t => relever(t)), [], `lexique : ${JSON.stringify(textes(f))}`);
    const boutons = [...f.decisions, ...(f.appel ? [f.appel] : [])], grille = boutons.some(b => b.apercu !== undefined);
    const textesBouton = b => [b.texte, b.apercu, b.apercuEquilibre].filter(t => t !== undefined);
    const lBouton = Math.max(96, 2 * MARGE_H + Math.max(...boutons.flatMap(b => textesBouton(b).map(largeurTexte))));
    const hBouton = b => Math.max(BOUTON, LIGNE * textesBouton(b).length);
    const colonnes = grille ? 2 : 1, rangees = Math.ceil(boutons.length / colonnes), G = colonnes * lBouton + (colonnes - 1) * ECART_BOUTONS;
    let hDecision = TITRE + (rangees - 1) * ECART_BOUTONS;
    for (let r = 0; r < rangees; r++) hDecision += Math.max(...boutons.slice(r * colonnes, (r + 1) * colonnes).map(hBouton));
    for (const [forme, L, Hc] of [['paysage', 823, 707], ['portrait', 369, 905]]) {
      const p = disposition(L, Hc, { j2: true }).places.feuille, utile = p.l - 2 * MARGE_H;
      let h;
      if (forme === 'paysage') {
        const reste = utile - G - 2 * ECART, lVu = reste / 3, lPourquoi = 2 * reste / 3;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), TITRE + LIGNE * lignes(f.pourquoi, lPourquoi), hDecision);
      } else if (grille) {
        h = 2 * MARGE_V + TITRE + LIGNE * lignes(f.vu, utile) + 10 + hDecision + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      } else {
        const lVu = utile - G - ECART;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), hDecision) + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      }
      assert.ok(h <= p.h, `${forme} : ${h} px ≤ ${p.h} px (${JSON.stringify(f.vu)} ; ${JSON.stringify(f.pourquoi)})`);
      assert.equal(p.h, forme === 'paysage' ? 200 : 344);
    }
  }
  assert.equal(vues, 4, 'quatre feuilles mesurées');
});

function banc(notions = TOUTES, retenue = RETENUE) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c) }), lecteur = creerLecteur();
  let t = 1000;
  const b = {
    camera, ctl, soumis,
    trame(r = retenue) { ctl.trame(lecteur.lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: r } }))); return b; },
    toucher(x, y) { const p = versEcran(camera, x + 0.5, y + 0.5); ctl.gestes.pointeur({ phase: 'bas', id: 1, x: p.x, y: p.y, t, genre: 'doigt', bouton: 0 }); t += 50; ctl.image(t, 0.05); ctl.gestes.pointeur({ phase: 'haut', id: 1, x: p.x, y: p.y, t, genre: 'doigt', bouton: 0 }); t += 50; ctl.image(t, 0.05); },
  };
  return b.trame();
}

test('J3-88 (gisement) : toucher la source d\'un gisement à colonie ouvre sa feuille ; sans colonie, pas de feuille de Retenue', () => {
  const v = vue();
  // la sélection : un candidat gisement sur la source d'une colonie, aucun sur un gisement sans colonie
  const s = selectionnerJ2(v, 8.5, 2.5, 60, 14).candidats.find(c => c.genre === 'gisement');
  assert.ok(s, 'un candidat gisement');
  assert.deepEqual([s.numero, s.rang, s.x, s.y], [0, 0, 8, 2]);
  assert.equal(selectionnerJ2(v, 8.5, 5.5, 60, 14).candidats.some(c => c.genre === 'gisement'), false, 'pas de candidat sans colonie');
  // le contrôle : la feuille du gisement à colonie
  const b = banc();
  b.toucher(8, 2);
  const e = b.ctl.etat().feuille;
  assert.ok(e && e.genre === 'gisement' && e.numero === 0, `feuille ouverte : ${JSON.stringify(e)}`);
  assert.deepEqual(b.soumis, [], 'aucune commande au toucher');
  // la colonie disparue à la trame suivante : la feuille se ferme
  b.trame([null, null, RETENUE[2]]);
  assert.equal(b.ctl.etat().feuille, null, 'la feuille se ferme quand la colonie disparaît');
});

test('J3-88 (gisement) : la page pose les boutons de la Retenue avec leur aperçu, le cran tenu marqué, et un toucher passe au contrôle', () => {
  const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, test) => { const l = []; for (const c of e.children ?? []) { if (test(c)) l.push(c); l.push(...cherche(c, test)); } return l; };
  const v = vue(), f = feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions: TOUTES });
  ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: f, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  const boutons = cherche(hud.racine, c => c.getAttribute && CRANS_RETENUE.includes(c.getAttribute('data-nom')));
  assert.deepEqual(boutons.map(b => b.getAttribute('data-nom')), [...CRANS_RETENUE]);
  assert.deepEqual(boutons.map(b => b.getAttribute('data-tenu')), ['0', '1', '0'], 'Récolter tenu');
  for (const [k, b] of boutons.entries()) {
    assert.ok(b.textContent.includes(f.decisions[k].texte) && b.textContent.includes(f.decisions[k].apercu), `bouton ${k} : « ${b.textContent} »`);
  }
  boutons[0].declencher('click');
  assert.deepEqual(appels.at(-1), ['cueillir']);
});

// Contre-épreuve du lot I1 (docs/v2/j3/contre-i1.md, mineur m1 ; mutation C3 qui survivait) : le gisement à colonie est
// un candidat « au rang de la structure, avant elle » (partie 5 § 3.4). Une structure (un Tronc, trame d'Éveil) passe sur
// la source d'une colonie : au toucher de la source, le candidat gisement vient avant la structure, après l'épingle et le
// cœur s'ils sont dans l'aimant. Mutation qui le fait échouer : les gisements à colonie poussés après les structures
// (C.push(...colonies) au lieu de l'insertion avant la première structure, selectionnerJ2).
test('J3-88 (gisement) : une structure sur la source d\'une colonie — le candidat gisement vient avant la structure (partie 5 § 3.4)', async () => {
  const { trameEveil, segment } = await import('./aides/eveil-trame.mjs');
  const corps = [...segment(52, 52, 66, 52), [52, 51], [52, 53], [51, 52]];
  // la ligne 0 du champ 7 (gisement 5, source en (60, 52), sous le Tronc) et sa ligne du champ 38 : une colonie
  const v = creerLecteur().lire(trameEveil({
    corps, structures: [{ numero: 7, t: 'tronc', cellules: segment(52, 52, 66, 52) }], epingles: [],
    gisements: [{ numero: 5, x: 60, y: 52, reste: 80, rayon: 1 }], j3: { retenue: [[1, 4, 40, 79.6, -1, 3.9]] },
  }));
  const genres = s => s.candidats.map(c => c.genre);
  const s = selectionnerJ2(v, 60.5, 52.5, 7.07, 14), g = genres(s);
  assert.ok(g.includes('gisement') && g.includes('structure'), `les deux candidats : ${g.join(', ')}`);
  assert.ok(g.indexOf('gisement') < g.indexOf('structure'), `le gisement à colonie avant la structure : ${g.join(', ')}`);
  const c = s.candidats[g.indexOf('gisement')];
  assert.deepEqual([c.numero, c.x, c.y], [5, 60, 52]);
  // sans colonie (ligne du champ 38 à −1), la structure seule
  const w = creerLecteur().lire(trameEveil({
    corps, structures: [{ numero: 7, t: 'tronc', cellules: segment(52, 52, 66, 52) }], epingles: [],
    gisements: [{ numero: 5, x: 60, y: 52, reste: 80, rayon: 1 }], j3: { retenue: [null] },
  }));
  assert.deepEqual(genres(selectionnerJ2(w, 60.5, 52.5, 7.07, 14)).filter(x => x === 'gisement' || x === 'structure'), ['structure']);
});

// Décision 82 (d) du cahier du J3 (tâche I1b ; partie 5 § 2.3 : « [Cueillir] [Récolter] [Piller], chacun avec son aperçu (P
// par pouls au plus, équilibre : 2 P et 105 P, 4 P et 80 P, sans plafond et aucun) ») : chaque bouton porte son plafond
// (RE_POULS) et son N* (RE_EQ_0 à RE_EQ_2 du champ 38, lus par equilibreCran) : `equilibre` le nombre, `apercuEquilibre`
// le texte (« équilibre 105 P », « aucun équilibre » à −1) ; la page les montre l'un sous l'autre dans le bouton.
test('décision 82 (d) : chaque bouton de la Retenue porte son plafond et son N* (RE_EQ_0 à RE_EQ_2), à la feuille et à la page', () => {
  const RE = [[1, 4, 80.5, 79.6, -1, 3.94, 104.72135925292969, 80, -1], null, [2, -1, 33.3, -1, 17, 6.46, 104.72, 80, 61.5]];
  const v = vue({ retenue: RE });
  for (const numero of [0, 1]) {
    const r = ligneDe(v, numero), f = feuilleDe(v, { genre: 'gisement', numero }, { notions: TOUTES });
    const eq = [0, 1, 2].map(k => champ38(v, r, F.RE_EQ_0 + k));
    assert.deepEqual(f.decisions.map(d => d.equilibre), eq, `gisement ${numero} : N* de chaque cran`);
    assert.deepEqual(f.decisions.map(d => d.plafond), F.RE_POULS, `gisement ${numero} : le plafond de chaque cran`);
    assert.deepEqual(f.decisions.map(d => d.apercuEquilibre), eq.map(e => (e < 0 ? 'aucun équilibre' : `équilibre ${Math.round(e)} P`)), `gisement ${numero} : l'aperçu de N*`);
  }
  // les chiffres du cahier : 2 P et 105 P, 4 P et 80 P, sans plafond et aucun
  const f = feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions: TOUTES });
  assert.deepEqual(f.decisions.map(d => [d.apercu, d.apercuEquilibre]), [['≤ 2 P par pouls', 'équilibre 105 P'], ['≤ 4 P par pouls', 'équilibre 80 P'], ['sans plafond', 'aucun équilibre']]);
  // la page : les deux lignes d'aperçu dans chaque bouton, et la grille posée sur la feuille
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, t) => { const l = []; for (const c of e.children ?? []) { if (t(c)) l.push(c); l.push(...cherche(c, t)); } return l; };
  ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: f, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  const boutons = cherche(hud.racine, c => c.getAttribute && CRANS_RETENUE.includes(c.getAttribute('data-nom')));
  assert.equal(boutons.length, 3);
  for (const [k, b] of boutons.entries()) {
    const spans = cherche(b, c => c.getAttribute && (c.getAttribute('data-role') === 'apercu' || c.getAttribute('data-role') === 'equilibre'));
    assert.deepEqual(spans.map(s => s.textContent), [f.decisions[k].apercu, f.decisions[k].apercuEquilibre], `bouton ${k} : plafond puis N*`);
  }
  const feuille = cherche(hud.racine, c => c.getAttribute && c.getAttribute('data-role') === 'feuille')[0];
  assert.equal(feuille.getAttribute('data-grille'), '1', 'les boutons à aperçu sur deux colonnes');
  // une feuille sans aperçu (une structure du J2) n'a pas la grille
  ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: { genre: 'structure', vu: [], pourquoi: [], decision: null, decisions: [{ nom: 'trancher', texte: 'Trancher' }] }, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  assert.equal(feuille.getAttribute('data-grille'), '0');
});

// Décision 85 (c) du cahier du J3 (mineur m1 de docs/v2/j3/contre-i1b.md) : garde contre un cache figé. N* change à
// chaque fin de pouls (la demande du dernier pouls) sans que le nom, le plafond ni le cran tenu changent : deux images de
// la même feuille qui ne diffèrent que par N* du cran 0 (105 P, puis 99 P) ; la page relit la seconde ligne d'aperçu du
// bouton [Cueillir]. Mutation qui fait échouer l'essai (I1m1 de tools/sondes/mutations-e1.mjs, X3 de contre-i1b) : la clé
// du cache des boutons sans N* (poser(cleDecisions, D[k].apercuEquilibre) ôté).
test('décision 85 (c) : deux images de la feuille qui ne diffèrent que par N* : la page montre le N* de la seconde (aucun cache figé)', () => {
  const ligne = eq0 => [[1, 4, 80.5, 79.6, -1, 3.94, eq0, 80, -1]];
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, t) => { const l = []; for (const c of e.children ?? []) { if (t(c)) l.push(c); l.push(...cherche(c, t)); } return l; };
  const lue = () => {
    const b = cherche(hud.racine, c => c.getAttribute && c.getAttribute('data-nom') === CRANS_RETENUE[0])[0];
    return cherche(b, c => c.getAttribute && c.getAttribute('data-role') === 'equilibre').map(x => x.textContent);
  };
  const feuilles = [104.72135925292969, 99].map(eq0 => feuilleDe(vue({ retenue: ligne(eq0) }), { genre: 'gisement', numero: 0 }, { notions: TOUTES }));
  // les deux feuilles ne diffèrent que par N* du cran 0
  const sansNd = d => (d === null || d === undefined ? d : { ...d, equilibre: 0, apercuEquilibre: '' });
  const sansN = f => JSON.stringify({ ...f, decision: sansNd(f.decision), decisions: f.decisions.map(sansNd) });
  assert.equal(sansN(feuilles[0]), sansN(feuilles[1]), 'seul N* change');
  assert.deepEqual(feuilles.map(f => f.decisions[0].apercuEquilibre), ['équilibre 105 P', 'équilibre 99 P']);
  const image = f => ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: f, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  image(feuilles[0]);
  assert.deepEqual(lue(), ['équilibre 105 P'], 'première image');
  image(feuilles[1]);
  assert.deepEqual(lue(), ['équilibre 99 P'], 'seconde image : le N* neuf');
});

// Décision 82 (f) du cahier du J3 (tâche I1b ; point 6 du § 6 de docs/v2/j3/lot-i1.md) : toucher une colonie ouvre sa
// feuille (gardé) ; la feuille porte un bouton [Appel] qui pose l'Appel sur le gisement (son centre, champ 7, type
// « gisement »), pour que le geste du J2 reste à un toucher de plus (2 touchers). Il est sur la feuille avec ou sans la
// notion retenue ; sans jeton libre, il ouvre la question, comme tout Appel (rien n'est remplacé en silence) ; la feuille
// se ferme. Hors d'une feuille de gisement, [Appel] est refusé. La page le pose dans la section Décision.
test('décision 82 (f) : la feuille du gisement à colonie porte [Appel], qui pose l\'Appel sur le gisement en 2 touchers', () => {
  const v = vue();
  for (const notions of [TOUTES, ['appel']]) {
    const f = feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions });
    assert.deepEqual(f.appel, { nom: 'appel', texte: 'Appel' }, `[Appel] avec les notions ${notions.join(', ')}`);
  }
  assert.deepEqual(relever('Appel'), []);
  // le contrôle : toucher la source (1), [Appel] (2)
  const b = banc();
  b.toucher(8, 2);
  assert.equal(b.ctl.etat().feuille?.genre, 'gisement');
  assert.equal(b.ctl.bouton('appel'), true);
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 8, y: 2, typeAppel: 'gisement' }], 'un Appel sur le centre du gisement 0');
  assert.equal(b.ctl.etat().feuille, null, 'la feuille se ferme');
  assert.ok(!b.ctl.bouton('appel'), 'hors d\'une feuille de gisement, [Appel] est refusé');
  assert.equal(b.soumis.length, 1);
  // sans jeton libre : la question, aucune commande
  const c = banc();
  c.ctl.trame(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 0 }, j3: { retenue: RETENUE } })));
  c.toucher(8, 2);
  assert.equal(c.ctl.etat().feuille?.genre, 'gisement');
  assert.equal(c.ctl.bouton('appel'), true);
  assert.deepEqual(c.soumis, [], 'sans jeton libre, rien n\'est soumis');
  assert.ok(c.ctl.etat().question, 'la question s\'ouvre');
  // la page : le bouton dans la section Décision, après les crans ; un toucher passe au contrôle
  const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, t) => { const l = []; for (const x of e.children ?? []) { if (t(x)) l.push(x); l.push(...cherche(x, t)); } return l; };
  for (const notions of [TOUTES, ['appel']]) {
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: feuilleDe(v, { genre: 'gisement', numero: 0 }, { notions }), pouls: null, fantome: null, pioche: null }, null, null, {}, {});
    const section = cherche(hud.racine, x => x.getAttribute && x.getAttribute('data-role') === 'decisions')[0];
    assert.equal(section.hidden, false, `la section Décision est montrée (${notions.join(', ')})`);
    const noms = cherche(section, x => x.getAttribute && x.getAttribute('data-nom')).map(x => x.getAttribute('data-nom'));
    assert.deepEqual(noms, notions === TOUTES ? [...CRANS_RETENUE, 'appel'] : ['appel']);
    const a = cherche(section, x => x.getAttribute && x.getAttribute('data-nom') === 'appel')[0];
    assert.equal(a.textContent, 'Appel');
    a.declencher('click');
    assert.deepEqual(appels.at(-1), ['appel']);
  }
});

// ---------------------------------------------------------------- lot I2b : la feuille du cœur (§ 2.3, champs 11 et 45)
// J3-88 (cœur), lot I2b (décision 92 h) : toucher le cœur ouvre sa feuille ; à l'acte II (K ≥ 2) elle dit le trésor sur le
// plafond, repu ou affamé, la faim (CO_FAIM, pouls de suite sous le seuil) et porte [Déplacer le cœur] si la notion
// deplacerCoeur est ouverte dans le lieu. Le fantôme du déplacement (fantôme en attente) écrit ses chiffres du champ 45 :
// pas (AA_K1), pas restants à la fin du fantôme (AA_X), coût en S × 1 000 (AA_COUT), refus prévu (AA_RAISON). Après
// [Déplacer le cœur], la feuille attend la cible ; un toucher hors du corps l'annule avec le refus écrit « hors du corps »
// (§ 3.3). Mutations qui doivent faire échouer ces essais : le bouton sans la notion ; le coût lu en S au lieu de S × 1 000.
const NOTIONS_COEUR = ['appel', 'retenue', 'deplacerCoeur'];
const COEUR = { x: 1, y: 1, tresor: [40.4, 12, 0], plafond: [120, 60, 0], faim: 2 };
function vueCoeur(o = {}) {
  return creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS,
    coeurs: [{ ...COEUR, ...(o.coeur ?? {}) }],
    j3: { retenue: RETENUE, ...(o.apercuActe ? { apercuActe: o.apercuActe } : {}) },
  }));
}
const textesCoeur = f => [...f.vu, ...f.pourquoi, ...f.decisions.map(d => d.texte)];

test('J3-88 (cœur) : chaque chiffre de la feuille du cœur égale le champ 11 ; [Déplacer le cœur] seulement avec la notion deplacerCoeur', () => {
  for (const coeur of [{}, { repu: 1, faim: 0 }, { faim: 3 }, { faim: 7, tresor: [0.4, 99.6, 0] }]) {
    const v = vueCoeur({ coeur }), C = v.coeurs;
    const f = feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
    assert.ok(f && f.genre === 'coeur', 'une feuille');
    assert.deepEqual(f.coeur, { rang: 0, tresor: C[F.CO_TRESOR], plafond: C[F.CO_PLAFOND], repu: (C[F.CO_REPU] & 1) === 1, faim: C[F.CO_FAIM] }, `les nombres de la feuille (${JSON.stringify(coeur)})`);
    const t = [...f.vu, ...f.pourquoi].join('\n');
    assert.ok(t.includes(`${Math.round(C[F.CO_TRESOR])} / ${Math.round(C[F.CO_PLAFOND])}`), `le trésor sur le plafond écrit (${t})`);
    assert.ok(enSecondes(t, 'Faim : ', 6 * C[F.CO_FAIM]), `la faim écrite (${t})`);
    assert.deepEqual(f.decisions.map(d => [d.nom, d.texte]), [['deplacerCoeur', 'Déplacer le cœur']]);
    assert.equal(f.apercu, null, 'aucun aperçu hors du fantôme');
  }
  const sans = feuilleDe(vueCoeur(), { genre: 'coeur', rang: 0 }, { notions: ['appel', 'retenue'] });
  assert.ok(sans && sans.vu.length > 0, 'la feuille s\'ouvre sans la notion');
  assert.deepEqual(sans.decisions, [], 'aucun bouton sans la notion deplacerCoeur');
  assert.equal(feuilleDe(vueCoeur(), { genre: 'coeur', rang: 2 }, { notions: NOTIONS_COEUR }), null, 'un rang sans cœur : pas de feuille');
});

test('J3-88 (cœur) : le fantôme du déplacement écrit pas, pas restants, coût et refus prévu du champ 45 ; la cible attendue et le refus « hors du corps »', () => {
  // [code, cible, k1, x, k2, y, coût en S × 1 000, raison]
  // (refondu à la tâche S1-2c2, décision 169 b : la fiche dit le prix et la durée du moment, « 10 S, 5 s », par le y du champ 45, les tics par
  // pas ; forme d'avant : « 5, 3, 0, 0, 10000 », l'aperçu sans `rythme`, et « coût 10 S » écrit)
  // (refondu à la tâche S1-2f, décision 186 a : le y du champ 45 porte la durée de l'ordre à l'arrivée, la fiche dit ce que tu as, et les pas restants
  // d'un pouls ne s'y écrivent plus : la durée entière les remplace ; formes d'avant : « rythme: … », « 5 pas · 10 S, 5 s » et « 3 pas restants »)
  const AA = [F.COMMANDES.deplacerCoeur, 2 * W + 3, 5, 3, 0, 50, 10000, 0];
  const v = vueCoeur({ apercuActe: AA });
  const f = feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
  assert.deepEqual(f.apercu, { cible: v.apercuActe[F.AA_CIBLE], pas: v.apercuActe[F.AA_K1], restants: v.apercuActe[F.AA_X], duree: v.apercuActe[F.AA_Y], cout: v.apercuActe[F.AA_COUT], raison: v.apercuActe[F.AA_RAISON] });
  const t = f.pourquoi.join('\n');
  assert.ok(t.replaceAll('\u00a0', ' ').includes(`5 pas · 10 S, tu en as ${Math.round(v.coeurs[F.CO_TRESOR])} · 5 s`), `pas, prix, Trésor et durée écrits (${t})`);
  assert.ok(!t.includes('restants'), `les pas restants d'un pouls ne s'écrivent plus (${t})`);
  // en calcul (x = −1) : ni pas restants, ni « 0 »
  const calc = feuilleDe(vueCoeur({ apercuActe: [AA[0], AA[1], 5, -1, 0, 0, 10000, 0] }), { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
  assert.ok(!calc.pourquoi.join('\n').includes('restants') && calc.pourquoi.join('\n').includes('durée en calcul'), 'en calcul, pas de pas restants, et la durée se dit en calcul');
  // refus prévu (raison 18, cible hors du corps) : le refus écrit, sans coût
  const refus = feuilleDe(vueCoeur({ apercuActe: [AA[0], AA[1], 0, 0, 0, 0, 0, F.RAISONS.cibleInvalide] }), { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
  // (refondu au lot S1-1d, S1-04 : le texte est celui de la règle ; forme d'avant, ici et plus bas : « includes('Hors du corps') »)
  assert.ok(refus.pourquoi.join('\n').includes('Ton cœur ne peut pas aller là : aucun passage n\'y mène.'), `le refus prévu écrit (${refus.pourquoi})`);
  // (S1-2c2 : le prix ne s'écrit plus « coût » ; forme d'avant : « !includes('coût') » seul)
  assert.ok(!/coût|gratuit|\d S,|tu en as/.test(refus.pourquoi.join('\n')), 'pas de prix pour un refus');
  // un autre acte au champ 45 : pas d'aperçu dans la feuille du cœur
  assert.equal(feuilleDe(vueCoeur({ apercuActe: [99, 0, 1, 1, 0, 0, 0, 0] }), { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR }).apercu, null);
  // la feuille attend sa cible ; un toucher hors du corps l'annule avec le refus écrit
  const attente = feuilleDe(v, { genre: 'coeur', rang: 0, cible: 'attente' }, { notions: NOTIONS_COEUR });
  // (décision 230 a, lot T3-1) formes d'avant : « Touche la cellule de ton corps », et au refus « Trop loin : ton cœur n'atteint que les cellules éclairées. »
  assert.ok(attente.pourquoi.join('\n').includes('Touche où mener le cœur, même plus loin que ton corps.'), `la cible attendue (${attente.pourquoi})`);
  const hors = feuilleDe(v, { genre: 'coeur', rang: 0, refus: 'horsCorps' }, { notions: NOTIONS_COEUR });
  assert.ok(hors.pourquoi.join('\n').includes('Ton cœur ne peut pas aller là : aucun passage n\'y mène.'), `le refus « hors du corps » (${hors.pourquoi})`);
});

test('J3-88 (cœur) : la feuille du cœur tient dans 200 px en paysage et 344 px en portrait, ses textes passent le lexique', () => {
  const LIGNE = 17, TITRE = 20, BOUTON = 48, ECART = 14, MARGE_V = 10, MARGE_H = 14;
  const lignes = (liste, l) => liste.reduce((n, t) => n + Math.max(1, Math.ceil(largeurTexte(t) / Math.max(1, l))), 0);
  const AA = [F.COMMANDES.deplacerCoeur, 2 * W + 3, 99, 99, 0, 0, 198000, 0];
  const cas = [
    [vueCoeur(), { genre: 'coeur', rang: 0 }],
    [vueCoeur({ coeur: { tresor: [99999, 0, 0], plafond: [99999, 60, 0], faim: 999, repu: 1 }, apercuActe: AA }), { genre: 'coeur', rang: 0 }],
    [vueCoeur({ apercuActe: [AA[0], AA[1], 0, 0, 0, 0, 0, F.RAISONS.cibleInvalide] }), { genre: 'coeur', rang: 0 }],
    [vueCoeur(), { genre: 'coeur', rang: 0, cible: 'attente' }],
    [vueCoeur(), { genre: 'coeur', rang: 0, refus: 'horsCorps' }],
  ];
  for (const [v, e] of cas) {
    const f = feuilleDe(v, e, { notions: NOTIONS_COEUR });
    assert.deepEqual(textesCoeur(f).flatMap(t => relever(t)), [], `lexique : ${JSON.stringify(textesCoeur(f))}`);
    const lBouton = Math.max(96, 2 * MARGE_H + Math.max(...f.decisions.map(d => largeurTexte(d.texte))));
    const hDecision = TITRE + BOUTON * f.decisions.length;
    for (const [forme, L, Hc] of [['paysage', 823, 707], ['portrait', 369, 905]]) {
      const p = disposition(L, Hc, { j2: true }).places.feuille, utile = p.l - 2 * MARGE_H;
      let h;
      if (forme === 'paysage') {
        const reste = utile - lBouton - 2 * ECART, lVu = reste / 3, lPourquoi = 2 * reste / 3;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), TITRE + LIGNE * lignes(f.pourquoi, lPourquoi), hDecision);
      } else {
        const lVu = utile - lBouton - ECART;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), hDecision) + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      }
      assert.ok(h <= p.h, `${forme} : ${h} px ≤ ${p.h} px (${JSON.stringify(f.vu)} ; ${JSON.stringify(f.pourquoi)})`);
    }
  }
});

// ---------------------------------------------------------------- lot I2b : la fiche d'objectif (§ 2.3, champ 44)
// J3-88 (objectif), lot I2b (décision 92 h) : à l'acte II, toucher l'objectif abrégé ouvre la fiche de l'objectif des types
// 7 à 12 : le texte de l'objectif, l'avancement (millièmes, OA_PROGRES), les tenus (OA_TENUS), le seuil (OA_SEUIL), le temps
// restant (OA_FIN − tic) ; au revenu, R de la ronde de référence et R de la ronde en cours (S × 1 000 par pouls) ; au sain,
// ι max au cœur × 1 000. Chaque chiffre vient du champ 44 ; les mots ne nomment aucune notion (§ 2.3, règle de J2-50) :
// ni un identifiant de NOMS_NOTIONS (lieux/charger.js), ni le nom à l'écran d'une notion ou d'une aide. L'objectif abrégé
// du bandeau (§ 5.2 : « objectif abrégé ; toujours ») lit le même champ. Type 0 ou de l'acte I : pas de fiche.
// [type, millièmes, tenus, seuil, R(réf.), R(ronde), ι max × 1 000, tic de fin]
const OBJECTIFS_ACTE2 = [
  [7, 412, 0, 150, 0, 0, 0, 5400], [8, 600, 900, 3000, 0, 0, 0, 7210], [9, 300, 0, 120, 0, 0, 450, 5400],
  [10, 250, 300, 1800, 0, 0, 0, 7210], [11, 500, 0, 42, 0, 0, 0, 3600], [12, 700, 0, 800, 5200, 3100, 0, 9000],
];
const NOMS_ECRAN_NOTIONS = ['appel', 'cran', 'poussée', 'coupe', 'lame', 'morsure', 'traiter', 'curiosité', 'garde', 'retenue',
  'déplacer le cœur', 'rétracter', 'rendre', 'citerne', 'sphincter', 'troc', 'tribut', 'ambition', 'exprimer', 'cueillir',
  'récolter', 'piller', 'dévorer', 'épargner', 'pacte', 'fusionner', 'accepter', 'vouer', 'soin', 'route', 'relais'];
const sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');
function notionsNommees(texte) {
  const t = ` ${sansAccent(texte).replace(/[^a-z0-9]+/g, ' ')} `;
  return [...new Set([...NOMS_NOTIONS.map(n => sansAccent(n)), ...NOMS_ECRAN_NOTIONS.map(sansAccent)])].filter(n => t.includes(` ${n.replace(/[^a-z0-9]+/g, ' ').trim()} `));
}
const vueObjectif = o => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [COEUR], j3: { objectifActe: o } }));
const textesObjectif = f => [...f.vu, ...f.pourquoi, ...f.decisions.map(d => d.texte)];

const OUVERTURE_MOISSON = A2.LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte;
test('J3-88 (objectif) : chaque chiffre de la fiche des types 7 à 12 égale le champ 44 ; aucune fiche pour un type 0 ou de l\'acte I', () => {
  for (const o of OBJECTIFS_ACTE2) {
    const v = vueObjectif(o), A = v.objectifActe;
    const f = feuilleDe(v, { genre: 'objectif' }, { notions: NOTIONS_COEUR });
    assert.ok(f && f.genre === 'objectif', `type ${o[0]} : une fiche`);
    assert.deepEqual(f.objectif, { type: A[F.OA_TYPE], progres: A[F.OA_PROGRES], tenus: A[F.OA_TENUS], seuil: A[F.OA_SEUIL], rRef: A[F.OA_R_REF],
      rRonde: A[F.OA_R_RONDE], iotaMax: A[F.OA_IOTA_MAX], fin: A[F.OA_FIN] }, `type ${o[0]} : les nombres du champ 44`);
    assert.deepEqual(f.decisions, [], 'aucun bouton');
    const t = [...f.vu, ...f.pourquoi].join('\n');
    // (refondu, lot T3-6 : au stock, l'avancement compte pour moitié des colonies que personne n'a entamées, 56 % à 0:26 sans une colonie prise ; la fiche ne le dit plus, le panneau dit ce qui manque. Forme d'avant : les six types)
    assert.equal(t.includes(`${Math.round(A[F.OA_PROGRES] / 10)} %`), A[F.OA_TYPE] !== F.OBJECTIFS.stock, `type ${o[0]} : l'avancement (${t})`);
    assert.ok(t.includes(duree(A[F.OA_FIN] - v.tic)), `type ${o[0]} : le temps restant (${t})`);
    const T = A[F.OA_TYPE];
    if (T === F.OBJECTIFS.rive || T === F.OBJECTIFS.poles) assert.ok(t.includes(duree(A[F.OA_TENUS])) && t.includes(duree(A[F.OA_SEUIL])), `tenus et durée (${t})`);
    // (refondu, lot T3-6, décision 267 b : la fiche du stock redit l'ouverture de La moisson, le seul lieu qui en a un, avec ses 75 P ; tests/carmin-267.test.mjs les tient égaux au lieu. Forme d'avant : « T === stock || T === sain »)
    if (T === F.OBJECTIFS.stock) assert.ok(f.pourquoi.includes(OUVERTURE_MOISSON), `la règle du lieu (${t})`);
    if (T === F.OBJECTIFS.sain) assert.ok(t.includes(`${A[F.OA_SEUIL]}`), `le seuil (${t})`);
    if (T === F.OBJECTIFS.sain) assert.ok(t.includes(virguleN(A[F.OA_IOTA_MAX] / 1000, 2)), `ι max au cœur (${t})`);
    if (T === F.OBJECTIFS.sortie) assert.ok(t.includes(`${A[F.OA_SEUIL]} pas`), `L0 en pas (${t})`);
    if (T === F.OBJECTIFS.revenu) assert.ok(t.includes(dixieme(A[F.OA_R_RONDE] / 1000)) && t.includes(dixieme(A[F.OA_R_REF] / 1000)) && t.includes(`${A[F.OA_SEUIL] / 10} %`), `R et part (${t})`);
    // l'objectif abrégé du bandeau lit le même champ
    const b = bandeau(v, 0, { j2: true });
    assert.ok(b.objectif && b.objectif[0].includes(`${Math.round(A[F.OA_PROGRES] / 10)} %`) && b.objectif[1] === duree(A[F.OA_FIN] - v.tic), `type ${o[0]} : l'objectif abrégé (${b.objectif})`);
  }
  // sans fin (−1) : ni temps restant ni « 0:00 »
  const sansFin = feuilleDe(vueObjectif([11, 500, 0, 42, 0, 0, 0, -1]), { genre: 'objectif' }, { notions: NOTIONS_COEUR });
  assert.ok(![...sansFin.vu, ...sansFin.pourquoi].join('\n').includes('0:00'), 'sans fin, pas de temps restant');
  for (const o of [[0, 0, 0, 0, 0, 0, 0, 0], [5, 300, 0, 0, 0, 0, 0, 900]]) assert.equal(feuilleDe(vueObjectif(o), { genre: 'objectif' }, { notions: NOTIONS_COEUR }), null, `type ${o[0]} : pas de fiche`);
});

test('J3-88 (objectif) : les fiches 7 à 12 ne nomment aucune notion, passent le lexique et tiennent dans 200 px en paysage et 344 px en portrait', () => {
  assert.deepEqual(notionsNommees('Touche la Retenue puis Déplacer le cœur').sort(), ['deplacer le coeur', 'retenue'], 'le relevé des notions mord');
  const LIGNE = 17, TITRE = 20, MARGE_V = 10, MARGE_H = 14, ECART = 14;
  const lignes = (liste, l) => liste.reduce((n, t) => n + Math.max(1, Math.ceil(largeurTexte(t) / Math.max(1, l))), 0);
  for (const o of [...OBJECTIFS_ACTE2, [12, 999, 99999, 9999, 999999, 999999, 0, 99999], [9, 999, 0, 99999, 0, 0, 99999, 99999]]) {
    const v = vueObjectif(o), f = feuilleDe(v, { genre: 'objectif' }, { notions: NOTIONS_COEUR });
    const textes = [...textesObjectif(f), ...bandeau(v, 0, { j2: true }).objectif];
    // (refondu au lot S1-1b, décision 151 a : la notion « tenir » porte le nom d'un verbe d'objectif, celui des types 8, 10 et 12,
    // comme au point 4 de J3-60 (charger.js) ; ces débuts de phrase exacts sont mis à part, le reste est lu comme avant. Forme
    // d'avant : « assert.deepEqual(textes.flatMap(notionsNommees), [], … »)
    const sansVerbe = t => t.replace(/^Tenir (?=l.autre rive|des pôles|des gisements|le revenu)/, '');
    // (refondu, lot T3-6 : l'ouverture de La moisson nomme la Citerne et [Piller], que ce lieu ouvre ; elle est mise à part, mot pour mot. Forme d'avant : sans exception)
    assert.deepEqual(textes.filter(x => x !== OUVERTURE_MOISSON).map(sansVerbe).flatMap(notionsNommees), [], `type ${o[0]} : ${JSON.stringify(textes)}`);
    assert.deepEqual(textes.flatMap(t => relever(t)), [], `lexique, type ${o[0]} : ${JSON.stringify(textes)}`);
    for (const [forme, L, Hc] of [['paysage', 823, 707], ['portrait', 369, 905]]) {
      const p = disposition(L, Hc, { j2: true }).places.feuille, utile = p.l - 2 * MARGE_H;
      const h = forme === 'paysage'
        ? 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, (utile - ECART) / 3), TITRE + LIGNE * lignes(f.pourquoi, 2 * (utile - ECART) / 3))
        : 2 * MARGE_V + TITRE + LIGNE * lignes(f.vu, utile) + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      assert.ok(h <= p.h, `type ${o[0]}, ${forme} : ${h} px ≤ ${p.h} px`);
    }
  }
});

// ---------------------------------------------------------------- lot I3 : les feuilles du site (ou germe) et de l'organe
// J3-88 (site, organe), lot I3 (partie 5 § 2.3) : toucher un site ouvre sa feuille, lue au champ 41 (siteDe) : type de
// structure, maturité en %, état ; mûr, les cartes de vocation avec leur effet, chacune un bouton [vouer] si la notion de
// sa vocation est ouverte ; [Nourrir d'abord] avec la notion soin (absent si le site est déjà sous Nourrir d'abord ; grisé
// sans jeton libre). L'organe : vocation, état, construit en ‰ ; un Sphincter actif porte [Fermer] ou [Ouvrir] avec la notion
// sphincter. Le fantôme d'un vœu ou d'une bascule (champ 45, code vouer, fermer ou ouvrir, k1 le site) s'écrit dans la
// feuille de ce site : la vocation ou le flux à venir, ou le refus prévu.
// Lignes du champ 41 : [piste, type, x, y, maturité, vocation, état, construit, c1, c2, c3, s1, s2, s3, fin du verrou, drapeaux]
const T = F.TYPES_STRUCTURE;
const SITES = [
  [4, T.pont, 6, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],                                    // 0 : germe sur un Pont
  [2, T.delta, 8, 2, 10, 0, 1, 0, 1, 4, 5, 930, 610, 520, -1, F.SG_TROISIEME | F.SG_SOIN],   // 1 : mûr, trois cartes, soigné
  null,                                                                                      // 2 : vide
  [6, T.pont, 9, 5, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 0],                              // 3 : Sphincter actif, ouvert
  [7, T.isthme, 10, 6, 10, 2, 3, 950, 2, 0, 0, 770, 0, 0, 1260, F.SG_FERME],                  // 4 : Sphincter actif, fermé
  [3, T.fourche, 4, 6, 10, 1, 2, 437, 1, 3, 0, 640, 550, 0, 900, 0],                          // 5 : Citerne en construction
  [9, T.delta, 7, 6, 10, 4, 4, 1000, 4, 0, 0, 120, 0, 0, -1, 0],                              // 6 : Bouche étiolée
  [-1, T.tronc, 5, 3, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],                                   // 7 : germe fabriqué, sans piste
];
const NOTIONS_SITES = ['appel', 'citerne', 'bouche', 'sphincter', 'soin'];
const vueSites = (o = {}) => creerLecteur().lire(fabriquerTrame({
  carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [COEUR], jetons: { libres: o.libres ?? 2 },
  j3: { retenue: RETENUE, sitesOrgane: o.sites ?? SITES, ...(o.apercuActe ? { apercuActe: o.apercuActe } : {}) },
}));
const textesSite = f => [...f.vu, ...f.pourquoi, ...f.decisions.flatMap(d => [d.texte, d.apercu].filter(t => t !== undefined))];
const decisionsDe = f => f.decisions.map(d => d.nom === 'vouer' ? [d.nom, d.k, d.carte, d.texte] : [d.nom, d.texte]);

test('J3-85 (41), lot I3 : siteDe rend null sur une trame sans sites — ni une ligne à 0 (aucune structure ne porte le numéro 0), ni une ligne vide', () => {
  const zero = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600 }));
  assert.ok(zero.sitesOrgane.every(x => x === 0), 'la fabrique sans sitesOrgane écrit 0');
  for (let r = 0; r < F.SG_LIGNES; r++) assert.equal(siteDe(zero, r), null, `ligne ${r} à 0`);
  const v = vueSites();
  assert.equal(siteDe(v, 2), null, 'la ligne vide');
  for (let r = 8; r < F.SG_LIGNES; r++) assert.equal(siteDe(v, r), null, `ligne ${r} non donnée`);
  assert.ok(siteDe(v, 7), 'le site fabriqué sans piste est lu');
});

test('J3-88 (site) : chaque chiffre de la feuille du site égale le champ 41 ; les cartes et [Nourrir d\'abord] selon les notions', () => {
  const v = vueSites();
  for (const r of [0, 1, 7]) {
    const f = feuilleDe(v, { genre: 'site', numero: r }, { notions: NOTIONS_SITES }), s = siteDe(v, r);
    assert.ok(f && f.genre === 'site', `site ${r} : une feuille`);
    assert.deepEqual(f.site, s, `site ${r} : les nombres de la feuille sont ceux du champ 41`);
    const t = [...f.vu, ...f.pourquoi].join('\n');
    assert.ok(t.includes(`${10 * s.maturite} %`), `site ${r} : la maturité en % (${t})`);
    assert.ok(t.includes(nomStructure(s.type, 0)), `site ${r} : le type de structure (${t})`);
    assert.ok(t.includes(A2.ETATS_SITE_ECRAN?.[s.etat]), `site ${r} : l'état (${t})`);
  }
  // le germe : [Nourrir d'abord] seulement ; le site mûr : ses cartes ouvertes (Citerne, Bouche ; Jardin fermé), sans
  // [Nourrir d'abord] puisqu'il est déjà nourri
  const germe = feuilleDe(v, { genre: 'site', numero: 0 }, { notions: NOTIONS_SITES });
  assert.deepEqual(decisionsDe(germe), [['nourrir', 'Nourrir d\'abord']]);
  const mur = feuilleDe(v, { genre: 'site', numero: 1 }, { notions: NOTIONS_SITES });
  assert.deepEqual(decisionsDe(mur), [['vouer', 0, 'citerne', 'Citerne'], ['vouer', 1, 'bouche', 'Bouche']]);
  for (const d of mur.decisions) assert.equal(d.apercu, A2.EFFETS_VOCATION?.[F.VOCATIONS_SITE[d.carte]], `l'effet de ${d.carte} sur son bouton`);
  const t = [...mur.vu, ...mur.pourquoi].join('\n');
  for (const c of [1, 4, 5]) assert.ok(t.includes(A2.NOMS_VOCATIONS_ECRAN?.[c]), `les trois cartes nommées dans la feuille (${t})`);
  assert.ok(t.includes('Nourrir d\'abord'), `le soin en cours écrit (${t})`);
  // sans les notions : aucun bouton
  assert.deepEqual(feuilleDe(v, { genre: 'site', numero: 0 }, { notions: ['appel'] }).decisions, []);
  assert.deepEqual(feuilleDe(v, { genre: 'site', numero: 1 }, { notions: ['appel', 'soin'] }).decisions, []);
  // sans jeton libre, [Nourrir d'abord] est grisé
  const sans = feuilleDe(vueSites({ libres: 0 }), { genre: 'site', numero: 0 }, { notions: NOTIONS_SITES });
  assert.deepEqual(sans.decisions.map(d => [d.nom, d.inactif]), [['nourrir', true]]);
  // la feuille d'un site ne s'ouvre pas sur un organe, ni sur une ligne vide
  assert.equal(feuilleDe(v, { genre: 'site', numero: 2 }, { notions: NOTIONS_SITES }), null);
  assert.equal(feuilleDe(v, { genre: 'site', numero: 9 }, { notions: NOTIONS_SITES }), null);
});

// (T3-6, décision 279 d) La feuille dit les cellules construites, comptées sur la carte (champ 37), là où elle disait « 222 ‰ » du champ 41, qu'un joueur neuf a lu comme une panne ; la trame de cet essai n'a aucune cellule
// d'organe autour de ces sites : 0 sur 0. tests/citerne-276 juge les mots, et sur une vraie partie le compte. Forme d'avant : `t.includes(`${s.construit} ‰`)`.
test('J3-88 (organe) : vocation, état, cellules construites ; [Fermer] ou [Ouvrir] sur un Sphincter actif, avec la notion sphincter', () => {
  const v = vueSites();
  for (const r of [3, 4, 5, 6]) {
    const f = feuilleDe(v, { genre: 'organe', numero: r }, { notions: NOTIONS_SITES }), s = siteDe(v, r);
    assert.ok(f && f.genre === 'organe', `organe ${r} : une feuille`);
    assert.deepEqual(f.site, s);
    const t = [...f.vu, ...f.pourquoi].join('\n');
    assert.ok(t.includes(A2.NOMS_VOCATIONS_ECRAN?.[s.vocation]) && t.includes(A2.ETATS_SITE_ECRAN?.[s.etat]) && /^\d+ cellules? sur \d+$/m.test(t) && !/‰/.test(t), `organe ${r} (${t})`);
  }
  assert.deepEqual(decisionsDe(feuilleDe(v, { genre: 'organe', numero: 3 }, { notions: NOTIONS_SITES })), [['fermerSphincter', 'Fermer']]);
  assert.deepEqual(decisionsDe(feuilleDe(v, { genre: 'organe', numero: 4 }, { notions: NOTIONS_SITES })), [['ouvrirSphincter', 'Ouvrir']]);
  for (const r of [5, 6]) assert.deepEqual(feuilleDe(v, { genre: 'organe', numero: r }, { notions: NOTIONS_SITES }).decisions, [], `organe ${r} : aucun bouton`);
  assert.deepEqual(feuilleDe(v, { genre: 'organe', numero: 3 }, { notions: ['appel', 'citerne'] }).decisions, [], 'sans la notion sphincter');
  // un Sphincter en construction n'a pas de bouton
  const construction = vueSites({ sites: [null, null, null, [6, T.pont, 9, 5, 10, 2, 2, 600, 2, 0, 0, 810, 0, 0, -1, 0]] });
  assert.deepEqual(feuilleDe(construction, { genre: 'organe', numero: 3 }, { notions: NOTIONS_SITES }).decisions, []);
  assert.equal(feuilleDe(v, { genre: 'organe', numero: 0 }, { notions: NOTIONS_SITES }), null, 'pas de feuille d\'organe sur un germe');
});

test('J3-88 (site, organe) : le fantôme d\'un vœu ou d\'une bascule (champ 45) s\'écrit dans la feuille de son site : l\'effet à venir ou le refus prévu', () => {
  const C = F.COMMANDES, cas = [
    [[C.vouer, 2 * W + 8, 1, 1, 0, 0, 0, 0], 'site', 1, 'Citerne'],
    [[C.vouer, 5 * W + 6, 0, 0, 0, 0, 0, F.RAISONS.sitePasMur], 'site', 0, A2.TEXTES_REFUS?.[F.RAISONS.sitePasMur]],
    [[C.fermer, 5 * W + 9, 3, 1, 0, 0, 0, 0], 'organe', 3, '2 %'],
    [[C.ouvrir, 6 * W + 10, 4, 1, 0, 0, 0, F.RAISONS.verrou], 'organe', 4, A2.TEXTES_REFUS?.[F.RAISONS.verrou]],
  ];
  for (const [AA, genre, r, mot] of cas) {
    const v = vueSites({ apercuActe: AA });
    const f = feuilleDe(v, { genre, numero: r }, { notions: NOTIONS_SITES });
    assert.deepEqual(f.apercu, { code: AA[F.AA_CODE], site: AA[F.AA_K1], x: AA[F.AA_X], raison: AA[F.AA_RAISON] }, `${genre} ${r}`);
    const t = f.pourquoi.join('\n');
    assert.ok(typeof mot === 'string' && t.includes(mot), `${genre} ${r} : « ${mot} » dans ${t}`);
    // la feuille d'un autre site : pas d'aperçu
    assert.equal(feuilleDe(v, { genre: 'site', numero: 7 }, { notions: NOTIONS_SITES }).apercu, null);
  }
  assert.equal(feuilleDe(vueSites(), { genre: 'site', numero: 1 }, { notions: NOTIONS_SITES }).apercu, null, 'hors du fantôme');
});

test('J3-88 (site, organe) : les feuilles tiennent dans 200 px en paysage et 344 px en portrait, leurs textes passent le lexique', () => {
  const LIGNE = 17, TITRE = 20, BOUTON = 48, ECART_BOUTONS = 6, ECART = 14, MARGE_V = 10, MARGE_H = 14;
  const lignes = (liste, l) => liste.reduce((n, t) => n + Math.max(1, Math.ceil(largeurTexte(t) / Math.max(1, l))), 0);
  const C = F.COMMANDES, toutes = [...NOTIONS_SITES, 'jardin', 'enclos', 'relais'];
  const longues = [[99, T.plexus, 8, 2, 10, 0, 1, 0, 6, 3, 1, 999, 999, 999, 99999, F.SG_TROISIEME]];
  const cas = [
    ...[0, 1, 7].map(r => [vueSites(), 'site', r]), ...[3, 4, 5, 6].map(r => [vueSites(), 'organe', r]),
    [vueSites({ sites: longues }), 'site', 0],
    [vueSites({ apercuActe: [C.vouer, 0, 1, 0, 0, 0, 0, F.RAISONS.notionFermee] }), 'site', 1],
    [vueSites({ apercuActe: [C.ouvrir, 0, 4, 0, 0, 0, 0, 0] }), 'organe', 4],
  ];
  for (const [v, genre, r] of cas) {
    const f = feuilleDe(v, { genre, numero: r }, { notions: toutes });
    assert.ok(f, `${genre} ${r}`);
    assert.deepEqual(textesSite(f).flatMap(t => relever(t)), [], `lexique : ${JSON.stringify(textesSite(f))}`);
    const boutons = f.decisions, grille = boutons.some(b => b.apercu !== undefined);
    const textesBouton = b => [b.texte, b.apercu].filter(t => t !== undefined);
    const lBouton = boutons.length ? Math.max(96, 2 * MARGE_H + Math.max(...boutons.flatMap(b => textesBouton(b).map(largeurTexte)))) : 0;
    const hBouton = b => Math.max(BOUTON, LIGNE * textesBouton(b).length);
    // (corrigé avant le code, lot I3 : une grille de deux colonnes à un seul bouton n'a qu'une colonne pleine, la seconde
    // est vide, max-content ; forme d'avant : « const colonnes = grille ? 2 : 1, … »)
    const colonnes = grille ? Math.min(2, boutons.length) : 1, rangees = Math.ceil(boutons.length / colonnes), G = boutons.length ? colonnes * lBouton + (colonnes - 1) * ECART_BOUTONS : 0;
    let hDecision = boutons.length ? TITRE + (rangees - 1) * ECART_BOUTONS : 0;
    for (let k = 0; k < rangees; k++) hDecision += Math.max(...boutons.slice(k * colonnes, (k + 1) * colonnes).map(hBouton));
    for (const [forme, L, Hc] of [['paysage', 823, 707], ['portrait', 369, 905]]) {
      const p = disposition(L, Hc, { j2: true }).places.feuille, utile = p.l - 2 * MARGE_H;
      let h;
      if (forme === 'paysage') {
        const reste = utile - G - 2 * ECART, lVu = reste / 3, lPourquoi = 2 * reste / 3;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), TITRE + LIGNE * lignes(f.pourquoi, lPourquoi), hDecision);
      } else if (grille) {
        h = 2 * MARGE_V + TITRE + LIGNE * lignes(f.vu, utile) + 10 + hDecision + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      } else {
        const lVu = utile - G - ECART;
        h = 2 * MARGE_V + Math.max(TITRE + LIGNE * lignes(f.vu, lVu), hDecision) + 10 + TITRE + LIGNE * lignes(f.pourquoi, utile);
      }
      assert.ok(h <= p.h, `${genre} ${r}, ${forme} : ${h} px ≤ ${p.h} px (${JSON.stringify(f.vu)} ; ${JSON.stringify(f.pourquoi)})`);
    }
  }
});

test('J3-88 (site, organe) : la sélection — organe ou germe après le cœur, avant le gisement à colonie et la structure (partie 5 § 3.4)', () => {
  const v = vueSites(), genres = s => s.candidats.map(c => c.genre);
  // le germe (6, 5) seul sous le doigt
  const g = selectionnerJ2(v, 6.5, 5.5, 60, 14);
  assert.equal(g.candidats[0]?.genre, 'site', `germe : ${genres(g)}`);
  assert.deepEqual([g.candidats[0].numero, g.candidats[0].x, g.candidats[0].y], [0, 6, 5]);
  // le Sphincter actif (9, 5) : un organe
  const o = selectionnerJ2(v, 9.5, 5.5, 60, 14);
  assert.equal(o.candidats[0]?.genre, 'organe', `organe : ${genres(o)}`);
  assert.equal(o.candidats[0].numero, 3);
  // le site mûr (8, 2) sur la source du gisement à colonie 0 : le site avant le gisement
  const m = genres(selectionnerJ2(v, 8.5, 2.5, 60, 14));
  assert.ok(m.includes('site') && m.includes('gisement') && m.indexOf('site') < m.indexOf('gisement'), `site avant gisement : ${m}`);
  // un site sous le cœur (1, 1) : le cœur d'abord
  const c = genres(selectionnerJ2(vueSites({ sites: [[4, T.pont, 1, 1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0]] }), 1.5, 1.5, 60, 14));
  assert.ok(c.indexOf('coeur') === 0 && c.includes('site'), `cœur d'abord : ${c}`);
  // aucune ligne vide (piste −1, 0 ailleurs) ni ligne à 0 n'est candidate : la cellule (0, 0) de la trame sans sites
  assert.equal(genres(selectionnerJ2(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600 })), 0.5, 0.5, 60, 14)).includes('site'), false);
});

test('J3-88 (site) : la page pose les cartes avec leur effet ; un toucher passe la carte (k) au contrôle ; [Nourrir d\'abord] grisé sans jeton', () => {
  const cherche = (e, test) => { const l = []; for (const c of e.children ?? []) { if (test(c)) l.push(c); l.push(...cherche(c, test)); } return l; };
  const monter = () => {
    const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(823, 707); ecran.disposer(823, 707);
    return { hud, ecran, appels };
  };
  const { hud, ecran, appels } = monter();
  const f = feuilleDe(vueSites(), { genre: 'site', numero: 1 }, { notions: NOTIONS_SITES });
  ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: f, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  const cartes = cherche(hud.racine, c => c.getAttribute && c.getAttribute('data-nom') === 'vouer');
  assert.equal(cartes.length, 2, 'deux cartes');
  for (const [k, b] of cartes.entries()) assert.ok(b.textContent.includes(f.decisions[k].texte) && b.textContent.includes(f.decisions[k].apercu), `carte ${k} : « ${b.textContent} »`);
  cartes[1].declencher('click');
  assert.deepEqual(appels.at(-1), ['vouer', 1]);
  const m = monter();
  const g = feuilleDe(vueSites({ libres: 0 }), { genre: 'site', numero: 0 }, { notions: NOTIONS_SITES });
  m.ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: g, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  const [soin] = cherche(m.hud.racine, c => c.getAttribute && c.getAttribute('data-nom') === 'nourrir');
  assert.ok(soin, '[Nourrir d\'abord] posé');
  assert.equal(soin.getAttribute('aria-disabled'), 'true', 'grisé sans jeton libre');
});

// Décision 96 (d), lot I3 : l'aperçu « Déplacement : … » nomme le cœur déplacé. Le champ 45 porte en k2 (AA_K2) le numéro
// du cœur déplacé, son rang plus 1 (0 : non nommé, comme un refus prévu ; src/jeu/fantome.js) ; la feuille écrit
// « Déplacement du cœur n : … ».
test('décision 96 (d) : l\'aperçu du déplacement nomme le cœur déplacé (champ 45, k2 = rang + 1)', () => {
  for (const k2 of [1, 2]) {
    const f = feuilleDe(vueCoeur({ apercuActe: [F.COMMANDES.deplacerCoeur, 2 * W + 3, 5, 3, k2, 0, 10000, 0] }), { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
    const t = f.pourquoi.join('\n');
    assert.ok(t.includes(`Déplacement du cœur ${k2} : 5 pas`), `cœur ${k2} nommé (${t})`);
  }
  const f0 = feuilleDe(vueCoeur({ apercuActe: [F.COMMANDES.deplacerCoeur, 2 * W + 3, 5, 3, 0, 0, 10000, 0] }), { genre: 'coeur', rang: 0 }, { notions: NOTIONS_COEUR });
  assert.ok(f0.pourquoi.join('\n').includes('Déplacement : 5 pas'), 'k2 à 0 : non nommé');
});
