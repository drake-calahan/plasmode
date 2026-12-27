// Décision 184 du J3 (cahier du J3, § 0.66) : la contre-épreuve de S1-2e (docs/v2/s1/contre-s1-2e.md) a trouvé quatre phrases fausses à l'écran. « Mordues par
// toi » se disait avant que la Morsure ait pris (42 fois sur 64) ; l'aperçu d'une Poussée disait « ton sucre ne change pas » quand elle vide le Trésor ; « contre
// Azur » accusait Azur quand un reste gris usait le plus ; « Tes veines ont épaissi » portait toute la hausse de l'Entretien. Chaque essai compare ce que
// l'écran dit à ce que la règle fait au même tic, dans les parties des joueurs neufs. Et un essai pour chaque sabotage de la contre-épreuve qui passait
// inaperçu et rendait une phrase fausse. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs (E).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { soumettre } from '../src/logique/monde.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles, etiquettesScene, scene } from '../src/interface/lentilles.js';
import { creerHud, disposition, feuilleDe, modeleHud, texteFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { tracerLumiereLame, COULEURS_LUMIERE } from '../src/interface/lumiere-lame.js';
import { refusCoupe } from '../src/interface/offre.js';
import { REFUS_ECRAN } from '../src/interface/textes/ressenti.js';
import { versOu } from '../src/interface/textes/gain.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { chercher, creerDocument, role } from './aides/dom.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { TOUT } from './aides/ordres-s2c1.mjs';
import { corpsSur, jouer, pouls } from './aides/gain-194.mjs';

const AZUR = 2, G = F.GENRES_INTENTION, net = t => t.replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const huit = (W, i) => [i - W - 1, i - W, i - W + 1, i - 1, i + 1, i + W - 1, i + W, i + W + 1];

/** Une partie de joueur neuf, le ressenti nourri à chaque tic depuis `de` : `voir(v, modèle, monde, ressenti)` ; `agir(monde, partie)` avant la lecture. */
function suivre(joueur, graine, de, fin, voir, agir = () => {}) {
  const lecteur = F.creerLecteur(), r = creerRessenti();
  rejouerNeuf(graine, { joueur, fin: fin + 1, suivre(m, P) {
    if (m.tic - 1 < de) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); voir(v, r.modele, m, r); rendreTrame(P, t.buffer); agir(m, P);
  } });
}
// les cellules de `org` qui perdent au contact dans la boîte d'un combat (champ 21)
function perdent(v, t, org) {
  const l = [];
  for (let y = t.y0; y <= t.y1; y++) for (let x = t.x0; x <= t.x1; x++) { const i = y * v.W + x; if (v.proprio[i] === org && v.contact[i] > 0 && v.contact[i] < F.CONTACT_SANS_PERTE) l.push(i); }
  return l;
}

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], ELLE = [...segment(67, 48, 67, 56), ...segment(68, 60, 84, 60)].map(([x, y]) => [x, y, AZUR]);
const PRES = [[65, 52, 3], [66, 52, 1]], SIENNES = [[67, 51, 2], [67, 52, 2], [67, 53, 3]];
/** Une mêlée fabriquée : `contact` ([x, y, terme]), `gris` les cellules d'Azur coupées de son cœur. */
function lire({ contact = [], gris = [], j2 = {}, s1 = {}, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: ELLE, epingles: [], jetons: { libres: 1 }, tic: 300, s1,
    j2: { ...codeAzur(CORPS.length, ELLE.length), contact: (x, y) => contact.find(c => c[0] === x && c[1] === y)?.[2] ?? 0, ...j2 }, ...o }));
  for (const [x, y] of gris) v.cellules[F.CE_LARGEUR * (y * v.W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  return v;
}
const modeleDe = (...vues) => { const r = creerRessenti(); for (const v of vues) r.trame(v); return r.modele; };
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const poser = (m, c, o = {}) => placerRessenti(m, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, ...o });

// ---------------------------------------------------------------- (a) « mordues par toi », quand la Morsure a pris

