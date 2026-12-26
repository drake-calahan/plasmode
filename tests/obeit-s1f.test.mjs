// Décision 154 (e, f, g, i) du J3 (sprint S1, lot S1-1f) : « le corps n'obéit qu'au joueur », la part de la logique.
// - (e) une Morsure du joueur s'use : sous la donnée `usureMorsure`, sans cellule visée morte ni pas du bras vers sa cible
//   depuis ce nombre de tics, l'épingle part, son jeton est LIBRE au même tic, et `morsureUsee` (62) est publié. Lue à la fin
//   de chaque pouls, comme la chute d'une Morsure dont la cible est morte ;
// - (f) un Appel ou un remplacement du joueur vers une cible que son corps tient déjà est refusé « déjà là » (35), sans jeton,
//   sans épingle et sans numéro pris ;
// - (g) l'usure d'une épingle attend tant qu'une autre porte « d'abord » ;
// - (i) le critère du joueur : jamais un jeton sans épingle vivante, quels que soient les gestes.
// (e) et (f) ne valent que dans un lieu qui donne les données de la décision 154 (usureMorsure ; pousseChoisie) : les journaux
// gelés gardent la règle d'avant.
// Mutations qui doivent faire échouer un essai : le jeton de la Morsure usée laissé immobilisé, ou verrouillé ; la mort d'une
// cellule visée qui ne compte pas ; le pas du bras qui ne compte pas ; l'usure lue pour une rivale ; le refus rendu après le
// jeton ; une prise partielle refusée ; « d'abord » qui suspend aussi sa propre usure ; le jeton d'une Morsure remplacée perdu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, copierEtat, creerPartie, empreintePartie, mondeDe, restaurerPartie, soumettreJoueur, tailleEtat } from '../src/jeu/partie.js';
import { soumettre } from '../src/logique/monde.js';
import { verifierLieu } from '../src/logique/lieux/charger.js';
import { RAISONS } from '../src/logique/commandes.js';
import { EVENEMENTS, RAISONS as RAISONS_TRAME } from '../src/logique/trame-format.js';
import { CAUSE_MORSURE, entretenirMorsures, IMMOBILISE, LIBRE, PRIS, VERROUILLE } from '../src/logique/intention.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { creerAlea } from '../src/logique/alea.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { coeurEn, lireLieu, petiteScene, poser } from './aides/s1.mjs';

const evenementsDe = (M, type) => M.evenements.filter(e => e.type === type);
/** Avance d'un tic à la fois et rend les événements de type `types` ([tic, type, …]). */
function releverTics(P, tics, types) {
  const M = mondeDe(P), l = [];
  let vus = M.evenements.length;
  for (let t = 0; t < tics; t++) {
    if (avancerPartie(P, 1) === 0) break;
    if (M.evenements.length < vus) vus = 0;
    for (; vus < M.evenements.length; vus++) if (types.includes(M.evenements[vus].type)) l.push({ ...M.evenements[vus] });
  }
  return l;
}
/** Une cellule d'Azur contre son cœur (elle ne s'atrophie pas), révélée d'office à l'essai : aucun bras du joueur n'y mène. */
function celluleAzur(M) {
  const A = M.organismes[2], c = A.etat.coeurs[0].cellule + 1;
  assert.equal(M.proprio[c], 2);
  M.organismes[1].revele[c] = 1;
  return { x: c % M.L, y: c / M.L | 0 };
}
const etats = org => org.etat.jetons.map(j => j.etat);

