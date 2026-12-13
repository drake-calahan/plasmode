// La pioche de l'acte II à l'écran (cahier du jalon 3, partie 5 § 3.1 et § 10.B ; décisions 96 h et 97 e ; lot I3) :
//   - J3-91 (Passer) : la pioche passable (champ 30, état 3 PI_PASSABLE) ouvre l'écran de la pioche comme une pioche
//     ouverte (état 1) et y montre [Passer] ; toucher [Passer] soumet { type: 'pioche', passer: true } (1 toucher) ;
//     une pioche ouverte (état 1, la première) n'a pas de [Passer], et le contrôle refuse le bouton ;
//   - J3-88 (carte d'une greffe) : une carte du champ 30 écrite locus −1, allèle −1, greffe n porte le nom de la greffe
//     (Arborescence, Trésor gonflé, Symbiose : lexique) ; exclue par un allèle visible du joueur (champ 23, SO_ALLELES,
//     loci 0 à 5), son revers écrit « Exclue avec <nom de l'allèle> » et [Prendre] reste gris quand elle a le focus ;
//   - la table d'exclusion de l'écran (textes/acte2.js, l'écran ne lit pas la logique) égale celle de greffes.js pour les
//     allèles et les greffes, ligne à ligne.
// Les trames sont fabriquées (tests/aides/fabrique-trame.mjs) : aucune partie de l'acte II n'ouvre encore une pioche
// passable (état 3 : lot E3). À rejouer sur L2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { piocheModele, disposition, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { nomCarte, nomAllele } from '../src/interface/textes/acte1.js';
import { LEXIQUE } from '../src/interface/textes/lexique.js';
import * as A2 from '../src/interface/textes/acte2.js';
import { EXCLUSIONS } from '../src/logique/evolution/greffes.js';
import { ALLELES } from '../src/logique/evolution/alleles.js';
import { creerDocument } from './aides/dom.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const CARTE = ['##########', '#111.....#', '#111.....#', '#........#', '#........#', '##########'];
// trois cartes : (0, 3) puis la greffe 1 (Arborescence) puis la greffe 3 (Symbiose) ; focus et attente vides
const ligneP = (etat, focus = -1) => [etat, 3, 0, 3, 0, -1, -1, 1, -1, -1, 3, 0, 0, 0, 0, 0, 0, focus, -1, -1];
// la ligne du joueur au champ 23 : allèles visibles (bits 0-1 Plasticité, …, 8-9 Métabolisme)
const souche = alleles => [[1, 1, 0, 0, alleles, 0, 1, 10, 0, 0]];
const vueP = (etat, alleles = 2, focus = -1) => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 300, revele: true,
  coeurs: [{ x: 2, y: 2, tresor: [10, 0, 0] }], j2: { pioche: [ligneP(etat, focus)], souches: souche(alleles) } }));
const D = disposition(823, 707, { j2: true });

function banc() {
  const camera = creerCamera({ largeur: 10, hauteur: 6 });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 5, cy: 3, rayon: 4 });
  const soumis = [], ctl = creerControle({ camera, notions: ['appel', 'pioche'], soumettre: c => soumis.push(c) });
  return { ctl, soumis };
}
function cherche(e, role) { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; }

test('J3-91 (Passer), décision 96 (h) : la pioche passable montre [Passer], qui soumet { type: pioche, passer: true } en 1 toucher ; la pioche ouverte, non', () => {
  const m3 = piocheModele(vueP(3), D, { focus: 0 }), m1 = piocheModele(vueP(1), D, { focus: 0 });
  assert.deepEqual(m3.passer, { texte: 'Passer' }, 'état 3 : [Passer]');
  assert.equal(m1.passer, null, 'état 1 : pas de [Passer]');
  assert.equal(m3.prendre.actif, true, 'état 3 : [Prendre] actif sur une carte non exclue');
  // le contrôle : l'état 3 ouvre l'écran de la pioche ; [Passer] soumet la commande
  const b = banc();
  b.ctl.trame(vueP(3));
  assert.ok(b.ctl.etat().pioche, 'état 3 : l\'écran de la pioche est ouvert');
  assert.equal(b.ctl.bouton('passer'), true);
  assert.deepEqual(b.soumis, [{ type: 'pioche', passer: true }], '1 toucher, la commande champ par champ');
  const c = banc();
  c.ctl.trame(vueP(1));
  assert.ok(c.ctl.etat().pioche, 'état 1 : ouverte');
  assert.equal(c.ctl.bouton('passer'), false, 'état 1 : [Passer] refusé');
  assert.deepEqual(c.soumis, []);
  // la page : [Passer] montré à l'état 3, caché à l'état 1 ; le toucher va au contrôle
  const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
  hud.disposer(823, 707); const d = ecran.disposer(823, 707);
  const peindre = etat => ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null,
    pioche: piocheModele(vueP(etat), d, { focus: 0 }) }, null, null, {}, {});
  peindre(3);
  const passer = cherche(hud.racine, 'passer');
  assert.ok(passer && !passer.hidden, '[Passer] montré');
  assert.equal(passer.textContent, 'Passer');
  passer.declencher('click');
  assert.deepEqual(appels, [['passer']]);
  peindre(1);
  assert.equal(cherche(hud.racine, 'passer').hidden, true, '[Passer] caché à l\'état 1');
});

