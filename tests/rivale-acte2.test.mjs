// J3-85 (champ 39) et J3-88 (rivale, épingle avec proposition) : la feuille de la rivale de l'acte II (cahier du jalon 3,
// partie 5 § 2.3, § 10.A ; lot I4).
// - J3-85 (39) : relationsDe (vue-ecran.js) lit chaque colonne du champ 39 d'une trame fabriquée (clé `j3.relations` de
//   tests/aides/fabrique-trame.mjs) ; une ligne sans organisme rend null ; sur la scène du Troc (tests/aides/troc.mjs,
//   partie.js), la trame écrite par la logique donne l'Humeur, les besoins v_k et le Pacte de la rivale tels que la
//   logique les tient.
// - J3-88 (rivale) : toucher une cellule de la rivale à l'acte II (le champ 39 non vide) ouvre une feuille qui dit
//   l'Humeur, le Pacte (fin), le Front commun et les besoins v_k en mots, et porte [Morsure], [Traiter] (à merci),
//   [Troc], [Tribut], [Pacte], [Fusionner] selon les notions ouvertes ; à l'acte I (le champ 39 à 0) la feuille reste celle
//   du J2.
// - J3-88 (épingle avec proposition) : l'épingle de genre 11 (champ 24) dit la proposition du champ 39 vue du joueur (ce
//   qu'il reçoit, ce qu'il donne), le décompte de la fenêtre en secondes, les cinq pulsions et l'action préparée (champ
//   25), et porte [Accepter] tant que la fenêtre est ouverte et la notion troc ouverte.
// - Hauteur : chaque feuille tient dans 200 px en paysage (823 × 707) et 344 px en portrait (369 × 905), mesurée comme
//   au test J3-88 (gisement) de tests/feuilles-acte2.test.mjs (8 px par signe, lignes de 17 px, titres de 20 px, boutons
//   de 48 px séparés de 6 px, marges de 10 et 14 px) ; au-delà de 3 boutons sans aperçu, les boutons se rangent en grille
//   (data-grille="2" : 2 colonnes en paysage, 3 en portrait, Choix du lot I4) ; ses textes passent le lexique.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { valeurNutriment } from '../src/logique/troc.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { feuilleDe, STYLE } from '../src/interface/hud.js';
import { relationsDe, frontCommunDe, contactAvec } from '../src/interface/vue-ecran.js';
import { feuilleRivale as texteRivaleActe1 } from '../src/interface/textes/acte1.js';
import { duree } from '../src/interface/textes/eveil.js';
import { relever } from './aides/lexique.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { vueRivale, CARTE_SANS_CONTACT, RELATION, TOUTES, hauteurFeuille, textesFeuille } from './aides/rivale-acte2.mjs';
import { poserTresor, NOTIONS_TROC } from './aides/troc.mjs';

const lecteur = creerLecteur();

test('J3-85 (39) : relationsDe lit chaque colonne du champ 39 d\'une trame fabriquée ; une ligne sans organisme rend null', () => {
  const v = vueRivale({ relations: [RELATION, null, [0, -1, 7000, 1, 500, 420, 0, 0, 0, 0, -1, 0, 2, 33, 640, 0, 0, 2, -1]] });
  assert.deepEqual(relationsDe(v, 2), {
    org: 2, humeur: 3, pacteFin: 5400, pacteRompuFin: -1, frontCommun: { actif: true, seuil: 0.5, part: 0.42 },
    propose: { k1: 1, x: 40, k2: 0, y: 12, fin: 780, reste: 180 }, dons: 2, raid: null, contactAmi: 4, besoins: [2, 1, -1],
  });
  assert.equal(relationsDe(v, 3), null, 'la ligne de l\'organisme 3 est vide');
  const r4 = relationsDe(v, 4);
  assert.deepEqual(r4.raid, { phase: 2, pont: 33, tA: 640 }, 'le raid de l\'organisme 4');
  assert.equal(r4.propose, null, 'aucune proposition ouverte (fin −1)');
  assert.equal(r4.pacteRompuFin, 7000);
  for (const org of [0, 1, 6, 2.5]) assert.equal(relationsDe(v, org), null, `organisme ${org}`);
  assert.deepEqual(frontCommunDe(v), { actif: true, seuil: 0.5, part: 0.42 });
  // la proposition dont la fin est passée n'est plus ouverte
  assert.equal(relationsDe(vueRivale({ tic: 780 }), 2).propose, null, 'à tic = fin, plus de proposition');
  // l'acte I : le champ 39 à 0 partout
  const v1 = vueRivale({ relations: null });
  for (const org of [2, 3, 4, 5]) assert.equal(relationsDe(v1, org), null, `acte I, organisme ${org}`);
  assert.equal(frontCommunDe(v1), null);
  // la sortie reprise d'un appel à l'autre
  const s = {}, a = relationsDe(v, 2, s), b = relationsDe(v, 4, s);
  assert.equal(a, s); assert.equal(b, s); assert.equal(s.org, 4);
  // le contact : la plus petite cellule du joueur voisine (4 voisins) d'une cellule de la rivale, comme la logique
  assert.equal(contactAvec(v, 2), 1 * 12 + 4);
  assert.equal(contactAvec(vueRivale({ carte: CARTE_SANS_CONTACT }), 2), -1);
  // la fabrique refuse une cinquième ligne
  assert.throws(() => fabriquerTrame({ W: 12, H: 8, j3: { relations: [[], [], [], [], []] } }), RangeError);
});

