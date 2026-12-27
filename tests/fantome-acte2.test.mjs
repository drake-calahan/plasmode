// J3-96 (a), lot I2 (cahier du jalon 3, partie 5 § 2.5 et § 3.3 ; partie 4, J3-83) : le fantôme de deplacerCoeur écrit
// le champ 45 (apercuActe) : code de l'acte (COMMANDES.deplacerCoeur), cible (la cellule), k1 le nombre de pas (dans le
// corps, au lancement), x les pas restants à la fin du fantôme, coût 2 S × pas en S × 1 000 (0 tant que son cœur a faim, là où
// sa marche de faim est ouverte : décision 164 g), raison du refus prévu.
// Le fantôme joue la commande dans la jumelle : ses chiffres égalent l'exécution, rejouée ici dans la partie au même
// nombre de tics. Tant que le fantôme calcule, x vaut −1 (Choix du lot I2). Hors du fantôme, annulé ou sans acte de
// l'acte II, le champ vaut 0.
// Montage : le couloir des essais de sortie (tests/aides/couloir-sortie.mjs), qui ouvre deplacerCoeur, au tic 300.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { distanceDansCorps } from '../src/logique/coeur.js';
import { nouveauCoeur } from '../src/logique/corps.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

const TIC = 300;

function partie() {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 });
  PARTIE.avancerPartie(P, TIC);
  return P;
}

// la cellule du corps la plus loin du cœur de départ (dans le corps), et sa distance
function cibleLoin(monde) {
  const org = monde.organismes[1], c = org.etat.coeurs[0].cellule;
  let d = -1, t = -1;
  for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 1) { const e = distanceDansCorps(monde, org, c, i); if (e > d) { d = e; t = i; } }
  return { t, d };
}

function apercu(P, lecteur) {
  const tr = PARTIE.prendreTrame(P), v = lecteur.lire(tr.buffer), a = Array.from(v.apercuActe);
  PARTIE.rendreTrame(P, tr.buffer);
  return a;
}

test('J3-96 (a) : le fantôme de deplacerCoeur écrit pas, pas restants et coût au champ 45, égaux à l\'exécution (30 et 60 tics)', () => {
  const lecteur = creerLecteur();
  for (const tics of [30, 60]) {
    const P = partie(), monde = PARTIE.mondeDe(P), { t, d } = cibleLoin(monde), L = monde.L;
    assert.ok(d >= 4, `une cible à au moins 4 pas (${d})`);
    const commande = { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L };
    const Fa = lancerFantome(P, commande, { mode: 'complet', tics });
    ecrireFantome(P, Fa);
    // (décision 96 d, lot I3 : k2 porte le cœur déplacé, rang + 1) refondu une fois ; forme d'avant :
    //   assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 0, 0, 2000 * d, 0], `${tics} tics : en calcul, x à −1`);
    // (décision 165 e, y porte les tics par pas : 10 pour un pas payé) refondu une seconde fois ; forme d'avant :
    //   assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 1, 0, 2000 * d, 0], `${tics} tics : en calcul, x à −1`);
    // (décision 186 a, y porte la durée de l'ordre à l'arrivée, 0 tant qu'elle se calcule) refondu une troisième fois ; forme d'avant :
    //   assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 1, 10, 2000 * d, 0], `${tics} tics : en calcul, x à −1`);
    assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 1, 0, 2000 * d, 0], `${tics} tics : en calcul, x à −1`);
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const a = apercu(P, lecteur);
    // l'exécution : la même commande dans la partie, le même nombre de tics
    const Q = partie(), mq = PARTIE.mondeDe(Q), org = mq.organismes[1];
    const H = org.etat.coeurs[0]; let arrive = 0;
    PARTIE.soumettreJoueur(Q, commande);
    for (let n = 1; n <= tics; n++) { PARTIE.avancerPartie(Q, 1); if (arrive === 0 && H.cellule === t) arrive = n; }
    const reste = H.deplacement.actif !== 0 ? distanceDansCorps(mq, org, H.cellule, t) : 0;
    assert.ok(reste >= 0);
    // (décision 96 d, lot I3) refondu une fois ; forme d'avant :
    //   assert.deepEqual(a, [F.COMMANDES.deplacerCoeur, t, d, reste, 0, 0, 2000 * d, 0], `${tics} tics : prêt`);
    // (décision 165 e) refondu une seconde fois ; forme d'avant :
    //   assert.deepEqual(a, [F.COMMANDES.deplacerCoeur, t, d, reste, 1, 0, 2000 * d, 0], `${tics} tics : prêt`);
    // (décision 186 a) refondu une troisième fois : y, les tics jusqu'à l'arrivée, 0 si la fin du fantôme ne l'a pas vue ; forme d'avant :
    //   assert.deepEqual(a, [F.COMMANDES.deplacerCoeur, t, d, reste, 1, 10, 2000 * d, 0], `${tics} tics : prêt`);
    assert.deepEqual(a, [F.COMMANDES.deplacerCoeur, t, d, reste, 1, arrive, 2000 * d, 0], `${tics} tics : prêt`); assert.equal(arrive > 0, reste === 0);
    if (tics === 30) assert.ok(reste > 0, 'à 30 tics, le cœur n\'est pas arrivé');
    // hors du fantôme, la trame suivante porte 0
    annulerFantome(Fa); ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], 'annulé : 0');
    PARTIE.avancerPartie(P, 1);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], 'trame suivante : 0');
  }
});

