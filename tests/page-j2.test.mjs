// La page du J2 et la campagne jouée (cahier du jalon 2, § 7.10, tâche 2 ; § 4.6 ; § 6.3 ; § 3.9 ; § 0.6, décisions 23,
// 50 et 77 g ; critère J2-37, la page). Ce que la page décide se lit ici sans navigateur : src/jeu/page.js tient
// l'adresse, le budget par image, la séance (la campagne, ses cartes, ses pauses) et les crochets du banc ; principal.js ne
// fait que les brancher sur la toile, le HUD et la boucle des images.
//   - titres et cartes tirés de textes/campagne.js ;
//   - victoire → [Continuer] → lieu suivant ; défaite → [Rejouer] ; [Rejouer] à la victoire ; [Rejouer l'acte] par
//     creerCampagne({ graine : graine + 1, lieux }) (décision 77 g) ;
//   - pause du fantôme et de la pioche : aucun tic calculé pendant la pause ;
//   - budget par image : le temps de l'image moins le rendu, au moins 8 ms (D8 amendée, § 6.3), passé au fantôme local ou
//     complet pendant la pause du fantôme, et au fantôme de carte pendant celle de la pioche (décision 23) ;
//   - ?banc&lieu, &campagne, &automate, &fantome ; window.__v2.fantome, pioche, campagne, observer ;
//   - ?mesure : le temps du fantôme local et la part de chaque étape neuve du tic (mesure.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireAdresse, budgetImage, creerSeance, creerConseil, crochetsBanc, BUDGET_MIN, AUTOMATES_PAGE, creerAutomateMonde } from '../src/jeu/page.js';
import { deciderExpert } from '../src/jeu/automates/expert.js';
import { mesurerEtapes, mesurerFantome, ETAPES_NEUVES } from '../src/jeu/mesure.js';
import { LIEUX_ACTE_I, graineDuLieu, TAILLE_BLOC_CAMPAGNE } from '../src/jeu/campagne.js';
import { creerPartie, avancerPartie, etatPartie, empreintePartie, prendreTrame, rendreTrame, mondeDe, porteePartie } from '../src/jeu/partie.js';
import { CAMPAGNE, titreLieu, pageDuLieu } from '../src/interface/textes/campagne.js';
import { LOCUS_FANTOME } from '../src/interface/textes/acte1.js';
import { profilFin } from '../src/logique/evolution/marques.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { creerCamera, redimensionner, poserBoite, paliersDe } from '../src/interface/camera.js';

const lieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const donnee = f => JSON.parse(readFileSync(new URL(`./donnees/${f}`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lieu(n)]));
// Refonte (sprint S1, lot S1-1a) : les essais qui rejouent un journal gelé du J2 (j2-campagne-g1.json, j2-detour-g1.json)
// prennent les données d'avant S1 (LIEUX_GELES) ; forme d'avant : `lieux: LIEUX` et `LIEUX.detour`.
const LIEUX_GELES = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, sansS1(lieu(n))]));
const json = o => JSON.parse(JSON.stringify(o));
const IMAGE = { intervalle: 16.7, rendu: 4 };

// joue la séance jusqu'à sa carte de fin, comme la boucle de la page : les tics que la séance permet, ou une image de pause
function jouer(S, borne = 9000) {
  let images = 0;
  while (S.etat() === 'jeu') {
    const n = S.ticsPermis(10);
    if (n > 0) { if (avancerPartie(S.partie(), n) === 0 && !etatPartie(S.partie()).pioche) S.issue(); }
    else { S.image(IMAGE); images++; }
    S.issue();
    assert.ok(etatPartie(S.partie()).tic < borne && images < 100000, 'la partie finit');
  }
  return S.carte();
}

