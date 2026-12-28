// Test 5 du cahier des charges : les commandes du joueur (et des rivales). Chaque commande, ses refus, ses événements.
// Une commande invalide ne fait rien et publie un événement `refus` ; elle ne lève jamais d'exception.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere, empreinteMonde, executeur, instantane } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';
import { couperSegment } from '../src/logique/coupe.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { creerDistances, LOIN, PAS } from '../src/logique/distances.js';
import { REGLAGES, SCALAIRES, PAR_NUTRIMENT, parametres } from '../src/logique/parametres.js';
import { RAISONS, COMMANDES, NOTIONS_J1 } from '../src/logique/commandes.js';
import { sceneReference } from '../src/logique/scenes.js';

const L = 40, H = 30;
/**
 * Monde de 40 × 30, un mur vertical en x = 30 (y 5 à 24), un gisement, deux organismes semés en (10, 15) et (22, 15).
 * notions : celles du lieu (null : toutes celles du J1 sont ouvertes, comme dans les scènes d'essai ; cahier du jalon 1,
 * § 7.4, tâche 10).
 */
function petitMonde(notions = null) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 5, notions });
  installerRegles(monde);
  for (let y = 5; y < 25; y++) monde.mur[y * L + 30] = 1;
  poserGisement(monde, { k: 0, x: 15, y: 8, rayon: 2, quantite: 40 });
  const a = creerCorps(monde, { nom: 'un', joueur: true }), b = creerCorps(monde, { nom: 'deux' });
  semer(monde, a, 10, 15, 2); semer(monde, b, 22, 15, 1);
  return { monde, a, b };
}
/** Applique une commande (au tic suivant) et rend les événements qu'elle a publiés. */
function jouer(monde, commande) {
  const n = monde.evenements.length, tic = monde.tic;
  soumettre(monde, commande); avancer(monde);
  const e = monde.evenements.slice(n);
  for (const v of e) assert.equal(v.tic, tic, 'un événement porte le tic où la commande s\'applique');
  return e;
}
const refus = e => e.filter(v => v.type === 'refus');
const numeros = org => org.etat.intentions.map(t => t.n);

test('appeler : une épingle numérotée par jeton (deux à l\'acte I), l\'attrait est la distance géodésique à la cible la plus proche', () => {
  // (intentionsMax est retiré : les jetons le remplacent, cahier du jalon 1, § 7.2 ; tests/jetons.test.mjs)
  const { monde, a } = petitMonde(), P = a.P;
  assert.equal(P.intentionsMax, undefined); assert.equal(a.etat.jetons.length, 2); assert.equal(P.porteeIntention, 60);
  assert.deepEqual(jouer(monde, { type: 'appeler', org: 1, x: 36, y: 15 }), []);
  assert.deepEqual(a.etat.intentions.map(({ n, x, y }) => ({ n, x, y })), [{ n: 1, x: 36, y: 15 }]);
  // l'attrait vaut porteeIntention − distance de chanfrein / 5, en contournant le mur (x = 30)
  const calc = creerDistances(L, H), dist = calc.dist;
  calc.calculer(monde.mur, [15 * L + 36]);
  for (const i of [15 * L + 36, 15 * L + 25, 3 * L + 30, 20 * L + 12]) {
    const attendu = dist[i] < LOIN ? Math.max(0, 60 - dist[i] / PAS) : 0;
    assert.ok(Math.abs(a.attrait[i] - attendu) < 1e-12, `cellule ${i} : ${a.attrait[i]} au lieu de ${attendu}`);
  }
  assert.equal(a.attrait[15 * L + 36], 60, 'la cible elle-même : la portée');
  assert.ok(a.attrait[15 * L + 29] < a.attrait[4 * L + 30], 'derrière le mur, il faut le contourner');
  // une autre : numéro 2 ; l'attrait est celui de la plus proche
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
  assert.deepEqual(numeros(a), [1, 2]);
  calc.calculer(monde.mur, [15 * L + 36, 5 * L + 5]);
  for (let i = 0; i < monde.N; i++) { const v = dist[i] < LOIN ? Math.max(0, 60 - dist[i] / PAS) : 0; if (Math.abs(a.attrait[i] - v) > 1e-12) assert.fail(`cellule ${i}`); }
  // une troisième : plus de jeton libre, refus « aucun jeton » ; les deux premières restent et attirent toujours
  assert.deepEqual(refus(jouer(monde, { type: 'appeler', org: 1, x: 20, y: 27 })).map(v => v.raison), ['aucun jeton']);
  assert.deepEqual(numeros(a), [1, 2]);
  assert.equal(a.attrait[15 * L + 36], 60, 'la première épingle compte toujours');
  // l'autre organisme n'est pas touché
  assert.deepEqual(monde.organismes[2].etat.intentions, []);
  assert.ok(monde.organismes[2].attrait.every(v => v === 0));
});

test('appeler : refus (organisme inconnu ou mort, coordonnées hors de la maille ou non entières, mur), sans rien changer', () => {
  const { monde, a } = petitMonde();
  jouer(monde, { type: 'appeler', org: 1, x: 36, y: 15 });
  const attrait = a.attrait.slice(), avant = JSON.stringify(a.etat.intentions);
  const cas = [
    [{ org: 0, x: 5, y: 5 }, 'organisme inconnu'], [{ org: 3, x: 5, y: 5 }, 'organisme inconnu'], [{ org: '1', x: 5, y: 5 }, 'organisme inconnu'],
    [{ org: 1.5, x: 5, y: 5 }, 'organisme inconnu'], [{ x: 5, y: 5 }, 'organisme inconnu'], [{ org: null, x: 5, y: 5 }, 'organisme inconnu'],
    [{ org: 1, x: 2.5, y: 5 }, 'coordonnées invalides'], [{ org: 1, x: -1, y: 5 }, 'coordonnées invalides'], [{ org: 1, x: L, y: 5 }, 'coordonnées invalides'],
    [{ org: 1, x: 5, y: NaN }, 'coordonnées invalides'], [{ org: 1, x: 5 }, 'coordonnées invalides'], [{ org: 1, x: '5', y: 5 }, 'coordonnées invalides'],
    [{ org: 1, x: 0, y: 5 }, 'mur'], [{ org: 1, x: 30, y: 10 }, 'mur'],
  ];
  for (const [c, raison] of cas) {
    const e = jouer(monde, { type: 'appeler', ...c });
    assert.equal(e.length, 1, JSON.stringify(c));
    assert.deepEqual({ type: e[0].type, commande: e[0].commande, raison: e[0].raison }, { type: 'refus', commande: 'appeler', raison }, JSON.stringify(c));
    assert.equal(JSON.stringify(a.etat.intentions), avant);
  }
  assert.deepEqual(a.attrait, attrait);
  assert.equal(refus(monde.evenements).at(-1).org, 1, 'le refus nomme l\'organisme quand il est valide');
  // organisme mort (tout le corps coupé, cœur compris : la commande couper épargne le cœur, cahier du jalon 1, § 7.3, tâche 2)
  const b = monde.organismes[2];
  couperSegment(monde, b, 20, 15, 24, 15);
  assert.equal(b.n, 0);
  assert.equal(refus(jouer(monde, { type: 'appeler', org: 2, x: 5, y: 5 }))[0].raison, 'organisme mort');
});