test('J3-96 (a) : une cible sans passage — refus prévu « cible invalide », ni pas ni coût ; un fantôme sans acte de l\'acte II : 0', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), L = monde.L;
  // (décision 230 a, lot T3-1) refondu une fois ; forme d'avant : « const t = 52 * L + 80;   // dans le couloir, loin du corps » : le sol relié au corps se vise, un mur non
  const t = monde.mur.indexOf(1);
  assert.notEqual(monde.proprio[t], 1);
  const Fa = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L }, { mode: 'complet', tics: 10 });
  while (!avancerFantome(Fa, 1e9).fini);
  ecrireFantome(P, Fa);
  assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, 0, 0, 0, 0, 0, F.RAISONS.cibleInvalide]);
  const Fb = lancerFantome(P, null, { mode: 'complet', tics: 10 });
  while (!avancerFantome(Fb, 1e9).fini);
  ecrireFantome(P, Fb);
  assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0]);
});

// Ajout du lot I2 après la mutation T3 de tools/sondes/mutations-i2.mjs (le champ 45 non remis à 0 par ecrireJ3), qui
// survivait au premier essai : un fantôme prêt, non annulé, puis quatre tics joués — chacune des trames suivantes (les
// trois tampons de la partie tournent) porte 0 au champ 45.
test('J3-96 (a) : après un fantôme prêt et non annulé, chaque trame des tics suivants porte 0 au champ 45 (les trois tampons)', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), { t } = cibleLoin(monde), L = monde.L;
  const Fa = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L }, { mode: 'complet', tics: 10 });
  while (!avancerFantome(Fa, 1e9).fini);
  ecrireFantome(P, Fa);
  assert.equal(apercu(P, lecteur)[0], F.COMMANDES.deplacerCoeur);
  for (let k = 0; k < 4; k++) {
    PARTIE.avancerPartie(P, 1);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], `tic ${monde.tic}`);
  }
});

