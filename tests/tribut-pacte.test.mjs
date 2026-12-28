// J3-29 Tribut et Pacte (cahier du J3, partie 2 § 3.4 et § 3.5 ; lot R7). Cinq points au cahier, seuil 5 sur 5, une graine :
//   1. Tribut : Humeur + floor(v_k1·x/20), plafond +3 par ronde partagé avec le Troc, refus sur débordement, refus « trésor
//      insuffisant » (raison 32) si x dépasse le trésor de k1 du cœur qui traite (reprise M2) ;
//   2. Pacte refusé à Humeur +4, accepté à +5, pour 9 000 tics ;
//   3. sous Pacte, aucun candidat Morsure ni coupe de la rivale, aucun Appel de gisement sur un gisement du joueur, et aucune
//      perte de contact entre les deux (somme des pertes de contact de la paire : 0 sur 1 800 tics de contact forcé) ;
//   4. une Morsure du joueur rompt le Pacte : Humeur −6, seuil du Front commun −0,10 pendant 9 000 tics, `pacteRompu`
//      publié ;
//   5. matière exacte pendant le Tribut.
// Et la trame du lot (partie 2 § 5.4 à § 5.6) : événements tribut (44), pacte (45), pacteRompu (46) au champ 17, champ 39
// colonne 1 (fin du Pacte), champ 23 bit 5 (sous Pacte), raison 28 « pacte en cours », causes d'Humeur tribut et
// pacteRompu.
// Montage : tests/aides/troc.mjs (sceneLichen, lumière 0, la rivale est l'organisme 2), avec les notions tribut (une aide
// du lieu, comptée parmi les notions du monde) et pacte ; les commandes passent par l'exécuteur `traiter` (commandes.js),
// hors du tic. Le point 3 (candidats) se joue sur la scène « entre deux » de tests/front-commun.test.mjs (joueur, Carmin et
// Azur en colonnes voisines), avec deux gisements.
// Lectures du lot R7 (Choix portés au directeur, docs/v2/j3/lot-r7.md) :
// - « contact forcé » (point 3) : sceneLichen à lumière 1 (le Lichen vit de sa lumière), le trésor du joueur épinglé à
//   [50 S, 60,5 P] avant chaque tic, et l'option morsure de la scène contact (etatJ2.morsure = 1 : toute cellule au contact
//   mord) posée aux deux ; la partie se joue jusqu'à 1 800 tics où les deux corps se touchent (une cellule de contact) ;
//   le témoin sans Pacte, sur la même durée, perd ;
// - « les pertes de contact de la paire » : etatJ2.contact (cédé, reçu, au sol, cellules mortes, brûlé par la demande) des
//   deux organismes, seuls dans la scène ;
// - le Tribut n'a pas de condition d'Humeur ; l'ordre de ses refus : pas de contact, trésor insuffisant, Troc refusé ;
//   celui du Pacte : pas de contact, pacte en cours, Humeur insuffisante.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, empreinteMonde, retirer, soumettre } from '../src/logique/monde.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { marquerRivale } from '../src/logique/rivales/carmin.js';
import { poserGisement } from '../src/logique/sol.js';
import { poserMorsure, TYPE_MORSURE } from '../src/logique/intention.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { trocRendu, ecrireRelations, celluleContact } from '../src/logique/troc.js';
import { sousPacte } from '../src/logique/rivales/lichen.js';
import { candidatsRivale, listeCandidats } from '../src/logique/rivales/rivale.js';
import { seuilFrontCommun } from '../src/logique/rivales/front-commun.js';
import { RAISONS } from '../src/logique/commandes.js';
import * as F from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sceneTroc, poserTresor, poserSatisfaction, valeurAttendue, executer, refusDe, troc, TAILLES, NOTIONS_TROC } from './aides/troc.mjs';

const NOTIONS_R7 = Object.freeze([...NOTIONS_TROC, 'tribut', 'pacte']);
const G = F.GENRES_INTENTION;
const scene = (o = {}) => sceneTroc({ notions: NOTIONS_R7, ...o });
const tribut = (k1, x) => ({ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1, x });
const pacte = (cible = 2) => ({ type: 'traiter', org: 1, cible, acte: 'pacte' });
const sansContact = ({ monde }) => { const i = 15 * monde.L + 46; assert.equal(monde.proprio[i], 1); retirer(monde, i); };
const relations = monde => { const rel = new Int32Array(F.RL_LARGEUR * F.RL_LIGNES); ecrireRelations(monde, rel); return rel; };

// signe le Pacte du joueur avec la rivale 2 de la scène, Humeur posée à h ; rend les événements
function signer(s, h = 5) { s.lichen.humeur[0] = h; return executer(s.monde, pacte()); }

