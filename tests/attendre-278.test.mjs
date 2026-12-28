// Décision 278 (a, b, d) du J3 (cahier, § 0.160), lot T2b-28 : un Appel qui attend son tour ne s'éteint pas. Tant qu'une autre épingle du joueur reçoit plus de dix fois ses pointes, ou porte « d'abord », le compte des
// trente secondes attend, quelle que soit l'autre cause ; la logique le juge une fois par seconde (intention.js, releverAttentes) et le met dans la trame (champ 50, OR_DABORD négatif), que l'écran répète.
// Mutations : tools/sondes/mutations-t2b28.mjs, L1 à L12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, copierEtat, creerPartie, empreintePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../src/jeu/partie.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { instantane, restaurer } from '../src/logique/monde.js';
import * as INTENTION from '../src/logique/intention.js';
import { naitre } from '../src/logique/corps.js';
import { creerLecteur, attendDe, EP_LARGEUR, EP_NUMERO, OR_DABORD, OR_LARGEUR, OR_SANS_PROGRES } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { avecS1, lireLieu } from './aides/s1.mjs';

const servies = (org, r) => { let n = 0; for (let c = 0; c < INTENTION.SERVIES_CASES; c++) n += org.serviesEpingles[INTENTION.SERVIES_LARGEUR * c + r + 1]; return n; };
/** Un relevé forcé : les pointes servies du dernier pouls valent `parts`, l'une après l'autre, à la seconde qui vient ; rend la partie à la fin de cette seconde. */
function forcer(P, parts) {
  const M = mondeDe(P), org = M.organismes[1], S = org.serviesEpingles; while (M.tic % 10 !== 9) avancerPartie(P, 1);
  // (la case de cette seconde s'écrit pendant ce tic même : les parts sont dans une autre, et les vraies s'y ajoutent)
  S.fill(0); const c = ((M.tic / 10 | 0) + 3) % INTENTION.SERVIES_CASES; parts.forEach((n, r) => { S[INTENTION.SERVIES_LARGEUR * c + r + 1] = n; }); avancerPartie(P, 1);
}
const marques = org => org.etat.intentions.map((e, r) => INTENTION.passeAvant(org, r));
/** Éveil, et une épingle au fond d'un enclos, que rien ne sert ni n'atteint : `autres`, les Appels de plus, au tic 60. */
function enclos(autres = [[68, 52], [72, 30]], graine = 1) {
  const l = avecS1(lireLieu('eveil'), { jetonsJoueur: 4 }); l.murs.anneaux = [{ cx: 40, cy: 20, rayonInterieur: 2, rayonExterieur: 4, breches: [] }];
  const P = creerPartie(l, { graine }), M = mondeDe(P), org = M.organismes[1]; avancerPartie(P, 60);
  for (const [x, y] of autres) soumettreJoueur(P, { type: 'appeler', x, y }); avancerPartie(P, 1); const n = INTENTION.appelerEpingle(M, org, 40, 20, 2); return { l, P, M, org, n };
}
const rang = (org, n) => org.etat.intentions.findIndex(e => e.n === n);

test('278 (a) : le compte d\'une épingle attend tant qu\'une autre reçoit plus de dix fois ses pointes, sans « d\'abord » ; il court dès que plus aucune ne passe avant elle, et elle s\'éteint au bout de trente secondes à elle', () => {
  const { P, M, org, n } = enclos(); let attendu = 0, compte = 0, eteinte = -1, avant = 0, sans = 0;
  for (let t = 0; t < 4000 && eteinte < 0; t++) {
    const r = rang(org, n), marque = INTENTION.passeAvant(org, r); if (M.tic % 10 === 0) { sans = org.sansProgres[r]; avant = marque; } avancerPartie(P, 1);
    if (rang(org, n) < 0) { eteinte = M.tic; assert.equal(avant, 0, 'la dernière seconde, rien ne passait avant elle'); break; }
    if (M.tic % 10 !== 0) continue; const apres = org.sansProgres[rang(org, n)];
    if (avant !== 0) { attendu++; assert.equal(apres, sans, `tic ${M.tic} : l'épingle ${avant} passe avant, le compte attend`); } else { compte++; assert.equal(apres, sans + 10, `tic ${M.tic} : rien ne passe avant elle, le compte court`); }
  }
  assert.ok(eteinte > 0, 'elle s\'éteint'); assert.equal(compte, 29, 'vingt-neuf secondes comptées, et celle où elle s\'éteint'); assert.ok(attendu > 20, `${attendu} secondes d'attente`);
});

