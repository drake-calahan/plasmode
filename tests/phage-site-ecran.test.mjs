// Lot I3b (décision 106 h du cahier du jalon 3) : ce que l'écran montre du Phage (champ 40) et des sites d'organe (champ
// 41), et sa comparaison au monde.
// - Rendu du Phage (partie 5 § 2.4, annonces) : « un voile violet dont l'opacité vaut ι, sur les cellules révélées. Une
//   cellule à ι > 0,5 clignote une fois par pouls. » Le voile se pose sur chaque cellule dont l'octet du champ 40 n'est
//   pas nul (la logique ne l'écrit que sur les cellules révélées), d'opacité ι = octet / 255, toujours (une annonce : sous
//   toute lentille). Clignoter (Choix du lot I3b) : pendant les CLIGNOTEMENT_PHAGE premiers tics de chaque pouls (tic mod
//   60), une cellule à ι > 0,5 est posée à l'opacité 1 ; le reste du pouls, à ι. L'opacité se relit sur la toile simulée
//   (tests/aides/dom.mjs) : le globalAlpha en vigueur à chaque fillRect de la couleur du voile.
// - Glyphe du site (§ 5.2 : « puce du site toujours ») : chaque ligne du champ 41 a son glyphe sur la carte, un cercle de
//   rayon RAYON_SITE cellule autour du centre de sa place (le disque de sélection, selection.js) ; germe en tirets, site
//   mûr en trait plein, organe (voué : construction, actif, étiolé) plein et rempli (Choix du lot I3b).
// - observer() (§ 5.1) : `acte2.phage.iota` (ι par cellule, champ 40, toujours), `acte2.sites` (les lignes du champ 41 :
//   la puce, toujours), la feuille du site ou de l'organe ouverte (ses nombres, feuilleDe de hud.js).
// - tools/grandeurs.mjs (lignes 40 et 41 de GRANDEURS_AFFICHEES, et décision 96 f : satisfaction P, stock P, type de
//   tissu, Retenue) : acte2(monde, …) les calcule sur le monde, sans les fonctions qui écrivent la trame, et comparerActe2
//   relève tout écart, sur la scène du Phage (colonie, Sphincter, Phage) à chaque fin de pouls.
// Mutations qui doivent faire échouer ces essais : le voile posé à 0,6·ι ; le clignotement ôté (opacité ι partout) ou posé
// sur tout le pouls ; le glyphe d'un germe en trait plein ; observer sans les sites, ou le Phage lu sur la mauvaise
// échelle ; comparerActe2 qui ignore le Phage, les sites, les Besoins, le tissu ou la feuille du gisement.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import * as LENTILLES from '../src/interface/lentilles.js';
import { RAYON_SITE } from '../src/interface/selection.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud } from '../src/interface/hud.js';
import { observer } from '../src/interface/observer.js';
import { siteDe } from '../src/interface/vue-ecran.js';
import { acte2 as grandeursActe2, comparerActe2 } from '../tools/grandeurs.mjs';
import { creerDocument } from './aides/dom.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

// (le module en entier : CLIGNOTEMENT_PHAGE manque avant le code, et chaque essai doit échouer sur ses assertions)
const { couchesActe2, CLIGNOTEMENT_PHAGE, LENTILLE_BESOINS } = LENTILLES;
// la couleur du voile du Phage (ecran-j2.js, COULEURS.voilePhage, lot I3b)
const VOILE = 'rgb(150, 80, 210)';
const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6, N = W * H;
// l'octet du champ 40 : de 0 à 255 sur les cellules du joueur et de la rivale, 0 ailleurs
const PHAGE = (x, y, i) => (CARTE[y][x] === '1' || CARTE[y][x] === '2' ? [0, 40, 128, 129, 200, 255][i % 6] : 0);
// [piste, type, x, y, maturité, vocation, état, construit, c1, c2, c3, s1, s2, s3, fin du verrou, drapeaux]
const SITES = [
  [4, 3, 2, 1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],            // 0 : germe
  [2, 1, 3, 2, 10, 0, 1, 0, 1, 4, 0, 930, 610, 0, -1, 0],       // 1 : mûr, Citerne et Bouche
  null,
  [6, 3, 6, 3, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 1],      // 3 : Sphincter actif, fermé
  [7, 3, 7, 4, 10, 1, 2, 400, 0, 0, 0, 0, 0, 0, -1, 0],         // 4 : Citerne en construction
];
const vueDe = tic => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic, revele: true, j3: { phage: PHAGE, sitesOrgane: SITES } }));
const cherche = (e, role) => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; };

