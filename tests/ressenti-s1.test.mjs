// Sprint S1, lot S1-1d, paire D, ce que l'écran montre (docs/v2/s1/SPEC.md § 2.11, § 3.3 points 1, 4, 5, 6, 7, 10, § 3.4,
// § 4.3 ; décisions 151, 152, 153 (d) et (e) ; S1-02, S1-03, S1-06, S1-07, S1-09) : le trait de service, les ruptures et
// leur ligne de carnet, « tombe dans N », la faim du cœur, l'épingle usée, le relais du cœur, le bandeau économique, le
// scalpel possible puis daté, le cran choisi, les textes. Trames fabriquées, et le Scripté du Détour pour le scalpel.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { relever } from './aides/lexique.mjs';
import { creerLecteur, OR_LARGEUR, CAUSES_RUPTURE } from '../src/interface/lecteur-trame.js';
import { creerRessenti, direRessenti } from '../src/interface/ressenti.js';
import * as T from '../src/interface/textes/ressenti.js';
import * as T1 from '../src/interface/textes/acte1.js';
import * as T3 from '../src/interface/textes/fins.js';
import * as T2 from '../src/interface/textes/acte2.js';
import * as H from '../src/interface/hud.js';
import { creerHud, modeleHud, disposition, marqueurMenace, panneauPouls, feuilleDe } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerCarnetActe1, avecAnnonces } from '../src/interface/carnet.js';
import { creerControle } from '../src/interface/controle.js';
import { carteFinLieuModele, creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { scene as sceneLentilles, creerLentilles } from '../src/interface/lentilles.js';
import { ecranDuLieu, reglesPage } from '../src/jeu/page.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { prendreTrame, rendreTrame, republierTrame } from '../src/jeu/partie.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { lireLieu } from './aides/s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
// (refondu, décision 190 e) le bras rompu en (x, 52), le reste vivant jusqu'à (66, 52), qui n'a plus de cœur : « Rompu ici » ne se dit que d'une rupture qui sépare au
// moins cinq cellules. Forme d'avant, à chaque essai qui s'en sert : le corps entier, la cellule dite morte encore à lui
const rompuEn = x => ({ corps: CORPS.filter(([a, b]) => a !== x || b !== 52) });
const EPINGLES = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 30, y: 60, t0: 160 }];
const L = 104;
const placeLigneLibre = (...a) => H.placeLigneLibre(...a);
// une ligne du champ 50 : ordre, dabord, servie, tenues, sans progrès ; le seuil et le reste
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, sans = 0, seuil = 1, reste = -1 } = {}) => {
  const l = new Array(OR_LARGEUR).fill(-1);
  l[0] = o; l[1] = dabord; l[2] = servie; l[3] = tenues; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = seuil; l[16] = reste;
  return l;
};
const SANS_FEUILLE = { boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null };
// l'écran du J2 de la page, sa caméra et les appels faits à sa toile
function pageJ2(v) {
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, { u1: true }); ecran.disposer(1400, 966, { u1: true });
  const camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 });
  const appels = role(hud.racine, 'couches-j2').getContext('2d').appels; appels.length = 0;
  return { ecran, camera, appels };
}
const lire = o => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: EPINGLES, jetons: { libres: 1 }, tic: 300, ...o }));
// un ressenti qui a lu une suite de trames
function suite(...trames) { const r = creerRessenti(); let t = 0; for (const o of trames) { r.trame(lire(o)); t++; } return r; }

// ---------------------------------------------------------------- § 2.11 le scalpel

test('S1 § 2.11 (voie a) : avant son annonce, la Menace dit « Scalpel possible à 6:00 », sans décompte ; à l\'annonce, « Scalpel dans 3:00 » ; sans annonce, le coup suivant est « possible à 9:00 »', () => {
  const { menaces } = ecranDuLieu(lireLieu('detour'));
  const de = (tic, annonces) => marqueurMenace(lire({ tic, ...(annonces ? { j2: { annonces } } : {}) }), menaces);
  for (const tic of [0, 600, 1798]) {
    const m = de(tic);
    assert.equal(m.titre, 'Scalpel possible à 6:00', `tic ${tic}`);
    assert.equal(m.ligne, 'S\'il trouve un pont ou un tronc. Un second chemin te garde relié.');
    assert.equal(m.prevue, true); assert.equal(m.reste, 0, 'aucun décompte');
    assert.doesNotMatch(`${m.titre} ${m.texte}`, /dans \d/);
  }
  const a = de(1800, [[F.GENRES_ANNONCE.prelevement, 1799, 3599, 3600, 0, 60, 52, 1, 52 * L + 60, -1, -1, 0]]);
  assert.equal(a.titre, 'Scalpel dans 2:59'); assert.equal(a.prevue, undefined);
  assert.equal(de(1800).titre, 'Scalpel possible à 9:00', 'une annonce manquée ne montre aucun décompte');
  assert.equal(de(3700), null, 'après la dernière date sans annonce, plus rien');
});

test('S1 § 2.11 : le Détour, graines 1 à 5, joué par le Scripté puis laissé seul : le décompte suit une annonce de la logique, ne remonte jamais et tombe à ± 1 tic du prélèvement ; sans annonce, aucun décompte', () => {
  // (première écriture : les graines annoncées du § 2.11 en dur, mesurées avant les règles de T1, et la trame prise au Scripté,
  // qui ne jouait plus ; depuis T1 le Scripté est annoncé aux cinq graines, et un corps laissé seul à une sur cinq)
  const { menaces } = ecranDuLieu(lireLieu('detour')), lecteur = creerLecteur(), annonces = { scripte: 0, seul: 0 };
  const { pousseChoisie, ...sansPousseChoisie } = lireLieu('detour');
  for (const joueur of ['scripte', 'seul']) for (let graine = 1; graine <= 5; graine++) {
    const effets = new Set(), coups = [], dernier = new Map();
    // (refondu au lot S1-1f, décision 154 a : un corps laissé seul ne pousse plus hors de ses flocons et n'offre plus de pont au
    // scalpel, il n'est annoncé à aucune graine ; la passe « seul » garde les données d'avant, où l'annonce tombe à une graine
    // sur cinq. Forme d'avant : « jouerScripte('detour', { graine, duree: 5402, » pour les deux passes)
    jouerScripte('detour', {
      graine, duree: 5402, source: joueur === 'seul' ? sansPousseChoisie : null,
      suivre(P, ev, t) {
        for (const e of ev) {
          if (e.type === 'annonce' && e.genre === F.GENRES_ANNONCE.prelevement) effets.add(e.tEffet);
          if (e.type === 'intervention' && e.genre === F.GENRES_ANNONCE.prelevement) coups.push(e.tic);
        }
        const prise = prendreTrame(P);
        if (prise === null) return;
        const v = lecteur.lire(prise.buffer), m = marqueurMenace(v, menaces), tic = v.tic;
        rendreTrame(P, prise.buffer);
        if (joueur === 'scripte') republierTrame(P);   // la trame que le Scripté lit après nous
        if (m === null || m.genre !== 'scalpel' || m.prevue) { for (const e of effets) assert.ok(tic >= e, `${joueur} ${graine}, tic ${tic} : un coup annoncé pour ${e} sans décompte`); return; }
        const effet = tic + m.reste;
        assert.ok(effets.has(effet), `${joueur} ${graine}, tic ${tic} : un décompte vers ${effet} sans annonce`);
        assert.ok(m.reste < (dernier.get(effet) ?? Infinity), `${joueur} ${graine}, tic ${tic} : le décompte remonte`);
        dernier.set(effet, m.reste);
      },
    });
    for (const e of dernier.keys()) assert.ok(coups.some(c => Math.abs(c - e) <= 1), `${joueur} ${graine} : le décompte vers ${e}, les coups ${coups}`);
    annonces[joueur] += effets.size;
  }
  assert.deepEqual(annonces, { scripte: 10, seul: 1 }, 'les deux cas sont vus : annoncé et manqué');
});

// ---------------------------------------------------------------- § 3.3 point 1, S1-09

