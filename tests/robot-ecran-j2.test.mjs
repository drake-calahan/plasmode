// I7 (cahier du jalon 2, § 7.10, J2-60 ; décision 90 c et e) : le robot du banc (tools/banc/jalon2.mjs) joue l'automate à
// l'écran. Il lit window.__v2.observer() (relu en JSON, les tableaux typés en tableaux simples), décide par la politique
// à l'écran du lieu (tools/banc/robot-ecran.mjs, qui reprend creerPolitiqueEcran, et deciderEcran à Éveil), et non plus
// par window.__v2.conseil ; la page avance jusqu'à la décision suivante (window.__v2.jusquaDecision). La Morsure vise une
// cellule d'Azur à 2 cellules au moins de son bord (auCoeurDe, ecran.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { observer } from '../src/interface/observer.js';
import { auCoeurDe, plusEpaisse } from '../src/interface/automates/ecran.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { creerRobotEcran, relireObservation, remplacant } from '../tools/banc/robot-ecran.mjs';

test('I7 (90 c) : auCoeurDe vise la cellule de l\'organisme la plus proche dont le voisinage à 2 cellules est à lui, puis à 1', () => {
  const W = 12, H = 12, proprio = new Uint8Array(W * H);
  const bloc = (x0, y0, x1, y1, org) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) proprio[y * W + x] = org; };
  bloc(2, 2, 8, 8, 2);
  const carte = { W, H, proprio };
  // du bord (2, 5) : (4, 5), à 2 cellules du bord (ses 5 × 5 voisines sont d'Azur)
  assert.deepEqual(auCoeurDe(carte, 2, 2, 5), { x: 4, y: 5 });
  assert.deepEqual(auCoeurDe(carte, 2, 6, 6), { x: 6, y: 6 });
  // un Azur de 3 × 3 : aucune cellule à 2 du bord, son centre (à 1)
  proprio.fill(0); bloc(2, 2, 4, 4, 2);
  assert.deepEqual(auCoeurDe(carte, 2, 2, 2), { x: 3, y: 3 });
  // un Azur d'une ligne : la cellule visée elle-même
  proprio.fill(0); bloc(2, 2, 8, 2, 2);
  assert.deepEqual(auCoeurDe(carte, 2, 5, 2), { x: 5, y: 2 });
  // les tableaux simples (la carte relue en JSON) valent les tableaux typés
  assert.deepEqual(auCoeurDe({ W, H, proprio: Array.from(proprio) }, 2, 5, 2), { x: 5, y: 2 });
});

// (S1-2c1b ; décisions 163 a et 164 a) La réunion des deux lots 163 met Azur à merci en lambeaux (Premier contact, graine 1, tic 2 921) : sa
// première cellule est seule, au bord d'un flocon libre, qui prend le doigt avant elle (163 a). 164 (a) : l'automate « peut viser la cellule
// la plus épaisse d'Azur au lieu de la première (c'est ce que fait un œil) ». La Morsure garde la cellule de sa décision.
// (S1-2c2, décision 166 e : une seule visée d'automate, plusEpaisse) Forme d'avant : auCoeurDe(carte, 2, 3, 1, true), un cinquième paramètre
// `mince` ; (10, 6) sans carré plein, la donnée du carré plein la plus proche sinon, et la cellule donnée quand il n'en reste aucune.
test('164 (a) et I7 (90 c) : sans aucun carré plein, [Traiter] vise la cellule la plus épaisse de la rivale, la Morsure sa cellule à elle', () => {
  const W = 16, H = 12, proprio = new Uint8Array(W * H), carte = { W, H, proprio };
  const bloc = (x0, y0, x1, y1, org) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) proprio[y * W + x] = org; };
  // une cellule seule d'abord, un bras de deux de large ensuite, le corps du joueur à côté
  proprio[1 * W + 3] = 2; bloc(8, 6, 13, 7, 2); bloc(0, 9, 5, 11, 1);
  assert.deepEqual(plusEpaisse(carte, 2), { x: 10, y: 6 }, 'au milieu du bras, jamais l\'éclat');
  assert.deepEqual(auCoeurDe(carte, 2, 3, 1), { x: 3, y: 1 }, 'la Morsure : la cellule donnée, comme avant');
  // un carré plein : dedans, là où elle est la plus entourée des siennes
  bloc(8, 6, 10, 8, 2);
  assert.deepEqual(plusEpaisse(carte, 2), { x: 10, y: 7 });
  assert.deepEqual(auCoeurDe(carte, 2, 3, 1), { x: 9, y: 7 });
  // plus une cellule à elle : rien à toucher
  proprio.fill(0); assert.equal(plusEpaisse(carte, 2), null);
  // le robot du banc vise comme l'automate, et par cette seule fonction
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  assert.match(robot, /const q = plusEpaisse\(o\.carte, c\.cible\)/);
  assert.equal(auCoeurDe.length, 4, 'plus de cinquième paramètre');
  assert.doesNotMatch(readFileSync(new URL('../src/interface/automates/ecran.js', import.meta.url), 'utf8'), /\bmince\b/);
});

