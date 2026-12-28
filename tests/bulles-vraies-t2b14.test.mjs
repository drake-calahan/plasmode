// Lot T2b-14 (docs/v2/s1/lot-t2b-14.md), point 3 : une bulle de première fois se ferme quand ce qu'elle décrit n'est plus vrai. « Délié : cette part de ton corps n'est plus reliée au cœur. » restait
// après la couture, sept secondes à × 2 ; « Pont : un chemin seul… », après la disparition du pont. La règle vaut pour toutes, et une bulle neuve doit dire ici quand elle cesse d'être vraie.
// Partie avant qu'on ait pu la lire, ou jamais montrée, elle n'est pas comptée vue : elle revient à la prochaine fois (la règle des phrases de signe, 219 c).
// Mutations : tools/sondes/mutations-t2b14.mjs, B1 à B27.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRencontres, BULLES, DUREE_BULLE } from '../src/interface/rencontres.js';
import { LUE } from '../src/interface/premieres.js';
import { mesurerLignes } from '../tools/sondes/ecran-t2b14.mjs';

const W = 24, T = F.TYPES_EPINGLE, NOTIONS = ['appel', 'poussee', 'citerne'], plein = (n, x) => new Float32Array(n).fill(x), bit = id => 1 << BULLES.indexOf(id);
/** Une vue faite à la main : ton corps relié, (2 à 6, 3), ton cœur en (2, 3). */
function vue(tic) {
  const v = {
    tic, W, H: W, N: W * W, proprio: new Uint8Array(W * W), veines: new Float32Array(W * W * F.VE_LARGEUR), delieN: 0, delieX: 0, objectif: Float32Array.from([3, 0, 1, -1, -1, -1]),
    gisements: plein(F.GI_LIGNES * F.GI_LARGEUR, F.VIDE), taches: plein(F.TA_LIGNES * F.TA_LARGEUR, F.VIDE), epingles: plein(F.EP_LIGNES * F.EP_LARGEUR, F.VIDE), coeurs: plein(F.CO_LIGNES * F.CO_LARGEUR, F.VIDE),
    structures: plein(F.ST_LIGNES * F.ST_LARGEUR, F.VIDE), souches: plein(F.SO_LIGNES * F.SO_LARGEUR, F.VIDE), observateur: new Float32Array(F.OBS_LARGEUR), annonces: new Float32Array(F.AN_LIGNES * F.AN_LARGEUR),
    jetons: Float32Array.from({ length: F.JE_PREMIER + F.JE_LIGNES * F.JE_LARGEUR }, (_, k) => (k === F.JE_LIBRES ? 1 : 0)), poussees: plein(F.PO_LIGNES * F.PO_LARGEUR, F.VIDE),
    retenue: plein(F.RE_LIGNES * F.RE_LARGEUR, F.VIDE), sitesOrgane: plein(F.SG_LIGNES * F.SG_LARGEUR, F.VIDE), evenements: plein(F.EV_LIGNES * F.EV_LARGEUR, 0), ordres: plein(F.EP_LIGNES * F.OR_LARGEUR, 0),
  };
  for (let x = 2; x <= 6; x++) corps(v, x, 3);
  v.coeurs[F.CO_X] = 2; v.coeurs[F.CO_Y] = 3; v.coeurs[F.CO_TRESOR] = 40; return v;
}
function corps(v, x, y) { const i = y * W + x; v.proprio[i] = F.JOUEUR; for (let k = 0; k < 4; k++) v.veines[i * F.VE_LARGEUR + F.VE_D + k] = 1; return v; }
const epingle = (v, x, y, type, numero = 1, r = 0) => { const b = r * F.EP_LARGEUR; v.epingles[b + F.EP_NUMERO] = numero; v.epingles[b + F.EP_X] = x; v.epingles[b + F.EP_Y] = y; v.epingles[b + F.EP_TYPE] = type; return v; };
const part = (v, x, y) => { for (let k = 0; k < 3; k++) corps(v, x + k, y); v.delieN = 1; v.delieX = 9.2; return v; };
const pont = (v, x, y, numero = 7, r = 0, type = F.TYPES_STRUCTURE.pont) => { const b = r * F.ST_LARGEUR; v.structures[b + F.ST_NUMERO] = numero; v.structures[b + F.ST_TYPE] = F.coderStructure(type, 0); v.structures[b + F.ST_X] = x; v.structures[b + F.ST_Y] = y; return v; };
const scalpel = (v, etat = 0) => { const A = v.annonces; A[F.AN_GENRE] = F.GENRES_ANNONCE.prelevement; A[F.AN_T_EFFET] = 400; A[F.AN_C0] = 5; A[F.AN_C1] = A[F.AN_C2] = -1; A[F.AN_ETAT] = etat; return v; };
const repu = v => { v.coeurs[F.CO_REPU] = 1; return v; };
const colonie = (v, n) => { v.gisements[F.GI_NUMERO] = 7; v.gisements[F.GI_X] = 9; v.gisements[F.GI_Y] = 5; v.retenue[F.RE_COLONIE] = n; return v; };
const site = (v, etat, evenement = false) => { v.sitesOrgane[F.SG_X] = 8; v.sitesOrgane[F.SG_Y] = 8; v.sitesOrgane[F.SG_ETAT] = etat; if (evenement) v.evenements.set([F.EVENEMENTS.siteMur, 0, F.VOCATIONS_SITE.citerne, F.JOUEUR]); return v; };
const raid = v => { v.evenements.set([F.EVENEMENTS.raidAnnonce, 2, 3 * W + 5, 400]); return v; };
const relier = (v, tenu) => { epingle(v, 12, 9, T.relier); v.ordres[F.OR_ORDRE] = T.relier; v.ordres[F.OR_TENU] = tenu; return v; };