test('S1-09 : trait plein vers une épingle servie, « en attente » en pointillé sinon, liseré et « s\'use dans 0:15 » dès 150 tics sans progrès ; le trait part de la cellule la plus proche ; « d\'abord » marquée', () => {
  const r = suite({ s1: { ordres: [ordre({ servie: 2, dabord: 1 }), ordre({ servie: 0 })] } });
  const [a, b] = r.modele.services;
  assert.equal(r.modele.services.length, 2);
  assert.deepEqual([a.numero, a.etat, a.dabord, a.texte], [3, 'plein', true, '1 · d\'abord']);   // (décision 157 l) le numéro que disent les feuilles, dès qu'une épingle attend ; avant : « d'abord », « en attente »
  assert.deepEqual([b.numero, b.etat, b.dabord, b.texte], [5, 'attente', false, '2 · en attente']);
  assert.deepEqual([a.x1, a.y1], [60, 40]);
  const d = ([x, y]) => (x - 60) ** 2 + (y - 40) ** 2, pres = Math.min(...CORPS.map(d));
  assert.equal(d([a.x0, a.y0]), pres, 'la cellule du corps la plus proche');
  // (refondu à la décision 172 (c), point 3 : le mot dit ce qui s'use et pourquoi ; forme d'avant : « s'use dans 0:15 » ; puis à la décision 183 (a), cahier du J3,
  // § 0.65 : la cause remplace « il n'avance plus », la forme d'avant ; ici, rien d'autre n'arrête le bras, il attend du sucre ;
  // puis à la décision 186 (d), § 0.68 : elle s'éteint ; forme d'avant : « Ton Appel s'use dans 0:15 » ;
  // puis à la décision 190 (a), § 0.72 : une épingle servie, comme ici, n'attend du sucre qu'à dix-huit secondes ; forme d'avant : « il attend du sucre » dès 150)
  for (const [sans, reste, use] of [[149, 151, null], [150, 150, 'Ton Appel s\'éteint dans 0:15 : il n\'avance plus'], [180, 120, 'Ton Appel s\'éteint dans 0:12 : il attend du sucre'], [230, 70, 'Ton Appel s\'éteint dans 0:07 : il attend du sucre']]) {
    const s = suite({ s1: { ordres: [ordre({ servie: 1, sans, reste }), ordre()] } }).modele.services[0];
    assert.equal(s.use, use, `${sans} tics`); assert.equal(s.etat, 'plein');
  }
  // une épingle qui tient sa cible dit où elle en est ; une Morsure et un Tenir du corps n'ont pas de trait
  assert.equal(suite({ s1: { ordres: [ordre({ o: 1, servie: 1, tenues: 5, seuil: 8 }), ordre()] } }).modele.services[0].texte, '1 · 5 cellules sur 8');   // (157 k, l) avant : « 5 sur 8 »
  assert.equal(suite({ epingles: [{ numero: 3, x: 72, y: 60, type: 5 }, { numero: 4, x: 60, y: 52, type: 6 }], s1: { ordres: [ordre({ o: 5 }), ordre({ o: 6 })] } }).modele.services.length, 0);
});

test('S1 § 2.4, § 3.4 : une épingle usée s\'efface en une demi-seconde, et le carnet dit laquelle et pourquoi au même tic', () => {
  const r = suite({ tic: 300, s1: { ordres: [ordre(), ordre()] } }, { tic: 301, epingles: [EPINGLES[0]], evenements: [{ type: 'epingleUsee', a1: 5, a2: 1, a3: 40 * L + 40 }] });
  // (refondu, décision 186 d et e : forme d'avant : « Ton Appel vers le nord-ouest s'est épuisé : rien n'y mène. » ; aucune cause n'avait été dite, elle reste)
  assert.deepEqual(r.annonces().map(a => a.texte), ['Ton Appel vers le haut à gauche s\'est éteint : rien n\'y mène.']);
  const [u] = r.modele.usees;
  assert.deepEqual([u.x, u.y, u.age], [40, 40, 0]);
  r.trame(lire({ tic: 307, epingles: [EPINGLES[0]] }));
  assert.equal(r.modele.usees.length, 0, '0,5 s plus tard, plus rien'); assert.deepEqual(r.annonces(), []);
});

test('S1 § 3.4 : la feuille d\'une épingle en attente dit laquelle passe d\'abord', () => {
  const o = { notions: ['appel', 'poussee', 'priorite', 'tenir'] };
  const v = lire({ s1: { ordres: [ordre({ servie: 4 }), ordre()] } });
  assert.ok(feuilleDe(v, { genre: 'epingle', numero: 5 }, o).pourquoi.includes('Rien ne pousse vers l\'épingle 2 : l\'épingle 1 passe d\'abord.'));
  assert.ok(!feuilleDe(v, { genre: 'epingle', numero: 3 }, o).pourquoi.some(l => /Rien ne pousse/.test(l)));
  const seule = lire({ s1: { ordres: [ordre(), ordre()] } });
  assert.ok(feuilleDe(seule, { genre: 'epingle', numero: 5 }, o).pourquoi.includes('Rien ne pousse encore vers cette épingle.'));
});

// ---------------------------------------------------------------- § 3.3 point 6, S1-03

test('S1-03 : une croix et « Rompu ici : … » pendant 3 pouls pour chaque cause, la même ligne au carnet au même tic', () => {
  // (décision 163 g : l'usure au contact, sans rivale autour de la cellule morte ; forme d'avant : six causes)
  // (T2b-16, décision 244) Formes d'avant : « Rompu ici : coupe d'une rivale »
  const attendus = { atrophie: 'capillaire trop fin', coupe: 'ta coupe', coupeEtrangere: 'une rivale t\'a coupé', prelevement: 'scalpel', morsure: 'Morsure', coeur: 'ton cœur est mort', usure: 'usé au contact d\'une rivale' };
  for (const [nom, mots] of Object.entries(attendus)) {
    const r = suite({ tic: 300 }, { tic: 301, ...rompuEn(60), evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 60, a3: CAUSES_RUPTURE[nom] }] });
    const [c] = r.modele.ruptures;
    assert.deepEqual([c.x, c.y, c.texte], [60, 52, `Rompu ici : ${mots}`]);
    // (décision 155 h : « capillaire trop fin » dit aussi quoi faire ; ce que la ligne promet est joué à arrivee-155.test.mjs, l'Appel
    // posé sur la part déliée la recoud. Forme d'avant, pour lui comme pour les autres : la phrase sans la suite)
    const suite155 = nom === 'atrophie' ? ' Pose un Appel dessus : ton corps le recoud.' : '';
    assert.deepEqual(r.annonces().map(a => a.texte), [`Rompu ici : ${mots}. Ce qui est au-delà n'est plus relié à ton cœur.${suite155}`]);
    // (décision 238 d, lot T2b-15) tant que sa part est détachée ; forme d'avant : `lire({ tic: 480 })`, la part recousue, et la croix restait trois pouls
    r.trame(lire({ tic: 480, ...rompuEn(60) })); assert.equal(r.modele.ruptures.length, 1);
    r.trame(lire({ tic: 482, ...rompuEn(60) })); assert.equal(r.modele.ruptures.length, 0, '3 pouls');
    const s = suite({ tic: 300 }, { tic: 301, ...rompuEn(60), evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 60, a3: CAUSES_RUPTURE[nom] }] }, { tic: 302 }); assert.equal(s.modele.ruptures.length, 0, 'recousue, au tic même');
  }
});

test('S1-03 : des ruptures de même cause à moins de 30 s donnent chacune leur croix (4 au plus) et une seule ligne', () => {
  const r = creerRessenti(), lignes = [];
  for (let k = 0; k < 6; k++) {
    r.trame(lire({ tic: 300 + 10 * k, ...rompuEn(56 + k), evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 56 + k, a3: 1 }] }));
    lignes.push(...r.annonces());
  }
  assert.equal(r.modele.ruptures.length, 4); assert.equal(lignes.length, 1);
  assert.deepEqual(r.modele.ruptures.map(c => c.x).sort(), [58, 59, 60, 61], 'les plus récentes');
  r.trame(lire({ tic: 355, ...rompuEn(60), evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 60, a3: 4 }] }));
  assert.equal(r.annonces().length, 1, 'une autre cause a sa ligne');
});

// (refondu, décision 155 c et h : « affamé » seul n'est pas une cause ; l'étiquette dit la cause et le départ. Forme d'avant, titre
// et attendu : « affamé 2/3 », sur la seule échéance, sans la faim du champ 11 ; décision 157 e : « Le sucre n'arrive pas : il part… »
// se lisait sur un corps qui gagne)
test('S1 § 3.3 point 6 : la cause et le départ en pouls sur le cœur avant sa marche (champ 48), et rien d\'autre', () => {
  const coeurs = [{ x: 52, y: 52, faim: 2 }], r = suite({ coeurs, s1: { echeances: [[4, 240, 420, 52, 52, 2]] } });
  assert.deepEqual(r.modele.coeurs.map(c => [c.x, c.y, c.texte]), [[52, 52, 'Ton cœur a faim : il part dans 12 s']]);   // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur part dans 2 pouls' »
  assert.equal(suite({}).modele.coeurs.length, 0);
  // en marche (sa cible au champ 11), la flèche (lentilles.js) le dit déjà : pas deux étiquettes pour le même fait
  assert.equal(suite({ coeurs: [{ x: 52, y: 52, faim: 3, cible: [68, 52] }], s1: { echeances: [[4, 240, 420, 52, 52, 3]] } }).modele.coeurs.length, 0);
});

