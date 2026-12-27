// Sprint S1, décision 163 du directeur (cahier du jalon 3, § 0.45), point (f) : Azur coupée sait qu'elle ne mange plus. Sous la donnée
// `conduite: 1`, ses vivres (décision 162 c) se comptent à son cœur, comme l'objectif (162 d) : le corps qui porte le cœur le moins
// nourri, pas les lambeaux tranchés. Forme d'avant (162 c) : la réserve sous toutes ses cellules ; à 3:00 de la graine 14 du quatrième
// joueur neuf, sa conduite comptait 1 171 S et l'objectif 138 : elle n'avait jamais faim, et l'écran ne le disait pas.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-163b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { vivresDuCoeur, assiegee } from '../src/logique/traiter.js';
import { candidatsRivale, listeCandidats, vivres, CONDUITE } from '../src/logique/rivales/rivale.js';
import * as F from '../src/logique/trame-format.js';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const G = F.GENRES_INTENTION, OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };

/** Azur (x 28..32, y 18..22, cœur en (30, 20)) sur son flocon 1 ; un lambeau sans cœur (x 45..47, y 19..21) sur le flocon 2, riche ; le
 * joueur loin. `relie` : le bras qui les joint. `flocons` : [x, y, rayon, S par cellule]. */
function scene({ conduite = 1, relie = false, flocons = [[30, 20, 1, 30], [46, 20, 2, 60]], etiquettes = true } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (let i = 0; i < monde.N; i++) azur.revele[i] = 1;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, y * L + x, 1);
  for (let y = 19; y <= 21; y++) for (let x = 45; x <= 47; x++) naitre(monde, azur, y * L + x, 1);
  if (relie) for (let x = 33; x <= 44; x++) naitre(monde, azur, 20 * L + x, 1);
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, y * L + x, 1);
  placerCoeur(monde, azur, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 6);
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; if (etiquettes) composerCorps(monde); monde.tic = 12;
  return { monde, joueur, azur, L, ix: (x, y) => y * L + x };
}
const lire = s => { const n = candidatsRivale(s.monde, s.azur.id); return listeCandidats(s.monde).slice(0, n).filter(c => c.genre === G.appelGisement).map(c => ({ cible: c.cible, x: c.x, y: c.y, U: c.U, prix: c.prix })); };
const champ = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return Array.from(creerLecteur().lire(tampon).vivres); };
const auCoeur = (s, x, y) => { const v = new Int32Array(2); vivresDuCoeur(s.monde, s.azur, s.ix(x, y), v); return v[0]; };

test('163 (f) : ses vivres sont ce que mange le corps de son cœur — le bras tranché, ce que mange le lambeau ne compte plus (avant : 690 S), et c\'est le nombre de l\'objectif', () => {
  const s = scene();   // cinq cellules à 30 S sous son cœur ; neuf à 60 S sous le lambeau
  assert.notEqual(s.monde.corps[s.ix(46, 20)], s.monde.corps[s.ix(30, 20)], 'le témoin : deux corps');
  assert.equal(vivres(s.monde, s.azur), 150);
  assert.equal(auCoeur(s, 30, 20), 150, 'le compte de l\'objectif');
  const r = scene({ relie: true });   // relié : le bras et le bout du flocon comptent
  assert.equal(vivres(r.monde, r.azur), auCoeur(r, 30, 20));
  assert.ok(vivres(r.monde, r.azur) >= 690, String(vivres(r.monde, r.azur)));
  // avant que composerCorps n'ait mis d'étiquette, tout compte : la même règle que le siège
  const n = scene({ etiquettes: false });
  assert.equal(vivres(n.monde, n.azur), 690);
});