test('J3-29 (1) : Tribut — Humeur + floor(v_k1·x/20) (v lu avant le don), sous le plafond de +3 ; refus « Troc refusé » sur débordement, état inchangé (grille)', () => {
  const s = scene(), { monde, joueur, lichen } = s;
  const pR = [plafondCoeur(monde, lichen, 0, 0), plafondCoeur(monde, lichen, 1, 0)];
  let passes = 0, debords = 0;
  const vus = new Set();
  for (const k1 of [0, 1]) for (const x of TAILLES) for (let a = 0; a <= 12; a++) for (const sat of [0.3, 0.7]) {
    const t = [0, 0]; t[k1] = a * pR[k1] / 10;
    poserTresor(lichen, 0, t); poserSatisfaction(monde, lichen, k1, sat);
    const tj = [0, 0]; tj[k1] = x; poserTresor(joueur, 0, tj);
    lichen.humeur[0] = 0; lichen.etatJ2.donsRonde = 0;
    const v = valeurAttendue(monde, lichen, k1), attendu = Math.min(3, Math.floor(v * x / 20));
    const avant = empreinteMonde(monde), evs = executer(monde, tribut(k1, x)), r = refusDe(evs);
    if (t[k1] + x > pR[k1]) {
      assert.ok(r !== null, `k1 ${k1} x ${x} trésor ${t[k1]} : débordement refusé`);
      assert.equal(r.raison, 'Troc refusé'); assert.equal(r.code, 22);
      assert.equal(empreinteMonde(monde), avant, 'refus : état inchangé');
      debords++;
      continue;
    }
    assert.equal(r, null, `k1 ${k1} x ${x} trésor ${t[k1]} : le Tribut passe`);
    assert.equal(lichen.humeur[0], attendu, `k1 ${k1} x ${x} v ${v} : Humeur + min(3 ; floor(${v}·${x}/20))`);
    assert.equal(lichen.etatJ2.donsRonde, attendu, 'donsRonde');
    const e = evs.find(ev => ev.type === 'tribut');
    assert.ok(e !== undefined, 'tribut publié');
    assert.deepEqual([e.org, e.rivale, e.k1, e.x, e.humeur], [1, 2, k1, x, attendu]);
    const h = evs.find(ev => ev.type === 'humeur');
    if (attendu > 0) assert.equal(h.cause, 'tribut'); else assert.equal(h, undefined);
    assert.ok(Math.abs(lichen.etat.coeurs[0].tresor[k1] - (t[k1] + x)) < 1e-9 && Math.abs(joueur.etat.coeurs[0].tresor[k1]) < 1e-9, 'x passe de trésor à trésor ; à x égal au trésor, il laisse 0');
    vus.add(v); passes++;
  }
  assert.deepEqual([...vus].sort(), [0, 1, 2], 'v = 0, 1 et 2 vus');
  assert.ok(passes > 0 && debords > 0, `des Tributs (${passes}) et des débordements (${debords})`);
});

test('J3-29 (1) suite : le plafond de +3 par ronde est partagé avec le Troc ; au-delà, le don se fait sans Humeur ; une ronde neuve le rouvre', () => {
  const { monde, joueur, lichen } = scene();
  // v(P) = 2 chez la rivale (P à 0, satisfaction 0,3), v(S) = 0 (S au-dessus de 80 %) : un Tribut de 20 P vaut +2
  const preparer = () => { poserTresor(lichen, 0, [110, 0]); poserTresor(joueur, 0, [0, 45]); poserSatisfaction(monde, lichen, 1, 0.3); };
  for (let t = 0; t < 10; t++) avancer(monde);
  lichen.humeur[0] = 0; lichen.etatJ2.donsRonde = 0;
  const donner = x => { preparer(); const h = lichen.humeur[0]; assert.equal(refusDe(executer(monde, tribut(1, x))), null); return lichen.humeur[0] - h; };
  assert.equal(donner(20), 2, 'premier Tribut de 20 P : +2');
  // un Troc de 40 P dans la même ronde (net 80, floor 4) : +1 seulement, le reste du plafond commun
  preparer();
  const y = trocRendu(monde, 2, 1, 40, 0), h1 = lichen.humeur[0];
  assert.equal(refusDe(executer(monde, troc(1, 40, 0, y))), null);
  assert.equal(lichen.humeur[0] - h1, 1, 'Troc après un Tribut de +2 : +1 (plafond commun)');
  // au-delà du plafond : le Tribut passe, le trésor bouge, l'Humeur non
  const p0 = lichen.etat.coeurs[0].tresor[1];
  preparer(); lichen.etat.coeurs[0].tresor[1] = p0;
  const evs = executer(monde, tribut(1, 20));
  assert.equal(refusDe(evs), null, 'au-delà du plafond, le Tribut passe');
  assert.equal(evs.find(e => e.type === 'tribut').humeur, 0);
  assert.ok(Math.abs(lichen.etat.coeurs[0].tresor[1] - (p0 + 20)) < 1e-9, 'le don se fait');
  assert.equal(lichen.etatJ2.donsRonde, 3);
  // dans l'autre sens : un Troc de +3 ferme le plafond au Tribut
  const b = scene();
  for (let t = 0; t < 10; t++) avancer(b.monde);
  b.lichen.humeur[0] = 0; b.lichen.etatJ2.donsRonde = 0;
  poserTresor(b.lichen, 0, [110, 0]); poserTresor(b.joueur, 0, [0, 45]); poserSatisfaction(b.monde, b.lichen, 1, 0.3);
  assert.equal(refusDe(executer(b.monde, troc(1, 40, 0, trocRendu(b.monde, 2, 1, 40, 0)))), null);
  assert.equal(b.lichen.humeur[0], 3);
  poserTresor(b.lichen, 0, [110, 0]); poserTresor(b.joueur, 0, [0, 45]); poserSatisfaction(b.monde, b.lichen, 1, 0.3);
  assert.equal(refusDe(executer(b.monde, tribut(1, 20))), null);
  assert.equal(b.lichen.humeur[0], 3, 'Tribut après un Troc de +3 : +0');
  // la fin de ronde (tic 1 799, l'observateur remet donsRonde à 0) : un Tribut de 20 P vaut de nouveau +2
  monde.tic = 1799;
  avancer(monde);
  assert.equal(lichen.etatJ2.donsRonde, 0, 'donsRonde remis à 0 en fin de ronde');
  const h2 = lichen.humeur[0];
  preparer();
  assert.equal(refusDe(executer(monde, tribut(1, 20))), null);
  assert.equal(lichen.humeur[0] - h2, 2, 'ronde neuve : +2');
});

