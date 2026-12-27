// Décision 172 (c), point 1 : la prévision ne compte que ce que l'acte change. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md) a renoncé
// à trois coupes et à une Morsure parce que l'aperçu lui annonçait des morts « à toi » qui n'en venaient pas : elles meurent sans l'acte aussi.
// Ses deux parties se rejouent ici ordre par ordre ; à chacune de ses treize coupes, l'aperçu est comparé à la règle, jouée un pouls avec la
// coupe et un pouls sans elle, les rivales décidant comme en jeu.
// Mutations qui doivent faire échouer un essai : le témoin ne joue pas ; ses morts, ses chutes, ses termes ou son Humeur ne sont pas ôtés ; le
// témoin reçoit l'acte ; l'acte ne repart pas de la partie ; le témoin mal compté dans la progression ; il joue plus d'un tic par appel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { A_LA_DEMANDE, avancer, soumettre } from '../src/logique/monde.js';
import { TYPE_MORSURE } from '../src/logique/intention.js';
import { avancerPartie, copierDans, creerJumelle, empreintePartie, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecrireFantome, lancerFantome, annulerFantome, avancerFantome, resultatFantome, FANTOME } from '../src/jeu/fantome.js';
import { creerLecteur, AF_MEURENT } from '../src/interface/lecteur-trame.js';
import { texteFantome } from '../src/interface/hud.js';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { duel, coupeTravers, termesS, finir } from './aides/duel.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

// un pouls joué par la règle dans une copie de la partie, rivales comprises, avec la commande ou sans
function jouer(P, J, commande) {
  copierDans(J, P);
  if (commande !== null) soumettre(J.monde, { ...commande, org: 1 });
  for (let t = 0; t < FANTOME.tics; t++) { avancer(J.monde); J.monde.evenements.length = 0; }
  return J.monde;
}
const changes = (avant, org, avec, sans) => { const l = []; for (let i = 0; i < avant.length; i++) if (avant[i] === org && avec.proprio[i] !== org && sans.proprio[i] === org) l.push(i); return l; };

test('172-2 : ses treize coupes, graines 21 et 22 — les cellules « à toi » de l\'aperçu sont celles que la coupe tue, pas celles qui meurent sans elle', () => {
  const vus = []; let aveugles = 0, seules = 0;
  for (const graine of [21, 22]) {
    let A = null, B = null, lecteur = creerLecteur();
    rejouerNeuf(graine, { joueur: 'e', fin: graine === 21 ? 3932 : 2922, avant(c, m, P) {
      if (c.type !== 'couper') return;
      if (A === null) { A = creerJumelle(P); B = creerJumelle(P); }
      const avant = Uint8Array.from(m.proprio), avec = jouer(P, A, c), sans = jouer(P, B, null);
      const F = lancerFantome(P, c, { mode: 'complet' }); finir(F); const R = resultatFantome(F);
      const toi = R.morts.filter(i => avant[i] === 1), mesure = changes(avant, 1, avec, sans);
      assert.ok(Math.abs(toi.length - mesure.length) <= 1, `graine ${graine}, tic ${m.tic} : l'aperçu dit ${toi.length} à toi, la coupe en tue ${mesure.length}`);
      const elle = R.morts.filter(i => avant[i] === 2), sienne = changes(avant, 2, avec, sans);
      assert.ok(Math.abs(elle.length - sienne.length) <= 1, `graine ${graine}, tic ${m.tic} : l'aperçu dit ${elle.length} à Azur, la coupe en tue ${sienne.length}`);
      for (let i = 0; i < avant.length; i++) if (avant[i] === 1 && sans.proprio[i] !== 1) aveugles++;
      // (P5 de mutations-s2e) l'Humeur d'Azur tombe aussi sans la coupe, tant qu'une de ses Morsures la mord : ce n'est pas la coupe
      const h = w => w.organismes[2].humeur[0]; assert.equal(R.humeur, h(avec) - h(sans), `graine ${graine}, tic ${m.tic} : l'Humeur`); if (h(sans) !== h(m)) seules++;
      // ce que la trame porte et ce que l'écran en dit
      ecrireFantome(P, F); const t = prendreTrame(P), v = lecteur.lire(t.buffer);
      assert.equal(v.additionFantome[AF_MEURENT], R.morts.length);
      const C = R.change; [C.revenu, C.entretien, C.pertes, C.echanges, C.surplus].forEach((x, k) => assert.ok(Math.abs(v.additionFantome[k] - x) < 1e-3, `graine ${graine}, tic ${m.tic}, terme ${k} : la trame porte ${v.additionFantome[k]}, la coupe change ${x}`));
      // (refondu, décision 194 f : « en sauve 3 à toi » dit celles que la coupe garde en vie ; seules les mortes sont en cause ici. Forme d'avant : /à toi/, partout)
      if (toi.length === 0) assert.doesNotMatch(texteFantome(v, c), /meurent : \d+ à toi/, `graine ${graine}, tic ${m.tic}`);
      rendreTrame(P, t.buffer); annulerFantome(F); vus.push(m.tic - 1);
    } });
  }
  assert.deepEqual(vus, [1870, 2140, 2620, 2800, 3510, 3930, 1160, 1320, 1760, 2160, 2310, 2770, 2920]);
  assert.ok(aveugles >= 20, `sans la coupe, ${aveugles} cellules à lui meurent quand même dans ces treize pouls : l'aperçu les lui comptait`);
  assert.ok(seules >= 3, `l'Humeur d'Azur bouge sans la coupe à ${seules} de ces treize pouls`);
});

