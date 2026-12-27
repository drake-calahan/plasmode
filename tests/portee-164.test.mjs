// Décision 164 (b) du cahier du J3 (§ 0.46) : une Morsure qui ne mordra pas le dit avant. Cinq des six Morsures ratées du joueur neuf,
// une fois bien visées, prenaient un Appel et ne changeaient rien : son corps n'y touchait pas Azur. L'aperçu le lit dans la trame, avec
// la portée vraie de la règle (src/logique/intention.js, tracerCouloir : le couloir va de la cellule du corps la plus proche à la cible,
// à PORTEE_MORSURE cellules au plus de ce chemin ; contact.js, demandeContact : seule y mord une cellule qui touche la rivale).
// Et (décision 168 b, D2 de contre-164.md) un bout délié qui touche Azur le dit autrement.
// Module : src/interface/portee-morsure.js ; mesures : tools/sondes/ordre-164.mjs (critère 164-2) ; mutations : tools/sondes/mutations-164.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPE_MORSURE, poserMorsure, entretenirMorsures } from '../src/logique/intention.js';
import { mondeDe } from '../src/jeu/partie.js';
import { modeleHud, texteFantome, questionDe } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud, disposition } from '../src/interface/hud.js';
import * as FORMAT from '../src/interface/lecteur-trame.js';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';
import { RATES, vueRatee, vueDe, doigt, NOTIONS } from './aides/viser-163.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, chercher } from './aides/dom.mjs';
import { creerMonde, soumettre, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';

const module = () => import('../src/interface/portee-morsure.js');
// (T2b-16, décision 244) Formes d'avant : « Ce bout est délié. »
const LOIN = 'Trop loin pour mordre : ton corps ne la touche pas ici', DELIE = 'Ce bout est coupé de ton cœur. Recouds-le d\'abord.', PRESQUE = 'Presque : il manque une cellule pour la mordre';
// une carte de 24 × 14, le bord en pierre, les lignes données en haut
const BORD = '#'.repeat(24), carte = lignes => [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(lignes[k] ?? '').padEnd(22, '.')}#`), BORD];
const vueCarte = (lignes, coeur, { tic = 600, libres = 2, epingles = [] } = {}) => {
  const c = carte(lignes), compte = o => c.join('').split(o).length - 1;
  return vueDe({ carte: c, revele: true, tic, jetons: { libres }, coeurs: coeur === null ? [] : [{ x: coeur[0], y: coeur[1], tresor: [30, 0, 0] }], epingles, j2: codeAzur(compte('1'), compte('2')) });
};
const mordre = (x, y) => ({ type: 'mordre', cible: 2, x, y });
// (décision 189 a) l'aperçu a calculé, et la Morsure n'y prendra rien : le champ 45 de cette trame le dit. Avant la 189, ces essais le laissaient vide, et
// l'écran disait « Trop loin » sans savoir ; vide, il dit maintenant « portée en calcul » (cloture-189).
const calcule = v => { v.apercuActe.set([FORMAT.COMMANDES.mordre, 2, 0, 0, 0, 150, 0, 0]); return v; };

test('164 b : le couloir que l\'écran lit dans la trame est celui de la règle, cellule par cellule (deux parties du joueur neuf, sept instants)', async () => {
  const { porteeMorsure } = await module();
  assert.equal(FORMAT.PORTEE_MORSURE, 3, 'la portée est une constante partagée, que la règle et l\'écran lisent');
  let cibles = 0, mordent = 0, loin = 0;
  const verifier = P => {
    const m = mondeDe(P), vue = lecteurDuMonde(m)(), org = m.organismes[1], garde = org.etat.intentions, couloir = org.couloir.slice();
    const elles = [...m.proprio.keys()].filter(i => m.proprio[i] === 2 && vue.proprio[i] === 2), pas = Math.max(1, Math.floor(elles.length / 24));
    for (let k = 0; k < elles.length; k += pas) {
      const i = elles[k], x = i % m.L, y = (i - x) / m.L;
      org.etat.intentions = [{ n: 999, x, y, type: TYPE_MORSURE, t0: m.tic, cible: 2 }];
      entretenirMorsures(m);
      const p = porteeMorsure(vue, 2, x, y);
      for (let j = 0; j < m.N; j++) if (((org.couloir[j] >> 2) & 1) !== (p.couloir[j] === p.marque ? 1 : 0)) assert.fail(`tic ${m.tic}, cible (${x}, ${y}) : la cellule (${j % m.L}, ${Math.floor(j / m.L)}) n'est pas la même`);
      cibles++; if (p.touche) mordent++; else loin++;
    }
    org.etat.intentions = garde; org.couloir.set(couloir);
  };
  for (const [graine, tics] of [[13, [1012, 1286, 1296, 1563]], [14, [1550, 1763, 2003]]]) rejouerNeuf(graine, { fin: tics.at(-1), suivre: (m, P) => { if (tics.includes(m.tic)) verifier(P); } });
  assert.ok(cibles >= 7 * 20, `${cibles} cibles`);
  assert.ok(mordent > 0 && loin > 0, `les deux cas sont vus (${mordent} au contact, ${loin} trop loin)`);
  assert.equal(typeof poserMorsure, 'function');
});

test('164 b : au contact, elle mord ; à une cellule libre de là, elle est trop loin ; seule compte une cellule reliée au cœur, dans le couloir', async () => {
  const { tropLoin } = await module();
  const cas = [
    ['ton corps la touche à la cible', ['', '11112222'], [1, 2], [5, 2], false],
    ['une cellule libre entre les deux', ['', '1111.2222'], [1, 2], [6, 2], true],
    ['la cible est loin derrière sa peau, mais le chemin passe par le contact', ['', '11112222222222'], [1, 2], [14, 2], false],
    ['tu la touches ailleurs, à plus de trois cellules du chemin', ['1111..22222', '.........2', '.........2', '.........2', '.........2', '..1112222', '1111', '1', '1', '1', '1'], [1, 11], [7, 1], true],
    ['seul un bout détaché la touche', ['', '1111...1122222'], [1, 2], [10, 2], true],
    // (refondu : '111#' en haut fermait aussi le coin entre ton corps et cette cellule, qui n'était plus reliée au cœur : la mutation B3 passait)
    ['un contact par le coin que la pierre ferme', ['', '111.', '...1#', '...#2222'], [1, 2], [5, 4], true],
    // (décision 170 b, n1 de contre-164-b.md) une seule pierre suffit : la règle refuse ce pas (etrangere, contact.js)
    ['le même coin, une pierre dessous', ['', '111.', '...1.', '...#2222'], [1, 2], [5, 4], true],
    ['le même coin, une pierre à côté', ['', '111.', '...1#', '....2222'], [1, 2], [5, 4], true],
    ['le même coin, ouvert', ['', '111.', '...1.', '....2222'], [1, 2], [5, 4], false],
  ];
  for (const [nom, lignes, coeur, [x, y], attendu] of cas) {
    const v = vueCarte(lignes, coeur);
    assert.equal(v.proprio[y * v.W + x], 2, `${nom} : la cible est à elle`);
    assert.equal(tropLoin(v, mordre(x, y)), attendu, nom);
  }
  assert.equal(tropLoin(vueCarte(['', '1111.2222'], [1, 2]), { type: 'pousser', x: 6, y: 2 }), false, 'une Morsure seulement');
  assert.equal(tropLoin(vueCarte(['', '1111.2222'], [1, 2]), mordre(5, 2)), false, 'la cible n\'est plus à elle : un autre refus le dit');
});

test('164 b : l\'aperçu le dit avant de confirmer, [Appel jusqu\'ici] d\'abord, [Mordre quand même] ensuite ; au contact, rien ne change', () => {
  const lire = (v, fantome) => modeleHud({ vue: calcule(v), etat: { ...doigt(v).toucher([5, 5]).ctl.etat(), feuille: null, fantome }, camera: doigt(v).camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS, actes: [] }).fantome;
  // (refondu, décision 170 h : une seule cellule libre entre eux, leurs peaux se touchent à l'image, c'est « Presque » ; avant, cette carte disait LOIN)
  const loin = vueCarte(['', '1111..2222'], [1, 2]), f = lire(loin, mordre(7, 2));
  assert.equal(f.texte, LOIN);
  assert.equal(f.appelJusquici, 'Appel jusqu\'ici');
  assert.equal(f.confirmer, 'Mordre quand même');
  assert.equal(f.inactif, false, 'il reste possible');
  const la = vueCarte(['', '11112222'], [1, 2]), g = lire(la, mordre(5, 2));
  assert.deepEqual(g, { nom: 'Morsure', texte: texteFantome(la, mordre(5, 2)), confirmer: 'Confirmer', inactif: false });
  assert.doesNotMatch(g.texte, /Trop loin/);
});

test('164 b : [Appel jusqu\'ici] appelle ton corps sur la cellule libre la plus proche de la cible qu\'il peut atteindre, et rien d\'autre ne part', async () => {
  const { cibleAppelJusquici } = await module();
  // la cible (7, 2) : ses voisines libres sont (7, 1) et (7, 3), à un pas droit ; (7, 3) est murée, ton corps ne peut pas y aller
  const v = vueCarte(['', '1111.2222', '.....###', '....#...#', '....#####'], [1, 2]);
  assert.deepEqual(cibleAppelJusquici(v, mordre(7, 2)), { x: 7, y: 1, typeAppel: 'etendue' });
  // une cellule libre plus proche, mais qu'elle enferme : ton corps n'y va pas (mutation B8)
  assert.deepEqual(cibleAppelJusquici(vueCarte(['......2.2..', '1111.222222', '.....######'], [1, 2]), mordre(8, 2)), { x: 6, y: 1, typeAppel: 'etendue' });
  // à égalité, du côté de ton corps
  assert.deepEqual(cibleAppelJusquici(vueCarte(['', '1111...2'], [1, 2]), mordre(8, 2)), { x: 7, y: 2, typeAppel: 'etendue' });
  const flocon = vueDe({ carte: carte(['', '1111...2']), revele: true, tic: 600, jetons: { libres: 1 }, coeurs: [{ x: 1, y: 2, tresor: [30, 0, 0] }], gisements: [{ numero: 4, x: 6, y: 2, reste: 100, rayon: 1 }], j2: codeAzur(4, 1) });
  assert.equal(cibleAppelJusquici(flocon, mordre(8, 2)).typeAppel, 'gisement', 'un flocon là : c\'est son Appel');
  assert.equal(cibleAppelJusquici(vueCarte(['##########', '1111#2222#', '##########'], [1, 2]), mordre(6, 2)), null, 'aucune cellule à atteindre');
  // les Morsures que le joueur neuf a ratées, à la place de son doigt : l'aperçu s'ouvre, et le premier bouton est l'Appel
  let dits = 0;
  for (const e of RATES.filter(r => r.de)) {
    const w = calcule(vueRatee(e)), d = doigt(w, { graine: e.graine, camera: e.camera });
    const r = d.glisser(e.de, e.a), c = r.lances[0];
    assert.equal(c.type, 'mordre', e.nom);
    const f = r.hud().fantome;
    if (f.appelJusquici === undefined) { assert.equal(r.ctl.bouton('appelJusquici'), false, 'au contact, ce bouton n\'existe pas'); continue; }
    dits++;
    // (refondu, décision 168 b : à 2:37, le bout le plus proche de la cible est délié, et sa peau touche celle d'Azur. Forme d'avant : LOIN pour les quatre)
    assert.equal(f.texte, e.nom === 'graine 13, 2:37' ? DELIE : LOIN, e.nom);
    const attendu = cibleAppelJusquici(w, c);
    assert.equal(r.ctl.bouton('appelJusquici'), true);
    assert.deepEqual(r.soumis, [{ type: 'appeler', ...attendu }], `${e.nom} : un Appel, pas de Morsure`);
    assert.equal(w.proprio[attendu.y * w.W + attendu.x], 0, 'sur une cellule libre');
    assert.equal(r.ctl.etat().fantome, null, 'l\'aperçu se ferme');
    // [Mordre quand même] reste, et mord la même cellule
    const s = d.glisser(e.de, e.a); s.ctl.bouton('confirmer');
    assert.deepEqual(s.soumis, [c], `${e.nom} : la Morsure voulue`);
    // Entrée suit le premier bouton
    const t = d.glisser(e.de, e.a); t.ctl.gestes.touche({ phase: 'bas', code: 'Enter', key: 'Enter' });
    assert.deepEqual(t.soumis, [{ type: 'appeler', ...attendu }], `${e.nom} : Entrée appelle`);
  }
  assert.ok(dits >= 4, `${dits} des six le disent (la cinquième sur six de la décision compte celles qui ne mordent pas en 15 s)`);
});

test('164 b : sans Appel libre, la question « Remplacer quelle épingle ? » le dit aussi, avant qu\'il en lève une', () => {
  const epingles = [{ numero: 1, x: 3, y: 5, type: 2, t0: 10 }, { numero: 2, x: 5, y: 6, type: 2, t0: 20 }];
  const v = vueCarte(['', '1111.2222'], [1, 2], { libres: 0, epingles }), la = vueCarte(['', '11112222'], [1, 2], { libres: 0, epingles });
  const q = (w, x) => { const m = questionDe(w, mordre(x, 2), undefined); return m.annonce; };
  assert.match(q(v, 6), new RegExp(`^${PRESQUE}`));   // (refondu, décision 170 h : une cellule libre entre eux ; LOIN avant)
  assert.equal(q(la, 5), questionDe(la, { type: 'gisement', x: 5, y: 5 }, undefined).annonce, 'au contact, la question d\'avant');
  // la question gardée d'une image à l'autre (hud.js, questionGardee) le dit aussi
  for (const [w, x, dit] of [[v, 6, true], [la, 5, false]]) {
    const d = doigt(w, { camera: { cx: 6, cy: 4, rayon: 6 } }), r = d.toucher([5, 5]), t = {};
    const m = modeleHud({ vue: w, etat: { ...r.ctl.etat(), question: mordre(x, 2) }, camera: d.camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS, actes: [] }, t);
    assert.equal(m.question.annonce.startsWith(PRESQUE), dit);
  }
});

// (refondu, décision 254 b 1, lot T2b-20 : au portrait, les boutons d'un aperçu viennent sous son texte, l'un après l'autre. Forme d'avant : « empilés au portrait », une grille de deux rangs, le texte à leur gauche)
test('164 b : à l\'écran, les deux boutons dans l\'ordre, assez grands pour un doigt ; au portrait, sous leur texte ; au contact, un seul', () => {
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const document = creerDocument(), clics = [], controle = { bouton: n => { clics.push(n); return true; }, etat: () => ({}) };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H, { u1: true, j2: true }); ecran.disposer(L, H, { u1: true, j2: true });
    const v = vueCarte(['', '1111.2222'], [1, 2]), d = doigt(v), montre = fantome => ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome, pioche: null }, v, d.camera, { lentille: 0 }, { solidite: 0, besoins: false });
    montre({ nom: 'Morsure', texte: LOIN, appelJusquici: 'Appel jusqu\'ici', confirmer: 'Mordre quand même', inactif: false });
    const de = nom => chercher(hud.racine, e => e.getAttribute('data-nom') === nom)[0], appel = de('appelJusquici'), confirmer = de('confirmer'), actes = appel.parentNode;
    assert.equal(appel.hidden, false, `${L} × ${H}`);
    assert.equal(appel.textContent, 'Appel jusqu\'ici'); assert.equal(confirmer.textContent, 'Mordre quand même');
    assert.equal(confirmer.parentNode, actes); assert.ok([...actes.children].indexOf(appel) < [...actes.children].indexOf(confirmer), 'l\'Appel d\'abord');
    assert.equal(actes.style.display, L === 390 ? 'block' : 'flex'); assert.equal([...actes.children].indexOf(appel) > 0, true, 'après le texte');
    appel.declencher('click'); assert.deepEqual(clics, ['appelJusquici']);
    montre({ nom: 'Morsure', texte: 'Morsure · …', confirmer: 'Confirmer', inactif: false });
    assert.equal(appel.hidden, true); assert.equal(confirmer.textContent, 'Confirmer'); assert.equal(actes.style.display, L === 390 ? 'block' : 'flex');
  }
});

