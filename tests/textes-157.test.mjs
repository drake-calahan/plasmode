// Décision 157 (k, l) du J3, défauts N9, N11 et N14 du second joueur neuf (docs/v2/s1/neuf-s1-1-b.md) : un texte dit de quoi il
// parle. « Coupé : relie-le en 1:30 » se lisait comme un état, « 2 sur 8 » ne disait pas quoi, « dans 5 s » non plus, le trou avait
// deux tailles à la même image, l'épingle mise d'abord était « en attente » et la feuille en nommait une autre, un flocon épuisé
// n'avait pas un mot, et la Lame refusée se rangeait sans le dire : le trait suivant posait un Appel.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerLecteur, OR_LARGEUR } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import * as T from '../src/interface/textes/ressenti.js';
import * as A1 from '../src/interface/textes/acte1.js';
import { feuilleDe, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { scene, couchesJ2 } from '../src/interface/lentilles.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = segment(72, 60, 84, 60).map(([x, y]) => [x, y, 2]);
const EPINGLES = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 30, y: 60, t0: 160 }];
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, seuil = 1 } = {}) => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = o; l[1] = dabord; l[2] = servie; l[3] = tenues; l[4] = 0; l[5] = 0; l[6] = 0; l[15] = seuil; return l; };
const lire = (o = {}) => creerLecteur().lire(trameEveil({ tic: 300, corps: CORPS, etrangers: AZUR, epingles: EPINGLES, ...o }));
const conforme = (t, ou) => { const m = relever(t); assert.deepEqual(m, [], `${ou} : ${decrireManques(t, m)}`); };
const services = o => { const r = creerRessenti(); r.trame(lire(o)); return r.modele.services.map(s => s.texte); };
const NOTIONS = { notions: ['appel', 'poussee', 'priorite', 'tenir'] };
const pourquoi = (o, numero) => feuilleDe(lire(o), { genre: 'epingle', numero }, NOTIONS).pourquoi.join('\n');

test('157 (k), N14 : au Détour, la condition se lit comme un cas, pas comme un état', () => {
  const { condition } = A1.OBJECTIFS_PANNEAU.relie;
  assert.equal(condition, 'Coupé ? Relie-le en 1:30.');
  assert.ok(condition.length <= 29, 'une ligne à 1400 × 966'); conforme(condition, 'panneau du Détour');
});

// (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s », « Coupe d'Azur dans 3 s »
test('157 (k), N14 : « 2 cellules sur 8 », « Azur te mord dans 5 s », et le trou n\'a qu\'une taille, celle de l\'étiquette', () => {
  assert.equal(T.serviceTenues(2, 8), '2 cellules sur 8'); assert.equal(T.serviceTenues(1, 8), '1 cellule sur 8');
  assert.equal(T.trouReste(4), 'il reste un trou de 4 cellules');
  assert.equal(T.ligneTrou(8), 'Ton bras est arrivé, mais il reste un trou devant lui. Pose un Appel au milieu du trou.');
  assert.equal(T.ligneTrou(1), 'Ton bras est arrivé, mais il reste un trou devant lui. Pose un Appel dans ce trou.');
  assert.doesNotMatch(T.ligneTrou(8), /\d/, 'le carnet reste 12 s, le trou se comble pendant ce temps');
  const G = F.GENRES_INTENTION;
  assert.equal(A1.epingleDans(G.morsure, 2, 50), 'Azur te mord dans 5 s');
  // à la toile, le nom de celle qui mord : la souche de l'organisme, pas Azur par défaut
  const d = disposition(823, 707, { j2: true }), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, 823, 707, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 20 });
  const mord = souche => couchesJ2(lire({ j2: { souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, souche, 54, 0, 0, 0, 1, AZUR.length, 5000, 2000]], intentionsAutres: [[2, G.morsure, 66, 52, 1, 350]] } }), { lentille: 0 }, c, { solidite: 1 }).epinglesRivales.map(e => e.texte);
  assert.deepEqual([mord(2), mord(3)], [['Azur te mord dans 5 s'], ['Carmin te mord dans 5 s']], '(T2b-16, décision 244) forme d\'avant : « Morsure de Carmin dans 5 s », qui se lisait dans les deux sens');
  assert.equal(A1.epingleDans(G.coupeEtrangere, 2, 41), 'Azur te coupe dans 5 s');
  for (const t of [T.serviceTenues(2, 8), T.ligneTrou(8), A1.epingleDans(G.morsure, 2, 50)]) conforme(t, t);
});

