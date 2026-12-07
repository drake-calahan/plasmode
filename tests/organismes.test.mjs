// Deux organismes sur la même maille (cahier § 3.1) : une cellule d'un autre organisme est un obstacle, comme un mur.
// Une diagonale dont une des deux cellules de coin est à un autre organisme est fermée, comme une diagonale dont un coin
// est un mur (consigne 10 d) : ni arête de transport ni veine, ni croissance, ni onde, ni partage, ni pas du cœur par
// elle ; sa veine est coupée quand elle se ferme. Deux corps ne se croisent donc jamais par les coins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, ouverte, arete, ordre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { evaluerPointes } from '../src/logique/pointes.js';
import { bourgeonner } from '../src/logique/croissance.js';
import { sceneDeuxOrganismes } from '../src/logique/scenes.js';

function petitMonde() {
  const monde = creerMonde({ largeur: 12, hauteur: 12, graine: 3 });
  installerRegles(monde);
  const a = creerCorps(monde, { nom: 'a' }), b = creerCorps(monde, { nom: 'b' });
  return { monde, a, b, c: (x, y) => y * monde.L + x };
}

/** La diagonale d de la cellule i a-t-elle une cellule de coin à un organisme autre que `id` ? (sans passer par ouverte) */
function fermeeParAutre(monde, i, d, id) {
  if ((d & 4) === 0) return false;
  const p = monde.proprio, a = p[i + monde.pasX[d]], b = p[i + monde.pasY[d]];
  return (a !== 0 && a !== id) || (b !== 0 && b !== id);
}

test('deux organismes : une diagonale se ferme quand une de ses cellules de coin est à l\'autre, et sa veine est coupée', () => {
  const { monde, a, b, c } = petitMonde();
  naitre(monde, a, c(4, 4), 0.5); naitre(monde, a, c(5, 5), 0.5);
  const e = arete(monde, c(4, 4), 4);                      // Sud-Est de (4, 4), vers (5, 5)
  assert.equal(ouverte(monde, c(4, 4), 4), true);
  assert.ok(monde.D[e] > 0, 'une veine neuve sur la diagonale ouverte');
  monde.Q[e] = 1; monde.Qm[0][e] = 0.5; monde.empreinte[e] = 0.3;
  naitre(monde, b, c(5, 4), 0.5);                          // un coin de la diagonale de a
  assert.equal(ouverte(monde, c(4, 4), 4), false);
  assert.equal(ouverte(monde, c(5, 5), 5), false);         // la même arête, vue de l'autre bout
  assert.deepEqual([monde.D[e], monde.Q[e], monde.Qm[0][e], monde.empreinte[e]], [0, 0, 0, 0], 'la veine fermée est coupée');
  naitre(monde, b, c(4, 5), 0.5);                          // l'autre coin : la diagonale de b croiserait celle de a
  assert.equal(ouverte(monde, c(5, 4), 6), false);         // Sud-Ouest de (5, 4), vers (4, 5) : ses deux coins sont à a
  assert.equal(monde.D[arete(monde, c(5, 4), 6)], 0, 'pas de veine neuve sur une diagonale fermée');
  // un coin de son propre organisme ne ferme rien
  naitre(monde, a, c(6, 6), 0.5); naitre(monde, a, c(6, 5), 0.5);
  assert.equal(ouverte(monde, c(5, 5), 4), true);          // (5, 5) → (6, 6) : coins (6, 5), à a, et (5, 6), libre
  assert.ok(monde.D[arete(monde, c(5, 5), 4)] > 0);
  // les cellules de b meurent : la diagonale de a se rouvre, sa veine repart de zéro
  mourir(monde, b, c(5, 4)); mourir(monde, b, c(4, 5));
  assert.equal(ouverte(monde, c(4, 4), 4), true);
  assert.equal(monde.D[e], 0);
});

test('deux organismes : une pointe ne passe pas en diagonale entre deux cellules de l\'autre, même si le pas s\'est fermé pendant le tic', () => {
  // (4, 4), à a, n'a qu'une voisine libre, (5, 5), au Sud-Est, entre (5, 4) et (4, 5), à b : ce n'est pas une pointe
  {
    const { monde, a, b, c } = petitMonde();
    for (const [x, y] of [[4, 4], [3, 4], [4, 3], [3, 3], [3, 5], [5, 3]]) naitre(monde, a, c(x, y), 0.5);
    for (const [x, y] of [[5, 4], [4, 5]]) naitre(monde, b, c(x, y), 0.5);
    for (let t = 0; t < 4; t++) { monde.tic = t; evaluerPointes(monde); }   // (un quart des cellules à chaque tic)
    assert.equal(monde.front[c(4, 4)], 0, `pointe vers ${monde.bdir[c(4, 4)]}`);
  }
  // (4, 4), pointe servie vers le Sud-Est, prête à bourgeonner ; b prend un coin du pas avant la naissance (servi le
  // premier) : la cellule ne naît pas et (4, 4) cesse d'être une pointe, comme si la voisine visée avait été prise
  {
    const { monde, a, b, c } = petitMonde();
    naitre(monde, a, c(4, 4), 0.5);
    monde.front[c(4, 4)] = 1; monde.bdir[c(4, 4)] = 4; monde.chantier[0][c(4, 4)] = 10;
    naitre(monde, b, c(5, 4), 0.5);
    bourgeonner(monde);
    assert.equal(monde.proprio[c(5, 5)], 0, 'née par une diagonale fermée');
    assert.equal(monde.front[c(4, 4)], 0);
    assert.equal(monde.chantier[0][c(4, 4)], 10, 'le chantier reste à la cellule');
  }
});

