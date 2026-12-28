// Décision 194 (b) du J3 (cahier, § 0.76) : le champ 55, « Comptes du gain ». Le bilan donne huit lignes ; aucune ne dit quel flocon nourrit le joueur quand une rivale y mange aussi, ni ce
// qu'une coupe, une usure, un morceau coupé ou le scalpel lui ont ôté. La règle les compte au pouls, là où elle les prend. La vérité, elle, est relue dans le monde, cellule par cellule, par une
// sonde qui n'emprunte rien à la règle (tools/sondes/gain-194.mjs). Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b3a.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, copierEtat, creerPartie, empreintePartie, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerLivre, livreDe } from '../tools/sondes/gain-194.mjs';
import { avancer, creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, leguer, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { brulerTresorsGonfles, coeursProvisoires, composerCorps, placerCoeur, tuerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { bourgeonner } from '../src/logique/croissance.js';
import { L_CONDUCTION } from '../src/logique/evolution/genome.js';
import { appliquerJeu, PC, SAUVAGE } from '../src/logique/evolution/alleles.js';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

const { CG_FLOCONS, CG_NB_FLOCONS, CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CG_SCALPEL, CG_COEUR, CG_DELIE, CG_RENDUE, CG_LAMPE, CG_GENE, CG_AUTRE, CG_LARGEUR } = F;
/** Les pouls d'une partie : le livre de la sonde (le monde) et, au même tic, le champ 55, les lignes du bilan et l'Entretien nommé (la trame). */
async function deux(quoi, graine, fin) {
  const vus = new Map();
  const { pouls } = await livreDe(quoi, graine, { fin, voir(v) { if (v.tic % 60 === 59) vus.set(v.tic, { c: Float64Array.from(v.comptes), l: Float64Array.from(v.lignes.subarray(0, 8)), e: [v.tableauBord[F.TB_ENTRETIEN_VEINES], v.tableauBord[F.TB_ENTRETIEN_TISSU]] }); } });
  // (le livre s'ouvre après le premier tic de la partie : son premier pouls n'en compte que 59)
  return pouls.filter(la => la.t > 59 && vus.has(la.t)).map(la => ({ la, ...vus.get(la.t) }));
}
const pres = (x, y, quoi, jeu = 0.02) => assert.ok(Math.abs(x - y) <= jeu, `${quoi} : ${x} à l'écran, ${y} dans le monde`);

// refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : `coups` garde le champ 54, `comptes` prend 55) ; forme d'avant : « 194 (b) : le champ 54 suit le champ 53 ; … » et
// « assert.equal(P.decalage, D.parties.porteeLame.decalage + D.N); assert.equal(D.taille, 79 * D.N + 18248 + 176); »
test('194 (b) : le champ 55 suit le champ 54 ; quarante-quatre colonnes, une par flocon, puis douze causes', () => {
  const D = F.disposition(112, 112), P = D.parties.comptes;
  assert.equal(CG_FLOCONS, 0); assert.equal(CG_NB_FLOCONS, 32); assert.equal(CG_LARGEUR, 44); assert.deepEqual([P.type, P.lignes, P.largeur], ['Float32', 1, 44]);
  // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : `coups` garde le champ 54, `comptes` le 55, `cheminsPoussee` prend 56 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(D.champs.at(-1).numero, 55); […] assert.equal(D.taille, 79 * D.N + 18284 + 176); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « D.champs.at(-2).numero, 55 »
  // refondu à la troisième réunion (décision 199 (b), cahier du J3, § 0.81 : `passages`, 59, suit le champ 56) ; forme d'avant : « assert.equal(D.champs.at(-2).numero, 55); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; à la décision 218 (lot T2b-10), 57 après eux : la place se lit depuis le champ 54, non depuis la fin (forme d'avant : « D.champs.at(-4).numero, 55 »)
  assert.equal(D.champs[D.champs.findIndex(c => c.numero === 54) + 1].numero, 55); assert.equal(P.decalage, D.parties.coups.decalage + 36); assert.equal(D.parties.cheminsPoussee.decalage, 79 * D.N + 18284 + 176);
  assert.deepEqual([CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CG_SCALPEL, CG_COEUR, CG_DELIE, CG_RENDUE, CG_LAMPE, CG_GENE, CG_AUTRE], [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43]);
});

test('194 (b) : à chaque pouls, le champ 55 est le livre du monde, terme par terme, dans deux parties de Premier contact, une du Détour, une de La lampe et une de Carmin, où un flocon n\'a que du phosphore', async () => {
  const vus = {};
  // (T2b-4, décision 199 d : la vue redescend quand une feuille se ferme, l'automate touche à d'autres pixels, et à la graine 3 de La lampe elle ne brûle plus rien ; forme d'avant : ['lampe', 3, 3800])
  for (const [quoi, graine, fin] of [['assaut', 3, 3000], ['trancher', 1, 4200], ['detour', 1, 3800], ['lampe', 8, 3800], ['carmin', 1, 1900]]) {
    const L = await deux(quoi, graine, fin); assert.ok(L.length >= 30, `${quoi} : ${L.length} pouls`);
    for (const { la, c, l } of L) {
      const ici = `${quoi} ${graine}, tic ${la.t}`, v = k => la.L[k] ?? 0; let somme = 0;
      for (let g = 0; g < CG_NB_FLOCONS; g++) { pres(c[CG_FLOCONS + g], v(`f${g}`), `${ici}, flocon ${g}`); somme += c[g]; if (c[g] > 0) vus[`${quoi} f${g}`] = 1; if ((la.fl[g]?.[1] ?? 0) - c[g] > 1) vus.partage = 1; }
      if (quoi === 'carmin' && la.fl[7][3] > 0) vus.phosphore = 1;   // (son huitième flocon ne porte que du phosphore : il ne nourrit pas de sucre)
      pres(somme, l[0], `${ici}, la somme des flocons est la ligne L0`);
      for (const [k, col, s] of [['mordu', CG_CEDE, -1], ['pris', CG_PRIS, 1], ['coupe', CG_COUPE, -1], ['coupeElle', CG_COUPE_ELLE, -1], ['scalpel', CG_SCALPEL, -1], ['lampe', CG_LAMPE, -1], ['gene', CG_GENE, -1], ['autre', CG_AUTRE, -1], ['coeur', CG_COEUR, -1]]) { pres(s * c[col], v(k), `${ici}, ${k}`); if (c[col] > 0.5) vus[k] = 1; }
      pres(-c[CG_ISOLEE], v('isolee') + v('abattue'), `${ici}, isolée`);
      // (le livre partage la perte entre les cellules par leur poids : un morceau coupé y est à un dixième de S près)
      pres(-c[CG_DELIE], v('delie'), `${ici}, délié`, 0.1 + 0.05 * Math.abs(v('delie'))); if (c[CG_DELIE] > 0.5) vus.delie = 1;
      pres(l[4] + l[5] - c[CG_DELIE] - c[CG_RENDUE] - c[CG_SCALPEL] - c[CG_LAMPE] - c[CG_GENE] - c[CG_AUTRE] - c[CG_COEUR], -(v('maigre')), `${ici}, ce qui reste des lignes L4 et L5 est la maigreur`, 0.1 + 0.05 * Math.abs(v('maigre')));
      pres(l[7], c[CG_COUPE] + c[CG_COUPE_ELLE] + c[CG_ISOLEE] + c[CG_CEDE] / 2, `${ici}, la ligne L7`);
    }
  }
  for (const k of ['partage', 'mordu', 'pris', 'coupeElle', 'scalpel', 'lampe', 'delie', 'phosphore']) assert.ok(vus[k], `aucun pouls avec ${k} : l'essai ne le voit pas`);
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

test('194 (b) : un pas ordonné du cœur se compte à part, 2 S ; un cœur mené par son joueur (graine 12 de T2b-2)', async () => {
  // (refait au lot T2b-2, décision 253 (a) ; forme d'avant : t31-coeur-merci-g9.json)
  // (refait au lot T3-1, décision 230 (b) ; forme d'avant : t2b9-coeur-merci-g6.json)
  // (refait à la troisième réunion, décision 199 (b) : l'Appel va droit, la partie n'est plus la même ; forme d'avant : t2b1a-coeur-merci-g13.json, que T2b-1c remplace)
  // (refait à la réunion de T2b, décisions 191 a et 195 e ; forme d'avant : s1-2f-coeur-merci-g10.json, que T2b-1a remplace)
  const { readFileSync } = await import('node:fs'), d = JSON.parse(readFileSync(new URL('./donnees/t2b2-coeur-merci-g12.json', import.meta.url), 'utf8'));
  const P = creerPartie(lireLieu('contact'), { graine: d.graine, journal: d.journal }), l = creerLivre(), lecteur = F.creerLecteur(); let vu = 0, n = 0;
  while (n < 3600 && avancerPartie(P, 1) !== 0) {
    n++; l.tic(P); const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    if (v.tic % 60 === 59) { const la = l.pouls.at(-1); assert.equal(la.t, v.tic); pres(-v.comptes[CG_COEUR], la.L.coeur ?? 0, `tic ${v.tic}`); vu += v.comptes[CG_COEUR]; }
    rendreTrame(P, t.buffer);
  }
  assert.ok(vu >= 2, `${vu} S de pas`);
});

test('194 (b) : ce qui n\'est ni la faim ni une blessure se compte à part : une carte exprimée, 80 S ; le sel, au champ 46 ; le Trésor d\'un cœur mort, ce qui reste de la ligne L7', () => {
  const jouer = (P, n, pouls) => { const l = creerLivre(), lecteur = F.creerLecteur(); for (let k = 0; k < n; k++) { avancerPartie(P, 1, { auDela: true }); l.tic(P); const t = prendreTrame(P); if (t === null) continue; const v = lecteur.lire(t.buffer); if (v.tic % 60 === 59 && v.tic > 59) pouls(v.comptes, v.lignes, l.pouls.at(-1).L, v); rendreTrame(P, t.buffer); } };
  let prix = 0;
  jouer(creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 0, allele: 3 } }, { graine: 7 }), 5400, (c, l, L, v) => { pres(-c[CG_GENE], L.gene ?? 0, `tic ${v.tic}, la carte`); prix += c[CG_GENE]; pres(l[4] + l[5] - c[CG_DELIE] - c[CG_GENE], -(L.maigre ?? 0), `tic ${v.tic}, la maigreur`, 0.1 + 0.05 * Math.abs(L.maigre ?? 0)); });
  assert.equal(prix, 80);
  // le sel, sous le cœur du couloir de la sortie : le champ 46, déjà là, en dit le prix ; la maigreur n'est que le reste
  const S = creerPartie(lieuCouloir(), { graine: 1 }), m = mondeDe(S); let sel = 0; for (let y = 46; y <= 58; y++) for (let x = 46; x <= 58; x++) m.sel[y * m.L + x] |= 1;
  jouer(S, 900, (c, l, L, v) => { pres(-v.autodigestion[0], L.sel ?? 0, `tic ${v.tic}, le sel`); sel += v.autodigestion[0]; pres(l[4] + l[5] - c[CG_DELIE] - c[CG_AUTRE] - v.autodigestion[0], -(L.maigre ?? 0), `tic ${v.tic}, la maigreur`, 0.1 + 0.05 * Math.abs(L.maigre ?? 0)); });
  assert.ok(sel > 1, `${sel} S de sel`);
  // un second cœur meurt avec 9 S : ils tombent au sol, dans la ligne L7, et aucune blessure ne les explique
  const C = creerPartie(lireLieu('contact'), { graine: 2 }), n = mondeDe(C), org = n.organismes[1]; avancerPartie(C, 640); { const t = prendreTrame(C); if (t) rendreTrame(C, t.buffer); }
  const H = nouveauCoeur(n.K, org.liste[3], 660, 1); H.tresor[0] = 9; org.etat.coeurs.push(H); tuerCoeur(n, org, 1); let mort = 0;
  jouer(C, 120, (c, l) => { mort += l[7] - c[CG_CEDE] / 2 - c[CG_COUPE] - c[CG_COUPE_ELLE] - c[CG_ISOLEE]; }); pres(mort, 9, 'le Trésor tombé');
});

test('194 (b) : ce que brûle une carte n\'est pas de la maigreur : le Trésor gonflé, le cœur du Quorum, le second prix de l\'Éclaireuse', () => {
  // (à deux nutriments, comme au Dédale : le phosphore qui brûle avec n'est pas du sucre)
  const corps = (o = {}) => { const m = creerMonde({ largeur: 44, hauteur: 14, graine: 4, nutriments: 2 }); installerRegles(m, o); const org = creerCorps(m, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }); return { m, org, L: m.L }; };
  const poser = ({ m, org, L }, x0, x1) => { for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) { const i = y * L + x; naitre(m, org, i, 1); m.phi[0][i] = 1; m.provision[0][i] = org.P.capaciteReserve[0]; } };
  const part = ({ org }, f) => { const c = org.etatJ2.comptes, p = org.etat.cumul.pertes[0], phosphore = org.etat.cumul.pertes[1], a = c[CG_AUTRE], autres = c.reduce((s, x) => s + x, 0) - a; f(); assert.equal(c.reduce((s, x) => s + x, 0) - c[CG_AUTRE], autres, 'aucune autre colonne ne bouge'); assert.ok(org.etat.cumul.pertes[1] > phosphore, 'du phosphore a brûlé aussi'); return [org.etat.cumul.pertes[0] - p, c[CG_AUTRE] - a]; };
  // 2 % du Trésor, à chaque pouls
  const T = corps({ structures: false }); poser(T, 3, 9); placerCoeur(T.m, T.org, 6 * T.L + 6); T.org.greffes[0] = 2; T.org.etat.coeurs[0].tresor[0] = 50; T.org.etat.coeurs[0].tresor[1] = 30; T.m.tic = 59;
  const [t, tc] = part(T, () => brulerTresorsGonfles(T.m)); assert.equal(t, 1); assert.equal(tc, 1);
  // le Trésor d'un cœur né du Quorum, quand il fond
  const Q = corps(); Q.org.genome[L_CONDUCTION] = 3; for (let y = 0; y < Q.m.H; y++) Q.m.mur[y * Q.L + 15] = 1;
  for (const x of [6, 24]) poserGisement(Q.m, { k: 0, x, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 }); poser(Q, 3, 9); poser(Q, 20, 25); placerCoeur(Q.m, Q.org, 6 * Q.L + 6); while (Q.m.tic < 490) avancer(Q.m);
  assert.equal(Q.org.etat.coeurs.length, 2); const sien = Q.org.etat.coeurs[1].tresor[0]; assert.ok(sien > 0); Q.org.etat.coeurs[1].tresor[1] = 5; for (let x = 10; x <= 19; x++) { const i = 6 * Q.L + x; Q.m.mur[i] = 0; if (Q.m.proprio[i] === 0) naitre(Q.m, Q.org, i, 1); } composerCorps(Q.m);
  const [q, qc] = part(Q, () => coeursProvisoires(Q.m)); assert.equal(Q.org.etat.coeurs.length, 1); pres(q, sien, 'Quorum'); pres(qc, q, 'Quorum, compté', 1e-9);
  // une cellule née d'une exploratrice coûte deux fois son prix à l'Éclaireuse
  const E = corps({ structures: false }), i = 4 * E.L + 5; naitre(E.m, E.org, i - 1, 1); naitre(E.m, E.org, i, 1); placerCoeur(E.m, E.org, i - 1); const j = Array.from(SAUVAGE); j[PC.coutExploration] = 2; E.org.etatJ2.parametresExprimes = [j]; E.org.etatJ2.onde = { depart: -1, rayon: 0 }; appliquerJeu(E.org.P, j, E.org.etat.entretien1, E.org.etat.curiosite);
  const un = E.org.P.composition[0] * E.org.P.mNeuve; E.m.front[i] = 1; E.m.bdir[i] = 0; E.m.dirige[i] = 0; E.org.P.composition[1] = 0.4; for (const k of [0, 1]) E.m.chantier[k][i] = 2.5 * E.org.P.composition[k] * E.org.P.mNeuve; const [e, ec] = part(E, () => bourgeonner(E.m)); pres(e, un, 'le second prix', 1e-9); pres(ec, e, 'compté', 1e-9);
});

test('194 (b) : une cellule rendue qui meurt se compte avec sa branche', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 2 }), m = mondeDe(P), org = m.organismes[1], c = org.etatJ2.comptes; avancerPartie(P, 300);
  const i = [...org.liste.subarray(0, org.n)].find(x => m.voisin.filter(d => m.proprio[x + d] === 1).length >= 3 && org.etat.coeurs[0].cellule !== x);
  for (const [rendue, delie, col, autre] of [[1, -1, CG_RENDUE, CG_DELIE], [1, 5, CG_RENDUE, CG_DELIE], [0, 5, CG_DELIE, CG_RENDUE], [0, -1, null, CG_DELIE]]) {
    m.rendue[i] = rendue; m.tDelie[i] = delie; const p = org.etat.cumul.pertes[0], a = col === null ? 0 : c[col], b = c[autre]; leguer(m, org, i, 1); const brule = org.etat.cumul.pertes[0] - p; assert.ok(brule > 0.05, `${brule} S brûlés`);
    if (col !== null) pres(c[col] - a, brule, `rendue ${rendue}, déliée ${delie}`, 1e-9); assert.equal(c[autre], b);
  }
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
