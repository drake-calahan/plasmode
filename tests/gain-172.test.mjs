// Décision 172 (c), point 4 : un flocon vide se relie au gain. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md, § 6, défaut 8) a vu son gain tomber
// à + 2 S à 2:42 (graine 21) et à − 9 S à 2:59 (graine 22) sans savoir que son flocon de départ venait de se vider, et à + 1 S à 4:06 (graine 21) en
// accusant un cou trop mince, quand sa Poussée avait épaissi ses veines. L'écran le dit désormais au carnet et à l'Économie, au pouls où
// le gain baisse, avec le chiffre. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera } from '../src/interface/camera.js';
import { creerRessenti, DUREE_GAIN } from '../src/interface/ressenti.js';
import { creerHud, disposition, modeleHud, placeBulle } from '../src/interface/hud.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Sa partie du début à `fin` ; `voir(v, texte de l'Économie, annonces du carnet)` à chaque tic, le bilan de chaque pouls dans `pouls`. */
function suivre(graine, fin, voir) {
  const lecteur = F.creerLecteur(), r = creerRessenti(), pouls = [];
  rejouerNeuf(graine, { joueur: 'e', fin: fin + 1, suivre(m, P) {
    if (m.tic === 0) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    if (v.tic % 60 === 59) { let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === F.JOUEUR) n++; pouls.push({ tic: v.tic, revenu: v.bilan[F.BI_REVENU], entretien: v.bilan[F.BI_ENTRETIEN], veines: v.tableauBord[F.TB_ENTRETIEN_VEINES], n }); }
    r.trame(v); voir(v, net(r.modele.gain.texte), r.annonces().map(a => net(a.texte)), pouls); rendreTrame(P, t.buffer);
  } });
}
const DEPART = /^Ton flocon de départ est vide : − (\d+) S par pouls$/;

test('172 (c) 4 : ses deux parties — au pouls où son gain baisse, l\'Économie et le carnet disent que son flocon de départ est vide, et combien il lui donnait', () => {
  for (const [graine, coup, encore, fin] of [[21, 1620, 1760, 1800], [22, 1679, 1790, 1860]]) {
    let quand = -1, dit = null, carnet = [], baisse = 0;
    suivre(graine, fin, (v, gain, annonces, pouls) => {
      if (DEPART.test(gain) && quand < 0) { quand = v.tic; dit = gain; baisse = Math.max(...pouls.slice(-10).map(p => p.revenu)) - pouls.at(-1).revenu; }
      carnet.push(...annonces.filter(a => /flocon/.test(a)).map(a => [v.tic, a]));
      if (v.tic === coup || v.tic === encore) assert.match(gain, DEPART, `graine ${graine}, tic ${v.tic} : ce que l'Économie dit quand il a lu son gain`);
    });
    const n = Number(DEPART.exec(dit)[1]);
    assert.ok(quand % 60 === 59 && quand <= coup, `graine ${graine} : dit au tic ${quand}`);
    assert.ok(n >= 5 && n <= baisse, `graine ${graine} : ${n} S, quand son revenu a baissé de ${baisse}`);
    if (graine === 21) assert.ok(Math.abs(n - 13) <= 1, `« ton premier flocon est vide : − 13 S » : ${n}`);
    assert.deepEqual(carnet, [[quand, `Ton flocon de départ est vide : − ${n} S par pouls. Pose un Appel sur un autre flocon.`]], `graine ${graine} : une fois, au même tic`);
    conforme(dit); conforme(carnet[0][1]);
  }
});

// refondu à la même décision, après ses captures : la trame donne à part ce que coûtent les veines et le tissu (champ 29) ; sur les trois S de plus de 4:06,
// deux viennent des veines et un tiers de S des treize cellules neuves. Forme d'avant : « Ton corps a grandi de 13 cellules : Entretien − 3 S par pouls »
// refondu à la décision 184 (d), cahier du J3, § 0.66 : le nombre est la part des veines (2,2 S), non toute la hausse de l'Entretien (3 S, forme d'avant)
test('172 (c) 4 : graine 21, 4:06 — son gain tombe à + 1 S sans que son revenu baisse : ses veines ont épaissi, l\'Économie dit ce qu\'elles coûtent', () => {
  let gain = '', vus = [];
  suivre(21, 2461, (v, g, annonces, pouls) => { if (v.tic === 2460) { gain = g; vus = pouls.slice(-3); } });
  const m = /^Tes veines ont épaissi : Entretien − (\d+) S par pouls$/.exec(gain);
  assert.ok(m, gain); assert.equal(Number(m[1]), Math.round(vus[2].veines - vus[0].veines)); assert.equal(Number(m[1]), 2);
  conforme(gain);
});

