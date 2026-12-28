// Décision 260 (a, 5) du cahier du J3, la passe des deux joueurs neufs sur T2b-2 (docs/v2/s1/lot-t2b-2.md, § 9) : la coupe qui faisait gagner, arrêtée au bord du cœur d'Azur, a laissé neuf secondes
// « Coupe arrêtée au cœur : trace-la plus loin de lui » en rose pendant que l'objectif montait de 1/6 à 5/6. Elle n'est plus refusée quand elle a pris une cellule ; arrêtée avant toute cellule, si.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { couperEtranger } from '../src/logique/coupe.js';
import { naitre } from '../src/logique/corps.js';
import { soumettre, avancer } from '../src/logique/monde.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const AZUR = 2;
/** Premier contact au tic 1 300, tout éclairé, tes cellules sur les cases libres au nord du cœur d'Azur, de deux à cinq pas de lui. */
function scene() {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), m = mondeDe(P); avancerPartie(P, 1300, { auDela: true });
  const coeur = m.organismes[AZUR].etat.coeurs[0].cellule, L = m.L, x = coeur % L, y = (coeur / L) | 0;
  for (let i = 0; i < m.N; i++) { const u = i % L - x, v = ((i / L) | 0) - y, d = Math.hypot(u, v); if (m.proprio[i] === 0 && !m.mur[i] && v < 0 && d >= 1.9 && d <= 5) naitre(m, m.organismes[1], i, 1); }
  m.organismes[1].revele.fill(1); return { P, m, x, y };
}
const REUSSIE = [-4, -2], VAINE = [0, -1], DEPARTS = [REUSSIE, VAINE, [0, -4]];
/** Le trait de ce point, compté du cœur, au cœur, et autant au-delà : ce que la règle publie, sur une partie neuve. */
const jouer = ([u, v]) => { const s = scene(), { m, x, y } = s, n = m.evenements.length; couperEtranger(m, { type: 'couper', org: 1, cible: AZUR, x0: x + u, y0: y + v, x1: x - u, y1: y - v }); const E = m.evenements.slice(n); return { s, coupe: E.find(e => e.type === 'coupe') ?? null, refus: E.filter(e => e.type === 'refus') }; };

test('260 (a, 5) : une coupe chez elle, arrêtée au bord de son cœur, n\'est pas refusée si elle a pris une cellule ; sinon, elle l\'est, avec la cellule de ce cœur', () => {
  let reussies = 0, vaines = 0;
  for (const d of DEPARTS) {
    const { s, coupe, refus } = jouer(d); if (coupe === null || coupe.partiel !== 1) continue;
    if (coupe.cellules > 0) { reussies++; assert.deepEqual(refus, [], JSON.stringify([d, coupe])); } else { vaines++; assert.deepEqual(refus.map(e => [e.raison, e.detail]), [['cœur', s.y * s.m.L + s.x]]); }
  }
  assert.ok(reussies >= 2 && vaines >= 1, `${reussies} réussies, ${vaines} vaines`);
});
test('260 (a, 5) : la trame que lit l\'écran ne porte alors aucun refus : ni phrase, ni cercle autour du cœur ; pour une coupe vaine, les deux', () => {
  const lire = d => {
    const { P, x, y } = scene(), [u, v] = d, lecteur = F.creerLecteur(), res = creerRessenti(); soumettreJoueur(P, { type: 'couper', org: 1, cible: AZUR, x0: x + u, y0: y + v, x1: x - u, y1: y - v });
    const l = []; let butes = 0;
    for (let k = 0; k < 12; k++) {
      avancerPartie(P, 1, { auDela: true }); const t = prendreTrame(P), vue = lecteur.lire(t.buffer), E = vue.evenements; res.trame(vue); butes = Math.max(butes, res.modele.butes.length);
      for (let b = 0; b < F.EV_LIGNES * F.EV_LARGEUR; b += F.EV_LARGEUR) if (E[b + F.EV_TYPE] === F.EVENEMENTS.refus) l.push(E[b + F.EV_A2]); rendreTrame(P, t.buffer);
    }
    return [l, butes];
  };
  assert.deepEqual(lire(REUSSIE), [[], 0]); assert.deepEqual(lire(VAINE), [[F.RAISONS.coeur], 1]);
});
test('260 (a, 5) : la même chose de ta coupe sur toi', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), m = mondeDe(P); avancerPartie(P, 900, { auDela: true }); const c = m.organismes[1].etat.coeurs[0].cellule, x = c % m.L, y = (c / m.L) | 0; m.evenements.length = 0;
  soumettre(m, { type: 'couper', org: 1, x0: x - 8, y0: y, x1: x + 8, y1: y }); avancer(m); const k = m.evenements.find(e => e.type === 'coupe'); assert.ok(k.partiel === 1 && k.cellules > 0, JSON.stringify(k)); assert.deepEqual(m.evenements.filter(e => e.type === 'refus'), []);
});
