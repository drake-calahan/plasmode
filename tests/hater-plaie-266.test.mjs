// Décision 266 (d) du cahier du J3 (§ 0.148, lot T2b-22) : [Hâter] sur la fiche d'une plaie touchée. La plaie d'une coupe se voit, hachée, avec son compte (260 d, T2b-23) ; la toucher ouvre sa fiche dès qu'une
// de tes cellules la touche, au prix d'un Appel, 0,75 S par seconde (277 a). [Appel ici] y reste le premier (271) : c'est ce que ce toucher faisait. Ce que la fiche dit est ce que la règle fait.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b22.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSeance } from '../src/jeu/page.js';
import { avancerPartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import * as H from '../src/interface/hater.js';
import { cicatriser } from '../src/logique/coupe.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { echelleEcran } from '../src/interface/echelle.js';
import { banc, resume, appeler, TOUT, NU, FLOCON } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966, 'souris'], [823, 412, 'doigt'], [823, 707, 'doigt'], [390, 844, 'doigt']];
const donnees = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale'].map(n => [n, donnees(n)]));
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(net(t), m)); assert.ok(!/[—–]/.test(t), t); };

/** Une plaie de la trame `v` au rang `r` : son rond haché autour de (x, y), sa fin, et la case que tu touches (`touche`, un rang de cellule ; −1 : aucune). */
function blesser(v, [x, y], { r = 0, fin = v.tic + 181, touche = 1000 + r, tresor = 15, taux = 75 } = {}) {
  v.tauxHate[0] = taux; v.coeurs[F.CO_TRESOR] = tresor; v.coeurs[F.CO_PLAFOND] = 15; v.mercisCicatrices.set([x, y, 3, fin], (F.CI_PREMIERE + r) * F.MC_LARGEUR); v.plaiesTouchees[r] = touche;
  for (let b = y - 2; b <= y + 2; b++) for (let a = x - 2; a <= x + 2; a++) { const i = b * v.W + a; v.revele[i] = 1; if (v.proprio[i] === 0) v.porteeLame[i] |= F.PL_SOL_EN_PLAIE; }
  return v;
}
const modele = (b, l = 1400, h = 966) => modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera: b.camera, disposition: disposition(l, h, { j2: true, u1: true, portraitU1: false }), notions: TOUT });
/** La fiche ouverte : ses lignes, puis ses boutons, un grisé entre parenthèses. */
const fiche = (b, l, h) => { const f = modele(b, l, h).feuille; return f === null ? null : { genre: f.genre, dit: [...f.vu, ...f.pourquoi].map(net), boutons: f.decisions.map(d => (d.inactif ? `(${net(d.texte)})` : net(d.texte))) }; };