test('278 (a) : la règle est celle-là, au relevé près : plus de dix fois, ni dix fois ; rien de servi nulle part, personne n\'attend ; la plus servie n\'attend jamais, et c\'est elle qui passe avant', () => {
  const { P, org, n } = enclos(), [a, b] = org.etat.intentions.map(e => e.n); let vus = 0;
  // les parts sont si grandes que les pointes du tic même n'y changent rien, sauf aux deux bornes, relues sur le vrai compte
  for (const parts of [[1000, 0, 0], [0, 1000, 0], [1000, 500, 0], [500, 1000, 90], [300, 3000, 2500], [3000, 300, 20]]) {
    forcer(P, parts); const S = org.etat.intentions.map((e, r) => servies(org, r)), plus = Math.max(...S), qui = org.etat.intentions[S.indexOf(plus)].n;
    assert.deepEqual(marques(org), S.map(s => (10 * s < plus ? qui : 0)), JSON.stringify([parts, S])); vus += marques(org).filter(m => m !== 0).length;
  }
  assert.ok(vus >= 6, String(vus)); assert.deepEqual([a, b, n].length, 3);
  // seule à attirer, rien n'est servi : elle n'attend personne
  const seule = enclos([]); forcer(seule.P, [0]); assert.equal(servies(seule.org, 0), 0); assert.deepEqual(marques(seule.org), [0]);
  // à dix fois tout juste, elle ne l'attend pas ; une de plus, si : deux épingles au fond de deux enclos, que rien ne sert vraiment
  const l = avecS1(lireLieu('eveil'), { jetonsJoueur: 4 }); l.murs.anneaux = [[40, 20], [40, 84]].map(([cx, cy]) => ({ cx, cy, rayonInterieur: 2, rayonExterieur: 4, breches: [] }));
  const Q = creerPartie(l, { graine: 1 }), o = mondeDe(Q).organismes[1]; avancerPartie(Q, 60); const [x, y] = [INTENTION.appelerEpingle(mondeDe(Q), o, 40, 20, 2), INTENTION.appelerEpingle(mondeDe(Q), o, 40, 84, 2)];
  forcer(Q, [40, 4]); const reels = [servies(o, 0), servies(o, 1)]; assert.deepEqual(marques(o), [0, 10 * reels[1] < reels[0] ? x : 0]);
  forcer(Q, [400, 1]); assert.deepEqual(marques(o), [0, x]); forcer(Q, [1, 400]); assert.deepEqual(marques(o), [y, 0]);
});

test('278 (a) : dix fois tout juste ne suffit pas (le relevé lu à part, sur des parties entières, tic par tic)', () => {
  let egales = 0, marquees = 0;
  for (const graine of [1, 2]) {
    const { P, M, org } = enclos([[68, 52], [72, 30]], graine);
    for (let t = 0; t < 900; t++) {
      if (avancerPartie(P, 1) === 0) break; if (M.tic % 10 !== 0 || org.etat.intentions.length === 0) continue;
      const S = org.etat.intentions.map((e, r) => servies(org, r)), plus = Math.max(...S), qui = plus === 0 ? 0 : org.etat.intentions[S.indexOf(plus)].n;
      assert.deepEqual(marques(org), S.map(s => (10 * s < plus ? qui : 0)), `graine ${graine}, tic ${M.tic}`); egales += S.filter(s => 10 * s === plus).length; marquees += S.filter(s => 10 * s < plus).length;
    }
  }
  assert.ok(marquees > 50, `${marquees}, ${egales}`);
});

test('278 (a) et 154 (g) : « d\'abord » passe avant toutes les autres, servies ou non ; celle qui le porte n\'attend personne, même si une autre reçoit tout', () => {
  const { P, org, n } = enclos(), [a, b] = org.etat.intentions.map(e => e.n);
  soumettreJoueur(P, { type: 'prioriser', epingle: n }); avancerPartie(P, 1); assert.deepEqual(marques(org), [n, n, 0], 'dès la commande');
  forcer(P, [1000, 0, 0]); assert.deepEqual(marques(org), [n, n, 0]); const r = rang(org, n), avant = org.sansProgres[r]; forcer(P, [1000, 0, 0]); assert.equal(org.sansProgres[r], avant + 10, 'le sien court');
  soumettreJoueur(P, { type: 'prioriser', epingle: n }); avancerPartie(P, 1); forcer(P, [1000, 0, 0]); assert.deepEqual(marques(org), [0, a, a], 'ôté, la plus servie passe'); assert.ok(b > 0);
});