test('157 (l), N11 : une épingle a une seule vérité ; « d\'abord » le dit sur la carte et sur la feuille, servie ou non', () => {
  const deux = (a, b) => ({ s1: { ordres: [ordre(a), ordre(b)] } });
  // le joueur met la seconde d'abord ; la première est encore celle que le corps sert
  assert.deepEqual(services(deux({ servie: 4 }, { dabord: 1 })), ['1', '2 · d\'abord']);
  assert.match(pourquoi(deux({ servie: 4 }, { dabord: 1 }), 5), /Cette épingle passe d'abord, mais rien ne pousse encore vers elle\./);
  assert.doesNotMatch(pourquoi(deux({ servie: 4 }, { dabord: 1 }), 5), /l'épingle 1 passe d'abord/);
  // une autre attend : la feuille nomme celle qui porte « d'abord », même si le corps ne la sert pas encore
  assert.match(pourquoi(deux({}, { dabord: 1 }), 3), /Rien ne pousse vers l'épingle 1 : l'épingle 2 passe d'abord\./);
  assert.match(pourquoi(deux({}, { servie: 3 }), 3), /Rien ne pousse vers l'épingle 1 : l'épingle 2 passe d'abord\./);
});

test('157 (l) : les numéros que disent les feuilles sont sur la carte dès qu\'une épingle attend, et seulement là', () => {
  const deux = (a, b) => ({ s1: { ordres: [ordre(a), ordre(b)] } });
  assert.deepEqual(services(deux({ servie: 4 }, {})), ['1', '2 · en attente']);
  assert.deepEqual(services(deux({ servie: 4, o: 1, tenues: 5, seuil: 8 }, {})), ['1 · 5 cellules sur 8', '2 · en attente']);
  assert.deepEqual(services(deux({ servie: 4 }, { servie: 2 })), [null, null], 'servies toutes les deux : aucun numéro');
  assert.deepEqual(services({ epingles: [EPINGLES[0]], s1: { ordres: [ordre()] } }), ['en attente'], 'seule : aucun numéro');
});

test('157 (k), N14 : un flocon épuisé porte le mot « vide » dans son cercle ; sous une épingle, non', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const de = (reste, epingles = []) => scene(lire({ gisements: [{ numero: 1, x: 60, y: 52, reste, resteInitial: 300 }], epingles }), {}, camera).flocons[0];
  assert.deepEqual([de(0).vide, de(0).mot], [true, 'vide']); assert.equal(de(120).mot, null);
  assert.equal(de(0, [{ numero: 3, x: 60, y: 52, t0: 100 }]).mot, null);
});

test('157 (k), N9 : une Lame refusée pour sa place reste armée, le dit, et le trait suivant coupe au lieu de poser un Appel', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const d = lireLieu('contact'), soumis = [], lances = [];
  const ctl = creerControle({ camera, notions: [...d.notions, ...d.aides], actes: d.actes, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  ctl.trame(lire({ epingles: [] }));
  let t = 1000;
  const p = (phase, [x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5); ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 30; ctl.image(t, 0.03); };
  const tracer = (a, b) => { p('bas', a); p('bouge', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); p('bouge', b); p('haut', b); };
  ctl.bouton('lame'); assert.equal(ctl.etat().lame, true);
  tracer([20, 20], [26, 20]);   // dans le vide
  assert.deepEqual([ctl.etat().lame, ctl.etat().refus?.raison, lances.length, soumis.length], [true, F.RAISONS.invalide, 0, 0]);
  tracer([78, 57], [78, 63]);   // Azur, hors de portée
  assert.deepEqual([ctl.etat().lame, ctl.etat().refus?.raison, lances.length, soumis.length], [true, F.RAISONS.horsTerritoire, 0, 0]);
  tracer([60, 49], [60, 55]);   // ton bras : elle coupe, et se range
  assert.equal(ctl.etat().lame, false); assert.deepEqual([lances.length, lances[0]?.type, soumis.length], [1, 'couper', 0]);
  for (const r of [F.RAISONS.invalide, F.RAISONS.horsTerritoire]) { const m = T.texteCoupeRefusee(r, true); assert.match(m, /La Lame reste armée/); conforme(m, m); assert.doesNotMatch(T.texteCoupeRefusee(r, false), /Lame/); }   // (160 b : dit quand elle l'est, seulement)
  assert.match(T.texteRefus(F.COMMANDES.couper, F.RAISONS.horsTerritoire), /à 2 cellules de ton corps/);
});
