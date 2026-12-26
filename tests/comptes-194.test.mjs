// Décision 194 (b) du J3 (cahier, § 0.76) : le champ 54, « Comptes du gain ». Le bilan donne huit lignes ; aucune ne dit quel flocon nourrit le joueur quand une rivale y mange aussi, ni ce
// qu'une coupe, une usure, un morceau coupé ou le scalpel lui ont ôté. La règle les compte au pouls, là où elle les prend. La vérité, elle, est relue dans le monde, cellule par cellule, par une
// sonde qui n'emprunte rien à la règle (tools/sondes/gain-194.mjs). Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b3a.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, copierEtat, creerPartie, empreintePartie, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerLivre, livreDe } from '../tools/sondes/gain-194.mjs';

const { CG_FLOCONS, CG_NB_FLOCONS, CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CG_SCALPEL, CG_COEUR, CG_DELIE, CG_RENDUE, CG_LARGEUR } = F;
/** Les pouls d'une partie : le livre de la sonde (le monde) et, au même tic, le champ 54, les lignes du bilan et l'Entretien nommé (la trame). */
async function deux(quoi, graine, fin) {
  const vus = new Map();
  const { pouls } = await livreDe(quoi, graine, { fin, voir(v) { if (v.tic % 60 === 59) vus.set(v.tic, { c: Float64Array.from(v.comptes), l: Float64Array.from(v.lignes.subarray(0, 8)), e: [v.tableauBord[F.TB_ENTRETIEN_VEINES], v.tableauBord[F.TB_ENTRETIEN_TISSU]] }); } });
  // (le livre s'ouvre après le premier tic de la partie : son premier pouls n'en compte que 59)
  return pouls.filter(la => la.t > 59 && vus.has(la.t)).map(la => ({ la, ...vus.get(la.t) }));
}
const pres = (x, y, quoi, jeu = 0.02) => assert.ok(Math.abs(x - y) <= jeu, `${quoi} : ${x} à l'écran, ${y} dans le monde`);

test('194 (b) : le champ 54 suit le champ 53 ; quarante et une colonnes, une par flocon, puis neuf causes', () => {
  const D = F.disposition(112, 112), P = D.parties.comptes;
  assert.equal(CG_FLOCONS, 0); assert.equal(CG_NB_FLOCONS, 32); assert.equal(CG_LARGEUR, 41); assert.deepEqual([P.type, P.lignes, P.largeur], ['Float32', 1, 41]);
  assert.equal(P.decalage, D.parties.porteeLame.decalage + D.N); assert.equal(D.taille, 79 * D.N + 18248 + 164);
  assert.deepEqual([CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CG_SCALPEL, CG_COEUR, CG_DELIE, CG_RENDUE], [32, 33, 34, 35, 36, 37, 38, 39, 40]);
});

test('194 (b) : à chaque pouls, le champ 54 est le livre du monde, terme par terme, dans deux parties de Premier contact et une du Détour', async () => {
  const vus = {};
  for (const [quoi, graine, fin] of [['assaut', 3, 3000], ['trancher', 1, 4200], ['detour', 1, 3800]]) {
    const L = await deux(quoi, graine, fin); assert.ok(L.length >= 45, `${quoi} : ${L.length} pouls`);
    for (const { la, c, l } of L) {
      const ici = `${quoi} ${graine}, tic ${la.t}`, v = k => la.L[k] ?? 0; let somme = 0;
      for (let g = 0; g < CG_NB_FLOCONS; g++) { pres(c[CG_FLOCONS + g], v(`f${g}`), `${ici}, flocon ${g}`); somme += c[g]; if (c[g] > 0) vus[`${quoi} f${g}`] = 1; if ((la.fl[g]?.[1] ?? 0) - c[g] > 1) vus.partage = 1; }
      pres(somme, l[0], `${ici}, la somme des flocons est la ligne L0`);
      for (const [k, col, s] of [['mordu', CG_CEDE, -1], ['pris', CG_PRIS, 1], ['coupe', CG_COUPE, -1], ['coupeElle', CG_COUPE_ELLE, -1], ['scalpel', CG_SCALPEL, -1], ['coeur', CG_COEUR, -1]]) { pres(s * c[col], v(k), `${ici}, ${k}`); if (c[col] > 0.5) vus[k] = 1; }
      pres(-c[CG_ISOLEE], v('isolee') + v('abattue'), `${ici}, isolée`);
      // (le livre partage la perte entre les cellules par leur poids : un morceau coupé y est à un dixième de S près)
      pres(-c[CG_DELIE], v('delie'), `${ici}, délié`, 0.1 + 0.05 * Math.abs(v('delie'))); if (c[CG_DELIE] > 0.5) vus.delie = 1;
      pres(l[4] + l[5] - c[CG_DELIE] - c[CG_RENDUE] - c[CG_SCALPEL] - c[CG_COEUR], -(v('maigre')), `${ici}, ce qui reste des lignes L4 et L5 est la maigreur`, 0.1 + 0.05 * Math.abs(v('maigre')));
      pres(l[7], c[CG_COUPE] + c[CG_COUPE_ELLE] + c[CG_ISOLEE] + c[CG_CEDE] / 2, `${ici}, la ligne L7`);
    }
  }
  for (const k of ['partage', 'mordu', 'pris', 'coupeElle', 'scalpel', 'delie']) assert.ok(vus[k], `aucun pouls avec ${k} : l'essai ne le voit pas`);
});