test('J3-85 (39) : sur la scène du Troc, la trame écrite par la logique donne à relationsDe l\'Humeur, le Pacte et les besoins de la rivale', () => {
  const P = PARTIE.creerPartie({ scene: 'lichen', lumiere: 0, notions: [...NOTIONS_TROC] }, { graine: 1 });
  PARTIE.avancerPartie(P, 30);
  const m = PARTIE.mondeDe(P), [, joueur, lichen] = m.organismes;
  poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
  // (correction avant le code : la trame s'écrit à la fin du tic ; l'Humeur posée hors du tic n'y est qu'au tic suivant,
  // et l'essai compare à l'état de la logique à ce tic. Forme d'avant : « lichen.humeur[0] = 2; const tr =
  // PARTIE.prendreTrame(P), … ; assert.equal(r.humeur, 2); »)
  lichen.humeur[0] = 2;
  PARTIE.avancerPartie(P, 1);
  const tr = PARTIE.prendreTrame(P), v = lecteur.lire(tr.buffer), r = relationsDe(v, 2);
  PARTIE.rendreTrame(P, tr.buffer);
  assert.ok(r !== null, 'une ligne pour la rivale');
  assert.equal(r.humeur, lichen.humeur[0]);
  assert.ok(r.humeur >= 1, `l'Humeur posée tient (${r.humeur})`);
  assert.equal(r.pacteFin, lichen.etatJ2.pacte.fin);
  assert.equal(r.besoins[0], valeurNutriment(m, lichen, 0), 'v_0');
  assert.equal(r.besoins[1], valeurNutriment(m, lichen, 1), 'v_1');
  assert.equal(r.besoins[2], -1, 'K = 2 : M hors jeu');
  assert.equal(relationsDe(v, 3), null, 'aucun organisme 3');
});

const texteDecisions = f => f.decisions.map(d => d.nom);