// ---- Décision 168 (b) (cahier, § 0.50) et D2 de contre-164.md : une part détachée touche Azur à l'image. L'aperçu disait « ton corps ne la
// touche pas ici », ce qu'on voit faux ; et la phrase décidée, « Ce bout est délié : il ne mord pas. Recouds-le d'abord. », est fausse par sa
// moitié : la règle ne lit jamais la liaison au cœur (contact.js, demandeContact), un bout délié mord tant qu'il a du S. L'écran dit donc ce qui
// est vrai, « Ce bout est délié. Recouds-le d'abord. », jusqu'à ce que le directeur choisisse (docs/v2/s1/lot-164.md).

test('D2 (contre-164.md), la règle : un bout délié mord tant qu\'il a du S — l\'écran ne peut pas dire « il ne mord pas »', () => {
  const jouer = (mord, phi) => {
    const m = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
    installerRegles(m, { structures: false }); m.etat.acte = 1;
    const j = creerCorps(m, { nom: 'joueur', joueur: true }), a = creerCorps(m, { nom: 'azur' }), W = m.L;
    a.etatJ2.souche = 2; a.etatJ2.rivale = true;
    const bloc = (o, x0, n) => { for (let y = 18; y < 18 + n; y++) for (let x = x0; x < x0 + n; x++) naitre(m, o, y * W + x, 1); };
    bloc(j, 4, 5); bloc(j, 25, 3); bloc(a, 28, 5); placerCoeur(m, j, 20 * W + 6); placerCoeur(m, a, 20 * W + 31); composerCorps(m); m.tic = 50;
    const bout = [18, 19, 20].flatMap(y => [25, 26, 27].map(x => y * W + x)), delie = () => bout.every(i => m.proprio[i] === 1 && m.corps[i] !== m.corps[20 * W + 6]);
    for (let i = 0; i < m.N; i++) if (m.proprio[i] === 2) j.revele[i] = 1;
    for (const i of bout) m.phi[0][i] = phi;
    if (mord) soumettre(m, { type: 'mordre', cible: 2, x: 29, y: 19, org: 1 });
    assert.ok(delie(), 'aucun cœur ne le tient');
    for (let t = 0; t < 50; t++) { avancer(m); m.evenements.length = 0; }   // (le couloir d'une Morsure se trace à la fin du pouls, au tic 59)
    assert.ok(delie(), 'ni à la fin'); return j.etatJ2.evolution.morsure;
  };
  assert.ok(jouer(true, 3) > 1, 'il prend du S à Azur'); assert.equal(jouer(false, 3), 0, 'le témoin : sans Morsure, rien');
  assert.equal(jouer(true, 0), 0, 'à sec, il ne mord pas');
});

