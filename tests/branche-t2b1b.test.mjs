// Lot T2b-1b, point 5 (décisions 190 et 191 c du cahier du J3) : une branche morte se rentre. Le sixième joueur neuf a touché, au Détour, un bras qui menait à un
// flocon épuisé (graine 31, tic 4140) : « C'est ton corps… », et aucun ordre. [Rétracter] ne connaît que les structures, et la branche aval d'une structure n'était la
// branche morte que 6 fois sur 92 (docs/v2/s1/lot-t2b-1b.md).
// - `rendre { org, x, y }` : la cellule touchée est sur un bras qui ne mène à rien (ni flocon où il reste à manger, ni épingle, ni cœur, ni passage d'un Relier) :
//   tout ce bras se rétracte, jusqu'à la fourche, par le bout, et rend ce que Rendre rend déjà (rendre.js) ; sinon 18 (« cible invalide »), et rien ne change ;
// - l'aperçu montre les cellules qui partent, leur nombre et ce qu'elles rendent (champ 45) ;
// - le toucher sur un tel bras ouvre sa feuille et [Rétracter] ; le bras qui sert garde ses réponses d'avant.
// Les scènes sont dessinées : le bras mort y est connu d'avance, à la fourche près. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre, instantane } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { creerPartie, avancerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur, instantanePartie, restaurerPartie, empreintePartie } from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur, AA_CODE, AA_K1, AA_X, COMMANDES } from '../src/interface/lecteur-trame.js';
import { brancheMorte } from '../src/interface/branche.js';
import { lireLieu, petiteScene, poser, coeurEn } from './aides/s1.mjs';
import { feuilleBranche } from '../src/interface/textes/ordres.js';
import { modeleHud, disposition, texteFantome, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerDocument, role } from './aides/dom.mjs';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const etape = (m, nom) => m.etapes.find(e => e.nom === nom).fonction(m);
function commander(m, c) { const e0 = m.evenements.length; soumettre(m, { org: 1, ...c }); etape(m, 'commandes'); return m.evenements.slice(e0); }
const rendues = m => { const r = []; for (let i = 0; i < m.N; i++) if (m.rendue[i]) r.push(i); return r; };
// un tronc du cœur (20, 28) à (60, 28), un bras vers le sud depuis (40, 28), sa motte de neuf cellules au bout
const TRONC = [[20, 28], ...segment(21, 28, 60, 28)], BRAS = [...segment(40, 29, 40, 46), ...segment(39, 47, 41, 47), ...segment(39, 48, 41, 48), ...segment(39, 49, 41, 49)];
function scene({ corps = [...TRONC, ...BRAS], flocons = [[60, 28, true]], coeurs = [], murs = [] } = {}) {
  const s = petiteScene({ L: 90, H: 70, murs }), m = s.monde, org = s.org, nums = flocons.map(([x, y]) => poserGisement(m, { k: 0, x, y, rayon: 2, quantite: 40, richesse: 1, odorat: 6 }));
  poser(m, org, corps); coeurEn(m, org, ...corps[0]); for (const c of coeurs) coeurEn(m, org, ...c); composerCorps(m, org);
  for (let i = 0; i < m.N; i++) org.revele[i] = 1;
  nums.forEach((g, k) => { m.etat.gisementsReveles[g] |= 1; if (!flocons[k][2]) { m.etat.gisements[g].reste = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === g) m.reserve[0][i] = 0; } });
  m.notions = null; s.i = ([x, y]) => y * m.L + x; return s;
}
/** Le bras rendu est-il bien `bras`, à deux cellules de la fourche près, et rien d'autre ? */
function juger(s, cellules, bras, ou) {
  const B = new Set(bras.map(s.i)); assert.ok(cellules.every(i => B.has(i)), `${ou} : hors du bras`); assert.ok(cellules.length >= bras.length - 2, `${ou} : ${cellules.length} cellules sur ${bras.length}`);
}

/** (refondu, décision 257 : à l'écran aussi, le bras qui sert ouvre sa feuille. Forme d'avant, partout où l'on attend 'vif' ici : « repos », et « C'est ton corps… ») Le bras touché, comme l'écran le voit. */
const lu = b => (resume(b) !== 'feuille branche' ? resume(b) : b.etat().feuille.vif ? 'vif' : 'mort');
/**
 * (refondu, décision 257, lot T2b-20 : un bras qui sert se rétracte aussi, de l'endroit touché et non de sa fourche. Forme d'avant, partout où `vif` sert ici : « 18, et rien ne part ».) Le bras de la cellule `c` est-il
 * vivant ? Rendu, l'endroit touché porte le premier rang ; un bras mort le porte à sa fourche. La scène est remise comme avant.
 */
function vif(m, [x, y], ou) {
  const i = y * m.L + x, avant = rendues(m), e = commander(m, { type: 'rendre', x, y }); assert.deepEqual(e.map(q => q.type), ['retracte'], ou); assert.equal(m.rendue[i], 1, `${ou} : de l'endroit touché`);
  for (const j of rendues(m)) if (!avant.includes(j)) m.rendue[j] = 0;
}