test('154 e : usureMorsure est une donnée de lieu — 300 à Premier contact et à La lampe, là où la Morsure et l\'usure des Appels sont ouvertes ; sansS1 l\'ôte ; refusée hors d\'un multiple de 60 positif, ou sans service « relatif »', () => {
  for (const nom of ['contact', 'lampe']) {
    const d = lireLieu(nom); assert.equal(d.usureMorsure, 300, nom);
    assert.equal(mondeDe(creerPartie(d, { graine: 1 })).etatJ2.lieu.usureMorsure, 300);
    const s = sansS1(d); assert.equal('usureMorsure' in s, false);
    assert.equal('usureMorsure' in mondeDe(creerPartie(s, { graine: 1 })).etatJ2.lieu, false, 'posée seulement si le lieu la donne');
  }
  for (const nom of ['eveil', 'detour']) assert.equal(lireLieu(nom).usureMorsure, undefined, nom);
  const d = lireLieu('contact');
  for (const v of [60, 300, 600]) assert.equal(verifierLieu({ ...d, usureMorsure: v }), true, String(v));
  for (const v of [0, -60, 70, 90.5, '300', null]) assert.throws(() => verifierLieu({ ...d, usureMorsure: v }), /usureMorsure/, String(v));
  const { usure, service, ...sans } = d;
  assert.throws(() => verifierLieu({ ...sans, usureMorsure: 300 }), /usureMorsure/);
});

test('154 e : une Morsure hors d\'atteinte (aucun bras n\'avance) s\'use entre 300 et 360 tics — épingle partie, jeton LIBRE au même tic, morsureUsee publié ; sans la donnée, elle tient toujours', () => {
  const avec = lireLieu('contact'), { usureMorsure, ...sans } = avec;
  for (const [lieu, use] of [[avec, true], [sans, false]]) {
    const P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
    avancerPartie(P, 200);
    const c = celluleAzur(M);
    soumettreJoueur(P, { type: 'mordre', cible: 2, ...c });
    avancerPartie(P, 1);
    assert.deepEqual([org.etat.intentions.length, etats(org).filter(e => e === IMMOBILISE).length], [1, 1], 'la Morsure tient un jeton');
    const n = org.etat.intentions[0].n, t0 = org.etat.intentions[0].t0;
    let tic = -1;
    for (let t = 0; t < 500 && tic < 0; t++) { avancerPartie(P, 1); if (org.etat.intentions.length === 0) tic = M.tic - 1; }
    if (!use) { assert.equal(tic, -1); continue; }
    assert.ok(tic - t0 >= 300 && tic - t0 < 360, `usée ${tic - t0} tics après la pose`);
    assert.ok(etats(org).every(e => e === LIBRE), 'tous les jetons sont libres au même tic');
    assert.ok(org.etatJ2.jetons.every(j => j.cause !== CAUSE_MORSURE), 'aucune cause ne reste');
    assert.deepEqual(evenementsDe(M, 'morsureUsee').map(e => [e.org, e.epingle, e.x, e.y]), [[1, n, c.x, c.y]]);
  }
});

test('154 e : une Morsure qui tue ou dont le bras avance ne s\'use pas — son compteur repart à chaque cellule visée morte et à chaque pas vers la cible', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  avancerPartie(P, 200);
  const c = celluleAzur(M);
  soumettreJoueur(P, { type: 'mordre', cible: 2, ...c });
  avancerPartie(P, 1);
  const p = org.etat.intentions[0], t0 = p.vu;
  // le bras avance : la meilleure distance notée est plus grande que celle du corps à la fin du pouls qui suit
  while (M.tic % 60 !== 59) avancerPartie(P, 1);
  avancerPartie(P, 1);
  assert.equal(p.vu, t0, 'la première distance relevée n\'est pas un pas');
  p.proche += 5;
  avancerPartie(P, 60);
  assert.ok(p.vu > t0, 'un pas du bras fait repartir le compteur');
  const t1 = p.vu;
  avancerPartie(P, 60); assert.equal(p.vu, t1, 'rien n\'a bougé : il court');
  p.morte = 1;   // (ce que contact.js note quand une cellule visée meurt)
  avancerPartie(P, 60);
  assert.ok(p.vu > t1, 'une cellule visée morte aussi'); assert.equal(p.morte, 0);
});

