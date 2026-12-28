// Cahier du jalon 2, § 3.10.8, J2-11 (restriction des cibles) et J2-12 (c à f) ; lot R, tâche 3 : la décision d'une rivale.
// - U(a) = Σ_p w_p·clamp((g_p − a_p)/(b_p − a_p) ; 0 ; 1)·g_p − prix(a), seuils V (5 ; 40), E (5 ; 30), P (10 ; 60),
//   R (0 ; 20), F (3 ; 20) ; U calculé à la main sur trois états dessinés.
// - Elle agit si et seulement si max U > 0, une action au plus ; départage par (U décroissant, code du type, indice de cible).
// - Décision au tic ≡ 2o (mod 10).
// - Télégraphe : Morsure, Poussée, coupe étrangère montrent leur épingle 60 tics avant l'effet ; à tEffet la commande est
//   revalidée ; refusée, elle publie son refus.
// - Elle ne lit que ses cellules révélées : changer une cellule cachée ne change aucune de ses décisions (J2-12 e).
// - À H ≤ −5, ses candidats de Morsure se restreignent aux 4 cibles les plus proches de ta cellule de cœur la plus proche.
import test from 'node:test';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { creerMonde, avancer, empreinteMonde, instantane, restaurer, arete, VX, VY, retirer, ORGANISMES_MAX } from '../src/logique/monde.js';
import { passeStructures, lireStructures } from '../src/logique/structures/index.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { sceneDuelMiroir } from '../src/logique/scenes.js';
import { appelerEpingle, TYPE_GISEMENT } from '../src/logique/intention.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { estimer, preparerEstimateurs } from '../src/logique/rivales/estimateurs.js';
import { deciderRivale, deciderRivales, PHASE_RIVALES, utilite, poidsRivale, candidatsRivale, listeCandidats, choisirCandidat, estRivale, sortDuCoeur, genresChauffes, adversairesDe } from '../src/logique/rivales/rivale.js';

