// Décision 164 (c) du cahier du J3 (§ 0.46) : Azur vient d'être coupée, elle a faim. Sous `conduite: 1` (Premier contact seul), elle a faim aussi
// quand une baisse en une fois lui prend plus de la moitié de ses vivres, 100 S au moins, jusqu'à ce qu'elle en ait regagné 100 sur son plus
// bas. À 2:18 de la graine 13 du quatrième joueur neuf, sa coupe lui prenait 501 S sur 727 : la faim de 162 c (200 S) ne venait que 13 s après, et
// ni sa conduite ni l'écran n'en disaient rien (critère 163-5). Les deux nombres de la règle (ses vivres du tic d'avant, son plus bas depuis la
// coupe) sont dans l'état déclaré : la sauvegarde, la reprise et la copie doivent rejouer la même partie. Le critère 163-5 aux deux graines :
// tests/vivres-coeur-163.test.mjs. Mutations : tools/sondes/mutations-164.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerPartie, avancerPartie, avancerJumelle, copierDans, copierEtat, creerJumelle, empreintePartie, instantanePartie, mondeDe, restaurerPartie, soumettreJoueur, tailleEtat,
} from '../src/jeu/partie.js';
import { empreinteMonde, soumettre } from '../src/logique/monde.js';
import { vivres, CONDUITE } from '../src/logique/rivales/rivale.js';
import * as RIVALE from '../src/logique/rivales/rivale.js';
import { lireLieu } from './aides/s1.mjs';
import { partieNeuve, rejouerNeuf } from './aides/rejeu-neuf.mjs';

const NEUTRE = { avant: -1, bas: -1 }, etat = m => m.organismes.slice(1).map(o => ({ ...o.etatJ2.faimCoupe }));

test('164 c : la règle, une baisse en une fois — plus de la moitié et 100 S au moins ; levée quand elle a regagné 100 S sur son plus bas', () => {
  assert.deepEqual([CONDUITE.perte, CONDUITE.regain], [100, 100]);
  const suivre = l => { const e = { avant: -1, bas: -1 }; return l.map(v => { RIVALE.noterVivres(e, v); return e.bas; }); };
  assert.deepEqual(suivre([727, 226]), [-1, 226], 'la coupe de 2:18 : 501 S sur 727');
  assert.deepEqual(suivre([500]), [-1], 'le premier tic : rien avant');
  assert.deepEqual(suivre([600, 300]), [-1, -1], 'la moitié tout juste ne suffit pas');
  assert.deepEqual(suivre([600, 299]), [-1, 299]);
  assert.deepEqual(suivre([190, 91]), [-1, -1], 'plus de la moitié, mais 99 S');
  assert.deepEqual(suivre([190, 90]), [-1, 90]);
  assert.deepEqual(suivre([727, 640, 560, 480, 400, 330, 260, 210]), Array(8).fill(-1), 'mangés peu à peu, jamais en une fois');
  assert.deepEqual(suivre([727, 226, 180, 150, 240, 249, 250, 251]), [-1, 226, 180, 150, 150, 150, -1, -1], 'le plus bas la suit ; regagnés 100, elle est servie');
  assert.deepEqual(suivre([900, 300, 340, 120]), [-1, 300, 300, 120], 'recoupée avant d\'être servie');
});

test('164 c : ses deux nombres sont dans l\'état déclaré, neutres au chargement, chez le joueur et partout où `conduite` n\'est pas donnée', () => {
  for (const nom of ['contact', 'lampe', 'dedale', 'carmin']) {
    const P = creerPartie(lireLieu(nom), { graine: 1 }), m = mondeDe(P);
    assert.ok(m.organismes.length > 1);
    assert.deepEqual(etat(m), m.organismes.slice(1).map(() => NEUTRE), `${nom} : au chargement`);
    avancerPartie(P, 60);
    const apres = etat(m);
    if (nom !== 'contact') { assert.deepEqual(apres, apres.map(() => NEUTRE), `${nom} : après 60 tics`); continue; }
    assert.deepEqual(apres[0], NEUTRE, 'le joueur');
    assert.deepEqual(apres[1], { avant: vivres(m, m.organismes[2]), bas: -1 }, 'Azur : ses vivres, sans coupe');
  }
});

test('164 c : reprise d\'un état écrit, d\'un instantané, et copiée, la partie coupée est la même à chaque tic pendant 130 tics ; sans ces deux nombres, elle ne l\'est plus', () => {
  // graine 13 : sa coupe de 1372 prend au tic 1380 ; l'état est pris au tic d'avant (seul `avant` compte), puis 20 tics après, elle affamée
  // (`bas` compte) ; ses ordres d'après sont soumis à toutes les parties
  // (Refondu à la décision 186 (i) : jusque-là Azur rejoue ses ordres de ce jour-là, puis décide elle-même, dans toutes les parties. Forme d'avant : elle
  // décidait dès le départ)
  for (const depart of [1379, 1400]) {
    const P = rejouerNeuf(13, { fin: depart, azur: depart - 1 }), m = mondeDe(P), lieu = lireLieu('contact');
    const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon);
    const parties = { 'état écrit': restaurerPartie(lieu, tampon), 'instantané': restaurerPartie(lieu, JSON.parse(JSON.stringify(instantanePartie(P)))) };
    const J = creerJumelle(P); copierDans(J, P);
    assert.equal(etat(m)[1].bas >= 0, depart > 1380, `${depart} : elle a faim de sa coupe`);
    // la copie sans les deux nombres : ce qu'une sauvegarde qui les oublierait rejouerait
    const sansEux = restaurerPartie(lieu, tampon); for (const o of mondeDe(sansEux).organismes.slice(1)) Object.assign(o.etatJ2.faimCoupe, NEUTRE);
    const ordres = partieNeuve(13).ordres.filter(([t]) => t >= depart);
    let k = 0, differe = false, affamee = 0;
    for (let t = 0; t < 130; t++) {
      for (; k < ordres.length && ordres[k][0] <= m.tic; k++) {
        for (const Q of [P, ...Object.values(parties), sansEux]) soumettreJoueur(Q, ordres[k][1]);
        soumettre(J.monde, { ...ordres[k][1], org: 1 });
      }
      avancerPartie(P, 1); avancerJumelle(J, 1); avancerPartie(sansEux, 1);
      const e = empreintePartie(P), n = etat(m);
      if (n[1].bas >= 0) affamee++;
      for (const [nom, Q] of Object.entries(parties)) {
        avancerPartie(Q, 1);
        assert.equal(empreintePartie(Q), e, `${nom}, tic ${m.tic}`); assert.deepEqual(etat(mondeDe(Q)), n, `${nom}, tic ${m.tic}`);
      }
      assert.equal(empreinteMonde(J.monde), e, `la copie, tic ${m.tic}`); assert.deepEqual(etat(J.monde), n, `la copie, tic ${m.tic}`);
      if (empreintePartie(sansEux) !== e) differe = true;
    }
    assert.ok(affamee >= 100, `${depart} : elle a faim de sa coupe pendant ${affamee} tics`);
    assert.ok(differe, `${depart} : le témoin, sans les deux nombres la partie diffère`);
  }
});
