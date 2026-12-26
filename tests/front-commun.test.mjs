// J3-24 Front commun (cahier du jalon 3, partie 2 § 2.6 ; lot R5).
// Mesure du cahier : une scène fabriquée à 2, 3 et 4 souches où l'on fixe la part du joueur (ses cellules vivantes ; la
// part du § 2.6 est un compte de cellules). Cinq points :
//   (1) entrée à 70 %, 53,33 % et 45 % (à une cellule près) ; sortie sous 65 %, 48,33 % et 40 % ;
//   (2) actif, U d'un candidat qui vise le joueur est doublé, U d'un candidat qui vise une autre rivale est × 0,25, à
//       1e-12, sur les candidats de listeCandidats ; les autres candidats ne changent pas ;
//   (3) après un Pacte rompu (etatJ2.pacteRompu.fin d'une rivale, posé par R7), le seuil d'entrée baisse de 0,10 pendant
//       9 000 tics, puis revient ;
//   (4) l'Humeur ne change rien à l'état du Front commun ;
//   (5) `frontCommun {actif, part, seuil}` (code 48) est publié à l'entrée et à la sortie, une fois chacune.
// L'état se calcule à la fin de chaque pouls (humeurFinDePouls, étape 15), à l'acte II seulement (Choix du lot R5 : à
// l'acte I et au J2, l'état reste à sa valeur neutre, les empreintes des journaux ne bougent pas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir, nouveauCoeur } from '../src/logique/corps.js';
import { humeurFinDePouls } from '../src/logique/humeur.js';
import { GENRES_INTENTION as G, EVENEMENTS, tailleTrame, disposition } from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { marquerRivale } from '../src/logique/rivales/carmin.js';
import { candidatsRivale, listeCandidats } from '../src/logique/rivales/rivale.js';
import { etatFrontCommun, seuilFrontCommun, FRONT_COMMUN } from '../src/logique/rivales/front-commun.js';