const pres = (a, b, quoi) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${quoi} : ${a} au lieu de ${b}`);
const W = DONNEES_RIVALES.azur.poids;

function monde0({ L = 60, H = 40, notions = null } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, notions });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  return { monde, joueur, azur };
}
function bloc(monde, org, x0, y0, x1, y1, m = 1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!naitre(monde, org, y * monde.L + x, m)) throw new Error(`(${x}, ${y}) non libre`);
}
const sortie = () => new Int32Array(8);

test('rivale : U calculé à la main sur trois états dessinés (seuils, poids d\'Azur)', () => {
  const w = poidsRivale({ etatJ2: { souche: 2 } });
  assert.deepEqual([...w], [W.voracite, W.expansion, W.prudence, W.rancune, W.flair]);
  // 1. Appel de gisement : g_V = 57 (au-delà du seuil haut 40 : clamp 1), prix 38,1333…
  pres(utilite(Float64Array.of(57, 0, 0, 0, 0), w, 19.8 + 55 / 3), 1.0 * 57 - (19.8 + 55 / 3), 'U gisement');
  // 2. g_V = 20 : clamp (20 − 5)/35 = 3/7 ; prix 10
  pres(utilite(Float64Array.of(20, 0, 0, 0, 0), w, 10), 1.0 * (3 / 7) * 20 - 10, 'U sous le seuil haut');
  // 3. Morsure : g_V = 1,5 (sous le seuil bas 5 : 0) et g_R = 15 (clamp 15/20) ; prix 50
  pres(utilite(Float64Array.of(1.5, 0, 0, 15, 0), w, 50), 0.8 * 0.75 * 15 - 50, 'U Morsure');
  // pulsion d'expansion et de flair
  pres(utilite(Float64Array.of(0, 55.2, 0, 0, 10), w, 10.4), 1.2 * 55.2 + 0.8 * (7 / 17) * 10 - 10.4, 'U étendue et flair');
});

test('rivale : départage par (U décroissant, code du type, indice de cible) ; rien si max U ≤ 0', () => {
  const c = (genre, rang, U) => ({ genre, rang, U });
  assert.equal(choisirCandidat([c(2, 10, 5), c(1, 30, 5), c(1, 20, 5), c(3, 1, 4)], 4), 2);
  assert.equal(choisirCandidat([c(2, 10, 6), c(1, 30, 5)], 2), 0);
  assert.equal(choisirCandidat([c(2, 10, 0), c(1, 30, -3)], 2), -1);
  assert.equal(choisirCandidat([], 0), -1);
});

test('rivale : agit si et seulement si max U > 0, une action au plus, et c\'est la meilleure', () => {
  // Azur au milieu d'une maille ouverte, deux gisements riches à portée
  const { monde, azur } = monde0({ notions: ['appel'] });
  bloc(monde, azur, 20, 18, 24, 22);
  poserGisement(monde, { x: 32, y: 20, rayon: 2, quantite: 20 });
  poserGisement(monde, { x: 12, y: 20, rayon: 2, quantite: 20 });
  const n = candidatsRivale(monde, azur.id), L = listeCandidats(monde);
  assert.ok(n > 0);
  let meilleur = -Infinity;
  for (let a = 0; a < n; a++) meilleur = Math.max(meilleur, L[a].U);
  const s = sortie(), genre = deciderRivale(monde, azur.id, s);
  assert.ok(meilleur > 0 && genre > 0);
  assert.equal(azur.etat.intentions.length, 1, 'une action au plus : une épingle');
  const F = azur.etatJ2.feuille;
  pres(F.U, meilleur, 'U de la feuille'); assert.equal(F.genre, genre); assert.equal(s[0], genre);
  // la feuille porte les 5 g_p de l'action, et son prix : U se recalcule
  pres(utilite(Float64Array.from(F.g), poidsRivale(azur), F.prix), F.U, 'U recalculé');

  // Azur enfermée dans une chambre qu'elle remplit : aucun candidat de U > 0, rien
  const b = monde0({ L: 20, H: 12, notions: ['appel'] });
  for (let x = 3; x <= 9; x++) { b.monde.mur[3 * b.monde.L + x] = 1; b.monde.mur[9 * b.monde.L + x] = 1; }
  for (let y = 3; y <= 9; y++) { b.monde.mur[y * b.monde.L + 3] = 1; b.monde.mur[y * b.monde.L + 9] = 1; }
  bloc(b.monde, b.azur, 4, 4, 8, 8);
  assert.equal(deciderRivale(b.monde, b.azur.id, sortie()), 0);
  assert.equal(b.azur.etat.intentions.length, 0);
  assert.equal(b.azur.etatJ2.feuille.genre, 0);
});

// (refondu, décision 44 du directeur, § 0.9 : « les rivales décident toutes au même tic sur l'état figé, puis leurs actions
// s'appliquent dans l'ordre des indices » ; l'ancienne règle, la décision de la rivale o au tic ≡ 2o, donnait ici le tic ≡ 4
// pour Azur, organisme 2 ; la règle neuve, proposée par le lot R (lot-r.md, § 9, point 2), est le tic ≡ 2 pour toutes, et
// dans duelMiroir à deux rivales, les deux feuilles s'écrivent aux mêmes tics)
test('rivale : une rivale seulement (souche d\'Azur ou drapeau rivale) ; toutes les rivales décident au même tic, ≡ 2 (mod 10) (décision 44)', () => {
  const { monde, joueur, azur } = monde0({ notions: ['appel'] });
  assert.equal(estRivale(monde, joueur.id), false); assert.equal(estRivale(monde, azur.id), false, 'sans cellule');
  bloc(monde, azur, 20, 18, 24, 22);
  bloc(monde, joueur, 40, 18, 42, 20);
  assert.equal(estRivale(monde, azur.id), true);
  const vus = new Set();
  for (let t = 0; t < 40; t++) { avancer(monde); if (monde.travail.estim) vus.add(monde.travail.estim.tic); }
  const tics = [...vus];
  assert.ok(tics.length >= 3);
  assert.equal(PHASE_RIVALES, 2);
  assert.ok(tics.every(t => t % 10 === PHASE_RIVALES), `tics de décision ${tics}`);
  // deux rivales : leurs feuilles s'écrivent aux mêmes tics, ceux ≡ 2
  const { monde: d, orgs } = duelRivales();
  const ecrites = [[], []];
  for (let t = 0; t < 30; t++) {
    for (const o of orgs) o.etatJ2.feuille.U = NaN;
    avancer(d);
    orgs.forEach((o, k) => { if (!Number.isNaN(o.etatJ2.feuille.U)) ecrites[k].push(d.tic - 1); });
  }
  assert.deepEqual(ecrites[0], ecrites[1], 'les deux rivales décident aux mêmes tics');
  assert.ok(ecrites[0].length >= 2 && ecrites[0].every(t => t % 10 === PHASE_RIVALES), `tics ${ecrites[0]}`);
});

test('rivale : télégraphe de Morsure — épingle montrée 60 tics, revalidée à tEffet ; refusée, son refus est publié', () => {
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  bloc(monde, azur, 10, 10, 12, 12);
  bloc(monde, joueur, 13, 11, 13, 11);
  azur.etatJ2.prise[1] = 100;       // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 100 ») g_R = 100 × 0,5 = 50 : U = 0,8 × 50 − 50 < 0… avec une cellule qui tombe : 100
  monde.contactN[11 * monde.L + 12] = 3;
  monde.tic = 4;
  const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.morsure);
  assert.equal(s[4], 64, 'tEffet = tic + 60');
  const t0 = azur.etatJ2.telegraphes.find(t => t.genre === G.morsure);
  assert.ok(t0); assert.equal(t0.tEffet, 64); assert.equal(t0.x, 13); assert.equal(t0.y, 11); assert.equal(t0.cible, joueur.id);
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.org === azur.id && e.genre === G.morsure && e.tEffet === 64));
  // pendant les 60 tics, pas de seconde Morsure
  monde.tic = 14; deciderRivale(monde, azur.id, s);
  assert.equal(azur.etatJ2.telegraphes.filter(t => t.genre === G.morsure).length, 1);
  // à tEffet, la cible a disparu : la commande est refusée et le refus publié ; le télégraphe tombe
  monde.proprio[11 * monde.L + 13] = 0;
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, s);
  assert.ok(monde.evenements.some(e => e.type === 'refus' && e.commande === 'mordre' && e.org === azur.id), 'refus publié');
  assert.equal(azur.etatJ2.telegraphes.filter(t => t.genre === G.morsure).length, 0);
});

test('rivale : la Morsure revalidée à tEffet part (aucun refus) ; son télégraphe tombe', () => {
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  bloc(monde, azur, 10, 10, 12, 12);
  bloc(monde, joueur, 13, 11, 13, 11);
  azur.etatJ2.prise[1] = 100; monde.contactN[11 * monde.L + 12] = 3; monde.tic = 4;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 100 »)
  deciderRivale(monde, azur.id, sortie());
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, sortie());
  assert.ok(!monde.evenements.some(e => e.type === 'refus'), 'commande valide : pas de refus');
  // (la même décision peut en poser une seconde, d'effet à 124 : la première, d'effet à 64, est partie)
  assert.equal(azur.etatJ2.telegraphes.filter(t => t.genre === G.morsure && t.tEffet === 64).length, 0, 'la Morsure est partie');
});

test('rivale : elle ne lit que ses cellules révélées — changer une cellule cachée ne change aucune décision (J2-12 e)', () => {
  const faire = muter => {
    const { monde, joueur, azur } = monde0({ L: 100, H: 40 });
    bloc(monde, azur, 10, 15, 14, 19);
    bloc(monde, joueur, 15, 16, 16, 18);
    bloc(monde, joueur, 80, 10, 90, 30);          // loin : caché à Azur
    joueur.etat.coeurs.push(nouveauCoeur(monde.K)); joueur.etat.coeurs[0].cellule = 17 * monde.L + 16;
    poserGisement(monde, { x: 25, y: 17, rayon: 2, quantite: 20 });
    poserGisement(monde, { x: 85, y: 20, rayon: 2, quantite: 300 });   // caché
    // trois riches cachés : leur tache est la meilleure cible (flair), derrière le mur caché de la mutation
    for (const y of [14, 20, 26]) poserGisement(monde, { x: 50, y, rayon: 1, quantite: 300 });
    azur.etatJ2.prise[1] = 30;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 30 »)
    if (muter) { const i = 20 * monde.L + 85; assert.equal(azur.revele[i], 0); monde.m[i] = 9; naitre(monde, joueur, 20 * monde.L + 92, 1); monde.phi[0][20 * monde.L + 84] = 5;
      // un mur de cellules du joueur que la rivale ne voit pas, entre elle et la tache : il ne bloque pas d_r
      for (let y = 1; y < 39; y++) { assert.equal(azur.revele[y * monde.L + 35], 0); naitre(monde, joueur, y * monde.L + 35, 1); } }
    const res = [];
    for (let t = 4; t < 200; t += 10) { monde.tic = t; const s = sortie(); deciderRivale(monde, azur.id, s); res.push([...s].join(','), azur.etatJ2.feuille.U, [...azur.etatJ2.feuille.g].join(',')); }
    return res;
  };
  assert.deepEqual(faire(true), faire(false));
});

test('rivale : à H ≤ −5, les cibles de Morsure se restreignent aux 4 plus proches de ta cellule de cœur la plus proche (J2-11)', () => {
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  bloc(monde, azur, 10, 5, 10, 30);
  bloc(monde, joueur, 11, 5, 11, 30);
  joueur.etat.coeurs.push(nouveauCoeur(monde.K)); joueur.etat.coeurs[0].cellule = 20 * monde.L + 11;
  azur.etatJ2.prise[1] = 100; monde.contactN[20 * monde.L + 10] = 3;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 100 »)
  const cibles = () => {
    const n = candidatsRivale(monde, azur.id), L = listeCandidats(monde), t = [];
    for (let a = 0; a < n; a++) if (L[a].genre === G.morsure) t.push(L[a].y);
    return t.sort((a, b) => a - b);
  };
  assert.deepEqual(cibles(), [16, 17, 18, 19, 20, 21, 22, 23], 'H = 0 : les 8 plus proches du cœur');
  azur.humeur[0] = -5;
  assert.deepEqual(cibles(), [18, 19, 20, 21], 'H = −5 : les 4 plus proches (départage par indice)');
  // le choix porte sur l'une d'elles
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.morsure);
  assert.ok([18, 19, 20, 21].includes(s[2]));
});

test('rivale : la feuille (champ 25) porte les g_p de la décision ; les g_p des candidats sont ceux de estimer', () => {
  const { monde, azur } = monde0({ notions: ['appel'] });
  bloc(monde, azur, 20, 18, 24, 22);
  poserGisement(monde, { x: 32, y: 20, rayon: 2, quantite: 20 });
  const n = candidatsRivale(monde, azur.id), L = listeCandidats(monde), g = new Float64Array(5);
  preparerEstimateurs(monde, azur.id);
  for (let a = 0; a < n; a++) {
    const prix = estimer(monde, azur.id, L[a], g);
    pres(L[a].U, utilite(g, poidsRivale(azur), prix), `U du candidat ${a}`);
  }
});

test('rivale : télégraphe de Poussée — épingle montrée 60 tics avant le départ (J2-12 f)', () => {
  const { monde, azur } = monde0({ notions: ['poussee'] });
  bloc(monde, azur, 5, 10, 9, 14);
  azur.etat.coeurs.push(nouveauCoeur(monde.K)); azur.etat.coeurs[0].cellule = 12 * monde.L + 7; azur.etat.coeurs[0].tresor[0] = 10;
  poserGisement(monde, { x: 29, y: 12, rayon: 2, quantite: 10 });
  const n = appelerEpingle(monde, azur, 29, 12, TYPE_GISEMENT);
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.poussee);
  assert.equal(s[3], n); assert.equal(s[4], 64);
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.genre === G.poussee && e.tEffet === 64));
  const t = azur.etatJ2.telegraphes.find(x => x.genre === G.poussee);
  assert.equal(t.x, 29); assert.equal(t.y, 12); assert.equal(t.cible, n);
  // l'épingle partie avant tEffet : refus publié (intention inconnue)
  azur.etat.intentions.length = 0; monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, s);
  assert.ok(monde.evenements.some(e => e.type === 'refus' && e.commande === 'pousser' && e.org === azur.id));
});

// Lot R, tâche 4 (J2-10 e) : le sort d'un cœur du joueur à merci d'une rivale (§ 3.10.6) : g_V = 0,75 × tes cellules + ton
// trésor S ; g_R = la matière que tu lui as prises ; g_P = 20 + 10·max(0 ; H) ; elle dévore si w_V·g_V + w_R·g_R ≥ w_P·g_P,
// l'annonce (sortAnnonce, télégraphe de genre 7) et agit à tEffet = tic + 60 si la merci tient encore.
function merci({ cellules, tresor, prise, H, fin = 4 + 180 }) {
  const { monde, joueur, azur } = monde0();
  bloc(monde, azur, 10, 10, 14, 14);
  // (en colonnes de 10 : toutes révélées à Azur)
  bloc(monde, joueur, 15, 10, 15 + Math.ceil(cellules / 10) - 1, 10 + Math.min(cellules, 10) - 1);
  joueur.etat.coeurs.push(nouveauCoeur(monde.K)); joueur.etat.coeurs[0].cellule = 10 * monde.L + 15; joueur.etat.coeurs[0].tresor[0] = tresor;
  azur.etatJ2.prise[1] = prise; azur.humeur[0] = H;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = prise »)
  const m = monde.etatJ2.mercis[0]; m.org = joueur.id; m.coeur = 0; m.fin = fin; m.attaquant = azur.id;
  monde.tic = 4;
  return { monde, joueur, azur, m };
}

test('rivale : sort d\'un cœur à merci — dévore (40 ≥ 12), annoncé 60 tics avant l\'effet (J2-10 e)', () => {
  const { monde, joueur, azur } = merci({ cellules: 20, tresor: 25, prise: 0, H: 0 });
  const g = new Float64Array(3);
  assert.equal(sortDuCoeur(monde, azur.id, joueur.id, g), 'devorer');
  assert.deepEqual([...g], [0.75 * 20 + 25, 0, 20]);
  const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.sort);
  assert.equal(s[4], 64); assert.equal(s[7], 1, 'acte 1 : dévorer');
  assert.ok(monde.evenements.some(e => e.type === 'sortAnnonce' && e.org === azur.id && e.acte === 'devorer' && e.tEffet === 64));
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.genre === G.sort && e.tEffet === 64));
  // à tEffet, la merci tient : la commande part (aucun refus), le télégraphe tombe
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, s);
  assert.ok(!monde.evenements.some(e => e.type === 'refus'));
  assert.equal(azur.etatJ2.telegraphes.filter(t => t.genre === G.sort && t.tEffet === 64).length, 0);
});

test('rivale : sort d\'un cœur à merci — épargne (3 + 0 < 0,6 × 40) : ses Morsures retirées, merci levée, Humeur et epargnee intactes', () => {
  const { monde, joueur, azur, m } = merci({ cellules: 4, tresor: 0, prise: 0, H: 2 });
  const g = new Float64Array(3);
  assert.equal(sortDuCoeur(monde, azur.id, joueur.id, g), 'epargner');
  assert.deepEqual([...g], [3, 0, 40]);
  const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.sort); assert.equal(s[7], 2, 'acte 2 : épargner');
  assert.ok(monde.evenements.some(e => e.type === 'sortAnnonce' && e.acte === 'epargner' && e.tEffet === 64));
  // une Morsure télégraphiée sur toi entre-temps
  const t = azur.etatJ2.telegraphes.find(x => x.genre === 0); t.genre = G.morsure; t.cible = joueur.id; t.x = 15; t.y = 11; t.tEffet = 100;
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, s);
  assert.ok(monde.evenements.some(e => e.type === 'merciLeve' && e.org === joueur.id && e.attaquant === azur.id));
  assert.equal(m.attaquant, 0, 'merci levée');
  assert.equal(azur.etatJ2.telegraphes.filter(x => x.genre === G.morsure && x.cible === joueur.id).length, 0, 'Morsures retirées');
  assert.equal(azur.humeur[0], 2); assert.equal(azur.etatJ2.epargnee, false); assert.equal(joueur.etatJ2.epargnee, false);
});

test('rivale : sort d\'un cœur à merci — merci levée avant tEffet : refus « pas à merci » publié, rien ne part', () => {
  const { monde, joueur, azur, m } = merci({ cellules: 20, tresor: 25, prise: 10, H: 0 });
  const g = new Float64Array(3);
  assert.equal(sortDuCoeur(monde, azur.id, joueur.id, g), 'devorer');
  assert.deepEqual([...g], [40, 10, 20]);
  deciderRivale(monde, azur.id, sortie());
  m.fin = 50;     // la merci finit avant tEffet
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, sortie());
  assert.ok(monde.evenements.some(e => e.type === 'refus' && e.commande === 'traiter' && e.org === azur.id && e.code === 14));
});

// Lot R, tâche 5 : la chauffe (une fois par processus, à l'installation des règles avec les structures) joue chaque genre
// de décision au moins une fois — Morsure, coupe étrangère, Poussée, flair, Rétracter, sort d'un cœur à merci — sur ses
// propres mondes, sans toucher la partie.
test('rivale : la chauffe joue chaque genre de décision au chargement, sans toucher la partie', () => {
  const creer = () => { const m = creerMonde({ largeur: 40, hauteur: 30, graine: 3 }); installerRegles(m); return m; };
  const m1 = creer();
  const g = genresChauffes();
  for (const x of [G.morsure, G.coupeEtrangere, G.poussee, G.appelFlair, G.retracter, G.sort]) assert.ok(g.includes(x), `genre ${x} joué à la chauffe (${g})`);
  const m2 = creer();
  assert.equal(empreinteMonde(m1), empreinteMonde(m2), 'la partie est intacte');
  assert.equal(m1.tic, 0); assert.equal(m1.evenements.length, 0);
  assert.equal(m1.travail.rivale, undefined); assert.equal(m1.travail.estim, undefined);
});

// Lot R, tâche 6 : symétrie. À b = 0, bruit des pointes nul (wBruit 0) et solveur à 1e-12, duelMiroir avec deux rivales
// sauvages (souche 1, drapeau rivale ; l'organisme 1 n'est pas joué par le joueur) : un tic depuis l'état miroir rend l'état
// miroir (organismes permutés : la cellule (x, y) de 1 est la cellule (119 − x, y) de 2) ; et à un état miroir, la décision
// de l'une est l'image de la décision de l'autre. (L'écart des 600 tics à b = 0,15 est publié par tools/symetrie.mjs.)
// (refondu au lot R1 du J3 : la souche 3 est désormais Carmin, avec ses poids (partie 2 § 2.1), et le défaut de
// duelMiroir (souche2 3, décision 52 du J2) n'est plus une souche sans règle propre ; l'option souche2 1 rend les « deux
// rivales sauvages » que cet en-tête décrit. Forme d'avant : « sceneDuelMiroir({ graine: 1, bruitLongueur: 0, regles:
// { structures: false }, surcharges: { wBruit: 0, tolerance: 1e-12 } }) », sans souche2.)
function duelRivales() {
  const { monde, orgs } = sceneDuelMiroir({ graine: 1, bruitLongueur: 0, regles: { structures: false }, surcharges: { wBruit: 0, tolerance: 1e-12 }, souche2: 1 });
  for (const o of orgs) { o.joueur = false; o.etatJ2.rivale = true; }
  return { monde, orgs };
}
function ecartMiroir(monde) {
  const L = monde.L, perm = p => (p === 1 ? 2 : p === 2 ? 1 : p);
  let discret = 0, flottant = 0;
  for (let y = 0; y < monde.H; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x, j = y * L + (L - 1 - x);
    if (perm(monde.proprio[i]) !== monde.proprio[j] || monde.tissu[i] !== monde.tissu[j] || monde.front[i] !== monde.front[j]) discret++;
    for (const f of [monde.m, monde.phi[0], monde.sat]) flottant = Math.max(flottant, Math.abs(f[i] - f[j]));
  }
  const [a, b] = [monde.organismes[1], monde.organismes[2]];
  if (a.n !== b.n || a.etat.intentions.length !== b.etat.intentions.length) discret++;
  return { discret, flottant };
}

test('rivale : symétrie — un tic de duelMiroir à b = 0 depuis l\'état miroir rend l\'état miroir ; les deux rivales décident', () => {
  const { monde, orgs } = duelRivales();
  assert.deepEqual(ecartMiroir(monde), { discret: 0, flottant: 0 }, 'état de départ miroir');
  avancer(monde);
  const e = ecartMiroir(monde);
  assert.equal(e.discret, 0); assert.ok(e.flottant <= 1e-9, `écart ${e.flottant}`);
  // l'organisme 1, rivale, décide au tic ≡ 2 ; l'organisme 2 au tic ≡ 4
  while (monde.tic <= 4) avancer(monde);
  assert.ok(monde.travail.rivale, 'les rivales ont décidé');
  assert.ok(orgs[0].etatJ2.feuille.U !== 0 && orgs[1].etatJ2.feuille.U !== 0, 'les deux feuilles sont écrites');
});

test('rivale : symétrie — à un état miroir, la décision de l\'organisme 1 est l\'image de celle de l\'organisme 2', () => {
  // (les taches floues de duelMiroir ne sont pas symétriques — décalage tiré du numéro du gisement, sol.js, tache — et le
  // flair les vise : elles sont ôtées ici, sansTache = 1, et l'écart est signalé au directeur)
  const d = o => {
    const { monde } = duelRivales(); avancer(monde);
    for (let g = 0; g < monde.etatJ2.sansTache.length; g++) monde.etatJ2.sansTache[g] = 1;
    monde.tic = 2 * o; const s = sortie(); deciderRivale(monde, o, s); return { s, F: monde.organismes[o].etatJ2.feuille };
  };
  const a = d(1), b = d(2);
  assert.ok(a.s[0] > 0, 'une action');
  assert.equal(a.s[0], b.s[0], 'même genre');
  assert.equal(a.s[1], 119 - b.s[1], 'x ↔ 119 − x'); assert.equal(a.s[2], b.s[2]);
  pres(a.F.U, b.F.U, 'même U');
});

// ---------------------------------------------------------------- corrections après contre-épreuve (docs/v2/j2/contre-r.md)
// Scène des Ponts (structures installées et à jour) : le joueur a un tissu autour de son cœur (caché à Azur), un tronc
// horizontal en y = 22 (caché) et 9 branches de veine vers le bas (x = 24, 32, …, 88), chacune finie par un grain en
// y = 37 : sa partie basse et son grain sont révélés à Azur, un bloc de y = 40 à 52. Chaque branche est un Pont du joueur
// pour la passe des structures. Son territoire est posé à la main (6 rangées libres au-dessus d'elle) là où `territoire(x)`.
function scenePonts({ omis = null, territoire = () => true, coeur = null, notions = ['coupe'], connecteur = false } = {}) {
  const monde = creerMonde({ largeur: 110, hauteur: 64, graine: 1, nutriments: 2, notions });
  installerRegles(monde, { structures: {} });
  const J = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { Dmax: 400 } }), A = creerCorps(monde, { nom: 'azur' });
  A.etatJ2.souche = 2; A.etatJ2.rivale = true;
  const L = monde.L;
  const vivant = (org, x, y) => {
    if (org === J && omis !== null && omis[0] === x && omis[1] === y) return -1;
    const i = y * L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i;
  };
  const lier = (a, b, D) => { const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0); for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = 1; return; } };
  const veine = (x0, y0, x1, y1, D) => {
    let p = -1; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let t = 0; t <= n; t++) { const i = vivant(J, Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n)); if (i < 0) { p = -1; continue; } if (p >= 0 && p !== i) lier(p, i, D); p = i; }
  };
  for (let y = 4; y <= 18; y++) for (let x = 8; x <= 30; x++) vivant(J, x, y);
  const c = nouveauCoeur(monde.K); c.cellule = coeur === null ? 11 * L + 19 : coeur[1] * L + coeur[0]; J.etat.coeurs.push(c);
  veine(19, 11, 19, 22, 200); veine(19, 22, 95, 22, 200);
  for (let b = 0; b < 9; b++) {
    const x = 24 + 8 * b; veine(x, 22, x, 35, 60);
    poserGisement(monde, { k: 0, x, y: 37, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(J, x + dx, 37 + dy);
  }
  // (option connecteur : une veine vue en y = 30 entre les branches x = 24 et x = 32 ; avec le tronc caché en y = 22, elle
  // ferme un cycle qui passe par des cellules vues et des cellules cachées)
  if (connecteur) veine(24, 30, 32, 30, 60);
  for (let y = 40; y <= 52; y++) for (let x = 10; x <= 100; x++) vivant(A, x, y);
  for (let y = 34; y <= 39; y++) for (let x = 10; x <= 100; x++) if (monde.proprio[y * L + x] === 0 && territoire(x)) monde.territoire[y * L + x] = A.id;
  for (let k = 0; k < 40; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
  monde.tic = 0;
  return { monde, J, A };
}
// les coupes candidates de la rivale o : [x du milieu du segment, y], dans l'ordre de la liste
function coupes(monde, o) {
  const n = candidatsRivale(monde, o), L = listeCandidats(monde), t = [];
  for (let a = 0; a < n; a++) if (L[a].genre === G.coupeEtrangere) t.push([(L[a].x + L[a].x1) / 2, (L[a].y + L[a].y1) / 2]);
  return t;
}

test('rivale : avec les structures et des coupes candidates, ôter une cellule cachée du joueur ne change aucune décision (J2-12 e)', () => {
  // la base : les structures reconnaissent des Ponts du joueur, et la rivale a des coupes candidates
  const base = scenePonts();
  const S = [], ns = lireStructures(base.monde, base.J, S);
  assert.ok(S.slice(0, ns).some(s => s.type === 'pont'), 'la passe des structures reconnaît des Ponts du joueur');
  assert.ok(coupes(base.monde, base.A.id).length >= 4, 'des coupes candidates');
  const jouer = omis => {
    const { monde, A } = scenePonts({ omis });
    if (omis !== null) assert.equal(A.revele[omis[1] * monde.L + omis[0]], 0, `(${omis}) cachée à Azur`);
    const res = [];
    for (let t = 4; t < 200; t += 10) {
      monde.tic = t; const s = sortie(); deciderRivale(monde, A.id, s);
      res.push([...s].join(','), A.etatJ2.feuille.U, [...A.etatJ2.feuille.g].join(','));
    }
    return res;
  };
  const ref = jouer(null);
  assert.ok(ref.some(r => typeof r === 'string' && r.startsWith(`${G.coupeEtrangere},`)), 'une coupe étrangère est décidée');
  // une cellule cachée du tronc (le Pont des branches de l'est n'est plus relié au cœur), puis une cellule cachée d'une branche
  assert.deepEqual(jouer([27, 22]), ref, 'cellule cachée (27, 22) ôtée');
  assert.deepEqual(jouer([56, 24]), ref, 'cellule cachée (56, 24) ôtée');
});

test('rivale : télégraphe de coupe étrangère — épingle montrée 60 tics, revalidée à tEffet ; refusée, son refus est publié (J2-12 f)', () => {
  const { monde, J, A } = scenePonts();
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, A.id, s), G.coupeEtrangere);
  assert.equal(s[3], J.id); assert.equal(s[4], 64, 'tEffet = tic + 60');
  const t = A.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere);
  assert.ok(t); assert.equal(t.tEffet, 64); assert.equal(t.cible, J.id);
  assert.deepEqual([t.x, t.y, t.x1, t.y1], [s[1], s[2], s[5], s[6]], 'les deux bouts du segment sont gardés');
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.org === A.id && e.genre === G.coupeEtrangere && e.tEffet === 64));
  // pendant les 60 tics, pas de seconde coupe étrangère
  monde.tic = 14; deciderRivale(monde, A.id, s);
  assert.equal(A.etatJ2.telegraphes.filter(x => x.genre === G.coupeEtrangere).length, 1);
  // à tEffet, aucun bout n'est plus acceptable (territoire perdu, Azur à plus de 2 cellules) : refus « hors territoire »
  monde.territoire.fill(0); monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, A.id, s);
  assert.ok(monde.evenements.some(e => e.type === 'refus' && e.commande === 'couper' && e.org === A.id && e.raison === 'hors territoire'), 'refus publié');
  assert.equal(A.etatJ2.telegraphes.filter(x => x.genre === G.coupeEtrangere && x.tEffet === 64).length, 0, 'le télégraphe tombe');
  // revalidée et acceptable : la commande part, sans refus
  const b = scenePonts(); b.monde.tic = 4; deciderRivale(b.monde, b.A.id, sortie());
  b.monde.evenements.length = 0; b.monde.tic = 64; deciderRivale(b.monde, b.A.id, sortie());
  assert.ok(!b.monde.evenements.some(e => e.type === 'refus'), 'commande valide : pas de refus');
  assert.equal(b.A.etatJ2.telegraphes.filter(x => x.genre === G.coupeEtrangere && x.tEffet === 64).length, 0, 'la coupe est partie');
});

test('rivale : à H ≤ −5, les coupes candidates sont les 4 plus proches du cœur parmi les coupes acceptables (J2-11, § 3.10.2)', () => {
  // le cœur du joueur sur le grain de la branche x = 64 (vu) ; la branche x = 56 est hors territoire (inacceptable)
  const { monde, A } = scenePonts({ coeur: [64, 37], territoire: x => x < 50 || x > 60 });
  const tout = coupes(monde, A.id);
  assert.ok(!tout.some(([x]) => x === 56), 'la branche x = 56 n\'est pas acceptable');
  assert.ok(tout.length >= 5);
  const cle = ([x, y]) => (x - 64) * (x - 64) + (y - 37) * (y - 37);
  const attendu = tout.slice().sort((p, q) => cle(p) - cle(q) || (p[1] * 110 + p[0]) - (q[1] * 110 + q[0])).slice(0, 4).map(([x]) => x).sort((a, b) => a - b);
  A.humeur[0] = -5;
  const quatre = coupes(monde, A.id).map(([x]) => x).sort((a, b) => a - b);
  assert.deepEqual(quatre, attendu, 'les 4 plus proches des coupes acceptables');
  assert.equal(quatre.length, 4);
});

test('rivale : sort d\'un cœur à merci — la prise fait basculer le sort (3 + 0,8 × 30 ≥ 0,6 × 40 ; sans elle, épargne) (J2-10 e)', () => {
  const avec = merci({ cellules: 4, tresor: 0, prise: 30, H: 2 }), g = new Float64Array(3);
  assert.equal(sortDuCoeur(avec.monde, avec.azur.id, avec.joueur.id, g), 'devorer');
  assert.deepEqual([...g], [3, 30, 40]);
  pres(W.voracite * 3 + W.rancune * 30, 27, 'w_V·g_V + w_R·g_R'); pres(W.prudence * 40, 24, 'w_P·g_P');
  const sans = merci({ cellules: 4, tresor: 0, prise: 0, H: 2 });
  assert.equal(sortDuCoeur(sans.monde, sans.azur.id, sans.joueur.id, g), 'epargner');
  const s = sortie();
  assert.equal(deciderRivale(avec.monde, avec.azur.id, s), G.sort); assert.equal(s[7], 1, 'acte 1 : dévorer');
});

test('rivale : état déclaré du lot R — rivale, prise et les lignes de télégraphe (x1, y1, acte) à leur valeur de chargement, dans l\'instantané, la restauration et l\'empreinte ; une décision sans prise posée à la main', () => {
  const faire = () => {
    const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure', 'appel'] });
    installerRegles(monde, { structures: false });
    const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
    azur.etatJ2.souche = 2;            // rivale par sa souche ; rivale et prise restent à leur valeur de chargement
    bloc(monde, azur, 10, 10, 12, 12); bloc(monde, joueur, 13, 11, 13, 11);
    return { monde, joueur, azur };
  };
  const { monde, joueur, azur } = faire();
  for (const org of [joueur, azur]) {
    assert.equal(org.etatJ2.rivale, false, 'rivale : false au chargement');
    // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « assert.equal(org.etatJ2.prise, 0, 'prise : 0 au chargement') »)
    assert.deepEqual([...org.etatJ2.prise], [0, 0, 0, 0, 0], 'prise : 0 au chargement, par paire');
    assert.ok(org.etatJ2.telegraphes.length > 0);
    for (const l of org.etatJ2.telegraphes) { assert.equal(l.x1, -1); assert.equal(l.y1, -1); assert.equal(l.acte, 0); }
  }
  // une décision sans prise posée : tous les U sont des nombres finis, et la Morsure a g_R = 0
  const n = candidatsRivale(monde, azur.id), L = listeCandidats(monde), g = new Float64Array(5);
  assert.ok(n > 0);
  let morsure = false;
  for (let a = 0; a < n; a++) {
    assert.ok(Number.isFinite(L[a].U), `U du candidat ${a} (genre ${L[a].genre}) : ${L[a].U}`);
    if (L[a].genre === G.morsure) { preparerEstimateurs(monde, azur.id); estimer(monde, azur.id, L[a], g); assert.equal(g[3], 0, 'g_R sans prise'); morsure = true; }
  }
  assert.ok(morsure, 'une Morsure candidate');
  monde.tic = 4; deciderRivale(monde, azur.id, sortie());
  assert.ok(Number.isFinite(azur.etatJ2.feuille.U), 'U de la feuille');
  // l'empreinte suit chaque champ neuf
  const { monde: m2, azur: a2 } = faire(), e0 = empreinteMonde(m2);
  for (const [poser, remettre] of [
    // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « a2.etatJ2.prise = 7.5 … = 0 »)
    [() => { a2.etatJ2.prise[1] = 7.5; }, () => { a2.etatJ2.prise[1] = 0; }],
    [() => { a2.etatJ2.prise[3] = 2; }, () => { a2.etatJ2.prise[3] = 0; }],
    [() => { a2.etatJ2.rivale = true; }, () => { a2.etatJ2.rivale = false; }],
    [() => { a2.etatJ2.telegraphes[1].x1 = 3; }, () => { a2.etatJ2.telegraphes[1].x1 = -1; }],
    [() => { a2.etatJ2.telegraphes[1].y1 = 4; }, () => { a2.etatJ2.telegraphes[1].y1 = -1; }],
    [() => { a2.etatJ2.telegraphes[1].acte = 2; }, () => { a2.etatJ2.telegraphes[1].acte = 0; }],
  ]) {
    poser(); assert.notEqual(empreinteMonde(m2), e0, 'l\'empreinte change'); remettre(); assert.equal(empreinteMonde(m2), e0, 'et revient');
  }
  // instantané puis restauration dans un monde neuf : les champs neufs passent, l'empreinte est la même
  a2.etatJ2.prise[1] = 7.5; a2.etatJ2.prise[3] = 2; a2.etatJ2.rivale = true;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « a2.etatJ2.prise = 7.5 »)
  Object.assign(a2.etatJ2.telegraphes[2], { genre: G.coupeEtrangere, x: 5, y: 6, cible: 1, tEffet: 70, x1: 3, y1: 4, acte: 0 });
  Object.assign(a2.etatJ2.telegraphes[3], { genre: G.sort, x: 13, y: 11, cible: 1, tEffet: 80, x1: -1, y1: -1, acte: 2 });
  const s = instantane(m2), { monde: m3, azur: a3 } = faire();
  restaurer(m3, JSON.parse(JSON.stringify(s)));
  assert.deepEqual([...a3.etatJ2.prise], [0, 7.5, 0, 2, 0]); assert.equal(a3.etatJ2.rivale, true);   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « assert.equal(a3.etatJ2.prise, 7.5) »)
  assert.deepEqual({ ...m3.organismes[a3.id].etatJ2.telegraphes[2] }, { genre: G.coupeEtrangere, x: 5, y: 6, cible: 1, tEffet: 70, x1: 3, y1: 4, acte: 0 });
  assert.equal(m3.organismes[a3.id].etatJ2.telegraphes[3].acte, 2);
  assert.equal(empreinteMonde(m3), empreinteMonde(m2));
});

test('rivale : après l\'effet d\'une Morsure revalidée, une Morsure au plus reste en attente, d\'effet à tic + 60', () => {
  // (complète l'essai « la Morsure revalidée à tEffet part », dont l'assertion a été restreinte à la Morsure d'effet 64 par
  // 3dd21de : la décision du tic d'effet peut en poser une seconde)
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  bloc(monde, azur, 10, 10, 12, 12);
  bloc(monde, joueur, 13, 11, 13, 11);
  azur.etatJ2.prise[1] = 100; monde.contactN[11 * monde.L + 12] = 3; monde.tic = 4;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 100 »)
  deciderRivale(monde, azur.id, sortie());
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, sortie());
  const t = azur.etatJ2.telegraphes.filter(x => x.genre === G.morsure);
  assert.ok(t.length <= 1, `${t.length} Morsures en attente`);
  for (const x of t) assert.equal(x.tEffet, 124);
});

// ---------------------------------------------------------------- second passage du J2 (08/12) : décision 44 et mineurs
// de la contre-épreuve du lot R (docs/v2/j2/contre-r.md : N1, N2, D9r)

// Décision 44 : deciderRivales joue, au même tic, (1) les échéances des télégraphes de chaque rivale, dans l'ordre des
// indices ; (2) la décision de chaque rivale, sur l'état figé (aucune action n'est appliquée avant que toutes aient
// décidé) ; (3) les actions, dans l'ordre des indices. L'essai écoute les exécuteurs de commandes et les événements : un
// refus d'échéance est publié avant toute décision, et la première commande jouée vient après les deux décisions.
test('rivales : deciderRivales — échéances, puis toutes les décisions sur l\'état figé, puis les actions dans l\'ordre des indices (décision 44)', () => {
  const { monde, orgs } = duelRivales(); avancer(monde);
  for (let g = 0; g < monde.etatJ2.sansTache.length; g++) monde.etatJ2.sansTache[g] = 1;
  monde.tic = 12;
  // une Morsure de la rivale 2 vient à échéance sur une cellule qui n'est pas à sa cible : son refus est publié
  const l = orgs[1].etatJ2.telegraphes[0];
  l.genre = G.morsure; l.x = 5; l.y = 5; l.cible = 1; l.tEffet = 12;
  for (const o of orgs) o.etatJ2.feuille.U = NaN;
  const ecrites = () => orgs.map(o => !Number.isNaN(o.etatJ2.feuille.U));
  const journal = [];
  for (const type of Object.keys(monde.executeurs)) {
    const f = monde.executeurs[type];
    monde.executeurs[type] = (m, c) => { journal.push(['commande', c.org, ...ecrites()]); return f(m, c); };
  }
  const pousser = monde.evenements.push;
  monde.evenements.push = function (e) { if (e.type === 'refus') journal.push(['refus', e.org, ...ecrites()]); return pousser.call(this, e); };
  const s = new Int32Array(8 * 5);
  const n = deciderRivales(monde, s);
  monde.evenements.push = pousser;
  assert.equal(n, 2, 'les deux rivales agissent');
  assert.deepEqual(journal[0], ['refus', 2, false, false], 'le refus de l\'échéance vient avant toute décision');
  const commandes = journal.filter(j => j[0] === 'commande');
  assert.ok(commandes.length >= 2, `commandes ${JSON.stringify(journal)}`);
  for (const c of commandes) assert.deepEqual(c.slice(2), [true, true], 'chaque action vient après les deux décisions');
  assert.deepEqual(commandes.map(c => c[1]), [...commandes.map(c => c[1])].sort((a, b) => a - b), 'actions dans l\'ordre des indices');
  // la sortie : une ligne de 8 par organisme (genre, x, y, cible, tEffet, x1, y1, acte), images miroir l'une de l'autre
  assert.ok(s[8] > 0 && s[8] === s[16], 'même genre');
  assert.equal(s[9], 119 - s[17], 'x ↔ 119 − x'); assert.equal(s[10], s[18]);
});

// Contre-épreuve du lot R, N1 : un cycle du joueur fermé par des cellules cachées (la veine vue de y = 30 et le tronc caché
// de y = 22). Lire les cellules cachées dans la recherche des points d'articulation ôterait les cellules vues de ce cycle
// des coupes candidates ; ôter une cellule cachée du tronc (28, 22) ouvre le cycle sans rien changer de ce que voit Azur.
test('rivale : un cycle du joueur fermé par des cellules cachées — ôter une cellule cachée du cycle ne change aucune décision (J2-12 e, N1)', () => {
  const jouer = omis => {
    const { monde, A } = scenePonts({ omis, connecteur: true });
    if (omis !== null) assert.equal(A.revele[omis[1] * monde.L + omis[0]], 0, `(${omis}) cachée à Azur`);
    for (let x = 24; x <= 32; x++) assert.equal(A.revele[30 * monde.L + x], 1, `(${x}, 30) vue`);
    const res = [JSON.stringify(coupes(monde, A.id))];
    for (let t = 4; t < 200; t += 10) {
      monde.tic = t; const s = sortie(); deciderRivale(monde, A.id, s);
      res.push([...s].join(','), A.etatJ2.feuille.U, [...A.etatJ2.feuille.g].join(','));
    }
    return res;
  };
  const ref = jouer(null);
  assert.ok(JSON.parse(ref[0]).length >= 4, 'des coupes candidates');
  assert.deepEqual(jouer([28, 22]), ref, 'cellule cachée (28, 22) du cycle ôtée');
});

// Contre-épreuve du lot R, N2 : à tEffet, les échéances sont revalidées et jouées avant la décision du tic ; la décision voit
// donc le monde où la Morsure est partie, et peut en télégraphier une nouvelle au tic même, d'effet à tEffet + 60.
test('rivale : à tEffet, la Morsure part avant la décision du tic, qui peut en télégraphier une nouvelle d\'effet à tEffet + 60 (N2)', () => {
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  bloc(monde, azur, 10, 10, 12, 12);
  bloc(monde, joueur, 13, 11, 13, 11);
  azur.etatJ2.prise[1] = 100; monde.contactN[11 * monde.L + 12] = 3; monde.tic = 4;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 100 »)
  assert.equal(deciderRivale(monde, azur.id, sortie()), G.morsure);
  monde.evenements.length = 0; monde.tic = 64;
  const s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.morsure, 'une nouvelle Morsure au tic de l\'effet');
  assert.equal(s[4], 124);
  const t = azur.etatJ2.telegraphes.filter(x => x.genre === G.morsure).map(x => x.tEffet);
  assert.deepEqual(t, [124], 'la Morsure d\'effet 64 est partie, une seule attend, d\'effet 124');
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.org === azur.id && e.tEffet === 124));
});

// Contre-épreuve du lot R, D9r (§ 8 : aucune allocation dans un tic hors des événements) : une décision qui calcule tous
// ses candidats et ne publie aucun événement n'alloue rien (processus à part, tests/aides/allocations-rivale.mjs).
test('rivale : une décision sans événement n\'alloue rien (1 000 décisions après 6 000 de chauffe, processus à part ; D9r)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', fileURLToPath(new URL('./aides/allocations-rivale.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const l = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(l.evenements, 0, JSON.stringify(l));
  assert.ok(l.genre > 0, `la décision choisit une action : ${JSON.stringify(l)}`);
  assert.equal(l.ramassages, 0, JSON.stringify(l));
  assert.ok(l.nouveaux <= 0, JSON.stringify(l));
});

// Décision 44 (seconde moitié) : la scène duelMiroir pose sansTache = 1 pour tous ses gisements (les taches floues, tirées
// du numéro du gisement, ne sont pas symétriques, et le flair les vise : lot-r.md, § 9, point 3).
test('rivales : duelMiroir pose sansTache = 1 pour tous ses gisements (décision 44)', () => {
  const { monde } = sceneDuelMiroir({ graine: 1 });
  const st = monde.etatJ2.sansTache, n = monde.etat.gisements.length;
  assert.ok(n >= 7);
  for (let g = 1; g < n; g++) assert.equal(st[g], 1, `gisement ${g}`);
});

// ---------------------------------------------------------------- lot R1 du J3 (partie 2 § 2.1, § 2.5 et § 5.1 ; J3-23 a)
// - poidsRivale rend la table du § 2.1 pour les souches 2 (Azur), 3 (Carmin) et 4 (Lichen) ; la souche sauvage garde ses
//   poids égaux ; les données du § 5.1 (carmin, lichen, raid, fusion, troc) sont dans DONNEES_RIVALES.
// - adversairesDe(monde, r, sortie) : le joueur et toutes les autres rivales vivantes, par numéro croissant.
// - À trois souches, une rivale a des candidats sur chaque adversaire à son contact ; entre deux rivales l'Humeur vaut 0
//   (§ 2.7) : elle ne restreint pas les cibles et n'entre pas dans g_P du sort ; un cœur d'une autre rivale à merci reçoit
//   son sort.
// - Sur 6 000 tics à trois souches (tests/aides/trois-souches.mjs) : la feuille (champ 25) porte g_0 à g_4, le genre, la
//   cible, U et le prix à chaque décision ; décisions identiques entre deux processus ; aucune action sur une cellule que
//   la rivale ne voit pas ; et la partie éprouve les trois souches : les rivales se touchent, ont des candidats de Morsure
//   l'une sur l'autre, et au moins une Morsure part sur une autre rivale (contre-r1.md, D1).
// - Le sort, quand la rivale tient des cœurs de plusieurs adversaires au même tic : celui du premier par numéro croissant
//   (Choix du lot R1, lot-r1.md § 1.3, porté au directeur ; contre-r1.md, m1).

test('J3-23 (a) : poidsRivale rend la table du § 2.1 pour les souches 2, 3 et 4 ; les données du § 5.1 sont posées', () => {
  const table = { 2: [1.0, 1.2, 0.6, 0.8, 0.8], 3: [1.4, 0.8, 0.3, 1.2, 0.6], 4: [0.8, 0.6, 1.4, 0, 0.6] };
  for (const [souche, w] of Object.entries(table)) assert.deepEqual([...poidsRivale({ etatJ2: { souche: Number(souche) } })], w, `souche ${souche}`);
  assert.deepEqual([...poidsRivale({ etatJ2: { souche: 1 } })], [1, 1, 1, 1, 1], 'la souche sauvage garde ses poids égaux');
  const D = DONNEES_RIVALES;
  assert.equal(D.carmin.souche, 3); assert.equal(D.carmin.periode, 30);
  assert.equal(D.lichen.souche, 4); assert.equal(D.lichen.periode, 120);
  assert.equal(D.azur.souche, 2); assert.equal(D.azur.periode, 60);
  assert.deepEqual({ ...D.raid }, { poussee: 120, jetons: 3, duree: 360, annonce: 180 });
  assert.deepEqual({ ...D.fusion }, { contactAmi: 5, cellules: 3 });
  assert.deepEqual({ ...D.troc, tailles: [...D.troc.tailles] }, { tailles: [20, 40, 80], plafondHumeur: 3, ouverture: 180, exces: 0.8, manque: 0.5, partLibre: 0.5 });
  assert.ok(Object.isFrozen(D.carmin.poids) && Object.isFrozen(D.lichen.poids) && Object.isFrozen(D.troc.tailles));
});

// quatre organismes : le joueur (1), Azur (2), Carmin (3), le Lichen (4), chacun un bloc de 3 × 3 loin des autres
function mondeQuatre() {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1 });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), O = [joueur];
  for (const [nom, souche] of [['azur', 2], ['carmin', 3], ['lichen', 4]]) {
    const r = creerCorps(monde, { nom }); r.etatJ2.souche = souche; r.etatJ2.rivale = true; O.push(r);
  }
  O.forEach((org, k) => bloc(monde, org, 5 + 14 * k, 5, 7 + 14 * k, 7));
  return { monde, O };
}
const tuer = (monde, org) => { for (let a = org.n - 1; a >= 0; a--) retirer(monde, org.liste[a]); };

test('J3-23 (a) : adversairesDe — le joueur et toutes les autres rivales vivantes, par numéro croissant (partie 2 § 2.5)', () => {
  const { monde, O: [joueur, azur, carmin, lichen] } = mondeQuatre(), s = new Int32Array(ORGANISMES_MAX + 1);
  const adv = o => { s.fill(-7); const n = adversairesDe(monde, o, s); return [...s.subarray(0, n)]; };
  assert.deepEqual(adv(azur.id), [1, 3, 4]);
  assert.deepEqual(adv(carmin.id), [1, 2, 4]);
  assert.deepEqual(adv(lichen.id), [1, 2, 3]);
  // une rivale morte n'est plus un adversaire
  tuer(monde, lichen);
  assert.equal(lichen.n, 0);
  assert.deepEqual(adv(carmin.id), [1, 2]);
  // un organisme vivant qui n'est ni le joueur ni une rivale n'en est pas un
  bloc(monde, lichen, 47, 5, 49, 7); lichen.etatJ2.rivale = false; lichen.etatJ2.souche = 1;
  assert.ok(lichen.n > 0 && !estRivale(monde, lichen.id));
  assert.deepEqual(adv(carmin.id), [1, 2]);
  // le joueur mort : il reste les autres rivales
  tuer(monde, joueur);
  assert.deepEqual(adv(carmin.id), [2]);
  assert.deepEqual(adv(azur.id), [3]);
  // duelMiroir à deux rivales (l'organisme 1 est une rivale, lot R du J2) : chacune a l'autre
  const { monde: m2, orgs } = duelRivales();
  assert.equal(adversairesDe(m2, orgs[0].id, s), 1); assert.equal(s[0], 2);
  assert.equal(adversairesDe(m2, orgs[1].id, s), 1); assert.equal(s[0], 1);
});

// Carmin (x = 12) entre le joueur (x = 11) et Azur (x = 13), trois colonnes de y = 5 à 30 ; les deux cœurs en y = 20
function mondeEntreDeux() {
  const { monde, joueur, azur } = monde0({ notions: ['morsure'] });
  const carmin = creerCorps(monde, { nom: 'carmin' }); carmin.etatJ2.souche = 3; carmin.etatJ2.rivale = true;
  bloc(monde, joueur, 11, 5, 11, 30); bloc(monde, carmin, 12, 5, 12, 30); bloc(monde, azur, 13, 5, 13, 30);
  for (const org of [joueur, azur, carmin]) { org.etat.coeurs.push(nouveauCoeur(monde.K)); org.etat.coeurs[0].cellule = 20 * monde.L + (org === joueur ? 11 : org === carmin ? 12 : 13); }
  return { monde, joueur, azur, carmin };
}
const morsuresPar = (monde, o) => {
  const n = candidatsRivale(monde, o), L = listeCandidats(monde), t = {};
  for (let a = 0; a < n; a++) if (L[a].genre === G.morsure) (t[L[a].cible] ??= []).push(L[a].y);
  for (const k in t) t[k].sort((a, b) => a - b);
  return t;
};

test('J3-23 (a) : à trois souches, une rivale a des candidats de Morsure sur chaque adversaire à son contact ; l\'Humeur envers le joueur ne restreint que ses cibles (§ 2.5, § 2.7)', () => {
  const { monde, joueur, azur, carmin } = mondeEntreDeux();
  assert.deepEqual(morsuresPar(monde, carmin.id), { [joueur.id]: [16, 17, 18, 19, 20, 21, 22, 23], [azur.id]: [16, 17, 18, 19, 20, 21, 22, 23] }, 'H = 0 : les 8 plus proches du cœur de chacun');
  carmin.humeur[0] = -5;
  assert.deepEqual(morsuresPar(monde, carmin.id), { [joueur.id]: [18, 19, 20, 21], [azur.id]: [16, 17, 18, 19, 20, 21, 22, 23] }, 'H = −5 envers le joueur : ses 4 cibles seulement ; entre rivales, l\'Humeur vaut 0');
  // Azur, elle, mord Carmin (son seul adversaire au contact)
  assert.deepEqual(Object.keys(morsuresPar(monde, azur.id)), [String(carmin.id)]);
  // la décision de Carmin, qui a pris de la matière, choisit une Morsure sur l'un des deux, à une cellule qu'elle voit
  carmin.etatJ2.prise[joueur.id] = 100; carmin.etatJ2.prise[azur.id] = 100; monde.contactN[20 * monde.L + 12] = 3;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « carmin.etatJ2.prise = 100 », un cumul pour les deux)
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, carmin.id, s), G.morsure);
  assert.ok(s[3] === joueur.id || s[3] === azur.id, `cible ${s[3]}`);
  assert.equal(carmin.revele[s[2] * monde.L + s[1]], 1);
});

// Carmin entre deux Ponts : la branche du joueur (x = 25) et celle d'Azur (x = 50), chacune finie sur un gisement, sous un
// tronc horizontal en y = 15 ; une cellule de Carmin sous chaque branche (y = 20), son territoire en y = 17. Mutation qui
// doit le faire échouer (N10 de tools/sondes/mutations-r1.mjs) : les coupes du premier adversaire seulement.
test('J3-23 (a) : à trois souches, une rivale a des candidats de coupe étrangère à travers les Ponts vus de chaque adversaire (§ 2.5)', () => {
  const monde = creerMonde({ largeur: 70, hauteur: 40, graine: 1 });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true; carmin.etatJ2.souche = 3; carmin.etatJ2.rivale = true;
  const L = monde.L;
  for (const [org, x0] of [[joueur, 20], [azur, 45]]) {
    poserGisement(monde, { quantite: 50, rayon: 1, x: x0 + 5, y: 18 });
    bloc(monde, org, x0, 15, x0 + 10, 15); bloc(monde, org, x0 + 5, 16, x0 + 5, 18);
    const c = nouveauCoeur(monde.K); c.cellule = 15 * L + x0; c.tresor[0] = 5; org.etat.coeurs.push(c);
    for (let x = x0; x <= x0 + 10; x++) monde.territoire[17 * L + x] = carmin.id;
  }
  bloc(monde, carmin, 25, 20, 25, 20); bloc(monde, carmin, 50, 20, 50, 20);
  const n = candidatsRivale(monde, carmin.id), t = {};
  for (const c of listeCandidats(monde).slice(0, n)) if (c.genre === G.coupeEtrangere) (t[c.cible] ??= []).push([c.x, c.y, c.x1, c.y1]);
  assert.deepEqual(t, { [joueur.id]: [[26, 15, 24, 19]], [azur.id]: [[51, 15, 49, 19]] }, 'une coupe à travers chaque branche, une par adversaire');
});

test('J3-23 (a) : le sort d\'un cœur d\'une autre rivale à merci — g_P = 20 (Humeur 0 entre rivales, § 2.7), annoncé à cette rivale', () => {
  const { monde, joueur, azur, carmin } = mondeEntreDeux();
  carmin.humeur[0] = 5;
  const g = new Float64Array(3);
  sortDuCoeur(monde, carmin.id, joueur.id, g); assert.equal(g[2], 20 + 10 * 5, 'envers le joueur : 20 + 10·H');
  sortDuCoeur(monde, carmin.id, azur.id, g); assert.equal(g[2], 20, 'envers une rivale : 20');
  // un cœur d'Azur à merci de Carmin : la décision de Carmin est son sort
  const m = monde.etatJ2.mercis[0];
  m.org = azur.id; m.coeur = 0; m.attaquant = carmin.id; m.fin = 300;
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, carmin.id, s), G.sort);
  assert.equal(s[3], azur.id); assert.equal(s[1], 13); assert.equal(s[2], 20);
  assert.ok(monde.evenements.some(e => e.type === 'sortAnnonce' && e.org === carmin.id && e.cible === azur.id));
});

// la partie de tests/aides/trois-souches.mjs dans un processus à part ; rend sa ligne JSON
function jouerAPart(T, graine) {
  return new Promise((ok, ko) => {
    const p = spawn('nice', ['-n', '19', process.execPath, fileURLToPath(new URL('./aides/trois-souches.mjs', import.meta.url)), String(T), String(graine)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => (code === 0 ? ok(JSON.parse(out.trim().split('\n').pop())) : ko(new Error(`code ${code} : ${err}`))));
  });
}

// Refondu au lot R5 (décision 102 h). Forme d'avant (lots R1 à R4) : la scène posait les rivales par le seul drapeau, Carmin
// y battait à 60 tics, et l'essai jouait la graine 1 seule ; ses trois dernières assertions étaient
//   assert.ok((a.surRivaleParGenre[G.morsure] ?? 0) >= 1, `Morsures sur une autre rivale : …`);
//   assert.ok(a.cellules.every(n => n > 0), `les trois souches vivent à la fin : …`);
// et les deux Morsures qu'elles voyaient étaient propres à la graine 1 et à la position (87, 68) (décision 102 h). La scène
// est désormais posée par marquerRivale (vraie Carmin, 30 tics) ; la Morsure sur une autre rivale devient « au moins une
// action sur une autre rivale » (Morsure, coupe étrangère ou sort), et une passe sur les graines 1 à 4 exige, à chaque
// graine, des candidats sur une autre rivale (décision 102 h). La vie des trois souches reste exigée à la graine 1 ; à la
// graine 4, Carmin meurt avant 6 000 tics (rapport lot-r5.md). Puis, au même lot, avec le Front commun (J3-24) : à la
// graine 1, le joueur tient plus de 53,33 % des cellules, le Front commun entre et multiplie par 0,25 l'U des candidats sur
// une autre rivale ; aucune action ne part plus sur une autre rivale à cette graine (13 Morsures et 2 coupes sans le Front
// commun, 0 avec, rapport lot-r5.md). Forme d'avant, à la graine 1 :
//   assert.ok(surRivale >= 1, `actions (Morsure, coupe, sort) sur une autre rivale : …`);
// L'essai exige désormais, à la graine 1, que le Front commun soit entré, et la passe des graines 1 à 4 exige au moins une
// action sur une autre rivale en tout. Refondu d'abord après la contre-épreuve de R1 (contre-r1.md,
// D1) : la goutte de Carmin était en (60, 100), loin d'Azur, et `horsVue` ne regardait ni l'Appel d'étendue, ni l'Appel de
// flair, ni la Poussée. Mutation qui doit le faire échouer : N9 de tools/sondes/mutations-r1.mjs.
test('J3-23 (a) : 6 000 tics à trois souches — feuille (champ 25) à chaque décision, décisions identiques entre deux processus, aucune action hors de la vue de la rivale', async () => {
  const [a, b] = await Promise.all([jouerAPart(6000, 1), jouerAPart(6000, 1)]);
  assert.deepEqual(a, b, 'deux processus, mêmes décisions et même monde');
  assert.equal(a.periodeCarmin, 30, 'la vraie Carmin (marquerRivale) : pouls de 30 tics');
  assert.equal(a.decisions, 1200, `les deux rivales décident à chaque tic ≡ 2 (mod 10) : ${JSON.stringify(a)}`);
  assert.ok(a.actions > 0, 'des actions');
  assert.equal(a.feuilles, a.decisions - (a.parGenre[G.sort] ?? 0), 'une feuille par décision (hors sort)');
  assert.equal(a.feuillesFausses, 0, JSON.stringify(a.feuillesDetail));
  assert.equal(a.horsVue, 0, JSON.stringify(a.horsVueDetail));
  // la partie éprouve les trois souches : candidats de Morsure sur une autre rivale, et des actions qui partent
  assert.ok(a.candidats.morsureRivale > 0, `candidats de Morsure sur une autre rivale : ${JSON.stringify(a.candidats)}`);
  assert.ok(a.candidats.decisionsSurRivale > 0, `décisions avec un candidat sur une autre rivale : ${JSON.stringify(a.candidats)}`);
  assert.ok(a.frontCommun.entrees >= 1 && a.frontCommun.decisionsActif > 0, `le Front commun entre : ${JSON.stringify(a.frontCommun)}`);
  assert.ok(a.cellules.every(n => n > 0), `les trois souches vivent à la fin : ${a.cellules}`);
});

// Décision 102 (h) : la scène de la vraie Carmin, graines 1 à 4 — à chaque graine, des candidats sur une autre rivale
// (Morsure ou coupe étrangère) et des décisions qui en ont ; feuilles justes et rien hors de la vue de la rivale ; et, sur
// les quatre graines, au moins une action (Morsure, coupe étrangère, sort) sur une autre rivale (venue de l'essai de la
// graine 1 ci-dessus, avec le Front commun).
test('J3-23 (a), décision 102 (h) : graines 1 à 4, la vraie Carmin a des candidats sur une autre rivale à chaque graine', async () => {
  const parties = [];
  for (const paire of [[1, 2], [3, 4]]) parties.push(...await Promise.all(paire.map(g => jouerAPart(6000, g))));
  parties.forEach((a, k) => {
    const g = k + 1, c = a.candidats;
    assert.equal(a.periodeCarmin, 30, `graine ${g} : Carmin à 30 tics`);
    assert.ok(c.morsureRivale + c.coupeRivale > 0, `graine ${g} : candidats sur une autre rivale : ${JSON.stringify(c)}`);
    assert.ok(c.decisionsSurRivale > 0, `graine ${g} : décisions avec un candidat sur une autre rivale : ${JSON.stringify(c)}`);
    assert.equal(a.feuillesFausses, 0, `graine ${g} : ${JSON.stringify(a.feuillesDetail)}`);
    assert.equal(a.horsVue, 0, `graine ${g} : ${JSON.stringify(a.horsVueDetail)}`);
  });
  const surRivale = parties.reduce((t, a) => t + [G.morsure, G.coupeEtrangere, G.sort].reduce((u, g) => u + (a.surRivaleParGenre[g] ?? 0), 0), 0);
  assert.ok(surRivale >= 1, `actions sur une autre rivale, graines 1 à 4 : ${JSON.stringify(parties.map(a => a.surRivaleParGenre))}`);
});

// Carmin tient à merci un cœur d'Azur (2) et un cœur du joueur (1) au même tic : le sort porte sur le joueur, premier
// adversaire par numéro croissant, même si la merci d'Azur est rangée avant (Choix du lot R1, lot-r1.md § 1.3 ; porté au
// directeur après la contre-épreuve, m1). Et Azur, tenant le joueur (1) et Carmin (3), porte son sort sur le joueur.
// Mutation qui doit le faire échouer : N14 de tools/sondes/mutations-r1.mjs (MD de la contre-épreuve : la boucle des
// adversaires décroissante).
test('J3-23 (a) : deux cœurs à merci de deux adversaires au même tic — le sort porte sur le premier adversaire par numéro croissant', () => {
  const { monde, joueur, azur, carmin } = mondeEntreDeux();
  const M = monde.etatJ2.mercis;
  Object.assign(M[0], { org: azur.id, coeur: 0, attaquant: carmin.id, fin: 300 });
  Object.assign(M[1], { org: joueur.id, coeur: 0, attaquant: carmin.id, fin: 300 });
  monde.tic = 4; let s = sortie();
  assert.equal(deciderRivale(monde, carmin.id, s), G.sort);
  assert.equal(s[3], joueur.id, 'Carmin : le joueur (1) avant Azur (2)'); assert.equal(s[1], 11); assert.equal(s[2], 20);
  assert.ok(monde.evenements.some(e => e.type === 'sortAnnonce' && e.org === carmin.id && e.cible === joueur.id));
  assert.ok(!monde.evenements.some(e => e.type === 'sortAnnonce' && e.cible === azur.id), 'un seul sort par décision');
  // Azur tient le joueur (1) et Carmin (3)
  monde.evenements.length = 0;
  Object.assign(M[0], { org: carmin.id, coeur: 0, attaquant: azur.id, fin: 300 });
  Object.assign(M[1], { org: joueur.id, coeur: 0, attaquant: azur.id, fin: 300 });
  monde.tic = 2; s = sortie();
  assert.equal(deciderRivale(monde, azur.id, s), G.sort);
  assert.equal(s[3], joueur.id, 'Azur : le joueur (1) avant Carmin (3)');
});