test('194 (b) : ce que ta propre coupe te coûte, une branche rendue et son morceau se comptent à part, comme le monde les perd', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 2 }), l = creerLivre(), lecteur = F.creerLecteur(), m = mondeDe(P), vus = {}, L = m.L;
  const jouer = n => { for (let k = 0; k < n; k++) {
    avancerPartie(P, 1); l.tic(P); const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    if (v.tic % 60 === 59 && v.tic > 59) for (const [k, c] of [['coupe', CG_COUPE], ['rendue', CG_RENDUE], ['delie', CG_DELIE]]) { const x = l.pouls.at(-1).L[k] ?? 0; pres(-v.comptes[c], x, `tic ${v.tic}, ${k}`, k === 'coupe' ? 0.02 : 0.1 + 0.05 * Math.abs(x)); if (v.comptes[c] > 0.3) vus[k] = v.tic; }
    rendreTrame(P, t.buffer);
  } };
  soumettreJoueur(P, { type: 'appeler', x: 45, y: 57, typeAppel: 'etendue' }); jouer(900);
  // le bras vers le flocon riche, coupé à mi-chemin
  let x = -1; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1) x = Math.max(x, i % L); assert.ok(x > 36, `le bras va jusqu'à ${x}`);
  const c = Math.round((22 + x) / 2); let hauts = []; for (let y = 0; y < m.H; y++) if (m.proprio[y * L + c] === 1) hauts.push(y); assert.ok(hauts.length > 0);
  soumettreJoueur(P, { type: 'couper', x0: c, y0: hauts[0] - 1, x1: c, y1: hauts.at(-1) + 1 }); jouer(180);
  assert.ok(vus.coupe, 'aucune cellule coupée'); assert.ok(vus.delie, 'aucun morceau coupé');
  // (Rétracter est fermé à Premier contact : la marque que pose sa règle, rendre.js, sur six cellules loin du cœur)
  const loin = [...m.organismes[1].liste.subarray(0, m.organismes[1].n)].filter(i => m.tDelie[i] < 0).sort((a, b) => Math.hypot(b % L - 22, ((b / L) | 0) - 57) - Math.hypot(a % L - 22, ((a / L) | 0) - 57)).slice(0, 6);
  for (const i of loin) m.rendue[i] = 1; jouer(240); assert.ok(vus.rendue, 'aucune branche rendue');
});

test('194 (b) : un pas ordonné du cœur se compte à part, 2 S ; un cœur mené par son joueur (graine 10 de S1-2f)', async () => {
  const { readFileSync } = await import('node:fs'), d = JSON.parse(readFileSync(new URL('./donnees/s1-2f-coeur-merci-g10.json', import.meta.url), 'utf8'));
  const P = creerPartie(lireLieu('contact'), { graine: d.graine, journal: d.journal }), l = creerLivre(), lecteur = F.creerLecteur(); let vu = 0, n = 0;
  while (n < 3600 && avancerPartie(P, 1) !== 0) {
    n++; l.tic(P); const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    if (v.tic % 60 === 59) { const la = l.pouls.at(-1); assert.equal(la.t, v.tic); pres(-v.comptes[CG_COEUR], la.L.coeur ?? 0, `tic ${v.tic}`); vu += v.comptes[CG_COEUR]; }
    rendreTrame(P, t.buffer);
  }
  assert.ok(vu >= 2, `${vu} S de pas`);
});

test('194 (b) : une partie reprise au milieu d\'un pouls, ou d\'une sauvegarde d\'avant ce champ, finit pareil ; l\'empreinte ne le lit pas', async () => {
  const { journal: ordres } = await livreDe('assaut', 1, { fin: 1350 }), lieu = lireLieu('contact'), lecteur = F.creerLecteur();
  const lire = P => { const t = prendreTrame(P), v = lecteur.lire(t.buffer), c = Float64Array.from(v.comptes), l = Float64Array.from(v.lignes.subarray(0, 8)); rendreTrame(P, t.buffer); return { c, l }; };
  const A = creerPartie(lieu, { graine: 1, journal: ordres }); avancerPartie(A, 1170);
  const vieux = JSON.parse(JSON.stringify(instantanePartie(A))), creux = new ArrayBuffer(tailleEtat(A)); copierEtat(A, creux);
  let otes = 0; const oter = o => { if (o === null || typeof o !== 'object') return; if (Array.isArray(o.comptes)) { delete o.comptes; otes++; } for (const x of Object.values(o)) oter(x); }; oter(vieux); assert.ok(otes > 0, 'la sauvegarde porte les comptes');
  const reprises = [restaurerPartie(lieu, JSON.parse(JSON.stringify(instantanePartie(A)))), restaurerPartie(lieu, creux)], C = restaurerPartie(lieu, vieux);
  for (const P of [...reprises, C]) assert.equal(empreintePartie(P), empreintePartie(A));
  for (const P of [A, ...reprises, C]) avancerPartie(P, 30);   // la fin du pouls en cours, tic 1 199
  assert.equal(mondeDe(A).tic, 1200); const a = lire(A), c = lire(C); assert.ok(a.c[CG_CEDE] > 0, 'on s\'y bat');
  for (const P of reprises) assert.deepEqual(lire(P), a, 'reprise : le même champ');
  let somme = 0; for (let g = 0; g < CG_NB_FLOCONS; g++) somme += c.c[g]; assert.ok(somme < c.l[0] - 0.5, `le pouls coupé en deux ne compte que sa fin : ${somme} sur ${c.l[0]}`);
  assert.ok(c.c[CG_CEDE] < a.c[CG_CEDE], 'et rien de ce qui a été cédé avant');
  for (const P of [A, ...reprises, C]) avancerPartie(P, 60);
  const b = lire(A); for (const P of [...reprises, C]) { assert.deepEqual(Array.from(lire(P).c, x => Math.round(1e4 * x)), Array.from(b.c, x => Math.round(1e4 * x)), 'au pouls d\'après, la vieille sauvegarde l\'a rattrapé'); assert.equal(empreintePartie(P), empreintePartie(A)); }
});
