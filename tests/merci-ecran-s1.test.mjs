// Sprint S1, lot S1-1b, décision 153 a, b et c (docs/v2/j3/neuf-v1-b.md § 5 ; docs/v2/s1/SPEC.md § 2.9) : à Premier contact,
// l'écran dit comment on met Azur à merci, la victoire dit sa voie, et les cellules d'Azur n'ont qu'un compte.
// (a) l'Objectif, la bulle de début, le conseil et la carte de défaite disent la même condition : priver Azur de flocons,
//     6 s de suite. Chaque condition écrite est une condition de la règle en vigueur (evaluerMercis et assiegee de
//     traiter.js, evaluerObjectif) : les essais la jouent. La brèche n'en est plus une (« sansBreche »), ni la Morsure, ni le
//     contact des corps (la phrase « rester au contact de son cœur » de la décision ne s'y trouve pas : elle va au directeur).
// (b) une victoire dit laquelle des voies l'a donnée : épargnée, dévorée, plus aucune cellule.
// (c) l'Objectif : « reste N, dont M visibles » ; les feuilles d'Azur : « M cellules vues ».
// Mutations qui doivent faire échouer un essai : 5 s au lieu de 6 dans un texte ; la brèche ou la Morsure donnée comme voie ;
// l'état du siège pris au compte de pas ; M pris au champ 47 ; la mort d'Azur attendue de l'événement seul.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as A1 from '../src/interface/textes/acte1.js';
import { POUR_GAGNER, victoireLieu, lignesFin } from '../src/interface/textes/fins.js';
import { disposition, modeleHud, creerHud, STYLE } from '../src/interface/hud.js';
import { creerDocument, role } from './aides/dom.mjs';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe, etatPartie } from '../src/jeu/partie.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { etapeContacts } from '../src/logique/contact.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { MERCI } from '../src/logique/traiter.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

const CONTACT = lireLieu('contact');
const conforme = (t, ou) => { const m = relever(t); assert.deepEqual(m, [], `${ou} : ${decrireManques(t, m)}`); };
const ligneCarnet = id => A1.texteLigne(A1.LIGNES_ACTE_I.find(l => l.id === id), {});
function copier(v) { const c = {}; for (const [k, x] of Object.entries(v)) c[k] = ArrayBuffer.isView(x) ? x.slice() : x; return c; }
function lire(P) { const T = prendreTrame(P), v = copier(creerLecteur().lire(T.buffer.slice(0))); rendreTrame(P, T.buffer); return v; }
const VUE = (() => { const P = creerPartie(structuredClone(CONTACT), { graine: 1 }); avancerPartie(P, 600); return lire(P); })();
function panneau(v, L = 1400, H = 966) {
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return structuredClone(modeleHud({ vue: v, etat: {}, camera: c, disposition: d }, {}).bandeau.panneau);
}
/** La ligne d'Azur au champ 23 : `cellules` vues, ou aucune (ligne vide). */
function azurVue(v, cellules, etat = F.SO_VIVANT) {
  const b = F.SO_LARGEUR; v.souches.fill(0, b, 2 * b);
  if (cellules < 0) { v.souches[b + F.SO_NUMERO] = F.VIDE; return v; }
  v.souches[b + F.SO_NUMERO] = 2; v.souches[b + F.SO_SOUCHE] = F.SOUCHE_AZUR; v.souches[b + F.SO_ETAT] = etat; v.souches[b + F.SO_CELLULES] = cellules;
  return v;
}
const voies = (v, pression, reste, siege) => { v.voies[F.VO_PRESSION] = pression; v.voies[F.VO_PAS] = MERCI.pas; v.voies[F.VO_RESTE] = reste; v.voies[F.VO_SIEGE] = siege; return v; };

// ---------------------------------------------------------------- (a) le moyen de la merci

