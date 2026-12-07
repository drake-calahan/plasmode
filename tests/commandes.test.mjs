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
import { REGLABLES } from '../src/logique/parametres.js';

const L = 40, H = 30;
/** Monde de 40 × 30, un mur vertical en x = 30 (y 5 à 24), un gisement, deux organismes semés en (10, 15) et (22, 15). */
function petitMonde() {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 5 });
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
  const { dist, calculer } = creerDistances(L, H);
  calculer(monde.mur, [15 * L + 36]);
  for (const i of [15 * L + 36, 15 * L + 25, 3 * L + 30, 20 * L + 12]) {
    const attendu = dist[i] < LOIN ? Math.max(0, 60 - dist[i] / PAS) : 0;
    assert.ok(Math.abs(a.attrait[i] - attendu) < 1e-12, `cellule ${i} : ${a.attrait[i]} au lieu de ${attendu}`);
  }
  assert.equal(a.attrait[15 * L + 36], 60, 'la cible elle-même : la portée');
  assert.ok(a.attrait[15 * L + 29] < a.attrait[4 * L + 30], 'derrière le mur, il faut le contourner');
  // une autre : numéro 2 ; l'attrait est celui de la plus proche
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
  assert.deepEqual(numeros(a), [1, 2]);
  calculer(monde.mur, [15 * L + 36, 5 * L + 5]);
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
    jouer(monde, { type: 'regler', org: 1, nom: 'porteeIntention', valeur: 100 });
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

test('regler : un paramètre de la liste blanche, bornes vérifiées ; refus de tout le reste', () => {
  const { monde, a, b } = petitMonde();
  assert.deepEqual(jouer(monde, { type: 'regler', org: 1, nom: 'pompe', valeur: 0.3 }), []);
  assert.equal(a.P.pompe, 0.3); assert.equal(b.P.pompe, 0.15, 'l\'autre organisme garde le sien');
  jouer(monde, { type: 'regler', org: 1, nom: 'mu', valeur: 1.5 }); assert.equal(a.P.mu, 1.5);
  jouer(monde, { type: 'regler', org: 1, nom: 'prelevement', k: 0, valeur: 4 }); assert.deepEqual(a.P.prelevement, [4]);
  // intentionsMax n'est plus un paramètre (les jetons le remplacent) : refusé, rien ne change
  assert.deepEqual(refus(jouer(monde, { type: 'regler', org: 1, nom: 'intentionsMax', valeur: 4 })).map(v => v.raison), ['paramètre non réglable']);
  assert.equal(a.P.intentionsMax, undefined);
  // la portée de l'attrait change : l'attrait est recalculé
  jouer(monde, { type: 'appeler', org: 1, x: 36, y: 15 });
  jouer(monde, { type: 'regler', org: 1, nom: 'porteeIntention', valeur: 20 });
  assert.equal(a.attrait[15 * L + 36], 20);
  assert.equal(a.attrait[15 * L + 10], 0, 'hors de la nouvelle portée');
  // le nombre d'épingles ne se règle pas : regler intentionsMax est refusé et les épingles restent (deux jetons)
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
  assert.deepEqual(refus(jouer(monde, { type: 'appeler', org: 1, x: 20, y: 27 })).map(v => v.raison), ['aucun jeton']);
  jouer(monde, { type: 'regler', org: 1, nom: 'intentionsMax', valeur: 1 });
  assert.deepEqual(numeros(a), [1, 2]);
  const P = JSON.stringify(a.P);
  const cas = [
    [{ nom: 'tolerance', valeur: 0.1 }, 'paramètre non réglable'], [{ nom: 'iterationsMax', valeur: 4 }, 'paramètre non réglable'],
    [{ nom: 'inconnu', valeur: 1 }, 'paramètre non réglable'], [{ valeur: 1 }, 'paramètre non réglable'], [{ nom: 'toString', valeur: 1 }, 'paramètre non réglable'],
    [{ nom: 'mu', valeur: 1.3 }, 'valeur invalide'], [{ nom: 'mu', valeur: 3 }, 'valeur invalide'], [{ nom: 'pompe', valeur: -0.1 }, 'valeur invalide'],
    [{ nom: 'pompe', valeur: NaN }, 'valeur invalide'], [{ nom: 'pompe', valeur: '0.2' }, 'valeur invalide'], [{ nom: 'pompe' }, 'valeur invalide'],
    [{ nom: 'intentionsMax', valeur: 2.5 }, 'paramètre non réglable'], [{ nom: 'intentionsMax', valeur: 0 }, 'paramètre non réglable'],
    // retirés du jeu (coeurMobile) ou réservés aux outils de mesure (coeurMorceau) : cahier du jalon 1, § 7.2
    [{ nom: 'coeurMobile', valeur: 1 }, 'paramètre non réglable'], [{ nom: 'coeurMorceau', valeur: 1 }, 'paramètre non réglable'],
    [{ nom: 'prelevement', valeur: 4 }, 'nutriment invalide'], [{ nom: 'prelevement', k: 1, valeur: 4 }, 'nutriment invalide'],
    [{ nom: 'prelevement', k: 0.5, valeur: 4 }, 'nutriment invalide'], [{ nom: 'pompe', k: 0, valeur: 0.2 }, 'nutriment invalide'],
  ];
  for (const [c, raison] of cas) {
    const e = jouer(monde, { type: 'regler', org: 1, ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison]), [['refus', 'regler', raison]], JSON.stringify(c));
  }
  assert.equal(JSON.stringify(a.P), P, 'un refus ne change rien');
  // chaque paramètre réglable existe, avec des bornes cohérentes et sa valeur par défaut dans ses bornes
  for (const [nom, r] of Object.entries(REGLABLES)) {
    const v = Array.isArray(a.P[nom]) ? b.P[nom][0] : b.P[nom];
    assert.ok(typeof v === 'number' && r.min <= v && v <= r.max && r.min < r.max, `${nom} : ${v} dans [${r.min}, ${r.max}]`);
  }
  assert.ok(!('tolerance' in REGLABLES) && !('iterationsMax' in REGLABLES) && !('preconditionneur' in REGLABLES), 'le solveur ne se règle pas');
});