test('266 (d) : ce qu\'une plaie offre : sa case, son prix et son compte ; rien sur un sol sain, sur ta cellule, dans le noir, loin de ton corps, sans la donnée du lieu, ni quand elle se ferme d\'elle-même', () => {
  const b = banc(), v = blesser(b.vue, NU), [x, y] = NU, O = {}, lu = (u = x, w = y) => { const o = H.offrePlaie(v, u, w, O); return o === null ? null : [o.c, o.s, o.avant, o.apres, o.entier]; };
  assert.deepEqual(lu(), [1000, 14, 19, 0, true]); assert.deepEqual(lu(x + 2, y - 2), [1000, 14, 19, 0, true]); assert.equal(lu(x + 4), null, 'du sol sain');
  for (const [u, w] of [[-1, 3], [3, -1], [v.W, 3], [3, v.H]]) assert.equal(lu(u, w), null, 'hors de la maille');
  v.coeurs[F.CO_TRESOR] = 7.3; assert.deepEqual(lu(), [1000, 7, 19, 9, false], 'une part'); v.coeurs[F.CO_TRESOR] = 0.4; assert.deepEqual(lu(), [1000, 0, 19, 19, false]); v.coeurs[F.CO_TRESOR] = 15;
  const i = y * v.W + x; v.proprio[i] = 1; assert.equal(lu(), null, 'ta cellule'); v.proprio[i] = 0; v.revele[i] = 0; assert.equal(lu(), null, 'dans le noir'); v.revele[i] = 1;
  v.plaiesTouchees[0] = -1; assert.equal(lu(), null, 'loin de ton corps'); v.plaiesTouchees[0] = 0; assert.equal(lu()[0], 0, 'la première case de la maille en est une');
  // deux plaies l'une sur l'autre : la dernière à se fermer (plaies.js, rangPlaie)
  blesser(v, [x + 1, y], { r: 3, fin: v.tic + 361 }); assert.deepEqual(lu(), [1003, 15, 37, 16, false]); v.mercisCicatrices[(F.CI_PREMIERE + 3) * F.MC_LARGEUR] = F.VIDE;
  v.mercisCicatrices[F.CI_PREMIERE * F.MC_LARGEUR + 3] = v.tic + 1; assert.equal(lu(), null, 'elle se ferme au tic suivant'); v.mercisCicatrices[F.CI_PREMIERE * F.MC_LARGEUR + 3] = v.tic + 181;
  v.tauxHate[0] = 0; assert.equal(lu(), null, 'un autre lieu');
});

test('266 (d) : toucher le sol haché ouvre la fiche de la plaie, aux quatre tailles : son temps, ce que [Hâter] ôte et ce qu\'il prend ; [Appel ici] d\'abord, et rien ne part', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const b = banc({ largeur, hauteur, genre }), cas = `${largeur} × ${hauteur}`; blesser(b.vue, NU); b.clic(NU); assert.deepEqual([resume(b), b.soumis], ['feuille plaie', []], cas);
    const f = fiche(b, largeur, hauteur); assert.deepEqual(f, { genre: 'plaie', dit: ['Une plaie', 'Rien ne pousse ici avant 19 s, tes bras non plus.', 'Hâter : plaie fermée dans 19 s → 0 s.'], boutons: ['Appel ici', 'Hâter − 14 S'] }, cas); for (const t of [...f.dit, ...f.boutons]) conforme(t);
  }
});

test('266 (d) : le Trésor qui n\'en paie qu\'une part le dit ; vide, le bouton est grisé et la fiche dit pourquoi', () => {
  const b = banc(); blesser(b.vue, NU, { tresor: 7 }); b.clic(NU); let f = fiche(b); assert.deepEqual([f.dit[2], f.boutons[1]], ['Hâter : plaie fermée dans 19 s → 9 s.', 'Hâter − 7 S, tout ton Trésor']); f.dit.forEach(conforme); conforme(f.boutons[1]);
  b.vue.coeurs[F.CO_TRESOR] = 0; f = fiche(b); assert.deepEqual([f.dit.length, f.boutons[1]], [3, '(Hâter)']); assert.equal(f.dit[2], 'Hâter : trésor vide, il faut 1 S au moins pour hâter.'); conforme(f.dit[2]);
  assert.equal(b.ctl.bouton('haterIci'), false); assert.deepEqual(b.soumis, []); assert.equal(net(b.ligne()), 'Trésor vide : il faut 1 S au moins pour hâter.'); assert.equal(resume(b), 'feuille plaie', 'la fiche reste');
});

test('266 (d) : pressé, [Hâter] nomme la plaie par la case que tu touches, au prix que le bouton disait ; deux appuis de suite n\'en prennent qu\'un', () => {
  const b = banc(); blesser(b.vue, NU, { touche: 30 * b.vue.W + 43 }); b.clic(NU); assert.equal(b.ctl.bouton('haterIci'), true); assert.deepEqual(b.soumis, [{ type: 'hater', x: 43, y: 30, s: 14 }]);
  assert.equal(b.ctl.bouton('haterIci'), false); assert.equal(b.soumis.length, 1); assert.equal(fiche(b).boutons[1], '(Hâter − 14 S)', 'grisé : il est parti');
  const c = banc(); assert.equal(c.ctl.bouton('haterIci'), false, 'sans fiche'); c.clic([60, 40]); assert.equal(resume(c), 'feuille epingle'); blesser(c.vue, NU); assert.equal(c.ctl.bouton('haterIci'), false, 'la fiche d\'autre chose'); assert.deepEqual(c.soumis, []);
});