test('163 (f) : une cellule née depuis le dernier calcul des corps, sans étiquette encore, compte déjà dans ses vivres, à sa conduite comme à l\'objectif', () => {
  const s = scene({ flocons: [[30, 20, 1, 30], [34, 20, 1, 40]] });   // le second flocon touche le corps de son cœur (x 28..32) sans être mangé
  assert.deepEqual([vivres(s.monde, s.azur), auCoeur(s, 30, 20)], [150, 150]);
  naitre(s.monde, s.azur, s.ix(33, 20), 1);
  assert.equal(s.monde.corps[s.ix(33, 20)], 0, 'le témoin : née au tic 12, le calcul des corps ne la connaît pas');
  assert.deepEqual([vivres(s.monde, s.azur), auCoeur(s, 30, 20)], [190, 190]);
});

test('163 (f) : tranchée, elle a faim tout de suite — le flocon vaut ce qu\'il contient, et l\'écran le dit (champ 51)', () => {
  const loin = [80, 20, 1, 140];   // cinq cellules, 700 S, à 33 cellules du lambeau
  const flocons = [[30, 20, 1, 30], [46, 20, 2, 60], loin];
  const coupee = scene({ flocons }), reliee = scene({ flocons, relie: true });
  assert.ok(150 <= CONDUITE.faim);
  const c = lire(coupee).find(q => q.cible === 3), r = lire(reliee).find(q => q.cible === 3);
  assert.ok(Math.abs(c.U - (700 - c.prix)) < 1e-6, `${c.U} pour 700 − ${c.prix}`);
  assert.ok(r.U < c.U, `reliée, elle mange : ${r.U}`);
  assert.deepEqual([champ(coupee)[F.VI_FAIM], champ(reliee)[F.VI_FAIM]], [1, 0], 'avant : [0, 0]');
  assert.equal(champ(coupee)[F.VI_RESTE], 150);
});

test('163 (f) : le flocon où elle n\'a plus qu\'un lambeau redevient une cible, hors de son corps ; reliée, non', () => {
  assert.deepEqual(lire(scene({ relie: true })).filter(c => c.cible === 2), [], 'elle y mange : rien à appeler');
  const s = scene(), l = lire(s).filter(c => c.cible === 2);
  assert.equal(l.length, 1, 'avant : aucune, le lambeau y mangeait pour elle');
  const i = s.ix(l[0].x, l[0].y);
  assert.ok(s.monde.gisement[i] === 2 && s.monde.proprio[i] === 0 && s.monde.reserve[0][i] > 0, 'une cellule pleine, libre');
});

test('163 (f) : à plusieurs cœurs, le moins nourri compte', () => {
  const s = scene(), { monde, azur, ix } = s;
  azur.etat.coeurs.push(nouveauCoeur(monde.K, ix(46, 20), azur.etat.coeurs[0].prochain, 0)); composerCorps(monde);
  assert.deepEqual([auCoeur(s, 30, 20), auCoeur(s, 46, 20)], [150, 540]);
  assert.equal(vivres(monde, azur), 150, 'le premier, au corps de 150 S');
  // le second devient le moins nourri
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 2) monde.reserve[0][i] = 1;
  assert.equal(vivres(monde, azur), 9);
  // un cœur mort ne compte pas ; sans aucun cœur vivant, toutes ses cellules, comme au siège
  azur.etat.coeurs[1].cellule = -1; assert.equal(vivres(monde, azur), 150);
  azur.etat.coeurs[0].cellule = -1; assert.equal(vivres(monde, azur), 159);
});

// (décision 258 a : le champ 51 dit la même chose dans tout lieu ; ce qui ne change pas sans la donnée, c'est sa conduite. Forme d'avant : « ni faim, ni flocon redevenu cible, −1 au champ 51 », les six colonnes à −1)
test('163 (f) : sans la donnée `conduite`, rien ne change à ce qu\'elle fait — ni faim, ni flocon redevenu cible ; le champ 51, lui, dit ses vivres comme avec elle', () => {
  for (const conduite of [null, 0]) {
    const s = scene({ conduite, flocons: [[30, 20, 1, 30], [46, 20, 2, 60], [80, 20, 1, 140]] }), l = lire(s);
    assert.deepEqual(l.filter(c => c.cible === 2), []);
    assert.ok(!(l.find(c => c.cible === 3).U > 0), 'à 33 cellules, la règle d\'avant n\'y va pas');
    assert.deepEqual(champ(s), champ(scene({ conduite: 1, flocons: [[30, 20, 1, 30], [46, 20, 2, 60], [80, 20, 1, 140]] }))); assert.deepEqual(champ(s), [-1, -1, 150, 1, 1, 0]);
  }
});

