// La trame des rivales (lot R6 du J3 ; cahier du J3, § 3.1 et § 3.2 ; partie 2 § 5.4 à § 5.6) :
// - J3-28 (5) : pendant toute la fenêtre d'un Troc proposé, la ligne de la rivale du champ 39 porte k1, x, k2, y et fin,
//   et le champ 24 porte une ligne de genre 11 (trocPropose) de la rivale, cible 1 (le joueur), tEffet = fin ; après la
//   fenêtre, ni l'un ni l'autre ;
// - décision 116 (d) : les colonnes Front commun du champ 39 (état, seuil × 1 000, part × 1 000), écrites à R6 ;
// - les autres colonnes que R6 tient : Humeur, fin du Pacte rompu, donsRonde, v_0, v_1, v_2 de la rivale (−1 pour un
//   nutriment absent du lieu) ; les colonnes des lots R7 à R9 (fin du Pacte, phase du raid, pont, t_A, contactAmi) à 0
//   (refondu aux lots R7 et R8 : la fin du Pacte et contactAmi sont désormais écrits) ;
//   une ligne sans organisme à 0 ; à l'acte I, tout le champ à 0 ;
// - les événements trocPropose (42) et troc (43) au champ 17 : a1 la rivale, a2 = k1 + 4·k2 + 16·x, a3 = y
//   (trocPropose) ou 4·y + gain d'Humeur (troc) ; Choix du lot R6 (le cahier ne donne que leurs champs, § 5.6).
// Le champ garde sa taille (Int32, 4 × 19) : aucun errata de trame (décision 116 d).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre } from '../src/logique/monde.js';
import * as F from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sceneDuelMiroir } from '../src/logique/scenes.js';
import { sceneTroc, poserTresor, valeurAttendue } from './aides/troc.mjs';

const L19 = 19;

// la partie épinglée de troc-propose.test.mjs (joueur [50, 60,5], rivale Azur [110, 0]), une trame écrite après chaque tic
// (refondu au lot R6 avant tout code vert, comme troc-propose.test.mjs : la première forme épinglait le joueur à [50, 60])
function partie() {
  const s = sceneTroc({ souche: 2 }), { monde } = s;
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  const tic = (avant = () => {}) => {
    poserTresor(s.joueur, 0, [50, 60.5]); poserTresor(s.lichen, 0, [110, 0]);
    avant();
    avancer(monde);
    // (chaque trame est prise : ses événements sont validés, la suivante ne porte que ceux de son tic)
    validerEvenements(E, ecrireTrame(E, 0));
    return lecteur.lire(tampon);
  };
  return { ...s, tic };
}

const ligne = (v, r) => Array.from(v.relations.subarray(L19 * r, L19 * r + L19));
const lignes11 = v => { const ia = v.intentionsAutres, l = []; for (let r = 0; r < F.IA_LIGNES; r++) { const b = F.IA_LARGEUR * r; if (ia[b] === 2 && ia[b + 1] === 11) l.push(Array.from(ia.subarray(b, b + F.IA_LARGEUR))); } return l; };