test('T2b-1b, 5 : touché n\'importe où, un bras qui ne mène à rien se rétracte tout entier, jusqu\'à la fourche ; retracte le dit ; déjà rentré, 18', () => {
  for (const c of [[40, 31], [40, 38], [40, 46], [39, 49], [41, 47]]) {
    const s = scene(), m = s.monde, e = commander(m, { type: 'rendre', x: c[0], y: c[1] });
    juger(s, rendues(m), BRAS, `(${c})`); assert.deepEqual(e.map(q => [q.type, q.cellules]), [['retracte', rendues(m).length]]);
    for (const i of rendues(m)) assert.deepEqual([m.cible[i], m.front[i]], [0, 0]);
    assert.deepEqual(commander(m, { type: 'rendre', x: c[0], y: c[1] }).map(q => [q.type, q.code]), [['refus', 18]]);
  }
});

test('T2b-1b, 5 : un bras qui mène à un flocon où il reste à manger, à une épingle, à un cœur, ou au bout d\'un Relier n\'est pas mort : il ne part que de l\'endroit touché ; le flocon épuisé, l\'épingle levée, il part entier', () => {
  const refuse = (s, c, ou) => vif(s.monde, c, ou);
  refuse(scene({ flocons: [[60, 28, true], [40, 48, true]] }), [40, 38], 'flocon');
  const vide = scene({ flocons: [[60, 28, true], [40, 48, false]] }); commander(vide.monde, { type: 'rendre', x: 40, y: 38 }); juger(vide, rendues(vide.monde), BRAS, 'flocon épuisé');
  const e = scene(); commander(e.monde, { type: 'appeler', x: 40, y: 58, typeAppel: 'etendue' }); assert.equal(e.org.etat.intentions.length, 1); refuse(e, [40, 38], 'épingle');
  commander(e.monde, { type: 'rappeler', epingle: 1 }); commander(e.monde, { type: 'rendre', x: 40, y: 38 }); juger(e, rendues(e.monde), BRAS, 'épingle levée');
  // une épingle ailleurs ne retient pas ce bras
  const a = scene(); commander(a.monde, { type: 'appeler', x: 66, y: 28, typeAppel: 'etendue' }); commander(a.monde, { type: 'rendre', x: 40, y: 38 }); juger(a, rendues(a.monde), BRAS, 'épingle ailleurs');
  refuse(scene({ coeurs: [[40, 48]] }), [40, 38], 'cœur');
  const r = scene({ corps: [...TRONC, ...BRAS, ...segment(56, 29, 56, 49)] }); assert.deepEqual(commander(r.monde, { type: 'appeler', ordre: 'relier', x: 41, y: 48, x2: 56, y2: 48 }).filter(q => q.type === 'refus'), []); refuse(r, [40, 38], 'Relier');
  // son autre bras, et ce qu'il a déjà poussé du passage, mènent au passage ; sans l'ordre, les mêmes cellules se rentrent
  refuse(r, [56, 38], 'l\'autre bout du Relier'); const t = r.org.etat.intentions[0], pousse = t.chemin.slice(1, -1).slice(0, 7); poser(r.monde, r.org, pousse.map(i => [i % r.monde.L, Math.floor(i / r.monde.L)])); composerCorps(r.monde, r.org);
  refuse(r, [pousse[2] % r.monde.L, Math.floor(pousse[2] / r.monde.L)], 'le passage');   // (257 : pousse[6], son bout, recule pour tenir cinq cellules)
  commander(r.monde, { type: 'rappeler', epingle: 1 }); assert.deepEqual(commander(r.monde, { type: 'rendre', x: 56, y: 38 }).map(q => q.type), ['retracte']);
});

test('T2b-1b, 5 : le bras qui mène à une épingle est le plus proche en chemin, murs contournés, pas à vol d\'oiseau ; une part détachée, plus près, n\'y mène pas ; l\'écran le voit pareil', () => {
  const MUR = segment(42, 31, 80, 31), essai = o => { const s = scene({ murs: MUR, ...o }); commander(s.monde, { type: 'appeler', x: 54, y: 34, typeAppel: 'etendue' }); assert.equal(s.org.etat.intentions.length, 1); return s; };
  const s = essai({}); vif(s.monde, [40, 31], 'murs contournés');
  const d = essai({ corps: [...TRONC, ...BRAS, [54, 40], [55, 40]] }); vif(d.monde, [40, 31], 'la part détachée');
  assert.deepEqual(commander(essai({ murs: [] }).monde, { type: 'rendre', x: 40, y: 31 }).map(e => e.type), ['retracte'], 'sans mur');
  const voir = (mur, plus = []) => { const b = banc({ notions: TOUT, monde: monde({ corps: [...CORPS, ...MORT, ...plus], epingles: [{ numero: 3, x: 72, y: 57, t0: 100 }] }) }); if (mur) for (const [x, y] of segment(66, 54, 90, 54)) b.vue.proprio[y * 104 + x] = 255; b.clic([64, 55]); return lu(b); };
  assert.deepEqual([voir(false), voir(true), voir(true, [[72, 60], [73, 60]])], ['mort', 'vif', 'vif']);
});

