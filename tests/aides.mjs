// Aides des tests des règles du corps : parties à graine (deux organismes, deux nutriments, commandes tirées au sort).
import { creerMonde, executeur, soumettre, avancer, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { creerAlea } from '../src/logique/alea.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { depenser } from '../src/logique/coeur.js';
import { semer, installerVisee, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

/** Commande d'essai (en attendant les actes du joueur, hors de ce lot) : dépenser le trésor, qui valide ses arguments. */
export function installerCommandesEssai(monde) {
  executeur(monde, 'essai.depenser', (m, c) => {
    const org = Number.isInteger(c.org) ? m.organismes[c.org] : null;
    depenser(m, org, c.k, c.quantite);
  });
}

/** La scène de référence, avec son joueur scripté et les commandes d'essai. */
export function reference(o = {}) {
  const s = sceneReference(o); installerCommandesEssai(s.monde);
  s.joueur = creerJoueurPrototype(s.monde, s.org);
  return s;
}

/**
 * Un monde tiré au sort : murs en taches, gisements des deux nutriments, deux organismes aux paramètres différents
 * (le second entretient son tissu avec les deux nutriments, a une pompe, un nutriment périssable, un petit trésor).
 */
export function mondeAleatoire(graine, { L = 64, H = 48, K = 2 } = {}) {
  const alea = creerAlea(graine * 7919 + 13);
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: K });
  installerRegles(monde); installerVisee(monde); installerCommandesEssai(monde);
  for (let t = 0; t < 6; t++) {
    const cx = 2 + alea.entier(L - 4), cy = 2 + alea.entier(H - 4), r = 1 + alea.entier(3);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = cx + x, Y = cy + y; if (X > 0 && Y > 0 && X < L - 1 && Y < H - 1 && x * x + y * y <= r * r) monde.mur[Y * L + X] = 1; }
  }
  const centres = [[Math.floor(L / 4), Math.floor(H / 2)], [Math.floor(3 * L / 4), Math.floor(H / 2)]];
  for (const [cx, cy] of centres) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) monde.mur[(cy + y) * L + cx + x] = 0;
  for (let g = 0; g < 8; g++) poserGisement(monde, { k: g % K, x: 3 + alea.entier(L - 6), y: 3 + alea.entier(H - 6), rayon: 1 + alea.entier(3), quantite: 20 + alea.entier(40), richesse: 1 + alea.suivant(), odorat: 4 + alea.entier(4) });
  const a = creerCorps(monde, { nom: 'un', joueur: true, surcharges: { composition: K === 2 ? [1.5, 0.5] : [1.5] } });
  const b = creerCorps(monde, { nom: 'deux', surcharges: K === 2
    ? { entretien: [0.01, 0.004], perte: [0, 0.002], pompe: 0.25, composition: [1.2, 0.8], mu: 1.5, bloc: 7 }
    : { pompe: 0.25, mu: 1.5, bloc: 7 } });
  semer(monde, a, centres[0][0], centres[0][1], 2, { phi: 1.2, psi: 1 });
  semer(monde, b, centres[1][0], centres[1][1], 2, { phi: 1.0, psi: 0.8 });
  return { monde, alea, orgs: [a, b] };
}

const NOMS_REGLAGES = Object.keys(REGLAGES);

/**
 * Une commande tirée au sort, valide ou non (organisme inconnu, coordonnées hors maille ou non entières, épingle
 * inconnue, paramètre non réglable ou hors de ses bornes…) : viser, appeler, remplacer, rappeler, couper, regler, et la
 * commande d'essai essai.depenser.
 */
export function commandeAuHasard(monde, alea) {
  const { L, H } = monde, org = alea.suivant() < 0.9 ? 1 + alea.entier(2) : [0, 7, -1, 1.5, '1'][alea.entier(5)];
  const x = () => alea.suivant() < 0.9 ? alea.entier(L) : [-3, L + 2, 2.5, NaN][alea.entier(4)];
  const y = () => alea.suivant() < 0.9 ? alea.entier(H) : [-3, H + 2, 0.5, Infinity][alea.entier(4)];
  const r = alea.suivant();
  if (r < 0.3) return { type: 'viser', org, x: alea.suivant() < 0.15 ? -1 : x(), y: y() };
  if (r < 0.45) return { type: 'appeler', org, x: x(), y: y() };
  if (r < 0.55) {
    // rappeler (toutes, ou une épingle par son numéro) ou remplacer (cahier du jalon 1, § 7.4, tâche 4)
    const u = alea.suivant();
    return u < 0.25 ? { type: 'rappeler', org, tout: true } : u < 0.6 ? { type: 'rappeler', org, epingle: alea.entier(8) } : { type: 'remplacer', org, epingle: alea.entier(8), x: x(), y: y() };
  }
  if (r < 0.75) return { type: 'couper', org, x0: x(), y0: y(), x1: x(), y1: y() };
  if (r < 0.9) {
    // un réglage (cran, curiosite ; garde et phaseRelais, fermés au J1 ; cahier du jalon 1, § 7.4, tâche 10), parfois un
    // autre nom, une valeur de sa table ou une autre
    const parametre = alea.suivant() < 0.9 ? NOMS_REGLAGES[alea.entier(NOMS_REGLAGES.length)] : ['tolerance', 'inconnu', '__proto__', 'pompe'][alea.entier(4)];
    const valeurs = Object.hasOwn(REGLAGES, parametre) ? REGLAGES[parametre] : [];
    const valeur = valeurs.length > 0 && alea.suivant() < 0.8 ? valeurs[alea.entier(valeurs.length)] : [3, -1, 0.5, 1e9][alea.entier(4)];
    return { type: 'regler', org, parametre, valeur };
  }
  return { type: 'essai.depenser', org, k: alea.suivant() < 0.9 ? alea.entier(monde.K) : [5, -1, 0.5][alea.entier(3)], quantite: alea.suivant() < 0.9 ? alea.suivant() * 20 : [-1, NaN, Infinity][alea.entier(3)] };
}