// Ajouts après la contre-épreuve d'I2 (contre-i2.md, m2) : un refus prévu se sait dès le lancement (la commande est
// appliquée dans la jumelle avant tout tic) ; le Choix du lot I2 porté au directeur (lot-i2.md § 4, point 3) dit « refus :
// k1, x et coût à 0 », donc x vaut 0 pendant le calcul comme une fois prêt (et non −1, la marque d'un fantôme qui calcule
// des pas restants qu'un refus n'a pas). Une cible hors de la maille (x ou y hors de 0 … L − 1, 0 … H − 1, ou non entier)
// donne la cible −1 et la raison « invalide ».
test('J3-96 (a) : un refus prévu porte k1, x et coût à 0 pendant le calcul comme une fois prêt ; une cible hors de la maille : cible −1, « invalide »', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), L = monde.L, H = monde.H, mur = monde.mur.indexOf(1);
  const cas = [
    [{ x: mur % L, y: (mur - mur % L) / L }, mur, F.RAISONS.cibleInvalide],   // (décision 230 a : un mur ; forme d'avant : « { x: 80, y: 52 }, 52 * L + 80, dans le couloir, hors du corps »)
    [{ x: L, y: 52 }, -1, F.RAISONS.invalide],
    [{ x: -1, y: 52 }, -1, F.RAISONS.invalide],
    [{ x: 52, y: H }, -1, F.RAISONS.invalide],
    [{ x: 52, y: -1 }, -1, F.RAISONS.invalide],
    [{ x: 52.5, y: 52 }, -1, F.RAISONS.invalide],
  ];
  for (const [xy, cible, raison] of cas) {
    const Fa = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, ...xy }, { mode: 'complet', tics: 10 });
    ecrireFantome(P, Fa);
    const attendu = [F.COMMANDES.deplacerCoeur, cible, 0, 0, 0, 0, 0, raison];
    assert.deepEqual(apercu(P, lecteur), attendu, `${JSON.stringify(xy)} : en calcul`);
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), attendu, `${JSON.stringify(xy)} : prêt`);
    annulerFantome(Fa); ecrireFantome(P, Fa);
  }
});

// Ajout après la contre-épreuve d'I2 (contre-i2.md, m3) : le coût du champ 45 se compare au S que les pas brûlent dans la
// partie rejouée jusqu'à l'arrivée du cœur, mesuré sur l'étape des cœurs (cumul.pertes[0] de l'organisme avant et après
// elle, aux tics où elle publie un pas « coeurDeplace » de cause « commande »), et non à la formule 2 000 × k1. Aux autres
// tics, l'étape des cœurs ne fait rien perdre (pas de greffe de trésor, pas de fonte, sur le couloir).
test('J3-96 (a) : le coût du champ 45 égale le S brûlé par les pas de l\'exécution jusqu\'à l\'arrivée (S × 1 000)', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), { t, d } = cibleLoin(monde), L = monde.L;
  const commande = { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L };
  const Fa = lancerFantome(P, commande, { mode: 'complet', tics: 60 });
  while (!avancerFantome(Fa, 1e9).fini);
  ecrireFantome(P, Fa);
  const a = apercu(P, lecteur);
  assert.equal(a[F.AA_K1], d);
  // l'exécution, jusqu'à l'arrivée
  const Q = partie(), mq = PARTIE.mondeDe(Q), org = mq.organismes[1], H = org.etat.coeurs[0];
  const e = mq.etapes.find(x => x.nom === 'coeurs'), f = e.fonction;
  let brule = 0, pas = 0, ailleurs = 0;
  e.fonction = m => {
    const p0 = org.etat.cumul.pertes[0], n0 = m.evenements.length;
    f(m);
    const q = org.etat.cumul.pertes[0] - p0;
    let k = 0;
    for (let j = n0; j < m.evenements.length; j++) { const v = m.evenements[j]; if (v.type === 'coeurDeplace' && v.cause === 'commande' && v.org === 1) k++; }
    if (k > 0) { brule += q; pas += k; } else ailleurs += Math.abs(q);
  };
  PARTIE.soumettreJoueur(Q, commande);
  for (let k = 0; k < 600 && (k === 0 || H.deplacement.actif !== 0); k++) PARTIE.avancerPartie(Q, 1);
  assert.equal(H.deplacement.actif, 0, 'le déplacement est fini');
  assert.equal(H.cellule, t, 'le cœur est arrivé');
  assert.equal(pas, d, `${pas} pas faits pour ${d} prévus`);
  assert.equal(ailleurs, 0, 'aucune perte de l\'étape des cœurs hors des pas');
  assert.equal(a[F.AA_COUT], Math.round(1000 * brule), `coût ${a[F.AA_COUT]} contre ${brule} S brûlés`);
});