// Une intention qui n'attirerait aucune cellule du corps (plus de porteeIntention pas jusqu'à lui, en contournant les
// murs) est refusée : le joueur l'apprend tout de suite, au lieu qu'elle garde une place sans rien tirer.
test('appeler : refus « hors de portée » si aucune cellule de l\'organisme n\'est à moins de porteeIntention de la cible, murs contournés', () => {
  const monde0 = (mur) => {
    const monde = creerMonde({ largeur: 120, hauteur: 70, graine: 1 });
    installerRegles(monde);
    if (mur) for (let y = 1; y <= mur; y++) monde.mur[y * 120 + 40] = 1;
    const org = creerCorps(monde, { nom: 'joueur', joueur: true });
    semer(monde, org, 20, 35, 2);
    return { monde, org };
  };
  const accepte = (monde, org, x, y) => {
    const e = jouer(monde, { type: 'appeler', org: 1, x, y });
    assert.deepEqual(refus(e), [], `(${x}, ${y})`);
    assert.deepEqual(org.etat.intentions.map(t => [t.x, t.y]).at(-1), [x, y]);
    let tire = 0; for (let a = 0; a < org.n; a++) if (org.attrait[org.liste[a]] > 0) tire++;
    assert.ok(tire > 0, `(${x}, ${y}) : aucune cellule du corps n'est attirée`);
  };
  const refuse = (monde, org, x, y) => {
    const avant = JSON.stringify(org.etat.intentions), attrait = org.attrait.slice();
    const e = jouer(monde, { type: 'appeler', org: 1, x, y });
    assert.equal(e.length, 1, `(${x}, ${y})`);
    assert.deepEqual({ type: e[0].type, commande: e[0].commande, org: e[0].org, raison: e[0].raison }, { type: 'refus', commande: 'appeler', org: 1, raison: 'hors de portée' }, `(${x}, ${y})`);
    assert.equal(JSON.stringify(org.etat.intentions), avant);
    assert.deepEqual(org.attrait, attrait);
  };
  {
    const { monde, org } = monde0(0);
    accepte(monde, org, 60, 35);          // 38 pas du bord du corps
    refuse(monde, org, 100, 35);          // 78 pas
    // (regler ne règle plus porteeIntention, cahier du jalon 1, § 7.4, tâche 10 : la portée se change dans les paramètres)
    org.P.porteeIntention = 100;
    accepte(monde, org, 100, 35);         // à portée une fois la portée allongée
  }
  { const { monde, org } = monde0(50); accepte(monde, org, 60, 35); }   // détour d'environ 52 pas par le haut du mur
  { const { monde, org } = monde0(62); refuse(monde, org, 60, 35); }    // détour d'environ 70 pas : hors de portée
});

test('intention atteinte : retirée dès qu\'une cellule de l\'organisme occupe la cible, événement intentionAtteinte', () => {
  const { monde, a } = petitMonde();
  jouer(monde, { type: 'appeler', org: 1, x: 20, y: 5 });
  // une cible déjà sous le corps est atteinte au tic même
  const e = jouer(monde, { type: 'appeler', org: 1, x: 10, y: 15 });
  assert.deepEqual(e.map(({ type, org, epingle, x, y }) => ({ type, org, epingle, x, y })), [{ type: 'intentionAtteinte', org: 1, epingle: 2, x: 10, y: 15 }]);
  assert.deepEqual(numeros(a), [1]);
  // la cible (20, 5) est atteinte par croissance : le corps pousse vers elle
  let atteinte = null;
  for (let t = 0; t < 3000 && !atteinte; t++) {
    const n = monde.evenements.length; avancer(monde);
    atteinte = monde.evenements.slice(n).find(v => v.type === 'intentionAtteinte');
  }
  assert.ok(atteinte, 'le corps a atteint la cible');
  assert.deepEqual({ epingle: atteinte.epingle, x: atteinte.x, y: atteinte.y }, { epingle: 1, x: 20, y: 5 });
  assert.equal(monde.proprio[5 * L + 20], 1);
  assert.deepEqual(a.etat.intentions, []);
  assert.ok(a.attrait.every(v => v === 0), 'plus d\'intention, plus d\'attrait');
});

test('rappeler : par épingle ou toutes ; refus d\'une épingle inconnue', () => {
  const { monde, a } = petitMonde();
  for (const [x, y] of [[36, 15], [5, 5]]) jouer(monde, { type: 'appeler', org: 1, x, y });
  assert.deepEqual(refus(jouer(monde, { type: 'appeler', org: 1, x: 20, y: 27 })).map(v => v.raison), ['aucun jeton'], 'deux jetons');
  assert.deepEqual(jouer(monde, { type: 'rappeler', org: 1, epingle: 2 }), []);
  assert.deepEqual(numeros(a), [1]);
  assert.equal(a.attrait[5 * L + 5] < 60, true, 'l\'épingle levée n\'attire plus');
  for (const [c, raison] of [[{ org: 1, epingle: 2 }, 'intention inconnue'], [{ org: 1, epingle: 1.5 }, 'intention inconnue'], [{ org: 1 }, 'intention inconnue'],
    [{ org: 1, tout: 'oui' }, 'intention inconnue'], [{ org: 1, numero: 1 }, 'intention inconnue'], [{ org: 7, epingle: 1 }, 'organisme inconnu']]) {
    const e = jouer(monde, { type: 'rappeler', ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison]), [['refus', 'rappeler', raison]], JSON.stringify(c));
  }
  assert.deepEqual(numeros(a), [1]);
  assert.deepEqual(jouer(monde, { type: 'rappeler', org: 1, tout: true }), []);
  assert.deepEqual(a.etat.intentions, []);
  assert.ok(a.attrait.every(v => v === 0));
  // les numéros continuent après un rappel (une fois les jetons sortis de leur verrou de 60 tics)
  for (let t = 0; t < 60; t++) avancer(monde);
  jouer(monde, { type: 'appeler', org: 1, x: 36, y: 15 });
  assert.deepEqual(numeros(a), [3]);
});