test('J3-29 (1) suite : « trésor insuffisant » (32) si x dépasse le trésor de k1 du cœur qui traite, état inchangé ; l\'ordre des refus du Tribut', () => {
  const cas = (prep, notions = NOTIONS_R7, c = tribut(1, 20)) => {
    const s = scene({ notions }); poserTresor(s.lichen, 0, [0, 0]); poserTresor(s.joueur, 0, [0, 20]);
    prep(s);
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, c));
    if (r !== null) assert.equal(empreinteMonde(s.monde), avant, 'refus : état inchangé');
    return r;
  };
  for (const [p, x] of [[19.99, 20], [10, 80], [0, 40]]) {
    const r = cas(s => { s.joueur.etat.coeurs[0].tresor[1] = p; }, NOTIONS_R7, tribut(1, x));
    assert.ok(r !== null, `${p} P pour x = ${x}`); assert.equal(r.raison, 'trésor insuffisant'); assert.equal(r.code, 32);
  }
  assert.equal(cas(() => {}), null, 'témoin : 20 P pour x = 20, le Tribut passe');
  // ordre : pas de contact, trésor insuffisant, Troc refusé (chaque paire voisine, les deux refus vrais à la fois)
  const insuffisant = s => { s.joueur.etat.coeurs[0].tresor[1] = 10; };
  const deborde = s => { s.lichen.etat.coeurs[0].tresor[1] = plafondCoeur(s.monde, s.lichen, 1, 0) - 10; };
  assert.equal(cas(s => { sansContact(s); insuffisant(s); }).raison, 'pas de contact');
  assert.equal(cas(s => { insuffisant(s); deborde(s); }).raison, 'trésor insuffisant');
  assert.equal(cas(deborde).raison, 'Troc refusé');
  // pas de condition d'Humeur (le § 3.4 n'en nomme pas) : à Humeur −3, le Tribut passe
  assert.equal(cas(s => { s.lichen.humeur[0] = -3; }), null, 'Humeur −3 : le Tribut passe');
  // notion fermée (la scène sans tribut) ; arguments hors du domaine : « invalide » ; une cible qui n'est pas une rivale
  assert.equal(cas(() => {}, NOTIONS_TROC).raison, 'notion fermée');
  assert.equal(cas(() => {}, NOTIONS_R7, tribut(1, 30)).raison, 'invalide');
  assert.equal(cas(() => {}, NOTIONS_R7, tribut(2, 20)).raison, 'invalide');
  assert.equal(cas(() => {}, NOTIONS_R7, { ...tribut(1, 20), cible: 1 }).raison, 'cible invalide');
  assert.equal(cas(() => {}, NOTIONS_R7, { ...tribut(1, 20), org: 2 }).raison, 'invalide', 'un geste du joueur');
});