test('172 (c) 1 : une coupe dans ton corps — morts, chutes, termes et Humeur sont ceux du pouls avec elle, moins ceux du même pouls sans elle', () => {
  for (const [t, graine] of [[1200, 1], [1500, 2], [1800, 1]]) {
    const P = duel(t, graine), m = mondeDe(P), c = coupeTravers(P), N = m.N, avant = Uint8Array.from(m.proprio), delie = Int32Array.from(m.tDelie), revele = Uint8Array.from(m.organismes[1].revele), t0 = termesS(m);
    const S = lancerFantome(P, null, { mode: 'complet' }); finir(S);
    const W = S.jumelle.monde, sans = { proprio: Uint8Array.from(W.proprio), tDelie: Int32Array.from(W.tDelie), t: termesS(W), h: W.organismes[2].humeur[0] }, seul = resultatFantome(S); annulerFantome(S);
    const F = lancerFantome(P, c, { mode: 'complet' }); finir(F);
    const A = F.jumelle.monde, R = resultatFantome(F), t1 = termesS(A), vu = i => avant[i] === 1 || (avant[i] !== 0 && revele[i] === 1);
    const morts = [], brut = [];
    for (let i = 0; i < N; i++) if (vu(i) && A.proprio[i] !== avant[i]) { brut.push(i); if (sans.proprio[i] === avant[i]) morts.push(i); }
    assert.deepEqual(R.morts, morts, `tic ${t} : les morts que la coupe fait`);
    assert.ok(morts.length > 0);
    const tombe = (w, i) => w.proprio[i] === avant[i] && w.tDelie[i] >= 0;
    for (const i of R.chutes) assert.ok(!(tombe(sans, i) && delie[i] < 0) && sans.proprio[i] === avant[i], `la cellule ${i} tombait déjà sans la coupe`);
    const noms = ['revenu', 'entretien', 'pertes', 'echanges'];
    noms.forEach((k, a) => {
      assert.ok(Math.abs(R.addition[k] - (t1[a] - t0[a])) <= 1e-9, `${k} : le pouls entier`);
      assert.ok(Math.abs(R.change[k] - (t1[a] - sans.t[a])) <= 1e-9, `${k} : ce que la coupe change, ${R.change[k]} pour ${t1[a] - sans.t[a]}`);
    });
    assert.ok(Math.abs(R.change.surplus - noms.reduce((s, k) => s + R.change[k], 0)) <= 1e-9);
    assert.equal(R.humeur, A.organismes[2].humeur[0] - sans.h, 'l\'Humeur');
    // sans acte, il n'y a rien à ôter : l'aperçu d'aucune commande reste le pouls lui-même
    assert.deepEqual(seul.change, seul.addition);
    annulerFantome(F);
  }
});