test('page : ?banc&lieu, &campagne, &automate, &fantome (§ 3.9) ; hors banc, la campagne ; le fantôme complet par défaut (décision 50)', () => {
  assert.deepEqual(
    (({ banc, mesure, lieu: l, campagne, automate, fantome, graine }) => ({ banc, mesure, lieu: l, campagne, automate, fantome, graine }))(lireAdresse('?banc&lieu=detour&campagne=1&automate=scripte&fantome=local&graine=3')),
    { banc: true, mesure: false, lieu: 'detour', campagne: true, automate: 'scripte', fantome: 'local', graine: 3 });
  const page = lireAdresse('');
  assert.equal(page.banc, false); assert.equal(page.campagne, true, 'hors banc, la page joue la campagne');
  assert.equal(page.lieu, null); assert.equal(page.fantome, 'complet'); assert.equal(page.graine, 1); assert.equal(page.automate, 'inerte');
  assert.equal(lireAdresse('?banc').campagne, false, 'au banc, la campagne se demande (&campagne=1)');
  assert.equal(lireAdresse('?banc&lieu=lampe').lieu, 'lampe');
  assert.equal(lireAdresse('?mesure').mesure, true);
  assert.equal(lireAdresse(new URLSearchParams('banc&fantome=complet')).fantome, 'complet');
  for (const a of ['scripte', 'expert', 'novice', 'ecran', 'inerte', 'minimal']) {
    assert.ok(AUTOMATES_PAGE.includes(a), a);
    assert.equal(lireAdresse(`?banc&automate=${a}`).automate, a);
  }
  assert.throws(() => lireAdresse('?banc&lieu=nullepart'), RangeError);
  assert.throws(() => lireAdresse('?banc&automate=fou'), RangeError);
  assert.throws(() => lireAdresse('?banc&fantome=moitie'), RangeError);
  assert.throws(() => lireAdresse('?banc&graine=0'), RangeError);
});

test('page : budget du fantôme par image, le temps de l\'image moins le rendu, au moins 8 ms (D8 amendée, § 6.3)', () => {
  assert.equal(BUDGET_MIN, 8);
  assert.ok(Math.abs(budgetImage(16.7, 4) - 12.7) < 1e-9);
  assert.equal(budgetImage(16.7, 12), 8);
  assert.ok(Math.abs(budgetImage(33.3, 1.3) - 32) < 1e-9);
  assert.equal(budgetImage(NaN, 2), 8);
  assert.equal(budgetImage(16, -1), 16, 'un rendu négatif compte pour 0');
  assert.equal(budgetImage(16, Infinity), 8);
});

test('page : la carte de titre de chaque lieu est tirée de textes/campagne.js (titre, question, page du jour)', () => {
  for (let r = 0; r < LIEUX_ACTE_I.length; r++) {
    const S = creerSeance({ lieux: LIEUX, lieu: LIEUX_ACTE_I[r], titre: true });
    assert.equal(S.etat(), 'titre');
    const t = S.carteTitre();
    assert.equal(t.rang, r); assert.equal(t.lieu, CAMPAGNE[r].lieu);
    assert.equal(t.titre, titreLieu(r)); assert.equal(t.question, CAMPAGNE[r].question);
    assert.equal(t.page.titre, pageDuLieu(r).titre);
    assert.ok(typeof t.page.texte === 'string' && t.page.texte.length > 0);
    if (r < 3) assert.equal(t.page.texte, pageDuLieu(r).texte);
    assert.deepEqual(t.boutons, ['commencer']);
    S.commencer();
    assert.equal(S.etat(), 'jeu');
  }
  assert.equal(creerSeance({ lieux: LIEUX, lieu: 'detour' }).etat(), 'jeu', 'au banc sans carte, la partie part aussitôt');
  assert.equal(creerSeance({ lieux: LIEUX, lieu: 'detour', titre: true }).carteTitre().titre, 'Acte I · Jour 2 · Le détour');
});