function ecran() {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const e = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); e.disposer(823, 707);
  const toile = cherche(hud.racine, 'couches-j2');
  const cam = creerCamera({ largeur: W, hauteur: H });
  redimensionner(cam, 823, 707); poserBoite(cam, { cx: 5, cy: 3, rayon: 5 });
  const m = { boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null };
  return { cam, appels: () => { const A = toile.getContext('2d').appels, l = A.slice(); A.length = 0; return l; }, image: (v, etat = {}) => e.image(m, v, cam, etat, {}) };
}
// les cases du voile : [x, y, l, l, globalAlpha] de chaque fillRect posé à la couleur du voile
function voiles(A) {
  const l = [];
  let style = null, alpha = 1;
  for (const a of A) {
    if (a[0] === '=fillStyle') style = a[1];
    else if (a[0] === '=globalAlpha') alpha = a[1];
    else if (a[0] === 'fillRect' && style === VOILE) l.push([...a.slice(1), alpha]);
  }
  return l;
}

test('J3-95 (annonce du Phage, lot I3b) : un voile violet d\'opacité ι sur chaque cellule du champ 40, sous toute lentille ; à ι > 0,5, opacité 1 au début de chaque pouls', () => {
  assert.ok(Number.isInteger(CLIGNOTEMENT_PHAGE) && CLIGNOTEMENT_PHAGE >= 1 && CLIGNOTEMENT_PHAGE < 60, `clignoter une fois par pouls : ${CLIGNOTEMENT_PHAGE} tics sur 60`);
  const e = ecran();
  for (const [tic, clignote] of [[630, false], [600, true], [600 + CLIGNOTEMENT_PHAGE - 1, true], [600 + CLIGNOTEMENT_PHAGE, false], [659, false], [660, true]]) {
    for (const lentille of [0, 1, LENTILLE_BESOINS]) {
      const v = vueDe(tic), attendu = [];
      for (let i = 0; i < N; i++) {
        const iota = v.phage[i] / F.PH_ECHELLE;
        if (iota <= 0) continue;
        const x = i % W, y = (i - x) / W, q = versEcran(e.cam, x + 0.5, y + 0.5), l = e.cam.echelle;
        attendu.push({ i, case: [q.x - l / 2, q.y - l / 2, l, l], opacite: clignote && iota > 0.5 ? 1 : iota });
      }
      assert.ok(attendu.length >= 10 && attendu.some(a => a.opacite > 0.5) && attendu.some(a => a.opacite < 0.5), `des cellules du Phage (${attendu.length})`);
      e.image(v, { lentille });
      const vus = voiles(e.appels());
      assert.equal(vus.length, attendu.length, `tic ${tic}, lentille ${lentille} : une case de voile par cellule du Phage`);
      vus.forEach((c, k) => {
        const a = attendu[k];
        for (let j = 0; j < 4; j++) assert.ok(Math.abs(c[j] - a.case[j]) < 1e-6, `cellule ${a.i} : la case à sa place`);
        assert.ok(Math.abs(c[4] - a.opacite) <= 1 / 255, `tic ${tic}, cellule ${a.i} : globalAlpha ${c[4]} pour ${a.opacite}`);
      });
    }
  }
  // sans Phage (champ 40 à 0) : aucun voile
  e.image(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true })), {});
  assert.deepEqual(voiles(e.appels()), []);
});

