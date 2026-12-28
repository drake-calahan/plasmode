// J3, lot T3-1 (décision 230 g) : les phrases fausses, dans tous les lieux où elles s'écrivent.
//   (1) la lampe à deux octants (Le dédale, Carmin) ne vise aucun flocon et ne brûle rien : elle coupe l'absorption des cellules qu'elle éclaire et multiplie leur entretien. La Menace le dit, et aucun
//       cercle ne se pose sur la carte (il n'a pas de place : il se traçait au coin de l'écran) ; la lampe d'Azur (La lampe), qui brûle un flocon marqué, garde ses mots ;
//   (2) le second cœur d'une rivale porte le nom de cette rivale, pas toujours celui d'Azur ;
//   (3) une carte dont la planche n'est pas livrée (les greffes, les allèles de l'acte II) s'affiche sans image, pas avec une image cassée.
// Mutations qui doivent faire échouer ces essais : la ligne du flocon marqué remise au Dédale, ou ôtée à La lampe ; le cercle au coin rendu ; le nom d'Azur en dur ; l'humeur d'Azur sous un autre nom ; une
// planche absente du dossier dite livrée. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { facteurAbsorption, facteurLampe } from '../src/logique/observateur.js';
import { marqueurMenace, piocheModele, disposition, creerHud, PLANCHES } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { scene } from '../src/interface/lentilles.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { creerDocument, role as cherche } from './aides/dom.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const SANS_FEU = 'Elle ne brûle rien, mais une part de ton corps ne prendra plus de sucre et en dépensera plus.', SANS_FEU_LA = 'Elle ne brûle rien, mais une part de ton corps ne prend plus de sucre et en dépense plus.';

test('230 (g) : au Dédale, la lampe annoncée puis allumée dit ce qu\'elle fait, et la règle le fait ; ni flocon marqué, ni cercle au coin de l\'écran', () => {
  const P = creerPartie(lireLieu('dedale'), { graine: 1 }), m = mondeDe(P), O = m.etatJ2.observateur, lecteur = F.creerLecteur(), k = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(k, 1400, 966); poserBoite(k, { cx: 62, cy: 62, rayon: 60 });
  const lu = () => { const T = prendreTrame(P), v = lecteur.lire(T.buffer), M = marqueurMenace(v), s = scene(v, { lentille: 0 }, k, { largeur: 1400, hauteur: 966, u1: true, mesurer: t => 7 * t.length }); rendreTrame(P, T.buffer); return { M, cercles: s.menaces.length }; };
  avancerPartie(P, 1790); m.etatJ2.vigilanceAPorter = O.seuilNiveau; avancerPartie(P, 15);
  const a = lu(); assert.equal(a.M?.genre, 'lampe'); assert.match(a.M.titre, /^Lampe dans \d:\d\d$/); assert.equal(net(a.M.ligne), SANS_FEU); assert.equal(a.cercles, 0, 'elle n\'a pas de place sur la carte');
  const brule = m.organismes[1].etatJ2.comptes[F.CG_LAMPE]; avancerPartie(P, 1800);
  const b = lu(); assert.match(b.M.titre, /^Lampe allumée, encore \d:\d\d$/); assert.equal(net(b.M.ligne), SANS_FEU_LA); assert.equal(b.cercles, 0);
  let n = 0; for (let i = 0; i < m.N; i++) if (m.lampe[i] !== 0) { n++; assert.equal(facteurAbsorption(m, i), 0); assert.ok(facteurLampe(m, i) > 1); }
  assert.ok(n > 0 && n < m.organismes[1].n, `une part : ${n} cellules sur ${m.organismes[1].n}`); assert.equal(m.organismes[1].etatJ2.comptes[F.CG_LAMPE], brule, 'rien n\'a brûlé');
  conforme(SANS_FEU); conforme(SANS_FEU_LA);
});