test('153 (a) : l\'Objectif dit comment on met Azur à merci, avec son état lu au champ 47 (le siège et le compte sur 6)', () => {
  for (const [L, H] of [[1400, 966], [823, 707]]) {
    const v = azurVue(voies(copier(VUE), 0, 47, 0), 32), p = panneau(v, L, H);
    assert.equal(p.but, 'Mets Azur à ta merci, puis choisis');
    // (refondu à la décision 162 e : le moyen reste dit, l'état de son cœur le suit, lu au champ 51 ; formes d'avant : « Prive-la de flocons : 6 s de suite
    // (0/6) », « Elle est sans flocon : 6 s de suite (3/6) » et (0/6), « Prive-la de flocons : 6 s de suite (2/6) »)
    // (décision 232 d, lot T2b-13) son cœur n'est pas en vue, et le panneau le dit ; formes d'avant : « Son cœur mange : encore … », et (S1-2c2) une espace ordinaire avant « S »
    // (décision 253 d) l'état d'Azur, plus son sucre ; forme d'avant : « Il mange : encore 387 S. »
    // refondu, décision 260 d : qu'il soit caché se dit à l'autre voie, qu'il ferme. Formes d'avant : « Son cœur est caché. Un seul flocon le nourrit. », « Son cœur est caché. Il ne mange plus : … »)
    assert.equal(p.condition, 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.'); assert.equal(p.etape, 'ou presse son cœur, 6 s : il est caché.');
    assert.ok(v.vivres[F.VI_RESTE] > 0);
    assert.equal(p.issue, 'À 0:00, le lieu est perdu.');
    // assiégée : la phrase le dit, le compte vient du champ 47 ; l'état n'est pas tiré du compte
    assert.equal(panneau(voies(copier(v), 3, 47, F.VO_ASSIEGEE), L, H).condition.replaceAll('\u00a0', ' '), 'Son cœur ne mange plus : 6 s de suite (3/6)');
    assert.equal(panneau(voies(copier(v), 0, 47, F.VO_ASSIEGEE), L, H).condition.replaceAll('\u00a0', ' '), 'Son cœur ne mange plus : 6 s de suite (0/6)');
    // (refondu, lot T2b-7, décision 210-1 : le compte pressé redescend, il ne repart plus de zéro. Forme d'avant : « Son cœur est pressé : 6 s de suite (2/6) »)
    assert.equal(panneau(voies(copier(v), 2, 47, F.VO_BRECHE), L, H).condition, 'Son cœur est pressé : 2 s sur 6');
    // une trame sans le champ : les voies sans leurs nombres
    const x = copier(v); x.voies.fill(-1); const q = panneau(x, L, H);
    assert.deepEqual([q.but, q.condition, q.etape], ['Mets Azur à ta merci, puis choisis', 'Prive-la de flocons, 6 s de suite', 'ou presse son cœur, 6 s']);
  }
  for (const t of [A1.OBJECTIFS_PANNEAU.rivale.but, 'Prive-la de flocons, 6 s de suite. Son cœur mange sur 2 flocons.', 'Son cœur ne mange plus : 6 s de suite (3/6)']) conforme(t, 'Objectif');
});

test('153 (a) : la bulle de début, le conseil, l\'objectif abrégé et la carte de défaite disent la même condition', () => {
  const textes = { debut: ligneCarnet('contact.debut'), conseil: ligneCarnet('contact.noue.conseil'), defaite: lignesFin('contact', 'finDatee').join(' '), abrege: A1.OBJECTIFS_ABREGES.rivale };
  // (refondu à T3-3, retouche de la décision 250 : la carte de défaite dit un geste, sans nombre ; les 6 s sont dans l'Objectif et au carnet. Forme d'avant : elle aussi, « flocon » et le délai de la règle)
  for (const [ou, t] of Object.entries(textes)) {
    conforme(t, ou); if (ou === 'defaite') { assert.match(t, /nourrit/); assert.doesNotMatch(t, /\d/); continue; }
    assert.match(t, /flocon/, `${ou} : les flocons`);
    assert.deepEqual([...t.matchAll(/(\d+) s/g)].map(m => +m[1]), [MERCI.pas], `${ou} : le délai de la règle, « ${t} »`);
  }
  for (const ou of ['debut', 'conseil', 'defaite']) assert.match(textes[ou], /à ta merci/, ou);
  assert.match(textes.debut, /choisis Dévorer ou Épargner/);
  // (refondu à la décision 162 g : les trois façons de faire ; forme d'avant : « prive Azur de flocons, 6 s de suite ; à ta merci, choisis. Ou tue toutes
  // ses cellules. »)
  // (refondu, lot T2b-7, décision 210-1. Forme d'avant : « Après 6 s de suite, elle est à ta merci »)
  // (refondu à T3-3, retouche de la décision 250 : un seul geste, sans nombre. Forme d'avant : « trois façons. Prends ses flocons avant elle, tranche à la Lame le bras qui la nourrit, ou presse son cœur. Après 6 s, elle est à ta merci : choisis. »)
  assert.equal(POUR_GAGNER.contact, 'coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.');
});

test('153 (a) : aucun texte ne donne la Morsure, la brèche ni le contact comme voie de la merci, ni un mot interdit (S1-07)', () => {
  const textes = [ligneCarnet('contact.debut'), ligneCarnet('contact.noue.conseil'), ligneCarnet('contact.merci'), A1.OBJECTIFS_ABREGES.rivale, POUR_GAGNER.contact,
    ...Object.values(A1.OBJECTIFS_PANNEAU.rivale), ...Object.values(A1.voiesRivale(2, 6, false)), ...Object.values(A1.voiesRivale(2, 6, true)),
    ...[[0, false], [2, false], [3, true]].flatMap(([k, siege]) => Object.values(A1.voiesRivale(k, 6, siege, siege ? 0 : 2)))];
  for (const t of textes) {
    assert.doesNotMatch(t, /brèche|pression|contact|[Mm]ords-la|lysat|Fin datée|Voracité|ne tient plus/, t);
    // une phrase qui parle de mordre ne parle pas de merci
    for (const p of t.split(/[.!] /)) if (/Morsure|mordre/.test(p)) assert.doesNotMatch(p, /merci/, p);
  }
});

/** Le joueur en x 3..8, Azur en x 14..20 (aucun contact entre les corps), y 5..9 ; un gisement sous Azur, plein ou vide. */
function scene(reserve) {
  const monde = creerMonde({ largeur: 30, hauteur: 15, graine: 2 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } }); b.etatJ2.souche = 2;
  const ix = (x, y) => y * 30 + x;
  if (reserve >= 0) { poserGisement(monde, { k: 0, x: 19, y: 7, rayon: 0, quantite: 50 }); if (reserve === 0) monde.reserve[0].fill(0); }
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 20; x++) {
    if (x > 8 && x < 14) continue;
    const i = ix(x, y); naitre(monde, x <= 8 ? a : b, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2;
  }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, ix(16, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: structuredClone(CONTACT.objectif) });
  return { monde, a, b, ix };
}
const pas = (s, t) => { s.monde.tic = t; s.a.livre.fill(0); s.b.livre.fill(0); etapeContacts(s.monde); };
const compte = s => s.monde.etatJ2.mercis.find(l => l.org === 2 && l.attaquant === 1)?.compte ?? 0;
const mercisDe = s => s.monde.evenements.filter(e => e.type === 'coeurAMerci').map(e => e.tic);