test('168 b : quand seul un bout délié touche Azur dans le couloir, l\'aperçu et la question disent « Ce bout est coupé de ton cœur. Recouds-le d\'abord. », jamais « ton corps ne la touche pas ici » ni « il ne mord pas »', async () => {
  const { tropLoin } = await module(), options = { disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS, actes: [] };
  const lire = (v, fantome) => modeleHud({ vue: calcule(v), etat: { ...doigt(v).toucher([5, 5]).ctl.etat(), feuille: null, fantome }, camera: doigt(v).camera, ...options }).fantome;
  const cas = [
    ['un bout délié la touche, ton corps est loin', ['', '1111...1122222'], [1, 2], [10, 2], DELIE],
    // (refondu : la décision dit « touchée à l'image ». Deux peaux se touchent à l'écran à PORTEE_PEAU cellules l'une de l'autre, 2,25, une cellule
    // libre entre elles. Forme d'avant : « un bout délié à une cellule d'elle : personne ne la touche », LOIN : l'aperçu contredisait l'image)
    ['un bout délié à une cellule d\'elle : à l\'image, il la touche', ['', '1111...11.2222'], [1, 2], [11, 2], DELIE],
    ['un bout délié à un pas de cavalier d\'elle, comme à 2:37', ['', '1111....2222', '......1'], [1, 2], [9, 2], DELIE],
    ['un bout délié à deux cellules d\'elle : rien ne la touche', ['', '1111..11..2222'], [1, 2], [11, 2], LOIN],
    ['une pierre entre le bout délié et elle', ['........#', '1111..11#2222', '........#'], [1, 2], [10, 2], LOIN],
    ['un coin de pierre entre le bout délié et elle (mutation F21)', ['', '1111...1.#', '........#2222'], [1, 2], [10, 3], LOIN],
    // (refondus, décision 170 h : ton corps y touche Azur à l'image, une cellule libre entre eux ; LOIN avant)
    ['ton corps en est aussi près que le bout délié', ['', '1111.2222', '', '......1'], [1, 2], [6, 2], PRESQUE],
    ['un bout délié la touche, mais loin du chemin de la Morsure', ['1111.22222222', '............2', '............2', '............2', '............2', '...........12', '...........11'], [1, 1], [6, 1], PRESQUE],
    ['un bout délié par le coin que la pierre ferme', ['', '1111.11.', '.......1#', '.......#2222'], [1, 2], [9, 4], LOIN],
    ['sans un cœur, tout est délié', ['', '11112222'], null, [5, 2], DELIE],
  ];
  for (const [nom, lignes, coeur, [x, y], dit] of cas) {
    const v = vueCarte(lignes, coeur), f = lire(v, mordre(x, y));
    assert.equal(v.proprio[y * v.W + x], 2, nom); assert.equal(tropLoin(v, mordre(x, y)), true, nom);
    assert.deepEqual(f, { nom: 'Morsure', texte: dit, appelJusquici: 'Appel jusqu\'ici', confirmer: 'Mordre quand même', inactif: false }, nom);
  }
  // ton corps et un bout délié la touchent tous les deux : rien ne change
  const deux = vueCarte(['', '11112222', '....11'], [1, 2]);
  assert.equal(lire(deux, mordre(5, 2)).confirmer, 'Confirmer');
  // la question « Remplacer quelle épingle ? » le dit aussi, avant qu'il en lève une
  const epingles = [{ numero: 1, x: 3, y: 5, type: 2, t0: 10 }, { numero: 2, x: 5, y: 6, type: 2, t0: 20 }], q = (l, x) => questionDe(vueCarte(l, [1, 2], { libres: 0, epingles }), mordre(x, 2), undefined).annonce;
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « jeton libre dans 1 pouls »)
  assert.equal(q(cas[0][1], 10), 'Ce bout est coupé de ton cœur. Recouds-le d\'abord. · Un Appel se libère en 6 s');
  // (refondu, décision 189 a : la question vient avant tout aperçu, elle ne sait pas si ton corps y arrivera ; forme d'avant : LOIN)
  assert.ok(q(cas[1][1], 11).startsWith(DELIE)); assert.ok(q(cas[3][1], 11).startsWith('Ton corps ne la touche pas ici ·'));
});