// (Refondu à la décision 186 (i) : rejouées contre l'Azur de leur jour, ces parties y ont 9 morsures ; celle de la graine 13 se lit donc depuis le tic 1 000.
// Forme d'avant : depuis le tic 2 100)
test('184 (a) : trois parties de joueurs neufs — « mordue par toi » se dit si, et seulement si, une cellule à toi qui touche celles qui s\'usent est dans le bras d\'une Morsure', () => {
  const compte = { mordues: 0, attend: 0 }, faux = [];
  for (const [joueur, graine, de, fin] of [['e', 21, 1480, 3600], ['e', 22, 2690, 2800], ['d', 13, 1000, 3000]]) suivre(joueur, graine, de, fin, (v, m, monde) => {
    if (v.tic % 10 !== 1) return;
    const bras = monde.organismes[1].couloir, posee = monde.organismes[1].etat.intentions.some(e => e.type === F.TYPE_MORSURE);
    for (const t of m.tombes) {
      if (perdent(v, t, F.JOUEUR).length > 0) continue;
      const mord = perdent(v, t, AZUR).some(i => huit(v.W, i).some(j => v.proprio[j] === F.JOUEUR && bras[j] !== 0)), dit = /mordues? par toi/.test(net(t.texte));
      if (mord) compte.mordues++; else if (posee) compte.attend++;
      if (dit !== mord) faux.push([joueur, graine, v.tic, net(t.texte)]);
    }
  });
  assert.deepEqual(faux, []); assert.ok(compte.mordues >= 10 && compte.attend >= 15, JSON.stringify(compte));
});

const MIENNE = { epingles: [{ numero: 3, x: 66, y: 52, t0: 100, type: F.TYPE_MORSURE }] }, BRAS = (x, y) => (Math.abs(y - 52) <= 3 && x >= 60 && x <= 70 ? F.PL_TRAIT | F.PL_BOUT | F.PL_BRAS : 0);
test('184 (a) : une Morsure posée qui n\'a pas pris n\'est pas une morsure, ni un bras ouvert plus loin', () => {
  const dit = s1 => modeleDe(lire({ contact: SIENNES, ...MIENNE, s1 })).tombes.map(t => net(t.texte));
  assert.deepEqual(dit({ porteeLame: () => 0 }), ['3 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 12 s']);
  assert.deepEqual(dit({ porteeLame: BRAS }), ['3 cellules d\'Azur mordues par toi, la première tombe en moins de 12 s']);
  assert.deepEqual(dit({ porteeLame: (x, y) => (y >= 60 && x >= 60 ? F.PL_TRAIT | F.PL_BRAS : 0) }), ['3 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 12 s'], 'le bras d\'une autre Morsure, plus loin');
});

test('184 (a) : une Morsure d\'Azur, dans une vraie partie — « mordue par Azur » se dit quand son bras, celui de la règle, tient la cellule qui te touche ; jamais avant qu\'elle ait pris', () => {
  const compte = { mordues: 0, attend: 0 }, faux = [];
  for (const pose of [1475, 1545]) suivre('e', 21, 1470, pose + 120, (v, m, monde) => {
    const A = monde.organismes[AZUR], posee = A.etat.intentions.some(e => e.type === F.TYPE_MORSURE);
    for (const t of m.tombes) {
      const miennes = perdent(v, t, F.JOUEUR); if (miennes.length === 0 || perdent(v, t, AZUR).length > 0 || t.reste) continue;
      const mord = miennes.some(i => huit(v.W, i).some(j => v.proprio[j] === AZUR && (A.couloir[j] & 2) !== 0)), dit = /mordues? par Azur/.test(net(t.texte));
      if (mord) compte.mordues++; else if (posee) compte.attend++;
      if (dit !== mord) faux.push([pose, v.tic, net(t.texte)]);
    }
  }, m => {
    if (m.tic !== pose) return;
    // Azur n'a pas d'Appel libre : ses deux jetons lui sont rendus, et elle mord là où elle touche le joueur
    const A = m.organismes[AZUR]; for (const j of A.etat.jetons) j.etat = 0; A.etat.intentions.length = 0;
    for (let i = 0; i < m.N; i++) if (m.proprio[i] === F.JOUEUR && huit(m.L, i).some(j => m.proprio[j] === AZUR && m.tDelie[j] < 0)) { soumettre(m, { type: 'mordre', org: AZUR, cible: F.JOUEUR, x: i % m.L, y: Math.floor(i / m.L) }); return; }
  });
  assert.deepEqual(faux.slice(0, 4), []); assert.ok(compte.mordues >= 20 && compte.attend >= 10, JSON.stringify(compte));
});