// ---------------------------------------------------------------- lot I3 : vouer, fermer, ouvrir (J3-96 (a))
// J3-96 (a), lot I3 (partie 5 § 3.1 : vouer, fermer et ouvrir sont des actes à fantôme) : le fantôme écrit le champ 45 —
// code de l'acte, cible (la cellule de la place du site, y·L + x du champ 41 ; −1 pour un site absent), k1 le site, x
// l'effet dans la jumelle après la commande (vouer : le code de la vocation du site, 0 sans vœu ; fermer et ouvrir : 1 si
// le Sphincter est fermé, 0 sinon), k2, y et coût à 0, raison du refus prévu. Ces nombres égalent l'exécution de la même
// commande dans la partie au tic suivant (site relu par lireSite, refus relu dans les événements). Choix du lot I3 pour
// les colonnes (au directeur). Montage : la scène du Phage avec son Sphincter fermé au tic 0 (scenePhage, partie 2 § 5.6),
// en partie (scène 'phage'), et un second site, un Pont fabriqué mûr sur la cellule 10, sa carte Sphincter posée par une
// fin de pouls (majSitesOrgane).
import { fabriquerSite, poserScore, majSitesOrgane, lireSite, ETATS_SITE, VOCATIONS } from '../src/logique/organes/sites-organe.js';

function partiePhage(tic) {
  const P = PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 });
  const monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  const s = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.pont, cellules: [4 * L + 4 + 9], maturite: 10, etat: ETATS_SITE.mur });
  poserScore(org, s, 'pont', 1);
  const g = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.pont, cellules: [4 * L + 4 + 29], maturite: 2, etat: ETATS_SITE.germe });
  poserScore(org, g, 'pont', 1);
  majSitesOrgane(monde, org);
  PARTIE.avancerPartie(P, tic);
  return { P, monde, org, mur: s, germe: g };
}
// l'exécution : la commande soumise, un tic joué ; le refus du joueur (code), et le site relu
function executer(tic, commande) {
  const { P, monde, org } = partiePhage(tic), refus = [];
  const e = monde.etapes.find(x => x.nom === 'commandes'), f = e.fonction;
  e.fonction = m => { const k = m.evenements.length; f(m); for (let j = k; j < m.evenements.length; j++) if (m.evenements[j].type === 'refus') refus.push(m.evenements[j].code | 0); };
  PARTIE.soumettreJoueur(P, commande);
  PARTIE.avancerPartie(P, 1);
  return { site: lireSite(org, commande.site), refus: refus[0] ?? 0, monde };
}