test('266 (d) : [Appel ici] y pose l\'Appel là où tu as touché ; Échap ferme la fiche', () => {
  const b = banc(); blesser(b.vue, NU); b.clic([NU[0] + 1, NU[1]]); assert.equal(b.ctl.bouton('appel'), true); assert.deepEqual(b.soumis, [appeler([NU[0] + 1, NU[1]], 'etendue')]); assert.equal(resume(b), 'repos');
  b.clic(NU); b.touche('Escape'); assert.equal(resume(b), 'repos');
});

test('266 (d) : ailleurs, le toucher fait ce qu\'il faisait : une plaie loin de ton corps, un lieu sans [Hâter], un flocon sur la plaie, un ordre armé', () => {
  const avant = banc(); avant.clic(NU); const appel = avant.soumis; assert.equal(appel.length, 1, 'témoin : sur le sol, l\'Appel part');
  for (const o of [{ touche: -1 }, { taux: 0 }]) { const b = banc(); blesser(b.vue, NU, o); b.clic(NU); assert.deepEqual([resume(b), b.soumis], ['repos', appel], JSON.stringify(o)); }
  const f = banc(), g = banc(); blesser(f.vue, FLOCON); for (const q of [f, g]) q.clic(FLOCON); assert.deepEqual([resume(f), f.soumis], [resume(g), g.soumis], 'le flocon passe avant');
  const r = banc(); blesser(r.vue, NU); r.ordre('route'); r.clic(NU); assert.equal(resume(r), 'route 1');
});

test('266 (d) : la fiche suit le temps ; la plaie fermée, ou quittée par ton corps, elle s\'en va', () => {
  for (const [quoi, change] of [['fermée', v => blesser(v, NU, { fin: v.tic })], ['quittée', v => blesser(v, NU, { fin: v.tic + 100, touche: -1 })]]) {
    const c = banc(), f = c.vue.tic + 181; blesser(c.vue, NU, { fin: f }); c.clic(NU); assert.equal(resume(c), 'feuille plaie');
    suivre(c, 40, v => blesser(v, NU, { fin: f })); assert.deepEqual([fiche(c).dit[1], fiche(c).boutons[1]], ['Rien ne pousse ici avant 15 s, tes bras non plus.', 'Hâter − 11 S'], quoi);
    suivre(c, 1, change); assert.equal(resume(c), 'repos', quoi);
  }
});
/** La trame d'après, `pas` tics plus loin, telle que `change` la laisse avant que le contrôle la lise. */
function suivre(b, pas, change, o = {}) { const lire = b.ctl.trame; b.ctl.trame = v => { change(v); return lire(v); }; b.trame(o, null, pas); b.ctl.trame = lire; return b; }