test('J3-88 (glyphe du site, lot I3b) : un cercle de RAYON_SITE autour de la place de chaque site du champ 41 ; germe en tirets, mûr plein, organe rempli', () => {
  const v = vueDe(630), e = ecran();
  const S = couchesActe2(v, {}, e.cam, {}).sites;
  const attendus = [[0, 'germe'], [1, 'mur'], [3, 'organe'], [4, 'organe']];
  assert.deepEqual(S.map(s => [s.rang, s.genre]), attendus, 'un glyphe par ligne du champ 41, dans l\'ordre des lignes');
  for (const s of S) {
    const l = siteDe(v, s.rang), q = versEcran(e.cam, l.x + 0.5, l.y + 0.5);
    assert.ok(Math.abs(s.x - q.x) < 1e-9 && Math.abs(s.y - q.y) < 1e-9, `site ${s.rang} : centré sur sa place`);
    assert.ok(Math.abs(s.r - Math.max(4, RAYON_SITE * e.cam.echelle)) < 1e-9, `site ${s.rang} : rayon ${s.r}`);
    assert.equal(s.vocation, l.vocation);
  }
  // à la toile : un arc par glyphe, en tirets pour le germe, plein ailleurs ; un remplissage pour chaque organe
  e.image(v, {});
  const A = e.appels();
  let tirets = null, arcs = 0, rempli = 0;
  const glyphes = [];
  for (let k = 0; k < A.length; k++) {
    const a = A[k];
    if (a[0] === 'setLineDash') tirets = a[1];
    if (a[0] !== 'arc') continue;
    const s = S.find(t => Math.abs(t.x - a[1]) < 1e-9 && Math.abs(t.y - a[2]) < 1e-9 && Math.abs(t.r - a[3]) < 1e-9);
    if (!s) continue;
    arcs++;
    let suite = A.slice(k + 1).find(b => b[0] === 'stroke' || b[0] === 'fill');
    glyphes.push([s.rang, tirets && tirets.length > 0 ? 'tirets' : 'plein']);
    if (suite && suite[0] === 'fill') rempli++;
  }
  assert.ok(arcs >= S.length, `un arc par glyphe (${arcs})`);
  const genre = r => glyphes.filter(g => g[0] === r).map(g => g[1]);
  assert.ok(genre(0).includes('tirets'), 'le germe en tirets');
  assert.ok(genre(1).every(g => g === 'plein') && genre(1).length > 0, 'le site mûr en trait plein');
  assert.ok(rempli >= 2, `les deux organes remplis (${rempli})`);
});

test('J3-89 (lot I3b) : observer() — ι du Phage par cellule (champ 40), les sites du champ 41 (la puce, toujours), la feuille du site ou de l\'organe', () => {
  const v = vueDe(630);
  const a = observer(v, { j2: true, notions: ['appel', 'citerne', 'bouche', 'sphincter'], nutriment: 0, lentille: 0, feuille: null, fantome: null }).acte2;
  assert.equal(a.phage.iota.length, N);
  for (let i = 0; i < N; i++) assert.equal(a.phage.iota[i], v.phage[i] / F.PH_ECHELLE, `ι ${i}`);
  assert.equal(a.phage.iota[1 * W + 1], [0, 40, 128, 129, 200, 255][11 % 6] / 255);
  assert.deepEqual(a.sites.map(s => s.rang), [0, 1, 3, 4]);
  for (const s of a.sites) assert.deepEqual(s, { ...siteDe(v, s.rang) }, `site ${s.rang}`);
  for (const [genre, numero] of [['site', 1], ['organe', 3]]) {
    const f = observer(v, { j2: true, notions: ['appel', 'citerne', 'bouche', 'sphincter'], nutriment: 0, lentille: 0, feuille: { genre, numero, piste: SITES[numero][0] }, fantome: null }).acte2.feuille;
    assert.equal(f?.genre, genre, `la feuille ${genre}`);
    assert.deepEqual(f.site, { ...siteDe(v, numero) }, `${genre} : les nombres de sa ligne`);
  }
  // sans Phage ni site : ι nul partout, aucun site
  const rien = observer(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true })), { j2: true, notions: [], nutriment: 0 }).acte2;
  assert.ok(rien.phage.iota.every(x => x === 0));
  assert.deepEqual(rien.sites, []);
});