test('J3-96 (a) : le fantôme de vouer, fermer et ouvrir écrit le champ 45 ; effet et refus prévu égaux à l\'exécution au tic suivant', () => {
  const lecteur = creerLecteur(), C = F.COMMANDES;
  const { mur, germe } = partiePhage(0);
  assert.deepEqual(lireSite(partiePhage(0).org, mur).cartes, ['sphincter'], 'le site mûr offre le Sphincter');
  const cas = [
    [120, { type: 'vouer', site: mur, carte: 'sphincter' }, s => VOCATIONS[s.vocation] ?? 0, 0],
    [120, { type: 'vouer', site: mur, carte: 'citerne' }, s => VOCATIONS[s.vocation] ?? 0, F.RAISONS.invalide],
    [120, { type: 'vouer', site: germe, carte: 'sphincter' }, s => VOCATIONS[s.vocation] ?? 0, F.RAISONS.sitePasMur],
    [120, { type: 'ouvrir', site: 0 }, s => (s.ferme ? 1 : 0), 0],
    [120, { type: 'fermer', site: 0 }, s => (s.ferme ? 1 : 0), 0],
    [30, { type: 'ouvrir', site: 0 }, s => (s.ferme ? 1 : 0), F.RAISONS.verrou],
    [120, { type: 'fermer', site: mur }, s => (s.ferme ? 1 : 0), F.RAISONS.invalide],
  ];
  for (const [tic, commande, effet, raison] of cas) {
    const { P, monde, org } = partiePhage(tic), L = monde.L, s0 = lireSite(org, commande.site), cible = s0.y * L + s0.x;
    const Fa = lancerFantome(P, commande, { mode: 'complet', tics: 10 });
    ecrireFantome(P, Fa);
    const a = apercu(P, lecteur);
    const x = executer(tic, commande);
    const attendu = [C[commande.type], cible, commande.site, effet(x.site), 0, 0, 0, x.refus];
    assert.equal(x.refus, raison, `${JSON.stringify(commande)} au tic ${tic} : le refus de l'exécution`);
    assert.deepEqual(a, attendu, `${JSON.stringify(commande)} au tic ${tic} : en calcul`);
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), attendu, `${JSON.stringify(commande)} au tic ${tic} : prêt`);
    annulerFantome(Fa); ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], 'annulé : 0');
  }
  // un site absent : cible −1, refus « invalide »
  const { P } = partiePhage(120);
  const Fa = lancerFantome(P, { type: 'ouvrir', site: 30 }, { mode: 'complet', tics: 10 });
  ecrireFantome(P, Fa);
  assert.deepEqual(apercu(P, lecteur), [C.ouvrir, -1, 30, 0, 0, 0, 0, F.RAISONS.invalide]);
});

// Décision 96 (d), lot I3 : le champ 45 d'un déplacement non refusé porte en k2 le numéro du cœur déplacé (rang + 1), en
// calcul comme prêt ; un refus prévu garde k2 à 0 (l'essai des refus plus haut).
test('décision 96 (d) : le fantôme du déplacement écrit le cœur déplacé en k2 (rang + 1)', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), { t } = cibleLoin(monde), L = monde.L;
  const Fa = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L }, { mode: 'complet', tics: 10 });
  ecrireFantome(P, Fa);
  assert.equal(apercu(P, lecteur)[F.AA_K2], 1, 'en calcul');
  while (!avancerFantome(Fa, 1e9).fini);
  ecrireFantome(P, Fa);
  assert.equal(apercu(P, lecteur)[F.AA_K2], 1, 'prêt');
  annulerFantome(Fa);
});

// ---------------------------------------------------------------- lot I4 : Tribut, Pacte, Fusionner (J3-96 (a), § 2.5)
// Le fantôme des actes de traiter de l'acte II écrit le champ 45 comme le Troc (lot R6, apercuTroc) : code traiter (11),
// cible la rivale (son numéro d'organisme), k1 et x pour le Tribut (0 pour le Pacte et la Fusion), raison du refus prévu,
// égale à celle de l'exécution au tic suivant (0 si l'acte passe). Montage : la scène lichen de partie.js (rivale 2 au
// contact), notions du Troc plus tribut, pacte, fusionner ; trésors posés (tests/aides/troc.mjs).
// Mutation qui doit faire échouer l'essai : le champ 45 laissé à 0 pour ces actes (forme d'avant de fantome.js).
import { poserTresor as poserTresorI4, NOTIONS_TROC as NOTIONS_TROC_I4 } from './aides/troc.mjs';