test('J3-29 (2) : Pacte refusé à Humeur +4 (« Humeur insuffisante », état inchangé), accepté à +5, pour 9 000 tics ; fin remise à −1 à la fin du pouls', () => {
  const s = scene(), { monde, lichen } = s;
  lichen.humeur[0] = 4;
  const avant = empreinteMonde(monde), r = refusDe(executer(monde, pacte()));
  assert.ok(r !== null); assert.equal(r.raison, 'Humeur insuffisante'); assert.equal(r.code, 24);
  assert.equal(empreinteMonde(monde), avant, 'refus : état inchangé');
  assert.equal(lichen.etatJ2.pacte.fin, -1, 'sans Pacte : −1');
  assert.equal(relations(monde)[F.RL_PACTE], -1, 'champ 39, colonne 1 : −1 sans Pacte');
  const evs = signer(s, 5), t0 = 0;
  assert.equal(refusDe(evs), null, 'à +5, le Pacte est signé');
  const e = evs.find(ev => ev.type === 'pacte');
  assert.deepEqual([e.org, e.rivale, e.fin], [1, 2, t0 + 9000]);
  assert.equal(lichen.etatJ2.pacte.fin, t0 + 9000);
  assert.equal(lichen.humeur[0], 5, 'signer ne coûte pas d\'Humeur');
  // 9 000 tics de Pacte (tics 0 à 8 999), puis plus ; la fin repasse à −1 à la fin du pouls (tic 9 059)
  let sous = 0, ecarts = 0;
  while (monde.tic < 9061) {
    const attendu = monde.tic < t0 + 9000;
    if (sousPacte(monde, 2) !== attendu) ecarts++;
    if (attendu) sous++;
    if (monde.tic === 4500) assert.equal(relations(monde)[F.RL_PACTE], t0 + 9000, 'champ 39, colonne 1 : la fin du Pacte');
    avancer(monde);
  }
  assert.equal(ecarts, 0, 'sous Pacte exactement aux tics 0 à 8 999');
  assert.equal(sous, 9000);
  assert.equal(lichen.etatJ2.pacte.fin, -1, 'fin remise à −1 à la fin du pouls');
  assert.equal(relations(monde)[F.RL_PACTE], -1);
});

test('J3-29 (2) suite : « pacte en cours » (28) sous un Pacte qui court ; « pas de contact » ; notion fermée ; l\'ordre des refus du Pacte', () => {
  assert.equal(RAISONS['pacte en cours'], 28);
  const cas = (prep, notions = NOTIONS_R7) => {
    const s = scene({ notions }); s.lichen.humeur[0] = 5; prep(s);
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, pacte()));
    if (r !== null) assert.equal(empreinteMonde(s.monde), avant, 'refus : état inchangé');
    return r;
  };
  const enCours = s => { assert.equal(refusDe(signer(s, 5)), null); };
  const r = cas(enCours);
  assert.ok(r !== null); assert.equal(r.raison, 'pacte en cours'); assert.equal(r.code, 28);
  assert.equal(cas(sansContact).raison, 'pas de contact');
  assert.equal(cas(s => { sansContact(s); s.lichen.humeur[0] = 0; }).raison, 'pas de contact', 'pas de contact avant Humeur');
  assert.equal(cas(s => { enCours(s); s.lichen.humeur[0] = 0; }).raison, 'pacte en cours', 'pacte en cours avant Humeur');
  assert.equal(cas(() => {}, NOTIONS_TROC).raison, 'notion fermée');
  assert.equal(cas(() => {}), null, 'témoin : signé');
});

// la scène « entre deux » de tests/front-commun.test.mjs (joueur x = 11, Carmin x = 12, Azur x = 13, y de 5 à 30), avec la
// notion pacte et deux gisements révélés à Carmin : le gisement 1 en (10, 8), où le joueur a des cellules (x = 11), le
// gisement 2 en (30, 20), à personne ; le sol libre est au territoire de Carmin (ses coupes sont acceptables)
function mondeEntreDeux() {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure', 'coupe', 'appel', 'pacte'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  for (const [org, x] of [[joueur, 11], [carmin, 12], [azur, 13]]) {
    for (let y = 5; y <= 30; y++) naitre(monde, org, y * monde.L + x, 1);
    const c = nouveauCoeur(monde.K); c.cellule = 20 * monde.L + x; org.etat.coeurs.push(c);
  }
  carmin.etatJ2.prise[joueur.id] = 100; carmin.etatJ2.prise[azur.id] = 100; monde.contactN[20 * monde.L + 12] = 3;
  poserGisement(monde, { k: 0, x: 10, y: 8, rayon: 1, quantite: 50 });
  poserGisement(monde, { k: 0, x: 30, y: 20, rayon: 1, quantite: 50 });
  for (let k = 1; k < monde.etat.gisements.length; k++) monde.etat.gisementsReveles[k] |= 1 << (carmin.id - 1);
  for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 0 && !monde.mur[i]) monde.territoire[i] = carmin.id;
  return { monde, joueur, azur, carmin };
}
const compter = (monde, o) => {
  const n = candidatsRivale(monde, o), C = listeCandidats(monde), c = {};
  for (let a = 0; a < n; a++) { const k = `${C[a].genre}:${C[a].cible}`; c[k] = (c[k] ?? 0) + 1; }
  return c;
};