test('J3-89 (lot I3b, lignes 40 et 41, décision 96 f) : sur la scène du Phage, à chaque fin de pouls, observer() égale tools/grandeurs.mjs — Phage, sites, Besoins, tissu, feuille du gisement', () => {
  const P = PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 }), monde = PARTIE.mondeDe(P);
  const colonie = monde.etat.gisements.findIndex((g, k) => k >= 1 && monde.etatJ2.colonieK[k] > 0) - 1;
  assert.ok(colonie >= 0, 'la colonie de la scène');
  const lecteur = creerLecteur();
  let pouls = 0, avecPhage = 0;
  const ecranDe = nutriment => ({ j2: true, notions: ['appel', 'sphincter', 'retenue'], nutriment, lentille: LENTILLE_BESOINS, feuille: { genre: 'gisement', numero: colonie }, fantome: null });
  while (monde.tic < 900) {
    if (PARTIE.avancerPartie(P, 1) === 0) break;
    if (monde.tic % 60 !== 0) continue;
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    for (const nutriment of [0, 1]) {
      const o = observer(v, ecranDe(nutriment)).acte2, g = grandeursActe2(monde, { nutriment, besoins: true, gisement: colonie, bilan: false });
      assert.ok(o.feuille && o.feuille.genre === 'gisement', `tic ${monde.tic} : la feuille du gisement à colonie`);
      assert.deepEqual(comparerActe2(o, g), [], `tic ${monde.tic}, nutriment ${nutriment}`);
      if (nutriment === 0 && o.phage.iota.some(x => x > 0)) avecPhage++;
    }
    pouls++;
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(pouls >= 10 && avecPhage >= 5, `${pouls} pouls, ${avecPhage} avec du Phage`);
  // l'outil mord : chaque grandeur faussée à l'écran est un écart
  PARTIE.republierTrame(P);
  const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer), g = grandeursActe2(monde, { nutriment: 0, besoins: true, gisement: colonie, bilan: false });
  const fausse = (nom, f) => {
    const o = observer(v, ecranDe(0)).acte2;
    f(o);
    assert.ok(comparerActe2(o, g).some(e => e.champ.startsWith(nom)), `${nom} faussé : relevé`);
  };
  const i = o0 => o0.phage.iota.findIndex(x => x > 0);
  fausse('phage', o => { o.phage.iota[i(o)] += 0.05; });
  fausse('sites', o => { o.sites[0].maturite += 1; });
  fausse('sites', o => { o.sites.pop(); });
  fausse('besoins', o => { const k = Array.prototype.findIndex.call(o.besoins.sat, x => x > 0); o.besoins.sat[k] += 0.1; });
  fausse('besoins', o => { const k = Array.prototype.findIndex.call(o.besoins.stock, x => x > 0); o.besoins.stock[k] += 0.1; });
  fausse('tissus', o => { const k = Array.prototype.findIndex.call(o.tissus, x => x > 0); o.tissus[k] = 0; });
  fausse('feuille.gisement', o => { o.feuille.gisement.colonie += 1; });
  fausse('feuille.gisement', o => { o.feuille.gisement.cran = (o.feuille.gisement.cran + 1) % 3; });
  PARTIE.rendreTrame(P, t.buffer);
});

// Ajout après la sonde mutations-i3b (W2 et W4 survivaient : la scène du Phage n'a ni cellule tenue cachée au joueur, ni
// cellule qui attend un changement de type). Le monde de la scène, arrêté au tic 600, est retouché à la main, puis la
// trame republiée : une cellule tenue où ι > 0 rendue cachée au joueur (le champ 40 y porte 0), une cellule du joueur dont
// le type visé diffère (le champ 37 y porte le bit d'attente). observer() égale encore tools/grandeurs.mjs, et les deux
// disent ce que la trame porte. Mutations qui doivent faire échouer l'essai : ι du Phage pris sur les cases cachées aussi
// (W2) ; le bit d'attente du tissu oublié (W4).
test('J3-89 (lot I3b, ajout après la sonde) : une cellule tenue cachée au joueur (ι à 0) et une cellule en attente de type (bit 7) — observer() égale tools/grandeurs.mjs', () => {
  const P = PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1];
  const colonie = monde.etat.gisements.findIndex((g, k) => k >= 1 && monde.etatJ2.colonieK[k] > 0) - 1;
  PARTIE.avancerPartie(P, 600);
  const cache = Array.prototype.findIndex.call(monde.iota, (x, i) => x > 0.01 && monde.proprio[i] !== 0);
  const attente = Array.prototype.findIndex.call(monde.proprio, (p, i) => p === 1 && i !== cache);
  assert.ok(cache >= 0 && attente >= 0, 'une cellule sous le Phage, une autre du joueur');
  org.revele[cache] = 0;
  monde.typeCible[attente] = (monde.typeTissu[attente] + 1) % 4;
  PARTIE.republierTrame(P);
  const t = PARTIE.prendreTrame(P), v = creerLecteur().lire(t.buffer);
  const ecran = { j2: true, notions: ['appel', 'sphincter', 'retenue'], nutriment: 0, lentille: LENTILLE_BESOINS, feuille: { genre: 'gisement', numero: colonie }, fantome: null };
  const o = observer(v, ecran).acte2, g = grandeursActe2(monde, { nutriment: 0, besoins: true, gisement: colonie, bilan: false });
  assert.equal(o.phage.iota[cache], 0, 'la cellule cachée : ι à 0 à l\'écran');
  assert.equal(g.phage.iota[cache], 0, 'et au monde vu du joueur');
  assert.equal(o.tissus[attente] & F.TI_ATTENTE, F.TI_ATTENTE, 'le bit d\'attente à l\'écran');
  assert.equal(g.tissus[attente] & F.TI_ATTENTE, F.TI_ATTENTE, 'et au monde');
  assert.deepEqual(comparerActe2(o, g), []);
  PARTIE.rendreTrame(P, t.buffer);
});