test('J3-96 (a), lot I4 : le fantôme du Tribut, du Pacte et de la Fusion écrit le champ 45 ; la raison prévue égale celle de l\'exécution', () => {
  const lecteur = creerLecteur(), raisons = [];
  for (const c of [{ acte: 'tribut', k1: 0, x: 20 }, { acte: 'tribut', k1: 0, x: 80 }, { acte: 'pacte' }, { acte: 'fusionner' }]) {
    const P = PARTIE.creerPartie({ scene: 'lichen', lumiere: 0, notions: [...NOTIONS_TROC_I4, 'tribut', 'pacte', 'fusionner'] }, { graine: 1 });
    PARTIE.avancerPartie(P, 30);
    const m = PARTIE.mondeDe(P), [, joueur, lichen] = m.organismes;
    poserTresorI4(lichen, 0, [100, 0]); poserTresorI4(joueur, 0, [20, 30]);
    const commande = { type: 'traiter', cible: 2, ...c };
    const Fa = lancerFantome(P, commande, { mode: 'complet', tics: 1 });
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const tr = PARTIE.prendreTrame(P), a = Array.from(lecteur.lire(tr.buffer).apercuActe);
    PARTIE.rendreTrame(P, tr.buffer);
    annulerFantome(Fa);
    // l'exécution au tic suivant : la raison du refus de traiter (0 si aucun)
    PARTIE.soumettreJoueur(P, commande);
    PARTIE.avancerPartie(P, 1);
    const t2 = PARTIE.prendreTrame(P), v = lecteur.lire(t2.buffer);
    let raison = 0;
    for (let r = 0; r < F.EV_LIGNES; r++) {
      const b = r * F.EV_LARGEUR;
      if (v.evenements[b + F.EV_TYPE] === F.EVENEMENTS.refus && v.evenements[b + F.EV_A1] === F.COMMANDES.traiter) raison = v.evenements[b + F.EV_A2];
    }
    PARTIE.rendreTrame(P, t2.buffer);
    assert.deepEqual([a[F.AA_CODE], a[F.AA_CIBLE], a[F.AA_K1], a[F.AA_X], a[F.AA_RAISON]], [F.COMMANDES.traiter, 2, c.k1 ?? 0, c.x ?? 0, raison], `${c.acte} ${c.x ?? ''} : champ 45 (${a})`);
    raisons.push(raison);
  }
  assert.ok(raisons.includes(0), `un acte passe (${raisons})`);
  assert.ok(raisons.some(r => r !== 0), `un acte refusé (${raisons})`);
});

// (lot I4b, m5 de contre-i4.md) J3-96 (a) demande aussi que l'effet sur l'Humeur prévu égale celui de l'exécution : le
// champ 31 (additionFantome, AF_HUMEUR) du fantôme du Tribut, du Pacte et de la Fusion, contre la variation de l'Humeur
// de la rivale entre la soumission et le tic suivant. Même montage que l'essai précédent, plus un Tribut de 20 P (la
// valeur de S pour le Lichen de la scène est nulle : le Tribut en S passe sans changer l'Humeur ; celui en P la monte de 1).
// Mutation qui doit faire échouer l'essai : l'Humeur du champ 31 laissée à 0 (r[7] = 0 dans ecrireFantome).
test('J3-96 (a), lot I4b : l\'effet sur l\'Humeur prévu par le fantôme du Tribut, du Pacte et de la Fusion (champ 31) égale celui de l\'exécution', () => {
  const lecteur = creerLecteur(), effets = [];
  for (const c of [{ acte: 'tribut', k1: 0, x: 20 }, { acte: 'tribut', k1: 1, x: 20 }, { acte: 'tribut', k1: 0, x: 80 }, { acte: 'pacte' }, { acte: 'fusionner' }]) {
    const P = PARTIE.creerPartie({ scene: 'lichen', lumiere: 0, notions: [...NOTIONS_TROC_I4, 'tribut', 'pacte', 'fusionner'] }, { graine: 1 });
    PARTIE.avancerPartie(P, 30);
    const m = PARTIE.mondeDe(P), [, joueur, lichen] = m.organismes;
    poserTresorI4(lichen, 0, [100, 0]); poserTresorI4(joueur, 0, [20, 30]);
    const commande = { type: 'traiter', cible: 2, ...c };
    const Fa = lancerFantome(P, commande, { mode: 'complet', tics: 1 });
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const tr = PARTIE.prendreTrame(P), prevu = lecteur.lire(tr.buffer).additionFantome[F.AF_HUMEUR];
    PARTIE.rendreTrame(P, tr.buffer);
    annulerFantome(Fa);
    const h0 = PARTIE.mondeDe(P).organismes[2].humeur[0];
    PARTIE.soumettreJoueur(P, commande);
    PARTIE.avancerPartie(P, 1);
    const execute = PARTIE.mondeDe(P).organismes[2].humeur[0] - h0;
    assert.equal(prevu, execute, `${c.acte} ${c.x ?? ''} : Humeur prévue ${prevu}, exécutée ${execute}`);
    effets.push(execute);
  }
  assert.ok(effets.some(h => h !== 0), `un acte change l'Humeur (${effets})`);
});

