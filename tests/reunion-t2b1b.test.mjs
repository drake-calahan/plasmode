// La réunion de T2b-1b et de T2b-3 (décisions 194, 201 et § 0.83 du cahier du J3) : un bras que tu rétractes, vu par le gain. T2b-3 nomme ce que le corps perd ; T2b-1b rentre
// un bras entier, par le bout. Une cellule qui part parce que tu l'as rétractée n'a qu'une cause, et c'est ton ordre : ni la faim, ni une rupture, ni une cellule « sauvée ».
// - le livre : ce que la fonte brûle va à la colonne de la branche rétractée, une fois, quel que soit le rang de la cellule (rendre.js écrit le rang dans `rendue`) ;
// - la rangée du gain : « Ton corps maigrit : − 20 cellules », trois pouls après un [Rétracter] de vingt-six cellules (Le détour, graine 31, vu dans la partie rejouée) ;
// - la feuille : « cellules qui maigrissent : 3 S, vers le bas à gauche », quand c'était le bras qui fondait là ;
// - l'aperçu : une cellule du bras qui attend son tour ne meurt plus à ce pouls ; elle n'est pas « sauvée » pour autant.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
// (décision 204 a, 26/12 : l'écran dit « bras » ; forme d'avant : « Ta branche se rétracte », « Branche rétractée »)
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome, resultatFantome } from '../src/jeu/fantome.js';
import { creerLecteur, CG_RENDUE, FANTOME_SAUVEE } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { brancheMorte } from '../src/interface/branche.js';
import { lireLieu } from './aides/s1.mjs';
import { corpsSur, jouer, net, pouls } from './aides/gain-194.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
// (refondu, décision 199 (b) : le sixième et le septième joueur ont joué avant que l'Appel aille droit ; leurs parties se rejouent sans `appelDroit`. Forme d'avant : `lireLieu(…)`, tel quel)
const leurLieu = nom => { const { appelDroit, ...l } = lireLieu(nom); assert.equal(appelDroit, 1); return l; };
/** La partie du sixième joueur au tic 4140, avant le [Rétracter] de son bras mort en (28, 61) ; `voir` donne au ressenti la trame du tic. */
function partie31() {
  const D = JSON.parse(readFileSync(new URL('./donnees/detour-31.json', import.meta.url), 'utf8')), P = creerPartie(leurLieu('detour'), { graine: 31, journal: D.journal.filter(o => o.tic < 4140).map(o => ({ tic: o.tic, commande: { ...o.commande, org: 1 } })) });
  const M = mondeDe(P), L = creerLecteur(), r = creerRessenti(), s = { P, M, r, v: null };
  s.avancer = () => { avancerPartie(P, 1); const E = evenements(P), t = prendreTrame(P); s.v = L.lire(t.buffer); r.trame(s.v); if (s.lire) s.lire(s.v); rendreTrame(P, t.buffer); return E; };
  while (M.tic < 3960) { avancerPartie(P, 1); evenements(P); } while (M.tic < 4140) s.avancer();
  return s;
}