test('154 e : à Premier contact, une Morsure au contact d\'Azur note ses morts, et une Morsure d\'Azur ne porte aucun compteur', async () => {
  const { jouerScripte } = await import('../tools/automates/scriptes.mjs');
  let mortes = 0, vues = 0;
  // (refondu à la décision 162 : Azur suit ses vivres, la partie change ; à la graine 1 les Morsures du joueur ne tuent plus, aux graines 3 et 4 elles
  // tuent. La règle jugée n'a pas changé. Forme d'avant : « graine: 1 » ; puis, à la tâche S1-2c3, « graine: 3 » : la partie change avec la décision
  // 161 k, et ce sont celles des graines 1, 2 et 6 qui tuent, de 1 à 6)
  jouerScripte('contact', { graine: 2, suivre: P => {
    const M = mondeDe(P);
    // (corrigé avec le code : le Scripté assiège sans mordre ; au premier contact, l'essai mord pour lui, contre la rivale)
    if (vues === 0) {
      const org = M.organismes[1];
      for (let a = 0; a < org.n; a++) for (const d of M.voisin) {
        const i = org.liste[a] + d;
        if (M.proprio[i] === 2 && i !== M.organismes[2].etat.coeurs[0].cellule) { org.revele[i] = 1; soumettre(M, { type: 'mordre', org: 1, cible: 2, x: i % M.L, y: i / M.L | 0 }); a = org.n; break; }
      }
    }
    for (const e of M.organismes[1].etat.intentions) if (e.type === 5) { vues++; if (e.morte === 1) mortes++; }
    for (const e of M.organismes[2].etat.intentions) assert.equal('vu' in e, false);
  } });
  assert.ok(vues > 0, 'le joueur mord'); assert.ok(mortes > 0, 'ses Morsures tuent');
});

// (corrections après la contre-épreuve de S1-1f, m5 : ses mutations K8 et K11 survivaient ; la partie de l'essai précédent
// n'a aucune Morsure d'Azur, sa dernière assertion ne juge rien)
test('154 e : une Morsure dont la cible n\'a aucun chemin (un mur la sépare du corps) s\'use elle aussi, à la fin du premier pouls où 300 tics ont passé', () => {
  const { monde, org } = petiteScene({ L: 40, H: 30, murs: Array.from({ length: 30 }, (_, y) => [16, y]) }), b = creerCorps(monde, { nom: 'azur' });
  monde.etat.acte = 1; monde.etatJ2.lieu.service = 'relatif'; monde.etatJ2.lieu.usureMorsure = 300;
  poser(monde, org, [[10, 15], [11, 15], [12, 15]]); coeurEn(monde, org, 10, 15);
  for (const x of [20, 21, 22]) assert.ok(naitre(monde, b, 15 * monde.L + x, 1)); coeurEn(monde, b, 22, 15);
  org.revele[15 * monde.L + 20] = 1; monde.tic = 5;
  monde.executeurs.mordre(monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  assert.equal(org.etat.intentions.length, 1, 'posée');
  const vus = [];
  for (let t = 59; t < 600; t += 60) { monde.tic = t; entretenirMorsures(monde); vus.push([t, org.etat.intentions.length]); }
  assert.deepEqual(vus.slice(0, 7), [[59, 1], [119, 1], [179, 1], [239, 1], [299, 1], [359, 0], [419, 0]]);
  assert.ok(org.couloir.every(v => v === 0), 'aucun couloir'); assert.ok(etats(org).every(e => e === LIBRE));
  assert.equal(evenementsDe(monde, 'morsureUsee').length, 1);
});

test('154 e : une Morsure qu\'Azur pose sur le joueur ne porte aucun compteur et ne s\'use pas : elle tient encore 720 tics après', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), A = M.organismes[2], org = M.organismes[1];
  // (dès le premier tic : ensuite Azur tient toujours ses deux jetons)
  avancerPartie(P, 1);
  // une cellule du joueur contre son cœur, révélée d'office à Azur
  const c = org.etat.coeurs[0].cellule + 1; assert.equal(M.proprio[c], 1); A.revele[c] = 1;
  M.executeurs.mordre(M, { type: 'mordre', org: 2, cible: 1, x: c % M.L, y: c / M.L | 0 });
  const e = A.etat.intentions.find(i => i.type === 5);
  assert.ok(e, 'Azur mord');
  assert.deepEqual(Object.keys(e).sort(), ['cible', 'n', 't0', 'type', 'x', 'y'], 'la forme d\'avant la décision 154');
  avancerPartie(P, 720);
  assert.ok(A.etat.intentions.includes(e), 'elle tient encore'); assert.equal(M.proprio[c], 1);
  assert.deepEqual(evenementsDe(M, 'morsureUsee'), []);
});