// Décision 164 (g), tâche S1-2a3 : tant que son cœur a faim, les pas ordonnés sont gratuits, un par pasFaim
// (coeur.js) : l'aperçu dit 0 S et compte les pas restants de cette marche ; rassasié, le prix. (Refondu, décision 191 a :
// là où le cœur reste en place, coeurFixe, gratuit aussi ; forme d'avant : ['affamé, coeurFixe', 1e9, 5, 1, 40, false], le prix)
// (197 a : `deplacement.actif` dit aussi l'ordre gratuit ; formes d'avant de cet essai et des deux autres de ce fichier : « === 1 »)
test('164 g : l\'aperçu dit le prix de la règle : 0 S pour un cœur affamé, au rythme de sa marche ; 2 S par pas dès qu\'il n\'a plus faim ; de même où il reste en place (coeurFixe) ; égal à l\'exécution', () => {
  const lecteur = creerLecteur();
  for (const [nom, seuil, faim, fixe, tresor, gratuit] of [['affamé, sans trésor', 1e9, 3, 0, 0, true], ['affamé, 40 S', 1e9, 5, 0, 40, true], ['2 pouls de faim', 1e9, 2, 0, 40, false], ['jamais affamé', -1e9, 0, 0, 40, false], ['affamé, coeurFixe', 1e9, 5, 1, 40, true], ['nourri, coeurFixe', -1e9, 0, 1, 40, false]]) {
    const preparer = () => {
      const P = partie(), M = PARTIE.mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[0];
      PARTIE.avancerPartie(P, 5); org.P.faimCoeur = seuil; org.P.prelevement[0] = 0; H.faim = faim; H.tresor[0] = tresor; if (fixe) M.etatJ2.lieu.coeurFixe = 1;
      return P;
    };
    const P = preparer(), monde = PARTIE.mondeDe(P), { t, d } = cibleLoin(monde), L = monde.L, tics = faim === 2 ? 30 : 60;   // (au tic 305 ; à 2 pouls, la faim atteint 3 au tic 359)
    const commande = { type: 'deplacerCoeur', coeur: 0, x: t % L, y: (t - t % L) / L };
    const Fa = lancerFantome(P, commande, { mode: 'complet', tics });
    ecrireFantome(P, Fa);
    // (décision 165 e : y, les tics par pas) refondu une fois ; forme d'avant : « -1, 1, 0, gratuit ? 0 : 2000 * d, 0 », et « reste, 1, 0, gratuit … » une fois prêt
    // (décision 186 a : y, les tics jusqu'à l'arrivée, 0 si elle n'est pas vue) refondu une seconde fois ; forme d'avant : « gratuit ? 60 : 10 » aux deux
    assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 1, 0, gratuit ? 0 : 2000 * d, 0], `${nom} : en calcul`);
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const Q = preparer(), mq = PARTIE.mondeDe(Q), org = mq.organismes[1], H = org.etat.coeurs[0];
    PARTIE.soumettreJoueur(Q, commande); let arrive = 0; for (let n = 1; n <= tics; n++) { PARTIE.avancerPartie(Q, 1); if (arrive === 0 && H.cellule === t) arrive = n; }
    const reste = H.deplacement.actif !== 0 ? distanceDansCorps(mq, org, H.cellule, t) : 0;
    assert.equal(reste, gratuit ? d - 1 : Math.max(0, d - tics / 10), `${nom} : les pas faits en ${tics} tics`);
    if (gratuit) assert.equal(H.tresor[0], tresor, `${nom} : le trésor intact`);
    assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, reste, 1, arrive, gratuit ? 0 : 2000 * d, 0], `${nom} : prêt`);
  }
});