// (à La lampe, graines 12 et 14, un bras rentré au début de sa Poussée : une cellule naissait encore à son bout, quatre tics après l'ordre, et se retrouvait seule
// cent tics plus tard ; la Poussée compte ses pas, l'attrait d'une épingle ses distances : elles ne partent pas toujours du même bras)
test('T2b-1b, 5 : un bras que ta Poussée allonge mène quelque part, même si son épingle est plus près d\'ailleurs ; la Poussée finie ou son épingle levée, il se rentre ; l\'écran le voit pareil', () => {
  const essai = pousse => { const s = scene({ murs: segment(42, 31, 80, 31) }), m = s.monde; s.org.etat.coeurs[0].tresor[0] = 30; commander(m, { type: 'appeler', x: 54, y: 34, typeAppel: 'etendue' }); if (pousse) assert.deepEqual(commander(m, { type: 'pousser', epingle: 1 }).map(e => e.type), ['poussee']); return s; };
  // (257, lot T2b-20) mort, il part de plus haut que l'endroit touché, le rang 44 ; vivant, de l'endroit touché. Forme d'avant : le compte seul, qu'un bras vivant rend aussi
  const bas = (s, ou) => { assert.deepEqual(commander(s.monde, { type: 'rendre', x: 40, y: 44 }).map(e => e.type), ['retracte'], ou); const r = rendues(s.monde), rang = i => Math.floor(i / 90); assert.ok(r.length > 10 && r.every(i => rang(i) > 34) && r.some(i => rang(i) < 44), `${ou} : ${r.length}`); };
  bas(essai(false), 'sans Poussée');
  const s = essai(true), m = s.monde, p = m.etatJ2.poussees.find(q => q.org === 1); assert.ok(m.voisin.slice(0, 8).some(d => s.i([41, 47]) === p.chemin[0] + d || s.i([41, 48]) === p.chemin[0] + d), 'elle part du bout du bras');
  const refuse = () => vif(m, [40, 44], 'la Poussée'); refuse();
  // une cellule de plus sur le chemin, que la ligne ne compte qu'au pas suivant ; le chemin fait, la Poussée finie
  poser(m, s.org, [[p.chemin[0] % 90, Math.floor(p.chemin[0] / 90)]]); composerCorps(m, s.org); refuse(); m.tic = p.fin; bas(s, 'la Poussée finie');
  const fait = essai(true), q = fait.monde.etatJ2.poussees.find(x => x.org === 1); q.n = q.faites = 1; bas(fait, 'son chemin fait');
  const l = essai(true); commander(l.monde, { type: 'rappeler', epingle: 1 }); assert.deepEqual(commander(l.monde, { type: 'rendre', x: 40, y: 44 }).map(e => e.type), ['retracte'], 'son épingle levée'); juger(l, rendues(l.monde), BRAS, 'son épingle levée : tout le bras');
  // l'écran : le chemin de la Poussée dans la trame (champ 54), sa prochaine cellule touche le bout du bras, sa dernière le tronc, comme son épingle
  const suite = [[66, 70], [67, 70], [74, 56]].map(([x, y]) => y * 104 + x), voir = (n, faites, epingle = 3) => { const b = banc({ notions: TOUT, monde: monde({ epingles: [{ numero: 3, x: 72, y: 57, t0: 100 }], s1: { cheminsPoussee: [[epingle, n, faites, 750, 0, 60, 0, 0, ...suite]] } }) }); b.clic([64, 60]); return lu(b); };
  assert.deepEqual([voir(3, 0), voir(3, 2), voir(3, 3), voir(0, 0), voir(3, 0, 4)], ['vif', 'mort', 'mort', 'mort', 'mort']);
});