test('J2-37 (page) : la campagne de graine 1 jouée par la séance — victoire → [Continuer] → lieu suivant, [Rejouer] à la victoire, pioche en pause sans tic, carte « Fin de l\'acte I », [Rejouer l\'acte] à la graine 2', () => {
  const d = donnee('j2-campagne-g1.json');
  const S = creerSeance({ lieux: LIEUX_GELES, graine: 1, campagne: true, titre: true, journal: rang => d.lieux.find(b => b.rang === rang).journal });
  for (const b of d.lieux) {
    assert.equal(S.etat(), 'titre'); assert.equal(S.rang(), b.rang); assert.equal(S.carteTitre().titre, titreLieu(b.rang));
    assert.deepEqual(json(S.campagne().porte), b.porte, `${b.lieu} : l'état porté à l'entrée`);
    assert.equal(S.partie().graine, graineDuLieu(1, b.rang));
    S.commencer();
    let carte = jouer(S);
    if (b.rang === 0) {
      // [Rejouer] à la victoire : le même lieu, la même empreinte au tic 0, sans essai compté
      assert.equal(carte.genre, 'lieu'); assert.equal(carte.victoire, true); assert.deepEqual(carte.boutons, ['continuer', 'rejouer']);
      const temoin = creerPartie(LIEUX_GELES.eveil, { graine: graineDuLieu(1, 0) });
      S.rejouer();
      assert.equal(S.etat(), 'jeu'); assert.equal(S.campagne().essais, 0); assert.equal(S.rang(), 0);
      avancerPartie(temoin, 1); avancerPartie(S.partie(), 1);
      assert.equal(empreintePartie(S.partie()), empreintePartie(temoin), '[Rejouer] rend l\'empreinte du tic 0');
      carte = jouer(S);
    }
    if (b.lieu !== 'lampe') {
      assert.equal(carte.genre, 'lieu'); assert.equal(carte.victoire, true); assert.equal(carte.cause, b.issue.cause);
      assert.equal(carte.tic, b.issue.tic); assert.deepEqual(carte.boutons, ['continuer', 'rejouer']);
      assert.equal(S.etat(), 'finLieu');
      // (corrigé : porteApres est porteePartie de la partie finie ; la porte de la campagne, que finirLieu compose, est
      // vérifiée à l'entrée du lieu suivant, contre b.porte)
      assert.deepEqual(json(porteePartie(S.partie())), b.porteApres, `${b.lieu} : l'état porté à la sortie`);
      S.continuer();
    } else {
      // La lampe gagnée : la pioche s'est ouverte en pause (aucun tic), le choix du journal l'a fermée, puis la fin de l'acte
      assert.equal(S.vu().pioche, true, 'la pause de la pioche a été vue');
      assert.equal(S.vu().ticsPendantPioche, 0, 'aucun tic calculé pendant la pause de la pioche');
      assert.equal(carte.genre, 'acte'); assert.deepEqual(carte.boutons, ['rejouerActe']);
      // le profil de la carte : les 6 catégories de fin, en millièmes (ligneProfil de textes/acte1.js), pas les 12 compteurs
      // de la campagne (offertes, obtenues) — vu au banc : « undefined 0 % » six fois sur la carte « Fin de l'acte I »
      assert.equal(carte.profil.length, 6, 'six catégories de fin');
      for (const v of carte.profil) assert.ok(Number.isInteger(v) && v >= 0 && v <= 1000, `millièmes : ${v}`);
      assert.equal(S.etat(), 'finActe');
      const porte = S.campagne().porte;
      assert.equal(carte.sort, porte.azur.sort ?? 'sans');
      // (corrigé : la carte porte les parts de fin du profil porté, profilFin de evolution/marques.js, en millièmes ; l'essai
      // d'avant comparait aux 12 compteurs eux-mêmes, ce qui donnait « undefined 0 % » à l'écran)
      const parts = profilFin(porte.profil, new Float64Array(6));
      assert.deepEqual(carte.profil, Array.from(parts, v => Math.round(1000 * v)));
      assert.equal(carte.locus, porte.expressionEnAttente ? porte.expressionEnAttente.locus : null);
    }
  }
  assert.equal(S.campagne().rang, 4);
  S.rejouerActe();
  const c = S.campagne();
  assert.equal(c.graine, 2, '[Rejouer l\'acte] : graine + 1 (décision 77 g)');
  assert.equal(c.rang, 0); assert.equal(c.porte, null); assert.equal(c.essais, 0);
  assert.equal(S.etat(), 'titre'); assert.equal(S.partie().graine, graineDuLieu(2, 0));
});