// (décision 165 e ; contre-épreuve de S1-2a3, Z11) l'aperçu lit la fonction de la règle pour le cœur déplacé : son prix et son rythme, égaux au premier
// pas de l'exécution
// (décision 186 a) refondu une fois : y ne dit plus le rythme du premier pas mais la durée entière, au rythme de la règle ; forme d'avant :
//   assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, 4, -1, coeur + 1, rythme, 1000 * prix * 4, 0], cas); annulerFantome(Fa);
test('165 e, 186 a : l\'aperçu dit le prix et la durée au rythme de la règle : affamé et pressé, 0 S et 10 tics le pas ; pressé sans faim, 2 S et 10 tics ; dans un corps à deux cœurs, ceux du cœur déplacé, non du premier', () => {
  const lecteur = creerLecteur();
  // [faim du premier, du second, cœur pressé (−1 aucun), cœur déplacé] → [prix d'un pas en S, tics par pas]
  for (const [f0, f1, presse, coeur, prix, rythme] of [[3, 0, 0, 0, 0, 10], [3, 0, -1, 0, 0, 60], [0, 3, 0, 0, 2, 10], [0, 3, 0, 1, 0, 60], [3, 0, 0, 1, 2, 10], [3, 3, 1, 1, 0, 10], [3, 3, 1, 0, 0, 60]]) {
    const cas = JSON.stringify([f0, f1, presse, coeur]), preparer = () => {
      const P = partie(), M = PARTIE.mondeDe(P), org = M.organismes[1], [H] = org.etat.coeurs; PARTIE.avancerPartie(P, 5);
      let c = -1; for (let a = 0; a < org.n; a++) if (distanceDansCorps(M, org, H.cellule, org.liste[a]) === 2) c = org.liste[a];
      const G = nouveauCoeur(M.K, c, H.prochain, 0); org.etat.coeurs.push(G); M.tissu[c] = 1;
      org.P.faimCoeur = -1e9; org.P.prelevement[0] = 0; [H.faim, G.faim] = [f0, f1]; H.tresor[0] = G.tresor[0] = 40;   // (au tic 305 : aucune fin de pouls avant le premier pas)
      if (presse >= 0) Object.assign(M.etatJ2.mercis[0], { org: 1, coeur: presse, fin: M.tic + 500, attaquant: 2, compte: 6 });
      return { P, M, org };
    };
    const { P, M, org } = preparer(), c = org.etat.coeurs[coeur].cellule, L = M.L;
    let t = -1; for (let a = 0; a < org.n; a++) if (distanceDansCorps(M, org, c, org.liste[a]) === 4) t = org.liste[a]; assert.ok(t >= 0);
    const commande = { type: 'deplacerCoeur', coeur, x: t % L, y: (t - t % L) / L }, Fa = lancerFantome(P, commande, { mode: 'complet', tics: 5 }); ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, 4, -1, coeur + 1, 0, 1000 * prix * 4, 0], cas);
    let su = null; for (let k = 0; k < 400 && su === null; k++) { avancerFantome(Fa, 1e9); ecrireFantome(P, Fa); const a = apercu(P, lecteur); if (a[F.AA_Y] !== 0) su = a; } annulerFantome(Fa);
    const Q = preparer(), H = Q.org.etat.coeurs[coeur]; PARTIE.soumettreJoueur(Q.P, commande); PARTIE.avancerPartie(Q.P, 5);
    assert.deepEqual([H.cellule !== c, 40 - H.tresor[0]], [rythme === 10, prix], `${cas} : l'exécution, au tic 309`);
    let n = 5; while (H.cellule !== t && n < 400) { PARTIE.avancerPartie(Q.P, 1); n++; }
    assert.deepEqual([su?.[F.AA_Y], su?.[F.AA_COUT]], [n, 1000 * (40 - H.tresor[0])], `${cas} : la durée et le prix entiers`);
  }
});