test('T2b-1b, 5 : la fourche — un bras mort sur un bras qui sert ne prend que lui ; deux bouts morts d\'un même bras partent ensemble ; une boucle, une part détachée, le sol, un moignon : 18', () => {
  const petit = segment(41, 40, 52, 40), s = scene({ corps: [...TRONC, ...BRAS, ...petit], flocons: [[60, 28, true], [40, 48, true]] });
  commander(s.monde, { type: 'rendre', x: 46, y: 40 }); juger(s, rendues(s.monde), petit, 'le bras mort du bras qui sert');
  const d = scene({ corps: [...TRONC, ...BRAS, ...petit] }); commander(d.monde, { type: 'rendre', x: 46, y: 40 }); juger(d, rendues(d.monde), [...BRAS, ...petit], 'les deux bouts');
  // un bras large de deux cellules se coupe aussi
  const large = [...segment(40, 29, 40, 46), ...segment(41, 29, 41, 46)], g = scene({ corps: [...TRONC, ...large] }); commander(g.monde, { type: 'rendre', x: 41, y: 40 }); juger(g, rendues(g.monde), large, 'large de deux');
  const non = [['boucle', { corps: [...TRONC, ...segment(40, 29, 40, 48), ...segment(41, 48, 50, 48), ...segment(50, 29, 50, 47)] }, [40, 38]], ['détaché', { corps: [...TRONC, ...segment(40, 32, 40, 46)] }, [40, 38]], ['hors du lieu', {}, [130, 37]], ['sol', {}, [45, 40]], ['hors', {}, [-3, 400]], ['moignon', { corps: [...TRONC, ...segment(40, 29, 40, 32)] }, [40, 31]]];
  vif(scene().monde, [30, 28], 'le tronc');
  for (const [ou, o, [x, y]] of non) { const q = scene(o), avant = JSON.stringify({ ...instantane(q.monde), evenements: null }); assert.deepEqual(commander(q.monde, { type: 'rendre', x, y }).map(e => [e.type, e.code]), [['refus', 18]], ou); assert.equal(rendues(q.monde).length, 0); assert.ok(avant.length > 0); }
});

// (refondu, décision 199 (b) : il a joué avant que l'Appel aille droit ; sous cette règle ses bras vont ailleurs, et sa partie n'est plus la sienne. Le lieu du Détour la rejoue donc
// sans `appelDroit`. Forme d'avant : `lireLieu('detour')`, tel quel)
const { appelDroit: DROIT, ...LIEU31 } = lireLieu('detour');

/** La partie du sixième joueur au tic `tic`, ses ordres rejoués. */
function partie31(tic) {
  assert.equal(DROIT, 1);
  const D = JSON.parse(readFileSync(new URL('./donnees/detour-31.json', import.meta.url), 'utf8')), P = creerPartie(LIEU31, { graine: 31, journal: D.journal.map(o => ({ tic: o.tic, commande: { ...o.commande, org: 1 } })) });
  while (mondeDe(P).tic < tic) { avancerPartie(P, 1); evenements(P); }
  return P;
}
const vueDe = P => { const t = prendreTrame(P), v = structuredClone({ ...creerLecteur().lire(t.buffer) }); rendreTrame(P, t.buffer); return v; };

test('T2b-1b, 5 : l\'écran voit la même branche que la règle, cellule par cellule, dans la partie du sixième joueur ; son geste du tic 4140 en désigne une', () => {
  for (const tic of [1200, 2400, 4140]) {
    const P = partie31(tic), M = mondeDe(P), org = M.organismes[1], v = vueDe(P); let mortes = 0, vives = 0;
    // (une cellule sur trois ; une sur cinq avant 199 f, qui change cette partie : ses deux Routes tiennent maintenant leur flocon)
    for (let a = 0; a < org.n; a += 3) {
      const i = org.liste[a], x = i % M.L, y = Math.floor(i / M.L), r = brancheMorte(v, x, y), avant = rendues(M);
      const e = commander(M, { type: 'rendre', x, y }), code = e.map(q => q.type)[0];
      // (décision 257 : un bras vivant part aussi ; ses cellules à l'écran : tests/bras-vivant-257.test.mjs. Forme d'avant : « if (code === 'refus') », et nul bras lu à l'écran)
      if (code === 'refus' || r === null) { vives++; assert.equal(r, null, `${tic}, (${x}, ${y})`); } else { mortes++; assert.deepEqual([...r].sort((p, q) => p - q), rendues(M), `${tic}, (${x}, ${y})`); }
      for (const j of rendues(M)) if (!avant.includes(j)) M.rendue[j] = 0;
    }
    assert.ok(vives > 5); if (tic === 4140) assert.ok(mortes > 5, `${mortes}`);
  }
  const P = partie31(4140), r = brancheMorte(vueDe(P), 28, 61); assert.ok(r !== null && r.length > 20 && r.length < 40, `${r?.length}`);
});