test('réunion : un bras rétracté n\'a qu\'une cause — le livre la compte une fois, la rangée du gain et la feuille ne parlent pas de faim pour lui, et rien ne se rompt', () => {
  const s = partie31(), { P, M, r } = s, org = M.organismes[1], bras = brancheMorte(s.v, 28, 61), c0 = org.P.composition[0]; assert.equal(bras.length, 26);
  const tissu = bras.reduce((t, i) => t + c0 * M.m[i] + M.mtEcart[0][i], 0), dits = [], vus = []; let brule = 0, texte = '';
  s.lire = v => { const g = r.modele.gain, p = Math.floor((v.tic + 1) / 60); if (v.tic % 60 !== 59) return; brule += v.comptes[CG_RENDUE]; dits.push({ p, rendue: v.comptes[CG_RENDUE], texte: net(g.texte), feuille: g.feuille.pourquoi.map(net) }); };
  soumettreJoueur(P, { type: 'rendre', x: 28, y: 61 });
  for (let k = 0; k < 300; k++) for (const e of s.avancer()) if (e.org === 1 && (e.type === 'rupture' || e.type === 'delie')) vus.push(`${e.tic} ${e.type}`);
  assert.ok(bras.every(i => M.rendue[i] === 0), 'tout le bras est parti'); assert.deepEqual(vus, []); assert.deepEqual(r.modele.ruptures.filter(q => q.t0 >= 4140), []);
  assert.ok(Math.abs(brule - 0.2 * tissu) < 1e-3, `${brule} S comptés, ${0.2 * tissu} brûlés`);   // (la trame arrondit à 1e-7 près ; le rang du bout est 24)
  const pendant = dits.filter(d => d.rendue > 0); assert.ok(pendant.length >= 3, JSON.stringify(dits));
  for (const d of pendant) { texte = `${d.p} : ${d.texte} | ${d.feuille.join(' ; ')}`; assert.doesNotMatch(d.texte, /maigri/, texte); assert.ok(!d.feuille.some(t => /maigrissent.*vers/.test(t)), texte); }
  assert.ok(pendant.some(d => d.texte === 'Ton bras se rétracte'), JSON.stringify(pendant)); assert.ok(pendant.some(d => d.feuille.some(t => /bras rétracté : \d+ S/.test(t))));
});

test('réunion : la rangée du gain dit la branche qui se rétracte, sans nombre, tant que sa fonte se compte ; sans elle, le corps maigrit comme avant ; un corps qui grandit ou puise le dit encore', () => {
  const n = k => corpsSur([], k), faim = { flocons: { 0: 0 } }, dit = (o, q = {}) => jouer([pouls(q), pouls(o)]).at(-1);
  assert.equal(dit({ ...faim, corps: n(20), rendue: 2 }, faim).texte, 'Ton bras se rétracte'); conforme('Ton bras se rétracte');
  assert.equal(dit({ ...faim, corps: n(20) }, faim).texte, 'Ton corps maigrit : − 20 cellules'); assert.equal(dit({ ...faim, m: 0.9, rendue: 1 }, faim).texte, 'Ton bras se rétracte');
  assert.equal(dit({ corps: n(44), rendue: 1 }).texte, 'Ton corps grandit : + 4 cellules'); assert.equal(dit({ ...faim, rendue: 1 }, { ...faim, rendue: 1 }).texte, 'Ton corps puise dans son sucre');
  // sous une chute, la feuille le dit aussi : c'est dans son sens
  const d = jouer([pouls(), pouls(), pouls({ rendue: 12, corps: n(20) })]).at(-1);
  assert.equal(d.texte, 'Bras rétracté : − 12 S'); assert.ok(d.vu.includes('Ton bras se rétracte.'), JSON.stringify(d.vu)); assert.ok(!d.vu.some(t => /maigri/.test(t)));
});

test('réunion : pendant qu\'une branche se rétracte, l\'écran ne dit pas où des cellules maigrissent : il ne sait pas lesquelles fondent par ton ordre ; sans elle, il le dit', () => {
  // le tissu fond en bas à gauche : la faim, ou la branche ; la trame ne le dit pas
  const corps = corpsSur([3, 2]), mince = (x, y) => (y > 60 ? 0.5 : 1), P = o => [pouls({ corps, maigre: 1 }), pouls({ corps, maigre: 1 }), pouls({ corps, maigre: 9, m: mince, ...o })];
  const sans = jouer(P({})).at(-1), avec = jouer(P({ rendue: 2 })).at(-1), ligne = d => d.pourquoi.find(t => t.includes('maigrissent'));
  assert.equal(ligne(sans), '· cellules qui maigrissent : 9 S, vers le bas'); assert.equal(ligne(avec), '· cellules qui maigrissent : 9 S');
  assert.match(sans.vu[0], /surtout vers le bas/); assert.equal(avec.texte, 'Des cellules maigrissent : − 8 S'); assert.doesNotMatch(avec.vu.join(' '), /vers/);
});

