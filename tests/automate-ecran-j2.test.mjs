// I7 (cahier du jalon 2, § 7.9, J2-36 ; lot I) : l'automate à l'écran au J2. Il joue Éveil (le lieu du J1) sur la graine
// 1 par le contrôle du J2 (creerControle avec les notions du lieu), gestes bruités de ± 12 px, avec les seules notions
// ouvertes : il ne produit aucune commande d'une notion fermée, et l'observateur qu'il lit est celui du J2. Les lieux du J2
// suivent après la fusion de L (leurs politiques sont celles de L) ; la part de victoires passe par l'arène (J2-36).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { creerAutomateEcran, notionDe } from '../src/interface/automates/ecran.js';
import { creerLecteur, EVENEMENTS, RAISONS, EV_LARGEUR, EV_LIGNES } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { disposition } from '../src/interface/hud.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';

const W = 104, H = 104;
function banc({ notions, decider, L = 823, Ht = 707, graine = 1, parGestes = false } = {}) {
  const camera = creerCamera({ largeur: W, hauteur: H, j2: true });
  redimensionner(camera, L, Ht, disposition(L, Ht, { j2: true }).marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], controle = creerControle({ camera, soumettre: c => soumis.push(c), notions, actes: [] });
  const automate = creerAutomateEcran({ controle, camera, graine, notions, decider, parGestes });
  return { camera, soumis, controle, automate };
}

test('I7 : chaque commande a sa notion ; l\'automate ne joue que les notions ouvertes, et lit l\'observateur du J2', () => {
  assert.deepEqual(['appeler', 'remplacer', 'rappeler', 'couper', 'regler', 'rendre', 'pousser', 'mordre', 'traiter'].map(notionDe),
    ['appel', 'appel', 'appel', 'coupe', 'cran', 'rendre', 'poussee', 'morsure', 'traiter']);
  // une fin de pouls (tic ≡ 59) avec deux flocons à appeler : l'Appel ouvert, deux glissers ; fermé, rien
  const vue = creerLecteur().lire(trameEveil({ tic: 59, corps: goutte(52, 52) }));
  const ouvert = banc({ notions: ['appel'] });
  ouvert.controle.trame(vue); ouvert.automate.trame(vue);
  assert.ok(ouvert.soumis.length >= 1 && ouvert.soumis.every(c => c.type === 'appeler'), JSON.stringify(ouvert.soumis));
  const ferme = banc({ notions: [] });
  ferme.controle.trame(vue); ferme.automate.trame(vue);
  assert.deepEqual([ferme.soumis, ferme.automate.decisions()], [[], []]);
  // une politique qui propose une Morsure (notion fermée) et un Appel : seule la commande ouverte est jouée ; la politique
  // reçoit l'observateur du J2
  const vus = [];
  const decider = (o, sortie) => { vus.push(Object.hasOwn(o, 'rivales')); sortie.length = 0; sortie.push({ type: 'mordre', x: 60, y: 52, cible: 2 }, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }); return 2; };
  const b = banc({ notions: ['appel'], decider });
  b.controle.trame(vue); b.automate.trame(vue);
  assert.deepEqual(vus, [true]);
  assert.deepEqual(b.automate.decisions().map(d => d.type), ['appeler']);
  assert.deepEqual(b.soumis.map(c => c.type), ['appeler']);
});