test('T2b-1b, 5 : l\'aperçu montre les cellules qui partent, les compte et dit ce qu\'elles rendent au corps ; joué, l\'ordre rend ce que l\'aperçu annonçait, à un dixième près', () => {
  const P = partie31(4140), v0 = vueDe(P), attendu = brancheMorte(v0, 28, 61), F = lancerFantome(P, { type: 'rendre', x: 28, y: 61 }, { mode: 'complet' });
  while (!F.fini) avancerFantome(F, 60); ecrireFantome(P, F); const v = vueDe(P), A = v.apercuActe;
  assert.equal(A[AA_CODE], COMMANDES.rendre); assert.equal(A[AA_X], attendu.length);
  const M = mondeDe(P), org = M.organismes[1], montre = attendu.filter(i => (v.fantome[i] & 3) !== 0); assert.equal(montre.length, attendu.length, 'le tracé');
  // tout le bras a la même marque, une cellule déjà morte au bout d'un pouls aussi ; la ligne compte ses cellules, et ne dit pas « meurent » pour elles, seulement pour les autres
  assert.deepEqual([...new Set(attendu.map(i => v.fantome[i] & 3))], [2]); const ligne = net(texteFantome(v, { type: 'rendre', x: 28, y: 61 }));
  // (premier jet : « 26 cellules se rétractent : 11 S pour ton corps en 3 pouls ») (T3-2) Elle ouvre l'aperçu, et aucun des quatre termes du pouls ne la précède : « Pertes : 3 S de plus » comptait la chair qui brûle en fondant pendant le
  // premier pouls, déjà ôtée de ces 11 S. Forme d'avant : « Rétracter · Pertes : 3 S de plus », puis « 26 cellules rendent 11 S en 18 s » dessous
  // (réunion de T2b-20 et T3-5 : le côté de 257 b, et « reviennent dans ton corps » de 254 c 4. Mesuré à 390 px par T3-5 : l'aperçu laisse 263 px au texte, 526 px sur deux lignes. Forme d'avant : « Rétracter : 26 cellules te rendent 11 S en 18 s », en 50 signes au plus)
  const effet = `Rétracter : ${attendu.length} cellules au-dessous de ton cœur, ${Math.round(A[AA_K1] / 1000)} S reviennent dans ton corps en 18 s`; assert.ok(ligne === effet || ligne.startsWith(`${effet}\n`), ligne); assert.doesNotMatch(ligne, /Pertes|Revenu|Entretien|ton sucre ne change pas/); const B = new Set(attendu); let autres = 0; for (let i = 0; i < v.N; i++) if ((v.fantome[i] & 1) === 1 && v.proprio[i] === 1 && !B.has(i)) autres++;
  assert.equal(Number(/meurent : (\d+) à toi/.exec(ligne)?.[1] ?? 0), autres, ligne); assert.ok(autres < 5, `${autres}`); conforme(ligne.split('\n')[0]);
  // ce que le corps garde de plus que le bras n'ait brûlé : la matière du bras, moins ce que la fonte brûle (cumul pertes), relevée dans le monde
  const c0 = org.P.composition[0], de = i => c0 * M.m[i], m0 = attendu.reduce((s, i) => s + de(i), 0); soumettreJoueur(P, { type: 'rendre', x: 28, y: 61 }); for (let k = 0; k < 180; k++) avancerPartie(P, 1);
  const reste = attendu.reduce((s, i) => s + (M.proprio[i] === 1 && M.rendue[i] ? de(i) : 0), 0), rendu = 0.8 * (m0 - reste);
  assert.ok(Math.abs(A[AA_K1] / 1000 - rendu) <= 0.1 * rendu, `${A[AA_K1] / 1000} annoncé, ${rendu} rendu`);
});

test('T2b-1b, 5 : le bras se rentre par le bout — rien ne se rompt, rien ne se délie, rien ne tombe au sol, et tout ce qu\'il portait revient au corps, moins ce que la fonte brûle ; sauvé en route, pareil', () => {
  const P = partie31(4140), M = mondeDe(P), org = M.organismes[1], cu = org.etat.cumul, bras = brancheMorte(vueDe(P), 28, 61), sol0 = cu.detritus[0], delie0 = cu.pertesDelie[0];
  // ce qu'une cellule porte (tissu, réserve, chantier, stock mobile), relevé dans le monde ; `loin` : les pas depuis la fourche, le long du bras, par un parcours à part
  const porte = i => org.P.composition[0] * M.m[i] + M.mtEcart[0][i] + M.provision[0][i] + M.chantier[0][i] + (org.P.capacite[0] * M.m[i] + org.P.capaciteVeine[0] * M.vol[i]) * M.facteurC[i] * M.phi[0][i];
  const B = new Set(bras), loin = new Map(), file = [], voisines = [...M.voisin.slice(0, 8)]; for (const i of bras) if (voisines.some(d => M.proprio[i + d] === 1 && !B.has(i + d))) { loin.set(i, 0); file.push(i); }
  for (let q = 0; q < file.length; q++) for (const d of voisines) { const j = file[q] + d; if (B.has(j) && !loin.has(j)) { loin.set(j, loin.get(file[q]) + 1); file.push(j); } }
  const avant = bras.reduce((t, i) => t + porte(i), 0); assert.ok(avant > 30, `${avant}`);
  soumettreJoueur(P, { type: 'rendre', x: 28, y: 61 }); const vus = [], mort = new Map(); let Q = null;
  for (let k = 1; k <= 240; k++) {
    for (const X of Q === null ? [P] : [P, Q]) avancerPartie(X, 1); for (const e of evenements(P)) if (e.org === 1 && (e.type === 'rupture' || e.type === 'delie')) vus.push(`${e.tic} ${e.type}`);
    for (const i of bras) if (!mort.has(i) && M.proprio[i] !== 1) mort.set(i, k); if (k === 100) Q = restaurerPartie(LIEU31, structuredClone(instantanePartie(P)));
  }
  assert.deepEqual(vus, [], 'ni rupture ni part déliée'); assert.equal(mort.size, bras.length, 'tout le bras est parti'); assert.equal(empreintePartie(Q), empreintePartie(P), 'sauvé en route');
  assert.ok(Math.abs(cu.detritus[0] - sol0) < 1e-9 && Math.abs(cu.pertesDelie[0] - delie0) < 1e-9, `au sol ${cu.detritus[0] - sol0}, en part déliée ${cu.pertesDelie[0] - delie0}`);
  // le bout d'abord : la dernière cellule partie touche la fourche, la moitié du bout est partie avant la moitié de la fourche
  const fin = Math.max(...mort.values()), l = Math.max(...loin.values()); assert.ok([...mort].filter(([, k]) => k === fin).every(([i]) => loin.get(i) <= 1), 'la fourche en dernier');
  const moy = f => { const v = [...mort].filter(([i]) => f(loin.get(i))).map(([, k]) => k); return v.reduce((x, y) => x + y, 0) / v.length; }; assert.ok(moy(d => d > l / 2) < moy(d => d <= l / 2), 'le bout d\'abord');
});

