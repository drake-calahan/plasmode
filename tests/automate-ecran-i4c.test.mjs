// Lot I4c (cahier du J3, § 0.29, décision 141 d) : les cas de l'automate à l'écran (jouerJ2, src/interface/automates/ecran.js)
// pour les échanges de l'acte II — Troc, Accepter, Tribut, Pacte, Fusionner. Chaque commande se joue par les gestes de
// l'écran passés à controle.js (J3-91, J3-92 : les mêmes touchers que tests/controle-acte2.test.mjs), jamais par une
// commande directe :
// - le Troc : la feuille de la rivale (touchée sur son corps), [Troc], [donne k1], [montant x], [demande k2] — le fantôme
//   part (T4) ; [Confirmer] attend l'aperçu de ce Troc au champ 45 (le y que l'écran envoie, celui de l'aperçu, pas celui
//   de la décision), quelques trames au plus ; un refus prévu, ou un aperçu qui ne vient pas, annule le fantôme ;
// - le Tribut : la feuille de la rivale, [Tribut], [k1, x] (tributMontant, k = 3 k1 + rang de x), [Confirmer] ;
// - le Pacte et la Fusion : la feuille de la rivale, [Pacte] ou [Fusionner], [Confirmer] ;
// - Accepter : un toucher sur l'épingle avec proposition à sa place dessinée (décalée hors de la case de contact, décision
//   141 c : placeEpingleRivale, à l'échelle de la carte), [Accepter], [Confirmer].
// Les notions : l'acte troc porte la notion troc, tribut, pacte et fusionner la leur (comme notionDeCommande de
// tools/arene-acte2.mjs, dont A1 (8) de tests/arene-acte2.test.mjs a déjà les cas, lots R6 à R8) ; une décision dont la
// notion est fermée n'est pas jouée.
// Montage : la vue de tests/aides/rivale-acte2.mjs (le Lichen, organisme 2, au contact ; épingle avec proposition en
// (6, 2), sur son corps), au tic 659 (une fin de pouls), la caméra du banc du contrôle (823 × 707), bruit de ± 12 px.
// Mutations qui doivent faire échouer ces essais : l'acte troc lu notion traiter (forme d'avant de notionCommande) ; le
// Troc confirmé sans attendre l'aperçu (fantôme fermé après la trame de décision) ; Accepter touché au centre de la case
// de l'épingle (la place d'avant la décision 141 c).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Automate from '../src/interface/automates/ecran.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { placeEpingleRivale } from '../src/interface/vue-ecran.js';
import { GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import * as F from '../src/logique/trame-format.js';
import { vueRivale, TOUTES } from './aides/rivale-acte2.mjs';

const une = d => (o, sortie) => { sortie.length = 0; sortie.push({ ...d }); return 1; };

// le banc : la caméra et le contrôle de bancRivale (tests/aides/rivale-acte2.mjs), l'automate qui joue par gestes la
// décision `d` ; trame(o) lit vueRivale au tic 659 (o le complète), puis le contrôle et l'automate la lisent
// (corrections après la contre-épreuve d'I4c, m2 : `decider`, une décision par appel, pour jouer plusieurs pouls)
function banc(d, { notions = TOUTES, graine = 1, bruit = 12, decider = une(d) } = {}) {
  const camera = creerCamera({ largeur: 12, hauteur: 8 });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], lances = [], annules = [];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1) });
  const automate = Automate.creerAutomateEcran({ controle, camera, graine, bruit, notions, decider, parGestes: true });
  const b = {
    camera, controle, automate, soumis, lances, annules, gestes: [],
    trame(o = {}) { const vue = vueRivale({ tic: 659, ...o }); controle.trame(vue); automate.trame(vue); b.gestes = automate.gestes(); return b; },
  };
  return b;
}
const noms = g => g.map(x => (x.genre === 'bouton' ? x.nom : x.genre));

const TROC = { type: 'traiter', org: 1, cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1, y: 9 };
const FANTOME_TROC = { type: 'traiter', cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1 };
const APERCU = (y, raison = 0) => ({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 1, y, 0, raison] } });

test('I4c (notions) : l\'acte troc porte la notion troc, tribut, pacte et fusionner la leur ; fermée, la décision n\'est pas jouée', () => {
  const cas = [[TROC, 'troc'], [{ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 0, x: 40 }, 'tribut'],
    [{ type: 'traiter', org: 1, cible: 2, acte: 'pacte' }, 'pacte'], [{ type: 'traiter', org: 1, cible: 2, acte: 'fusionner' }, 'fusionner']];
  for (const [d, notion] of cas) {
    // la notion traiter ouverte ne suffit pas : celle de l'acte est fermée
    const ferme = banc(d, { notions: TOUTES.filter(n => n !== notion) }).trame();
    assert.deepEqual(ferme.automate.bilan().decidees, {}, `${notion} fermée : non décidée`);
    assert.deepEqual(ferme.soumis, []);
    // la notion de l'acte ouverte, sans la notion traiter : jouée
    const ouvert = banc(d, { notions: TOUTES.filter(n => n !== 'traiter') }).trame();
    assert.equal(ouvert.automate.bilan().decidees.traiter, 1, `${notion} ouverte, traiter fermée : décidée`);
  }
});