test('J2-37 (page) : une défaite ouvre [Rejouer] seul, qui reprend le lieu à son état d\'entrée et compte un essai', () => {
  const S = creerSeance({ lieux: LIEUX, lieu: 'detour', graine: 1 });
  const carte = jouer(S);
  assert.equal(carte.genre, 'lieu'); assert.equal(carte.victoire, false); assert.equal(carte.cause, 'objectifManque');
  assert.deepEqual(carte.boutons, ['rejouer']);
  assert.throws(() => S.continuer(), RangeError, 'pas de [Continuer] après une défaite');
  S.rejouer();
  assert.equal(S.etat(), 'jeu'); assert.equal(S.campagne().essais, 1); assert.equal(S.rang(), 1);
  const temoin = creerPartie(LIEUX.detour, { graine: 1 });
  avancerPartie(temoin, 1); avancerPartie(S.partie(), 1);
  assert.equal(empreintePartie(S.partie()), empreintePartie(temoin));
});

test('page : pause du fantôme (local et complet) — aucun tic calculé, budget par image passé au fantôme, [Confirmer] et annulation', () => {
  for (const mode of ['local', 'complet']) {
    const S = creerSeance({ lieux: LIEUX, lieu: 'detour', graine: 1, fantome: mode });
    const P = S.partie();
    avancerPartie(P, 300);
    const tic = etatPartie(P).tic, e0 = empreintePartie(P);
    const H = crochetsBanc({ seance: S });
    assert.equal(H.fantome().statut, 'aucun'); assert.equal(S.pause(), null);
    S.lancerFantome({ type: 'appeler', x: 57, y: 40, typeAppel: 'etendue' });
    assert.equal(S.pause(), 'fantome'); assert.equal(S.ticsPermis(5), 0, 'aucun tic pendant la pause du fantôme');
    assert.equal(H.fantome().mode, mode);
    S.image({ intervalle: 30, rendu: 5 });
    assert.equal(H.fantome().budget, 25, 'le temps de l\'image moins le rendu');
    S.image({ intervalle: 10, rendu: 6 });
    assert.equal(H.fantome().budget, 8, 'au moins 8 ms');
    for (let k = 0; k < 2000 && H.fantome().statut !== 'pret'; k++) S.image(IMAGE);
    assert.equal(H.fantome().statut, 'pret');
    assert.ok(H.fantome().duree >= 0 && H.fantome().images >= 2);
    assert.ok(H.fantome().budgetMoyen >= 8);
    assert.equal(etatPartie(P).tic, tic, 'la partie n\'a joué aucun tic'); assert.equal(empreintePartie(P), e0);
    S.annulerFantome();
    assert.equal(S.pause(), null); assert.equal(H.fantome().statut, 'aucun'); assert.equal(empreintePartie(P), e0);
    // [Confirmer] : le contrôle soumet la commande, la séance lève la pause
    const c = { type: 'appeler', x: 57, y: 40, typeAppel: 'etendue' };
    S.lancerFantome(c); S.soumettre(c); S.confirmerFantome(c);
    assert.equal(S.pause(), null); assert.equal(S.ticsPermis(3), 3);
  }
});