test('commandes : aucune exception, même sur des commandes mal formées ; la partie se rejoue depuis son journal', () => {
  const jouerTout = () => {
    const { monde } = petitMonde();
    const commandes = [
      { type: 'appeler' }, { type: 'appeler', org: {}, x: [], y: null }, { type: 'rappeler', org: 1, numero: -1 }, { type: 'couper', org: 1, x0: 1e300, y0: 1, x1: 2, y1: 2 },
      { type: 'regler', org: 1, nom: '__proto__', valeur: 1 }, { type: 'regler', org: 1, nom: 'constructor', valeur: 1 }, { type: 'regler', org: 2, nom: 'Qh', valeur: 1e9 },
      { type: 'appeler', org: 1, x: 36, y: 15 }, { type: 'regler', org: 2, nom: 'Qh', valeur: 6.24 }, { type: 'couper', org: 1, x0: 9, y0: 14, x1: 11, y1: 16 },
    ];
    for (let t = 0; t < 400; t++) { if (t < commandes.length) soumettre(monde, commandes[t]); avancer(monde); }
    return monde;
  };
  const m = jouerTout();
  // (la dernière coupe passe sur le cœur : coupe partielle, refus « cœur », cahier du jalon 1, § 7.3, tâche 2)
  assert.equal(refus(m.evenements).length, 8);
  assert.deepEqual([refus(m.evenements).at(-1).commande, refus(m.evenements).at(-1).raison], ['couper', 'cœur']);
  assert.equal(m.organismes[2].P.Qh, 6.24);
  // rejeu depuis le journal : même empreinte
  const r = petitMonde().monde, j = m.journal;
  let c = 0;
  for (let t = 0; t < 400; t++) { while (c < j.length && j[c].tic === t) { const { tic, ...commande } = j[c++]; soumettre(r, commande); } avancer(r); }
  assert.equal(empreinteMonde(r), empreinteMonde(m));
  assert.deepEqual(r.evenements, m.evenements);
});

test('commandes : un type qu\'aucune règle ne sait appliquer lève avant que rien ne s\'applique ; il quitte la file, les autres s\'appliquent une fois', () => {
  for (const type of ['voler', '', 'APPELER', '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
    const { monde, a } = petitMonde(), tic = monde.tic, journal = monde.journal.length;
    soumettre(monde, { type: 'appeler', org: 1, x: 36, y: 15 }); soumettre(monde, { type }); soumettre(monde, { type: 'appeler', org: 1, x: 5, y: 5 });
    assert.throws(() => avancer(monde), /aucune règle/, `type « ${type} »`);
    // rien n'a été appliqué ni gardé au journal, la partie n'a pas avancé ; la commande inconnue a quitté la file
    assert.equal(monde.tic, tic); assert.equal(monde.journal.length, journal); assert.deepEqual(numeros(a), []);
    assert.deepEqual(monde.attente.map(c => c.type), ['appeler', 'appeler'], `type « ${type} »`);
    avancer(monde);
    assert.equal(monde.tic, tic + 1); assert.deepEqual(monde.journal.slice(journal).map(c => [c.type, c.tic]), [['appeler', tic], ['appeler', tic]]);
    assert.deepEqual(numeros(a), [1, 2]); assert.equal(monde.attente.length, 0);
    avancer(monde); avancer(monde);
    assert.equal(monde.journal.length, journal + 2, 'rien ne se rejoue'); assert.deepEqual(numeros(a), [1, 2]);
  }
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