/** Une vraie séance de Premier contact, sans navigateur. */
function seance(tics = 60) {
  const S = creerSeance({ lieux: LIEUX, graine: 5001, lieu: 'contact' }), P = S.partie(), L = donnees('contact'), lecteur = F.creerLecteur(), b = { soumis: [], vue: null }; let prise = null;
  const lire = () => { const q = prendreTrame(P); if (q === null) return; if (prise !== null) rendreTrame(P, prise.buffer); prise = q; b.vue = lecteur.lire(q.buffer); };
  avancerPartie(P, tics); lire(); const camera = b.camera = creerCamera({ largeur: b.vue.W, hauteur: b.vue.H, j2: true }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: b.vue.W / 2, cy: b.vue.H / 2, rayon: 50 });
  const notions = [...L.notions, ...(L.aides ?? [])]; b.monde = mondeDe(P); b.tresor = () => Math.round(b.vue.coeurs[F.CO_TRESOR]);
  b.ctl = creerControle({ camera, notions, actes: L.actes, seuilPoussee: L.tresorMinJoueur, soumettre: c => { b.soumis.push(c); S.soumettre(c); }, juger: (c, sans) => S.juger(c, sans), retirer: c => S.retirer(c) }); b.ctl.trame(b.vue);
  b.jouer = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); lire(); b.ctl.trame(b.vue); } return b; };
  b.fiche = () => { const f = modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions, seuilPoussee: L.tresorMinJoueur }).feuille; return f === null ? null : { dit: [...f.vu, ...f.pourquoi].map(net), boutons: f.decisions.map(d => net(d.texte)) }; };
  let t = 1000; b.toucher = ([x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5); for (const [phase, dt] of [['bas', 40], ['haut', 40]]) { b.ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += dt; b.ctl.image(t, dt / 1000); } return b; };
  return b;
}

test('266 (d) : ce que la fiche dit est ce que la règle fait, dans une vraie partie : le nombre du Trésor, la plaie fermée, et la fiche qui s\'en va avec elle ; une part du prix, ce qui reste', () => {
  for (const tresor of [15, 6]) for (const tics of [361, 141]) {
    const [b, sans] = [0, 1].map(() => {
      const q = seance(), m = q.monde, W = m.L, libre = i => m.proprio[i] === 0; let c = -1;
      // une case libre contre ton corps : la coupe d'un trait y a tué ce qui y vivait
      for (let i = 0; i < m.proprio.length && c < 0; i++) if (libre(i) && m.proprio[i + 1] === 1 && libre(i - 1) && libre(i - W) && libre(i + W)) c = i;
      assert.ok(c >= 0); m.travail.coupees.set([c, c - 1, c - 2]); cicatriser(m, 3); const l = m.etatJ2.cicatrices.find(q => q.fin === m.tic + 360); l.fin = m.tic + tics; for (let i = 0; i < m.cicatrice.length; i++) if (m.cicatrice[i] > 0) m.cicatrice[i] = l.fin; q.ligne = l;
      m.organismes[1].etat.coeurs[0].tresor[0] = tresor; q.jouer(1); q.case = [c % W, (c - (c % W)) / W]; return q;
    });
    const cas = `${tresor} S, ${tics} tics`; b.toucher(b.case); const f = b.fiche(); assert.equal(f?.dit[0], 'Une plaie', cas); const s = Number(/− (\d+) S/.exec(f.boutons.at(-1))[1]), [, avant, apres] = /(\d+) s → (\d+) s/.exec(f.dit[2]).map(Number);
    assert.ok(avant > apres, cas); assert.equal(b.ctl.bouton('haterIci'), true, cas); b.jouer(1); sans.jouer(1); assert.equal(b.tresor(), Math.max(0, sans.tresor() - s), `${cas} : le nombre écrit`);
    if (apres === 0) { b.jouer(1); assert.equal(b.ctl.etat().feuille, null, `${cas} : la fiche s'en va`); assert.equal(b.ligne.fin > b.monde.tic, false, cas); } else assert.equal(Math.ceil((b.ligne.fin - b.vue.tic) / 10), apres, `${cas} : ce qui reste`);
  }
});