test('T2b-1b, 5 : le rang ne règle que l\'ordre des morts — au bout du bras comme à sa fourche, une cellule fond de dt/τM par tic, et en mourant lègue 0,8 de son tissu', () => {
  const s = scene(), m = s.monde, c0 = s.org.P.composition[0]; commander(m, { type: 'rendre', x: 40, y: 38 }); const L = rendues(m), m0 = L.map(i => m.m[i]); assert.ok(new Set(L.map(i => m.rendue[i])).size > 15);
  m.appels.fonteRendre(m); L.forEach((i, k) => assert.ok(Math.abs(m.m[i] - m0[k] * (1 - m.dt / 6)) < 1e-12, `rang ${m.rendue[i]}`));
  const bout = L.reduce((a, i) => (m.rendue[i] > m.rendue[a] ? i : a)), r = m.rendue[bout], cu = s.org.etat.cumul; m.m[bout] = 0.08; const r0 = cu.recycle[0], t = c0 * 0.08 + m.mtEcart[0][bout];
  assert.ok(r > 15); etape(m, 'morts'); etape(m, 'enterrer'); assert.equal(m.proprio[bout], 0); assert.ok(Math.abs(cu.recycle[0] - r0 - 0.8 * t) < 1e-12, `rang ${r} : ${(cu.recycle[0] - r0) / t}`);
});

test('T2b-1b, 5 : la feuille dit aussi ce que devient le bras laissé, et c\'est vrai du sien : il s\'amincit seul', () => {
  // (sonde branche-t2b1b.mjs, `laisse` : 56 bras sur 58 plus minces au bout de 720 tics sans un ordre ; les deux autres venaient de naître : « le plus souvent »)
  assert.match(net(feuilleBranche(26).pourquoi.join(' ')), / Laissé, il s'amincit seul, le plus souvent\.$/); conforme(feuilleBranche(26).pourquoi.join(' '));
  const P = partie31(4140), M = mondeDe(P), bras = brancheMorte(vueDe(P), 28, 61), masse = () => bras.reduce((t, i) => t + (M.proprio[i] === 1 ? M.m[i] : 0), 0), vu = [masse()];
  for (let k = 1; k <= 720; k++) { avancerPartie(P, 1); evenements(P); if (k % 240 === 0) vu.push(masse()); } assert.ok(vu.every((x, k) => k === 0 || x < vu[k - 1]) && vu[3] < 0.6 * vu[0], `${vu}`);
});

test('T2b-1b, 5 : un corps où rien ne sert ne rentre pas son cœur ni ce qui le touche', () => {
  const s = scene({ flocons: [] }), m = s.monde; assert.deepEqual(commander(m, { type: 'rendre', x: 30, y: 28 }).map(e => e.type), ['retracte']);
  assert.deepEqual([m.rendue[s.i([20, 28])], m.rendue[s.i([21, 28])]], [0, 0]); assert.ok(rendues(m).length > 40);
});

// ------------------------------------------------------------------------------------------------ l'écran
const CORPS = [...goutte(52, 52), ...segment(55, 52, 74, 52)], MORT = [...segment(64, 53, 64, 68), ...segment(63, 69, 65, 69), ...segment(63, 70, 65, 70)];
const FLOCON = { numero: 0, x: 74, y: 52, reste: 200, resteInitial: 200 }, TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt']];
function banc({ largeur = 823, hauteur = 707, ...o }) {
  const b = bancNu({ largeur, hauteur, ...o }); b.feuille = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(largeur, hauteur, { j2: true, u1: true }), notions: o.notions }).feuille; return b;
}
const monde = (plus = {}) => ({ corps: [...CORPS, ...MORT], etrangers: [], structures: [], epingles: [], gisements: [FLOCON], ...plus });