// une partie fabriquée, un pouls par trame : `pouls` [{ revenu, entretien, flocons }], le flocon 3 (68, 52) épuisé au pouls `vide`
const FLOCON = { numero: 3, x: 30, y: 30, reste: 200, resteInitial: 200, tenu: 1, debit: 9 };
function jouer(pouls, { depart = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299, tenu: 1, debit: 12 }], epuise = {}, debutTic = 59 } = {}) {
  const r = creerRessenti(), lecteur = F.creerLecteur(), dits = [];
  r.trame(lecteur.lire(trameEveil({ tic: debutTic - 58, gisements: [...depart, FLOCON] })));
  pouls.forEach(({ revenu, entretien = -10, flocons = [...depart, FLOCON], corps, veines = 6, tissu = 4 }, k) => {
    const tic = debutTic + 60 * k;
    if (epuise[k] !== undefined) r.trame(lecteur.lire(trameEveil({ tic: tic - 20, gisements: flocons, bilan: { S: { revenu: pouls[k - 1].revenu, entretien } }, evenements: [{ type: 'gisementEpuise', a1: epuise[k], a2: 0, a3: 0 }] })));
    const v = lecteur.lire(trameEveil({ tic, gisements: flocons, bilan: { S: { revenu, entretien, surplus: revenu + entretien } }, ...(corps ? { corps: goutte(52, 52, corps) } : {}) }));
    v.tableauBord[F.TB_ENTRETIEN_VEINES] = veines; v.tableauBord[F.TB_ENTRETIEN_TISSU] = tissu; r.trame(v);
    dits.push([net(r.modele.gain.texte), r.annonces().filter(a => a.cle === 'gain').length]);
  });
  return dits;
}
const vide = o => ({ ...o, reste: 0, tenu: 0, debit: 0 });

test('172 (c) 4 : un autre flocon se dit par sa direction ; rien sans baisse du revenu, ni pour un flocon que ton corps ne tenait pas ; la ligne reste 30 s', () => {
  const D = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299, tenu: 1, debit: 12 }];
  const nord = jouer([{ revenu: 24 }, { revenu: 24 }, { revenu: 15, flocons: [...D, vide(FLOCON)] }], { epuise: { 2: 3 } });
  // (refondu, décision 186 e ; forme d'avant : « vers le nord-ouest »)
  assert.deepEqual(nord, [['', 0], ['', 0], ['Ton flocon vers le haut à gauche est vide : − 9 S par pouls', 1]]);
  assert.equal(jouer([{ revenu: 24 }, { revenu: 24 }, { revenu: 24, flocons: [...D, vide(FLOCON)] }], { epuise: { 2: 3 } })[2][0], '', 'le revenu n\'a pas baissé');
  const sien = { ...FLOCON, tenu: 0 };
  assert.equal(jouer([{ revenu: 24, flocons: [...D, sien] }, { revenu: 24, flocons: [...D, sien] }, { revenu: 15, flocons: [...D, vide(FLOCON)] }], { epuise: { 2: 3 } })[2][0], '', 'il nourrissait Azur, pas toi');
  assert.equal(DUREE_GAIN, 300);
  const apres = jouer([{ revenu: 24 }, { revenu: 24 }, ...Array.from({ length: 8 }, () => ({ revenu: 12, flocons: [vide(D[0]), FLOCON] }))], { epuise: { 2: 0 } });
  assert.deepEqual(apres.map(d => d[0] !== ''), [false, false, true, true, true, true, true, true, false, false], '30 s, puis elle s\'efface');
  assert.equal(apres[2][0], 'Ton flocon de départ est vide : − 12 S par pouls'); assert.equal(apres.reduce((s, d) => s + d[1], 0), 1, 'une fois au carnet');
  // une partie reprise en route : l'écran ne sait pas lequel était celui du départ, il dit où il est
  assert.equal(jouer([{ revenu: 24 }, { revenu: 24 }, { revenu: 12, flocons: [vide(D[0]), FLOCON] }], { epuise: { 2: 0 }, debutTic: 3059 })[2][0], 'Ton flocon sous ton cœur est vide : − 12 S par pouls');
  for (const t of ['Ton flocon vers le haut à gauche est vide : − 9 S par pouls', 'Ton flocon sous ton cœur est vide : − 12 S par pouls']) conforme(t);
});