test('J3-29 (3) : sous Pacte, aucun candidat Morsure ni coupe de la rivale sur le joueur, aucun Appel de gisement sur un gisement du joueur ; les autres restent', () => {
  const { monde, joueur, carmin } = mondeEntreDeux();
  const avant = compter(monde, carmin.id);
  // témoin : sans Pacte, Carmin a des candidats Morsure et coupe sur le joueur, et un Appel du gisement 1 (au joueur)
  assert.ok((avant[`${G.morsure}:1`] ?? 0) > 0, `Morsure sur le joueur sans Pacte : ${JSON.stringify(avant)}`);
  assert.ok((avant[`${G.coupeEtrangere}:1`] ?? 0) > 0, 'coupe sur le joueur sans Pacte');
  assert.equal(avant[`${G.appelGisement}:1`], 1, 'Appel du gisement 1 sans Pacte');
  assert.equal(avant[`${G.appelGisement}:2`], 1, 'Appel du gisement 2');
  assert.ok((avant[`${G.morsure}:${2}`] ?? 0) > 0, 'Morsure sur Azur');
  carmin.humeur[0] = 5;
  const evs = executer(monde, pacte(carmin.id));
  assert.equal(refusDe(evs), null, 'le Pacte avec Carmin est signé');
  assert.equal(carmin.etatJ2.pacte.fin, 9000);
  const apres = compter(monde, carmin.id);
  assert.equal(apres[`${G.morsure}:1`] ?? 0, 0, 'aucune Morsure sur le joueur');
  assert.equal(apres[`${G.coupeEtrangere}:1`] ?? 0, 0, 'aucune coupe sur le joueur');
  assert.equal(apres[`${G.appelGisement}:1`] ?? 0, 0, 'aucun Appel du gisement où le joueur a une cellule');
  assert.equal(apres[`${G.appelGisement}:2`], 1, 'l\'Appel du gisement 2 reste');
  assert.equal(apres[`${G.morsure}:2`], avant[`${G.morsure}:2`], 'les Morsures sur Azur restent');
  assert.ok(joueur.n > 0);
});

// Choix du lot R7 : signé, le Pacte lève les épingles de Morsure de la rivale sur le joueur (comme Épargner) ; ses
// télégraphes de Morsure et de coupe sur le joueur venus à échéance sous Pacte sont refusés « pacte en cours » (28). La
// rivale est Azur (souche 2 de la scène), qui mord.
test('J3-29 (3) suite : signé, le Pacte lève les Morsures de la rivale sur le joueur ; ses télégraphes de Morsure et de coupe sur lui sont refusés « pacte en cours » à l\'échéance', () => {
  const s = scene({ souche: 2 }), { monde, lichen: azur } = s;
  poserMorsure(monde, azur, 46, 15, 1);
  const morsures = () => azur.etat.intentions.filter(i => i.type === TYPE_MORSURE && i.cible === 1).length;
  assert.equal(morsures(), 1, 'une Morsure d\'Azur sur le joueur');
  assert.equal(refusDe(signer(s, 5)), null);
  assert.equal(morsures(), 0, 'levée à la signature');
  // les télégraphes : une Morsure en (46, 15) et une coupe en travers de la barre, échéance au tic 5
  const echeance = (genre, signe) => {
    const t = scene({ souche: 2 }), l = t.lichen.etatJ2.telegraphes[0];
    if (genre === G.morsure) Object.assign(l, { genre, x: 46, y: 15, x1: -1, y1: -1, cible: 1, tEffet: 5, acte: 0 });
    else Object.assign(l, { genre, x: 44, y: 13, x1: 44, y1: 17, cible: 1, tEffet: 5, acte: 0 });
    if (signe) assert.equal(refusDe(signer(t, 5)), null);
    const vus = [];
    for (let k = 0; k < 70; k++) { const n = t.monde.evenements.length; avancer(t.monde); for (const e of t.monde.evenements.slice(n)) if (e.type === 'refus' && e.org === 2) vus.push(e.raison); }
    return { vus, morsures: t.lichen.etat.intentions.filter(i => i.type === TYPE_MORSURE && i.cible === 1).length };
  };
  for (const genre of [G.morsure, G.coupeEtrangere]) {
    const a = echeance(genre, true), b = echeance(genre, false);
    assert.deepEqual(a.vus, ['pacte en cours'], `genre ${genre} sous Pacte : refusé « pacte en cours »`);
    assert.equal(a.morsures, 0);
    assert.ok(!b.vus.includes('pacte en cours'), `genre ${genre}, témoin sans Pacte : ${JSON.stringify(b.vus)}`);
    if (genre === G.morsure) assert.equal(b.morsures, 1, 'témoin : la Morsure est posée');
  }
});

