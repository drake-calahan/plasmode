// Tâche S1-2a2 du sprint S1 (décision 158 b et e du J3 ; rapport docs/v2/s1/lot-s1-2a2.md) : Déplacer le cœur s'ouvre à l'acte I, à Premier
// contact et à La lampe, une aide ; son prix et sa règle (J3-83, tests/deplacer-coeur.test.mjs) ne changent pas.
//   (1) la notion est ouverte à Premier contact et à La lampe, fermée à l'Éveil et au Détour ; un monde de l'acte I qui n'en nomme aucune
//       (`notions` null : il ouvre tout) la garde fermée, comme avant ; les autres notions de l'acte II restent fermées à l'acte I, même nommées ;
//   (2) à Premier contact : un pas par seconde, 2 S par pas pris au trésor, coeurDeplace { cause: commande } ; hors du corps, refusée ;
//   (3) un journal sans cette commande se rejoue au bit près, l'aide ouverte ou non ;
//   (4) sansS1 l'ôte des lieux de l'acte I, et la laisse au Dédale ;
//   (6) (décision 164 g, tâche S1-2a3) affamé, le cœur ordonné marche gratuitement à Premier contact, au rythme de sa marche de faim ; à La
//       lampe, où il reste en place, il paie, comme avant ;
//   (5) l'écran la montre : la feuille du cœur porte [Déplacer le cœur], là seulement où elle est ouverte ; l'automate à l'écran la joue.
// Mutations qui doivent faire échouer un essai : toutes les notions de l'acte II ouvertes à l'acte I dès qu'un lieu les nomme ; la notion
// ouverte aussi quand le monde n'en nomme aucune ; l'aide oubliée à La lampe ; sansS1 qui la garde ; l'aide ouverte change une partie sans elle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, empreintePartie, evenements, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { notionOuverte, NOTIONS_ACTE_II } from '../src/logique/commandes.js';
import { PRIX_PAS_COEUR, distanceDansCorps } from '../src/logique/coeur.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { feuilleDe } from '../src/interface/hud.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { lireLieu } from './aides/s1.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';

const OUVERTS = ['contact', 'lampe'], FERMES = ['eveil', 'detour'], refus = ev => ev.filter(e => e.type === 'refus' && e.org === 1);
const sansAide = d => { const c = structuredClone(d); c.aides = c.aides.filter(n => n !== 'deplacerCoeur'); return c; };

test('158 e (1) : Déplacer le cœur est ouvert à Premier contact et à La lampe, fermé à l\'Éveil et au Détour, et dans tout monde de l\'acte I qui n\'en nomme aucune ; soin, citerne, troc et les autres notions de l\'acte II y restent fermées même nommées', () => {
  for (const nom of OUVERTS) { const M = chargerLieu(lireLieu(nom), { graine: 1 }); assert.equal(M.etat.acte, 1, nom); assert.equal(notionOuverte(M, 'deplacerCoeur'), true, nom); }
  for (const nom of FERMES) assert.equal(notionOuverte(chargerLieu(lireLieu(nom), { graine: 1 }), 'deplacerCoeur'), false, nom);
  const M = chargerLieu(lireLieu('contact'), { graine: 1 }), notions = M.notions;
  M.notions = null; assert.equal(notionOuverte(M, 'deplacerCoeur'), false, 'un monde de l\'acte I qui ouvre tout');
  M.etat.acte = 2; assert.equal(notionOuverte(M, 'deplacerCoeur'), true, 'à l\'acte II, qui ouvre tout'); M.etat.acte = 1;
  const autres = NOTIONS_ACTE_II.filter(n => n !== 'deplacerCoeur');
  M.notions = [...notions, ...autres];
  for (const n of [...autres, 'vouer']) assert.equal(notionOuverte(M, n), false, `${n} à l'acte I`);
});