test('184 (a) : une Morsure qu\'Azur annonce seulement ne mord pas encore, un pouls passé', () => {
  const de = tEffet => { const j2 = { intentionsAutres: [[AZUR, G.morsure, 66, 52, 1, tEffet]] }; return modeleDe(...[235, 239, 299, 300].map(tic => lire({ contact: PRES, j2, tic }))).tombes.map(t => net(t.texte)); };
  assert.deepEqual(de(420), ['2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s']);
  assert.deepEqual(de(-1), ['2 cellules à toi mordues par Azur, la première tombe en moins de 6 s']);
});

test('184 (a) : le bras d\'une Morsure d\'Azur part de son corps à elle, pas de celui du joueur : elle vise loin dans ton corps, et mord où elle te touche', () => {
  // elle vise (52, 52), quinze cellules derrière la tête du bras : tracé depuis ton corps, son bras n'irait nulle part, et rien ne serait dit mordu
  const de = (x, y) => { const j2 = { intentionsAutres: [[AZUR, G.morsure, x, y, 1, -1]] }; return modeleDe(...[235, 239, 299, 300].map(tic => lire({ contact: PRES, j2, tic }))).tombes.map(t => net(t.texte)); };
  assert.deepEqual(de(52, 52), ['2 cellules à toi mordues par Azur, la première tombe en moins de 6 s']);
});

// ---------------------------------------------------------------- (b) le prix d'une Poussée

/** L'aperçu calculé d'un acte : `termes` (champ 31), le Trésor du cœur ; ce que le bandeau en dit. */
function apercu(c, tresor, termes = [], cellules = 0) {
  const v = lire({ epingles: [{ numero: 3, x: 66, y: 40, t0: 100, type: F.TYPES_EPINGLE.etendue }], coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [60, 0, 0] }] });
  v.pause[1] = 2; v.fantome.fill(0); v.additionFantome.fill(0); termes.forEach((x, k) => { v.additionFantome[k] = x; });
  // (refondu à la décision 182 (c)) le chemin que la règle prendra, au champ 56 : ses cellules, 0,75 S chacune
  const P = F.PP_APERCU * F.PP_LARGEUR; v.cheminsPoussee[P + F.PP_N] = cellules; v.cheminsPoussee[P + F.PP_PRIX] = 1000 * F.PRIX_CELLULE;
  return net(texteFantome(v, c));
}
test('184 (b) : l\'aperçu d\'une Poussée dit ce qu\'elle prend au Trésor, et jamais que ton sucre ne change pas', () => {
  const P = { type: 'pousser', epingle: 3 };
  // (refondu à la décision 182 (a) et (c) du J3, § 0.64 : elle paie ses cellules, 0,75 S chacune, quinze au plus ; formes d'avant : « Poussée · Trésor : 15 S de
  // moins », tout le Trésor, « 40 S de moins », son plafond, et « 15 S de moins · Revenu + 3 · Entretien : 1 S de plus »)
  assert.equal(apercu(P, 15, [], 8), 'Poussée · 8 cellules en 4 s · Trésor : 6 S de moins\nAppel bloqué 6 s');
  assert.equal(apercu(P, 60, [], 15), 'Poussée · 15 cellules en 6 s · Trésor : 11 S de moins\nAppel bloqué 6 s', 'quinze cellules au plus');
  assert.equal(apercu(P, 15, [3, -1], 8), 'Poussée · 8 cellules en 4 s · Trésor : 6 S de moins · Revenu + 3 · Entretien : 1 S de plus\nAppel bloqué 6 s');
  assert.equal(apercu({ type: 'mordre', cible: AZUR, x: 67, y: 52 }, 15).split('\n')[0], 'Morsure · effet : ton sucre ne change pas', 'un autre acte garde sa phrase');
  for (const t of [apercu(P, 15, [], 8), apercu(P, 15, [3, -1], 8)]) conforme(t);
});