test('J3-88 (rivale) : à l\'acte II, la feuille dit l\'Humeur, le Pacte, le Front commun et les besoins, et porte les boutons des notions ouvertes', () => {
  const v = vueRivale(), f = feuilleDe(v, { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES });
  // (correction avant le code : la ligne de la proposition passe sous Pourquoi, plus large que Vu en paysage, pour tenir
  // les 200 px. Forme d'avant : « f.vu, ['Lichen · 6 cellules', `Humeur + 3 · Pacte ${duree(4800)}`, 'Elle propose un
  // Troc · encore 18 s'] » et « f.pourquoi, ['Elle prépare : Appel', 'Front commun : …', 'Ses besoins : …'] »)
  // (refondu par le lot I4c, décision 141 d : la grammaire U1, la situation en mots d'abord, puis les chiffres ;
  // tests/feuilles-u1-acte2.test.mjs. Forme d'avant : « f.vu, ['Lichen · 6 cellules', `Humeur + 3 · Pacte ${duree(4800)}`] »)
  // (corrections après la contre-épreuve d'I4c, M1 : sans la borne du report de campagne. Forme d'avant : « f.vu,
  // ['Lichen : en Pacte avec toi', '6 cellules · Humeur + 3 · au plus + 5', `Pacte : encore ${duree(4800)}`] »)
  // (refondu au lot S1-1b, décision 153 c : « cellules vues » ; forme d'avant : « '6 cellules · Humeur + 3' »)
  assert.deepEqual(f.vu, ['Lichen : en Pacte avec toi', '6 cellules vues · Humeur + 3', `Pacte : encore ${duree(4800)}`]);
  assert.deepEqual(f.pourquoi, ['Elle propose un Troc · encore 18 s', 'Elle prépare : Appel', 'Front commun : ta part 0,42 / seuil 0,50', 'Ses besoins : S en manque · P en prend']);
  assert.deepEqual(texteDecisions(f), ['morsure', 'troc', 'tribut', 'pacte', 'fusionner']);
  assert.deepEqual(f.decisions.map(d => d.texte), ['Morsure', 'Troc', 'Tribut', 'Pacte', 'Fusionner']);
  // à merci : [Traiter] après [Morsure]
  assert.deepEqual(texteDecisions(feuilleDe(vueRivale({ merci: true }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES })),
    ['morsure', 'traiter', 'troc', 'tribut', 'pacte', 'fusionner']);
  // chaque bouton seulement si sa notion est ouverte
  for (const n of ['troc', 'tribut', 'pacte', 'fusionner']) {
    assert.deepEqual(texteDecisions(feuilleDe(v, { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: ['appel', n] })), [n], n);
  }
  // sans Pacte, ni Front commun actif, ni proposition, ni besoin en jeu : les lignes se taisent
  const nu = [0, -1, -1, 0, 500, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1];
  const g = feuilleDe(vueRivale({ relations: [nu], humeur: -2, intentions: [] }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES });
  // (refondu par le lot I4c. Forme d'avant : « g.vu, ['Lichen · 6 cellules', 'Humeur − 2'] »)
  // (corrections après la contre-épreuve d'I4c, M1. Forme d'avant : « g.vu, ['Lichen : ta rivale', '6 cellules · Humeur
  // − 2 · au plus + 5'] »)
  // (153 c, comme plus haut ; forme d'avant : « 6 cellules · … »)
  assert.deepEqual(g.vu, ['Lichen : ta rivale', '6 cellules vues · Humeur − 2']);
  assert.deepEqual(g.pourquoi, ['Elle prépare : Appel', 'Ses besoins : S n\'en veut pas · P n\'en veut pas']);
  // un Pacte rompu
  const rompu = [...nu]; rompu[F.RL_PACTE_ROMPU] = 900;
  // (refondu par le lot I4c. Forme d'avant : « ….vu[1], `Humeur + 3 · Pacte rompu ${duree(300)}` »)
  // (corrections après la contre-épreuve d'I4c, M1. Forme d'avant : « ….vu, ['Lichen : Pacte rompu', '6 cellules · Humeur
  // + 3 · au plus + 5', `Pacte rompu : encore ${duree(300)}`] »)
  // (153 c, comme plus haut ; forme d'avant : « 6 cellules · … »)
  assert.deepEqual(feuilleDe(vueRivale({ relations: [rompu] }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES }).vu, ['Lichen : Pacte rompu', '6 cellules vues · Humeur + 3', `Pacte rompu : encore ${duree(300)}`]);
  // l'Humeur vient du champ 23, comme au J2 (la colonne RL_HUMEUR la répète)
  // l'acte I (champ 39 à 0) : la feuille du J2, sans les boutons de l'acte II
  const a1 = feuilleDe(vueRivale({ relations: null }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES });
  assert.deepEqual(texteDecisions(a1), ['morsure']);
  // (refondu au lot S1-1d, § 3.4 : la feuille de l'acte I dit à qui va l'Humeur et sa borne ; forme d'avant : le texte sans
  // `u1`, « Humeur + 3 »)
  assert.deepEqual(a1.vu, texteRivaleActe1({ souche: 4, cellules: 6, humeur: 3, pulsions: [10, 20, 30, 40, 50], genre: 2, U: 12, prix: 4, u1: true }).vu);
});

test('J3-88 (épingle avec proposition) : la proposition vue du joueur, son décompte, les pulsions, l\'action préparée ; [Accepter] dans la fenêtre', () => {
  const v = vueRivale(), f = feuilleDe(v, { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES });
  const acte1 = texteRivaleActe1({ souche: 4, cellules: 6, humeur: 3, pulsions: [10, 20, 30, 40, 50], genre: 2, U: 12, prix: 4 });
  assert.deepEqual(f.vu, ['Lichen te propose un Troc · encore 18 s', 'Tu reçois 40 P, tu donnes 12 S']);
  assert.deepEqual(f.pourquoi, [acte1.pourquoi[0], 'Elle prépare : Appel']);
  assert.deepEqual(texteDecisions(f), ['accepter']);
  assert.equal(f.decisions[0].texte, 'Accepter');
  assert.deepEqual(texteDecisions(feuilleDe(v, { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: ['appel', 'morsure'] })), [], 'sans la notion troc');
  // la fenêtre fermée (tic = fin) : plus de bouton, la feuille le dit
  const ferme = feuilleDe(vueRivale({ tic: 780 }), { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES });
  assert.deepEqual(ferme.vu, ['Lichen ne propose plus de Troc']);
  assert.deepEqual(texteDecisions(ferme), []);
  // une épingle d'un autre genre (Appel, 2) garde la feuille du J2
  const autre = feuilleDe(vueRivale({ intentions: [[2, 2, 6, 2, 0, 700]] }), { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES });
  assert.deepEqual(texteDecisions(autre), []);
  assert.match(autre.vu[0], /^Appel de Lichen/);
});