// (Décision 187 b, M13 de la seconde contre-épreuve) ce que le joueur ne voit pas, l'aperçu ne le compte ni ne le montre : il dirait où est le corps d'Azur dans le noir
test('187 (b), M13 : l\'aperçu ne compte que les cellules d\'Azur que le joueur voit ; les mêmes, dans le noir, ne sont ni dans son compte ni sur la carte', () => {
  let vues = 0;
  rejouerNeuf(22, { joueur: 'e', fin: 1762, avant(c, m, P) {
    if (c.type !== 'couper' || m.tic !== 1761) return;
    // (décision 224 a : la Lame s'arrête à la portée ; ce trait-là, tout entier chez le joueur, coupe d'un bout à l'autre. Forme d'avant : le trait seul)
    for (let n = 80, k = 0; k <= n; k++) m.territoire[Math.round(c.y0 + (c.y1 - c.y0) * k / n) * m.L + Math.round(c.x0 + (c.x1 - c.x0) * k / n)] = 1;
    const revele = m.organismes[1].revele, apercu = () => { const F = lancerFantome(P, c, { mode: 'complet' }); finir(F); const R = resultatFantome(F); ecrireFantome(P, F); const t = prendreTrame(P), v = creerLecteur().lire(t.buffer), dit = { ...R, n: v.additionFantome[AF_MEURENT], marques: [...v.fantome].flatMap((b, i) => (b & 1 ? [i] : [])) }; rendreTrame(P, t.buffer); annulerFantome(F); return dit; };
    const clair = apercu(), siennes = clair.morts.filter(i => m.proprio[i] === 2), noir = siennes.slice(0, siennes.length >> 1); vues = siennes.length;
    for (const i of noir) revele[i] = 0;
    const sombre = apercu(), reste = clair.morts.filter(i => !noir.includes(i));
    assert.deepEqual(sombre.morts, reste); assert.equal(sombre.n, reste.length); assert.deepEqual(sombre.marques, reste);
    for (const i of noir) revele[i] = 1;
  } });
  assert.ok(vues >= 6, `${vues} cellules d'Azur meurent à cette coupe`);
});

test('172 (c) 1 : une Morsure ajoutée à une autre — le S annoncé à 15 s est ce que celle-ci prend, pas ce que l\'autre aurait pris sans elle', () => {
  let A = null, B = null, vues = 0, parts = 0;
  // comme l'aperçu : les rivales n'y décident rien de neuf
  const jumelle = P => { const J = creerJumelle(P); for (const e of J.monde.etapes) if (e.nom === 'rivales') { e.periode = A_LA_DEMANDE; e.phase = -1; } return J; };
  const prendre = (P, J, c) => { copierDans(J, P); const m = J.monde, p0 = m.organismes[1].etatJ2.evolution.morsure; if (c !== null) soumettre(m, { ...c, org: 1 }); for (let t = 0; t < FANTOME.prise; t++) { avancer(m); m.evenements.length = 0; } return m.organismes[1].etatJ2.evolution.morsure - p0; };
  // à ses coupes données pendant qu'une Morsure mord, une seconde Morsure : là où son corps touche Azur, au plus loin de la première
  rejouerNeuf(21, { joueur: 'e', fin: 3512, avant(ordre, m, P) {
    const L = m.L, I = m.organismes[1].etat.intentions.find(e => e.type === TYPE_MORSURE);
    if (ordre.type !== 'couper' || I === undefined || !m.organismes[1].etat.jetons.some(j => j.etat === 0)) return;
    const loin = i => Math.hypot(i % L - I.x, Math.floor(i / L) - I.y), l = [];
    for (let i = 0; i < m.N; i++) if (m.proprio[i] === 2 && m.voisin.some(d => m.proprio[i + d] === 1)) l.push(i);
    const i = l.sort((a, b) => loin(b) - loin(a))[0], c = { type: 'mordre', cible: 2, x: i % L, y: Math.floor(i / L) };
    if (A === null) { A = jumelle(P); B = jumelle(P); }
    const avec = prendre(P, A, c), sans = prendre(P, B, null), F = lancerFantome(P, c, { mode: 'complet' });
    assert.equal(F.refus, 0); finir(F); for (let k = 0; k < 1000 && F.suite; k++) avancerFantome(F, 1e9);
    assert.ok(Math.abs(F.prise - (avec - sans)) < 1e-6, `tic ${m.tic} : ${F.prise} S annoncés, ${avec} avec elle et ${sans} sans`);
    annulerFantome(F); vues++; if (sans > 0.3) parts++;
  } });
  assert.ok(vues >= 1 && parts >= 1, `${vues} Morsures ajoutées à une autre, dont ${parts} où l'autre prenait déjà`);
});