// refondu avec lui (champ 29) : avant, « grandi » se disait dès que le nombre de cellules montait (2 cellules pour 2 S, graine 21, 5:53)
// refondu à la décision 184 (d) : chacun ne porte que sa part. Formes d'avant : toute la hausse, « − 4 S » pour trois S de cellules ou de veines, « − 5 S » de même
test('172 (c) 4 : ce qui a grandi, veines ou cellules, ne se dit que s\'il explique la baisse, 12 s après elle, et jamais à la place d\'un flocon vide encore écrit', () => {
  const la = (revenu, entretien, corps, veines = 6, tissu = 4) => ({ revenu, entretien, corps, veines, tissu }), avant = [la(24, -10, 40), la(24, -10, 40)], dits = (...p) => jouer([...avant, ...p]).map(d => d[0]);
  const GRANDI = 'Ton corps a grandi de 12 cellules : Entretien − 3 S par pouls', EPAISSI = 'Tes veines ont épaissi : Entretien − 3 S par pouls';
  assert.deepEqual(dits(...Array(5).fill(la(24, -14, 52, 7, 7))).slice(2), Array(4).fill(GRANDI).concat(''));
  assert.equal(dits(la(24, -14, 52, 9, 5))[2], EPAISSI, 'les veines y sont pour plus que les cellules'); assert.equal(dits(la(24, -14, 38, 9, 5))[2], EPAISSI, 'même si le corps a perdu deux cellules');
  assert.equal(dits(la(24, -14, 52, 6.5, 5))[2], '', 'veines et cellules neuves n\'en coûtent que 1,5 : une autre cause, qui ne se devine pas');
  assert.equal(dits(la(18, -11, 52, 6.2, 4.8))[2], '', 'le revenu a baissé bien plus que l\'Entretien n\'a monté'); assert.equal(dits(la(24, -14, 40, 6.5, 7.5))[2], '', 'le corps n\'a pas grandi');
  assert.equal(dits(la(24, -12, 52, 6, 6))[2], '', 'deux S de moins : trop peu pour le dire');
  const D = { numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299, tenu: 1, debit: 12 };
  const deux = jouer([...avant, ...[la(12, -10, 40), la(12, -10, 40), la(12, -15, 60, 6, 9)].map(p => ({ ...p, flocons: [vide(D), FLOCON] }))], { epuise: { 2: 0 } });
  // (G6 de mutations-s2e) deux pouls après le flocon vide : la baisse du corps se compte sur deux pouls, et se dirait sans lui
  assert.match(deux[4][0], DEPART); assert.equal(jouer([la(12, -10, 40), la(12, -10, 40), la(12, -15, 60, 6, 9)])[2][0], 'Ton corps a grandi de 20 cellules : Entretien − 5 S par pouls');
  for (const t of [GRANDI, EPAISSI]) conforme(t);
});

test('172 (c) 4 : une partie neuve n\'hérite pas de la cause de l\'ancienne', () => {
  const r = creerRessenti(), lecteur = F.creerLecteur(), D = { numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299, tenu: 1, debit: 12 };
  const pouls = (tic, revenu, flocons, evenements = []) => r.trame(lecteur.lire(trameEveil({ tic, gisements: flocons, evenements, bilan: { S: { revenu, entretien: -10, surplus: revenu - 10 } } })));
  pouls(1, 24, [D, FLOCON]); pouls(59, 24, [D, FLOCON]); pouls(119, 24, [D, FLOCON]); pouls(150, 24, [vide(D), FLOCON], [{ type: 'gisementEpuise', a1: 0, a2: 0, a3: 0 }]); pouls(179, 12, [vide(D), FLOCON]);
  assert.match(net(r.modele.gain.texte), DEPART);
  pouls(2, 24, [D, FLOCON]); assert.equal(r.modele.gain.texte, '');
  // ni de ses comptes : le premier pouls de la nouvelle partie ne se compare pas à l'ancienne
  pouls(30, 24, [vide(D), FLOCON], [{ type: 'gisementEpuise', a1: 0, a2: 0, a3: 0 }]); pouls(59, 12, [vide(D), FLOCON]); assert.equal(r.modele.gain.texte, '');
});

test('172 (c) 4 : l\'Économie écrit la cause sous le gain, à ses deux tailles', () => {
  const v = F.creerLecteur().lire(trameEveil({ tic: 300, bilan: { S: { revenu: 20, entretien: -16, pertes: -2 } } })), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  const dit = 'Ton flocon de départ est vide : − 12 S par pouls';
  for (const [l, h] of [[1400, 966], [823, 707]]) {
    const d = disposition(l, h, { j2: true, u1: true }), de = gain => modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: ['morsure'], gain });
    const m = de({ texte: dit, t0: 299 }); assert.equal(m.bandeau.economie.cause, dit);
    const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true } }); hud.disposer(l, h, { u1: true });
    hud.image(m); const e = role(hud.racine, 'economie-cause'); assert.equal(net(e.textContent), dit); assert.equal(e.hidden, false);
    hud.image(de({ texte: '', t0: 0 })); assert.equal(role(hud.racine, 'economie-cause').hidden, true);
    // une bulle ancrée à l'Économie se pose sous son bas : la ligne de la cause l'a descendu, quand le panneau est plein
    const bulle = ec => placeBulle(d, camera, { id: 'x', titre: 'Titre', texte: 'Une bulle.', ancre: { genre: 'place', place: 'economie' } }, undefined, null, [], ec).y;
    const ec = { ...m.bandeau.economie, plein: 'Ton trésor est plein, le surplus se perd. '.repeat(3), corps: 'Ton corps est trop mince pour porter son sucre. '.repeat(3) }, y1 = bulle(ec), y0 = bulle({ ...ec, cause: null }); assert.ok(y1 >= y0 + 19 * d.e, `${l} × ${h} : ${y0} puis ${y1}`);
  }
});