test('J3-88 (rivale, épingle) : les feuilles tiennent dans 200 px en paysage et 344 px en portrait ; leurs textes passent le lexique ; la grille de plus de 3 boutons', () => {
  assert.ok(STYLE.includes('.hud .feuille-j2[data-grille="2"] section.decision > div { display: grid; grid-template-columns: repeat(2, max-content); gap: 6px; }'), 'la grille de 2 colonnes');
  // Forme d'avant : `repeat(3, max-content)`, « au portrait, 3 colonnes ». (Décision 197 e, la réunion de T2b) trois à 390 px, comme avant ; plus si la fenêtre est plus large : à 823 × 966, [Poussée] tombait sous le bas de la feuille.
  assert.ok(STYLE.includes('.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.decision > div { grid-template-columns: repeat(auto-fill, minmax(96px, max-content)); }'), 'au portrait, autant de colonnes de 96 px que la feuille en tient');
  assert.ok(STYLE.includes('.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.vu { flex: 1 0 100%; }'));
  assert.ok(STYLE.includes('.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.decision { flex: 1 0 100%; order: 2; }'));
  // les cas les plus longs : à merci (6 boutons), Pacte et Pacte rompu, de grands nombres
  const long = [...RELATION]; long[F.RL_PACTE_ROMPU] = 99999; long[F.RL_PACTE] = 99999; long[F.RL_X] = 80; long[F.RL_Y] = 9999; long[F.RL_FIN] = 2400;
  const cas = [
    feuilleDe(vueRivale({ merci: true }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES }),
    feuilleDe(vueRivale({ merci: true, relations: [long], humeur: -10 }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES }),
    feuilleDe(vueRivale(), { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES }),
    feuilleDe(vueRivale({ relations: [long] }), { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES }),
  ];
  for (const [k, f] of cas.entries()) {
    assert.ok(f, `cas ${k}`);
    assert.deepEqual(textesFeuille(f).flatMap(t => relever(t)), [], `lexique, cas ${k} : ${JSON.stringify(textesFeuille(f))}`);
    for (const forme of ['paysage', 'portrait']) {
      const [h, place] = hauteurFeuille(f, forme);
      assert.ok(h <= place, `cas ${k}, ${forme} : ${h} px ≤ ${place} px (${JSON.stringify(f.vu)} ; ${JSON.stringify(f.pourquoi)})`);
    }
  }
});

// ---------------------------------------------------------------- lot I4, paire B : les feuilles de Troc et de Tribut
// La feuille de Troc à chaque étape (partie 5 § 3.2) : étape 1, pour chaque nutriment en jeu, ton trésor (le cœur qui
// traite, champ 11) et le besoin de la rivale en mots (champ 39) ; étape 2, [‹] et [20] [40] [80], grisés au-delà du
// trésor ; étape 3, [‹] et les autres nutriments, avec le trésor visible de la rivale (S : champ 23) ou son besoin ;
// étape 4, y du champ 45, l'effet sur l'Humeur (champ 31, AF_HUMEUR), la raison d'un refus prévu, [‹] ; étape 5,
// « envoyé », puis l'issue (Troc fait, ou le refus et [Refaire]). Sans contact (étapes 1 à 3) : « pas de contact »,
// boutons grisés. La feuille du Tribut : un bouton par nutriment en jeu et par montant, grisé au-delà du trésor.
// [Confirmer] du fantôme est grisé (confirmerInactif, hud.js) quand le contrôle le refuserait : Troc sans aperçu ou
// avec un refus prévu ; Tribut, Pacte, Fusionner, Accepter avec un refus prévu.
import { confirmerInactif } from '../src/interface/hud.js';