test('153 (a) : la condition écrite est celle de la règle — sans flocon, 6 s de suite, donne la merci, sans contact, sans Morsure, brèche intacte ; un flocon non vide l\'interdit ; une interruption remet le compte à 0', () => {
  assert.equal(CONTACT.objectif.siege, 'sansBreche', 'la donnée de Premier contact');
  // la durée écrite : `pas` pas de contact, un pas par seconde de jeu (10 tics)
  for (const [nom, reserve] of [['aucun flocon', -1], ['un flocon vide', 0]]) {
    const s = scene(reserve);
    for (let k = 0; k < MERCI.pas; k++) pas(s, 1 + 10 * k);
    assert.deepEqual(mercisDe(s), [51], `${nom} : à merci au sixième pas (5 s après le premier)`);
    assert.equal(s.monde.etatJ2.brecheC, 0, 'brèche intacte');
    assert.equal(s.a.etat.intentions.length, 0, 'aucune Morsure');
  }
  const n = scene(40);
  for (let k = 0; k < 12; k++) pas(n, 1 + 10 * k);
  assert.deepEqual(mercisDe(n), [], 'une cellule sur un flocon non vide : jamais'); assert.equal(compte(n), 0);
  // « de suite » : 5 s, puis un pas nourrie, puis de nouveau
  const i = scene(40), R = Float64Array.from(i.monde.reserve[0]);
  i.monde.reserve[0].fill(0); for (let k = 0; k < 5; k++) pas(i, 1 + 10 * k);
  assert.equal(compte(i), 5); i.monde.reserve[0].set(R); pas(i, 51); assert.equal(compte(i), 0);
  i.monde.reserve[0].fill(0); pas(i, 61); assert.equal(compte(i), 1); assert.deepEqual(mercisDe(i), []);
});