test('S1-03, § 3.4 : le relais du cœur dit lequel est mort, de quoi, et lequel prend le relais', () => {
  const coeurs = [{ x: 60, y: 52, faim: 2 }, { x: 45, y: 52 }];
  const r = suite({ tic: 300, coeurs, s1: { echeances: [[4, 240, 420, 60, 52, 2]] } },
    { tic: 301, coeurs: [{ x: 45, y: 52 }], evenements: [{ type: 'coeurSuccede', a1: 0, a2: 52 * L + 45, a3: 1 }] });
  // (refondu, décision 186 d et e : les côtés se disent en mots de l'écran, « vers la droite » ; forme d'avant : « Ton cœur de l'est … Celui de l'ouest »)
  assert.deepEqual(r.annonces().map(a => a.texte), ['Ton cœur de droite est mort de faim ici. Celui de gauche prend le relais.']);
  assert.deepEqual(r.modele.ruptures.map(c => [c.x, c.y, c.texte]), [[60, 52, 'Ton cœur est mort ici']]);
  const s = suite({ tic: 300, coeurs: [{ x: 60, y: 52 }] }, { tic: 301, coeurs: [{ x: 45, y: 52 }], evenements: [{ type: 'coeurSuccede', a1: 0, a2: 52 * L + 45, a3: 1 }] });
  assert.deepEqual(s.annonces().map(a => a.texte), ['Ton cœur de droite est mort ici. Celui de gauche prend le relais.']);
  for (const lieu of ['detour', 'contact', 'lampe']) assert.ok(!T1.LIGNES_ACTE_I.some(l => l.id === `${lieu}.succession`), 'une seule ligne pour le relais');
});

test('S1 § 3.3 point 6 : une annonce prend la ligne du carnet tout de suite, 6 s ; la ligne d\'avant reprend son temps ensuite', () => {
  const c = avecAnnonces(creerCarnetActe1({ lieu: 'detour' }));
  c.trame(lire({ tic: 0 }), 0, { notions: [] });
  const avant = c.ligne().texte;
  c.avancer(2);
  c.annoncer({ cle: 'rupture', texte: 'Rompu ici : scalpel.' }, 2);
  assert.equal(c.ligne().texte, 'Rompu ici : scalpel.');
  c.avancer(7.9); assert.equal(c.ligne().texte, 'Rompu ici : scalpel.');
  c.avancer(8.1); assert.equal(c.ligne().texte, avant, 'la ligne d\'avant reprend');
  c.avancer(11.9); assert.equal(c.ligne()?.texte, avant); c.avancer(12.2); assert.equal(c.ligne(), null, 'elle a eu ses 6 s');
  c.annoncer({ cle: 'a', texte: 'A' }, 20); c.annoncer({ cle: 'b', texte: 'B' }, 21);
  assert.equal(c.ligne().texte, 'A'); c.avancer(26.1); assert.equal(c.ligne().texte, 'B', 'deux annonces passent l\'une après l\'autre');
});

// ---------------------------------------------------------------- § 3.3 point 5

const contactAu = cellules => ({ contact: (x, y) => cellules.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 });
// (décision 155 e : une seule étiquette par combat, la plus proche de son terme, avec le nombre des autres ; forme d'avant, une
// étiquette par grappe de même propriétaire : [[66, 52, 'ta cellule tombe dans 1 pouls', true], [67, 52, 'tombe dans 2 pouls', false]])
// (refondu à la décision 162 g : « usées au contact » sans Morsure posée ; forme d'avant : « 3 cellules mordues, dont 1 à toi, … »)
// (refondu à la décision 172 (c), point 3, cahier du J3, § 0.54 : le combat dit à qui est ce qui s'use et contre quoi ;
// forme d'avant : « 3 cellules usées au contact, dont 1 à toi, la première tombe dans 1 pouls »)
test('S1-02 : « tombe dans N » au-dessus des cellules de contact dont N ≤ 3, à elle et à toi ; une étiquette par grappe', () => {
  const etr = [...AZUR, [67, 52, 2], [67, 53, 2], [67, 54, 2]];
  const r = suite({ etrangers: etr, j2: { ...codeAzur(CORPS.length, etr.length), ...contactAu([[67, 52, 2], [67, 53, 3], [66, 52, 1], [80, 60, 4], [74, 60, 255]]) } });
  assert.deepEqual(r.modele.tombes.map(t => [t.x, t.y, t.texte, t.soi]), [[66, 52, '1 cellule à toi et 2 d\'Azur s\'usent, une à toi tombe en moins de 6 s', true]]);
});

test('S1 § 3.3 point 5 : la feuille d\'Azur dit la force et la tenue en mots, sans pulsion ni chiffre du code', () => {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), ...contactAu([[72, 60, 2]]), contactIndices: [[60 * L + 72]], contactForces: [[0.09, 0.12]] };
  j2.souches[1][F.SO_HUMEUR] = -3;
  const o = { notions: ['morsure'] }, f = feuilleDe(lire({ j2 }), { genre: 'rivale', org: 2, x: 72, y: 60 }, o), t = [...f.vu, ...f.pourquoi];
  assert.ok(t.includes('Au contact : ta force 12 contre sa tenue 9. Sa cellule tombe.'), t.join(' | '));
  assert.ok(!t.some(l => /Humeur|en veut/.test(l)), `(T2b-16, décision 244) à − 3, elle ne change rien ; forme d'avant : « Humeur − 3 envers toi · au plus + 5 » : ${t.join(' | ')}`);
  assert.ok(!t.some(l => /Voracité|Prudence|\bU\b|prix/.test(l)), t.join(' | '));
  const sans = feuilleDe(lire({ j2: codeAzur(CORPS.length, AZUR.length) }), { genre: 'rivale', org: 2, x: 72, y: 60 }, o);
  assert.ok([...sans.vu, ...sans.pourquoi].includes('Pas encore de contact : une Morsure n\'agit que là où ton corps touche Azur. Appelle-le d\'abord près d\'elle.'));
  // les chiffres bruts : à la lentille Besoins seulement
  const b = feuilleDe(lire({ j2 }), { genre: 'rivale', org: 2, x: 72, y: 60 }, { ...o, besoins: true });
  assert.ok([...b.vu, ...b.pourquoi].some(l => /Voracité/.test(l)));
});

test('S1 § 3.3 point 5 : une Poussée laisse une onde sur son trajet pendant un pouls ; l\'étiquette d\'Azur est son nom, sans son Humeur (244)', () => {
  const poussees = [[1, 0, 3, 40, 360]];
  const r = suite({ tic: 300 }, { tic: 301, j2: { poussees }, evenements: [{ type: 'poussee', a1: 1, a2: 3, a3: 40 }] });
  const [o] = r.modele.ondes;
  assert.deepEqual([o.x0, o.y0, o.x1, o.y1, o.age], [52, 52, 60, 40, 0]);
  r.trame(lire({ tic: 360 })); assert.equal(r.modele.ondes.length, 1);
  r.trame(lire({ tic: 362 })); assert.equal(r.modele.ondes.length, 0);
  const j2 = codeAzur(CORPS.length, AZUR.length); j2.souches[1][5] = -3;
  const cam = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(cam, 1400, 966); poserBoite(cam, { cx: 60, cy: 52, rayon: 40 });
  const etq = h => { const j = codeAzur(CORPS.length, AZUR.length); j.souches[1][5] = h; return sceneLentilles(lire({ j2: j }), {}, cam, { u1: true }).azur.texte; };
  for (const h of [-10, -3, 0]) assert.equal(etq(h), 'Azur', '(T2b-16, décision 244) forme d\'avant : « Azur · Humeur − 3 »');
});

test('S1-02, § 3.3 point 5 : pendant le geste, le trait de coupe se dessine et dit « Coupe », non « Appel »', () => {
  const v = lire(), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 });
  const de = genre => sceneLentilles(v, { ruban: { x0: 300, y0: 350, x: 380, y: 420, valide: true, ...(genre ? { genre } : {}) } }, camera, { u1: true }).ruban;
  assert.equal(de('lame').texte, 'Coupe');
  assert.deepEqual([de('lame').x0, de('lame').y0, de('lame').x1, de('lame').y1], [300, 350, 380, 420]);
  assert.equal(de(null).texte, 'Appel'); assert.equal(de('tenir').texte, 'Tenir');
});

// (refondu : le banc des gestes, contact, graine 3, ne voyait aucun bord. La page trace les couches du J2 sur la toile « couches-j2 »
// (ecran-j2.js) et n'appelle jamais dessiner de lentilles.js avec `j2` ; la première forme de cet essai jugeait ce chemin-là :
//   creerLentilles({ toile: … }).dessiner(v, { lentille: 0 }, camera, { largeur: 1400, hauteur: 966, u1: true, j2: { solidite: 0 } }))
// (refondu, décision 208, retouche 3 du 26/12 : le cercle en tirets doublait la croix à L05, L10 et L12, et ne disait rien, seul, à L04 ; forme d'avant : « un bord en tirets autour de
// (60, 52) », et `ecran.cicatrices()` à 1)
test('208, retouche 3 : une plaie fraîche a sa croix, ou rien : ni bord en tirets, ni disque sur la toile de la page (couches-j2)', () => {
  const v = lire({ j2: { mercisCicatrices: [[F.VIDE, 0, 0, 0], [F.VIDE, 0, 0, 0], [F.VIDE, 0, 0, 0], [F.VIDE, 0, 0, 0], [60, 52, 5, 660]] } });
  const { ecran, camera, appels } = pageJ2(v), p = versEcran(camera, 60.5, 52.5);
  ecran.image(SANS_FEUILLE, v, camera, { lentille: 0 }, {});
  assert.deepEqual(appels.filter(a => a[0] === 'arc' && Math.hypot(a[1] - p.x, a[2] - p.y) < 2 * camera.echelle), []);
});