// la scène du contact forcé (voir l'en-tête) ; `signe` : le Pacte signé au tic 0 ; joue jusqu'à `contacts` tics de contact,
// ou `tics` tics ; rend les pertes de contact des deux organismes, et les tics joués et en contact
function contactForce({ signe, contacts = 1800, tics = Infinity }) {
  const s = scene({ lumiere: 1 }), { monde, joueur, lichen } = s;
  joueur.etatJ2.morsure = 1; lichen.etatJ2.morsure = 1;
  if (signe) assert.equal(refusDe(signer(s, 5)), null);
  let enContact = 0, joues = 0;
  while (enContact < contacts && joues < tics) {
    const T = joueur.etat.coeurs[0].tresor; T[0] = 50; T[1] = 60.5;
    if (celluleContact(monde, 2) >= 0) enContact++;
    avancer(monde); joues++;
  }
  const pertes = o => { const c = o.etatJ2.contact; let p = c.mortes; for (let k = 0; k < monde.K; k++) p += c.cede[k] + c.recu[k] + c.sol[k] + c.brule[k]; return p; };
  return { pertes: pertes(joueur) + pertes(lichen), mortes: joueur.etatJ2.contact.mortes + lichen.etatJ2.contact.mortes, enContact, joues };
}

test('J3-29 (3) suite : sous Pacte, aucune perte de contact entre les deux (somme 0 sur 1 800 tics de contact forcé) ; le témoin sans Pacte perd', () => {
  const a = contactForce({ signe: true });
  assert.equal(a.enContact, 1800, `1 800 tics de contact (en ${a.joues} tics joués)`);
  assert.equal(a.pertes, 0, 'pertes de contact de la paire sous Pacte : 0');
  const b = contactForce({ signe: false, contacts: Infinity, tics: a.joues });
  assert.ok(b.pertes > 0 && b.mortes > 0, `témoin sans Pacte, ${b.joues} tics (${b.enContact} en contact) : pertes ${b.pertes}, cellules mortes ${b.mortes}`);
});

test('J3-29 (4) : une Morsure du joueur rompt le Pacte — Humeur −6, pacteRompu publié, seuil du Front commun −0,10 pendant 9 000 tics', () => {
  const s = scene(), { monde, joueur, lichen } = s;
  assert.equal(refusDe(signer(s, 5)), null);
  for (let t = 0; t < 5; t++) avancer(monde);
  const tR = monde.tic, h = lichen.humeur[0], i = 15 * monde.L + 47;
  assert.equal(monde.proprio[i], 2); assert.equal(joueur.revele[i], 1);
  const evs = executer(monde, { type: 'mordre', org: 1, cible: 2, x: 47, y: 15 });
  assert.equal(refusDe(evs), null, 'la Morsure n\'est pas refusée');
  assert.equal(lichen.humeur[0], h - 6, 'Humeur −6');
  const e = evs.find(ev => ev.type === 'pacteRompu');
  assert.ok(e !== undefined, 'pacteRompu publié'); assert.equal(e.rivale, 2);
  assert.equal(evs.find(ev => ev.type === 'humeur').cause, 'pacteRompu');
  assert.equal(lichen.etatJ2.pacte.fin, -1, 'le Pacte est rompu');
  assert.equal(sousPacte(monde, 2), false);
  assert.equal(lichen.etatJ2.pacteRompu.fin, tR + 9000);
  // le seuil du Front commun, calculé à chaque fin de pouls : 1/n + 0,20 − 0,10 tant que tic < tR + 9 000, puis 1/n + 0,20
  let baisses = 0, retours = 0;
  while (monde.tic < tR + 9000 + 121) {
    avancer(monde);
    const tic = monde.tic - 1;
    if (tic % 60 !== 59) continue;
    let n = 0; for (let o = 1; o < monde.organismes.length; o++) if (monde.organismes[o].n > 0) n++;
    const attendu = 1 / n + 0.20 - (tic < tR + 9000 ? 0.10 : 0), FC = monde.etatJ2.frontCommun;
    assert.ok(Math.abs(FC.seuil - attendu) < 1e-12, `tic ${tic} : seuil ${FC.seuil}, attendu ${attendu}`);
    assert.ok(Math.abs(seuilFrontCommun(monde, n) - (1 / n + 0.20 - (monde.tic < tR + 9000 ? 0.10 : 0))) < 1e-12);
    if (tic < tR + 9000) baisses++; else retours++;
  }
  assert.ok(baisses >= 149 && retours >= 2, `${baisses} fins de pouls baissées, ${retours} revenues`);
});

test('J3-29 (4) suite : une coupe du joueur rompt aussi le Pacte (−3 de la coupe, puis −6) ; sans Pacte, ni Morsure ni coupe ne publient pacteRompu', () => {
  const coupe = { type: 'couper', org: 1, cible: 2, x0: 48, y0: 12, x1: 48, y1: 18 };
  const s = scene();
  assert.equal(refusDe(signer(s, 5)), null);
  const evs = executer(s.monde, coupe);
  assert.ok(evs.some(e => e.type === 'coupe'), 'la coupe a lieu');
  assert.deepEqual(evs.filter(e => e.type === 'humeur' || e.type === 'pacteRompu').map(e => [e.type, e.cause ?? null]),
    [['humeur', 'coupe'], ['pacteRompu', null], ['humeur', 'pacteRompu']]);
  assert.equal(s.lichen.humeur[0], 5 - 3 - 6);
  assert.equal(s.lichen.etatJ2.pacte.fin, -1);
  assert.equal(s.lichen.etatJ2.pacteRompu.fin, 9000);
  // témoins sans Pacte
  for (const c of [coupe, { type: 'mordre', org: 1, cible: 2, x: 47, y: 15 }]) {
    const t = scene(); t.lichen.humeur[0] = 5;
    const ev = executer(t.monde, c);
    assert.equal(ev.some(e => e.type === 'pacteRompu'), false, `${c.type} sans Pacte`);
    assert.equal(t.lichen.etatJ2.pacteRompu.fin, -1);
  }
});