test('163-5 : les deux parties du quatrième joueur neuf rejouées — tranchée, Azur a faim dès que son cœur n\'a plus que 200 S ; graine 14, dans les 3 s de la coupe de 2:56 (avant : jamais)', () => {
  // { graine: [tic de sa première coupe, tic où l'on arrête] } ; avant, à la graine 13, la faim venait à 4:30
  // Refondu par la décision 164 (c) : coupée, elle a faim aussi quand une baisse en une fois lui prend plus de la moitié de ses vivres ; le
  // critère est donc exigé aux deux graines, dans les 3 s. Forme d'avant (163 f) : `faim` égale à `reste` (le tic où son cœur tombe à
  // 200 S) aux deux graines, et les 3 s à la graine 14 seule ; à la graine 13, la faim venait 13,4 s après la coupe.
  for (const [graine, coupe, fin] of [[13, 1372, 1600], [14, 1764, 1860]]) {
    let lireTrame = null, faim = -1, reste = -1;
    rejouerNeuf(graine, { fin, suivre: m => {
      if (m.tic < coupe - 60) return true;   // (avant : m.tic <= coupe ; les 6 s d'avant la coupe sont lues pour voir qu'elle n'a pas faim avant)
      lireTrame ??= lecteurDuMonde(m);
      const V = lireTrame().vivres;
      if (faim < 0 && V[F.VI_FAIM] === 1) faim = m.tic;
      if (reste < 0 && V[F.VI_RESTE] <= CONDUITE.faim) reste = m.tic;
      return true;
    } });
    assert.ok(reste > 0, `graine ${graine} : le témoin, son cœur tombe à ${CONDUITE.faim} S avant le tic ${fin}`);
    assert.ok(faim <= reste, `graine ${graine} : faim au tic ${faim}, 200 S à son cœur au tic ${reste}`);
    assert.ok(faim >= coupe && faim - coupe <= 30, `graine ${graine} : faim au tic ${faim}, la coupe au tic ${coupe}`);
  }
});

// Décision 175 (§ 0.57 du J3). Plan « trancher », graine 4 : 1 047 tics de suite, la trame montrait le cœur provisoire d'un bout délié d'Azur, « a faim »,
// et elle se croyait affamée, son vrai cœur sur deux flocons. Mutations : tools/sondes/mutations-171.mjs, E5 à E7.
test('décision 175 : le cœur provisoire d\'un bout délié ne compte ni dans ses vivres, ni au champ 51, ni au siège, tant qu\'un vrai cœur vit ; un relais compte ; seul, il compte', () => {
  const avec = (provisoire, premier = true) => {
    const s = scene({ flocons: [[30, 20, 1, 100]] });
    s.azur.etat.coeurs.push(nouveauCoeur(s.monde.K, s.ix(46, 20), 0, provisoire));
    if (!premier) s.azur.etat.coeurs[0].cellule = -1;
    s.joueur.revele.fill(1);
    return { vivres: vivres(s.monde, s.azur), champ: champ(s).slice(0, 3), siege: assiegee(s.monde, s.azur) };
  };
  assert.deepEqual(avec(1), { vivres: 500, champ: [30, 20, 500], siege: false }, 'le bout délié n\'a rien à manger : son vrai cœur mange');
  assert.deepEqual(avec(0), { vivres: 0, champ: [46, 20, 0], siege: true }, 'témoin : un relais affamé est le plus mal nourri');
  assert.deepEqual(avec(1, false), { vivres: 0, champ: [46, 20, 0], siege: true }, 'son seul cœur, même provisoire');
});