test('couper : les cellules à moins de rayonCoupe du segment meurent, leur matière va au sol ; événement coupe ; refus', () => {
  const { monde, a } = petitMonde(), depart = matiere(monde, 0), sol0 = monde.reserve[0].reduce((s, v) => s + v, 0);
  assert.equal(a.P.rayonCoupe, 1.5);
  // le cœur loin du segment (à 2 cellules) : rien n'arrête la coupe (la coupe qui atteint un cœur : tests/coeurs.test.mjs)
  placerCoeur(monde, a, 13 * L + 10);
  const n0 = a.n, e = jouer(monde, { type: 'couper', org: 1, x0: 8, y0: 15, x1: 12, y1: 15 });
  const coupes = e.filter(v => v.type === 'coupe');
  assert.equal(coupes.length, 1);
  assert.equal(coupes[0].org, 1);
  assert.equal(coupes[0].partiel, 0); assert.deepEqual(refus(e), []);
  assert.ok(coupes[0].cellules >= 9, `${coupes[0].cellules} cellules`);
  assert.equal(n0 - a.n >= coupes[0].cellules - 0, true);
  for (let x = 8; x <= 12; x++) for (let y = 14; y <= 16; y++) assert.equal(monde.proprio[y * L + x], 0, `(${x}, ${y})`);
  assert.ok(monde.reserve[0].reduce((s, v) => s + v, 0) > sol0, 'la matière des cellules coupées est au sol');
  assert.ok(Math.abs(matiere(monde, 0) - depart) <= 1e-12 * depart, 'rien ne se perd');
  // l'autre organisme n'est pas touché par une coupe qui ne le vise pas
  const b = monde.organismes[2], nb = b.n;
  jouer(monde, { type: 'couper', org: 1, x0: 20, y0: 15, x1: 24, y1: 15 });
  assert.equal(b.n, nb);
  // une coupe qui ne touche rien : événement avec 0 cellule
  assert.deepEqual(jouer(monde, { type: 'couper', org: 1, x0: 2, y0: 2, x1: 3, y1: 2 }).map(v => [v.type, v.cellules]), [['coupe', 0]]);
  for (const c of [{ org: 1, x0: NaN, y0: 1, x1: 2, y1: 2 }, { org: 1, x0: 1, y0: 1, x1: Infinity, y1: 2 }, { org: 1, x0: -1, y0: 1, x1: 2, y1: 2 },
    { org: 1, x0: 1, y0: 1, x1: 2, y1: H }, { org: 1, x0: 1, y0: 1, x1: 2 }, { org: 1, x0: '1', y0: 1, x1: 2, y1: 2 }]) {
    const e2 = jouer(monde, { type: 'couper', ...c });
    assert.deepEqual(e2.map(v => [v.type, v.commande, v.raison]), [['refus', 'couper', 'coordonnées invalides']], JSON.stringify(c));
  }
  assert.equal(refus(jouer(monde, { type: 'couper', org: 5, x0: 1, y0: 1, x1: 2, y1: 2 }))[0].raison, 'organisme inconnu');
});

