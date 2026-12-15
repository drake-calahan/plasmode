// Aides des tests des règles du corps : parties à graine (deux organismes, deux nutriments, commandes tirées au sort).
import { creerMonde, executeur, soumettre, avancer, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { creerAlea } from '../src/logique/alea.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { depenser, placerCoeur } from '../src/logique/coeur.js';
import { semer, installerVisee, sceneReference, creerJoueurPrototype, creerJoueurIntentions, boiteRonde, GRAINS9 } from '../src/logique/scenes.js';

/**
 * Le corps du J2 à deux nutriments, pour les essais dont la propriété repose sur lui (refonte du lot C1 du jalon 3) :
 * un tissu ordinaire qui contient 0,5 du second nutriment par unité de biomasse (construire exige les deux parts), et
 * aucun nutriment périssable. Le J3 donne au tissu ordinaire [1,5 ; 0] (Divergence D-1 de la partie 1 du cahier du
 * jalon 3) et fait périr P de 0,0174 par seconde (J3-01) : ces essais posent ces deux valeurs d'avant explicitement.
 */
export const CORPS_J2 = Object.freeze({ composition: [1.5, 0.5], perte: [0, 0] });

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
 * chaque corps, un gisement de chaque nutriment, à `ecart` cellules de son centre (6 par défaut ; sous le pavage centré
 * de blocDe, à 6, « un » meurt au tic 3 858 de la graine 2 ; à 4, les trois vivent encore à 600 s, graines 1 à 5 :
 * décision 64 (c) du cahier du J2).
 */
export function mondeTrois(graine, { nourri = false, ecart = 6 } = {}) {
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
  if (nourri) places.forEach(([x, y]) => [[ecart, 0], [0, ecart], [-ecart, 0]].forEach(([dx, dy], k) => poserGisement(monde, { k, x: x + dx, y: y + dy, rayon: 2, quantite: 150, richesse: 2, odorat: 5 })));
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

/**
 * Variante du harnais aux tics choisis (cahier du jalon 1, § 7.4, tâche 9, reste). Un instantané (passé par JSON) est
 * pris à chaque tic de `prises` : après les commandes de ce tic si `apresCommandes` (la file d'attente en fait alors
 * partie, et la reprise joue ce tic sans en rejouer les commandes), avant elles sinon. Chaque reprise joue `duree` tics,
 * et son empreinte est comparée à celle de la partie continue aux tics multiples de `pas` et à son dernier tic.
 * `observer(monde)`, s'il est donné, est appelé dans la partie continue à chaque tic, après les commandes du tic.
 * Rend { comparaisons, ecarts, prises } (prises : le nombre d'instantanés).
 */
export function harnaisPrises(creer, { prises, duree, pas = 20, apresCommandes = false, observer = null }) {
  const { monde, avantTic = () => {} } = creer();
  const voulues = new Set(prises), debut = Math.min(...prises), fin = Math.max(...prises) + duree, bouts = new Set(prises.map(p => p + duree));
  const instantanes = [], empreintes = new Map(), compte = tic => tic % pas === 0 || bouts.has(tic);
  const prendre = () => instantanes.push(JSON.parse(JSON.stringify(instantane(monde))));
  while (monde.tic < fin) {
    const t = monde.tic;
    if (!apresCommandes && voulues.has(t)) prendre();
    avantTic(monde, t);
    if (observer) observer(monde);
    if (apresCommandes && voulues.has(t)) prendre();
    avancer(monde);
    if (monde.tic > debut && compte(monde.tic)) empreintes.set(monde.tic, empreinteMonde(monde));
  }
  let comparaisons = 0;
  const ecarts = [];
  for (const s of instantanes) {
    const { monde: m, avantTic: a = () => {} } = creer();
    restaurer(m, s);
    const bout = s.tic + duree;
    let premier = apresCommandes;   // le tic de l'instantané : ses commandes sont déjà dans la file
    while (m.tic < bout) {
      if (!premier) a(m, m.tic);
      premier = false;
      avancer(m);
      if (!(m.tic % pas === 0 || m.tic === bout)) continue;
      comparaisons++;
      if (empreintes.get(m.tic) !== empreinteMonde(m)) { ecarts.push(`instantané du tic ${s.tic} : la partie reprise diverge au tic ${m.tic}`); break; }
    }
  }
  return { comparaisons, ecarts, prises: instantanes.length };
}

/**
 * La scène qui fait changer chaque champ déclaré du jalon 1 au moins une fois (cahier du jalon 1, § 7.4, tâche 9,
 * reste), à l'acte I, dans la boîte ronde aux 9 grains (120 × 90, graine 7). Quatre organismes :
 *   ouest (le joueur, cap continu allumé : capX, capY, ecart) et est, chacun avec son joueur scripté à intentions ;
 *   poche, semé dans une poche murée sans nourriture : son cœur meurt de faim, son corps délié aussi (mort) ;
 *   bande, figé et au sucre périssable, dans deux salles murées hors de la boîte, un gisement dans chacune : la salle
 *   sans cœur est un corps délié sur un gisement, qui reçoit un cœur provisoire ; au tic 600 un pont de cellules relie
 *   les salles, le cœur provisoire fond dans le cœur de départ, plein (trop-plein).
 * Les capacités du suivi sont réduites (3 pistes, 48 cellules d'empreintes) : les débordements comptent. Commandes : regler (cran de poche,
 * curiosité d'ouest et d'est, aux verrous près), viser, remplacer, rappeler, couper, la commande d'essai de dépense ; un
 * petit gisement s'épuise ; un gisement est posé au tic 1 000 (un apport). Aux tics 1 150 et 1 750, une commande tombe
 * dans les fenêtres du test d'instantané. Rend { monde, avantTic } pour les harnais.
 */
export function sceneTousLesChamps() {
  const monde = creerMonde({ largeur: 120, hauteur: 90, graine: 7, nutriments: 1 });
  installerRegles(monde, { structures: { maxPistes: 3, cellulesPistes: 48 } });
  installerVisee(monde); installerCommandesEssai(monde);
  boiteRonde(monde, 60, 45, 42);
  for (const [x, y, rayon, q] of GRAINS9) poserGisement(monde, { k: 0, x, y, rayon, quantite: q, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 36, y: 44, rayon: 1, quantite: 2, richesse: 1.5, odorat: 6 });   // petit : vite épuisé
  const L = monde.L;
  for (let y = 4; y <= 6; y++) for (let x = 4; x <= 6; x++) monde.mur[y * L + x] = 0;               // la poche
  for (let y = 81; y <= 87; y++) for (let x = 2; x <= 27; x++) monde.mur[y * L + x] = x === 14 ? 1 : 0;   // les deux salles
  poserGisement(monde, { k: 0, x: 6, y: 84, rayon: 2, quantite: 400, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 0, x: 21, y: 84, rayon: 2, quantite: 400, richesse: 1.5, odorat: 0 });
  const a = creerCorps(monde, { nom: 'ouest', joueur: true, surcharges: { capContinu: 1 } }), b = creerCorps(monde, { nom: 'est' });
  const c = creerCorps(monde, { nom: 'poche' }), d = creerCorps(monde, { nom: 'bande', surcharges: { gExploratrice: 0, perte: [0.001] } });
  semer(monde, a, 32, 40, 2); semer(monde, b, 88, 50, 2); semer(monde, c, 5, 5, 1, { phi: 0.2, m: 0.3, psi: 0.2 });
  const salle = x0 => {
    for (let y = 82; y <= 86; y++) for (let x = x0; x <= x0 + 6; x++) {
      const i = y * L + x;
      if (naitre(monde, d, i, 1)) { monde.phi[0][i] = 1; monde.provision[0][i] = d.P.capaciteReserve[0]; }
    }
  };
  salle(3); salle(17); placerCoeur(monde, d, 84 * L + 6);
  monde.etat.acte = 1;
  const ja = creerJoueurIntentions(monde, a, { phase: 1 }), jb = creerJoueurIntentions(monde, b, { phase: 11 });
  const regler = (m, org, parametre, valeur) => soumettre(m, { type: 'regler', org, parametre, valeur });
  const avantTic = (m, tic) => {
    const A = m.organismes[1];
    ja.tic(); jb.tic();
    if (tic === 50) regler(m, 3, 'cran', 2);
    if (tic === 100) soumettre(m, { type: 'viser', org: 1, x: 38, y: 30 });
    if (tic === 160) regler(m, 1, 'curiosite', 2);
    if (tic === 200) regler(m, 2, 'curiosite', 0);
    if (tic === 300 && A.etat.intentions.length > 0) soumettre(m, { type: 'remplacer', org: 1, epingle: A.etat.intentions[0].n, x: 60, y: 14 });
    if (tic === 420) soumettre(m, { type: 'rappeler', org: 1, tout: true });
    if (tic === 470) regler(m, 1, 'curiosite', 1);
    if (tic === 510) regler(m, 2, 'curiosite', 1);
    if (tic === 600) for (let x = 6; x <= 19; x++) { const i = 84 * L + x; m.mur[i] = 0; if (m.proprio[i] === 0 && naitre(m, m.organismes[4], i, 1)) m.phi[0][i] = 1; }
    if (tic === 700 && A.etat.coeurs.length > 0) {
      const cc = A.etat.coeurs[0].cellule, x = cc % L, y = (cc / L) | 0;
      soumettre(m, { type: 'couper', org: 1, x0: x - 8, y0: y + 4, x1: x + 8, y1: y + 6 });
    }
    if (tic === 800) soumettre(m, { type: 'essai.depenser', org: 4, k: 0, quantite: 5 });
    if (tic === 1000) poserGisement(m, { k: 0, x: 60, y: 60, rayon: 2, quantite: 30, richesse: 1.5, odorat: 6 });
    if (tic === 1150) regler(m, 2, 'curiosite', 2);
    if (tic === 1750) regler(m, 2, 'curiosite', 1);
  };
  return { monde, avantTic };
}