test('page : pause de la pioche — aucun tic, le fantôme de carte reçoit le budget par image (décision 23), barre de progression, annulation, [Prendre]', () => {
  const d = donnee('j2-lampe-g1.json');
  const S = creerSeance({ lieux: LIEUX, lieu: 'lampe', graine: 1, journal: () => d.journal.filter(e => e.commande.type !== 'pioche') });
  const P = S.partie(), H = crochetsBanc({ seance: S });
  while (!etatPartie(P).pioche) { assert.ok(etatPartie(P).tic < 7200); avancerPartie(P, S.ticsPermis(10)); S.issue(); }
  assert.equal(S.pause(), 'pioche'); assert.equal(S.etat(), 'jeu'); assert.equal(S.ticsPermis(10), 0);
  const tic = etatPartie(P).tic, e0 = empreintePartie(P);
  const pi = H.pioche();
  assert.equal(pi.ouverte, true); assert.ok(pi.cartes.length >= 4);
  const k = pi.cartes.findIndex(c => LOCUS_FANTOME.includes(c.locus));
  assert.ok(k >= 0, 'une carte porte le fantôme de 10 pouls');
  assert.equal(S.lancerFantomeCarte(k), true);
  S.image({ intervalle: 50, rendu: 10 });
  assert.equal(H.pioche().budget, 40);
  assert.ok(H.pioche().progression > 0 && H.pioche().progression <= 1);
  S.annulerFantomeCarte();
  assert.equal(H.pioche().progression, 0, 'annulée : la barre revient à 0');
  assert.equal(S.lancerFantomeCarte(k), true);
  for (let n = 0; n < 20000 && H.pioche().progression < 1; n++) S.image({ intervalle: 16.7, rendu: 20 });
  assert.equal(H.pioche().progression, 1);
  assert.equal(H.pioche().budget, 8);
  assert.ok(H.pioche().fantome && Number.isFinite(H.pioche().fantome.surplus) && H.pioche().fantome.pouls === 10);
  // (contre-épreuve du lot C2 : principal.js refaisait le résultat et sa ligne à chaque redessin) le résultat du fantôme de
  // carte fini est fait une fois : le même objet d'un appel à l'autre, et sa ligne aussi (« 60 s : + 1,2 S/pouls · + 3 cellules »)
  const r = S.resultatCarte();
  assert.equal(S.resultatCarte(), r, 'le même résultat, pas un objet neuf par appel');
  const ligne = S.texteResultatCarte();
  // (208 b, 5 : une durée se dit en secondes ; forme d'avant : « 10 pouls : »)
  assert.equal(ligne, `${6 * r.pouls} s : ${r.surplus >= 0 ? '+' : '−'} ${Math.abs(r.surplus).toFixed(1).replace('.', ',')} S/pouls · ${r.cellules >= 0 ? '+' : '−'} ${Math.abs(r.cellules)} cellules`);
  assert.equal(S.texteResultatCarte(), ligne);
  assert.equal(etatPartie(P).tic, tic, 'aucun tic pendant la pioche'); assert.equal(empreintePartie(P), e0);
  S.soumettre({ type: 'pioche', carte: k });
  assert.equal(etatPartie(P).pioche, false);
  assert.equal(S.resultatCarte(), null); assert.equal(S.texteResultatCarte(), null);
  assert.equal(S.issue().genre, 'acte');
  assert.equal(S.campagne().porte.expressionEnAttente.locus, pi.cartes[k].locus);
});

// (Corrigé avant le code : le bloc du lot L n'écrit un état porté nul qu'au rang 0 ; la séance passe donc par une vraie
// entrée au Détour, Éveil gagné par le journal de la campagne de graine 1.)
test('page : le bloc de campagne de la séance se relit (rang, graine, essais, état porté)', () => {
  const d = donnee('j2-campagne-g1.json');
  const S = creerSeance({ lieux: LIEUX_GELES, graine: 1, campagne: true, journal: rang => d.lieux.find(b => b.rang === rang).journal });
  jouer(S); S.continuer();
  assert.equal(S.rang(), 1);
  const b = S.bloc();
  assert.equal(b.length, TAILLE_BLOC_CAMPAGNE);
  const R = creerSeance({ lieux: LIEUX_GELES, bloc: b });
  assert.deepEqual(
    (({ rang, graine, essais, porte }) => json({ rang, graine, essais, porte }))(R.campagne()),
    (({ rang, graine, essais, porte }) => json({ rang, graine, essais, porte }))(S.campagne()));
  assert.equal(R.partie().nom, 'detour');
});