// ---------------------------------------------------------------- (c) ce qui use le plus

// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « contre un reste d'Azur », « usé par un reste d'Azur », « Reste d'Azur : coupé de son cœur »)
test('184 (c) : plus de cellules grises que de vives autour de celles qui s\'usent, « un bras coupé d\'Azur » ; autant ou moins, « Azur »', () => {
  const dit = gris => { const [t] = modeleDe(lire({ contact: PRES, gris })).tombes; return [net(t.texte), t.reste]; };
  assert.deepEqual(dit([[67, 51], [67, 52]]), ['2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s', true]);
  assert.deepEqual(dit([[67, 51]]), ['2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s', false]);
  // autant des deux : ELLE sans la cellule (67, 53), une vive et une grise
  const v = lire({ contact: PRES, gris: [[67, 51]], etrangers: ELLE.filter(([x, y]) => !(x === 67 && y === 53)) }); assert.match(net(modeleDe(v).tombes[0].texte), /contre Azur/);
});

// (Décision 187 b, M7 de la seconde contre-épreuve) une Morsure d'Azur qui a pris tient aussi les cellules grises de sa souche : elles ne mordent pas, elles usent
test('187 (b), M7 : dans le bras d\'une Morsure d\'Azur, une cellule usée surtout par un reste gris n\'est pas « mordue par Azur » : elle s\'use contre un reste', () => {
  const j2 = { intentionsAutres: [[AZUR, G.morsure, 66, 52, 1, -1]] }, dit = gris => { const m = modeleDe(...[235, 239, 299, 300].map(tic => lire({ contact: PRES, gris, j2, tic }))); return [net(m.tombes[0].texte), net(m.tombes[0].court)]; };
  assert.deepEqual(dit([]), ['2 cellules à toi mordues par Azur, la première tombe en moins de 6 s', '2 à toi mordues par Azur : 6 s']);
  assert.deepEqual(dit([[67, 51], [67, 52]]), ['2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s', '2 à toi contre un bras coupé d\'Azur : 6 s']);
});

// (Refondu à la décision 186 (i) : rejouée contre l'Azur de son jour, la partie de la graine 14 n'a plus ce combat-là. Forme d'avant : graine 14, tic 2 571, en
// (57, 61), « Ta cellule tombe dans 1 pouls contre un reste d'Azur »)
test('184 (c) : partie du cinquième joueur neuf, graine 21, 6:32 — le reste gris fait les trois quarts de la force, l\'écran le nomme', () => {
  let vu = null;
  suivre('e', 21, 3910, 3921, (v, m, monde) => {
    if (v.tic !== 3921) return;
    const T = monde.travail, t = m.tombes.find(q => q.x === 82 && q.y === 55), f = { gris: 0, vif: 0 };
    for (const i of perdent(v, t, F.JOUEUR)) for (const j of huit(v.W, i)) if (monde.proprio[j] === AZUR && T.cF[j] > 0) f[monde.tDelie[j] >= 0 ? 'gris' : 'vif'] += T.cF[j] / T.cK[j];
    vu = [net(t.texte), f.gris > 2 * f.vif, f.vif > 0];
  });
  assert.deepEqual(vu, ['3 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s', true, true]);
});