/** Chaque bulle qui décrit ce qui change : la trame qui la fait venir, celle où c'est encore vrai, celles où ça ne l'est plus. */
const CAS = {
  epingle: { vraie: v => epingle(v, 12, 9, T.etendue), fausses: { levée: v => v, arrivé: v => corps(epingle(v, 12, 9, T.etendue), 12, 9), 'une autre à sa place': v => epingle(v, 12, 9, T.tenir, 2), 'une autre du même ordre, ailleurs': v => epingle(v, 15, 15, T.etendue, 2) } },
  menace: { vraie: v => scalpel(v), fausses: { 'le scalpel a coupé': v => scalpel(v, 1), 'plus d\'annonce': v => v } },
  repu: { avant: bit('epingle'), vraie: v => repu(epingle(v, 12, 9, T.etendue)), fausses: { 'ton cœur n\'est plus repu': v => epingle(v, 12, 9, T.etendue), 'plus d\'épingle': v => repu(v) } },
  delie: { vraie: v => part(v, 12, 14), fausses: { recousue: v => { part(v, 5, 4); return v; }, 'recousue, le compte pas encore refait': v => { for (let y = 4; y <= 14; y++) corps(v, 6, y); for (let x = 7; x <= 11; x++) corps(v, x, 14); return part(v, 12, 14); }, morte: v => v,
    'elle ne coûte rien': v => { part(v, 12, 14); v.delieX = 0; return v; } } },
  pont: { vraie: v => pont(v, 4, 3), fausses: { disparu: v => v, 'une autre structure': v => pont(v, 4, 3, 7, 0, F.TYPES_STRUCTURE.tronc) } },
  colonie: { vraie: v => colonie(v, 80), fausses: { vidée: v => colonie(v, F.VIDE), 'plus de flocon': v => v } },
  citerne: { vraie: (v, k) => site(v, F.ETATS_SITE.mur, k === 0), fausses: { 'sa carte choisie': v => site(v, F.ETATS_SITE.construction) } },
  raid: { vraie: (v, k) => (k === 0 ? raid(v) : v), fausses: { 'il a eu lieu': v => { v.tic = 400; return v; } } },
  morsure: { vraie: v => epingle(v, 12, 9, F.TYPE_MORSURE), fausses: { levée: v => v, 'une autre du même ordre, ailleurs': v => epingle(v, 15, 15, F.TYPE_MORSURE, 2) } },
  tenir: { vraie: v => epingle(v, 12, 9, T.tenir), fausses: { levée: v => v, 'une autre du même ordre, ailleurs': v => epingle(v, 15, 15, T.tenir, 2) } },
  relier: { vraie: v => relier(v, 0), fausses: { levée: v => v, ouvert: v => relier(v, 1) } },
};
/** Celles qui disent une chose qui ne change pas : Le détour jusqu'au premier Appel, Azur, Carmin. */
const TOUJOURS = ['objectif', 'azur', 'carmin'];
const campagne = (id, o = {}) => creerRencontres({ lieu: 'contact', notions: NOTIONS, vues: CAS[id].avant ?? 0, ...o });

test('T2b-14 (3) : chaque bulle de première fois a sa place ici : ce qui la rend fausse, ou qu\'elle ne change pas', () => {
  assert.deepEqual([...Object.keys(CAS), ...TOUJOURS].sort(), [...BULLES].sort());
});