test('page : window.__v2.fantome, pioche, campagne, observer (§ 3.9), en lecture', () => {
  const S = creerSeance({ lieux: LIEUX, lieu: 'contact', graine: 1 }), P = S.partie(), lecteur = creerLecteur();
  avancerPartie(P, 120);
  const t = prendreTrame(P), vue = lecteur.lire(t.buffer);
  const camera = creerCamera({ largeur: vue.W, hauteur: vue.H });
  redimensionner(camera, 823, 707, { haut: 0, bas: 0, gauche: 0, droite: 0 }); poserBoite(camera, { cx: vue.W / 2, cy: vue.H / 2, rayon: vue.W / 2 });
  const H = crochetsBanc({ seance: S, vue: () => vue, ecran: () => ({ camera }) });
  const o = H.observer();
  assert.equal(o.tic, vue.tic); assert.ok(Array.isArray(o.epingles));
  assert.deepEqual(H.campagne(), { rang: 2, lieu: 'contact', graine: 1, essais: 0, porte: null, etat: 'jeu' });
  assert.equal(H.pioche().ouverte, false); assert.equal(H.fantome().statut, 'aucun');
  rendreTrame(P, t.buffer);
});

test('page : le conseil du Scripté (le robot le traduit en gestes) rend les décisions que le Scripté a jouées au journal', () => {
  const d = donnee('j2-detour-g1.json');
  const P = creerPartie(LIEUX_GELES.detour, { graine: 1, journal: d.journal }), lecteur = creerLecteur(), C = creerConseil('detour');
  let vues = 0;
  for (let tic = 0; tic < 1500; tic++) {
    avancerPartie(P, 1);
    const t = prendreTrame(P), vue = lecteur.lire(t.buffer);
    const dec = C.decider(vue, false);
    if (dec !== null) {
      vues++;
      const attendu = d.journal.filter(e => e.tic === vue.tic + 1).map(e => { const { org, ...c } = e.commande; void org; return c; });
      assert.deepEqual(json(dec), attendu, `tic ${vue.tic}`);
    } else assert.ok(!(vue.tic === 0 || vue.tic % 60 === 59));
    rendreTrame(P, t.buffer);
  }
  assert.ok(vues >= 25);
});

test('?mesure : la part de chaque étape neuve du tic et le temps du fantôme local (mesure.js)', () => {
  const P = creerPartie(LIEUX.contact, { graine: 1 });
  avancerPartie(P, 200);
  const fonctions = mondeDe(P).etapes.map(e => e.fonction), e0 = empreintePartie(P);
  const m = mesurerEtapes(P, 120);
  assert.deepEqual(Object.keys(m.parts).sort(), [...ETAPES_NEUVES].sort());
  let somme = 0;
  for (const [nom, p] of Object.entries(m.parts)) { assert.ok(p >= 0 && p <= 1, nom); somme += p; }
  assert.ok(somme <= 1 + 1e-9); assert.ok(m.tic > 0 && m.tics === 120);
  assert.deepEqual(mondeDe(P).etapes.map(e => e.fonction), fonctions, 'les étapes de la partie sont rendues telles quelles');
  const tic = etatPartie(P).tic, e1 = empreintePartie(P);
  assert.notEqual(e0, e1);
  const f = mesurerFantome(P, { type: 'appeler', x: 40, y: 40, typeAppel: 'etendue' }, { mode: 'local', budget: 8 });
  assert.equal(f.statut, 'pret'); assert.ok(f.duree > 0 && f.images >= 1); assert.equal(f.mode, 'local');
  assert.equal(etatPartie(P).tic, tic); assert.equal(empreintePartie(P), e1);
});