test('154 f : un Appel sur une cellule que le corps couvre est refusé « déjà là » (35), sans jeton, sans épingle, sans numéro ; de même un remplacement ; sans la donnée pousseChoisie, l\'Appel est atteint au même tic (la règle d\'avant)', () => {
  assert.equal(RAISONS['déjà là'], 35); assert.equal(RAISONS_TRAME.dejaLa, 35);
  const lieu = lireLieu('contact'), P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  avancerPartie(P, 10);
  // une cellule du corps hors de tout flocon
  soumettreJoueur(P, { type: 'appeler', x: 34, y: 45 });
  avancerPartie(P, 400);
  let c = null;
  for (let a = 0; a < org.n && c === null; a++) { const i = org.liste[a]; if (M.gisement[i] === 0) c = { x: i % M.L, y: i / M.L | 0 }; }
  assert.ok(c !== null, 'le corps a une cellule hors des flocons');
  const avant = JSON.stringify([org.etat.jetons, org.etat.intentions.map(e => e.n), org.etat.numeroIntention]);
  M.evenements.length = 0;
  soumettre(M, { type: 'appeler', org: 1, ...c }); avancerPartie(P, 1);
  assert.deepEqual(evenementsDe(M, 'refus').map(e => [e.commande, e.raison, e.code]), [['appeler', 'déjà là', 35]]);
  assert.deepEqual(evenementsDe(M, 'intentionAtteinte'), []);
  assert.equal(JSON.stringify([org.etat.jetons, org.etat.intentions.map(e => e.n), org.etat.numeroIntention]), avant);
  // le remplacement : l'épingle et son jeton restent
  if (org.etat.intentions.length === 0) { soumettre(M, { type: 'appeler', org: 1, x: 50, y: 57 }); avancerPartie(P, 1); }
  const n = org.etat.intentions[0].n;
  soumettre(M, { type: 'remplacer', org: 1, epingle: n, ...c }); avancerPartie(P, 1);
  assert.equal(evenementsDe(M, 'refus').at(-1).raison, 'déjà là');
  assert.ok(org.etat.intentions.some(e => e.n === n)); assert.ok(etats(org).every(e => e !== VERROUILLE));
  // sans jeton libre, « déjà là » passe avant « aucun jeton » : c'est ce que le joueur peut comprendre
  for (const j of org.etat.jetons) if (j.etat === LIBRE) { j.etat = VERROUILLE; j.fin = M.tic + 50; }
  soumettre(M, { type: 'appeler', org: 1, ...c }); avancerPartie(P, 1);
  assert.equal(evenementsDe(M, 'refus').at(-1).raison, 'déjà là');
  // la règle d'avant
  const A = creerPartie(sansS1(lieu), { graine: 1 }), MA = mondeDe(A), oa = MA.organismes[1];
  avancerPartie(A, 10);
  const i = [...oa.liste.subarray(0, oa.n)].find(k => MA.gisement[k] !== 0);
  soumettre(MA, { type: 'appeler', org: 1, x: i % MA.L, y: i / MA.L | 0 });
  avancerPartie(A, 1);
  assert.equal(evenementsDe(MA, 'refus').length, 0); assert.equal(evenementsDe(MA, 'intentionAtteinte').length, 1);
});

