// Décision 172 (c), point 4 : un flocon vide se relie au gain. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md, § 6, défaut 8) a vu son gain tomber
// à + 2 S à 2:42 (graine 21) et à − 9 S à 2:59 (graine 22) sans savoir que son flocon de départ venait de se vider, et à + 1 S à 4:06 (graine 21) en
// accusant un cou trop mince, quand sa Poussée avait épaissi ses veines. L'écran le dit désormais au carnet et à l'Économie, au pouls où
// le gain baisse, avec le chiffre. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
// Refondu à la décision 194 (b) (cahier du J3, § 0.76 ; tests/gain-194.test.mjs en dit toutes les causes) : une seule règle, la même pour toutes : quand le gain perd 3 S ou plus en deux
// pouls, la rangée sous lui nomme ce qui a le plus baissé en deux pouls, avec sa part ; elle ne se dit plus au carnet (194-3 : au panneau seulement). Formes d'avant : une règle pour un
// flocon épuisé (ce qu'il donnait au plus en dix pouls, 30 s), une autre pour l'Entretien (deux pouls) ; « Ton flocon de départ est vide : − 13 S par pouls » et, au carnet, la même et « Pose
// un Appel sur un autre flocon. », que la feuille du gain dit désormais.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { lireLieu } from './aides/s1.mjs';
import { creerCamera } from '../src/interface/camera.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerHud, disposition, modeleHud, placeBulle } from '../src/interface/hud.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { corpsSur, GISEMENTS, jouer, pouls } from './aides/gain-194.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Sa partie du début à `fin` ; `voir(v, texte de l'Économie, annonces du carnet)` à chaque tic, le bilan de chaque pouls dans `pouls`. */
function suivre(graine, fin, voir, joueur = 'e') {
  const lecteur = F.creerLecteur(), r = creerRessenti(ecranDuLieu(lireLieu('contact'))), pouls = [];
  rejouerNeuf(graine, { joueur, fin: fin + 1, suivre(m, P) {
    if (m.tic === 0) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    if (v.tic % 60 === 59) { let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === F.JOUEUR) n++; pouls.push({ tic: v.tic, revenu: v.bilan[F.BI_REVENU], entretien: v.bilan[F.BI_ENTRETIEN], veines: v.tableauBord[F.TB_ENTRETIEN_VEINES], n }); }
    r.trame(v); voir(v, net(r.modele.gain.texte), r.annonces().map(a => net(a.texte)), pouls, net(r.modele.gain.feuille?.vu[0] ?? '')); rendreTrame(P, t.buffer);
  } });
}
// (refondu, décision 249 c, T2b-19 : « lequel, et que faire ? » ; forme d'avant : « Flocon de départ vide : − 9 S » ; sa part est au Détail)
// (réuni avec T3-3, décision 245 b : son nom est sa place dans la boîte, le même toute la partie ; forme d'avant : « Flocon sous ton cœur », puis « de gauche » quand son cœur est parti, à la graine 21)
// (T2b-2) celui du centre est « du milieu » : celui du départ est « de gauche » ; forme d'avant : « tout à gauche »
const DEPART = /^Flocon de gauche vide : vises-en un autre$/, PART = /^Le flocon de gauche est vide : (\d+) S de moins$/, SOUS = /^Flocon sous ton cœur vide : vises-en un autre$/;   // (SOUS : une scène sans lieu, où l'écran ne sait que ce que la trame montre)

// refondu à la décision 194 (b) ; formes d'avant : n borné par le revenu des dix pouls d'avant (13 S à la graine 21), une ligne de carnet au même tic, et, graine 21, la phrase encore écrite
// au tic 1760, où l'écran dit désormais ce que son Appel vient de lui apporter
test('172 (c) 4 : ses deux parties — au pouls où son gain baisse, l\'Économie dit que son premier flocon est vide et où il est, et le Détail combien il lui donne de moins ; le carnet n\'en dit rien', () => {
  for (const [graine, coup, encore, fin] of [[21, 1620, 1700, 1800], [22, 1679, 1790, 1860]]) {
    let quand = -1, dit = null, carnet = [], baisse = 0, apres = '';
    suivre(graine, fin, (v, gain, annonces, pouls, detail) => {
      if (DEPART.test(gain) && quand < 0) { quand = v.tic; dit = detail; conforme(gain); baisse = pouls.at(-3).revenu - pouls.at(-1).revenu; }
      carnet.push(...annonces.filter(a => /flocon/i.test(a)).map(a => [v.tic, a]));
      if (v.tic === coup || v.tic === encore) assert.match(gain, DEPART, `graine ${graine}, tic ${v.tic} : ce que l'Économie dit quand il a lu son gain`);
      if (v.tic === 1760) apres = gain;
    });
    const n = Number(PART.exec(dit)[1]);
    assert.ok(quand % 60 === 59 && quand <= coup, `graine ${graine} : dit au tic ${quand}`);
    assert.ok(n >= 5 && n <= baisse + 2, `graine ${graine} : ${n} S, quand son revenu a baissé de ${baisse} en deux pouls`);
    if (graine === 21) assert.equal(apres, 'Flocon du bas te nourrit : + 5 S', 'son Appel, sept secondes après');   // (T3-3, décision 245 b : son nom de toute la partie, vu du milieu de la boîte ; forme d'avant : « du bas à droite », vu du cœur)
    assert.deepEqual(carnet, [], `graine ${graine} : au panneau seulement`);
    conforme(dit);
  }
});