// n souches (le joueur et n − 1 rivales), 100 cellules par rivale, `x` cellules au joueur ; à l'acte II
function scene(n, x) {
  const monde = creerMonde({ largeur: 80, hauteur: 40, graine: 1, notions: ['morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), rivales = [];
  for (let r = 2; r <= n; r++) { const o = creerCorps(monde, { nom: `rivale${r}` }); marquerRivale(o, r); rivales.push(o); }
  // le joueur dans les colonnes 1 à 39, chaque rivale dans sa bande à l'est
  const libresJoueur = [];
  for (let y = 1; y < 39; y++) for (let xx = 1; xx < 40; xx++) libresJoueur.push(y * monde.L + xx);
  for (let a = 0; a < x; a++) naitre(monde, joueur, libresJoueur[a], 1);
  rivales.forEach((o, k) => { let c = 0; for (let y = 1; y < 39 && c < 100; y++) for (let xx = 41 + 12 * k; xx < 51 + 12 * k && c < 100; xx++) { naitre(monde, o, y * monde.L + xx, 1); c++; } });
  return { monde, joueur, rivales, libresJoueur };
}
// porte le joueur à x cellules (en ajoutant ou en ôtant les dernières)
function porter(s, x) {
  const { monde, joueur, libresJoueur } = s;
  while (joueur.n < x) naitre(monde, joueur, libresJoueur[joueur.n], 1);
  while (joueur.n > x) mourir(monde, joueur, libresJoueur[joueur.n - 1]);
}
const evenementsFC = monde => monde.evenements.filter(e => e.type === 'frontCommun');

test('J3-24 (1) et (5) : entrée à 70 %, 53,33 % et 45 %, sortie sous 65 %, 48,33 % et 40 % ; frontCommun publié une fois à l\'entrée, une fois à la sortie', () => {
  assert.deepEqual({ ...FRONT_COMMUN }, { ecart: 0.20, hysteresis: 0.05, baissePacteRompu: 0.10, dureePacteRompu: 9000 });
  // [n, juste sous l'entrée, à l'entrée, encore actif, sorti] (100 cellules par rivale)
  for (const [n, sous, entree, tenu, sorti] of [[2, 233, 234, 186, 185], [3, 228, 229, 188, 187], [4, 245, 246, 201, 199]]) {
    const s = scene(n, sous), { monde } = s, FC = monde.etatJ2.frontCommun, seuil = 1 / n + 0.20;
    assert.ok(Math.abs(seuilFrontCommun(monde, n) - seuil) < 1e-12, `${n} souches : seuil ${seuil}`);
    etatFrontCommun(monde);
    assert.equal(FC.actif, 0, `${n} souches, ${sous} cellules (part ${(sous / (sous + 100 * (n - 1))).toFixed(4)}) : pas encore`);
    assert.ok(Math.abs(FC.part - sous / (sous + 100 * (n - 1))) < 1e-12 && Math.abs(FC.seuil - seuil) < 1e-12, 'part et seuil tenus à chaque calcul');
    assert.equal(evenementsFC(monde).length, 0, 'rien de publié');
    porter(s, entree); etatFrontCommun(monde);
    assert.equal(FC.actif, 1, `${n} souches, ${entree} cellules (part ${FC.part.toFixed(4)}) : entré`);
    let ev = evenementsFC(monde);
    assert.equal(ev.length, 1, 'publié à l\'entrée');
    assert.equal(ev[0].actif, 1); assert.ok(Math.abs(ev[0].part - entree / (entree + 100 * (n - 1))) < 1e-12); assert.ok(Math.abs(ev[0].seuil - seuil) < 1e-12);
    etatFrontCommun(monde); assert.equal(evenementsFC(monde).length, 1, 'une fois : pas de nouvelle publication tant qu\'il reste actif');
    porter(s, tenu); etatFrontCommun(monde);
    assert.equal(FC.actif, 1, `${n} souches, ${tenu} cellules (part ${FC.part.toFixed(4)}) : l'hystérésis le tient`);
    assert.equal(evenementsFC(monde).length, 1);
    porter(s, sorti); etatFrontCommun(monde);
    assert.equal(FC.actif, 0, `${n} souches, ${sorti} cellules (part ${FC.part.toFixed(4)}) : sorti sous ${(seuil - 0.05).toFixed(4)}`);
    ev = evenementsFC(monde);
    assert.equal(ev.length, 2, 'publié à la sortie'); assert.equal(ev[1].actif, 0);
    etatFrontCommun(monde); assert.equal(evenementsFC(monde).length, 2, 'une fois');
  }
});

test('J3-24 (1) : n compte les souches vivantes — une rivale morte ne compte plus ; à l\'acte I, l\'état reste neutre', () => {
  const s = scene(3, 200), { monde, rivales } = s, FC = monde.etatJ2.frontCommun;
  etatFrontCommun(monde);
  assert.equal(FC.actif, 0, '3 souches : part 0,5 sous 0,5333');
  for (const i of [...rivales[1].liste.subarray(0, rivales[1].n)]) mourir(monde, rivales[1], i);
  etatFrontCommun(monde);
  assert.ok(Math.abs(FC.seuil - 0.7) < 1e-12, 'la rivale morte ôtée : 2 souches, seuil 0,70');
  assert.ok(Math.abs(FC.part - 200 / 300) < 1e-12);
  // l'étape de fin de pouls : rien à l'acte I
  const t = scene(2, 300); t.monde.etat.acte = 1; t.monde.tic = 59;
  humeurFinDePouls(t.monde);
  assert.deepEqual({ ...t.monde.etatJ2.frontCommun }, { actif: 0, part: 0, seuil: 0 }, 'acte I : valeur neutre');
  assert.equal(evenementsFC(t.monde).length, 0);
  // et à l'acte II, la fin de pouls le calcule
  t.monde.etat.acte = 2; humeurFinDePouls(t.monde);
  assert.equal(t.monde.etatJ2.frontCommun.actif, 1, 'acte II, part 0,75 : actif');
  assert.equal(evenementsFC(t.monde).length, 1);
  assert.equal(EVENEMENTS.frontCommun, 48);
});

// Carmin (x = 12) entre le joueur (x = 11) et Azur (x = 13) : des Morsures candidates sur chacun (la scène de J3-25)
function mondeEntreDeux() {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure', 'coupe', 'appel'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  for (const [org, x] of [[joueur, 11], [carmin, 12], [azur, 13]]) {
    for (let y = 5; y <= 30; y++) naitre(monde, org, y * monde.L + x, 1);
    const c = nouveauCoeur(monde.K); c.cellule = 20 * monde.L + x; org.etat.coeurs.push(c);
  }
  // de la Rancune envers chacun, et une cellule de Carmin au contact qui tombe : des U non nuls sur chaque cible
  carmin.etatJ2.prise[joueur.id] = 100; carmin.etatJ2.prise[azur.id] = 100; monde.contactN[20 * monde.L + 12] = 3;
  return { monde, joueur, azur, carmin };
}
const copie = (C, n) => C.slice(0, n).map(c => ({ genre: c.genre, cible: c.cible, x: c.x, y: c.y, rang: c.rang, U: c.U }));

test('J3-24 (2) : actif, U d\'un candidat qui vise le joueur × 2, U d\'un candidat qui vise une autre rivale × 0,25 (à 1e-12) ; les autres inchangés', () => {
  const { monde, joueur, carmin } = mondeEntreDeux();
  const n0 = candidatsRivale(monde, carmin.id), avant = copie(listeCandidats(monde), n0);
  monde.etatJ2.frontCommun.actif = 1;
  const n1 = candidatsRivale(monde, carmin.id), apres = copie(listeCandidats(monde), n1);
  assert.equal(n1, n0, 'mêmes candidats');
  let surJoueur = 0, surRivale = 0, autres = 0;
  for (let a = 0; a < n0; a++) {
    const c = avant[a], d = apres[a];
    assert.deepEqual([d.genre, d.cible, d.x, d.y, d.rang], [c.genre, c.cible, c.x, c.y, c.rang], 'même ordre');
    const visant = c.genre === G.morsure || c.genre === G.coupeEtrangere;
    if (visant && c.cible === joueur.id) { assert.ok(Math.abs(d.U - 2 * c.U) <= 1e-12, `vise le joueur : ${d.U} = 2 × ${c.U}`); if (c.U !== 0) surJoueur++; }
    else if (visant) { assert.ok(Math.abs(d.U - 0.25 * c.U) <= 1e-12, `vise la rivale ${c.cible} : ${d.U} = 0,25 × ${c.U}`); if (c.U !== 0) surRivale++; }
    else { assert.equal(d.U, c.U, `genre ${c.genre} : inchangé`); autres++; }
  }
  assert.ok(surJoueur > 0 && surRivale > 0 && autres > 0, `des U non nuls sur le joueur (${surJoueur}) et sur Azur (${surRivale}), et d'autres candidats (${autres})`);
  // inactif à nouveau : les U d'avant
  monde.etatJ2.frontCommun.actif = 0;
  const n2 = candidatsRivale(monde, carmin.id), retour = copie(listeCandidats(monde), n2);
  assert.deepEqual(retour, avant);
});

// Ajouté après la mutation F11 de tools/sondes/mutations-r5.mjs, qui survivait : le facteur ne vaut que pour les
// candidats qui visent un organisme (Morsure, coupe étrangère) ; une Poussée dont le numéro d'intention vaut 1 ou 2
// (le numéro d'un organisme) garde son U.
test('J3-24 (2) : actif, une Poussée dont l\'intention porte le numéro 1 ou 2 garde son U (seuls Morsure et coupe étrangère visent un organisme)', () => {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure', 'coupe', 'appel', 'poussee'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  for (const [org, x] of [[joueur, 11], [carmin, 12], [azur, 13]]) {
    for (let y = org === carmin ? 5 : 8; y <= (org === carmin ? 30 : 27); y++) naitre(monde, org, y * monde.L + x, 1);
    const c = nouveauCoeur(monde.K); c.cellule = 20 * monde.L + x; org.etat.coeurs.push(c);
  }
  for (const c of carmin.etat.coeurs) c.tresor[0] = 50;
  // (refondu à la décision 182 (d) du J3, § 0.64 : une rivale ne propose plus une Poussée sans chemin ; ses deux Appels sont devant ses deux bouts, qui dépassent. Forme d'avant : les
  // trois colonnes de 5 à 30, et les Appels en (12, 8) et (12, 25), sur son corps)
  // (182 d) le troisième est sur son corps : aucune Poussée ne s'y annonce
  carmin.etat.intentions.push({ n: 1, x: 12, y: 1 }, { n: 2, x: 12, y: 34 }, { n: 3, x: 12, y: 12 });
  const n0 = candidatsRivale(monde, carmin.id), avant = copie(listeCandidats(monde), n0);
  monde.etatJ2.frontCommun.actif = 1;
  const n1 = candidatsRivale(monde, carmin.id), apres = copie(listeCandidats(monde), n1);
  assert.equal(n1, n0, 'mêmes candidats');
  let poussees = 0;
  for (let a = 0; a < n0; a++) {
    if (avant[a].genre !== G.poussee) continue;
    assert.ok(avant[a].cible === 1 || avant[a].cible === 2);
    assert.ok(avant[a].U !== 0, 'U non nul');
    assert.equal(apres[a].U, avant[a].U, `Poussée vers l'intention ${avant[a].cible} : U inchangé`);
    poussees++;
  }
  assert.equal(poussees, 2, 'deux Poussées candidates');
});

test('J3-24 (3) : après un Pacte rompu, le seuil d\'entrée baisse de 0,10 pendant 9 000 tics, puis revient', () => {
  const s = scene(3, 164), { monde, rivales } = s, FC = monde.etatJ2.frontCommun;   // part 164/364 = 0,4505
  assert.deepEqual({ ...rivales[0].etatJ2.pacteRompu }, { fin: -1 }, 'sans Pacte rompu au chargement');
  monde.tic = 1000; etatFrontCommun(monde);
  assert.equal(FC.actif, 0); assert.ok(Math.abs(FC.seuil - (1 / 3 + 0.2)) < 1e-12);
  // le Pacte d'Azur rompu au tic 1 000 (R7 pose fin = tic + 9 000)
  rivales[0].etatJ2.pacteRompu.fin = 1000 + FRONT_COMMUN.dureePacteRompu;
  assert.ok(Math.abs(seuilFrontCommun(monde, 3) - (1 / 3 + 0.1)) < 1e-12, 'seuil 0,4333');
  etatFrontCommun(monde);
  assert.equal(FC.actif, 1, 'part 0,4505 au-dessus de 0,4333 : entré');
  monde.tic = 9999; etatFrontCommun(monde);
  assert.ok(Math.abs(FC.seuil - (1 / 3 + 0.1)) < 1e-12, 'encore baissé au tic 9 999'); assert.equal(FC.actif, 1);
  monde.tic = 10000;
  assert.ok(Math.abs(seuilFrontCommun(monde, 3) - (1 / 3 + 0.2)) < 1e-12, 'revenu au tic 10 000');
  etatFrontCommun(monde);
  assert.equal(FC.actif, 0, 'part 0,4505 sous 0,5333 − 0,05 : sorti');
  assert.deepEqual(evenementsFC(monde).map(e => e.actif), [1, 0]);
  // deux Pactes rompus en même temps : la baisse ne s'ajoute pas (Choix du lot R5)
  rivales[0].etatJ2.pacteRompu.fin = 20000; rivales[1].etatJ2.pacteRompu.fin = 20000;
  assert.ok(Math.abs(seuilFrontCommun(monde, 3) - (1 / 3 + 0.1)) < 1e-12);
});

test('J3-24 (4) : l\'Humeur ne change rien à l\'état du Front commun', () => {
  const etats = [];
  for (const h of [-10, -5, 0, 5, 10]) {
    for (const x of [228, 229]) {
      const s = scene(3, x), { monde, rivales } = s;
      for (const o of rivales) { o.humeur[0] = h; o.etatJ2.cibleCoeur = h <= -5; }
      monde.tic = 59; humeurFinDePouls(monde);
      const FC = monde.etatJ2.frontCommun;
      etats.push(`${x}:${FC.actif}:${FC.part}:${FC.seuil}`);
    }
  }
  assert.equal(new Set(etats.filter(e => e.startsWith('228'))).size, 1, etats.join(' '));
  assert.equal(new Set(etats.filter(e => e.startsWith('229'))).size, 1, etats.join(' '));
  assert.ok(etats[0].startsWith('228:0') && etats[1].startsWith('229:1'));
});

test('J3-24 (5) : à la trame, frontCommun (code 48) porte a1 = actif, a2 = part × 1 000, a3 = seuil × 1 000, arrondis', () => {
  const s = scene(3, 228), { monde } = s;
  const tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), d = disposition(monde.L, monde.H);
  porter(s, 229); etatFrontCommun(monde);
  ecrireTrame(E, 0);
  const ev = new Int32Array(tampon, d.parties.evenements.decalage, d.parties.evenements.nombre), lus = [];
  for (let r = 0; r < 32 && ev[4 * r] !== 0; r++) if (ev[4 * r] === EVENEMENTS.frontCommun) lus.push([ev[4 * r + 1], ev[4 * r + 2], ev[4 * r + 3]]);
  assert.deepEqual(lus, [[1, Math.round(1000 * 229 / 429), Math.round(1000 * (1 / 3 + 0.2))]]);
});
