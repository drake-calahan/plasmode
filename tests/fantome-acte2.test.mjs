// J3-96 (a), lot I2 (cahier du jalon 3, partie 5 § 2.5 et § 3.3 ; partie 4, J3-83) : le fantôme de deplacerCoeur écrit
// le champ 45 (apercuActe) : code de l'acte (COMMANDES.deplacerCoeur), cible (la cellule), k1 le nombre de pas (dans le
// corps, au lancement), x les pas restants à la fin du fantôme, coût 2 S × pas en S × 1 000, raison du refus prévu.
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
    assert.deepEqual(apercu(P, lecteur), [F.COMMANDES.deplacerCoeur, t, d, -1, 0, 0, 2000 * d, 0], `${tics} tics : en calcul, x à −1`);
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const a = apercu(P, lecteur);
    // l'exécution : la même commande dans la partie, le même nombre de tics
    const Q = partie(), mq = PARTIE.mondeDe(Q), org = mq.organismes[1];
    PARTIE.soumettreJoueur(Q, commande);
    PARTIE.avancerPartie(Q, tics);
    const H = org.etat.coeurs[0], reste = H.deplacement.actif === 1 ? distanceDansCorps(mq, org, H.cellule, t) : 0;
    assert.ok(reste >= 0);
    assert.deepEqual(a, [F.COMMANDES.deplacerCoeur, t, d, reste, 0, 0, 2000 * d, 0], `${tics} tics : prêt`);
    if (tics === 30) assert.ok(reste > 0, 'à 30 tics, le cœur n\'est pas arrivé');
    // hors du fantôme, la trame suivante porte 0
    annulerFantome(Fa); ecrireFantome(P, Fa);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], 'annulé : 0');
    PARTIE.avancerPartie(P, 1);
    assert.deepEqual(apercu(P, lecteur), [0, 0, 0, 0, 0, 0, 0, 0], 'trame suivante : 0');
  }
});

test('J3-96 (a) : une cible hors du corps — refus prévu « cible invalide », ni pas ni coût ; un fantôme sans acte de l\'acte II : 0', () => {
  const lecteur = creerLecteur(), P = partie(), monde = PARTIE.mondeDe(P), L = monde.L;
  const t = 52 * L + 80;   // dans le couloir, loin du corps
  assert.notEqual(monde.proprio[t], 1);
  const Fa = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x: 80, y: 52 }, { mode: 'complet', tics: 10 });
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