// refondu à la même décision, après ses captures : la trame donne à part ce que coûtent les veines et le tissu (champ 29) ; sur les trois S de plus de 4:06,
// deux viennent des veines et un tiers de S des treize cellules neuves. Forme d'avant : « Ton corps a grandi de 13 cellules : Entretien − 3 S par pouls »
// refondu à la décision 184 (d), cahier du J3, § 0.66 : le nombre est la part des veines (2,2 S), non toute la hausse de l'Entretien (3 S, forme d'avant)
// refondu à la décision 194 (b) ; forme d'avant : « Tes veines ont épaissi : Entretien − 2 S par pouls »
// refondu à la décision 199 (a, 2) : à 4:06 le gain tombe de + 5 à + 1 depuis le pouls d'avant, et là des cellules maigrissent (2,6 S) plus que l'Entretien ne monte (1,6 S) ; forme d'avant :
// « Tes veines ont épaissi : − 2 S », la plus lourde en deux pouls (2,5 S contre 2,3). La phrase des veines se lit à la graine 13, à 7:42
test('172 (c) 4 : graine 21, 4:06 — son gain tombe à + 1 S sans que son revenu baisse : l\'Économie n\'accuse aucun flocon ; graine 13, 7:42 — ses veines ont épaissi, elle dit ce qu\'elles coûtent', () => {
  let gain = '', vus = []; const lire = tic => (v, g, annonces, pouls) => { if (v.tic === tic) { gain = g; vus = pouls.slice(-3); } };
  suivre(21, 2461, lire(2460)); assert.equal(gain, 'Des cellules maigrissent : − 3 S'); conforme(gain);
  suivre(13, 1381, lire(1380), 'd'); const m = /^Tes veines ont épaissi : − (\d+) S$/.exec(gain);
  assert.ok(m, gain); assert.equal(Number(m[1]), Math.round(vus[2].veines - vus[0].veines)); assert.equal(Number(m[1]), 2);
  conforme(gain);
});

const vide = (n, o = {}) => ({ gisements: GISEMENTS.map(g => ({ ...g, ...(g.numero === n ? { reste: 0 } : {}) })), ...o }), dits = (P, o) => jouer(P, o).map(d => (d.ton === 'etat' ? '' : d.texte));

// refondu à la décision 194 (b), sur des pouls dont les comptes tombent juste (tests/aides/gain-194.mjs). Formes d'avant : « Ton flocon vers le haut à gauche est vide : − 9 S par pouls » ; la
// phrase restait 30 s (DUREE_GAIN), même remontée ; ce flocon vide sans baisse du revenu, ou que ton corps ne tenait pas, se taisait déjà
test('172 (c) 4 : un autre flocon se dit par sa direction ; rien sans baisse du gain, ni pour un flocon qui ne te nourrissait pas ; la phrase s\'en va cinq pouls après la chute', () => {
  const D = pouls({ flocons: { 0: 12, 2: 9 }, corps: corpsSur([2]) });
  assert.deepEqual(dits([D, D, { ...D, ...vide(2), flocons: { 0: 12 } }]), ['', '', 'Flocon de gauche vide : vises-en un autre']);
  assert.deepEqual(dits([D, D, { ...D, ...vide(2), flocons: { 0: 21 } }]), ['', '', ''], 'le gain n\'a pas baissé');
  const sien = pouls({ flocons: { 0: 12 } }); assert.deepEqual(dits([sien, sien, { ...sien, ...vide(2), maigre: 5 }]), ['', '', 'Des cellules maigrissent : − 4 S'], 'il nourrissait Azur, pas toi : ce n\'est pas lui');
  const bas = { ...pouls({ flocons: {} }), ...vide(0) };
  assert.deepEqual(dits([sien, sien, ...Array(8).fill(bas)]).map(t => t !== ''), [false, false, true, true, true, true, true, true, false, false]);
  assert.match(dits([sien, sien, bas])[2], SOUS);
  // une partie reprise en route : la même phrase (forme d'avant : « Flocon sous ton cœur vide : − 12 S », quand l'écran ne savait pas lequel était celui du départ)
  assert.match(dits([sien, sien, bas], { debut: 50 })[2], SOUS);
  for (const t of ['Flocon de gauche vide : vises-en un autre', 'Flocon sous ton cœur vide : vises-en un autre']) conforme(t);
});