// ---------------------------------------------------------------- (b) la voie de la victoire

/** Premier contact au tic 600, Azur vidée de toutes ses cellules, jusqu'à la victoire : le suivi de trame en trame. */
function victoireSansCellule() {
  const P = creerPartie(structuredClone(CONTACT), { graine: 1 }), s = creerSuiviAzur();
  avancerPartie(P, 600); const v0 = lire(P); azurVue(v0, 12); suivreAzur(v0, s);
  const m = mondeDe(P), az = m.organismes.find(o => o && o.id !== 1 && o.etatJ2?.souche === 2);
  while (az.n > 0) mourir(m, az, az.liste[az.n - 1]);
  let k = 0;
  while (etatPartie(P).etat === 'enCours' && k++ < 80) { avancerPartie(P, 1); suivreAzur(lire(P), s); }
  return { etat: etatPartie(P), s };
}

test('153 (b) : une victoire dit laquelle des voies l\'a donnée, la mort d\'Azur lue aussi au champ 47 (reste 0)', () => {
  assert.equal(victoireLieu('contact', 'epargnee'), 'Tu as épargné Azur.');
  assert.equal(victoireLieu('contact', 'devoree'), 'Tu as dévoré Azur.');
  assert.equal(victoireLieu('contact', 'aucune'), 'Azur n\'a plus de cellule.');
  // vue ou non, l'événement organismeMort lu ou non (il suit à la seconde : la victoire peut tomber avant lui) : le reste à 0 suffit
  const sans = copier(VUE); sans.evenements.fill(0); voies(azurVue(sans, -1), 0, 0, F.VO_ASSIEGEE);
  assert.equal(suivreAzur(sans, creerSuiviAzur()), 'aucune', 'jamais vue');
  // Dévorer vide aussi Azur de ses cellules : l'événement du même tic l'emporte, et le choix gardé ne change plus
  const d = copier(sans); d.evenements[F.EV_TYPE] = F.EVENEMENTS.devore; d.evenements[F.EV_A1] = 2; d.evenements[F.EV_A2] = F.JOUEUR;
  const s = creerSuiviAzur(); suivreAzur(azurVue(voies(copier(sans), 6, 47, F.VO_ASSIEGEE), 12), s);
  assert.equal(suivreAzur(d, s), 'devoree'); assert.equal(suivreAzur(sans, s), 'devoree');
  // vivante, ou une trame sans le champ : pas de choix
  assert.equal(suivreAzur(voies(copier(sans), 0, 3, 0), creerSuiviAzur()), null);
  const x = copier(sans); x.voies.fill(-1); assert.equal(suivreAzur(x, creerSuiviAzur()), null);
});