test('S1 § 3.3 point 5 : sous la lentille Solidité complète, « tombe dans N » s\'écrit une fois : la couche du J2 le dit, le ressenti se tait', () => {
  // la page passe la Solidité allumée à la toile (principal.js) ; lentilles.js la prend sans la couche du J2
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeLentilles\.sansTombe = solidite === 2 && etat\.lentille === 2/);
  const v = lire({}), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 });
  const ressenti = { services: [], ruptures: [], coeurs: [], ondes: [], usees: [], sites: [], marques: [], tombes: [{ x: 60, y: 52, texte: 'tombe en moins de 12 s', soi: false, n: 2 }] };
  const dites = sansTombe => creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, camera, { largeur: 1400, hauteur: 966, u1: true, ressenti, sansTombe }).ressenti.etiquettes.map(e => e.texte);
  assert.deepEqual(dites(false), ['tombe en moins de 12 s']); assert.deepEqual(dites(true), []);
});

test('S1-01 : les ordres soumis que la trame ne montre pas encore sont dans la scène, à leur cellule ; sans ordre, une liste vide', () => {
  const v = lire({}), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 });
  assert.deepEqual([...sceneLentilles(v, {}, camera, { u1: true }).attendus], []);
  const s = sceneLentilles(v, { attendus: [{ genre: 'appel', x: 60, y: 34 }, { genre: 'lever', x: 60, y: 40 }] }, camera, { u1: true }).attendus, p = versEcran(camera, 60.5, 34.5);
  assert.deepEqual(s.map(o => o.genre), ['appel', 'lever']);
  assert.ok(Math.hypot(s[0].x - p.x, s[0].y - p.y) < 0.01);
});

test('S1 § 3.3 point 5 : l\'aperçu nomme son acte et ses termes, et dit qui meurt, l\'Humeur et le jeton', () => {
  const fantome = new Uint8Array(L * L);
  fantome[52 * L + 60] = 1; fantome[52 * L + 61] = 1; for (let x = 72; x < 78; x++) fantome[60 * L + x] = 1;
  const v = lire({ j2: { ...codeAzur(CORPS.length, AZUR.length), fantome, pause: [[1, 2, 1000]], additionFantome: [[23, -8, -1, -2, 12, 8, 3, -3]] } });
  const m = f => modeleHud({ vue: v, etat: { fantome: f }, camera: creerCamera({ largeur: 104, hauteur: 104 }), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: ['morsure', 'coupe', 'poussee', 'rendre'] }).fantome;
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « jeton pris tant qu'elle mord », et « jeton bloqué » plus bas)
  // (refondu à la décision 172 (c), point 1 : les nombres sont ce que l'acte change, et la ligne le dit ; forme d'avant : « Morsure · Revenu + 23 · … », le pouls entier)
  // (refondu à la décision 181 (c), cahier du J3, § 0.63 : les dépenses en mots ; forme d'avant : « Entretien − 8 · Pertes − 1 »)
  assert.equal(m({ type: 'mordre', cible: 2 }).texte, 'Morsure · effet : Revenu + 23 · Entretien : 8 S de plus · Pertes : 1 S de plus · Échanges − 2\nmeurent : 2 à toi · 6 à Azur · 3 tombent · Appel pris tant qu\'elle mord', '(T2b-16, décision 244) forme d\'avant : « · Humeur − 3 », à toute Humeur ; ici elle part de 0, et − 3 ne passe aucun seuil');
  // (première écriture : « jeton bloqué 3 pouls », le texte du § 3.3, sur la Morsure aussi ; son jeton est tenu sans fin, tant qu'elle
  // mord (intention.js, poserMorsure) ; 3 pouls est le jeton d'une coupe chez une autre souche (coupe.js), 1 pouls celui d'une Poussée)
  // (refondu à la tâche S1-2i, décision 190 h : une coupe qui tue dit sa plaie à la dernière ligne ; forme d'avant : « / · Appel bloqué 3 pouls$/ » pour elle aussi)
  assert.match(m({ type: 'couper', x0: 0, cible: 2 }).texte, / · Appel bloqué 18 s\nRien ne pousse sur la plaie 0:36, tes bras non plus$/); assert.match(m({ type: 'pousser', epingle: 3 }).texte, / · Appel bloqué 6 s$/);
  assert.equal(m({ type: 'pousser', epingle: 3 }).texte.split(' · ')[0], 'Poussée');
  assert.equal(m({ type: 'rendre', structure: 1 }).texte.split(' · ')[0], 'Rétracter');
  // (décision 236 b : l'aperçu dit d'abord qui est coupé ; forme d'avant : « Trancher »)
  assert.equal(m({ type: 'couper', x0: 0 }).texte.split(' · ')[0], 'Tu te coupes'); assert.equal(m({ type: 'couper', x0: 0, cible: 2 }).texte.split(' · ')[0], 'Tu coupes Azur');
});

// ---------------------------------------------------------------- § 3.3 point 4, S1-06

const BUDGET = (o = {}) => [12, -14, -2, o.p ?? 58.4, o.pourri ?? 6.2, 0, o.plein ?? 0, 0];
const enCarmin = (o = {}, l = 1400, h = 966) => {
  const v = lire({ tic: 600, j2: { ...codeAzur(CORPS.length, AZUR.length) }, bilan: { S: { revenu: 15, entretien: -14, pertes: 0, echanges: -2, surplus: -1 }, P: { revenu: 5, surplus: -1, pertes: -6 } },
    j3: { objectifActe: [7, 300, 0, 100, 0, 0, 0, 7200], cellulesP: () => [1, 1, 0.1] }, s1: { budget: BUDGET(o) }, coeurs: [{ x: 52, y: 52, tresor: [o.s ?? 40, 7, 0], plafond: [15, 60, 0] }] });
  const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, l, h);
  return modeleHud({ vue: v, etat: {}, camera: c, disposition: disposition(l, h, { j2: true, u1: true, portraitU1: true }), notions: o.notions ?? ['appel', 'poussee', 'deplacerCoeur', 'retenue'], lieuEcran: ecranDuLieu(lireLieu('carmin')) });
};
test('S1-06 : une seule grandeur de P, celle du champ 49, au bandeau et au panneau Objectif ; la perte du pouls en clair', () => {
  const m = enCarmin(), E = m.bandeau.economie;
  assert.equal(E.stockP, 'P stocké 58'); assert.equal(E.pourri, '− 6 P pourris');
  assert.equal(m.bandeau.panneau.etape, 'Manque 42 P', '100 − 58');
  assert.equal(enCarmin({ pourri: 0 }).bandeau.economie.pourri, null);
  assert.equal(E.addition, 'Revenu + 15 · Entretien − 14\nPertes ± 0 · Échanges − 2');
  // en portrait aussi, chaque terme a son mot
  assert.match(enCarmin({}, 369, 905).bandeau.addition, /^Revenu \+ 15\nDépensé − 16$/);
  for (const [l, h] of [[1400, 966], [823, 707], [369, 905]]) for (const q of enCarmin({}, l, h).bandeau.acte2.puces) {
    assert.ok(q.place.x >= 0 && q.place.x + q.place.l <= l && q.place.y >= 0 && q.place.y + q.place.h <= h, `${l} × ${h} : la puce ${q.texte} à x ${q.place.x}`);
  }
});

test('S1 § 3.3 point 4 : trésor plein depuis 2 pouls, une ligne dit de le dépenser, par les gestes ouverts seulement ; un trésor au-dessus du plafond dit le Lobe', () => {
  assert.equal(enCarmin({ plein: 1 }).bandeau.economie.plein, null);
  assert.equal(enCarmin({ plein: 2 }).bandeau.economie.plein.replace(/\u00a0/g, ' '), 'Trésor plein : touche une épingle, puis [Poussée]');   // (refondu, décision 249 c, 7, T2b-19 : la phrase dit le geste, un seul ; forme d'avant : « Trésor plein : dépense-le (Poussée, Déplacer le cœur) »)
  assert.equal(enCarmin({ plein: 2, notions: ['appel'] }).bandeau.economie.plein, null);
  assert.equal(enCarmin({ s: 40 }).bandeau.economie.tresor, 'Trésor 40 / 15 S (+ Lobe)');
  assert.equal(enCarmin({ s: 12 }).bandeau.economie.tresor, 'Trésor 12 / 15 S');
});

// ---------------------------------------------------------------- § 3.3 point 10