test('regler : cran et curiosite seulement, valeurs de la table, verrou de 300 tics par paramètre ; refus de tout le reste', () => {
  // cahier du jalon 1, § 3.4 et § 7.4, tâche 10 : regler { parametre, valeur } ; cran kc ∈ {1, 2, 4} (pompe 0,15·kc,
  // aspiration kc, modulationCoeur min(1 ; 0,5·kc)) ; curiosite 0 (gExploratrice 0), 1 (0,3 ; phiExploratrice 0,4 ;
  // bloc 16), 2 (0,6 ; 0,3 ; 12 ; entretien × 1,15) ; garde et phaseRelais : « notion fermée » dans tout lieu du J1
  const { monde, a, b } = petitMonde(), E = a.etat, base = parametres();
  assert.deepEqual([E.cran, E.curiosite, E.garde], [1, 1, 0], 'Calme, curiosité 1, pas de garde au départ');
  assert.deepEqual([a.P.pompe, a.P.aspiration, a.P.modulationCoeur], [0.15, 1, 0.5], 'les paramètres du cran 1');
  assert.deepEqual([a.P.gExploratrice, a.P.phiExploratrice, a.P.bloc], [0.3, 0.4, 16], 'ceux de la curiosité 1');
  const entretien1 = a.P.entretien.slice();
  assert.deepEqual(jouer(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 2 }), []);
  assert.deepEqual([a.P.pompe, a.P.aspiration, a.P.modulationCoeur, E.cran], [0.3, 2, 1, 2]);
  assert.deepEqual([b.P.pompe, b.P.aspiration, b.P.modulationCoeur, b.etat.cran], [0.15, 1, 0.5, 1], 'l\'autre organisme garde les siens');
  // le verrou : 300 tics par paramètre, depuis le tic où le réglage s'applique ; l'autre paramètre n'est pas verrouillé
  const t0 = monde.tic - 1;
  assert.equal(E.verrous.cran, t0 + 300);
  const P0 = JSON.stringify(a.P);
  const v = refus(jouer(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 4 }));
  assert.deepEqual(v.map(e => [e.raison, e.code]), [['verrou', 6]]);
  assert.equal(JSON.stringify(a.P), P0, 'un réglage verrouillé ne change rien');
  assert.deepEqual(jouer(monde, { type: 'regler', org: 1, parametre: 'curiosite', valeur: 2 }), []);
  assert.deepEqual([a.P.gExploratrice, a.P.phiExploratrice, a.P.bloc, E.curiosite], [0.6, 0.3, 12, 2]);
  assert.deepEqual(a.P.entretien, entretien1.map(x => x * 1.15));
  while (monde.tic < t0 + 299) avancer(monde);
  assert.deepEqual(refus(jouer(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 4 })).map(e => e.raison), ['verrou'], 'au tic t0 + 299, encore verrouillé');
  assert.deepEqual(jouer(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 4 }), [], 'au tic t0 + 300, libre');
  assert.deepEqual([a.P.pompe, a.P.aspiration, a.P.modulationCoeur, E.cran], [0.15 * 4, 4, 1, 4]);
  while (monde.tic < E.verrous.curiosite) avancer(monde);
  jouer(monde, { type: 'regler', org: 1, parametre: 'curiosite', valeur: 0 });
  assert.deepEqual([a.P.gExploratrice, a.P.phiExploratrice, a.P.bloc, E.curiosite], [0, 0.4, 16, 0]);
  assert.deepEqual(a.P.entretien, entretien1, 'l\'entretien revient exactement à celui de la curiosité 1');
  while (monde.tic < E.verrous.curiosite) avancer(monde);
  jouer(monde, { type: 'regler', org: 1, parametre: 'curiosite', valeur: 1 });
  assert.deepEqual([a.P.gExploratrice, a.P.phiExploratrice, a.P.bloc], [base.gExploratrice, base.phiExploratrice, base.bloc]);
  // refus, sans rien changer : les anciens noms de paramètres (nom, k) ne sont plus lus, et regler ne règle plus que les
  // paramètres de jeu ; les cas d'avant gardent leur paramètre, sous le nouveau nom de champ
  const P = JSON.stringify(a.P), reglages = () => JSON.stringify([E.cran, E.curiosite, E.garde, E.verrous]), r0 = reglages();
  const cas = [
    // refondu au J2 (cahier du jalon 2, § 3.4) : garde est un réglage (REGLAGES.garde = [0,45, 0,6, 0,8]) dont la notion est
    // connue des règles ; ce monde (notions null) l'ouvre, et 1 n'est pas une valeur de la table. Au J1 : « notion fermée ».
    [{ parametre: 'garde', valeur: 1 }, 'valeur invalide'], [{ parametre: 'phaseRelais', valeur: 0 }, 'notion fermée'],
    [{ parametre: 'tolerance', valeur: 0.1 }, 'paramètre non réglable'], [{ parametre: 'iterationsMax', valeur: 4 }, 'paramètre non réglable'],
    [{ parametre: 'inconnu', valeur: 1 }, 'paramètre non réglable'], [{ valeur: 1 }, 'paramètre non réglable'], [{ parametre: 'toString', valeur: 1 }, 'paramètre non réglable'],
    [{ parametre: 'mu', valeur: 1.5 }, 'paramètre non réglable'], [{ parametre: 'pompe', valeur: 0.3 }, 'paramètre non réglable'],
    [{ parametre: 'porteeIntention', valeur: 20 }, 'paramètre non réglable'], [{ parametre: 'prelevement', valeur: 4 }, 'paramètre non réglable'],
    [{ parametre: 'intentionsMax', valeur: 4 }, 'paramètre non réglable'], [{ parametre: 'coeurMobile', valeur: 1 }, 'paramètre non réglable'],
    [{ parametre: 'coeurMorceau', valeur: 1 }, 'paramètre non réglable'], [{ parametre: '__proto__', valeur: 1 }, 'paramètre non réglable'],
    [{ nom: 'cran', valeur: 2 }, 'paramètre non réglable'], [{ nom: 'pompe', valeur: 0.2 }, 'paramètre non réglable'],
    [{ nom: 'prelevement', k: 0, valeur: 4 }, 'paramètre non réglable'],
    [{ parametre: 'cran', valeur: 3 }, 'valeur invalide'], [{ parametre: 'cran', valeur: 0 }, 'valeur invalide'], [{ parametre: 'cran', valeur: '2' }, 'valeur invalide'],
    [{ parametre: 'cran', valeur: NaN }, 'valeur invalide'], [{ parametre: 'cran' }, 'valeur invalide'], [{ parametre: 'cran', valeur: 2.0000001 }, 'valeur invalide'],
    [{ parametre: 'curiosite', valeur: 3 }, 'valeur invalide'], [{ parametre: 'curiosite', valeur: -1 }, 'valeur invalide'], [{ parametre: 'curiosite', valeur: 0.5 }, 'valeur invalide'],
    [{ parametre: 'cran', valeur: 2, k: 0 }, 'valeur invalide'],
  ];
  for (const [c, raison] of cas) {
    const e = jouer(monde, { type: 'regler', org: 1, ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison, v.code]), [['refus', 'regler', raison, RAISONS[raison]]], JSON.stringify(c));
  }
  assert.equal(JSON.stringify(a.P), P, 'un refus ne change rien');
  assert.equal(reglages(), r0, 'ni les réglages ni leurs verrous');
  // les paramètres que les réglages changent existent ; chaque valeur de la table donne des paramètres valides
  for (const nom of ['pompe', 'aspiration', 'modulationCoeur', 'gExploratrice', 'phiExploratrice', 'bloc']) assert.ok(nom in SCALAIRES, nom);
  assert.ok('entretien' in PAR_NUTRIMENT);
  assert.deepEqual(Object.keys(REGLAGES), ['cran', 'curiosite', 'garde', 'phaseRelais']);
  // refondu au J2 (§ 3.4) : REGLAGES.garde = [0,45, 0,6, 0,8] ; au J1, [] (garde vide)
  assert.deepEqual([REGLAGES.cran, REGLAGES.curiosite, REGLAGES.garde, REGLAGES.phaseRelais], [[1, 2, 4], [0, 1, 2], [0.45, 0.6, 0.8], []]);
});