/** Joue `tics` tics en soumettant de temps en temps une commande tirée au sort ; `apres(t)` après chaque tic. */
export function jouerAuHasard(monde, alea, tics, apres) {
  for (let t = 0; t < tics; t++) {
    if (alea.suivant() < 0.04) soumettre(monde, commandeAuHasard(monde, alea));
    avancer(monde);
    if (apres) apres(t);
  }
}

/**
 * Trois organismes et trois nutriments sur une maille de 72 × 56, douze gisements (J1-04a : « 600 s, 3 organismes,
 * K = 3 ») : « un » (joueur), « deux » (entretien des trois nutriments, pompe), « trois » (le second nutriment périt).
 * Sans joueur, les corps s'affament et meurent avant 600 s (graine 1 : tous à 540 s) ; `nourri` pose en plus, près de
 * chaque corps, un gisement de chaque nutriment (graine 2 : les trois vivent encore à 600 s).
 */
export function mondeTrois(graine, { nourri = false } = {}) {
  const monde = creerMonde({ largeur: 72, hauteur: 56, graine, nutriments: 3 });
  installerRegles(monde);
  const alea = creerAlea(graine * 104729 + 7);
  for (let g = 0; g < 12; g++) poserGisement(monde, { k: g % 3, x: 4 + alea.entier(64), y: 4 + alea.entier(48), rayon: 1 + alea.entier(3), quantite: 30 + alea.entier(40), richesse: 1 + alea.suivant(), odorat: 5 });
  const orgs = [
    creerCorps(monde, { nom: 'un', joueur: true, surcharges: { composition: [1.4, 0.4, 0.2] } }),
    creerCorps(monde, { nom: 'deux', surcharges: { composition: [1.0, 0.6, 0.4], entretien: [0.01, 0.004, 0.002], pompe: 0.25 } }),
    creerCorps(monde, { nom: 'trois', surcharges: { composition: [1.2, 0.3, 0.5], perte: [0, 0.002, 0] } }),
  ];
  const places = [[14, 14], [58, 14], [36, 42]];
  orgs.forEach((org, o) => {
    const [x, y] = places[o];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { monde.mur[(y + dy) * monde.L + x + dx] = 0; monde.gisement[(y + dy) * monde.L + x + dx] = 0; }
    semer(monde, org, x, y, 2, { phi: 1.1, psi: 0.9 });
  });
  if (nourri) places.forEach(([x, y]) => [[6, 0], [0, 6], [-6, 0]].forEach(([dx, dy], k) => poserGisement(monde, { k, x: x + dx, y: y + dy, rayon: 2, quantite: 150, richesse: 2, odorat: 5 })));
  return { monde, orgs };
}

/**
 * Harnais du test d'instantané (cahier du jalon 1, § 7.3, tâche 9 ; repris par les lots 0b et A). `creer()` rend
 * { monde, avantTic } : un monde neuf, ses règles installées, et `avantTic(monde, tic)`, les commandes du tic (le même
 * script pour la partie continue et les parties reprises ; il ne lit que le monde qu'on lui donne). La partie joue
 * `chauffe` tics, puis un instantané est pris à chacun des 10 tics d'une seconde (passé par JSON : des données simples) ;
 * chacun, repris dans un monde neuf (`creer()` de nouveau, puis restaurer), joue `tics` tics, et son empreinte est
 * comparée à celle de la partie continue tous les `pas` tics (10 ou plus ; l'empreinte couvre tout l'état : un écart, une
 * fois né, ne se referme pas ; la calculer à chaque tic coûtait 124 s pour les deux parties du test, 12 ms par appel). Rend { comparaisons, ecarts }
 * (le premier désaccord de chaque reprise).
 */
export function harnaisInstantane(creer, { chauffe = 600, tics = 500, pas = 50 } = {}) {
  const { monde, avantTic = () => {} } = creer();
  for (let t = 0; t < chauffe; t++) { avantTic(monde, monde.tic); avancer(monde); }
  const instantanes = [], empreintes = new Map(), T0 = monde.tic;
  for (let p = 0; p < 10 + tics; p++) {
    if (p < 10) instantanes.push(JSON.parse(JSON.stringify(instantane(monde))));
    avantTic(monde, monde.tic); avancer(monde);
    // seulement les tics que les reprises compareront : T0 + p + pas·j (p de 0 à 9, j ≥ 1)
    const d = monde.tic - T0;
    if (d >= pas && d % pas < 10) empreintes.set(monde.tic, empreinteMonde(monde));
  }
  let comparaisons = 0;
  const ecarts = [];
  for (const s of instantanes) {
    const { monde: m, avantTic: a = () => {} } = creer();
    restaurer(m, s);
    for (let t = 0; t < tics; t++) {
      a(m, m.tic); avancer(m);
      if ((t + 1) % pas !== 0) continue;
      comparaisons++;
      const e = empreintes.get(m.tic);
      if (e === undefined || e !== empreinteMonde(m)) { ecarts.push(`instantané du tic ${s.tic} : la partie reprise diverge au tic ${m.tic}`); break; }
    }
  }
  return { comparaisons, ecarts };
}