// Décision 131 (d) du J3 (m1 de docs/v2/j3/contre-r7.md) : l'effet du Pacte sur le contact cesse à sa fin. Sur le montage
// du contact forcé (contactForce, ci-dessus), le Pacte est signé au tic 0, puis rompu par une Morsure du joueur au tic 600,
// ou laissé expirer (tic 9 000) ; la paire ne perd rien sous Pacte, et perd de nouveau, au contact, après sa fin. La
// mutation E1 de la contre-épreuve (pacteDe jamais remis à 0 dans remplirSouches, contact.js : la paire reste sautée après
// la fin) fait échouer cet essai.
function apresLePacte(fin) {
  const s = scene({ lumiere: 1 }), { monde, joueur, lichen } = s;
  joueur.etatJ2.morsure = 1; lichen.etatJ2.morsure = 1;
  assert.equal(refusDe(signer(s, 5)), null);
  const pertes = () => { let p = 0; for (const o of [joueur, lichen]) { const c = o.etatJ2.contact; p += c.mortes; for (let k = 0; k < monde.K; k++) p += c.cede[k] + c.recu[k] + c.sol[k] + c.brule[k]; } return p; };
  const tFin = fin === 'rupture' ? 600 : 9000;
  let sous = 0, contactSous = 0, contactApres = 0, rompu = false;
  while (monde.tic < tFin + 1200) {
    const T = joueur.etat.coeurs[0].tresor; T[0] = 50; T[1] = 60.5;
    if (fin === 'rupture' && monde.tic === tFin) {
      // une cellule du Lichen révélée, 4-voisine de la cellule de contact du joueur
      const c = celluleContact(monde, 2), L = monde.L;
      assert.ok(c >= 0, 'au contact au tic de la rupture');
      const j = [c - 1, c + 1, c - L, c + L].find(v => monde.proprio[v] === 2 && joueur.revele[v] === 1);
      assert.ok(j !== undefined, 'une cellule du Lichen à mordre');
      const evs = executer(monde, { type: 'mordre', org: 1, cible: 2, x: j % L, y: (j - j % L) / L });
      assert.equal(refusDe(evs), null);
      assert.ok(evs.some(e => e.type === 'pacteRompu'), 'la Morsure rompt le Pacte');
      sous = pertes(); rompu = true;
    }
    if (fin === 'expiration' && monde.tic === tFin) { assert.equal(sousPacte(monde, 2), false, 'le Pacte a expiré'); sous = pertes(); rompu = true; }
    if (celluleContact(monde, 2) >= 0) { if (rompu) contactApres++; else contactSous++; }
    avancer(monde);
  }
  return { sous, apres: pertes() - sous, contactSous, contactApres };
}

test('J3-29 (4) suite : après la rupture ou l\'expiration du Pacte, la paire perd de nouveau au contact (décision 131 d ; m1 de contre-r7.md)', () => {
  for (const fin of ['rupture', 'expiration']) {
    const r = apresLePacte(fin);
    assert.ok(r.contactSous > 0, `${fin} : en contact sous Pacte (${r.contactSous} tics)`);
    assert.equal(r.sous, 0, `${fin} : aucune perte de la paire sous Pacte`);
    assert.ok(r.contactApres > 0, `${fin} : en contact après la fin (${r.contactApres} tics)`);
    assert.ok(r.apres > 0, `${fin} : pertes de la paire après la fin du Pacte ${r.apres} (${r.contactApres} tics de contact)`);
  }
});