test('I4c (Troc) : la rivale, [Troc], [donne], [montant], [demande] ; [Confirmer] à l\'aperçu du champ 45, avec son y', () => {
  const b = banc(TROC).trame();
  assert.deepEqual(noms(b.gestes), ['toucher', 'troc', 'donne', 'montant', 'demande'], 'T1 à T4 par gestes');
  assert.deepEqual(b.lances, [FANTOME_TROC], 'le fantôme du Troc lancé');
  assert.deepEqual(b.controle.etat().fantome, FANTOME_TROC, 'le fantôme gardé : l\'aperçu n\'est pas encore là');
  assert.deepEqual(b.soumis, []);
  assert.deepEqual(b.annules, [], 'rien d\'annulé');
  // la trame suivante (hors fin de pouls) porte l'aperçu : [Confirmer], avec le y de l'aperçu (7), non celui de la décision
  b.trame({ tic: 660, ...APERCU(7) });
  assert.deepEqual(noms(b.gestes), ['confirmer']);
  assert.deepEqual(b.soumis, [{ ...FANTOME_TROC, y: 7 }]);
  assert.deepEqual(b.automate.bilan().jouees, { traiter: 1 });
  assert.deepEqual(b.automate.bilan().manques, []);
});

test('I4c (Troc) : un refus prévu à l\'aperçu annule le fantôme ; un aperçu qui ne vient pas aussi, après ATTENTE_APERCU trames', () => {
  const r = banc(TROC).trame();
  r.trame({ tic: 660, ...APERCU(7, 21) });
  assert.deepEqual(r.soumis, []);
  assert.equal(r.controle.etat().fantome, null, 'refus prévu : le fantôme annulé');
  assert.equal(r.automate.bilan().manques.length, 1);
  assert.equal(r.automate.bilan().manques[0].type, 'traiter');
  assert.ok(Number.isInteger(Automate.ATTENTE_APERCU) && Automate.ATTENTE_APERCU >= 1);
  const s = banc(TROC).trame();
  for (let k = 1; k <= Automate.ATTENTE_APERCU; k++) {
    assert.notEqual(s.controle.etat().fantome, null, `trame ${k} : le fantôme attend`);
    s.trame({ tic: 659 + k });
  }
  assert.equal(s.controle.etat().fantome, null, 'sans aperçu : le fantôme annulé');
  assert.deepEqual(s.soumis, []);
  assert.equal(s.automate.bilan().manques.length, 1);
});

test('I4c (Tribut, Pacte, Fusionner) : la rivale, l\'acte (Tribut : le montant), [Confirmer] — la commande champ par champ', () => {
  for (const [k1, x, k] of [[0, 40, 1], [1, 20, 3], [0, 80, 2]]) {
    const d = { type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1, x };
    const b = banc(d).trame();
    assert.deepEqual(noms(b.gestes), ['toucher', 'tribut', 'tributMontant', 'confirmer'], `tribut ${k1} ${x}`);
    assert.deepEqual(b.lances, [{ type: 'traiter', cible: 2, acte: 'tribut', k1, x }], `tributMontant ${k}`);
    assert.deepEqual(b.soumis, [{ type: 'traiter', cible: 2, acte: 'tribut', k1, x }]);
    assert.deepEqual(b.automate.bilan().jouees, { traiter: 1 });
  }
  // un montant hors de MONTANTS_ECHANGE : non joué, sans geste d'acte
  const h = banc({ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 0, x: 30 }).trame();
  assert.deepEqual(h.soumis, []); assert.equal(h.automate.bilan().manques.length, 1);
  for (const acte of ['pacte', 'fusionner']) {
    const b = banc({ type: 'traiter', org: 1, cible: 2, acte }).trame();
    assert.deepEqual(noms(b.gestes), ['toucher', acte, 'confirmer'], acte);
    assert.deepEqual(b.soumis, [{ type: 'traiter', cible: 2, acte }], acte);
    assert.deepEqual(b.automate.bilan().jouees, { traiter: 1 }, acte);
  }
});