test('réunion : à l\'aperçu de [Rétracter], aucune cellule du bras n\'est « sauvée », même celle qui serait morte à ce pouls et qui attend maintenant son tour', () => {
  const s = partie31(), { P, M } = s, org = M.organismes[1], bras = brancheMorte(s.v, 28, 61), B = new Set(bras);
  // une cellule du bras près de la fourche, si mince qu'elle meurt à ce pouls sans l'ordre ; avec lui, elle attend celles du bout
  const voisines = [...M.voisin.slice(0, 8)], fourche = bras.filter(i => voisines.some(d => M.proprio[i + d] === 1 && !B.has(i + d))), i = fourche.find(j => voisines.filter(d => B.has(j + d)).length >= 1);
  assert.ok(i !== undefined); M.m[i] = org.P.mMort * 1.02;
  const F = lancerFantome(P, { type: 'rendre', x: 28, y: 61 }, { mode: 'complet' }); while (!F.fini) avancerFantome(F, 60);
  assert.ok(resultatFantome(F).sauvees.includes(i), 'le pouls sans l\'ordre la tuait'); ecrireFantome(P, F); const t = prendreTrame(P), v = creerLecteur().lire(t.buffer);
  assert.deepEqual(bras.filter(j => (v.fantome[j] & FANTOME_SAUVEE) !== 0), []); assert.ok(bras.every(j => (v.fantome[j] & 2) !== 0)); rendreTrame(P, t.buffer);
});

test('réunion : le second cœur fond dans un cœur plein, son sucre brûle : le gain le compte, et aucune phrase ne dit qu\'il l\'a rendu ; à sa naissance, la phrase ne le promet pas non plus', () => {
  // Premier contact, graine 42 (le septième joueur) : Azur détache une part, un second cœur y naît au tic 1819 ; le joueur touche la croix et relie au tic 2670, son premier cœur plein. Vu sur la
  // vraie page : « Second cœur fondu : − 15 S » et, dessous, « ton second cœur a rendu son sucre au premier »
  // (refondu, lot T2b-9, décision 215 d : une coupe d'Azur a une porteuse et se paie, la partie change dès sa première coupe. Forme d'avant : coupe au tic 2012, relier (62, 58) à (58, 58) au
  // tic 2105, plus de 14 S dans le second cœur)
  const D = JSON.parse(readFileSync(new URL('./donnees/neuf-g-contact-42.json', import.meta.url), 'utf8')), relier = { type: 'appeler', ordre: 'relier', x: 65, y: 57, x2: 70, y2: 62, org: 1 };
  const P = creerPartie(leurLieu('contact'), { graine: 42, journal: [...D.ordres.filter(o => o[0] < 2100).map(([tic, commande]) => ({ tic, commande: { ...commande, org: 1 } })), { tic: 2670, commande: relier }] });
  const M = mondeDe(P), L = creerLecteur(), r = creerRessenti(), dits = [], C = () => M.organismes[1].etat.coeurs; let avant = null, fonte = null, rangee = null;
  while (M.tic < 3080) {
    if (M.tic >= 1800) avant = C().map(c => c.tresor[0]);
    avancerPartie(P, 1); const E = evenements(P); if (M.tic < 1800) continue;
    const t = prendreTrame(P), v = L.lire(t.buffer); r.trame(v); for (const a of r.annonces()) if (/second cœur/i.test(a.texte)) dits.push(a.texte);
    if (E.some(e => e.type === 'coeurFondu' && e.org === 1)) fonte = { avant, apres: C()[0].tresor[0] };
    if (fonte !== null && rangee === null && v.tic % 60 === 59) rangee = net(r.modele.gain.texte);
    rendreTrame(P, t.buffer);
  }
  assert.ok(fonte !== null && fonte.avant.length === 2 && fonte.avant[1] > 11 && fonte.apres - fonte.avant[0] < 0.5, `rien n'est passé au premier : ${JSON.stringify(fonte)}`);
  assert.match(rangee, /^Second cœur fondu : − \d+ S$/);
  assert.equal(dits.length, 2, JSON.stringify(dits)); for (const t of dits) { assert.doesNotMatch(t, /rend(u|ra) son sucre/, t); conforme(t); assert.ok(t.length <= 131, `${t.length} signes`); }
  assert.match(dits[0], /ce que ton Trésor peut tenir/); assert.match(dits[1], /^Ton corps est recousu/);
});