test('T2b-1b, 5 : toucher un bras mort ouvre sa feuille aux trois tailles — ses cellules, ce qui manque au bout, [Rétracter] — ; son aperçu part de la cellule touchée, [Confirmer] l\'envoie ; rien avant', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const b = banc({ notions: TOUT, monde: monde(), largeur, hauteur, genre }); b.clic([64, 60]); assert.equal(resume(b), 'feuille branche', `${largeur}`); assert.deepEqual([b.soumis, b.lances], [[], []]);
    const f = b.feuille(), dit = net([...f.vu, ...f.pourquoi].join(' | ')); assert.match(dit, /2[012] cellules/); assert.match(dit, /ne mène à rien/); for (const t of [...f.vu, ...f.pourquoi]) conforme(t);
    assert.deepEqual(f.decisions.map(d => [d.nom, net(d.texte)]), [['retracter', 'Rétracter']]);
    assert.ok(b.ctl.bouton('retracter')); assert.deepEqual([b.lances, b.soumis], [[{ type: 'rendre', x: 64, y: 60 }], []]);
    assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis, [{ type: 'rendre', x: 64, y: 60 }]);
  }
});

test('T2b-1b, 5 : le bras qui sert a sa feuille, qui dit ce qu\'il nourrit ; un lieu sans Rendre garde « C\'est ton corps… » ; l\'appui long atteint le bras mort à l\'aimant du doigt', () => {
  const v = banc({ notions: TOUT, monde: monde() }); v.clic([60, 52]); assert.equal(lu(v), 'vif'); assert.match(net(v.feuille().pourquoi.join(' ')), /Il mange à un flocon/);
  const large = banc({ notions: TOUT, monde: monde({ corps: [...CORPS, ...segment(64, 53, 64, 68), ...segment(65, 53, 65, 68)] }) }); large.clic([65, 60]); assert.equal(resume(large), 'feuille branche', 'large de deux'); assert.match(net(large.feuille().vu.join(' ')), /(29|3[0-2]) cellules/);
  const s = banc({ notions: TOUT.filter(n => n !== 'rendre'), monde: monde() }); s.clic([64, 60]); assert.equal(resume(s), 'repos'); assert.match(net(s.ligne()), /ton corps/);
  const vif = banc({ notions: TOUT, monde: monde({ gisements: [FLOCON, { ...FLOCON, numero: 1, x: 64, y: 70 }] }) }); vif.clic([64, 60]); assert.equal(lu(vif), 'vif');
  const vide = banc({ notions: TOUT, monde: monde({ gisements: [FLOCON, { ...FLOCON, numero: 1, x: 64, y: 70, reste: 0 }] }) }); vide.clic([64, 60]); assert.equal(lu(vide), 'mort');
  const d = banc({ notions: TOUT, monde: monde(), largeur: 390, hauteur: 844, genre: 'doigt' }), q = d.ecran([64, 60]); d.p('bas', { x: q.x + 9, y: q.y }); for (let k = 0; k < 12; k++) d.attendre(50); d.p('haut', { x: q.x + 9, y: q.y }); assert.equal(resume(d), 'feuille branche');
  assert.deepEqual(d.soumis, []);
});

test('T2b-1b, 5 : à côté d\'un bras mort, le sol nu à une cellule ouvre sa feuille, plus loin l\'Appel part ; un flocon ou une tache sous le doigt passe toujours avant, un flocon vide sur le bras non', () => {
  const F1 = { ...FLOCON, numero: 1, x: 67, y: 60 }, jouer = (plus, c, o = {}) => { const b = banc({ notions: TOUT, monde: monde(plus), ...o }); b.clic(c); return b; };
  assert.equal(resume(jouer({}, [65, 60])), 'feuille branche'); for (const c of [[67, 60], [61, 60]]) assert.equal(jouer({}, c).soumis[0]?.type, 'appeler', `${c}`);
  const f = jouer({ gisements: [FLOCON, F1] }, [65, 60]); assert.deepEqual([f.soumis.map(c => [c.type, c.typeAppel]), resume(f)], [[['appeler', 'gisement']], 'repos']);
  const t = jouer({ taches: [{ numero: 2, cx: 67, cy: 60, classe: 1 }] }, [65, 60]); assert.deepEqual(t.soumis.map(c => c.type), ['appeler']);
  const v = jouer({ gisements: [FLOCON, { ...F1, x: 64, y: 66, reste: 0 }], structures: [{ numero: 7, t: 'tronc', cellules: segment(64, 55, 64, 66) }] }, [64, 65]); assert.equal(resume(v), 'feuille structure'); assert.ok(v.feuille().vu.some(l => /ne mène à rien/.test(net(l))));
});