test('278 (a) : l\'épingle qui passait avant s\'en va : plus rien ne la nomme au tic même, et le compte ne reprend qu\'à la seconde suivante, une seconde pleine sans elle à l\'écran', () => {
  const { P, M, org, n } = enclos(), a = org.etat.intentions[0].n; for (let k = 0; k < 3; k++) forcer(P, [1000, 0, 0]); assert.equal(INTENTION.passeAvant(org, rang(org, n)), a);
  const sans = org.sansProgres[rang(org, n)]; soumettreJoueur(P, { type: 'rappeler', epingle: a }); avancerPartie(P, 1); assert.equal(rang(org, a), -1); assert.equal(INTENTION.passeAvant(org, rang(org, n)), 0);
  assert.equal(org.sansProgres[rang(org, n)], sans); assert.equal(M.organismes[2]?.etatJ2.attentes.some(q => q !== 0) ?? false, false);
  // les rangs suivent : ce que la troisième attendait est à elle, une fois la première levée
  const Q = enclos(), [x, y] = Q.org.etat.intentions.map(e => e.n); forcer(Q.P, [0, 1000, 0]); assert.deepEqual(marques(Q.org), [y, 0, y]); soumettreJoueur(Q.P, { type: 'rappeler', epingle: x }); avancerPartie(Q.P, 1); assert.deepEqual(marques(Q.org), [0, y]); assert.equal(Q.org.etatJ2.attentes[2], 0);
});

/** Premier contact : un Appel arrivé sur son flocon par une part qui vit seule, et un autre plus loin. */
function partSeule() {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1]; avancerPartie(P, 60);
  // un flocon que personne ne touche : cinq cellules à lui dessus, et un second cœur, celui d'une part coupée
  const h = org.etat.coeurs[0].cellule, loin = i => Math.hypot(i % M.L - h % M.L, (i / M.L | 0) - (h / M.L | 0)), libre = i => M.gisement[i] !== 0 && [-2, -1, 0, 1, 2].every(k => M.proprio[i + k] === 0 && M.mur[i + k] === 0 && M.gisement[i + k] === M.gisement[i]);
  const c = [...Array(M.N).keys()].filter(i => i % M.L > 3 && i % M.L < M.L - 4 && libre(i) && loin(i) > 12).sort((a, b) => loin(a) - loin(b))[0]; assert.ok(c > 0);
  for (let k = -2; k <= 2; k++) { assert.ok(naitre(M, org, c + k, 1)); org.revele[c + k] = 1; } { const q = structuredClone(org.etat.coeurs[0]); q.cellule = c + 1; q.provisoire = 1; org.etat.coeurs.push(q); }
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 50 }); avancerPartie(P, 1); return { P, M, org, n: INTENTION.appelerEpingle(M, org, c % M.L, c / M.L | 0, 1) };
}
test('278 (d) : l\'Appel arrivé par une part qui vit seule n\'attend pas : il s\'use trente secondes, quoi que reçoivent les autres', () => {
  const { P, M, org, n } = partSeule(); let vues = 0, tics = 0;
  while (rang(org, n) >= 0 && tics < 700) { const s = org.sansProgres[rang(org, n)]; if (M.tic % 10 === 9) { const S = org.serviesEpingles; S.fill(0); S[INTENTION.SERVIES_LARGEUR * (((M.tic / 10 | 0) + 3) % 6) + 1] = 1000; } avancerPartie(P, 1); tics++; if (rang(org, n) >= 0) { assert.equal(INTENTION.passeAvant(org, rang(org, n)), 0, `tic ${M.tic}`); if (M.tic % 10 === 0 && s < org.sansProgres[rang(org, n)]) vues++; } }
  assert.ok(M.evenements.some(e => e.type === 'epingleUsee' && e.epingle === n), 'elle s\'éteint'); assert.ok(tics >= 290 && tics <= 310, `${tics} tics`); assert.ok(vues > 25, String(vues));
});

test('278 (d) : arrivé, mais tenu par une cellule au moins, il attend son tour comme un autre : seule la part qui vit seule n\'attend pas', () => {
  // le compte des cellules tenues, posé juste avant le relevé, est celui que tenue.js y met
  const { P, M, org, n } = partSeule(), marque = tenues => { while (M.tic % 10 !== 9) avancerPartie(P, 1); org.tenuesEpingles[rang(org, n)] = tenues; forcer(P, [1000, 0]); return INTENTION.passeAvant(org, rang(org, n)); };
  assert.equal(marque(0), 0, 'aucune cellule ne la tient'); assert.equal(marque(1), org.etat.intentions[0].n, 'une cellule la tient');
});