test('I7 (90 c) : le robot décide sur observer() relu en JSON comme le Scripté sur la trame (graine 1 de Premier contact et de La lampe)', () => {
  for (const lieu of ['contact', 'lampe']) {
    const robot = creerRobotEcran(), ombre = new Map();
    let piochee = false;
    const r = jouerScripte(lieu, { graine: 1, options: { envelopper: (vue, tic) => {
      const o = relireObservation(JSON.stringify(observer(vue, { j2: true }), remplacant));
      const d = robot.decider(o, lieu, 1);
      if (d !== null && d.length) ombre.set(tic, JSON.stringify(d));
      if (d && d.some(c => c.type === 'pioche')) piochee = true;
      // une seconde lecture du même tic ne décide pas deux fois
      assert.equal(robot.decider(o, lieu, 1), null);
      return vue;
    } } });
    assert.equal(r.issue.etat, 'gagne', lieu);
    const vrai = new Map(r.scripte.decisions.filter(x => x.commandes.length).map(x => [x.tic, JSON.stringify(x.commandes)]));
    assert.deepEqual([...ombre.entries()], [...vrai.entries()], lieu);
    if (lieu === 'lampe') assert.ok(piochee);
  }
});

test('I7 (90 c) : le robot du banc joue l\'automate à l\'écran (observer, jusquaDecision), plus window.__v2.conseil ; la page passe le lieu à l\'automate', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  assert.match(robot, /from '\.\/robot-ecran\.mjs'/);
  assert.match(robot, /jusquaDecision\(/);
  assert.doesNotMatch(robot, /__v2\.conseil|jusquaConseil/);
  assert.match(robot, /auCoeurDe\(/);
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(page, /jusquaDecision\s*\(/);
  assert.match(page, /creerAutomateEcran\(\{[^}]*\blieu\s*:/);
});

test('I7 (90 c) : le robot ouvre la feuille voulue à travers la loupe et les puces (Lever, Poussée, Rétracter), et laisse la vue se poser avant le tic 0', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  // un toucher qui ouvre la loupe est suivi d'un toucher sur l'image de la cible dans la loupe (l.cx + (x − l.x)·facteur)
  assert.match(robot, /async function ouvrirFeuille\(/);
  assert.match(robot, /\.loupe\b/);
  assert.match(robot, /l\.cx \+ \(/);
  // une feuille ouverte sur une autre cible passe par ses puces (button[data-puce])
  assert.match(robot, /data-puce/);
  for (const cas of ['rappeler', 'rendre']) assert.match(robot, new RegExp(`case '${cas}'[\\s\\S]{0,400}ouvrirFeuille\\(`), cas);
  // la décision du tic 0 attend une image de la page (jusquaDecision(0) : aucun tic, la vue se pose)
  assert.match(robot, /jusquaDecision\(0\)/);
});

test('I7 (90 c) : l\'Appel du robot passe au glisser si le toucher sur le corps n\'inscrit rien, et la vue bougée par un glisser manqué revient', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  // l'Appel inscrit-il sa commande ? (le journal de la page, avant et après le geste)
  assert.match(robot, /async function inscrit\(/);
  assert.match(robot, /toucher sur le corps[\s\S]{0,300}inscrit\(/);
  // la vue bougée : un glisser en sens inverse la ramène, puis le geste est refait
  assert.match(robot, /la vue revient/);
});

test('I7 (90 c) : au tic 0 d\'un lieu, jusquaDecision passe d\'abord au contrôle la trame qu\'il n\'a pas lue (le geste du tic 0 trouve le corps)', () => {
  // la trame du tic 0 d'un lieu est prise par remplacer() sans passer au contrôle (principal.js) : un glisser depuis le
  // corps y bougeait la vue (le contrôle sans vue ne voit pas le corps sous le doigt)
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(page, /jusquaDecision\(borne = 600\) \{\s*\n\s*if \(!controleAJour\) \{ controle\.trame\(vue\); controleAJour = true; \}/);
  assert.match(page, /function remplacer\(R\) \{[\s\S]{0,200}controleAJour = false/);
});

test('I7 (90 c) : la Morsure du robot passe d\'abord par la feuille de la rivale touchée au cœur d\'Azur, puis [Morsure] (un glisser relâché à côté d\'Azur devient un Appel)', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  assert.match(robot, /ouvrirFeuille\([^)]*f => f\.genre === 'rivale' && f\.org === c\.cible\)/);
  assert.match(robot, /button\[data-nom=morsure\]/);
});

test('I7 (90 c) : sans fantôme (une coupe qui ne croise aucune veine), le robot n\'attend pas 30 s le fantôme prêt', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  // le fantôme « aucun » trois lectures de suite (450 ms) : rien à confirmer
  assert.match(robot, /f\.statut === 'aucun'/);
});

test('I7 (90 c) : Traiter, sans feuille Traiter ouverte ni bouton à portée, passe par la feuille de la rivale touchée au cœur d\'Azur', () => {
  const robot = readFileSync(new URL('../tools/banc/jalon2.mjs', import.meta.url), 'utf8');
  assert.match(robot, /case 'traiter'[\s\S]{0,700}ouvrirFeuille\([^)]*f => f\.genre === 'rivale' && f\.org === c\.cible\)/);
});