test('J3-28 (5) : champ 39 (k1, x, k2, y, fin) et genre 11 au champ 24 pendant toute la fenêtre, puis plus rien', () => {
  const p = partie(), { monde } = p;
  let t = -1, v = null;
  while (t < 0 && monde.tic < 900) {
    const n = monde.evenements.length, tic = monde.tic;
    v = p.tic();
    if (monde.evenements.slice(n).some(e => e.type === 'trocPropose')) t = tic;
  }
  assert.ok(t >= 0, 'une proposition');
  // la cellule de contact (Choix du lot R6) : la cellule du joueur de plus petit indice 4-voisine d'une cellule de la
  // rivale, lue ici après le tic de la proposition (aucune étape après celle des rivales ne change les cellules), et tenue
  // toute la fenêtre. (Refondu au lot R6 avant tout code vert : la première forme la fixait à la paire de départ de la
  // scène, « c = 15 * monde.L + 46 » ; mesuré à la graine 1, la proposition vient au tic 462 et le contact y est en (46, 20).)
  const L = monde.L, pr = monde.proprio, J = p.joueur;
  let c = -1;
  for (let a = 0; a < J.n; a++) { const i = J.liste[a]; if ((pr[i - 1] === 2 || pr[i + 1] === 2 || pr[i - L] === 2 || pr[i + L] === 2) && (c < 0 || i < c)) c = i; }
  assert.ok(c >= 0, 'contact à la proposition');
  const fin = t + 180;
  // la trame du tic t (tic de la proposition) puis jusqu'à t + 178 : la proposition est ouverte au tic suivant
  for (let tic = t; tic <= t + 178; tic++) {
    if (tic > t) v = p.tic();
    assert.deepEqual(ligne(v, 0).slice(6, 11), [0, 40, 1, 30, fin], `trame du tic ${tic} : colonnes 6 à 10`);
    assert.deepEqual(lignes11(v), [[2, 11, c % monde.L, (c - c % monde.L) / monde.L, 1, fin]], `trame du tic ${tic} : champ 24`);
  }
  // la trame du tic t + 179 : accepter au tic t + 180 serait refusé, la proposition n'est plus montrée
  v = p.tic();
  assert.deepEqual(ligne(v, 0).slice(6, 11), [0, 0, 0, 0, -1], 'après la fenêtre');
  assert.deepEqual(lignes11(v), []);
});

test('décision 116 (d) : les colonnes Front commun du champ 39 (état, seuil × 1 000, part × 1 000) et les colonnes tenues par R6', () => {
  const p = partie(), { monde, lichen } = p;
  let vus = 0;
  for (let n = 0; n < 240; n++) {
    const v = p.tic();
    const FC = monde.etatJ2.frontCommun, l = ligne(v, 0);
    assert.deepEqual(l.slice(3, 6), [FC.actif, Math.round(1000 * FC.seuil), Math.round(1000 * FC.part)], `tic ${monde.tic - 1} : Front commun`);
    if (FC.seuil > 0) vus++;
    assert.equal(l[0], lichen.humeur[0], 'Humeur');
    // (refondu au lot R7 : la colonne 1 porte etatJ2.pacte.fin, −1 sans Pacte ; forme d'avant : « assert.equal(l[1], 0,
    // 'fin du Pacte (lot R7) : 0'); »)
    assert.equal(l[1], lichen.etatJ2.pacte.fin, 'fin du Pacte (lot R7)'); assert.equal(l[1], -1, 'sans Pacte : −1');
    assert.equal(l[2], lichen.etatJ2.pacteRompu.fin, 'fin du Pacte rompu');
    assert.equal(l[11], lichen.etatJ2.donsRonde, 'donsRonde');
    // (refondu au lot R8 : la colonne 15 porte etatJ2.contactAmi de la rivale ; forme d'avant : « assert.deepEqual(l.slice(12,
    // 16), [0, 0, 0, 0], 'raid et fusion (lots R7 à R9) : 0'); »)
    assert.deepEqual(l.slice(12, 15), [0, 0, 0], 'raid (lot R9) : 0');
    assert.equal(l[15], lichen.etatJ2.contactAmi, 'contactAmi (lot R8)');
    assert.deepEqual(l.slice(16, 19), [valeurAttendue(monde, lichen, 0), valeurAttendue(monde, lichen, 1), -1], 'v_0, v_1, v_2');
    for (const r of [1, 2, 3]) assert.ok(ligne(v, r).every(x => x === 0), `ligne ${r} sans organisme : 0`);
  }
  assert.ok(vus > 0, 'le Front commun calculé au moins une fois (fin de pouls)');
  // à l'acte I, tout le champ à 0
  const { monde: m1 } = sceneDuelMiroir({ graine: 1, carmin: true });
  const tampon = new ArrayBuffer(F.tailleTrame(m1.L, m1.H)), E = creerEcrivain(m1, [tampon]);
  for (let t = 0; t < 70; t++) avancer(m1);
  ecrireTrame(E, 0);
  assert.ok(creerLecteur().lire(tampon).relations.every(x => x === 0), 'acte I : 0');
});