test('153 (b) : Premier contact gagné sans plus aucune cellule d\'Azur, joué par la règle : la carte dit cette voie, et jamais les deux', () => {
  const { etat, s } = victoireSansCellule();
  assert.equal(etat.etat, 'gagne', JSON.stringify(etat)); assert.equal(s.choix, 'aucune');
  const c = carteFinLieuModele({ rang: 2, cause: 'objectif', tic: 700, pic: 100, choix: s.choix });
  assert.deepEqual(c.lignes.slice(3), ['Azur n\'a plus de cellule.']);
  // sans choix suivi (épargnée et dévorée s'annoncent toujours : l'état au champ 23, l'événement), la seule voie qui reste
  assert.equal(victoireLieu('contact', null), 'Azur n\'a plus de cellule.');
});

// ---------------------------------------------------------------- (c) un seul compte des cellules

// (refondu, décision 260 d : son cœur se rend au lieu de mourir ; tuer toutes ses cellules n'est plus une voie. Forme d'avant : « ou tue toutes ses cellules (reste 47, dont 32 visibles) », N au champ 47 et M au champ 23)
test('153 (c) et 260 (d) : l\'Objectif ne compte plus les cellules d\'Azur : la seconde voie est de presser son cœur', () => {
  const v = azurVue(voies(copier(VUE), 0, 47, 0), 32), dits = [v, azurVue(copier(v), 1), azurVue(copier(v), -1), voies(copier(v), 0, 7, 0)].map(x => panneau(x).etape);
  assert.deepEqual(dits, Array(4).fill('ou presse son cœur, 6 s : il est caché.')); conforme(dits[0], 'Objectif');
});

test('153 (c) : les feuilles d\'Azur disent que leur compte porte sur les cellules vues', () => {
  assert.equal(A1.feuilleRivale({ souche: 2, cellules: 32, u1: true }).vu[0], 'Azur · 32 cellules vues');
  assert.equal(A1.feuilleRivale({ souche: 2, cellules: 1 }).vu[0], 'Azur · 1 cellule vue');
  assert.match(A1.feuilleTraiter({ souche: 2, reste: 180, cellules: 32 }).vu[1], /^Azur : 32 cellules vues · /);
  const t = A1.feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 32, humeur: -10 });
  assert.match(t.vu[0], /^Azur : 32 cellules vues · /);
  // le même mot que la Menace et l'Objectif : à ta merci (neuf-v1-b.md § 5.3)
  assert.equal(t.titre, 'Azur est à ta merci · 0:18');
  for (const x of [t.titre, ...t.vu]) conforme(x, 'feuille');
});

// Vu au banc (tenir-1400-01) : la ligne « ou tue … » était décalée par la place vide des pastilles, et le moyen de la merci
// passait en gris sous elle, en blanc. Mutation : les pastilles laissées montrées à 0 ; data-voies ôté.
test('153 (a) : au panneau, le moyen de la merci ressort et l\'autre voie passe en gris, sans la place vide des pastilles ; le Détour garde les siennes', () => {
  const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true } }), d = hud.disposer(1400, 966, { j2: true, u1: true });
  const v = azurVue(voies(copier(VUE), 0, 47, 0), 32), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  hud.image(modeleHud({ vue: v, etat: {}, camera: c, disposition: d }));
  const o = role(document.body, 'objectif');
  assert.equal(o.getAttribute('data-voies'), '1'); assert.equal(role(o, 'objectif-pastilles').hidden, true);
  assert.equal(role(o, 'objectif-etape').textContent.replaceAll('\u00a0', ' '), 'ou presse son cœur, 6 s : il est caché.');   // refondu, décision 260 d)
  const P = creerPartie(lireLieu('detour'), { graine: 1 }); avancerPartie(P, 60);
  hud.image(modeleHud({ vue: lire(P), etat: {}, camera: c, disposition: d }));
  assert.equal(o.getAttribute('data-voies'), '0'); assert.equal(role(o, 'objectif-pastilles').hidden, false);
  for (const r of ['.hud .objectif.u1[data-voies="1"] [data-role="objectif-condition"] { color: inherit; }', '.hud .objectif.u1[data-voies="1"] .etapes { color: #c9c1ab; margin-top: 2px; }']) assert.ok(STYLE.includes(r), r);
});