test('S1-01, § 3.3 point 10 : au clic, « en cours » passe au cran choisi à l\'image qui suit avec « au prochain pouls » ; puis « verrouillé · 23 s » ; un refus ramène le cran', () => {
  const notions = ['cran', 'curiosite', 'garde'], soumis = [];
  const tb = (cran, verrou) => { const t = new Array(F.TB_LARGEUR).fill(0); t[F.TB_CRAN] = cran; t[F.TB_VERROU] = verrou; return { tableauBord: [t] }; };
  const ctl = creerControle({ camera: creerCamera({ largeur: 104, hauteur: 104 }), notions, soumettre: c => soumis.push(c) });
  const v = lire({ tic: 300, j2: tb(1, -1) }); ctl.trame(v); ctl.bouton('pouls');
  ctl.bouton('cran', 'cran', 2);
  assert.equal(soumis.length, 1);
  const rangee = vue => panneauPouls(vue, notions, ctl.etat().reglages, ctl.etat().verrous).rangees[0], courant = vue => rangee(vue).crans.find(c => c.courant);
  assert.deepEqual([courant(v).valeur, courant(v).etat, courant(v).effet], [2, 'en cours', 'au prochain pouls']);
  const w = lire({ tic: 370, j2: tb(2, 600) }); ctl.trame(w);
  assert.deepEqual([courant(w).valeur, courant(w).effet], [2, 'verrouillé · 23 s']);
  // refondu (contre-s1-1d.md, m2 et m3) : le verrou est à la trame, le refus vient au clic. Forme d'avant : « ctl.bouton('cran',
  // 'cran', 0) », un cran qui n'existe pas (1, 2 ou 4) — rien n'était soumis, l'essai ne prouvait rien —, puis la trame du tic 371
  // et son événement refus. Le refus de la règle, quand l'écran ne sait pas le verrou, est à gestes-s1.test.mjs (Y8).
  assert.equal(ctl.bouton('cran', 'cran', 0), false, 'un cran qui n\'existe pas');
  ctl.bouton('cran', 'cran', 4); assert.equal(soumis.length, 1);
  assert.deepEqual([ctl.etat().refus?.commande, ctl.etat().refus?.raison], [F.COMMANDES.regler, F.RAISONS.verrou]);
  assert.deepEqual([courant(w).valeur, courant(w).effet], [2, 'verrouillé · 23 s'], 'le refus garde le cran tenu');
  const x = lire({ tic: 371, j2: tb(2, 600) }); ctl.trame(x);
  assert.equal(courant(x).valeur, 2);
});

// ---------------------------------------------------------------- § 3.3 point 7

test('S1-02, § 3.3 point 7 : un glyphe permanent par site, « 7 sur 10 » puis « mûr »', () => {
  const site = (x, y, mat, etat) => { const l = new Array(16).fill(0); l[0] = 4; l[F.SG_TYPE] = 3; l[F.SG_X] = x; l[F.SG_Y] = y; l[F.SG_MATURITE] = mat; l[F.SG_ETAT] = etat; return l; };
  const r = suite({ j3: { sitesOrgane: [site(60, 52, 7, F.ETATS_SITE.germe), site(56, 52, 10, F.ETATS_SITE.mur), site(58, 52, 10, F.ETATS_SITE.actif)] } });
  assert.deepEqual(r.modele.sites.map(s => [s.x, s.y, s.mur, s.texte]), [[60, 52, false, '7 sur 10'], [56, 52, true, 'mûr']]);
});

// ---------------------------------------------------------------- § 3.4 et S1-07 les textes

test('S1 § 3.4 : les réécritures retenues', () => {
  assert.equal(T2.LIGNES_DEPLACER.horsCorps, 'Ton cœur ne peut pas aller là : aucun passage n\'y mène.');   // (décision 230 a, lot T3-1) forme d'avant : « Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. »
  assert.equal(T2.LIGNES_ISSUE.dedale.plusDeCoeur, 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.');
  // (refondu à la tâche S1-2d, décision 189 : à 6 points, il agit ; forme d'avant : « (au-delà de 6, il agit) »)
  assert.equal(T1.menaceVigilance(8), 'Le laborantin t\'observe : 8 (dès 6, il agit).');
  assert.equal(T1.OBJECTIFS_PANNEAU.tenir.but, '1. Trouve le flocon caché (la Curiosité aide).');
  // (refondu au lot S1-1f, décision 154 h ; forme d'avant : « '2. Après la lampe, tiens le flocon riche 0:30.' »)
  assert.equal(T1.OBJECTIFS_PANNEAU.tenir.condition, '2. Après la lampe, tiens le flocon riche.');
  // la Citerne : la même valeur dans la bulle et sur la carte
  const carte = T2.EFFETS_VOCATION[F.VOCATIONS_SITE.citerne], bulle = T2.BULLES_ACTE_II.citerne.texte();
  for (const t of [carte, bulle]) assert.match(t, /P perdu ÷ 2/, t);
  assert.doesNotMatch(carte + bulle, /× 4|deux fois/);
});

test('S1 § 3.4 : les étapes de La lampe se cochent', () => {
  // le flocon caché : une donnée du lieu (ecranDuLieu) ; touché une fois, il reste coché (objectifs.js, E.touche)
  const lieuEcran = ecranDuLieu(lireLieu('lampe')), sortie = {};
  assert.equal(lieuEcran.toucher, 6);
  const p = (tic, tenu) => modeleHud({ vue: lire({ tic, objectif: { id: F.OBJECTIFS.tenir, progres: 0, cible: 1000, fin: 7200, gisement: 3 }, gisements: [{ numero: 6, x: 60, y: 52, reste: 200, resteInitial: 200, tenu }] }), etat: {}, camera: creerCamera({ largeur: 104, hauteur: 104 }), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: [], lieuEcran }, sortie).bandeau.panneau;
  assert.equal(p(10, false).but, '1. Trouve le flocon caché (la Curiosité aide).');
  assert.equal(p(20, true).but, '✓ 1. Flocon caché trouvé.');
  assert.equal(p(30, false).but, '✓ 1. Flocon caché trouvé.');
  // (contre-s1-1d.md, m3, Y19) une partie neuve : le tic recule, l'étape n'est plus cochée
  assert.equal(p(5, false).but, '1. Trouve le flocon caché (la Curiosité aide).');
});

test('S1-07 : aucun mot du code dans les textes de l\'écran', () => {
  const interdits = [/Fin datée/, /lysat/i, /Voracité/, /\bU −/, /Vigilance \d+\/\d+/, /Capillaire de ton corps.*Azur/, /\bronde\b(?! \d sur 4)/];
  const textes = [];
  const prendre = (v, n = 0) => { if (typeof v === 'string') textes.push(v); else if (v && typeof v === 'object' && n < 6) for (const [cle, x] of Object.entries(v)) if (cle !== 'id' && cle !== 'lieu') prendre(x, n + 1); };
  prendre(T1.LIGNES_ACTE_I); prendre(T2.LIGNES_ACTE_II); prendre(T1.OBJECTIFS_PANNEAU); prendre(T2.LIGNES_ISSUE); prendre(T2.EFFETS_VOCATION); prendre(T2.LIGNES_DEPLACER);
  prendre(T1.feuilleTraiter({})); prendre(T1.feuilleTraiterCartes({})); prendre(T1.feuilleRivale({ u1: true })); prendre(T1.menaceVigilance(8));
  for (const [k, l] of T1.LIGNES_ACTE_I.entries()) if (typeof l.texte === 'function') textes.push(l.texte({ r80: 10, r60: 5, e2: 2, scalpel: 1800 }));
  prendre(T.tousLesTextesDeGeste()); prendre(T3.POUR_GAGNER); prendre(T3.RAISONS_FIN); prendre(T2.PANNEAU_STOCK); prendre(T2.feuilleGisement({ epuisement: 4 })); prendre(T2.feuilleGisement({ epuisement: -1 }));
  assert.ok(textes.length > 100, String(textes.length));
  for (const t of textes) for (const m of interdits) assert.doesNotMatch(t, m, t);
});

test('S1-07 : une cellule d\'une souche étrangère ne se lit pas « de ton corps »', () => {
  const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 60, cy: 52, rayon: 40 });
  const v = lire({ j2: codeAzur(CORPS.length, AZUR.length) }), ec = (x, y) => ({ x: 700 + (x + 0.5 - c.cx) * c.echelle, y: 483 + (y + 0.5 - c.cy) * c.echelle, doigt: false });
  for (const sortie of [undefined, {}]) {
    const m = l => modeleHud({ vue: v, etat: { lecture: l }, camera: c, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: [] }, sortie).lecture.lignes[0];
    assert.match(m(ec(78, 60)), /d'Azur$/); assert.match(m(ec(58, 52)), /de ton corps$/);
  }
});

