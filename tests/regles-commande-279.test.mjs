// Lot T3-6, décision 279 (a) et (b) du J3 (cahier, § 0.161 ; docs/v2/s1/lot-t3-6.md, « Les règles de commande ») : le premier joueur neuf de La moisson a vu son Appel partir à la première cellule qui touche un
// flocon, quand les autres lieux attendent qu'il soit tenu. Une table des règles qui disent comment un ordre se conduit, une ligne par lieu ; le modèle est Premier contact ; toute case qui s'en écarte porte sa raison et sa
// décision, et un lieu neuf entre dans la table ou fait échouer l'essai. Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerPartie, avancerPartie, mondeDe, soumettreJoueur, evenements } from '../src/jeu/partie.js';
import { seuilTenue } from '../src/logique/tenue.js';

// ce que chaque donnée absente vaut
const ABSENTE = { service: 'max', usure: 0, usureMorsure: 0, appelDroit: 0, tresorMinJoueur: 1, coeurFixe: 0, coeurCourt: 0, pousseChoisie: 0, curiositeDepart: null, jetonsJoueur: null };
const MODELE = { service: 'relatif', usure: 300, usureMorsure: 300, appelDroit: 1, tresorMinJoueur: 5, coeurFixe: 1, coeurCourt: 0, pousseChoisie: 1, curiositeDepart: 1, jetonsJoueur: 3 };
const SEUL = 'aucune rivale, la Morsure n\'y est pas ouverte (154 e)', CALME = 'rien ne pousse sans ordre à l\'acte II (230 f, 256)', COURT = 'le cœur s\'y déplace pendant toute la partie, et court tant que son Trésor paie (230 c, 256)';
/** Par lieu, les cases qui s'écartent de Premier contact : [ce que le lieu donne, pourquoi]. */
const ECARTS = {
  eveil: { usureMorsure: [0, SEUL], jetonsJoueur: [2, 'le premier lieu apprend l\'Appel avec deux (151)'] },
  detour: { usureMorsure: [0, SEUL] },
  contact: {},
  lampe: {},
  dedale: {
    appelDroit: [0, 'un bras droit n\'a qu\'une cellule de large et s\'y rompt dans les longs couloirs : seule, la règle fait perdre à trois joueurs sur quatre, 111, 78 et 108 parties pour 119 ou 120 (239 a, 243)'],
    coeurCourt: [1, COURT], curiositeDepart: [0, CALME], jetonsJoueur: [null, 'les trois Appels de l\'acte II, le même nombre (145 b)'],
  },
  carmin: { coeurCourt: [1, COURT], curiositeDepart: [0, CALME], jetonsJoueur: [4, 'trois pour ses flocons et ses deux colonies, un libre pour parer la coupe annoncée (256 a, 279 a)'] },
};

test('279 (b) : chaque lieu obéit comme Premier contact, ou dit pourquoi, règle par règle ; un lieu neuf entre dans la table', () => {
  const lieux = readdirSync(new URL('../src/logique/lieux/', import.meta.url)).filter(f => f.endsWith('.json') && f !== 'notions.json').map(f => f.slice(0, -5)).sort();
  assert.deepEqual(lieux, Object.keys(ECARTS).sort()); const faux = [];
  for (const nom of lieux) for (const [c, voulu] of Object.entries(MODELE)) {
    const d = lireLieu(nom), lu = d[c] ?? ABSENTE[c], e = ECARTS[nom][c];
    if (e === undefined) { if (lu !== voulu) faux.push(`${nom}.${c} : ${lu} au lieu de ${voulu}, sans raison`); continue; }
    assert.notEqual(e[0], voulu, `${nom}.${c} : un écart qui n'en est plus un`); assert.match(e[1], /\(.*\d{3}.*\)$/, `${nom}.${c} : la décision manque`);
    if (lu !== e[0]) faux.push(`${nom}.${c} : ${lu} au lieu de ${e[0]}`);
  }
  assert.deepEqual(faux, []);
});

test('279 (a) : à La moisson, un Appel posé sur un flocon y reste tant qu\'il n\'est pas tenu, et part quand il l\'est, comme à Premier contact', () => {
  for (const [nom, g] of [['contact', 1], ['carmin', 1]]) {
    const d = lireLieu(nom), P = creerPartie(d, { graine: 111 }), G = d.gisements[g]; evenements(P); avancerPartie(P, 10); soumettreJoueur(P, { type: 'appeler', x: G.x, y: G.y }); let touche = 0, parti = 0, n = 0;
    for (let t = 0; t < 1500 && parti === 0; t++) {
      avancerPartie(P, 1); const m = mondeDe(P), J = m.organismes[1]; n = 0; for (let a = 0; a < J.n; a++) if (m.gisement[J.liste[a]] === g + 1 && m.tDelie[J.liste[a]] < 0) n++;
      if (n > 0 && touche === 0) touche = m.tic; if (evenements(P).some(e => e.type === 'intentionAtteinte' && e.org === 1)) parti = m.tic;
      assert.ok(parti === 0 || n >= seuilTenue(m, g + 1), `${nom} : l'Appel part au tic ${parti}, ${n} cellules sur le flocon, il en faut ${seuilTenue(m, g + 1)}`);
    }
    assert.ok(touche > 0 && parti > touche, `${nom} : touché ${touche}, parti ${parti}`);
  }
});