// refondu avec lui (champ 29) : avant, « grandi » se disait dès que le nombre de cellules montait (2 cellules pour 2 S, graine 21, 5:53)
// refondu à la décision 184 (d) : chacun ne porte que sa part. Formes d'avant : toute la hausse, « − 4 S » pour trois S de cellules ou de veines, « − 5 S » de même
// refondu à la décision 194 (b) : l'Entretien se compare aux autres causes au lieu de passer après un flocon vide ; formes d'avant : « Ton corps a grandi de 12 cellules : Entretien − 3 S par
// pouls », et rien quand veines et cellules y sont à parts égales (« Ton corps coûte plus » le dit désormais)
test('172 (c) 4 : ce qui a grandi, veines ou cellules, ne se dit que s\'il explique la hausse de l\'Entretien, et jamais à la place d\'une cause plus lourde', () => {
  const la = (veines, tissu, n, o = {}) => pouls({ veines, tissu, corps: corpsSur([], n), ...o }), A = la(6, 4, 40), dit = (...a) => dits([A, A, la(...a)])[2];
  assert.equal(dit(6.8, 7.2, 52), 'Ton corps a grandi : − 3 S'); assert.equal(dit(9, 4.8, 52), 'Tes veines ont épaissi : − 3 S'); assert.equal(dit(9, 4.8, 38), 'Tes veines ont épaissi : − 3 S', 'même si le corps a perdu deux cellules');
  assert.equal(dit(8, 6, 52), 'Ton corps coûte plus : − 4 S', 'à parts égales : ni l\'un ni l\'autre'); assert.equal(dit(6.5, 7.5, 40), 'Ton corps coûte plus : − 4 S', 'le corps n\'a pas grandi');
  // (refait à la décision 199 a : deux S de moins sur treize ; forme d'avant : sur trois, où c'est maintenant une chute, les deux tiers du gain)
  const riche = { flocons: { 0: 24 } }, B = la(6, 4, 40, riche); assert.equal(dits([B, B, la(6, 6, 52, riche)])[2], '', 'deux S de moins : trop peu pour le dire'); assert.equal(dit(6, 6, 52), 'Ton corps a grandi : − 2 S');
  assert.equal(dit(6.2, 4.8, 52, { flocons: { 0: 8 } }), 'Flocon sous ton cœur donne moins : − 6 S', '(refondu, décision 249 c : forme d\'avant, « Flocon de départ ») le revenu a baissé bien plus que l\'Entretien n\'a monté');
  for (const t of [dit(6.8, 7.2, 52), dit(9, 4.8, 52), dit(8, 6, 52)]) conforme(t);
});

// refondu à la décision 194 (b) : les phrases, et des pouls dont les comptes tombent juste
test('172 (c) 4 : une partie neuve n\'hérite pas de la cause de l\'ancienne', () => {
  const r = creerRessenti(), lecteur = F.creerLecteur(), sien = pouls({ flocons: { 0: 12 } }), bas = { ...pouls({ flocons: {} }), ...vide(0) };
  assert.match(dits([sien, sien, bas], { r, lecteur })[2], SOUS);
  // ni de ses comptes : les deux premiers pouls de la nouvelle partie ne se comparent pas à l'ancienne
  assert.deepEqual(dits([bas, bas], { r, lecteur }), ['', '']);
});

// refondu à la décision 194 (b, c) : la phrase tient sur une rangée ; forme d'avant : « Ton flocon de départ est vide : − 12 S par pouls », à la ligne dans 186 px
test('172 (c) 4 : l\'Économie écrit la cause sous le gain, à ses deux tailles', () => {
  const v = F.creerLecteur().lire(trameEveil({ tic: 300, bilan: { S: { revenu: 20, entretien: -16, pertes: -2 } } })), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  const dit = 'Flocon de départ vide : − 12 S';
  for (const [l, h] of [[1400, 966], [823, 707]]) {
    const d = disposition(l, h, { j2: true, u1: true }), de = gain => modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: ['morsure'], gain });
    const m = de({ texte: dit, ton: 'perte', tresor: 0, feuille: null, version: 1 }); assert.equal(m.bandeau.economie.cause, dit);
    const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true } }); hud.disposer(l, h, { u1: true });
    hud.image(m); const e = role(hud.racine, 'economie-cause'); assert.equal(net(e.textContent), dit); assert.equal(e.hidden, false);
    hud.image(de({ texte: '', ton: 'etat', tresor: 0, feuille: null, version: 2 })); assert.equal(role(hud.racine, 'economie-cause').hidden, true);
    // une bulle sait la hauteur du panneau : la ligne de la cause l'a descendu, quand il est plein
    // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas, la hauteur se lit dans ce qu'elle évite ; forme d'avant : le haut d'une bulle posée sous l'Économie)
    const bulle = ec => placeBulle(d, camera, { id: 'x', titre: 'Titre', texte: 'Une bulle.', ancre: { genre: 'place', place: 'economie' } }, undefined, null, ec).economie.h;
    const ec = { ...m.bandeau.economie, plein: 'Ton trésor est plein, le surplus se perd. '.repeat(3), corps: 'Ton corps est trop mince pour porter son sucre. '.repeat(3) }, y1 = bulle(ec), y0 = bulle({ ...ec, cause: null }); assert.ok(y1 >= y0 + 19 * d.e - 1e-6, `${l} × ${h} : ${y0} puis ${y1}`);
  }
});