test('S1 § 3.5 : la grammaire U1 dans tous les lieux, Le dédale compris', () => {
  for (const lieu of ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']) assert.equal(reglesPage({ rang: LIEUX_CAMPAGNE.indexOf(lieu) }).u1, true, lieu);
});

// ---------------------------------------------------------------- § 3.4 la carte de fin ; § 3.3 point 7, la bulle et le toucher d'un site

test('S1-02, § 3.4 : la carte de fin dit les marques gagnées dans le lieu et le profil', () => {
  const r = suite({ tic: 300, evenements: [{ type: 'marque', a1: 1, a2: 6, a3: 1 }] }, { tic: 301, evenements: [{ type: 'marque', a1: 0, a2: 14, a3: 1 }, { type: 'marque', a1: 6, a2: 18, a3: 2 }] });
  assert.deepEqual(r.modele.marques, [{ categorie: 1, fait: 6 }, { categorie: 0, fait: 14 }], 'celles d\'un autre organisme ne comptent pas');
  // (refondu à T3-3, décision 250 c : pliés sous « Ton profil », ils ont leur champ. Forme d'avant : dans `lignes`, avec le reste)
  const l = carteFinLieuModele({ rang: 2, cause: 'objectif', tic: 3000, pic: 400, marques: r.modele.marques, profil: [0.4, 0.6, 0, 0, 0, 0] }).profil;
  assert.ok(l.includes('Prédation + 1 : Morsure tenue'), l.join(' | ')); assert.ok(l.includes('Réseau + 1 : Filet tenu'), l.join(' | '));
  assert.ok(l.some(x => /^Profil : Réseau\u00a040\u00a0% · Prédation\u00a060\u00a0% · /.test(x)), l.join(' | '));
  assert.deepEqual(carteFinLieuModele({ rang: 2, cause: 'objectif', tic: 3000, pic: 400 }).profil, [], 'sans marque, rien');
});

test('S1 § 3.4 : au Dédale, la carte de fin ne dit « Plus de cœur » que si aucun autre ne bat', () => {
  const fin = (cause, coeurs) => carteFinLieuModele({ rang: LIEUX_CAMPAGNE.indexOf('dedale'), cause, tic: 3000, pic: 400, coeurs });
  const SPEC = 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.';
  for (const cause of ['plusDeCoeur', 'coeurDepartMort']) {
    assert.equal(fin(cause, 1).titre, 'Cœur de départ mort'); assert.ok(fin(cause, 1).lignes.includes(SPEC));
  }
  assert.equal(fin('plusDeCoeur', 0).titre, 'Plus de cœur');
  assert.ok(fin('plusDeCoeur', 0).lignes.includes('Ton premier cœur est mort.')); assert.ok(!fin('plusDeCoeur', 0).lignes.includes(SPEC));
});

test('S1 § 3.5 : au Dédale, le panneau Objectif d\'U1 dit le but, l\'avancement et le temps', () => {
  const v = lire({ tic: 600, j3: { objectifActe: [11, 400, 0, 120, 0, 0, 0, 7200] } });
  for (const [l, h] of [[1400, 966], [823, 707], [369, 905]]) {
    const p = modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 104, hauteur: 104 }), disposition: disposition(l, h, { j2: true, u1: true, portraitU1: true }), notions: [], lieuEcran: ecranDuLieu(lireLieu('dedale')), versSortie: { pas: 62 } }).bandeau.panneau;
    // (refondu, décision 230 e, lot T3-1 : les pas qui restent, tests/reperes-t31.test.mjs ; forme d'avant : « Fait à 40 % ») la barre reste
    assert.deepEqual([p.but, p.condition, p.etape, p.temps, p.progres].map(t => (typeof t === 'string' ? t.replaceAll('’', '\'').replaceAll('\u00a0', ' ') : t)), ['Sors ton premier cœur', 'Mène-le hors du dernier cercle de murs.', 'Encore 62 pas jusqu\'à la sortie', 'Temps restant 11:00', 400]);
  }
});

// (lot S1-1d, vu au banc des gestes, contact, graine 3) l'image disait « affamé 2/3 » au cœur et « Cœur repu » au panneau ; la
// flèche de faim d'un cœur repu ne porte déjà aucun texte (lot U1b, U1-7)
test('S1 § 3.3 point 6 : un cœur repu ne se dit pas affamé, comme sa flèche (U1-7) ; la cause d\'une mort garde sa faim', () => {
  const r = suite({ coeurs: [{ x: 52, y: 52, repu: true, faim: 2 }], s1: { echeances: [[4, 240, 420, 52, 52, 2]] } });
  assert.deepEqual(r.modele.coeurs, []);
  const deux = suite({ coeurs: [{ x: 52, y: 52, repu: true, faim: 2 }, { x: 60, y: 52, faim: 2 }], s1: { echeances: [[4, 240, 420, 52, 52, 2], [4, 240, 420, 60, 52, 2]] } });   // (refondu à la décision 181 (b) : le départ se dit à la deuxième faim ; forme d'avant : `faim: 1`)
  // (texte refondu, décision 155 h ; forme d'avant : « affamé 1/3 »)
  assert.deepEqual(deux.modele.coeurs.map(c => [c.x, c.texte]), [[60, 'Ton cœur a faim : il part dans 12 s']]);   // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur part dans 2 pouls' »
});

// ---------------------------------------------------------------- S1-03, les trois causes encore tues (11 sur 11) ; S1-06, la carte de fin

// une trame où Azur (organisme 2) est encore là, puis une où sa dernière cellule est tombée (l'événement organismeMort suit)
const azurVue = { j2: codeAzur(CORPS.length, 2), etrangers: [[80, 60, 2], [81, 60, 2]] };
test('S1-03 (écart 3 de ressenti.md) : Azur sans plus une cellule meurt à l\'écran, là où était sa dernière cellule vue, et le carnet le dit au même tic ; dévorée ou seulement cachée, rien', () => {
  const mort = [{ type: 'organismeMort', a1: 2 }], sans = j2 => ({ ...codeAzur(CORPS.length, 0), ...j2 });
  const eteinte = sans(); eteinte.souches[1][F.SO_ETAT] = 0;
  const r = suite({ tic: 300, ...azurVue }, { tic: 301, etrangers: [[80, 60, 2]], j2: codeAzur(CORPS.length, 1) }, { tic: 302, etrangers: [], j2: eteinte, evenements: mort });
  assert.deepEqual(r.modele.ruptures.map(c => [c.x, c.y, c.texte]), [[80, 60, 'Azur est morte ici']]);
  assert.deepEqual(r.annonces().map(a => a.texte), ['Azur est morte ici : elle n\'a plus une cellule.']);
  // une fois
  r.trame(lire({ tic: 303, etrangers: [], j2: eteinte })); assert.equal(r.modele.ruptures.length, 1); assert.deepEqual(r.annonces(), []);
  // à Premier contact, l'issue passe avant l'événement (153 b) : le reste de la voie, au champ 47, à 0
  const voie = suite({ tic: 300, ...azurVue }, { tic: 301, etrangers: [], j2: eteinte, voies: [0, 0, 0, 0].map((v, k) => (k === F.VO_RESTE ? 0 : v)) });
  assert.equal(voie.modele.ruptures.length, 1);
  // cachée : sa ligne reste vivante ; dévorée par le joueur : la carte et le carnet le disent déjà
  assert.equal(suite({ tic: 300, ...azurVue }, { tic: 301, etrangers: [], j2: codeAzur(CORPS.length, 40) }).modele.ruptures.length, 0);
  assert.equal(suite({ tic: 300, ...azurVue }, { tic: 301, etrangers: [], j2: eteinte, evenements: [{ type: 'devore', a1: 2, a2: 1 }, ...mort] }).modele.ruptures.length, 0);
});

test('S1-03, § 3.3 point 9 (relecture-carmin.md) : le sort d\'une rivale sur ton cœur passe au panneau Menace, avec son temps et la parade ouverte dans le lieu ; épargné, rien', () => {
  // (refondu, décision 194 f : la trame dit qu'un sort épargne par une cible négative, trame.md, champ 24. Forme d'avant : 1 pour les deux sorts, une trame que la règle n'écrit plus)
  const sort = (tic, x = 52, y = 52, cible = 1) => ({ tic, j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[3, F.GENRES_INTENTION.sort, x, y, cible, 360]] } });
  const de = (acte, tic, notions, xy = [52, 52], visee = 1) => {
    const r = creerRessenti(), cible = acte === F.ACTES_SORT.epargner ? -visee : visee, o = sort(300, ...xy, cible); o.j2.souches.push([3, 3, 54, 0, 0, -1, 1, 40, 5000, 2000]);
    r.trame(lire({ ...o, evenements: [{ type: 'sortAnnonce', a1: 3, a2: acte, a3: 360 }] }));
    const p = sort(tic, ...xy, cible); p.j2.souches.push([3, 3, 54, 0, 0, -1, 1, 40, 5000, 2000]);
    const v = lire(p); r.trame(v);
    return modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 104, hauteur: 104 }), disposition: disposition(1400, 966, { j2: true, u1: true }), notions, sorts: r.modele.sorts }).menace;
  };
  // (première écriture : lu au tic 301, « 0:06 » attendu ; les décomptes de l'écran arrondissent vers le bas, 0:06 est l'annonce)
  const m = de(F.ACTES_SORT.devorer, 300, ['appel', 'poussee', 'morsure']);
  // (refondu par la décision 159 c : la parade écrite est celle qui marche. Mesuré sur la campagne 3 du 24/12, au tic 2 483 : la Lame
  // ôte la pression au premier pas, la Morsure à aucun ; forme d'avant : « 'Dégage-le : Poussée vers lui, Morsure sur elle.' », et
  // « 'Tiens-le ou éloigne-le.' » là où le cœur se déplace)
  assert.deepEqual([m.genre, m.titre, m.ligne], ['sort', 'Carmin va dévorer ton cœur dans 0:06', 'Dégage-le : tranche à la Lame ce qui le presse.']);
  // (refondu par la tâche S1-2a2, décisions 158 e et 159 c : forme d'avant, là où Tenir et Déplacer le cœur sont ouverts, « 'Tranche ce qui
  // le presse, ou éloigne-le.' ». Mesuré, docs/v2/s1/releves/s2a2-coeur-presse.jsonl : le trésor d'un cœur pressé ne paie pas un seul pas
  // 61 fois sur 86, et la ligne ne promet que ce que la règle fait)
  // (refondu à la tâche S1-2c2, décision 169 b : affamé et pressé, il court désormais, gratuitement, 165-2 ; forme d'avant : sans « ou éloigne-le »)
  assert.equal(de(F.ACTES_SORT.devorer, 301, ['tenir', 'deplacerCoeur']).ligne, 'Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le.');
  assert.notEqual(de(F.ACTES_SORT.epargner, 301, ['morsure'])?.genre, 'sort');
  // (refondu, lot T2b-9 : la trame dit de qui est le cœur visé, trame.md, champ 24, et une partie reprise l'en croit : ton cœur en route a pu quitter la case de l'annonce, tests/restes-194.test.mjs.
  // Forme d'avant : la cible 1, la tienne, à une case où tu n'as pas de cœur, pour dire « une autre »)
  assert.notEqual(de(F.ACTES_SORT.devorer, 301, ['morsure'], [70, 40], 2)?.genre, 'sort', 'le sort du cœur d\'une autre ne te menace pas');
  assert.notEqual(de(F.ACTES_SORT.devorer, 361, ['morsure'])?.genre, 'sort', 'après l\'effet, plus rien');
  // (contre-s1-1d.md, m3, Y20) au tic même de l'effet, il est tombé ; au tic d'avant, il menace encore
  assert.equal(de(F.ACTES_SORT.devorer, 359, ['morsure'])?.genre, 'sort'); assert.notEqual(de(F.ACTES_SORT.devorer, 360, ['morsure'])?.genre, 'sort', 'au tic de l\'effet');
  // le modèle lui-même le lâche à ce tic (la Menace a sa propre garde, qui cachait l'oubli)
  const g = creerRessenti(), o = sort(300); o.j2.souches.push([3, 3, 54, 0, 0, -1, 1, 40, 5000, 2000]);
  g.trame(lire({ ...o, evenements: [{ type: 'sortAnnonce', a1: 3, a2: F.ACTES_SORT.devorer, a3: 360 }] }));
  g.trame(lire(sort(359))); assert.equal(g.modele.sorts.length, 1); g.trame(lire(sort(360))); assert.equal(g.modele.sorts.length, 0);
});