test('T2b-14 (3) : chaque bulle s\'en va à la trame où ce qu\'elle décrit n\'est plus vrai, et pas avant', () => {
  for (const [id, { vraie, fausses }] of Object.entries(CAS)) for (const [nom, f] of Object.entries(fausses)) {
    const R = campagne(id); R.trame(vraie(vue(300), 0), 0, {}); assert.equal(R.bulle()?.id, id, `${id} : elle vient`);
    for (let k = 1; k <= 50; k++) { R.trame(vraie(vue(300 + k), k), k / 10, {}); assert.equal(R.bulle()?.id, id, `${id}, tic ${300 + k} : elle est vraie, elle reste`); }
    const de = R.version(); R.trame(f(vue(351)), 5.1, {}); assert.notEqual(R.bulle()?.id, id, `${id}, ${nom}`); assert.ok(R.version() > de, `${id} : l'image se refait`); assert.ok(R.vues() & bit(id), `${id} : cinq secondes à l'écran, elle est lue`);
  }
});

test('T2b-14 (3) : partie avant qu\'on ait pu la lire, elle revient à la prochaine fois ; lue, fermée à la croix ou par son geste, non', () => {
  for (const [id, { vraie, fausses }] of Object.entries(CAS)) {
    const faux = Object.values(fausses)[0], fin = (secondes, geste = () => {}) => { const R = campagne(id); R.trame(vraie(vue(300), 0), 0, {}); R.trame(vraie(vue(301), 1), secondes, {}); geste(R); R.trame(faux(vue(302)), secondes, {}); assert.notEqual(R.bulle()?.id, id); return R; };
    const R = fin(LUE - 0.1); assert.equal(R.vues() & bit(id), 0, `${id} : trois secondes, pas lue`); R.trame(vraie(vue(303), 0), LUE, {}); assert.equal(R.bulle()?.id, id, `${id} : elle revient`);
    assert.ok(fin(LUE + 0.1).vues() & bit(id), `${id} : lue`); assert.ok(fin(1, q => q.fermer()).vues() & bit(id), `${id} : la croix`);
  }
  // son geste (la feuille de l'épingle, ouverte) la ferme : elle est lue, même si l'épingle part au même tic
  const R = campagne('tenir'); R.trame(CAS.tenir.vraie(vue(300)), 0, {}); R.trame(vue(301), 0.1, { feuille: { genre: 'epingle' } }); assert.equal(R.bulle(), null); assert.ok(R.vues() & bit('tenir'));
  // elle s'effaçait déjà, au bout de ses dix secondes : lue
  const S = campagne('tenir'); S.trame(CAS.tenir.vraie(vue(300)), 0, {}); S.trame(CAS.tenir.vraie(vue(301)), DUREE_BULLE + 0.1, {}); assert.equal(S.bulle()?.partante, true); S.trame(vue(302), DUREE_BULLE + 0.2, {}); assert.equal(S.bulle(), null); assert.ok(S.vues() & bit('tenir'));
  // la pause ne la fait pas vieillir : une minute de pause, puis une seconde, ce n'est pas lu
  const Q = campagne('tenir'); Q.trame(CAS.tenir.vraie(vue(300)), 0, {}); for (let t = 0; t <= 60; t++) Q.avancer(t, true); Q.trame(vue(301), 61, {}); assert.equal(Q.vues() & bit('tenir'), 0);
});

test('T2b-14 (3) : ce qu\'elle décrit va et vient : elle est lue quand ses venues font quatre secondes en tout, ou à la troisième, et ne clignote plus', () => {
  // vraie puis fausse, dix fois : deux secondes et demie (la deuxième venue passe les quatre secondes), une seconde et demie (la troisième), trois dixièmes de seconde (dix-sept venues en une partie, à × 4, avant cette règle)
  for (const [tics, attendues] of [[25, 2], [15, 3], [3, 3]]) for (const [id, { vraie, fausses }] of Object.entries(CAS)) {
    if (['citerne', 'raid', 'colonie'].includes(id)) continue;   // elles ne vont et viennent pas
    const faux = Object.values(fausses)[0], R = campagne(id); let venues = 0;
    for (let k = 0; k < 20 * tics; k++) { const v = vue(300 + k), avant = R.bulle()?.id; R.trame(k % (2 * tics) < tics ? vraie(v, k) : faux(v), k / 10, {}); if (R.bulle()?.id === id && avant !== id) venues++; }
    assert.equal(venues, attendues, `${id}, ${tics / 10} s`); assert.ok(R.vues() & bit(id), id);
  }
});