test('J3-88 (carte d\'une greffe) : nom de la greffe ; exclue par un allèle visible, « Exclue avec … » et [Prendre] gris', () => {
  const v = vueP(3, 2), m = piocheModele(v, D, { focus: 1 });
  assert.equal(m.cartes.length, 3);
  const [c0, c1, c2] = m.cartes;
  assert.equal(c0.nom, nomCarte(0, 3), 'la carte d\'un allèle garde son nom');
  assert.equal(c1.nom, 'Arborescence');
  assert.equal(c2.nom, 'Symbiose');
  assert.equal(c1.greffe, 1); assert.equal(c2.greffe, 3); assert.equal(c0.greffe, 0);
  assert.equal(c1.exclue, true, 'Plasticité 2 visible : l\'Arborescence est exclue');
  assert.equal(c1.revers, A2.exclueAvec(nomCarte(0, 2)));
  assert.match(c1.revers, /^Exclue avec /);
  assert.equal(c2.exclue, false, 'Métabolisme 0 : la Symbiose ne l\'est pas');
  assert.equal(m.prendre.actif, false, 'focus sur la greffe exclue : [Prendre] gris');
  assert.equal(piocheModele(v, D, { focus: 2 }).prendre.actif, true, 'focus sur la Symbiose : actif');
  // Métabolisme 3 (bits 8-9) : la Symbiose exclue ; Plasticité 0 : l'Arborescence ne l'est plus
  const w = piocheModele(vueP(3, 3 << 8), D, { focus: 2 });
  assert.equal(w.cartes[1].exclue, false); assert.equal(w.cartes[2].exclue, true);
  assert.equal(w.cartes[2].revers, A2.exclueAvec(nomCarte(4, 3)));
  assert.equal(w.prendre.actif, false);
  // la carte en grand d'une greffe : son nom, aucun chiffre d'arène, aucun fantôme
  const g = piocheModele(v, D, { focus: 1, grande: true }).grande;
  assert.equal(g.carte.nom, 'Arborescence'); assert.equal(g.carte.chiffres, null); assert.equal(g.carte.fantome, false);
});

test('J3-88 : la table d\'exclusion et les noms des greffes de l\'écran égalent greffes.js et le lexique', () => {
  assert.deepEqual(Object.keys(A2.EXCLUSIONS_ECRAN).sort(), Object.keys(EXCLUSIONS).sort());
  for (const n of Object.keys(EXCLUSIONS)) {
    assert.deepEqual(A2.EXCLUSIONS_ECRAN[n].alleles.map(x => [...x]), EXCLUSIONS[n].alleles.map(x => [...x]), `greffe ${n} : allèles`);
    assert.deepEqual([...A2.EXCLUSIONS_ECRAN[n].greffes], [...EXCLUSIONS[n].greffes], `greffe ${n} : greffes`);
  }
  assert.deepEqual({ ...A2.NOMS_GREFFES_ECRAN }, { 1: 'Arborescence', 2: 'Trésor gonflé', 3: 'Symbiose' });
});

// m3 (contre-i3.md) : la Symbiose est exclue avec le Phototrophe, l'allèle 3 du Métabolisme (greffes.js, EXCLUSIONS[3] ;
// alleles.js) ; son revers le nomme en clair. L'essai J3-88 plus haut compare à A2.exclueAvec(nomCarte(4, 3)), qui
// rendait « Exclue avec Métabolisme » tant que nomCarte ne connaissait que les allèles de l'acte I. Le nom de chaque
// allèle du lot de l'acte II (ALLELES, 21) est « <locus> · <allèle> » (lexique : Locus, Allèles) ; hors du lot (les
// allèles du J4), aucun nom d'allèle.
test('J3-88 (contre-i3 m3) : « Exclue avec Métabolisme · Phototrophe » ; chaque allèle du lot de l\'acte II a son nom de carte', () => {
  const w = piocheModele(vueP(3, 3 << 8), D, { focus: 2 });
  assert.equal(w.cartes[2].revers, 'Exclue avec Métabolisme · Phototrophe');
  assert.equal(nomCarte(4, 3), 'Métabolisme · Phototrophe');
  const lot = new Map(ALLELES.map(a => [`${a.locus}-${a.allele}`, a.nom]));
  assert.equal(lot.size, 21);
  for (let locus = 0; locus < 8; locus++) {
    for (let allele = 1; allele <= 3; allele++) {
      const nom = lot.get(`${locus}-${allele}`);
      assert.equal(nomAllele(locus, allele), nom ?? null, `(${locus}, ${allele})`);
      if (nom) assert.equal(nomCarte(locus, allele), `${LEXIQUE.Locus[locus]} · ${nom}`, `(${locus}, ${allele})`);
    }
  }
});