test('172 (c) 1 : le témoin tient le budget — un tic au plus par appel de budget nul, le progrès compte les deux pouls, la partie n\'a pas bougé', () => {
  const P = duel(1200), e0 = empreintePartie(P), c = coupeTravers(P), F = lancerFantome(P, c, { mode: 'complet' });
  let appels = 0, r = { fini: false, progression: 0 };
  while (!r.fini && appels < 1000) {
    const s = avancerFantome(F, 0); appels++;
    assert.ok(s.progression > r.progression, 'le progrès avance à chaque appel');
    assert.ok(Math.abs(s.progression - appels / (2 * FANTOME.tics)) < 1e-9, `appel ${appels} : ${s.progression}`); r = s;
  }
  assert.equal(appels, 2 * FANTOME.tics, 'deux pouls : le témoin, puis l\'acte');
  assert.equal(empreintePartie(P), e0);
  // le même aperçu, d'un seul coup ou tic par tic
  const tic = JSON.stringify(resultatFantome(F)); annulerFantome(F);
  const G = lancerFantome(P, c, { mode: 'complet' }); finir(G); assert.equal(JSON.stringify(resultatFantome(G)), tic);
  annulerFantome(G); avancerPartie(P, 1, { auDela: true });
});

test('172 (c) 1 : l\'image qui recopierait la partie pour jouer l\'acte garde le temps de cette copie dans son budget, sinon elle attend l\'image suivante', () => {
  const P = duel(1200), c = coupeTravers(P), F = lancerFantome(P, c, { mode: 'complet' }), vraie = performance.now, arrets = [];
  // une horloge d'essai : un dixième de ms par lecture ; la copie du témoin, entre la troisième et la quatrième, coûte 30 ms
  let heure = 0, lectures = 0;
  Object.defineProperty(performance, 'now', { configurable: true, writable: true, value: () => { lectures++; heure += lectures === 4 ? 30 : 0.1; return heure; } });
  try { for (let k = 0, r = { fini: false }; !r.fini && k < 1000; k++) { r = avancerFantome(F, 25); arrets.push(Math.round(r.progression * 2 * FANTOME.tics)); } }
  finally { Object.defineProperty(performance, 'now', { configurable: true, writable: true, value: vraie }); }
  assert.ok(arrets.includes(FANTOME.tics - 1), `arrêts : ${arrets}`); assert.equal(arrets.at(-1), 2 * FANTOME.tics); assert.ok(arrets.length < 20, `${arrets.length} images`);
  annulerFantome(F);
});

// (refondu à la décision 181 (c), cahier du J3, § 0.63 : les dépenses en mots ; formes d'avant : « effet : Revenu + 3 · Entretien + 1 » et « effet : Pertes − 2 »)
// (décision 236 b : l'aperçu dit d'abord qui est coupé ; forme d'avant : « Trancher · effet : … »)
test('172 (c) 1 : les mots de l\'aperçu — « effet », puis les seuls termes que l\'acte change ; rien ne change, il le dit ; les morts, l\'Humeur et l\'Appel ensuite', () => {
  const P = duel(1200, 1), c = coupeTravers(P), F = lancerFantome(P, c, { mode: 'complet' }); finir(F); ecrireFantome(P, F);
  const t = prendreTrame(P), v = creerLecteur().lire(t.buffer), net = x => x.replaceAll('\u00a0', ' ');
  const dit = (termes, morts = 0) => { v.additionFantome.fill(0); termes.forEach((x, k) => { v.additionFantome[k] = x; }); v.additionFantome[AF_MEURENT] = morts; if (morts === 0) v.fantome.fill(0); return net(texteFantome(v, c)); };
  assert.equal(dit([3.4, 0.6, 0, 0], 0), 'Tu te coupes · effet : Revenu + 3 · Entretien : 1 S de moins');
  assert.equal(dit([0, 0, -2, 0.4], 0), 'Tu te coupes · Pertes : 2 S de plus');
  assert.equal(dit([0.3, -0.4, 0, 0], 0), 'Tu te coupes · effet : ton sucre ne change pas');
  assert.equal(dit([-4, 0, 0, 1], 0), 'Tu te coupes · effet : Revenu − 4 · Échanges + 1');
  for (const x of [dit([3.4, 0.6, 0, 0]), dit([0, 0, 0, 0])]) assert.deepEqual(relever(x), [], decrireManques(x, relever(x)));
  rendreTrame(P, t.buffer); annulerFantome(F);
});