const troc = (etape, plus = {}) => ({ genre: 'troc', org: 2, leve: false, puces: [], etape, ...plus });
const noms = f => f.decisions.map(d => (d.k === undefined ? d.nom : `${d.nom} ${d.k}`));
const inactifs = f => f.decisions.filter(d => d.inactif).map(d => (d.k === undefined ? d.nom : `${d.nom} ${d.k}`));

test('J3-88 (Troc) : la feuille de Troc à chaque étape dit les chiffres de leurs champs ; sans contact, « pas de contact » et boutons grisés', () => {
  const v = vueRivale(), o = { notions: TOUTES };
  const f1 = feuilleDe(v, troc(1), o);
  // (refondu par le lot I4c, décision 141 d : la question ou l'issue d'abord, l'étape ensuite, à chaque étape ci-dessous.
  // Forme d'avant : l'étape d'abord, « f1.vu, ['Troc avec Lichen · étape 1 sur 5', 'Quel nutriment donnes-tu ?'] », et
  // de même pour f2, f3, f4, f5, f5ok, f5r ; « f.vu[1], 'pas de contact' » sans contact ; « f.vu, ['Tribut à Lichen',
  // 'Que lui donnes-tu ?'] » pour le Tribut)
  assert.deepEqual(f1.vu, ['Quel nutriment donnes-tu ?', 'Troc avec Lichen · étape 1 sur 5']);
  assert.deepEqual(noms(f1), ['donne 0', 'donne 1']);
  // (correction avant le code : le besoin de la rivale reste sous Pourquoi, le bouton ne porte que ton trésor, pour tenir
  // les 200 px (deux boutons à aperçu de 228 px laissaient 21 px à Vu). Forme d'avant : « [['S', 'à toi 40 · elle en
  // manque'], ['P', 'à toi 12 · elle en prend']] »)
  assert.deepEqual(f1.decisions.map(d => [d.texte, d.apercu]), [['S', 'à toi 40'], ['P', 'à toi 12']]);
  assert.deepEqual(f1.pourquoi, ['Ses besoins : S en manque · P en prend']);
  const f2 = feuilleDe(v, troc(2, { k1: 0 }), o);
  assert.deepEqual(f2.vu, ['Tu donnes S : combien ?', 'Troc avec Lichen · étape 2 sur 5']);
  assert.deepEqual(noms(f2), ['retour', 'montant 0', 'montant 1', 'montant 2']);
  assert.deepEqual(f2.decisions.map(d => d.texte), ['‹', '20', '40', '80']);
  assert.deepEqual(inactifs(f2), ['montant 2'], '80 > 40 S');
  const f3 = feuilleDe(v, troc(3, { k1: 0, montant: 20 }), o);
  assert.deepEqual(f3.vu, ['Tu donnes 20 S : que demandes-tu ?', 'Troc avec Lichen · étape 3 sur 5']);
  assert.deepEqual(noms(f3), ['retour', 'demande 1']);
  assert.equal(f3.decisions[1].apercu, 'elle en prend');
  const f3p = feuilleDe(v, troc(3, { k1: 1, montant: 20 }), o);
  assert.equal(f3p.decisions[1].apercu, 'à elle 50 S', 'le trésor visible de la rivale (champ 23)');
  // étape 4 : y du champ 45 et l'Humeur du champ 31 ; en calcul tant que le champ 45 ne porte pas ce Troc
  const v4 = vueRivale({ j2: { additionFantome: [0, 0, 0, 0, 0, 0, 0, 2] }, j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 1, 7, 0, 0] } });
  const f4 = feuilleDe(v4, troc(4, { k1: 0, montant: 20, k2: 1 }), o);
  assert.deepEqual(f4.vu, ['Tu donnes 20 S, tu reçois 7 P', 'Troc avec Lichen · étape 4 sur 5']);
  assert.deepEqual(f4.pourquoi, ['Humeur + 2']);
  assert.deepEqual(noms(f4), ['retour']);
  assert.deepEqual(feuilleDe(v, troc(4, { k1: 0, montant: 20, k2: 1 }), o).vu[0], 'Tu donnes 20 S, tu reçois … P');
  const v4r = vueRivale({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 1, 0, 0, 22] } });
  assert.deepEqual(feuilleDe(v4r, troc(4, { k1: 0, montant: 20, k2: 1 }), o).pourquoi, ['Humeur ± 0', 'Refus prévu : Troc refusé']);
  assert.deepEqual(feuilleDe(v4, troc(4, { k1: 0, montant: 20, k2: 1, avant: 9 }), o).pourquoi, ['Humeur + 2', 'avant : 9 P']);
  // étape 5 : envoyé, puis l'issue
  const f5 = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: null }), o);
  assert.deepEqual(f5.vu, ['Tu donnes 20 S, tu reçois 7 P', 'Troc avec Lichen · envoyé']);
  assert.deepEqual(noms(f5), []);
  const f5ok = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: { genre: 'troc' } }), o);
  assert.deepEqual(f5ok.vu, ['Tu as donné 20 S, tu as reçu 7 P', 'Troc avec Lichen · fait']);
  assert.deepEqual(f5ok.pourquoi, ['Humeur + 3']);
  const f5r = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: { genre: 'refus', raison: 21 } }), o);
  assert.deepEqual(f5r.vu, ['Refus : y changé', 'Troc avec Lichen · refusé']);
  assert.deepEqual(noms(f5r), ['refaire']);
  assert.equal(f5r.decisions[0].texte, 'Refaire');
  // sans contact : la feuille le dit, ses boutons sont grisés
  const vs = vueRivale({ carte: CARTE_SANS_CONTACT });
  for (const [e, plus] of [[1, {}], [2, { k1: 0 }], [3, { k1: 0, montant: 20 }]]) {
    const f = feuilleDe(vs, troc(e, plus), o);
    assert.equal(f.vu[0], 'Pas de contact avec Lichen', `étape ${e}`);
    assert.ok(f.decisions.filter(d => d.nom !== 'retour').every(d => d.inactif), `étape ${e} : boutons grisés`);
  }
  // les textes passent le lexique, les feuilles tiennent 200 et 344 px
  for (const f of [f1, f2, f3, f3p, f4, f5, f5ok, f5r]) {
    assert.deepEqual(textesFeuille(f).flatMap(t => relever(t)), [], JSON.stringify(textesFeuille(f)));
    for (const forme of ['paysage', 'portrait']) { const [h, place] = hauteurFeuille(f, forme); assert.ok(h <= place, `${forme} : ${h} ≤ ${place} (${f.vu})`); }
  }
});