test('page : principal.js branche la séance et les crochets neufs du banc', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/page\.js'/);
  for (const nom of ['fantome', 'pioche', 'campagne', 'observer']) assert.match(src, new RegExp(`\\b${nom}\\s*[:(]`), `window.__v2.${nom}`);
  assert.match(src, /lireAdresse\(/); assert.match(src, /budgetImage\(|seance\.image\(/);
});

test('page : &automate=expert et novice jouent par la séance (horizon 10 et 1), au journal ; &automate=ecran est branché (§ 3.9, contre-épreuve du lot C2)', () => {
  assert.equal(creerAutomateMonde('expert').horizon, 10);
  assert.equal(creerAutomateMonde('novice').horizon, 1);
  for (const a of ['inerte', 'scripte', 'minimal', 'eveil', 'ecran', 'joueur']) assert.equal(creerAutomateMonde(a), null, a);
  // Premier contact seul, graine 1 (où l'expert appelle dès le premier pouls ; au Détour, il ne fait rien d'abord) : il
  // décide à la fin du premier pouls, sa commande passe par la séance et entre au journal de la partie (la sauvegarde et le
  // rejeu la retrouvent), et c'est celle que deciderExpert choisit
  for (const nom of ['expert', 'novice']) {
    const S = creerSeance({ lieux: LIEUX, graine: 1, campagne: false, lieu: 'contact' }), A = creerAutomateMonde(nom);
    let attendue = null;
    for (let t = 0; t < 130; t++) {
      const P = S.partie(), m = mondeDe(P);
      if (m.tic === 60) attendue = deciderExpert(m, 1, { horizon: A.horizon });
      A.jouer(P, c => S.soumettre(c));
      avancerPartie(P, 1);
    }
    const j = S.partie().journal.filter(e => e.commande !== null);
    assert.ok(attendue !== null && j.length >= 1, `${nom} : une commande au journal (${j.length})`);
    assert.equal(j[0].tic, 60, `${nom} : décidée au tic 60`);
    assert.equal(j[0].commande.type, attendue.type, nom);
  }
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /n'est pas branché sur la page du J2/);
  assert.match(src, /creerAutomateMonde\(/); assert.match(src, /creerAutomateEcran\(/);
});

// (I8) La page du J2 créait sa caméra sans `j2` : paliersDe (camera.js) ne rend les paliers du portrait (1, 3, 4 ; § 5.7)
// qu'à une caméra du J2, si bien qu'au portrait la page gardait ceux du J1 (1, 1,5, 2). Trouvé en relisant principal.js
// pour J2-55 sur les trames du Scripté (tests/scripte-ecran-j2.test.mjs, qui crée sa caméra avec j2).
test('page : la caméra de la page du J2 est une caméra du J2 (paliers du portrait, § 5.7)', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /creerCamera\(\{[^}]*\bj2\s*:\s*J2\b[^}]*\}\)/);
  const c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(c, 369, 905);
  assert.deepEqual(paliersDe(c), [1, 3, 4]);
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d92.md, défaut 5 :
// aucun essai ne nommait chargerChiffresPioche, chiffresPioche ni fantomeCarte ; inverser « carte puis fermer » de
// [Fantôme 10 pouls], ou oublier de passer la table, ne faisait échouer aucun essai. Les deux branchements passent dans
// page.js (le module de la page qui s'essaie sans navigateur) et principal.js les appelle : chargerChiffresPioche(lire)
// rend la table de assets/pioche/chiffres.json (null si la lecture échoue ou rend une erreur) ; fantomeCarteDe(controle,
// seance)(k) met la carte k au focus, ferme la carte en grand, puis lance le fantôme de carte, dans cet ordre ; la table
// chargée, passée à modeleHud, s'écrit sur la carte en grand.
// Mutations qui le font échouer : l'ordre « fermer puis carte » ; chiffresPioche ôté de l'entrée de modeleHud dans
// principal.js ; la table lue à un autre chemin.
test('décision 93 (c) du J2, contre-d92 défaut 5 : chargerChiffresPioche lit la table des chiffres d\'arène, fantomeCarteDe met la carte au focus puis ferme puis lance, et la page passe la table à la carte en grand', async () => {
  const page = await import('../src/jeu/page.js');
  assert.equal(typeof page.chargerChiffresPioche, 'function', 'chargerChiffresPioche dans page.js');
  assert.equal(typeof page.fantomeCarteDe, 'function', 'fantomeCarteDe dans page.js');
  const { fileURLToPath } = await import('node:url');
  const TABLE = JSON.parse(readFileSync(new URL('../assets/pioche/chiffres.json', import.meta.url), 'utf8'));
  const lus = [];
  const lire = async u => { lus.push(String(u)); return { ok: true, json: async () => JSON.parse(readFileSync(fileURLToPath(u), 'utf8')) }; };
  assert.deepEqual(await page.chargerChiffresPioche(lire), TABLE);
  assert.equal(lus.length, 1); assert.match(lus[0], /\/assets\/pioche\/chiffres\.json$/);
  assert.equal(await page.chargerChiffresPioche(async () => ({ ok: false, json: async () => ({}) })), null, 'lecture refusée : null');
  assert.equal(await page.chargerChiffresPioche(async () => { throw new Error('hors ligne'); }), null, 'lecture en échec : null');
  // [Fantôme 10 pouls] : la carte au focus, la carte en grand fermée, puis le fantôme de carte
  const appels = [];
  page.fantomeCarteDe({ bouton: (...a) => { appels.push(['controle', ...a]); return true; } }, { lancerFantomeCarte: k => appels.push(['seance', k]) })(3);
  assert.deepEqual(appels, [['controle', 'carte', 3], ['controle', 'fermer'], ['seance', 3]]);
  // principal.js : la table chargée par page.js va à l'entrée de modeleHud ; fantomeCarte vient de fantomeCarteDe
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /chargerChiffresPioche\(\)/);
  assert.match(src, /import \{[^}]*\bchargerChiffresPioche\b[^}]*\bfantomeCarteDe\b[^}]*\} from '\.\/page\.js'|import \{[^}]*\bfantomeCarteDe\b[^}]*\bchargerChiffresPioche\b[^}]*\} from '\.\/page\.js'/);
  assert.doesNotMatch(src, /async function chargerChiffresPioche/, 'une seule définition, dans page.js');
  assert.match(src, /const entreeHud = \{[^}]*\bchiffresPioche\b[^}]*\}/, 'la table à l\'entrée de modeleHud');
  assert.match(src, /fantomeCarte: fantomeCarteDe\(controle, seance\)/);
  // la table, passée à modeleHud, s'écrit sur la carte en grand
  const { modeleHud, disposition } = await import('../src/interface/hud.js');
  const { trameEveil } = await import('./aides/eveil-trame.mjs');
  const vue = creerLecteur().lire(trameEveil({ j2: { pioche: [[1, 4, 0, 3, 0, 1, 3, 0, 2, 1, 0, 4, 2, 0, 0, 0, 0, -1, -1, -1]], apercusCartes: [[0.3, 0.6, -12, -14, 123, 45, -10, -11, 0, 0, 0, 0]], profilFin: [[0.3, 0.1, 0.2, 0.25, 0.1, 0.05]] } }));
  const d = disposition(823, 707, { j2: true }), cam = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true }); redimensionner(cam, 823, 707);
  const etat = { pioche: { focus: 0, defilement: 0, planche: 'A', grande: true } };
  const avec = modeleHud({ vue, etat, camera: cam, disposition: d, notions: ['appel'], chiffresPioche: await page.chargerChiffresPioche(lire) });
  assert.ok(avec.pioche && avec.pioche.grande && avec.pioche.grande.carte.chiffres, 'la carte en grand porte la table');
  assert.equal(avec.pioche.grande.carte.chiffres.lignes.length, 3);
  const sans = modeleHud({ vue, etat, camera: cam, disposition: d, notions: ['appel'] });
  assert.equal(sans.pioche.grande.carte.chiffres, null, 'sans table : pas de chiffres');
});