test('notions : une commande d\'une notion fermée est refusée « notion fermée » (code 1), état intact', () => {
  // cahier du jalon 1, § 3.4 : appeler, remplacer, rappeler → appel ; couper → coupe ; regler → le paramètre (cran,
  // curiosite ; garde et phaseRelais jamais au J1) ; deplacerCoeur → fermée dans tout lieu du J1 (depuis la décision 158 e : là où
  // le lieu ne la nomme pas) ; viser → visee ;
  // typeAppel « soin » et « route » : notions fermées au J1. L'état reste celui d'un jumeau qui n'a rien reçu.
  const intact = (notions, c, avant = () => {}) => {
    const x = petitMonde(notions), y = petitMonde(notions);
    avant(x.monde); avant(y.monde);
    const e = jouer(x.monde, c); avancer(y.monde);
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison, v.code, v.org]), [['refus', c.type, 'notion fermée', 1, 0]], `${JSON.stringify(notions)} ${JSON.stringify(c)}`);
    assert.equal(empreinteMonde(x.monde), empreinteMonde(y.monde), `${JSON.stringify(c)} : l'état est celui du jumeau`);
  };
  const appel = { type: 'appeler', org: 1, x: 36, y: 15 };
  for (const notions of [[], ['coupe'], ['cran', 'curiosite', 'visee']]) {
    intact(notions, appel);
    intact(notions, { type: 'rappeler', org: 1, tout: true });
    intact(notions, { type: 'rappeler', org: 1, epingle: 1 });
    intact(notions, { type: 'remplacer', org: 1, epingle: 1, x: 5, y: 5 });
  }
  for (const notions of [[], ['appel'], ['appel', 'visee', 'cran', 'curiosite']]) intact(notions, { type: 'couper', org: 1, x0: 8, y0: 15, x1: 12, y1: 15 });
  for (const notions of [[], ['appel', 'coupe'], ['curiosite']]) intact(notions, { type: 'regler', org: 1, parametre: 'cran', valeur: 2 });
  for (const notions of [[], ['appel', 'coupe'], ['cran']]) intact(notions, { type: 'regler', org: 1, parametre: 'curiosite', valeur: 2 });
  // fermées dans tout lieu du J1, même quand le lieu les nomme ou qu'il ouvre tout (null)
  // refondu au J2 (cahier du jalon 2, § 3.4) : garde est une notion du J2 (NOTIONS_J2), ouverte quand le lieu la nomme ou
  // qu'il ouvre tout ; sa commande y passe la notion et se refuse sur la valeur, état intact. Au J1 : « notion fermée ».
  for (const notions of [null, ['appel', 'coupe', 'cran', 'curiosite', 'visee', 'garde', 'phaseRelais', 'deplacerCoeur', 'soin', 'route']]) {
    const x = petitMonde(notions), y = petitMonde(notions);
    const eg = jouer(x.monde, { type: 'regler', org: 1, parametre: 'garde', valeur: 1 }); avancer(y.monde);
    assert.deepEqual(eg.map(v => [v.type, v.commande, v.raison, v.code]), [['refus', 'regler', 'valeur invalide', 5]], `garde ${JSON.stringify(notions)}`);
    assert.equal(empreinteMonde(x.monde), empreinteMonde(y.monde), 'garde refusée : état intact');
  }
  intact(['appel', 'coupe', 'cran', 'curiosite', 'visee'], { type: 'regler', org: 1, parametre: 'garde', valeur: 0.45 });
  for (const notions of [null, ['appel', 'coupe', 'cran', 'curiosite', 'visee', 'garde', 'phaseRelais', 'deplacerCoeur', 'soin', 'route']]) {
    intact(notions, { type: 'regler', org: 1, parametre: 'phaseRelais', valeur: 1 });
    // refondu à la tâche S1-2a2 (décision 158 e : Déplacer le cœur s'ouvre à l'acte I, là où le lieu le nomme) : fermée quand il ouvre tout, et
    // seulement alors ; forme d'avant, pour les deux listes : « intact(notions, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 11, y: 15 }); »
    if (notions === null) intact(notions, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 11, y: 15 });
    else {
      const x = petitMonde(notions), i = x.a.etat.coeurs[0].cellule, L = x.monde.L;
      assert.deepEqual(jouer(x.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: i % L, y: Math.floor(i / L) }), [], 'nommée par le lieu : acceptée');
      // (refondu au lot T3-1, décision 230 a : le sol nu (1, 1) est une cible, un mur ne l'est pas. Forme d'avant : (1, 1), « cible invalide »)
      assert.deepEqual(jouer(x.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 1, y: 1 }), [], 'plus loin que le corps : acceptée');
      assert.deepEqual(jouer(x.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 30, y: 10 }).map(v => v.raison), ['cible invalide'], 'jugée par la règle de J3-83');
    }
    intact(notions, { ...appel, typeAppel: 'soin' });
    intact(notions, { ...appel, typeAppel: 'route' });
  }
  // la notion passe avant tout autre refus (organisme inconnu, coordonnées, valeur)
  intact([], { type: 'appeler', org: 9, x: -4, y: 2.5 });
  intact(['appel'], { type: 'couper', org: 9, x0: NaN });
  intact(['appel'], { type: 'regler', org: 9, parametre: 'cran', valeur: 3 });
  // ouvertes : acceptées
  const { monde, a } = petitMonde(['appel']);
  assert.deepEqual(jouer(monde, appel), []); assert.equal(a.etat.intentions.length, 1);
  assert.deepEqual(NOTIONS_J1, ['appel', 'coupe', 'cran', 'curiosite', 'visee']);
  assert.deepEqual(monde.notions, ['appel']); assert.ok(Object.isFrozen(monde.notions));
  assert.equal(petitMonde().monde.notions, null, 'sans notions : toutes celles du J1 sont ouvertes');
  for (const mauvaises of ['appel', [1], {}, [null]]) assert.throws(() => creerMonde({ largeur: 8, hauteur: 8, notions: mauvaises }), TypeError, JSON.stringify(mauvaises));
  // viser (commande de scène) : notion visee ; la scène de référence l'ouvre sauf si ses notions disent autrement
  const r = sceneReference({ notions: ['appel'] }), r2 = sceneReference({ notions: ['appel'] });
  soumettre(r.monde, { type: 'viser', org: 1, x: 60, y: 20 }); avancer(r.monde); avancer(r2.monde);
  assert.deepEqual(r.monde.evenements.filter(v => v.type === 'refus').map(v => [v.commande, v.raison, v.code]), [['viser', 'notion fermée', 1]]);
  assert.equal(r.org.etat.visee, -1); assert.equal(empreinteMonde(r.monde), empreinteMonde(r2.monde));
  const r3 = sceneReference(); soumettre(r3.monde, { type: 'viser', org: 1, x: 60, y: 20 }); avancer(r3.monde);
  assert.equal(r3.org.etat.visee, 20 * 120 + 60, 'notions par défaut : visee ouverte');
});