// ---------------------------------------------------------------- la croix d'un bras coupé, au milieu de sa plaie
const BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], ROMPU = [...goutte(52, 52), ...BAS, ...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], CROIX = [67, 58], W = 104;
/** Ton bras coupé à la croix (tests/couture-t2b1b.test.mjs) ; `plaie`, ce que la trame dit de sa plaie. */
function rompu(plaie, { largeur = 823, hauteur = 707, genre = 'souris' } = {}) {
  const monde = { structures: [], epingles: [], gisements: [] }, b = banc({ largeur, hauteur, genre, monde: { corps: ROMPU, ...monde } }), r = creerRessenti();
  const poser = (o = {}) => { suivre(b, 1, v => { if (plaie !== null) blesser(v, CROIX, plaie); }, { corps: ROMPU, ...monde, ...o }); r.trame(b.vue); b.ctl.etiquettes(null, { ressenti: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, echelle: echelleEcran(largeur, hauteur) }) }, null); };
  poser(); poser({ corps: [...ROMPU, ...segment(65, 58, 69, 58).filter(([x]) => x !== CROIX[0])], etrangers: [], evenements: [{ type: 'rupture', a1: 1, a2: CROIX[1] * W + CROIX[0], a3: 4 }] }); poser(); b.clic(CROIX); assert.equal(resume(b), 'feuille rupture'); return b;
}

test('266 (d) : la croix d\'un bras coupé, sur une plaie : sa fiche offre [Hâter] après [Relier] et [Appel ici], qui attendraient la plaie ; sans plaie à hâter, la fiche d\'avant', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const o = { largeur, hauteur, genre }, cas = `${largeur} × ${hauteur}`, avant = fiche(rompu(null, o), largeur, hauteur), b = rompu({ touche: 58 * W + 65 }, o), f = fiche(b, largeur, hauteur);
    assert.deepEqual(avant.boutons, ['Relier', 'Appel ici'], cas); assert.deepEqual(f.boutons, ['Relier', 'Appel ici', 'Hâter − 14 S'], cas); assert.deepEqual(f.dit, [...avant.dit, 'Hâter : plaie fermée dans 19 s → 0 s.'], cas);
    assert.equal(b.ctl.bouton('haterIci'), true); assert.deepEqual(b.soumis, [{ type: 'hater', x: 65, y: 58, s: 14 }]); assert.equal(resume(b), 'feuille rupture', 'la fiche reste : il y a encore à relier');
  }
  assert.deepEqual(fiche(rompu({ touche: -1 })).boutons, ['Relier', 'Appel ici']);
});

test('266 (d) : à l\'écran, le compte court sans refaire le bouton : un appui commencé avant la seconde qui change est encore un appui', () => {
  for (const [L, H, genre] of TAILLES) {
    const document = creerDocument(), presses = [], controle = { bouton: n => { presses.push(n); return true; }, etat: () => ({}) }, portrait = H > L, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: !portrait, portraitU1: false, barre: casesBarre(TOUT) };
    hud.disposer(L, H, o); const d = ecran.disposer(L, H, o), b = banc({ largeur: L, hauteur: H, genre }), f = b.vue.tic + 181; blesser(b.vue, NU, { fin: f }); b.clic(NU);
    const peindre = () => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT }); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); return [...[...role(document.body, 'decisions').children].at(-1).children]; };
    const [appel, el] = peindre(), cas = `${L} × ${H}`; assert.equal(net(el.textContent), 'Hâter − 14 S', cas); assert.equal(net(appel.textContent), 'Appel ici', cas); suivre(b, 40, v => blesser(v, NU, { fin: f }));
    const apres = peindre(); assert.ok(apres[1] === el, `${cas} : le même bouton`); assert.equal(net(el.textContent), 'Hâter − 11 S', cas); b.vue.coeurs[F.CO_TRESOR] = 0; peindre(); assert.equal(el.getAttribute('aria-disabled'), 'true', cas); assert.equal(net(el.textContent), 'Hâter', cas);
    b.vue.coeurs[F.CO_TRESOR] = 15; peindre(); assert.notEqual(el.getAttribute('aria-disabled'), 'true', cas); el.declencher('click', { pointerType: 'mouse' }); assert.deepEqual(presses, ['haterIci'], cas);
  }
});