test('230 (g) : à La lampe, elle brûle encore le flocon marqué, et le dit', () => {
  const an = (etat, tEffet) => marqueurMenace(F.creerLecteur().lire(trameEveil({ tic: 100, j2: { annonces: [[F.GENRES_ANNONCE.lampe, 0, tEffet, 1200, 4, 70, 60, 0, 60 * 104 + 70, -1, -1, etat]] } })));
  assert.equal(an(0, 400).ligne, 'Elle brûlera le flocon marqué.'); assert.equal(an(1, 50).ligne, 'Elle brûle le flocon marqué.');
});

test('230 (g) : un second cœur porte le nom de sa rivale : Carmin à Carmin, Azur à Premier contact', () => {
  const PART = []; for (let y = 30; y < 36; y++) for (let x = 80; x < 86; x++) PART.push([x, y]);
  const E = F.ETATS_SECOND, etrangers = [...AZUR, ...PART.map(([x, y]) => [x, y, 2])];
  const de = (souche, etat) => {
    const v = lire([], { tic: 300, etrangers, gisements: [], s1: { vivres: [-1, -1, 60, 32, 0, 0], seconds: [[2, etat, 82, 32, 0, 36, 1, 1]] }, j2: codeAzur(CORPS.length, etrangers.length) }); v.revele.fill(1);
    let r = 0; while (v.souches[r * F.SO_LARGEUR + F.SO_NUMERO] !== 2) r++;
    v.souches[r * F.SO_LARGEUR + F.SO_SOUCHE] = souche; v.souches[r * F.SO_LARGEUR + F.SO_HUMEUR] = -20;
    const q = pageDe(v), o = q.signes.pose.find(s => s.genre === 'secondAzur'); return net(q.signes.phraseSous(o.x, o.y));
  };
  assert.match(de(3, E.ne), /^Second cœur de Carmin.*Carmin à ta merci\.$/); assert.match(de(2, E.ne), /^Second cœur d'Azur.*Azur à ta merci\.$/);
  assert.match(de(3, E.compte), /^Cœur de Carmin\. Humeur − 20 envers toi\.$/); assert.match(de(2, E.compte), /^Cœur d'Azur\.$/, '(T2b-16, décision 244) à l\'acte I, son Humeur ne se dit que là où elle change une décision ; forme d\'avant : « Cœur d\'Azur. Humeur − 20 envers toi. »');
});

test('230 (g) : une carte sans planche livrée s\'affiche sans image, petite ou en grand ; les autres gardent la leur', () => {
  // une greffe (locus −1, allèle −1, greffe 2), un allèle livré (0, 3), puis tous ceux du dossier et tous les autres
  const dossier = new URL('../assets/pioche/', import.meta.url), livrees = new Set(readdirSync(dossier).filter(f => f.endsWith('-A.png')).map(f => f.slice(0, -6)));
  const pioche = cartes => F.creerLecteur().lire(trameEveil({ j2: { pioche: [[1, cartes.length, ...cartes.flat(), ...Array(3 * (6 - cartes.length)).fill(0)].slice(0, 20)], profilFin: [[0.3, 0.1, 0.2, 0.25, 0.1, 0.05]] } }));
  const d = disposition(1400, 966, { j2: true });
  for (let l = 0; l < 8; l++) for (let a = 1; a <= 3; a++) {
    const c = piocheModele(pioche([[l, a, 0]]), d).cartes[0].planche; if (livrees.has(`${l}-${a}`)) { for (const f of [c.a, c.b]) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f); } else assert.equal(c, null, `${l}-${a}`);
  }
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) for (const focus of [0, 1]) {
    const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } }); hud.disposer(L, H); const e = ecran.disposer(L, H);
    ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: piocheModele(pioche([[-1, -1, 2], [0, 3, 0]]), e, { focus, grande: true }) }, null, null, {}, {});
    const images = []; const voir = n => { for (const x of n.children ?? []) { if (x.tagName === 'IMG') images.push(x.getAttribute('src')); voir(x); } }; voir(hud.racine);
    assert.ok(images.every(f => f.startsWith(PLANCHES) && existsSync(new URL(`../${f}`, import.meta.url))), images.join()); const g = cherche(hud.racine, 'pioche-grande');
    images.length = 0; voir(g); assert.equal(images.length, focus === 0 ? 0 : 2); assert.ok(cherche(g, 'fermer-grande'), '[Fermer] reste');
  }
});