test('184 (c) : une rupture par l\'usure nomme elle aussi ce qui l\'a le plus usée', () => {
  // (refondu, décision 190 e : la rupture sépare cinq cellules, sans quoi l'écran se tait ; forme d'avant : CORPS.slice(0, -1), rien derrière la cellule morte)
  const corps = [...CORPS.filter(([x]) => x < 65), ...segment(66, 47, 66, 51)];
  const i = 52 * 104 + 66, dit = (gris, cellules = [[67, 51], [67, 52], [67, 53]]) => {
    const v = F.creerLecteur().lire(trameEveil({ tic: 300, corps, etrangers: cellules.map(([x, y]) => [x, y, AZUR]), j2: codeAzur(corps.length, cellules.length), evenements: [{ type: 'rupture', a1: F.JOUEUR, a2: i, a3: F.CAUSES_RUPTURE.usure }] }));
    for (const [x, y] of cellules.slice(0, gris)) v.cellules[F.CE_LARGEUR * (y * v.W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
    return net(modeleDe(v).ruptures[0].texte);
  };
  assert.deepEqual([0, 1, 2, 3].map(n => dit(n)), ['Rompu ici : usé au contact d\'Azur', 'Rompu ici : usé au contact d\'Azur', 'Rompu ici : usé par un bras coupé d\'Azur', 'Rompu ici : usé par un bras coupé d\'Azur']);
  assert.equal(dit(1, [[67, 51], [67, 52]]), 'Rompu ici : usé au contact d\'Azur', 'une grise et une vive : autant des deux, ce n\'est pas un reste');
});

test('184 : un combat où les deux côtés perdent n\'est pas un combat contre un reste ; le reste gris y garde son nom', () => {
  const m = modeleDe(lire({ contact: [...PRES, [67, 52, 2]], gris: [[67, 51], [67, 52], [67, 53]] })), v = lire({});
  assert.equal(m.tombes[0].reste, false); assert.ok(poser(m, cameraDe(v)).etiquettes.some(e => e.genre === 'reste'));
});

// ---------------------------------------------------------------- (d) la part des veines, celle du corps

// (refondu, décision 194 b : la phrase dit « − 2 S », et le pouls où elle est née est dans sa cause ; quand ni les
// unes ni les autres ne font les deux tiers de la hausse, « Ton corps coûte plus » porte tout, et se juge ici aussi ; formes d'avant : « Entretien − 2 S par pouls », `gain.t0`)
test('184 (d) : trois parties de joueurs neufs — « Tes veines ont épaissi » et « Ton corps a grandi » ne portent que leur propre part de la hausse', () => {
  let dits = 0;
  for (const [joueur, graine, fin] of [['e', 21, 3600], ['e', 22, 3200], ['d', 13, 1500]]) {
    const pouls = [];
    suivre(joueur, graine, 60, fin, (v, m) => {
      if (v.tic % 60 !== 59) return;
      pouls.push({ veines: v.tableauBord[F.TB_ENTRETIEN_VEINES], tissu: v.tableauBord[F.TB_ENTRETIEN_TISSU], pompe: v.lignes[3] });
      const g = m.gain, t = net(g.texte), q = /^(?:Tes veines ont épaissi|Ton corps a grandi|Ton corps coûte plus) : − (\d+) S$/.exec(t); if (q === null || g.cause.p !== (v.tic + 1) / 60) return;
      // (refait à la décision 199 a, 2 : depuis le pouls d'avant, ou celui d'avant encore ; forme d'avant : celui d'avant encore seulement)
      const la = pouls.at(-1), n = Number(q[1]); dits++;
      const part = p => { const dv = la.veines - p.veines, dt = la.tissu - p.tissu; return Math.max(1, Math.round(/veines/.test(t) ? dv : /grandi/.test(t) ? dt : dv + dt + la.pompe - p.pompe)); };
      assert.ok([part(pouls.at(-3)), part(pouls.at(-2))].includes(n), `${joueur} ${graine}, tic ${v.tic} : « ${t} », ${part(pouls.at(-3))} en deux pouls, ${part(pouls.at(-2))} en un`);
    });
  }
  assert.ok(dits >= 5, `${dits} fois`);
});

// ---------------------------------------------------------------- (e) l'aide de la Lame

// (refondu, décision 244 : le geste et les deux prix, celui de la rivale éclairée à son nom. Formes d'avant : « Trace dans la lumière : la Lame s'arrête à son bord », que quatre lecteurs sur quatre n'ont pas
// comprise ; et, sans rien d'éclairé, « Lame : trace un trait en travers d'une veine · gratuit chez toi, 1 Appel chez une rivale »)
test('184 (e), 244 : la Lame armée, une cellule d\'Azur éclairée, la ligne d\'aide dit le geste, et le prix chez Azur ; sans rien d\'éclairé chez elle, chez une rivale', () => {
  const lecteur = F.creerLecteur(); let vus = 0;
  rejouerNeuf(21, { joueur: 'e', fin: 2662, suivre(m, P) {
    if (m.tic !== 2541) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer), document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true, barre: casesBarre(TOUT) };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), D = disposition(1400, 966, d);
    hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
    const camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(camera, 1400, 966, D.marges); poserBoite(camera, { cx: 57, cy: 57.5, rayon: 50 });
    const aide = () => { const e = { arme: null, lame: true, jalons: [] }, M = modeleHud({ vue: v, etat: e, camera, disposition: D, notions: TOUT }); hud.image(M); ecran.image(M, v, camera, e, {}); return net(role(document.body, 'aide-ordre').textContent); };
    v.jetons[F.JE_LIBRES] = 1; const dite = aide();
    // (décision 224 a : la Lame s'arrête où s'arrête la lumière. Forme d'avant : « Passe par la lumière : tout ton trait coupe »)
    assert.equal(dite, 'Trace un trait en travers d\'un bras. Le tien : gratuit. Azur : 1 Appel.'); conforme(dite);
    const zone = Uint8Array.from(v.porteeLame); for (let i = 0; i < v.N; i++) if (v.proprio[i] === AZUR) v.porteeLame[i] = 0;
    v.tic++; assert.equal(aide(), 'Trace un trait en travers d\'un bras. Le tien : gratuit. Une rivale : 1 Appel.', 'rien d\'elle n\'est à portée');
    v.porteeLame.set(zone); const une = v.proprio.findIndex((p, i) => p === AZUR && zone[i] !== 0); v.proprio[une] = 3; v.tic++; assert.equal(aide(), 'Trace un trait en travers d\'un bras. Le tien : gratuit. Une rivale : 1 Appel.', 'deux rivales éclairées : ni l\'une ni l\'autre'); v.proprio[une] = AZUR;
    v.jetons[F.JE_LIBRES] = 0; v.tic++; assert.match(aide(), /^Sans Appel libre, la Lame ne coupe que ton corps\.$/);
    rendreTrame(P, t.buffer); vus++;
  } });
  assert.equal(vus, 1);
});