test('159 (c) : ton cœur dégagé (merciLeve, son sort retiré du champ 24), l\'alerte tombe au même tic et le carnet le dit ; le sort d\'un autre, ou encore annoncé, reste', () => {
  const t0 = (tic, sorts) => { const o = { tic, j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: sorts.map(org => [org, F.GENRES_INTENTION.sort, 52, 52, 1, 360]) } }; o.j2.souches.push([3, 3, 54, 0, 0, -1, 1, 40, 5000, 2000]); return o; };
  const annonce = org => ({ type: 'sortAnnonce', a1: org, a2: F.ACTES_SORT.devorer, a3: 360 }), leve = { type: 'merciLeve', a1: 0, a2: 1 };
  const partie = (...trames) => { const r = creerRessenti(); const dites = []; for (const o of trames) { r.trame(lire(o)); dites.push(...r.annonces().map(a => a.texte)); } return { orgs: r.modele.sorts.map(s => s.org), dites }; };
  assert.deepEqual(partie({ ...t0(300, [2]), evenements: [annonce(2)] }, { ...t0(321, []), evenements: [leve] }), { orgs: [], dites: ['Ton cœur est dégagé.'] });
  assert.deepEqual(partie({ ...t0(300, [2]), evenements: [annonce(2)] }, t0(321, [2])), { orgs: [2], dites: [] }, 'pressé, elle reste');
  assert.deepEqual(partie({ ...t0(300, [2, 3]), evenements: [annonce(2), annonce(3)] }, { ...t0(321, [3]), evenements: [leve] }).orgs, [3], 'deux rivales : l\'autre tient encore');
  // la merci du joueur sur Azur qui tombe, ou une merci sur ton cœur tombée avant l'annonce : rien à dire
  assert.deepEqual(partie({ ...t0(300, [2]), evenements: [annonce(2)] }, { ...t0(321, [2]), evenements: [{ type: 'merciLeve', a1: 0, a2: 2 }] }).orgs, [2]);
  assert.deepEqual(partie(t0(300, []), { ...t0(321, []), evenements: [leve] }).dites, []);
  // Azur meurt avant son sort : l'alerte tombe avec elle, et rien ne dit « dégagé » (sa mort se dit déjà)
  const mort = partie({ ...t0(300, [2, 3]), evenements: [annonce(2), annonce(3)] }, { ...t0(321, [3]), evenements: [{ type: 'merciLeve', a1: -1, a2: 2 }, { type: 'organismeMort', a1: 2, a2: 0 }] });
  assert.deepEqual(mort.orgs, [3], 'le sort d\'une rivale morte ne menace plus');
  assert.ok(!mort.dites.includes('Ton cœur est dégagé.'), mort.dites.join(' | '));
  assert.deepEqual(relever('Ton cœur est dégagé.'), []);
});

test('S1-06 : la carte de fin de Carmin dit le P stocké, la valeur du champ 49 que montrait le bandeau ; un lieu sans P n\'a pas la ligne', () => {
  const fin = o => carteFinLieuModele({ rang: LIEUX_CAMPAGNE.indexOf('carmin'), cause: 'stockInsuffisant', tic: 7200, pic: 400, ...o }).lignes;
  assert.ok(fin({ stockP: 58.4 }).includes('P stocké 58 sur 75 à la fin.'),   // (décision 267 b, lot T3-6 ; avant, « sur 90 », et « sur 100 » avant 263)
    fin({ stockP: 58.4 }).join(' | '));
  assert.ok(!fin({}).some(l => /P stocké/.test(l)));
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /ecranJ2\.fin\(\{ \.\.\.carte, .*stockP: /, 'la page la passe à la carte');
});

// (vu à la sonde ecran-s1, Premier contact, graines 2, 4 et 5 ; constat 1 de lot-s1-1c.md) un corps se sépare sans qu'une cellule
// meure : une cellule d'une rivale ferme un pas en diagonale. `delie` part sans `rupture`
test('S1-03 : une part déliée sans rupture sous 10 tics dit « Passage fermé », et par quoi (208 b, 5 ; forme d\'avant : « ici »), au bord de la part séparée ; après une rupture, sa croix suffit', () => {
  const loin = [...segment(68, 53, 74, 53)], corps = [...CORPS, [67, 52], ...loin], delie = [{ type: 'delie', a1: 1, a2: 0, a3: loin.length }];
  // (68, 53) touche (67, 52) par un coin ; la cellule d'Azur en (68, 52) ferme ce pas (la fabrique : une diagonale au coin étranger)
  const o = { corps, etrangers: [[68, 52, 2]] };
  const r = suite({ tic: 300, ...o }, { tic: 301, ...o, evenements: delie });
  assert.deepEqual(r.modele.ruptures.map(c => c.texte), ['Passage fermé par Azur']);
  assert.ok(Math.abs(r.modele.ruptures[0].x - 68) <= 1 && Math.abs(r.modele.ruptures[0].y - 53) <= 1, JSON.stringify(r.modele.ruptures));
  assert.deepEqual(r.annonces().map(a => a.texte), ['Passage fermé par Azur : une part de ton corps n\'est plus reliée à ton cœur.']);
  const s = suite({ tic: 300, ...o, evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 67, a3: 4 }] }, { tic: 310, ...o, evenements: delie });
  assert.deepEqual(s.modele.ruptures.map(c => c.texte), ['Rompu ici : scalpel']);
});

test('S1-06 : une perte de P sous 0,5 se dit aussi (« moins de 1 P pourri ») ; une perte nulle, non', () => {
  assert.equal(enCarmin({ pourri: 0.3 }).bandeau.economie.pourri, 'moins de 1 P pourri');
  assert.equal(enCarmin({ pourri: 0.6 }).bandeau.economie.pourri, '− 1 P pourri');
  assert.equal(enCarmin({ pourri: 0 }).bandeau.economie.pourri, null);
});

test('S1-06 : 99,7 P ne se lit ni « 100 » ni « Stock tenu » : le bandeau et le panneau arrondissent vers le bas, comme l\'examen', () => {
  const m = enCarmin({ p: 99.7 });
  assert.equal(m.bandeau.economie.stockP, 'P stocké 99'); assert.equal(m.bandeau.panneau.etape, 'Manque 1 P');
  assert.equal(enCarmin({ p: 100 }).bandeau.panneau.etape, 'Jugé dans 7:00');   // (décision 267 d, lot T3-6 : atteint avant l'heure, il ne gagne pas encore ; 276 c, le reste jusqu'à la dernière minute, au tic 600 pour 4 800, et non plus « Jugé dès 4:00 ». Forme d'avant : « Stock tenu »)
});