test('278 (a) : une Morsure, qui n\'attire rien, n\'attend personne', () => {
  const { P, M, org } = enclos([[68, 52]]), m = INTENTION.appelerEpingle(M, org, 68, 60, INTENTION.TYPE_MORSURE); assert.ok(m > 0); forcer(P, [1000, 0, 0]);
  assert.deepEqual(marques(org), [0, org.etat.intentions[0].n, 0], 'l\'autre Appel attend, elle non');
});

test('278 (b) : la trame porte la marque, tic par tic : OR_DABORD vaut 1 pour « d\'abord », −n derrière l\'épingle n, 0 sinon, et tant qu\'elle est là OR_SANS_PROGRES ne monte pas', () => {
  const { P, M, org } = enclos(), lecteur = creerLecteur(); let vues = 0, avant = null, prio = false;
  for (let t = 0; t < 1500; t++) {
    if (t === 500 || t === 560) { soumettreJoueur(P, { type: 'prioriser', epingle: org.etat.intentions.at(-1).n }); prio = true; }
    if (avancerPartie(P, 1) === 0) break; const q = prendreTrame(P); if (!q) break; const v = lecteur.lire(q.buffer), ici = new Map();
    org.etat.intentions.forEach((e, r) => {
      const d = v.ordres[r * OR_LARGEUR + OR_DABORD], s = v.ordres[r * OR_LARGEUR + OR_SANS_PROGRES]; assert.equal(v.epingles[r * EP_LARGEUR + EP_NUMERO], e.n);
      assert.equal(d, org.epingleDabord[0] === e.n ? 1 : INTENTION.passeAvant(org, r) === 0 ? 0 : -INTENTION.passeAvant(org, r), `tic ${M.tic}`); if (attendDe(d) !== 0) vues++;
      const p = avant?.get(e.n); if (p !== undefined && p.marque !== 0 && s > p.sans) assert.fail(`tic ${M.tic} : le compte de ${e.n} monte de ${p.sans} à ${s} derrière ${p.marque}`); ici.set(e.n, { marque: attendDe(d), sans: s });
    });
    avant = ici; rendreTrame(P, q.buffer);
  }
  assert.ok(vues > 300, String(vues)); assert.ok(prio); assert.deepEqual([attendDe(1), attendDe(0), attendDe(-7)], [0, 0, 7]);
});

test('278 (a) : le joueur seul, et le service relatif seul : une rivale garde sa règle, et sous « max » rien n\'est relevé', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 3 }), M = mondeDe(P); soumettreJoueur(P, { type: 'appeler', x: 68, y: 50 }); soumettreJoueur(P, { type: 'appeler', x: 30, y: 90 }); let poses = 0, joueur = 0;
  for (let t = 0; t < 1500; t++) { if (avancerPartie(P, 1) === 0) break; const A = M.organismes[2]; if (A.etat.intentions.length > 1) poses++; assert.ok(A.etatJ2.attentes.every(q => q === 0), `tic ${M.tic}`); joueur += M.organismes[1].etatJ2.attentes.some(q => q !== 0) ? 1 : 0; }
  assert.ok(poses > 100 && joueur > 50, `${poses}, ${joueur}`);
  const Q = creerPartie(sansS1(lireLieu('eveil')), { graine: 1 }), o = mondeDe(Q).organismes[1]; soumettreJoueur(Q, { type: 'appeler', x: 68, y: 52 }); soumettreJoueur(Q, { type: 'appeler', x: 72, y: 30 }); for (let t = 0; t < 300; t++) { avancerPartie(Q, 1); assert.ok(o.etatJ2.attentes.every(q => q === 0)); }
});

test('278 (a) : une partie sauvée pendant l\'attente rend la même suite, à l\'octet (instantané et état creux) ; une sauvegarde d\'avant la règle se rouvre, et la prend à la seconde suivante', () => {
  const { l, P, org } = enclos(); forcer(P, [1000, 0, 0]); avancerPartie(P, 4); assert.ok(marques(org).some(q => q !== 0));
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon); const R = restaurerPartie(l, tampon), o = mondeDe(R).organismes[1]; assert.deepEqual(marques(o), marques(org));
  const s = JSON.parse(JSON.stringify(instantane(mondeDe(P)))), vieux = JSON.parse(JSON.stringify(s), (cle, v) => { if (v !== null && typeof v === 'object' && 'attentes' in v) delete v.attentes; return v; });
  avancerPartie(P, 900); avancerPartie(R, 900); assert.equal(empreintePartie(R), empreintePartie(P));
  const m = chargerLieu(l, { graine: 1 }); restaurer(m, vieux); assert.deepEqual(m.organismes[1].etatJ2.attentes, [0, 0, 0, 0, 0, 0]);
});