test('J3-88 (Tribut) : un bouton par nutriment en jeu et par montant, grisé au-delà du trésor ; [Confirmer] grisé selon le champ 45', () => {
  const v = vueRivale(), f = feuilleDe(v, { genre: 'tribut', org: 2, leve: false, puces: [] }, { notions: TOUTES });
  assert.deepEqual(f.vu, ['Que donnes-tu à Lichen ?', 'Tribut à Lichen']);
  assert.deepEqual(f.pourquoi, ['Ton trésor : 40 S · 12 P', 'Ses besoins : S en manque · P en prend']);
  assert.deepEqual(noms(f), [0, 1, 2, 3, 4, 5].map(k => `tributMontant ${k}`));
  assert.deepEqual(f.decisions.map(d => d.texte), ['20 S', '40 S', '80 S', '20 P', '40 P', '80 P']);
  assert.deepEqual(inactifs(f), ['tributMontant 2', 'tributMontant 3', 'tributMontant 4', 'tributMontant 5']);
  assert.deepEqual(textesFeuille(f).flatMap(t => relever(t)), []);
  for (const forme of ['paysage', 'portrait']) { const [h, place] = hauteurFeuille(f, forme); assert.ok(h <= place, `${forme} : ${h} ≤ ${place}`); }
  // [Confirmer]
  const TROC = { type: 'traiter', cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1 };
  assert.equal(confirmerInactif(v, TROC), true, 'Troc sans aperçu');
  assert.equal(confirmerInactif(vueRivale({ j3: { apercuActe: [11, 2, 0, 20, 1, 7, 0, 0] } }), TROC), false);
  assert.equal(confirmerInactif(vueRivale({ j3: { apercuActe: [11, 2, 0, 20, 1, 0, 0, 22] } }), TROC), true, 'refus prévu 22');
  const pacte = { type: 'traiter', cible: 2, acte: 'pacte' };
  assert.equal(confirmerInactif(v, pacte), false, 'Pacte sans aperçu : permis');
  assert.equal(confirmerInactif(vueRivale({ j3: { apercuActe: [11, 2, 0, 0, 0, 0, 0, 24] } }), pacte), true, 'refus prévu 24');
  assert.equal(confirmerInactif(vueRivale({ j3: { apercuActe: [16, 2, 0, 0, 0, 0, 0, 31] } }), { type: 'vouer', site: 0, carte: 'citerne' }), false, 'vouer : inchangé');
});