test('154 f : un flocon tenu en partie se prend encore (l\'Appel part), tenu au seuil il est refusé ; Tenir sur son corps et l\'Appel d\'une rivale ne changent pas', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  soumettreJoueur(P, { type: 'appeler', x: 34, y: 36 });
  let partiel = null;
  for (let t = 0; t < 2000 && partiel === null; t++) {
    avancerPartie(P, 1);
    const g = M.gisement[36 * M.L + 34], k = [...org.liste.subarray(0, org.n)].filter(i => M.gisement[i] === g);
    if (k.length >= 1 && k.length < 5 && M.tic % 10 === 5) partiel = k[0];
  }
  assert.ok(partiel !== null, 'le flocon est touché');
  const c = { x: partiel % M.L, y: partiel / M.L | 0 };
  M.evenements.length = 0;
  soumettre(M, { type: 'appeler', org: 1, ...c }); avancerPartie(P, 1);
  assert.deepEqual(evenementsDe(M, 'refus'), [], 'en partie : l\'Appel part');
  for (let t = 0; t < 1500 && org.etat.intentions.length > 0; t++) avancerPartie(P, 1);
  avancerPartie(P, 20); M.evenements.length = 0;
  soumettre(M, { type: 'appeler', org: 1, ...c }); avancerPartie(P, 1);
  assert.deepEqual(evenementsDe(M, 'refus').map(e => e.raison), ['déjà là'], 'tenu : refusé');
  M.evenements.length = 0;
  soumettre(M, { type: 'appeler', org: 1, ...c, ordre: 'tenir' }); avancerPartie(P, 1);
  assert.deepEqual(evenementsDe(M, 'refus'), [], 'Tenir part');
  const A = M.organismes[2]; M.evenements.length = 0;
  const h = [...A.liste.subarray(0, A.n)].find(i => M.gisement[i] === 0);
  if (h !== undefined) { soumettre(M, { type: 'appeler', org: 2, x: h % M.L, y: h / M.L | 0 }); avancerPartie(P, 1); assert.deepEqual(evenementsDe(M, 'refus').filter(e => e.org === 2 && e.raison === 'déjà là'), []); }
});

