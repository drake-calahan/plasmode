// Lot T3-3, 2 (décisions 243 et 245 b) : la carte de fin du Dédale dit ce qui a compté, l'avance et l'allure de ton cœur ; perdue, ce qui lui a coûté le plus de temps, et le geste qui le lui rendait. Quatre
// joueurs neufs sur quatre avaient répondu non à « la carte de fin t'a-t-elle dit ce qui a compté ? » (docs/v2/s1/lot-t3-3.md). Sur de vraies parties : tools/sondes/fin-t33.mjs et son relevé.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t33.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CO_LARGEUR, CO_X, CO_Y, OA_FIN, OA_LARGEUR, TJ_ETAT, TJ_LARGEUR } from '../src/interface/lecteur-trame.js';
import { ALLURES as A } from '../src/interface/allure.js';
import { cequiManque, creerCompteDedale, deuxAllures } from '../src/interface/compte-dedale.js';
import { allureDite, GESTES_DEDALE, lignesFin } from '../src/interface/textes/fins.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { decrireManques, relever } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/**
 * Une partie racontée : `temps`, des morceaux { s : secondes, un : un pas toutes les tant de secondes (0 : aucun), a : l'allure dite, ordre, forte, tenu } ; il part de `pas` pas de la sortie. Une image tous les `dt` tics ; la fin datée tombe un tic plus tard, pour des secondes rondes.
 */
function partie(temps, { pas = 151, dt = 1, fin = 7201 } = {}) {
  const S = creerCompteDedale(), v = { tic: 0, coeurs: new Float32Array(CO_LARGEUR), trajets: new Int32Array(TJ_LARGEUR), objectifActe: new Int32Array(OA_LARGEUR) }; v.objectifActe[OA_FIN] = fin; v.coeurs[CO_X] = 200; v.coeurs[CO_Y] = 50;
  let reste = pas, t = 0, du = 0;
  for (const { s, un = 0, a = A.rien, ordre = true, forte = false, tenu = false } of temps) for (let k = 0; k < 10 * s; k++) {
    t++; if (un > 0 && ++du >= 10 * un && reste > 0) { du = 0; reste--; v.coeurs[CO_X]--; }
    if (t % dt !== 0 && !(k === 10 * s - 1)) continue;
    v.tic = t; v.trajets[TJ_ETAT] = ordre ? 1 : 0; S.trame(v, { pas: reste, allure: reste === 0 ? A.rien : a, tenu }, forte);
  }
  return S;
}
const carte = (S, cause) => carteFinLieuModele({ rang: rangLieu('dedale'), cause, tic: S.compte.tic, pic: 300, coeurs: 0, dedale: S }).lignes.slice(3).map(net), LENT = { un: 6, a: A.bras }, VITE = { un: 2, a: A.court };

test('T3-3, 2 : gagnée, l\'avance, puis son allure en deux temps et ce qui l\'a changée : [Garde Forte], ton bras arrivé, ou rien de connu', () => {
  const debut = { s: 12, ordre: false }, tete = 'Ton cœur est sorti avec 3:38 d\'avance.';
  const g = partie([debut, { ...LENT, s: 270 }, { ...VITE, s: 220, forte: true }]); assert.deepEqual(carte(g, 'objectif'), [tete, 'Ce qui a compté : son allure. D\'abord 1 pas toutes les 6 s, ton bras prenait le sucre ; puis, [Garde Forte] choisie quand il restait 7:18, 1 toutes les 2 s.']);
  const b = partie([debut, { ...LENT, s: 270 }, { ...VITE, s: 220, tenu: true }]); assert.equal(carte(b, 'objectif')[1], 'Ce qui a compté : son allure. D\'abord 1 pas toutes les 6 s, ton bras prenait le sucre ; puis, ton bras arrivé quand il restait 7:18, 1 toutes les 2 s.');
  // la Garde prise bien avant qu'il ne coure, ou ton bras arrivé bien avant : la carte ne le leur attribue pas
  const n = partie([debut, { ...LENT, s: 60 }, { ...LENT, s: 210, forte: true, tenu: true, a: A.vide }, { ...VITE, un: 1, s: 106, forte: true, tenu: true }]); assert.equal(carte(n, 'objectif')[1], 'Ce qui a compté : son allure. D\'abord 1 pas toutes les 6 s, ton Trésor était presque vide ; puis, quand il restait 7:18, 1 par seconde.');
  // les deux à la fois : la plus proche du changement
  const d = partie([debut, { ...LENT, s: 258 }, { ...LENT, s: 12, forte: true }, { ...VITE, s: 220, forte: true, tenu: true }]); assert.match(carte(d, 'objectif')[1], /ton bras arrivé quand il restait 7:18/);
  for (const S of [g, b, n, d]) for (const l of carte(S, 'objectif')) conforme(l);
});
test('T3-3, 2 : gagnée d\'une seule allure, elle le dit ; un petit écart, ou moins d\'une minute d\'un côté, n\'en fait pas deux ; sans ordre donné, l\'avance seule', () => {
  const une = partie([{ s: 12, ordre: false }, { s: 450, un: 3, a: A.court }]); assert.deepEqual(carte(une, 'objectif'), ['Ton cœur est sorti avec 4:18 d\'avance.', 'Ce qui a compté : son allure, 1 pas toutes les 3 s du départ à la sortie.']);
  assert.equal(deuxAllures(partie([{ s: 240, un: 3, a: A.court }, { s: 240, un: 2, a: A.court }])).a, -1, 'une fois et demie : la même'); assert.equal(deuxAllures(partie([{ ...LENT, s: 48 }, { ...VITE, s: 300 }])).a, -1, 'moins d\'une minute'); assert.ok(deuxAllures(partie([{ ...LENT, s: 66 }, { ...VITE, s: 300 }])).a > 0);
  assert.equal(deuxAllures(partie([{ ...VITE, s: 200 }, { ...LENT, s: 200 }])).a, -1, 'il a ralenti : ce n\'est pas ce qui l\'a fait gagner');
  assert.equal(deuxAllures(partie([{ s: 100, ordre: false }])), null); assert.deepEqual(carte(partie([{ s: 100, ordre: false }]), 'objectif'), ['Ton cœur est sorti avec 10:20 d\'avance.']);
});
test('T3-3, 2 : perdue au temps, les pas qui manquaient, ce qui lui a coûté le plus de temps, et le geste ; bord par bord', () => {
  const perd = (l, o) => carte(partie(l, o), 'finDatee'), R = {
    jamais: [[{ s: 720, ordre: false }], 151, 'un ordre. Tu ne l\'as pas envoyé, et il ne part jamais seul.'],
    tard: [[{ s: 520, ordre: false }, { ...VITE, s: 200 }], 51, 'du temps. Tu l\'as envoyé quand il restait 3:20.'],
    sans: [[{ s: 12, ordre: false }, { ...VITE, s: 120 }, { s: 409, ordre: false }, { ...VITE, s: 180 }], 1, 'des ordres. Ton cœur est resté 7:00 sans but.'],
    attend: [[{ s: 12, ordre: false }, { ...VITE, s: 120 }, { s: 588, a: A.attend }], null, 'ton bras. Ton cœur l\'a attendu 9:48 en chemin.'],
    coupe: [[{ s: 12, ordre: false }, { ...VITE, s: 120 }, { s: 588, a: A.coupe }], null, 'ton corps. Ton cœur en est resté coupé 9:48.'],
    bras: [[{ s: 12, ordre: false }, { ...LENT, s: 708 }], 33, 'son allure. 1 pas toutes les 6 s pendant 11:48, ton bras prenait le sucre.'],
    vide: [[{ s: 12, ordre: false }, { ...LENT, a: A.vide, s: 708 }], 33, 'son allure. 1 pas toutes les 6 s pendant 11:48, ton Trésor était presque vide.'],
  };
  for (const [k, [l, reste, dit]] of Object.entries(R)) {
    const S = partie(l), c = carte(S, 'finDatee'); assert.equal(cequiManque(S.compte), k); if (reste !== null) assert.equal(S.compte.reste, reste, k); assert.equal(c.length, 3);
    assert.equal(c[0], `Ton cœur n'est pas sorti à temps : il lui restait ${S.compte.reste} pas.`); assert.equal(c[1], `Ce qui a manqué : ${dit}`); assert.equal(c[2], `Pour gagner : ${net(GESTES_DEDALE[k])}`); for (const t of c) conforme(t);
  }
  assert.deepEqual(Object.keys(GESTES_DEDALE).sort(), [...Object.keys(R), 'mort'].sort());
  // lent, puis à attendre : ce qui a coûté le plus de pas, et non de temps ; un cœur qui a fait un pas toutes les trois secondes en perd un sur trois
  assert.equal(cequiManque(partie([{ s: 300, un: 3, a: A.bras }, { s: 150, a: A.attend }]).compte), 'attend'); assert.equal(cequiManque(partie([{ s: 300, a: A.bras }, { s: 150, a: A.attend }]).compte), 'bras');
  assert.match(perd([{ s: 1, ordre: false }, { s: 700, a: A.bras }])[1], /Presque aucun pas pendant 11:40, ton bras prenait le sucre/); assert.equal(perd([{ s: 1, ordre: false }, { s: 300, a: A.loin }])[1], 'Ce qui a manqué : ton corps. Ton cœur en est resté coupé 5:00.');
});
test('T3-3, 2 : ton premier cœur mort, coupé de ton corps ou non ; sans suivi, la carte d\'avant ; une partie rejouée repart de rien ; un autre cœur n\'est pas un pas', () => {
  const S = partie([{ ...VITE, s: 100 }, { s: 71, a: A.coupe }]); assert.deepEqual(carte(S, 'plusDeCoeur'), ['Ton premier cœur est mort.', 'Il était coupé de ton corps depuis 1:10.', `Pour gagner : ${net(GESTES_DEDALE.coupe)}`]);
  assert.deepEqual(carte(partie([{ ...LENT, s: 100 }]), 'plusDeCoeur'), ['Ton premier cœur est mort.', `Pour gagner : ${net(GESTES_DEDALE.mort)}`]);
  assert.deepEqual(lignesFin('dedale', 'objectif').map(net), ['Ton cœur de départ est sorti.']);
  const v = { tic: 5, coeurs: new Float32Array(CO_LARGEUR), trajets: new Int32Array(TJ_LARGEUR), objectifActe: new Int32Array(OA_LARGEUR) }; v.objectifActe[OA_FIN] = 7200; S.trame(v, { pas: 151, allure: 0, tenu: false }, false); assert.deepEqual([S.compte.ordre, S.compte.total, S.compte.coupe, S.compte.lent, S.compte.reste], [-1, 0, 0, 0, 151]); assert.equal(deuxAllures(S), null);
  v.tic = 8; v.coeurs[CO_X] = 40; S.trame(v, { pas: 151, allure: 0, tenu: false }, false); assert.equal(S.compte.total, 0); v.tic = 11; v.coeurs[CO_X] = 41; v.coeurs[CO_Y] = 1; S.trame(v, { pas: 150, allure: 0, tenu: false }, false); assert.equal(S.compte.total, 1, 'en biais : un pas');
  v.tic = 14; S.trame(v, null, false); assert.equal(S.compte.reste, 150);
});
test('T3-3, 2 : son allure en mots', () => {
  assert.deepEqual([6, 4.5, 3, 2, 1, 0.4].map(n => net(allureDite(n))), ['1 pas par seconde', '1 pas par seconde', '1 pas toutes les 2 s', '1 pas toutes les 3 s', '1 pas toutes les 6 s', '1 pas toutes les 15 s']); assert.equal(net(allureDite(3, true)), '1 toutes les 2 s'); assert.equal(net(allureDite(6, true)), '1 par seconde');
});