// (vu à verifier-ecran --fenetre, La lampe, 369 × 905 : « Observé : 8, agit dès 7 », 57 px de haut pour 40) la case de la Menace en
// portrait tient deux lignes de dix signes
test('S1 § 3.5 : la Vigilance en portrait tient en deux lignes de dix signes', () => {
  const lignes = t => t.split(' ').reduce((l, mot) => { const d = l[l.length - 1]; if (d !== undefined && `${d} ${mot}`.length <= 10) l[l.length - 1] = `${d} ${mot}`; else l.push(mot); return l; }, []);
  for (const v of [0, 8, 12]) { const l = lignes(T1.vigilanceCourte(v)); assert.ok(l.length <= 2 && l.every(x => x.length <= 10), l.join(' / ')); }
});

// (vu aux captures de verifier-ecran --fenetre, Carmin, 369 × 905) le portrait montrait « 0 P », le trésor, et jamais le P stocké
test('S1-06 : en portrait aussi, le P stocké et la perte du pouls, sous les étages, sans couvrir ni puce, ni icône, ni panneau ; le trésor de P s\'y tait', () => {
  const m = enCarmin({}, 369, 905), a = m.bandeau.acte2, s = a.stock, d = disposition(369, 905, { j2: true, u1: true, portraitU1: true });
  assert.deepEqual([s.texte, s.pourri], ['P stocké 58', '− 6 P pourris']);
  assert.deepEqual(a.jauges.map(j => j.lettre), ['S']);
  const q = s.place, coupe = r => q.x < r.x + r.l && q.x + q.l > r.x && q.y < r.y + r.h && q.y + q.h > r.y;
  assert.ok(q.x >= 0 && q.x + q.l <= 369 && q.l >= 200, JSON.stringify(q));
  for (const r of [d.places.objectif, d.places.menace, d.places.tresor, a.icones.place, ...a.puces.map(p => p.place)]) assert.ok(!coupe(r), JSON.stringify([q, r]));
  assert.equal(enCarmin().bandeau.acte2.stock, null, 'en paysage, le panneau Économie le dit');
  const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true } }); hud.disposer(369, 905, { u1: true, portraitU1: true }); hud.image(m);
  assert.equal(role(hud.racine, 'stock-portrait').textContent, 'P stocké 58− 6 P pourris');
});

test('S1 § 3.5 : la ligne du carnet ne couvre ni une épingle, ni une croix : elle monte, sans bouger ensuite tant qu\'elle ne couvre rien ; sans rien dessous, elle garde sa place', () => {
  for (const [l, h] of [[1400, 966], [823, 707], [369, 905]]) {
    const d = disposition(l, h, { j2: true, u1: true, portraitU1: true }), p = d.places.carnet, c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
    redimensionner(c, l, h); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
    // la cellule sous le milieu de la ligne
    const x = Math.floor(c.cx + (p.x + p.l / 2 - c.largeurEcran / 2) / c.echelle), y = Math.floor(c.cy + (p.y + p.h / 2 - c.hauteurEcran / 2) / c.echelle);
    const v = lire({ epingles: [{ numero: 3, x, y, t0: 100 }] }), vide = lire({ epingles: [] }), ligne = { id: 'a' }, q = {}, e = versEcran(c, x + 0.5, y + 0.5);
    placeLigneLibre(d, vide, c, [], null, ligne, q); assert.deepEqual([q.x, q.y, q.l, q.h], [p.x, p.y, p.l, p.h], `${l}`);
    const couvre = r => e.x > r.x && e.x < r.x + r.l && e.y > r.y && e.y < r.y + r.h;
    assert.ok(couvre(p), 'l\'épingle est sous la place d\'avant');
    placeLigneLibre(d, v, c, [], null, ligne, q); assert.ok(!couvre(q) && q.y < p.y && q.y >= 0, `${l} × ${h} : ${JSON.stringify(q)}`);
    const y1 = q.y; placeLigneLibre(d, vide, c, [], null, ligne, q); assert.equal(q.y, y1, 'elle ne redescend pas sous la même ligne');
    placeLigneLibre(d, vide, c, [], null, { id: 'b' }, q); assert.equal(q.y, p.y, 'une autre ligne reprend la place');
    placeLigneLibre(d, vide, c, [{ x, y }], null, { id: 'c' }, q); assert.ok(!couvre(q), 'une croix aussi');
  }
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /placeLigneLibre\(/, 'la page l\'appelle');
});

test('S1-02 : deux sites presque au même endroit (Le dédale, 1400) : deux glyphes, une seule étiquette, celle du plus mûr', () => {
  const site = (x, y, mat, etat) => { const l = new Array(16).fill(0); l[0] = 4; l[F.SG_TYPE] = 3; l[F.SG_X] = x; l[F.SG_Y] = y; l[F.SG_MATURITE] = mat; l[F.SG_ETAT] = etat; return l; };
  const r = suite({ j3: { sitesOrgane: [site(60, 52, 0, F.ETATS_SITE.germe), site(61, 53, 10, F.ETATS_SITE.mur), site(50, 52, 4, F.ETATS_SITE.germe)] } });
  assert.deepEqual(r.modele.sites.map(s => [s.x, s.texte]), [[60, null], [61, 'mûr'], [50, '4 sur 10']]);
});

test('S1-03, événement 5 : un flocon tenu par plus de cellules qu\'il n\'en faut se lit « 8 sur 8 », jamais « 10 sur 8 »', () => {
  assert.equal(suite({ s1: { ordres: [ordre({ o: 1, servie: 1, tenues: 10, seuil: 8 }), ordre()] } }).modele.services[0].texte, '1 · 8 cellules sur 8');
});

// ---------------------------------------------------------------- corrections après la contre-épreuve (contre-s1-1d.md, m3)

test('contre-s1-1d m3 (Y9 à Y12) : le relais, l\'épingle usée, la rupture et la séparation d\'une rivale ne disent rien au joueur', () => {
  const loin = [...segment(68, 53, 74, 53)], corps = [...CORPS, [67, 52], ...loin], etrangers = [[68, 52, 2]];
  const deux = [{ x: 60, y: 52 }, { x: 45, y: 52 }];
  // org : l'organisme de l'événement ; chaque cas dit une ligne et pose une marque pour le joueur (témoin), rien pour une rivale
  const cas = {
    relais: org => [{ coeurs: deux }, { coeurs: [deux[1]], evenements: [{ type: 'coeurSuccede', a1: 0, a2: 52 * L + 45, a3: org }] }],
    usure: org => [{}, { epingles: [EPINGLES[0]], evenements: [{ type: 'epingleUsee', a1: 5, a2: org, a3: 40 * L + 40 }] }],
    rupture: org => [{}, { ...rompuEn(60), evenements: [{ type: 'rupture', a1: org, a2: 52 * L + 60, a3: 1 }] }],
    separation: org => [{ corps, etrangers }, { corps, etrangers, evenements: [{ type: 'delie', a1: org, a2: 0, a3: loin.length }] }],
  };
  for (const [nom, trames] of Object.entries(cas)) for (const org of [1, 2, 3]) {
    const [a, b] = trames(org), r = suite({ tic: 300, ...a }, { tic: 301, ...b }), marques = r.modele.ruptures.length + r.modele.usees.length;
    assert.deepEqual([r.annonces().length, marques], org === 1 ? [1, 1] : [0, 0], `${nom}, organisme ${org} : ${JSON.stringify(r.annonces())}`);
  }
});

test('contre-s1-1d m3 (Y4 à Y6) : une partie neuve, le tic recule : ni croix, ni marque, ni silence de la partie d\'avant', () => {
  const rompre = { type: 'rupture', a1: 1, a2: 52 * L + 60, a3: 1 };
  const r = suite({ tic: 300, ...rompuEn(60), evenements: [rompre, { type: 'marque', a1: 1, a2: 6, a3: 1 }] });
  assert.deepEqual([r.modele.ruptures.length, r.modele.marques.length, r.annonces().length], [1, 1, 1], 'témoin');
  r.trame(lire({ tic: 10 }));
  assert.deepEqual([r.modele.ruptures.length, r.modele.marques.length], [0, 0]);
  // la même cause, moins de 30 s après la ligne de l'autre partie : elle a sa ligne ici aussi
  const s = suite({ tic: 300, ...rompuEn(60), evenements: [rompre] }); s.trame(lire({ tic: 290, ...rompuEn(60), evenements: [rompre] }));
  assert.equal(s.annonces().length, 1); assert.equal(s.modele.ruptures.length, 1);
});

test('contre-s1-1d m3 (Y16) : la page dit au carnet ce que la trame lue vient de faire naître, au même tic, non celle d\'avant', () => {
  const r = creerRessenti(), dites = [], carnet = { annoncer: (a, t) => dites.push([a.texte, t]) };
  direRessenti(r, lire({ tic: 300 }), carnet, 30); assert.deepEqual(dites, []);
  direRessenti(r, lire({ tic: 301, ...rompuEn(60), evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 60, a3: 1 }] }), carnet, 30.1);
  assert.deepEqual(dites, [['Rompu ici : capillaire trop fin. Ce qui est au-delà n\'est plus relié à ton cœur. Pose un Appel dessus : ton corps le recoud.', 30.1]]);
  direRessenti(r, lire({ tic: 302 }), carnet, 30.2); assert.equal(dites.length, 1, 'une fois');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /direRessenti\(ressenti, vue, carnet, temps\);/);
});