test('154 g : « d\'abord » sur une épingle suspend l\'usure de l\'autre ; ôté, le compteur repart ; il ne suspend pas la sienne', () => {
  const jouer = dabord => {
    const P = creerPartie(lireLieu('eveil'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
    avancerPartie(P, 300);
    soumettreJoueur(P, { type: 'appeler', x: 68, y: 52 }); soumettreJoueur(P, { type: 'appeler', x: 72, y: 30 });
    avancerPartie(P, 1);
    const [a, b] = org.etat.intentions.map(e => e.n);
    if (dabord) soumettreJoueur(P, { type: 'prioriser', epingle: b });
    const usees = releverTics(P, 1200, ['epingleUsee']).filter(e => e.org === 1).map(e => e.epingle);
    return { P, M, org, a, b, usees };
  };
  const r = jouer(true);
  assert.ok(!r.usees.includes(r.a), `A (${r.a}) ne s'use pas tant que B est d'abord (usées : ${r.usees})`);
  // la sienne : une épingle « d'abord » derrière un mur s'use à l'heure
  const P = creerPartie(lireLieu('eveil'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  avancerPartie(P, 300);
  soumettreJoueur(P, { type: 'appeler', x: 72, y: 30 }); avancerPartie(P, 1);
  soumettreJoueur(P, { type: 'prioriser', epingle: org.etat.intentions[0].n }); avancerPartie(P, 1);
  while (M.tic % 10 !== 5) avancerPartie(P, 1);
  org.sansProgres[0] = 280; org.meilleureDist[0] = 0;   // (un record qu'elle ne battra plus)
  const u = releverTics(P, 40, ['epingleUsee']);
  assert.equal(u.length, 1, 'elle s\'use elle-même');
});

// (corrections après la contre-épreuve de S1-1f, D1 : « d'abord » ne suspendait que l'usure des Appels ; une Morsure posée à
// côté d'une épingle « d'abord » s'usait 10 fois sur 10, entre 419 et 899 tics, alors que l'épingle restait prioritaire)
test('154 g : « d\'abord » sur une autre épingle suspend aussi l\'usure d\'une Morsure (Premier contact, graines 1 à 10) — tant qu\'il est posé, elle tient et son compteur ne bouge pas', { timeout: 600000 }, () => {
  for (let graine = 1; graine <= 10; graine++) {
    const P = creerPartie(lireLieu('contact'), { graine }), M = mondeDe(P), org = M.organismes[1];
    avancerPartie(P, 300);
    soumettreJoueur(P, { type: 'appeler', x: 68, y: 50 }); soumettreJoueur(P, { type: 'mordre', cible: 2, ...celluleAzur(M) }); soumettreJoueur(P, { type: 'appeler', x: 30, y: 90 });
    avancerPartie(P, 1);
    const m = org.etat.intentions.find(e => e.type === 5), b = org.etat.intentions.find(e => e.x === 30 && e.y === 90).n;
    soumettreJoueur(P, { type: 'prioriser', epingle: b }); avancerPartie(P, 1);
    assert.equal(org.epingleDabord[0], b);
    let tenus = 0, compte = 0;
    for (; tenus < 1500 && org.epingleDabord[0] === b; tenus++) {
      if (avancerPartie(P, 1) === 0) break;
      assert.ok(org.etat.intentions.includes(m), `graine ${graine} : la Morsure est partie ${M.tic - m.t0} tics après sa pose, « d'abord » posé`);
      if (org.epingleDabord[0] === b) compte = Math.max(compte, M.tic - m.vu);
    }
    assert.ok(tenus > 500, `graine ${graine} : « d'abord » a duré ${tenus} tics`);
    assert.ok(compte <= 3, `graine ${graine} : le compteur est monté à ${compte}`);
  }
});

test('154 g : le compteur d\'une Morsure suspendue repart de sa valeur quand « d\'abord » s\'ôte, et la Morsure s\'use alors ; un compteur déjà plein attend aussi', () => {
  for (const plein of [false, true]) {
    const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
    avancerPartie(P, 300);
    soumettreJoueur(P, { type: 'mordre', cible: 2, ...celluleAzur(M) }); soumettreJoueur(P, { type: 'appeler', x: 30, y: 90 });
    avancerPartie(P, 120);
    const m = org.etat.intentions.find(e => e.type === 5), b = org.etat.intentions.find(e => e.type !== 5).n;
    // (le bras ne battra plus cette distance ; plein : 310 tics sans effet au milieu d'un pouls, elle tomberait à la fin de
    // celui-ci sans « d'abord »)
    while (M.tic % 60 !== 20) avancerPartie(P, 1);
    m.proche = 0; m.vu = M.tic - (plein ? 310 : 100);
    soumettreJoueur(P, { type: 'prioriser', epingle: b }); avancerPartie(P, 1);
    const c0 = M.tic - m.vu; assert.ok(plein ? c0 > 300 : c0 >= 100 && c0 < 110, String(c0));
    avancerPartie(P, 400);
    assert.equal(org.epingleDabord[0], b, '« d\'abord » tient encore');
    assert.ok(org.etat.intentions.includes(m), 'la Morsure aussi'); assert.equal(M.tic - m.vu, c0, 'le compteur n\'a pas bougé');
    soumettreJoueur(P, { type: 'prioriser', epingle: b }); avancerPartie(P, 1);
    assert.equal(org.epingleDabord[0], 0);
    const ote = M.tic, u = releverTics(P, 400, ['morsureUsee']);
    assert.deepEqual(u.map(e => e.epingle), [m.n], 'elle s\'use');
    const reste = Math.max(0, 300 - c0), mis = u[0].tic - ote;
    assert.ok(mis >= reste - 2 && mis < reste + 60, `${mis} tics après, pour ${reste} qui restaient`);
  }
});

test('154 e, S1-13 : une partie sauvée pendant une Morsure en cours d\'usure rend la même suite, au bit près', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 2 }), M = mondeDe(P);
  avancerPartie(P, 200);
  soumettreJoueur(P, { type: 'mordre', cible: 2, ...celluleAzur(M) });
  avancerPartie(P, 150);
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon);
  const Q = restaurerPartie(lireLieu('contact'), tampon);
  assert.equal(mondeDe(Q).organismes[1].etat.intentions[0].type, 5);
  avancerPartie(P, 400); avancerPartie(Q, 400);
  assert.equal(mondeDe(Q).organismes[1].etat.intentions.length, 0, 'usée');
  assert.equal(empreintePartie(Q), empreintePartie(P));
});