test('deux organismes : en 600 s, aucune veine ni aucun débit sur une diagonale fermée, aucune naissance par elle (scène à deux organismes, graines 1 à 5)', () => {
  let fermees = 0;
  for (const graine of [1, 2, 3, 4, 5]) {
    const { monde, orgs, joueurs } = sceneDeuxOrganismes({ graine }), { D, Q, dir, voisin } = monde;
    for (let t = 1; t <= 6000; t++) {
      for (const j of joueurs) j.tic();
      avancer(monde);
      for (const org of orgs) for (let a = 0; a < org.n; a++) {
        const i = org.liste[a];
        // née pendant ce tic d'une pointe : le pas de sa mère vers elle n'était fermé ni par un mur ni par un autre organisme
        if (monde.ne[i] === monde.tic - 1 && dir[i] < 8) {
          const d = dir[i], mere = i - voisin[d];
          if (fermeeParAutre(monde, mere, d, org.id)) assert.fail(`graine ${graine}, tic ${t} : ${i} née de ${mere} par une diagonale fermée`);
        }
        if (t % 10) continue;
        for (const d of [4, 6]) {
          const j = i + voisin[d]; if (monde.proprio[j] !== org.id || !fermeeParAutre(monde, i, d, org.id)) continue;
          fermees++;
          const e = arete(monde, i, d);
          if (D[e] !== 0 || Q[e] !== 0) assert.fail(`graine ${graine}, tic ${t} : diagonale fermée ${i} → ${j} : D ${D[e]}, débit ${Q[e]}`);
        }
      }
    }
  }
  assert.ok(fermees > 100, `${fermees} diagonales fermées par l'autre organisme vues : les corps doivent se toucher`);
});

// (règle changée par le cahier du jalon 1, § 7.4, tâche 6 : croissance en deux phases, la cellule va au plus grand
// min_k chantier/comp_k et reste vide à égalité exacte, quel que soit l'ordre de service ; l'essai d'avant le lot donnait
// la cellule au premier servi de ordre(monde))
test('deux organismes : une cellule libre que visent deux pointes va au plus gros chantier, ou reste vide à égalité, quel que soit l\'ordre de service (qui change à chaque tic)', () => {
  for (const tic of [0, 1, 2, 3]) for (const [ca, cb] of [[10, 10], [12, 10], [10, 12]]) {
    const { monde, a, b, c } = petitMonde();
    naitre(monde, a, c(4, 5), 0.5); naitre(monde, b, c(6, 5), 0.5);
    monde.front[c(4, 5)] = 1; monde.bdir[c(4, 5)] = 0;      // Est, vers (5, 5)
    monde.front[c(6, 5)] = 1; monde.bdir[c(6, 5)] = 1;      // Ouest, vers (5, 5)
    monde.chantier[0][c(4, 5)] = ca; monde.chantier[0][c(6, 5)] = cb;
    monde.tic = tic;
    const premier = ordre(monde)[0], pointe = { [a.id]: c(4, 5), [b.id]: c(6, 5) }, m = `tic ${tic}, chantiers ${ca} et ${cb}`;
    assert.equal(premier, tic % 2 === 0 ? a : b, 'l\'ordre tourne d\'un tic à l\'autre');
    bourgeonner(monde);
    const gagnant = ca > cb ? a : cb > ca ? b : null, perdants = gagnant === null ? [a, b] : [gagnant === a ? b : a];
    assert.equal(monde.proprio[c(5, 5)], gagnant === null ? 0 : gagnant.id, `${m} : la cellule disputée`);
    assert.deepEqual([a.n, b.n], [gagnant === a ? 2 : 1, gagnant === b ? 2 : 1], m);
    // la pointe qui n'a pas la cellule s'éteint, son chantier lui reste
    for (const o of perdants) { assert.equal(monde.front[pointe[o.id]], 0, m); assert.equal(monde.chantier[0][pointe[o.id]], o === a ? ca : cb, m); }
  }
});

// Deux corps au contact ne s'échangent jamais de cellule : une cellule d'un organisme ne passe à l'autre qu'après être
// morte et redevenue libre, jamais d'un tic au suivant. (Mesuré : de 20 à 38 cellules de l'un au contact de l'autre au
// plus fort, selon la graine.)
test('deux organismes : au contact, jamais une cellule ne passe d\'un organisme à l\'autre (scène à deux organismes, graines 1 à 5, 600 s)', () => {
  for (const graine of [1, 2, 3, 4, 5]) {
    const { monde, orgs, joueurs } = sceneDeuxOrganismes({ graine }), avant = new Uint8Array(monde.N), L = monde.L;
    let contactMax = 0;
    for (let t = 1; t <= 6000; t++) {
      avant.set(monde.proprio);
      for (const j of joueurs) j.tic();
      avancer(monde);
      const p = monde.proprio;
      for (let i = 0; i < monde.N; i++) if (avant[i] !== 0 && p[i] !== 0 && avant[i] !== p[i]) assert.fail(`graine ${graine}, tic ${monde.tic} : la cellule (${i % L}, ${(i / L) | 0}) passe de ${avant[i]} à ${p[i]}`);
      if (t % 10) continue;
      let contact = 0;
      for (let a = 0; a < orgs[0].n; a++) { const i = orgs[0].liste[a]; for (let d = 0; d < 8; d++) if (p[i + monde.voisin[d]] === orgs[1].id) { contact++; break; } }
      if (contact > contactMax) contactMax = contact;
    }
    assert.ok(contactMax >= 10, `graine ${graine} : au plus ${contactMax} cellules de l'un au contact de l'autre, les corps doivent se toucher`);
  }
});