test('refus : chaque raison porte son code du § 3.6 (et l\'épingle de la commande, ou 0)', () => {
  // codes du cahier du jalon 1, § 3.6 : 1 notion fermée, 2 aucun jeton, 3 cœur, 4 commande inconnue, 5 invalide
  // (« coordonnées invalides », « mur », « paramètre non réglable », « valeur invalide »), 6 verrou, 7 épingle inconnue
  // (« intention inconnue »), 8 organisme inconnu, 9 organisme mort, 10 hors de portée
  assert.deepEqual({ ...RAISONS }, {
    'notion fermée': 1, 'aucun jeton': 2, 'cœur': 3, 'commande inconnue': 4, 'invalide': 5, 'coordonnées invalides': 5, 'mur': 5,
    'paramètre non réglable': 5, 'valeur invalide': 5, 'verrou': 6, 'intention inconnue': 7, 'organisme inconnu': 8, 'organisme mort': 9,
    'hors de portée': 10,
    // refondu au J2 (cahier du jalon 2, § 3.4) : raisons 11 à 20 (tests/commandes-j2.test.mjs)
    'hors territoire': 11, 'lieu gagné': 12, 'exclu': 13, 'pas à merci': 14, 'déjà épargnée': 15, 'structure inconnue': 16,
    'trésor vide': 17, 'cible invalide': 18, 'pas de pioche': 19, 'expression en attente': 20,
    // refondu au lot E2 du J3 (cahier du jalon 3, partie 3, J3-41 et J3-42) : 29 greffe exclue, 30 allèle non acquis,
    // vues par tests/greffes.test.mjs et tests/expression-acte2.test.mjs (forme d'avant : la même table close sur
    // 'expression en attente': 20)
    'greffe exclue': 29, 'allèle non acquis': 30,
    // refondu au lot E4 du J3 (partie 3 § 5, J3-53) : 31 site pas mûr, vue par tests/organes.test.mjs (forme d'avant : la
    // même table close sur 'allèle non acquis': 30)
    'site pas mûr': 31,
    // refondu au lot R6 du J3 (partie 2 § 3.2 et § 3.3, J3-27 et J3-28) : 21 y changé, 22 Troc refusé, 23 pas de contact,
    // 24 Humeur insuffisante, 25 pas de proposition, 32 trésor insuffisant, vues par tests/troc.test.mjs et
    // tests/troc-propose.test.mjs (forme d'avant : la même table close sur 'site pas mûr': 31)
    'y changé': 21, 'Troc refusé': 22, 'pas de contact': 23, 'Humeur insuffisante': 24, 'pas de proposition': 25, 'trésor insuffisant': 32,
    // refondu au lot R7 du J3 (partie 2 § 3.5 et § 5.5, J3-29) : 28 pacte en cours, vue par tests/tribut-pacte.test.mjs
    // (forme d'avant : la même table close sur 'trésor insuffisant': 32)
    'pacte en cours': 28,
    // refondu au lot R8 du J3 (partie 2 § 3.6 et § 5.5, J3-30) : 26 fusion impossible, 27 fusion déjà faite, vues par
    // tests/fusion.test.mjs (forme d'avant : la même table close sur 'pacte en cours': 28)
    'fusion impossible': 26, 'fusion déjà faite': 27,
    // refondu au lot S1-1b du sprint S1 (§ 2.6) : 34 ordre invalide, vue par tests/tenir-s1.test.mjs (forme d'avant : la même
    // table close sur 'fusion déjà faite': 27)
    'ordre invalide': 34,
    // refondu au lot S1-1f (décision 154 f du J3) : 35 déjà là, vue par tests/obeit-s1f.test.mjs (forme d'avant : la même table
    // close sur 'ordre invalide': 34)
    'déjà là': 35,
    // refondu à la tâche S1-2a1 (§ 2.8) : 33 jalon hors de portée, vue par tests/route-s1.test.mjs (forme d'avant : la même table
    // sans elle)
    'jalon hors de portée': 33,
    // refondu à la tâche S1-2a2 (décision 158 d : un Relier de plus de 20 cellules porte aussi 33 ; vue par tests/relier-s1.test.mjs ; forme
    // d'avant : la même table sans elle)
    'passage trop long': 33,
    // refondu à la décision 182 (b) (cahier du J3, § 0.64 : les cinq refus de la Poussée, vus par tests/poussee-chemin.test.mjs ;
    // forme d'avant : la même table sans eux)
    'bras déjà là': 36, 'bras coupé': 37, 'plaie fraîche': 38, 'rivale devant': 39, 'mur devant': 40,
    // refondu à la réunion de T2b-1b et de T2b-1a (cahier du J3, § 0.83 : une Poussée ne part pas d'un bras qui se rétracte ; vue par
    // tests/poussee-chemin.test.mjs ; forme d'avant : la même table sans elle)
    'bras qui se rétracte': 41,
  });
  // refondu au J2 (§ 3.4) : codes 8 à 13 ; refondu au lot C2 du J3 (cahier du jalon 3, § 3.2) : `retenue` 14 (forme
  // d'avant : la même table close sur pioche: 13) ; refondu au lot E4 du J3 (partie 3 § 5) : vouer 16, fermer 17, ouvrir 18
  // (forme d'avant : la même table close sur retenue: 14) ; refondu au lot R6 du J3 (partie 2 § 3.3) : accepter 15 (forme
  // d'avant : la même table sans accepter) ; refondu au lot S1-1a du sprint S1 (docs/v2/s1/SPEC.md § 2.2) : prioriser 19 (forme
  // d'avant : la même table close sur ouvrir: 18) ; refondu au lot T2b-22 (décision 266 a du J3) : hater 20 (forme d'avant : la
  // même table close sur prioriser: 19)
  assert.deepEqual({ ...COMMANDES }, { appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, rendre: 8, pousser: 9,
    mordre: 10, traiter: 11, exprimer: 12, pioche: 13, retenue: 14, accepter: 15, vouer: 16, fermer: 17, ouvrir: 18, prioriser: 19, hater: 20 });
  const { monde } = petitMonde(), vus = new Set();
  const voir = (c, raison, epingle = 0) => {
    const e = refus(jouer(monde, c));
    assert.deepEqual(e.map(v => [v.raison, v.code, v.epingle]), [[raison, RAISONS[raison], epingle]], JSON.stringify(c));
    vus.add(raison);
  };
  voir({ type: 'appeler', org: 1, x: 2.5, y: 4 }, 'coordonnées invalides');
  voir({ type: 'appeler', org: 1, x: 0, y: 4 }, 'mur');
  voir({ type: 'appeler', org: 1, x: 5, y: 5, typeAppel: 'gisement' }, 'invalide');
  voir({ type: 'appeler', org: 1, x: 5, y: 5, typeAppel: 'soin' }, 'notion fermée');
  voir({ type: 'appeler', org: 3, x: 5, y: 5 }, 'organisme inconnu');
  voir({ type: 'remplacer', org: 1, epingle: 4, x: 5, y: 5 }, 'intention inconnue', 4);
  voir({ type: 'rappeler', org: 1, epingle: 7 }, 'intention inconnue', 7);
  voir({ type: 'rappeler', org: 1, epingle: 2.5 }, 'intention inconnue', 0);
  voir({ type: 'regler', org: 1, parametre: 'mu', valeur: 1 }, 'paramètre non réglable');
  voir({ type: 'regler', org: 1, parametre: 'cran', valeur: 3 }, 'valeur invalide');
  assert.deepEqual(jouer(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 2 }), []);
  voir({ type: 'regler', org: 1, parametre: 'cran', valeur: 4 }, 'verrou');
  voir({ type: 'deplacerCoeur', org: 1, coeur: 0, x: 11, y: 15 }, 'notion fermée');
  voir({ type: 'voler', org: 1 }, 'commande inconnue');
  for (const [x, y] of [[36, 15], [5, 5]]) jouer(monde, { type: 'appeler', org: 1, x, y });
  voir({ type: 'appeler', org: 1, x: 20, y: 27 }, 'aucun jeton');
  voir({ type: 'remplacer', org: 1, epingle: 2, x: 0, y: 4 }, 'mur', 2);
  // la coupe que le cœur arrête avant toute cellule (décision 260 a, 5 ; forme d'avant : celle aussi qui a coupé en deçà de lui), la cible hors de portée, l'organisme mort
  const coupe = jouer(monde, { type: 'couper', org: 1, x0: 10, y0: 15, x1: 11, y1: 16 });
  assert.deepEqual(refus(coupe).map(v => [v.raison, v.code, v.epingle]), [['cœur', 3, 0]]); vus.add('cœur');
  const loin = petitMonde();
  loin.a.P.porteeIntention = 10;
  const e = refus(jouer(loin.monde, { type: 'appeler', org: 1, x: 36, y: 25 }));
  assert.deepEqual(e.map(v => [v.raison, v.code]), [['hors de portée', 10]]); vus.add('hors de portée');
  couperSegment(monde, monde.organismes[2], 20, 15, 24, 15);
  voir({ type: 'appeler', org: 2, x: 5, y: 5 }, 'organisme mort');
  // refondu au J2 : les raisons du J1 (codes 1 à 10) ; celles du J2 (11 à 20) sont nommées par tests/commandes-j2.test.mjs
  // et vues par les essais des règles qui les produisent
  assert.deepEqual([...vus].sort(), Object.keys(RAISONS).filter(r => RAISONS[r] <= 10).sort(), 'chaque raison du code a été vue avec son code');
});
test('commandes : aucune exception, même sur des commandes mal formées ; la partie se rejoue depuis son journal', () => {
  const jouerTout = () => {
    const { monde } = petitMonde();
    const commandes = [
      { type: 'appeler' }, { type: 'appeler', org: {}, x: [], y: null }, { type: 'rappeler', org: 1, numero: -1 }, { type: 'couper', org: 1, x0: 1e300, y0: 1, x1: 2, y1: 2 },
      // (regler { parametre, valeur } : cran et curiosite, cahier du jalon 1, § 7.4, tâche 10)
      { type: 'regler', org: 1, parametre: '__proto__', valeur: 1 }, { type: 'regler', org: 1, parametre: 'constructor', valeur: 1 }, { type: 'regler', org: 2, parametre: 'cran', valeur: 1e9 },
      { type: 'appeler', org: 1, x: 36, y: 15 }, { type: 'regler', org: 2, parametre: 'cran', valeur: 2 }, { type: 'couper', org: 1, x0: 10, y0: 15, x1: 11, y1: 16 },
    ];
    for (let t = 0; t < 400; t++) { if (t < commandes.length) soumettre(monde, commandes[t]); avancer(monde); }
    return monde;
  };
  const m = jouerTout();
  // (la dernière coupe part du cœur : elle ne prend rien, refus « cœur », cahier du jalon 1, § 7.3, tâche 2 ; décision 260 a, 5)
  assert.equal(refus(m.evenements).length, 8);
  assert.deepEqual([refus(m.evenements).at(-1).commande, refus(m.evenements).at(-1).raison], ['couper', 'cœur']);
  assert.deepEqual([m.organismes[2].P.pompe, m.organismes[2].etat.cran], [0.3, 2]);
  // rejeu depuis le journal : même empreinte
  const r = petitMonde().monde, j = m.journal;
  let c = 0;
  for (let t = 0; t < 400; t++) { while (c < j.length && j[c].tic === t) { const { tic, ...commande } = j[c++]; soumettre(r, commande); } avancer(r); }
  assert.equal(empreinteMonde(r), empreinteMonde(m));
  assert.deepEqual(r.evenements, m.evenements);
});