test('154 e et f : les événements et la raison neufs ont leur code à la trame', () => {
  assert.equal(EVENEMENTS.morsureUsee, 62); assert.equal(RAISONS['déjà là'], RAISONS_TRAME.dejaLa);
});

/**
 * Le compte des jetons du joueur : un jeton pris ou immobilisé sans date tient une épingle vivante, et une seule ; un jeton
 * verrouillé ou immobilisé pour une durée a une fin à venir. Rend null, ou ce qui manque.
 */
function compteJetons(M) {
  const org = M.organismes[1], J = org.etat.jetons, J2 = org.etatJ2.jetons, l = org.etat.intentions;
  const morsures = l.filter(e => e.type === 5).length, autres = l.length - morsures;
  const pris = J.filter(j => j.etat === PRIS).length, mordent = J.filter((j, a) => j.etat === IMMOBILISE && J2[a].cause === CAUSE_MORSURE).length;
  if (pris !== autres) return `${pris} jetons pris pour ${autres} épingles`;
  if (mordent !== morsures) return `${mordent} jetons de Morsure pour ${morsures} Morsures`;
  for (let a = 0; a < J.length; a++) {
    if (J[a].etat === IMMOBILISE && J2[a].cause !== CAUSE_MORSURE && !(J[a].fin > M.tic - 1)) return `jeton ${a} immobilisé sans fin (cause ${J2[a].cause})`;
    if (J[a].etat === VERROUILLE && !(J[a].fin > M.tic - 1)) return `jeton ${a} verrouillé sans fin`;
  }
  return null;
}

test('154 i : vingt suites de commandes au hasard (Appels, Morsures, remplacements, rappels, coupes, « d\'abord » ; graines 1 à 20) ne laissent jamais un jeton pris ou immobilisé sans épingle vivante, et un Appel se pose toujours à la fin', { timeout: 600000 }, () => {
  const lieu = lireLieu('contact');
  for (let graine = 1; graine <= 20; graine++) {
    const P = creerPartie(lieu, { graine }), M = mondeDe(P), org = M.organismes[1], alea = creerAlea(graine * 7919);
    const joues = {};
    for (let t = 0; t < 1500; t++) {
      if (t % 12 === 0) {
        const x = 5 + Math.floor(alea.suivant() * (M.L - 10)), y = 5 + Math.floor(alea.suivant() * (M.H - 10)), E = org.etat.intentions, A = M.organismes[2];
        const e = E.length > 0 ? E[Math.floor(alea.suivant() * E.length)].n : 0, u = alea.suivant(), i = org.liste[Math.floor(alea.suivant() * org.n)], h = A.liste[Math.floor(alea.suivant() * A.n)];
        const c = u < 0.3 ? { type: 'appeler', x, y } : u < 0.55 ? (org.revele[h] = 1, { type: 'mordre', cible: 2, x: h % M.L, y: h / M.L | 0 })
          : u < 0.75 ? { type: 'remplacer', epingle: e, x, y } : u < 0.85 ? { type: 'rappeler', epingle: e } : u < 0.88 ? { type: 'rappeler', tout: true }
            : u < 0.94 ? { type: 'prioriser', epingle: e } : { type: 'couper', x0: i % M.L - 2, y0: i / M.L | 0, x1: i % M.L + 2, y1: i / M.L | 0 };
        joues[c.type] = (joues[c.type] ?? 0) + 1; soumettreJoueur(P, c);
      }
      if (avancerPartie(P, 1) === 0) break;
      const m = compteJetons(M);
      assert.equal(m, null, `graine ${graine}, tic ${M.tic} : ${m}`);
    }
    if (org.n === 0) continue;
    // plus aucun geste : au plus 6 s après, tous les jetons d'avant sont rendus par [Tout lever], et un Appel se pose
    soumettreJoueur(P, { type: 'rappeler', tout: true });
    if (avancerPartie(P, 200) < 200) continue;
    assert.ok(etats(org).every(e => e === LIBRE), `graine ${graine} : tous les jetons sont libres (${etats(org)})`);
    assert.ok(joues.mordre > 5 && joues.remplacer > 5 && joues.appeler > 5, JSON.stringify(joues));
  }
});
