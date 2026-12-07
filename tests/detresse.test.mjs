// Cœur en détresse (arbitrage 1 du directeur sur la correction 3 du lot A, 07/12, 16 h 10) : un cœur dont le corps compte
// moins de 15 cellules est en détresse. Il n'est jamais repu (le plancher d'empreinte de la cellule d'un cœur repu ne
// s'applique pas), son puits vers le trésor est coupé, et son trésor dégèle vers sa cellule au rythme du puits (hK),
// matière exacte, pour qu'il repousse ; trésor vide et cellule qui meurt : la partie est perdue comme avant.
// Scène de la contre-épreuve : la boîte de J1-08 (partie de référence sans joueur, automate inerte, 12 000 tics). Avant la
// règle, les graines 2 à 5 finissaient avec 1, 2, 1 et 1 cellules : le cœur seul, repu, 15 S de trésor gelé, la cellule
// tenue à m = 0,60 par le plancher, la partie ni perdue ni gagnée (2 940 tics et plus sous 15 cellules sans repousser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouer } from '../tools/arene.mjs';
import { mondeDe, etatPartie } from '../src/jeu/partie.js';
import { matiere } from '../src/logique/monde.js';

// la taille du corps de la cellule c (son étiquette du dernier calcul des corps, composerCorps), 0 : pas encore calculée
function corpsDe(m, org, c) {
  const lab = m.corps[c];
  let t = 0;
  for (let a = 0; a < org.n; a++) t += m.corps[org.liste[a]] === lab ? 1 : 0;
  return { lab, taille: t };
}

// une boîte jouée une fois par graine, lue par les deux essais
const parties = new Map();
function boite(graine) {
  if (parties.has(graine)) return parties.get(graine);
  let serie = 0, pire = 0, repuSous = 0, prisSous = 0, avant = null, ecart = 0, m0 = null;
  const { P } = jouer({
    source: { scene: 'reference' }, graine, automate: 'inerte', duree: 12000,
    suivre: (P) => {
      const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0];
      if (m0 === null) m0 = matiere(m, 0);
      if (m.tic % 100 === 0) { const d = Math.abs(matiere(m, 0) - m0) / m0; if (d > ecart) ecart = d; }
      if (H === undefined || org.n === 0 || m.proprio[H.cellule] !== org.id) { serie = 0; avant = null; return; }
      // (au tic d'après une mesure sous 15 : le transport de ce tic a lu ce corps-là)
      if (avant !== null && avant.sous) { repuSous += H.repu[0]; prisSous += H.tresor[0] > avant.tresor + 1e-12 ? 1 : 0; }
      // (la graine de la scène, 13 cellules, est en détresse aussi : la règle vaut pour tout corps de moins de 15 cellules)
      const { lab, taille } = corpsDe(m, org, H.cellule), sous = lab !== 0 && taille < 15;
      serie = sous ? serie + 1 : 0; if (serie > pire) pire = serie;
      avant = { sous, tresor: H.tresor[0] };
    },
  });
  const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0], e = etatPartie(P);
  const taille = H !== undefined && org.n > 0 ? corpsDe(m, org, H.cellule).taille : 0;
  const r = { pire, repuSous, prisSous, ecart, e, taille };
  parties.set(graine, r);
  return r;
}

for (const graine of [2, 3, 4, 5]) {
  test(`cœur en détresse : boîte de J1-08, graine ${graine} : à 12 000 tics, perdue ou un corps du cœur d'au moins 15 cellules ; sous 15 cellules, jamais repu et puits coupé ; matière exacte`, () => {
    const { repuSous, prisSous, ecart, e, taille } = boite(graine);
    assert.equal(repuSous, 0, `graine ${graine} : cœur repu ${repuSous} tics alors que son corps compte moins de 15 cellules`);
    assert.equal(prisSous, 0, `graine ${graine} : le trésor monte ${prisSous} tics alors que le corps compte moins de 15 cellules (puits coupé)`);
    assert.ok(e.etat === 'perdu' || taille >= 15, `graine ${graine} : à la fin (${e.etat}, tic ${e.tic}), un corps du cœur de ${taille} cellules`);
    assert.ok(ecart < 1e-9, `matière exacte (écart relatif ${ecart})`);
  });
  test(`cœur en détresse : boîte de J1-08, graine ${graine} : jamais plus de 60 s avec un corps du cœur sous 15 cellules sans repousser ni finir`, () => {
    const { pire } = boite(graine);
    assert.ok(pire <= 600, `graine ${graine} : ${pire} tics de suite avec un corps du cœur sous 15 cellules, sans repousser ni finir`);
  });
}