// (Vu sur la vraie page à la réunion, Premier contact, graine 42, tic 2104 : le bras mort mène à son flocon vidé, le cas ordinaire ; à une cellule de lui, sur ce flocon, le toucher y posait un Appel, qui n'y
// prend rien)
test('réunion : à une cellule d\'un bras mort, le sol d\'un flocon vide ouvre sa feuille, comme le sol nu ; plus loin, ou sur un flocon où il reste à manger, l\'Appel part comme avant', () => {
  const F = reste => ({ gisements: [FLOCON, { ...FLOCON, numero: 1, x: 65, y: 66, reste, tenu: 1 }] });
  for (const [largeur, hauteur, genre] of TAILLES) {
    const jouer = (reste, c) => { const b = banc({ notions: TOUT, monde: monde(F(reste)), largeur, hauteur, genre }); b.clic(c); return b; };
    const b = jouer(0, [65, 65]); assert.equal(resume(b), 'feuille branche', `${largeur}`); assert.deepEqual(b.soumis, []);
    assert.deepEqual(jouer(0, [67, 66]).soumis.map(c => c.type), ['appeler'], `${largeur}, plus loin`); assert.deepEqual(jouer(80, [65, 65]).soumis.map(c => [c.type, c.typeAppel]), [['appeler', 'gisement']], `${largeur}, à manger`);
  }
});

test('T2b-1b, 5 : une structure sur un bras mort — sa feuille, et [Rétracter] y rentre le bras, pas la branche aval de la structure ; sur un bras qui sert, comme avant', () => {
  const T = { numero: 7, t: 'tronc', cellules: segment(64, 55, 64, 66) }, b = banc({ notions: TOUT, monde: monde({ structures: [T] }) }); b.clic([64, 60]); assert.equal(resume(b), 'feuille structure');
  assert.match(net(b.feuille().vu.join(' ')), /ne mène à rien/); assert.ok(b.ctl.bouton('retracter')); assert.deepEqual(b.lances, [{ type: 'rendre', x: 64, y: 60 }]);
  const U = { numero: 7, t: 'tronc', cellules: segment(56, 52, 72, 52) }, s = banc({ notions: TOUT, monde: monde({ structures: [U] }) }); s.clic([68, 52]); assert.equal(resume(s), 'feuille structure');
  assert.doesNotMatch(net(s.feuille().vu.join(' ')), /ne mène à rien/); assert.ok(s.ctl.bouton('retracter'));
  // (refondu au lot T3-2, décision 242 b : la cellule touchée part avec la structure, pour ne rendre que son côté du cœur. Forme d'avant : assert.equal(s.lances[0].x, undefined))
  assert.deepEqual([s.lances[0].x, s.lances[0].y], [68, 52]); assert.ok(s.lances[0].structure !== undefined);
});

test('T2b-1b, 5 : la feuille suit le bras — un flocon trouvé au bout, il n\'est plus mort ; le bras parti, elle se ferme', () => {
  const b = banc({ notions: TOUT, monde: monde() }); b.clic([64, 60]); assert.equal(resume(b), 'feuille branche');
  for (let k = 0; k < 12; k++) b.trame(monde({ gisements: [FLOCON, { ...FLOCON, numero: 1, x: 64, y: 70 }] })); assert.equal(lu(b), 'vif');
  const p = banc({ notions: TOUT, monde: monde() }); p.clic([64, 60]); for (let k = 0; k < 12; k++) p.trame(monde({ corps: CORPS })); assert.equal(resume(p), 'repos');
});

test('T2b-1b, 5 : à l\'aperçu, le bras rentré s\'éteint ; les cellules qu\'une coupe ferait tomber gardent leur ocre', () => {
  const N = 104 * 104, b = banc({ notions: TOUT, monde: monde({ j2: { ...codeAzur(CORPS.length + MORT.length, 0), fantome: (x, y) => (MORT.some(([u, v]) => u === x && v === y) ? 2 : 0) } }) }), dessiner = type => {
    const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true, etat: () => ({}) } }), ecran = creerEcranJ2({ document, hud: hud.racine, controle: { bouton: () => true, etat: () => ({}) } });
    hud.disposer(823, 707, { u1: true, j2: true }); ecran.disposer(823, 707, { u1: true, j2: true });
    const ctx = role(hud.racine, 'couches-j2').getContext('2d'), tons = new Map(); ctx.fillRect = function () { tons.set(this.fillStyle, (tons.get(this.fillStyle) ?? 0) + 1); };
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, b.vue, b.camera, { lentille: 0, fantome: { type } }, { solidite: 0, besoins: false });
    return [...tons].filter(([, n]) => n === MORT.length).map(([t]) => t);
  };
  assert.equal(b.vue.N, N); const rentre = dessiner('rendre'), coupe = dessiner('couper'); assert.deepEqual([rentre.length, coupe], [1, ['rgba(255, 190, 70, 0.45)']]);
  const [r, v, bl, a] = rentre[0].match(/[\d.]+/g).map(Number); assert.ok(r + v + bl < 90 && a > 0.6, `sombre : ${rentre[0]}`);
});