test('184 : la lumière de la Lame suit la trame : au tic suivant, une cellule qui n\'est plus à portée s\'éteint', () => {
  const v = lire({ s1: { porteeLame: (x, y) => (x === 67 && y === 52 ? F.PL_TRAIT | F.PL_BOUT : 0) } }), c = cameraDe(v), eclaire = () => {
    let n = 0; const ctx = { fillStyle: '', setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fillRect() { if (this.fillStyle === COULEURS_LUMIERE.coupe) n++; } };
    tracerLumiereLame(ctx, v, c, 1); return n;
  };
  assert.equal(eclaire(), 1); v.porteeLame.fill(0); v.tic++; assert.equal(eclaire(), 0);
});

// ---------------------------------------------------------------- (f) un reste qui n'use rien

const USE = 'Bras coupé d\'Azur : il use encore ce qui le touche', COUPE = /^Bras coupé d'Azur(?: : il tombe en moins de \d+ s)?$/;
test('184 (f) : graine 22, de 2:44 à 3:10 — un reste ne dit « il use encore » que quand une cellule à toi qui le touche perd', () => {
  const compte = { use: 0, dort: 0 };
  suivre('e', 22, 1640, 1900, (v, m) => {
    if (m.restes.length === 0) return;
    const o = m.restes[0], file = [o.y * v.W + o.x], vus = new Set(file); let use = false;
    for (const i of file) for (const j of huit(v.W, i)) {
      if (v.proprio[j] === F.JOUEUR && v.contact[j] > 0 && v.contact[j] < F.CONTACT_SANS_PERTE) use = true;
      if (!vus.has(j) && v.proprio[j] === AZUR && v.cellules[F.CE_LARGEUR * j + F.CE_SAT] === F.SAT_LAMBEAU) { vus.add(j); file.push(j); }
    }
    compte[use ? 'use' : 'dort']++; assert.ok(use ? net(o.texte).startsWith(USE) : COUPE.test(net(o.texte)), `tic ${v.tic} : « ${net(o.texte)} », ${use}`); assert.equal(/use encore/.test(net(o.court)), use);
  });
  assert.ok(compte.use >= 100 && compte.dort >= 10, JSON.stringify(compte));
});