// (S1-2c3, décision 161 d) un glisser de ton corps à ton corps relie deux bras, ou tient : le ruban le dit avant que le doigt se lève.
// L'automate qui veut un Appel lit ce ruban, comme un joueur, et bouge encore avant de lâcher. Sans cela il perdait l'Appel (le Détour, graine 1,
// tic 4919 : « relier » trois fois), ou posait un ordre que sa politique n'avait pas demandé (le Détour, graine 7 : un Relier).
test('161 (d) : l\'automate à l\'écran qui veut un Appel vers le sol ne relie ni ne tient jamais : 100 suites de gestes, cible sous son corps, puis au ras de lui', () => {
  const vue = creerLecteur().lire(trameEveil({ tic: 59, corps: goutte(52, 52, 120), gisements: [], taches: [] }));
  const aMoi = (x, y) => vue.proprio[y * vue.W + x] === 1;
  let bord = 52; while (aMoi(bord + 1, 52)) bord++;
  for (const [cas, x] of [['sous le corps', bord - 1], ['au ras du corps', bord + 1]]) for (let graine = 1; graine <= 100; graine++) {
    assert.equal(aMoi(x, 52), cas === 'sous le corps');
    const decider = (o, sortie) => { sortie.length = 0; sortie.push({ type: 'appeler', x, y: 52, typeAppel: 'etendue' }); return 1; };
    const b = banc({ notions: ['appel', 'relier', 'tenir'], decider, graine, parGestes: true });
    b.controle.trame(vue); b.automate.trame(vue);
    const dit = `${cas}, graine ${graine} : ${JSON.stringify([b.soumis, b.automate.bilan().manques])}`;
    assert.equal(b.soumis.length, 1, dit);
    assert.deepEqual([b.soumis[0].type, b.soumis[0].ordre], ['appeler', undefined], dit);
    assert.ok(Math.hypot(b.soumis[0].x - x, b.soumis[0].y - 52) <= 6, dit);
    assert.deepEqual(b.automate.bilan().manques, [], dit);
  }
});

// ---------------------------------------------------------------- la graine 1 d'Éveil, partie réelle

const FICHIERS = ['../src/jeu/partie.js', '../src/logique/lieux/eveil.json'].map(f => new URL(f, import.meta.url));
const manquant = FICHIERS.find(u => !existsSync(u));

test('I7 : l\'automate à l\'écran joue Éveil, graine 1, jusqu\'à la fin, par le contrôle du J2 (paysage, gestes bruités), sans notion fermée', { skip: manquant ? `${manquant.pathname} manque` : false }, async () => {
  const partie = await import(FICHIERS[0]);
  const lieu = JSON.parse(readFileSync(FICHIERS[1], 'utf8'));
  const notions = lieu.notions;
  // refondu au lot S1-1a du sprint S1 (§ 2.2 : la notion priorite s'ouvre à Éveil) ; forme d'avant : ['appel']. L'automate ne
  // s'en sert pas : aucune commande soumise n'est d'une autre notion qu'appel (plus bas, inchangé)
  assert.deepEqual(notions, ['appel', 'priorite']);
  const p = partie.creerPartie(lieu, { graine: 1 }), lecteur = creerLecteur();
  const b = banc({ notions });
  const types = new Set();
  let refusNotion = 0, tic = 0;
  const soumettre = c => { types.add(c.type); partie.soumettreJoueur(p, c); };
  const camera = b.camera, controle = creerControle({ camera, soumettre, notions, actes: [] });
  const automate = creerAutomateEcran({ controle, camera, graine: 1, notions });
  for (; tic < lieu.fin + 60 && partie.etatPartie(p).etat === 'enCours'; tic++) {
    partie.avancerPartie(p, 1);
    for (let pris = partie.prendreTrame(p); pris; pris = partie.prendreTrame(p)) {
      const vue = lecteur.lire(pris.buffer), E = vue.evenements;
      for (let r = 0; r < EV_LIGNES; r++) if (E[r * EV_LARGEUR] === EVENEMENTS.refus && E[r * EV_LARGEUR + 2] === RAISONS.notionFermee) refusNotion++;
      controle.trame(vue); automate.trame(vue);
      partie.rendreTrame(p, pris.buffer);
    }
  }
  const fin = partie.etatPartie(p);
  assert.notEqual(fin.etat, 'enCours', `la partie se termine (tic ${tic})`);
  assert.equal(refusNotion, 0, 'aucune commande d\'une notion fermée');
  assert.ok([...types].every(t => notionDe(t) === 'appel'), [...types].join(', '));
  assert.ok(types.has('appeler'));
  // l'issue de la graine 1, publiée au rapport (la part de victoires est celle de l'arène, J2-36)
  console.log(`# I7 : Éveil, graine 1 : ${fin.etat}${fin.cause ? ` (${fin.cause})` : ''} au tic ${tic}`);
});