// Décision 170 (h) (cahier, § 0.52) : une peau dessinée a quatre cellules de large. Quand il ne reste qu'une cellule libre entre ton corps et elle, les deux
// se touchent à l'image : « ton corps ne la touche pas ici » y contredisait ce qu'on voit, une fois sur deux (1 326 cellules d'Azur sur 3 032, graines 1 à 3).
test('170 h : ton corps à une cellule d\'elle, l\'aperçu et la question disent « Presque : il manque une cellule pour la mordre » ; plus loin, ou une pierre entre eux, « Trop loin »', async () => {
  const { tropLoin } = await module(), options = { disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS, actes: [] };
  const lire = (v, fantome) => modeleHud({ vue: calcule(v), etat: { ...doigt(v).toucher([5, 5]).ctl.etat(), feuille: null, fantome }, camera: doigt(v).camera, ...options }).fantome;
  const cas = [
    ['une cellule libre entre eux', ['', '1111.2222'], [1, 2], [6, 2], PRESQUE],
    ['un pas de cavalier', ['', '1111', '.....2222'], [1, 2], [6, 3], PRESQUE], ['un pas de cavalier, debout', ['', '1111', '', '....2222'], [1, 2], [5, 4], PRESQUE],
    ['en diagonale, leurs cellules se touchent', ['', '1111', '....2222'], [1, 2], [5, 3], null],
    ['à trois colonnes et une ligne', ['', '1111', '......2222'], [1, 2], [7, 3], LOIN], ['à deux diagonales : leurs peaux ne se touchent pas', ['', '1111', '', '.....2222'], [1, 2], [6, 4], LOIN],
    ['deux cellules libres', ['', '1111..2222'], [1, 2], [7, 2], LOIN],
    ['une pierre entre eux', ['....#', '1111#2222', '....#'], [1, 2], [6, 2], LOIN],
    // (la cellule libre à côté du coin fermé la toucherait : il en manque bien une ; les deux côtés fermés, le détour est plus long)
    ['une seule pierre ferme le coin', ['', '111.', '...1.', '...#2222'], [1, 2], [5, 4], PRESQUE], ['deux pierres le ferment', ['', '111.', '...1#', '...#2222'], [1, 2], [5, 4], LOIN],
    ['le corps la touche à l\'image, mais hors du couloir', ['1111..22222', '.........2', '.........2', '.........2', '.........2', '..111.222', '1111', '1', '1', '1', '1'], [1, 11], [7, 1], LOIN],
  ];
  for (const [nom, lignes, coeur, [x, y], dit] of cas) {
    const v = vueCarte(lignes, coeur), f = lire(v, mordre(x, y));
    assert.equal(v.proprio[y * v.W + x], 2, nom); assert.equal(tropLoin(v, mordre(x, y)), dit !== null, `${nom} : la règle ne mord pas`);
    if (dit === null) { assert.equal(f.confirmer, 'Confirmer', nom); continue; }
    assert.deepEqual(f, { nom: 'Morsure', texte: dit, appelJusquici: 'Appel jusqu\'ici', confirmer: 'Mordre quand même', inactif: false }, nom);
  }
  const epingles = [{ numero: 1, x: 3, y: 5, type: 2, t0: 10 }, { numero: 2, x: 5, y: 6, type: 2, t0: 20 }];
  assert.equal(questionDe(vueCarte(cas[0][1], [1, 2], { libres: 0, epingles }), mordre(6, 2), undefined).annonce, 'Presque : il manque une cellule pour la mordre · Un Appel se libère en 6 s');   // (accordé dans la fusion, S1-2c2, 164 h : « · jeton libre dans 1 pouls » avant)
});