test('trame : trocPropose (42) et troc (43) au champ 17 — a1 la rivale, a2 = k1 + 4·k2 + 16·x, a3 = y ou 4·y + gain', () => {
  assert.equal(F.EVENEMENTS.trocPropose, 42); assert.equal(F.EVENEMENTS.troc, 43);
  assert.equal(F.GENRES_INTENTION.trocPropose, 11); assert.equal(F.COMMANDES.accepter, 15);
  const p = partie(), { monde } = p, lus = [];
  const lire = v => { const ev = v.evenements; for (let r = 0; r < ev.length / 4 && ev[4 * r] !== 0; r++) if (ev[4 * r] === 42 || ev[4 * r] === 43) lus.push(Array.from(ev.subarray(4 * r, 4 * r + 4))); };
  let t = -1;
  while (t < 0 && monde.tic < 900) {
    const n = monde.evenements.length, tic = monde.tic;
    lire(p.tic());
    if (monde.evenements.slice(n).some(e => e.type === 'trocPropose')) t = tic;
  }
  assert.ok(t >= 0);
  lire(p.tic(() => soumettre(monde, { type: 'accepter', org: 1, rivale: 2 })));
  // trocPropose : S (0) contre P (1), x 40, y 30 ; troc vu du joueur : il donne 30 P (k1 1), reçoit 40 S (k2 0), gain 3
  assert.deepEqual(lus, [[42, 2, 0 + 4 * 1 + 16 * 40, 30], [43, 2, 1 + 4 * 0 + 16 * 30, 4 * 40 + 3]]);
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut D2) : acceptée, la proposition est fermée, et
// la trame ne la montre plus dès la trame du tic de l'acceptation : colonnes 6 à 10 du champ 39 à [0, 0, 0, 0, −1], aucune
// ligne de genre 11 au champ 24 ; de même à la trame suivante (J3-28 (5) ne jouait que la fenêtre entière).
test('J3-28 (5) suite : acceptée, la proposition quitte le champ 39 (colonnes 6 à 10) et le genre 11 du champ 24 dès la trame du tic de l\'acceptation', () => {
  const p = partie(), { monde } = p;
  let t = -1, v = null;
  while (t < 0 && monde.tic < 900) {
    const n = monde.evenements.length, tic = monde.tic;
    v = p.tic();
    if (monde.evenements.slice(n).some(e => e.type === 'trocPropose')) t = tic;
  }
  assert.ok(t >= 0, 'une proposition');
  assert.deepEqual(ligne(v, 0).slice(6, 11), [0, 40, 1, 30, t + 180], 'avant l\'acceptation : la proposition est montrée');
  assert.equal(lignes11(v).length, 1);
  const n = monde.evenements.length;
  v = p.tic(() => soumettre(monde, { type: 'accepter', org: 1, rivale: 2 }));
  assert.ok(monde.evenements.slice(n).some(e => e.type === 'troc'), 'le Troc a lieu');
  assert.deepEqual(ligne(v, 0).slice(6, 11), [0, 0, 0, 0, -1], 'trame du tic de l\'acceptation : colonnes 6 à 10');
  assert.deepEqual(lignes11(v), [], 'trame du tic de l\'acceptation : champ 24');
  v = p.tic();
  assert.deepEqual(ligne(v, 0).slice(6, 11), [0, 0, 0, 0, -1], 'trame suivante : colonnes 6 à 10');
  assert.deepEqual(lignes11(v), [], 'trame suivante : champ 24');
});