test('I4c (Accepter) : un toucher sur l\'épingle à sa place dessinée (décalée, décision 141 c), [Accepter], [Confirmer]', () => {
  const b = banc({ type: 'accepter', org: 1, rivale: 2 }).trame();
  assert.deepEqual(b.soumis, [{ type: 'accepter', rivale: 2 }]);
  assert.deepEqual(noms(b.gestes), ['toucher', 'accepter', 'confirmer']);
  // le toucher, bruité de ± 12 px par axe, tombe autour de la place dessinée, loin du centre de la case (6, 2)
  const vue = vueRivale({ tic: 659 }), xy = placeEpingleRivale(vue, { x: 6, y: 2, org: 2, genre: GENRES_INTENTION.trocPropose }, b.camera.echelle, new Float64Array(2));
  const place = versEcran(b.camera, xy[0], xy[1]), centre = versEcran(b.camera, 6.5, 2.5), p = b.gestes[0].p;
  assert.ok(Math.abs(p.x - place.x) <= 12 && Math.abs(p.y - place.y) <= 12, `toucher (${p.x}, ${p.y}) près de la place (${place.x}, ${place.y})`);
  assert.ok(Math.hypot(centre.x - place.x, centre.y - place.y) > 22, 'la place est hors de la portée d\'un toucher au centre de la case');
  assert.deepEqual(b.automate.bilan().jouees, { accepter: 1 });
});

test('I4c (bruit) : sur 20 graines, chaque acte d\'échange décidé est joué par gestes et soumis', () => {
  const decisions = [TROC, { type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 20 }, { type: 'traiter', org: 1, cible: 2, acte: 'pacte' },
    { type: 'traiter', org: 1, cible: 2, acte: 'fusionner' }, { type: 'accepter', org: 1, rivale: 2 }];
  for (const d of decisions) {
    let soumises = 0;
    for (let graine = 1; graine <= 20; graine++) {
      const b = banc(d, { graine }).trame();
      if (d.acte === 'troc') b.trame({ tic: 660, ...APERCU(7) });
      soumises += b.soumis.length;
    }
    assert.equal(soumises, 20, `${d.acte ?? d.type} : ${soumises} sur 20`);
  }
});

// (Corrections après la contre-épreuve d'I4c, m2 : la mutation X7, `attente` non remise à null après la fin de l'attente,
// survivait : aucun essai ne jouait de décision après un Troc.) Après un Troc confirmé à l'aperçu, l'attente est finie :
// la décision du pouls suivant (un Pacte) se joue et se soumet, et rien n'est manqué. Sous X7, chaque trame qui suit est
// comptée manquée, et le Pacte aussi (contre-i4c.md : soumis ["troc"], 60 manqués).
test('I4c, corrections (m2) : après un Troc confirmé, la décision du pouls suivant (un Pacte) est jouée et soumise ; rien n\'est manqué', () => {
  const PACTE = { type: 'traiter', org: 1, cible: 2, acte: 'pacte' };
  let appel = 0;
  const b = banc(TROC, { decider: (o, sortie) => { sortie.length = 0; sortie.push({ ...(appel++ === 0 ? TROC : PACTE) }); return 1; } }).trame();
  b.trame({ tic: 660, ...APERCU(7) });
  assert.deepEqual(b.soumis.map(c => c.acte), ['troc'], 'le Troc confirmé à l\'aperçu');
  for (let tic = 661; tic <= 719; tic++) b.trame({ tic });
  assert.equal(appel, 2, 'une décision au pouls suivant (tic 719)');
  // (la feuille de Troc, restée à T5, est d'abord fermée par la touche Échap : « touche »)
  assert.deepEqual(noms(b.gestes).slice(-3), ['toucher', 'pacte', 'confirmer'], 'le Pacte joué par gestes');
  assert.deepEqual(b.soumis.map(c => c.acte), ['troc', 'pacte']);
  assert.deepEqual(b.soumis[1], { type: 'traiter', cible: 2, acte: 'pacte' });
  assert.deepEqual(b.automate.bilan().manques, [], 'aucune décision manquée');
  assert.deepEqual(b.automate.bilan().jouees, { traiter: 2 });
});

// (Corrections après la contre-épreuve d'I4c, m3 : la mutation X5, un fantôme parti qui ne finit pas l'attente,
// survivait.) Le fantôme du Troc annulé pendant l'attente (ici [‹] à T4, qui l'annule et garde la feuille) : à la trame
// suivante, l'attente finit, la décision est comptée manquée tout de suite (non après ATTENTE_APERCU trames), et rien
// n'est soumis.
test('I4c, corrections (m3) : un fantôme parti pendant l\'attente de l\'aperçu finit l\'attente à la trame suivante, la décision manquée', () => {
  const b = banc(TROC).trame();
  assert.notEqual(b.controle.etat().fantome, null, 'le fantôme du Troc attend');
  assert.equal(b.controle.bouton('retour'), true, '[‹] à T4');
  assert.equal(b.controle.etat().fantome, null, 'le fantôme parti');
  b.trame({ tic: 660 });
  assert.equal(b.automate.bilan().manques.length, 1, 'manquée à la première trame qui suit, non après ATTENTE_APERCU trames');
  assert.deepEqual([b.automate.bilan().manques[0].tic, b.automate.bilan().manques[0].type], [660, 'traiter']);
  assert.deepEqual(b.soumis, []);
  // et l'attente est finie : rien d'autre n'est compté aux trames suivantes
  for (let tic = 661; tic <= 670; tic++) b.trame({ tic });
  assert.equal(b.automate.bilan().manques.length, 1);
});