test('T2b-14 (3) : une bulle qui attend son tour suit ce qu\'elle désigne : à la croix de la première, même en pause, elle dit la place et le temps de maintenant', () => {
  const devant = v => epingle(v, 20, 20, T.etendue, 9, 3), souche = (v, k, x) => { v.souches[F.SO_NUMERO] = 2; v.souches[F.SO_SOUCHE] = k; v.proprio[12 * W + x] = 2; return v; };
  for (const [id, chose, ici] of [['menace', (v, k) => { scalpel(v); v.annonces[F.AN_C0] = 5 + k; return v; }, k => 5 + k], ['azur', (v, k) => souche(v, 2, 9 + k), k => 9 + k], ['carmin', (v, k) => souche(v, 3, 9 + k), k => 9 + k]]) {
    const R = creerRencontres({ lieu: 'contact', notions: NOTIONS }); R.trame(devant(chose(vue(300), 0)), 0, {}); assert.equal(R.bulle()?.id, 'epingle', id);
    R.trame(devant(chose(vue(350), 6)), 5, {}); R.fermer(); assert.equal(R.bulle()?.id, id); assert.equal(R.bulle().ancre.x, ici(6), `${id} : sa place`);
    if (id === 'menace') assert.match(R.bulle().texte, /dans 0:05\./, R.bulle().texte);   // coupe au tic 400, on est au tic 350
  }
});

test('T2b-14 (3) : une bulle qui attend son tour et n\'est plus vraie ne vient pas, et n\'est pas comptée vue', () => {
  for (const [id, { vraie, fausses }] of Object.entries(CAS)) {
    if (id === 'epingle') continue;   // elle est la première des deux
    // « Ton Appel » parle d'abord ; elle attend derrière, cesse d'être vraie, et la croix ferme la première
    const devant = v => epingle(v, 20, 20, T.etendue, 9, 3), R = creerRencontres({ lieu: 'contact', notions: NOTIONS });
    R.trame(devant(vraie(vue(300), 0)), 0, {}); const premiere = R.bulle()?.id; assert.ok(premiere !== id && premiere !== undefined, `${id} attend derrière ${premiere}`);
    const faux = Object.entries(fausses).find(([nom]) => !(id === 'repu' && nom === 'plus d\'épingle'))[1]; R.trame(devant(faux(vue(301))), 0.1, {}); while (R.bulle() !== null) { assert.notEqual(R.bulle().id, id, id); R.fermer(); }
    assert.equal(R.vues() & bit(id), 0, `${id} : pas vue`);
  }
});

test('T2b-14 (3) : une part recousue, une autre reste déliée : « Délié » va sur l\'autre ; un pont disparu, un autre reste : de même', () => {
  const R = campagne('delie'), deux = v => { part(v, 12, 14); return part(v, 12, 18); };
  R.trame(deux(vue(300)), 0, {}); const [x, y] = [R.bulle().ancre.x, R.bulle().ancre.y]; assert.ok(y === 14 || y === 18, `${y}`); const reste = y === 14 ? 18 : 14;
  R.trame(part(vue(301), 12, reste), 0.1, {}); assert.deepEqual([R.bulle()?.id, R.bulle()?.ancre.y], ['delie', reste]); assert.ok(R.bulle().ancre.x >= 12 && R.bulle().ancre.x <= 14, `${x}`);
  // la sienne encore là, elle ne saute pas quand une autre, plus grosse, se délie
  const D = campagne('delie'), grosse = v => { for (let y = 15; y <= 21; y++) part(v, 18, y); return part(v, 12, 14); };
  D.trame(part(vue(300), 12, 14), 0, {}); const place = [D.bulle().ancre.x, D.bulle().ancre.y]; D.trame(grosse(vue(301)), 0.1, {}); assert.deepEqual([D.bulle().ancre.x, D.bulle().ancre.y], place);
  const P = campagne('pont'); P.trame(pont(pont(vue(300), 4, 3), 9, 9, 8, 1), 0, {}); assert.deepEqual([P.bulle().ancre.x, P.bulle().ancre.y], [4, 3]);
  P.trame(pont(vue(301), 9, 9, 8, 1), 0.1, {}); assert.deepEqual([P.bulle()?.id, P.bulle()?.ancre.x, P.bulle()?.ancre.y], ['pont', 9, 9]);
  // le sien encore là, elle ne saute pas, même s'il change de ligne
  const Q = campagne('pont'); Q.trame(pont(vue(300), 4, 3), 0, {}); Q.trame(pont(pont(vue(301), 9, 9, 8, 0), 5, 3, 7, 1), 0.1, {}); assert.deepEqual([Q.bulle().ancre.x, Q.bulle().ancre.y], [5, 3]);
});

test('T2b-14 (3) : dans de vraies parties, à × 1, × 2 et × 4, aucune bulle n\'est montrée à une trame où ce qu\'elle décrit est faux', () => {
  let venues = 0;
  for (const [joueur, graine, duree] of [['contact:trancher', 16, 1900], ['detour', 1, 1500]]) {
    const r = mesurerLignes(joueur, graine, { duree });
    for (const [v, B] of Object.entries(r.bulles)) for (const [id, b] of Object.entries(B)) { venues += b.venues; assert.equal(b.fausses, 0, `${joueur}, graine ${graine}, × ${v}, ${id} : ${b.fausses} images sur ${b.images}`); }
  }
  assert.ok(venues >= 10, `${venues}`);
});