test('184 (f) : la feuille d\'une cellule grise ne dit « il use encore » que si c\'est vrai ; son temps, s\'il est connu, suit', () => {
  const GRIS = ELLE.filter(([x]) => x === 67).map(([x, y]) => [x, y]), feuille = o => { const f = feuilleDe(lire({ gris: GRIS, ...o }), { genre: 'rivale', org: AZUR, x: 67, y: 50 }, { notions: ['morsure'] }); return [...f.vu, ...f.pourquoi].map(net); };
  assert.ok(feuille({}).includes('Bras coupé d\'Azur : plus rien ne le relie à son cœur.'), feuille({}).join(' | '));
  assert.ok(feuille({ contact: PRES }).includes('Bras coupé d\'Azur : il use encore ce qui le touche.'), feuille({ contact: PRES }).join(' | '));
  const tombe = GRIS.map(([x, y]) => [x, y, 6]), dit = contact => net(modeleDe(lire({ gris: GRIS, contact })).restes[0].texte);
  assert.equal(dit(tombe), 'Bras coupé d\'Azur : il tombe en moins de 36 s'); assert.equal(dit([...tombe, [66, 52, 5]]), 'Bras coupé d\'Azur : il use encore ce qui le touche, et tombe en moins de 36 s');
  for (const t of [dit([]), dit(tombe), ...feuille({}).filter(l => /^Bras coupé/.test(l))]) conforme(t);
});

test('184 : un reste qui vient de naître plus loin ne prend pas le nom de celui qui te touche', () => {
  const touche = [[67, 51], [67, 52], [67, 53]], loin = ELLE.filter(([, y]) => y === 60).map(([x, y]) => [x, y]);
  assert.ok(loin.length > 3 * touche.length); assert.equal(modeleDe(lire({ gris: [...touche, ...loin] })).restes[0].x, 67);
});

// ---------------------------------------------------------------- (h) le cœur repu qui marche

test('184 (h) : un cœur repu en marche porte son mot, « Ton cœur part manger », sur la carte et parmi les étiquettes ; sans chemin, rien', () => {
  const coeur = { x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], faim: 5, repu: 1 }, vueDe = o => F.creerLecteur().lire(trameEveil({ corps: [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 52, 66, 40)], tic: 600, coeurs: [{ ...coeur, ...o }] }));
  const v = vueDe({ cible: [66, 40] }), c = cameraDe(v), s = scene(v, { lentille: 0 }, c);
  assert.equal(net(s.fleche.texte), 'Ton cœur part manger'); assert.equal(s.fleche.repu, true); assert.ok(etiquettesScene(s, []).includes(s.fleche));
  const toile = creerDocument().createElement('canvas'); creerLentilles({ toile, densite: () => 1 }).dessiner(v, { lentille: 0 }, c, { largeur: 1400, hauteur: 966 });
  let alpha = 1; const ecrits = [];
  for (const a of toile.getContext('2d').appels) { if (a[0] === '=globalAlpha') alpha = a[1]; else if (a[0] === 'fillText') ecrits.push([net(a[1]), alpha]); }
  assert.deepEqual(ecrits.filter(e => /cœur part/.test(e[0])), [['Ton cœur part manger', 1]], 'lisible : écrit sans transparence');
  assert.equal(scene(vueDe({}), { lentille: 0 }, c).fleche, null);
});