test('158 e (2) : à Premier contact, le cœur ordonné fait un pas par seconde, 2 S par pas pris à son trésor, par le plus court chemin de son corps ; une cible sans passage est refusée ; à l\'Éveil, « notion fermée »', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[0];
  // (sans ordre, son corps reste une tache de 2 pas de rayon : un Appel l'étire d'abord)
  soumettreJoueur(P, { type: 'appeler', x: 43, y: 56, typeAppel: 'etendue' });
  let depart = H.cellule, cible = -1, pas = 0;
  for (let t = 0; t < 1200 && pas < 6; t++) {
    avancerPartie(P, 1);
    if (t % 10 !== 5) continue;
    depart = H.cellule; pas = 0;
    for (let a = 0; a < org.n; a++) { const d = distanceDansCorps(M, org, depart, org.liste[a]); if (d > pas) { pas = d; cible = org.liste[a]; } }
  }
  evenements(P);
  assert.ok(pas >= 6, `le corps s'étend à ${pas} pas`); assert.equal(refus(evenements(P)).length, 0);
  // (décision 164 g) refondu une fois ; forme d'avant : la ligne suivante seule ; un cœur affamé marche désormais gratuitement, un pas par pouls
  // (essai 6) : ici, il n'a jamais faim
  org.P.faimCoeur = -1e9; H.faim = 0;
  H.tresor[0] = 100; H.repu[0] = 1;   // (repu : rien n'entre au trésor pendant la marche ; son plafond ne le rogne pas)
  soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: cible % M.L, y: Math.floor(cible / M.L) });
  const marche = [], avant = H.tresor[0]; let vu = null;
  for (let t = 0; t < 10 * (pas + 2); t++) { avancerPartie(P, 1); for (const e of evenements(P)) { if (e.type === 'coeurDeplace' && e.org === 1) marche.push(e); if (e.type === 'refus' && e.org === 1) vu = e; } }
  assert.equal(vu, null, JSON.stringify(vu));
  assert.equal(marche.length, pas); assert.ok(marche.every(e => e.cause === 'commande' && e.tic % 10 === 9), JSON.stringify(marche.slice(0, 3)));
  assert.equal(H.cellule, cible); assert.equal(H.deplacement.actif, 0);
  assert.ok(H.tresor[0] <= avant - pas * PRIX_PAS_COEUR + 1e-9, `trésor ${avant} → ${H.tresor[0]} pour ${pas} pas`);
  // (décisions 230 a et 231 1, lot T3-1) refondu une fois ; forme d'avant : « hors de son corps : le milieu du flocon d'Azur », (92, 57), refusé « cible invalide ». Tout sol qu'un passage relie au
  // corps se vise désormais, et Azur, que le joueur n'a pas vue, ne se trahit pas : l'ordre est pris, et le cœur attend au bout de son corps ; un mur reste refusé
  soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: 92, y: 57 }); avancerPartie(P, 1);
  assert.deepEqual([refus(evenements(P)).map(e => e.raison), H.deplacement.actif, H.deplacement.x, H.deplacement.y], [[], 1, 92, 57]);
  const mur = M.mur.indexOf(1); assert.ok(mur >= 0);
  soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: mur % M.L, y: (mur - mur % M.L) / M.L }); avancerPartie(P, 1);
  assert.deepEqual(refus(evenements(P)).map(e => e.raison), ['cible invalide']);
  const E = creerPartie(lireLieu('eveil'), { graine: 1 }), c = mondeDe(E).organismes[1].etat.coeurs[0].cellule, L = mondeDe(E).L;
  soumettreJoueur(E, { type: 'deplacerCoeur', coeur: 0, x: c % L, y: Math.floor(c / L) }); avancerPartie(E, 1);
  // (ce refus-là ne nomme pas d'organisme : la notion passe avant tout autre examen)
  assert.deepEqual(evenements(E).filter(e => e.type === 'refus').map(e => [e.commande, e.raison]), [['deplacerCoeur', 'notion fermée']]);
});