// Cahier du jalon 1, § 7.4, tâche 10 : un type qu'aucune règle ne sait appliquer ne lève plus ; la commande entre au journal,
// son refus « commande inconnue » est publié à son rang, et les autres s'appliquent dans l'ordre, une seule fois.
test('commandes : un type qu\'aucune règle ne sait appliquer est refusé « commande inconnue », sans exception ; il entre au journal, les autres s\'appliquent une fois', () => {
  for (const type of ['voler', '', 'APPELER', '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
    const { monde, a } = petitMonde(), tic = monde.tic, journal = monde.journal.length, n = monde.evenements.length;
    soumettre(monde, { type: 'appeler', org: 1, x: 36, y: 15 }); soumettre(monde, { type }); soumettre(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
    assert.doesNotThrow(() => avancer(monde), `type « ${type} »`);
    assert.equal(monde.tic, tic + 1); assert.deepEqual(numeros(a), [1, 2], `type « ${type} »`);
    assert.deepEqual(monde.journal.slice(journal).map(c => [c.type, c.tic]), [['appeler', tic], [type, tic], ['appeler', tic]]);
    assert.deepEqual(monde.evenements.slice(n).filter(v => v.type === 'refus').map(v => [v.commande, v.org, v.raison, v.code]), [[type, 0, 'commande inconnue', 4]], `type « ${type} »`);
    assert.equal(monde.attente.length, 0);
    avancer(monde); avancer(monde);
    assert.equal(monde.journal.length, journal + 3, 'rien ne se rejoue'); assert.deepEqual(numeros(a), [1, 2]);
    assert.equal(monde.evenements.filter(v => v.type === 'refus').length, 1, 'le refus est publié une fois');
  }
});

test('commandes : une commande qui n\'est pas un objet, ou dont le type n\'est pas une chaîne, est refusée « commande inconnue » sans exception', () => {
  const { monde, a } = petitMonde(), journal = monde.journal.length;
  const herite = Object.create({ type: 'appeler' }); herite.org = 1; herite.x = 36; herite.y = 15;
  const cache = { org: 1, x: 36, y: 15 }; Object.defineProperty(cache, 'type', { value: 'appeler', enumerable: false });
  const mauvaises = [null, undefined, 42, 'appeler', true, [], ['appeler'], () => 1, Symbol('c'), 1n, {}, { type: 5 }, { type: null },
    { type: ['appeler'] }, { type: { toString: () => 'appeler' } }, herite, cache];
  for (const c of mauvaises) {
    const n = monde.evenements.length;
    assert.doesNotThrow(() => soumettre(monde, c), String(typeof c));
    assert.doesNotThrow(() => avancer(monde));
    assert.deepEqual(monde.evenements.slice(n).map(v => [v.type, v.commande, v.org, v.raison, v.code]), [['refus', null, 0, 'commande inconnue', 4]], String(typeof c));
  }
  assert.equal(monde.journal.length, journal + mauvaises.length, 'chacune entre au journal');
  assert.deepEqual(numeros(a), [], 'aucune n\'a été appliquée (un type hérité ou non énumérable n\'est pas un type)');
  assert.doesNotThrow(() => JSON.stringify(monde.journal));
  // le journal se rejoue : mêmes refus, même empreinte
  const r = petitMonde().monde;
  for (const { tic, ...c } of monde.journal) { while (r.tic < tic) avancer(r); soumettre(r, c); avancer(r); }
  while (r.tic < monde.tic) avancer(r);
  assert.equal(empreinteMonde(r), empreinteMonde(monde));
  assert.deepEqual(r.evenements.filter(v => v.type === 'refus'), monde.evenements.filter(v => v.type === 'refus'));
});

test('commandes : un exécuteur qui lève ne laisse pas la file à moitié appliquée (les commandes déjà appliquées la quittent)', () => {
  const { monde, a } = petitMonde();
  executeur(monde, 'essai.casse', () => { throw new Error('exécuteur cassé'); });
  soumettre(monde, { type: 'appeler', org: 1, x: 36, y: 15 }); soumettre(monde, { type: 'essai.casse' }); soumettre(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
  assert.throws(() => avancer(monde), /exécuteur cassé/);
  assert.deepEqual(numeros(a), [1]); assert.deepEqual(monde.attente.map(c => c.type), ['appeler']);
  assert.deepEqual(monde.journal.map(c => c.type), ['appeler', 'essai.casse']);
  avancer(monde); avancer(monde);
  assert.deepEqual(numeros(a), [1, 2], 'chaque commande s\'applique une fois'); assert.equal(monde.attente.length, 0);
  assert.deepEqual(monde.journal.map(c => c.type), ['appeler', 'essai.casse', 'appeler']);
});

test('commandes : soumettre garde une copie en données simples (nombres finis, chaînes, booléens ; le reste devient null, que l\'exécuteur refuse)', () => {
  const { monde, a } = petitMonde();
  // une commande qui se contient elle-même : la boucle ne passe pas dans la file
  const boucle = { type: 'appeler', org: 1, x: 36, y: 15 }; boucle.boucle = boucle;
  soumettre(monde, boucle); avancer(monde);
  assert.deepEqual(numeros(a), [1]);
  assert.doesNotThrow(() => JSON.stringify(monde.journal)); assert.doesNotThrow(() => JSON.stringify(instantane(monde), (k, v) => ArrayBuffer.isView(v) ? Array.from(v) : v));
  assert.equal(monde.journal.at(-1).boucle, null);
  // un BigInt, un accesseur qui lève, un nombre non fini, un objet, un tableau, une fonction : refusés par l'exécuteur, sans exception
  const accesseur = { type: 'appeler', x: 5, y: 5 }; Object.defineProperty(accesseur, 'org', { enumerable: true, get() { throw new Error('accesseur'); } });
  const cas = [
    [{ type: 'appeler', org: 1n, x: 5, y: 5 }, 'organisme inconnu'], [accesseur, 'organisme inconnu'],
    [{ type: 'appeler', org: 1, x: Infinity, y: 5 }, 'coordonnées invalides'], [{ type: 'appeler', org: 1, x: { valueOf: () => 5 }, y: 5 }, 'coordonnées invalides'],
    [{ type: 'appeler', org: [1], x: 5, y: 5 }, 'organisme inconnu'], [{ type: 'appeler', org: () => 1, x: 5, y: 5 }, 'organisme inconnu'],
  ];
  for (const [c, raison] of cas) {
    let e; assert.doesNotThrow(() => { e = jouer(monde, c); });
    assert.deepEqual(e.map(v => [v.type, v.raison]), [['refus', raison]]);
  }
  assert.doesNotThrow(() => JSON.stringify(monde.journal));
  // la commande gardée ne suit pas l'objet soumis s'il change ensuite
  const c = { type: 'appeler', org: 1, x: 20, y: 27 }; soumettre(monde, c); c.x = 0; avancer(monde);
  assert.deepEqual(a.etat.intentions.map(t => [t.x, t.y]).at(-1), [20, 27]);
  // une clé « __proto__ » (venue de JSON.parse) ne change pas le prototype de la copie
  soumettre(monde, JSON.parse('{ "type": "appeler", "__proto__": { "org": 1, "x": 5, "y": 5 } }'));
  const n = monde.evenements.length; avancer(monde);
  assert.deepEqual(monde.evenements.slice(n).map(v => [v.type, v.raison]), [['refus', 'organisme inconnu']]);
  assert.equal(Object.getPrototypeOf(monde.journal.at(-1)), Object.prototype);
});