// ---------------------------------------------------------------- les sabotages de la contre-épreuve qui passaient inaperçus

test('184 (h) : le chemin du cœur n\'est publié qu\'à sa troisième faim de suite : à la deuxième, il n\'est pas encore en marche', () => {
  const vus = [0, 0];
  suivre('e', 21, 1100, 3300, v => { const f = v.coeurs[F.CO_FAIM], marche = v.chemins[F.CM_PAS] > 0; if (f === 2) vus[0]++; if (f < 3) assert.equal(marche, false, `tic ${v.tic}, faim ${f}`); else if (marche) vus[1]++; });
  assert.ok(vus[0] >= 60 && vus[1] >= 100, `${vus}`);
});

test('184 (h) : « Ta Morsure n\'a pas encore pris » ne se dit pas d\'une Morsure qui a pris : le trait hors de son bras est trop loin', () => {
  const trait = { type: 'couper', x0: 82, y0: 56, x1: 82, y1: 64, cible: AZUR }, dit = porteeLame => refusCoupe(lire({ epingles: [{ numero: 3, x: 84, y: 60, t0: 200, type: F.TYPE_MORSURE }], s1: { porteeLame } }), trait);
  assert.ok(dit(() => 0) > REFUS_ECRAN.pasPrise, 'elle vient d\'être posée');
  assert.equal(dit((x, y) => (x === 84 && y === 60 ? F.PL_TRAIT | F.PL_BOUT | F.PL_BRAS : 0)), F.RAISONS.horsTerritoire);
});

test('184 (h) : la feuille d\'une structure d\'Azur trop loin ne conseille le bras d\'une Morsure que s\'il y en a un', () => {
  const dite = porteeLame => {
    const v = lire({ j2: { structuresAutres: [[AZUR, 9, F.coderStructure(F.TYPES_STRUCTURE.pont, 0), 80, 60, F.coderEtat(false, 6), 0, 1000, 0, 5]] }, s1: { porteeLame } });
    const f = feuilleDe(v, { genre: 'structureAutre', org: AZUR, numero: 9 }, { notions: ['coupe', 'morsure'] }); assert.equal(f.decisions.find(d => d.nom === 'trancher').inactif, true);
    return f.pourquoi.map(net).join(' | ');
  };
  assert.match(dite(() => 0), /trop loin pour couper, passe à 2 cellules de ton corps\.$/); assert.match(dite((x, y) => (x === 60 && y === 52 ? F.PL_TRAIT | F.PL_BRAS : 0)), /le long du bras d'une Morsure\.$/);
});

// (refondu, décision 186 e : « vers la droite » ; formes d'avant : « l'est », « l'ouest », « le sud », « le nord », « le sud-est »…)
// (refondu, décision 194 b : le flocon a son nom, « du haut à gauche » ; la feuille du gain garde les huit côtés pour dire où cela se passe ; forme d'avant : « Ton flocon vers la droite est vide »)
test('184 (h) : la feuille du gain dit le bon côté, des huit', () => {
  const E = corps => ({ corps, evenements: [{ type: 'rupture', a1: F.JOUEUR, a2: 0, a3: F.CAUSES_RUPTURE.coupe }] }), vers = (dx, dy) => {
    const o = E(corpsSur([])); o.evenements[0].a2 = (52 + dy) * 104 + 52 + dx; return / : 6 S, vers (.*)$/.exec(jouer([pouls(), pouls({ ...o, coupe: 6 })]).at(-1).pourquoi.find(t => t.startsWith('· ta coupe')))[1];
  };
  assert.deepEqual([[9, 0], [-9, 0], [0, 9], [0, -9], [9, 9], [-9, 9], [9, -9], [-9, -9]].map(([a, b]) => vers(a, b)), ['la droite', 'la gauche', 'le bas', 'le haut', 'le bas à droite', 'le bas à gauche', 'le haut à droite', 'le haut à gauche']);
  assert.equal(versOu(-1), '', 'partout, ou l\'écran ne le sait pas : rien');
});