test('158 e (3) : les mêmes commandes, sans celle-là, se rejouent au bit près, l\'aide ouverte ou non (Premier contact et La lampe, 900 tics)', () => {
  for (const nom of OUVERTS) {
    const d = lireLieu(nom); assert.ok(d.aides.includes('deplacerCoeur'), `${nom} : ${d.aides}`);
    const e = [d, sansAide(d)].map(source => { const P = creerPartie(source, { graine: 2 }); soumettreJoueur(P, { type: 'appeler', x: d.gisements[1].x, y: d.gisements[1].y, typeAppel: 'etendue' }); for (let t = 0; t < 900; t++) avancerPartie(P, 1); return empreintePartie(P); });
    assert.equal(e[0], e[1], nom);
  }
});

test('158 e (4) : sansS1 ôte Déplacer le cœur des lieux de l\'acte I, comme les notions du sprint, et le laisse au Dédale, qui l\'avait avant', () => {
  for (const nom of OUVERTS) { assert.ok(lireLieu(nom).aides.includes('deplacerCoeur'), nom); assert.ok(!sansS1(lireLieu(nom)).aides.includes('deplacerCoeur'), nom); }
  assert.ok(sansS1(lireLieu('dedale')).notions.includes('deplacerCoeur'), 'dedale');
});

test('158 e (5) : à l\'écran, la feuille du cœur porte [Déplacer le cœur] là où la notion est ouverte, et là seulement', () => {
  const vue = creerLecteur().lire(trameEveil({ corps: goutte(52, 52, 3), coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0] }] }));
  const boutons = notions => (feuilleDe(vue, { genre: 'coeur', rang: 0 }, { notions })?.decisions ?? []).map(d => d.nom);
  for (const nom of OUVERTS) { const d = lireLieu(nom); assert.deepEqual(boutons([...d.notions, ...d.aides]), ['deplacerCoeur'], nom); }
  for (const nom of FERMES) { const d = lireLieu(nom); assert.deepEqual(boutons([...d.notions, ...(d.aides ?? [])]), [], nom); }
});

// (décision 191 a : l'essai disait qu'à La lampe, où le cœur reste en place, le même ordre attendait 2 S ; « pas gratuits s'il a faim » vaut maintenant partout.
// Ce qui attend 2 S est le cœur qui n'a pas faim, dans les deux lieux)
test('164 g (6) et 191 (a) : un cœur affamé sans trésor va où on lui dit, gratuitement, un pas tous les 60 tics, à Premier contact comme à La lampe ; sans faim, le même ordre attend 2 S', () => {
  const vus = {};
  for (const nom of OUVERTS) for (const faim of [true, false]) {
    const P = creerPartie(lireLieu(nom), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[0], g = lireLieu(nom).gisements[1];
    soumettreJoueur(P, { type: 'appeler', x: g.x, y: g.y, typeAppel: 'etendue' }); avancerPartie(P, 605);
    let cible = -1; for (let a = 0; a < org.n; a++) if (distanceDansCorps(M, org, H.cellule, org.liste[a]) === 2) cible = org.liste[a];
    assert.ok(cible >= 0, nom); evenements(P);
    org.P.faimCoeur = faim ? 1e9 : -1e9; org.P.prelevement[0] = 0; H.faim = faim ? 3 : 0; H.tresor[0] = 0;
    soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: cible % M.L, y: Math.floor(cible / M.L) });
    const pas = []; for (let t = 0; t < 130; t++) { avancerPartie(P, 1); for (const e of evenements(P)) if (e.type === 'coeurDeplace' && e.org === 1) pas.push([e.tic, e.cause]); }
    vus[`${nom}, ${faim ? 'affamé' : 'sans faim'}`] = { pas, arrive: H.cellule === cible, tresor: H.tresor[0] };
  }
  const va = { pas: [[659, 'commande'], [719, 'commande']], arrive: true, tresor: 0 }, attend = { pas: [], arrive: false, tresor: 0 };
  assert.deepEqual(vus, { 'contact, affamé': va, 'contact, sans faim': attend, 'lampe, affamé': va, 'lampe, sans faim': attend });
});