test('J3-29 (5) : matière exacte pendant le Tribut, ligne Échanges de somme nulle, rien ne passe par mt', () => {
  const jouer = avecTribut => {
    const { monde, joueur, lichen } = scene();
    for (let t = 0; t < 20; t++) avancer(monde);
    poserTresor(lichen, 0, [0, 0]); poserTresor(joueur, 0, [40, 30]);
    const m0 = [matiere(monde, 0), matiere(monde, 1)];
    const mt = Float64Array.from(monde.m), ec = [Float64Array.from(monde.mtEcart[0]), Float64Array.from(monde.mtEcart[1])];
    const phi = [Float64Array.from(monde.phi[0]), Float64Array.from(monde.phi[1])];
    if (avecTribut) {
      assert.equal(refusDe(executer(monde, tribut(1, 20))), null);
      assert.equal(refusDe(executer(monde, tribut(0, 40))), null);
      for (const k of [0, 1]) {
        assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k} exacte au Tribut`);
        assert.equal(joueur.etatJ2.echange[k] + lichen.etatJ2.echange[k], 0, `Échanges de ${k} : somme nulle`);
      }
      assert.deepEqual([joueur.etatJ2.echange[0], joueur.etatJ2.echange[1]], [-40, -20]);
      assert.deepEqual(monde.m, mt); assert.deepEqual(monde.mtEcart[0], ec[0]); assert.deepEqual(monde.mtEcart[1], ec[1]);
      assert.deepEqual(monde.phi[0], phi[0]); assert.deepEqual(monde.phi[1], phi[1]);
    }
    while (monde.tic % 60 !== 0) avancer(monde);
    return [joueur, lichen].map(o => Array.from(o.etat.bilan.arrondi));
  };
  const a = jouer(true), b = jouer(false);
  for (let o = 0; o < 2; o++) for (let k = 0; k < 2; k++) assert.ok(Math.abs(a[o][k] - b[o][k]) < 1, `organisme ${o + 1}, k ${k} : arrondi ${a[o][k]} contre ${b[o][k]}`);
});

test('trame (lot R7) : tribut (44), pacte (45), pacteRompu (46) au champ 17 ; champ 39 colonne 1 ; champ 23 bit 5 ; causes d\'Humeur 7 et 8 ; raison 28', () => {
  assert.equal(F.EVENEMENTS.tribut, 44); assert.equal(F.EVENEMENTS.pacte, 45); assert.equal(F.EVENEMENTS.pacteRompu, 46);
  assert.equal(F.RAISONS.pacteEnCours, 28); assert.equal(F.SO_PACTE, 32);
  assert.equal(F.CAUSES_HUMEUR.tribut, 7); assert.equal(F.CAUSES_HUMEUR.pacteRompu, 8);
  const s = scene(), { monde, joueur, lichen } = s;
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  const lus = [];
  const tic = (avant = () => {}) => {
    avant();
    avancer(monde); ecrireTrame(E, 0);
    const v = lecteur.lire(tampon), ev = v.evenements;
    let r = 0;
    for (; r < ev.length / 4 && ev[4 * r] !== 0; r++) if ([44, 45, 46, F.EVENEMENTS.humeur].includes(ev[4 * r])) lus.push(Array.from(ev.subarray(4 * r, 4 * r + 4)));
    validerEvenements(E, r);
    return v;
  };
  const etat = v => v.souches[F.SO_LARGEUR * 1 + F.SO_ETAT], col1 = v => v.relations[F.RL_PACTE];
  let v = tic();
  assert.equal(etat(v) & F.SO_PACTE, 0, 'champ 23 : pas sous Pacte'); assert.equal(col1(v), -1);
  // un Tribut de 20 P, v(P) = 2 : +2
  v = tic(() => { poserTresor(lichen, 0, [0, 0]); poserTresor(joueur, 0, [0, 30]); poserSatisfaction(monde, lichen, 1, 0.3); soumettre(monde, tribut(1, 20)); });
  // le Pacte
  v = tic(() => { lichen.humeur[0] = 5; soumettre(monde, pacte()); });
  const fin = lichen.etatJ2.pacte.fin;
  assert.ok(fin > 0);
  assert.equal(etat(v) & F.SO_PACTE, F.SO_PACTE, 'champ 23 : bit 5 sous Pacte'); assert.equal(col1(v), fin, 'champ 39 : fin du Pacte');
  // la rupture, par une Morsure
  v = tic(() => soumettre(monde, { type: 'mordre', org: 1, cible: 2, x: 47, y: 15 }));
  assert.equal(etat(v) & F.SO_PACTE, 0, 'champ 23 : plus sous Pacte'); assert.equal(col1(v), -1);
  // les lignes attendues, tirées des événements du monde (le gain du Tribut et les Humeurs publiées)
  const H = F.EVENEMENTS.humeur, eT = monde.evenements.find(e => e.type === 'tribut');
  const hT = monde.evenements.find(e => e.type === 'humeur' && e.cause === 'tribut'), hR = monde.evenements.find(e => e.type === 'humeur' && e.cause === 'pacteRompu');
  assert.ok(eT !== undefined && eT.humeur > 0 && hT !== undefined && hR !== undefined);
  const vus = lus.filter(l => !(l[0] === H && l[3] !== F.CAUSES_HUMEUR.tribut && l[3] !== F.CAUSES_HUMEUR.pacteRompu));
  assert.deepEqual(vus, [[44, 2, 1 + 16 * 20, eT.humeur], [H, 2, hT.valeur, 7], [45, 2, fin, 0], [46, 2, 0, 0], [H, 2, hR.valeur, 8]]);
});
