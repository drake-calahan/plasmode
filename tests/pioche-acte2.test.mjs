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
import { creerPartie, avancerPartie, mondeDe, evenements, etatPartie, choisirCarte, empreintePartie, journal, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { acquerir, estAcquis } from '../src/logique/evolution/acquis.js';
import * as PIOCHE from '../src/logique/evolution/pioche.js';
import { hash32 } from '../src/logique/evolution/genome.js';
import { PI_ETAT, PI_PASSABLE, PI_OUVERTE, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR } from '../src/logique/trame-format.js';
import { sceneContact } from '../src/logique/scenes.js';
import { avancer } from '../src/logique/monde.js';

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

// ---------------------------------------------------------------------------------------------------------------------
// J3-43 Pioches de l'acte II (cahier du jalon 3, partie 3 § 2.5 et § 3 ; décision 120 g, Passer ; décision 140 c ; lot
// E3b), sept points, sur un lieu fabriqué de l'acte II (40 × 40, rang 4, pioche, fait 6 offert : Morsure ≥ 100 S) :
//   1. marquesDepuisPioche à 5, une marque de plus : la pioche s'ouvre à la fin du pouls, en pause, et le compte vaut 0 ;
//   2. une expression attend : la pioche due s'ouvre à la fin du premier pouls où l'attente est levée ;
//   3. pioche { passer } accepté hors de la première pioche, refusé à la première (raison 5) ; piochePassee publié ;
//   4. une souche touchée (contact pendant 60 tics, 6 pas) : la 4e carte est sa greffe ; 59 tics (5 pas) : des locus ;
//   5. perte de 40 % de biomasse : 5 cartes ; à 39 %, 4 ;
//   6. tirage sans remise et déterministe, hash32(graine, rang, 8·numero + i) ; aucune carte acquise tant qu'il reste un
//      allèle non acquis ;
//   7. le compte passe d'un lieu au suivant de la campagne (tests/campagne-acte2.test.mjs, « J3-43 (7) »).
// Choix tranchés par la décision 140 (c) : le compte vit sous une clé neuve de monde.etatJ2 (monde.etatJ2.pioches :
// marquesDepuisPioche, ouvertes et passees dans le lieu ; les empreintes du J2 ne la voient pas, J2-45) ; une pioche due
// au changement de lieu est gardée ; lieu.pioche n'ouvre une pioche que quand elle est due.

const lieuII = ({ n = 2, acte = 2 } = {}) => ({
  nom: 'essai', rang: 4, refLieu: 2000, acte, largeur: 40, hauteur: 40,
  murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } }, depart: { x: 20, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 25, y: 20, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 },
  ],
  // (n = 2 : un seul gisement non exclu, le lieu ne se gagne pas ; n = 1 : il se gagne au tic 490, graine 1)
  notions: ['appel'], fin: 9000, objectif: { type: 'flocons', n, exclus: [0] },
  observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [], marquesOffertes: [6], pioche: true,
});
// une partie du lieu fabriqué ; `compte` : marquesDepuisPioche au tic 0 ; `avant(monde)` avant le premier tic
function partieII({ graine = 1, compte = 0, n = 2, acte = 2, avant = null, journal: j = [] } = {}) {
  const P = creerPartie(lieuII({ n, acte }), { graine, journal: j });
  const m = mondeDe(P);
  if (acte >= 2) m.etatJ2.pioches.marquesDepuisPioche = compte;
  if (avant) avant(m);
  evenements(P);
  return P;
}
const morsure100 = m => { m.organismes[1].etatJ2.evolution.morsure = 100; };
// les lignes du champ 17 (événements) d'une trame lue, [type, a1, a2, a3]
function lignesEvenements(v) {
  const t = v.evenements, l = [];
  for (let r = 0; r * EV_LARGEUR < t.length; r++) { const b = r * EV_LARGEUR; if (t[b + EV_TYPE] !== 0) l.push([t[b + EV_TYPE], t[b + EV_A1], t[b + EV_A2], t[b + EV_A3]]); }
  return l;
}

test('J3-43 (1) : marquesDepuisPioche à 5, une marque de plus — la pioche s\'ouvre à la fin du pouls, en pause, passable, et le compte vaut 0 ; à 4, rien', () => {
  assert.equal(PIOCHE.MARQUES_PAR_PIOCHE, 6);
  const P = partieII({ compte: 5, avant: morsure100 }), m = mondeDe(P);
  assert.equal(avancerPartie(P, 2400), 1860, 'la partie s\'arrête après le tic de l\'ouverture (1 859)');
  const ev = evenements(P), mq = ev.filter(e => e.type === 'marque'), o = ev.filter(e => e.type === 'piocheOuverte');
  assert.equal(mq.length, 1); assert.equal(o.length, 1);
  assert.equal(mq[0].tic, 1859, 'le fait 6 à la première fin de pouls de la ronde 2');
  assert.equal(o[0].tic, 1859, 'la pioche à la fin du même pouls');
  assert.ok(ev.indexOf(o[0]) > ev.indexOf(mq[0]), 'après la marque');
  assert.deepEqual([o[0].cartes, o[0].passable, o[0].numero], [4, 1, 1], '4 cartes, passable, la première pioche du lieu');
  assert.equal(m.etatJ2.pioche.etat, PI_PASSABLE, 'état 3, ouverte et passable');
  assert.deepEqual({ ...m.etatJ2.pioches }, { marquesDepuisPioche: 0, ouvertes: 1, passees: 0 });
  assert.equal(etatPartie(P).pioche, true, 'en pause');
  const e0 = empreintePartie(P), t0 = m.tic;
  assert.equal(avancerPartie(P, 10), 0, 'avancerPartie rend 0 pioche ouverte');
  assert.equal(m.tic, t0); assert.equal(empreintePartie(P), e0);
  // la trame : champ 30 à l'état 3 ; l'événement piocheOuverte (27) porte le nombre de cartes, passable et le numéro
  const t = prendreTrame(P), v = creerLecteur().lire(t.buffer);
  assert.equal(v.pioche[PI_ETAT], PI_PASSABLE);
  assert.ok(lignesEvenements(v).some(l => l[0] === EVENEMENTS.piocheOuverte && l[1] === 4 && l[2] === 1 && l[3] === 1), JSON.stringify(lignesEvenements(v)));
  rendreTrame(P, t.buffer);
  // à 4, une marque de plus : 5, pas de pioche
  const Q = partieII({ compte: 4, avant: morsure100 });
  assert.equal(avancerPartie(Q, 1920), 1920);
  assert.ok(!evenements(Q).some(e => e.type === 'piocheOuverte'));
  assert.equal(mondeDe(Q).etatJ2.pioches.marquesDepuisPioche, 5);
  assert.equal(mondeDe(Q).etatJ2.pioche.etat, 0);
});

test('J3-43 (2) : une expression attend — la pioche due s\'ouvre à la fin du premier pouls où l\'attente est levée ; sans attente, à la première fin de pouls', () => {
  const attente = m => { const o = m.organismes[1]; acquerir(o, { locus: 0, allele: 1 }); o.etatJ2.expressionEnAttente = { locus: 0, allele: 1 }; };
  const P = partieII({ compte: 6, avant: attente });
  avancerPartie(P, 1200);
  const ev = evenements(P), x = ev.filter(e => e.type === 'expression'), o = ev.filter(e => e.type === 'piocheOuverte');
  assert.equal(x.length, 1); assert.equal(o.length, 1);
  assert.ok(x[0].tic > 59, `l'attente dure plusieurs pouls (payée au tic ${x[0].tic})`);
  assert.equal(o[0].tic, x[0].tic, 'la pioche s\'ouvre au pouls où l\'expression est payée');
  assert.ok(ev.indexOf(o[0]) > ev.indexOf(x[0]));
  assert.equal(mondeDe(P).etatJ2.pioches.marquesDepuisPioche, 0);
  // sans attente : la pioche due s'ouvre à la fin du premier pouls
  const Q = partieII({ compte: 6 });
  assert.equal(avancerPartie(Q, 600), 60);
  assert.equal(evenements(Q).find(e => e.type === 'piocheOuverte').tic, 59);
});

test('J3-43 (3), décision 120 (g) : pioche { passer } accepté hors de la première pioche (piochePassee, aucune marque, la partie reprend) ; refusé à la première (raison 5)', () => {
  assert.equal(EVENEMENTS.piochePassee, 58, 'piochePassee : code 58 (partie 3 § 5)');
  const P = partieII({ compte: 6 }), m = mondeDe(P);
  avancerPartie(P, 600); evenements(P);
  const t = m.tic;
  assert.equal(choisirCarte(P, { passer: true }), true);
  const ev = evenements(P);
  assert.deepEqual(ev.filter(e => e.type === 'piochePassee').map(e => [e.tic, e.numero]), [[t, 1]]);
  assert.ok(!ev.some(e => e.type === 'refus' || e.type === 'marque'), 'ni refus ni marque');
  assert.equal(m.etatJ2.pioche.etat, 0, 'fermée');
  assert.deepEqual({ ...m.etatJ2.pioches }, { marquesDepuisPioche: 0, ouvertes: 1, passees: 1 });
  assert.equal(m.organismes[1].etatJ2.expressionEnAttente, null);
  assert.equal(etatPartie(P).pioche, false);
  assert.equal(avancerPartie(P, 10), 10, 'la partie reprend');
  // la trame : piochePassee (58), a1 le numéro (la trame prise porte en tête les événements des trames sautées)
  const tr = prendreTrame(P), v = creerLecteur().lire(tr.buffer);
  assert.ok(lignesEvenements(v).some(l => l[0] === 58 && l[1] === 1), JSON.stringify(lignesEvenements(v)));
  rendreTrame(P, tr.buffer);
  // rejeu du journal : même choix au même tic, même empreinte
  const j = journal(P);
  assert.deepEqual(j[j.length - 1], { tic: t, commande: { type: 'pioche', passer: true, org: 1 } });
  const R = partieII({ compte: 6, journal: j }); avancerPartie(R, 60); avancerPartie(R, 10);
  assert.equal(empreintePartie(R), empreintePartie(P));
  // une carte prise à une pioche passable : l'expression attend, la carte est acquise, la pioche est choisie
  const C = partieII({ compte: 6 }), mc = mondeDe(C); avancerPartie(C, 600);
  const c1 = { ...mc.etatJ2.pioche.cartes[1] };
  choisirCarte(C, { carte: 1 });
  assert.deepEqual(mc.organismes[1].etatJ2.expressionEnAttente, { locus: c1.locus, allele: c1.allele });
  assert.ok(estAcquis(mc.organismes[1], c1));
  assert.equal(mc.etatJ2.pioche.etat, 2); assert.equal(etatPartie(C).pioche, false);
  // la première pioche (La lampe, acte I) : passer refusé (raison 5), état intact
  const L = partieII({ n: 1, acte: 1 }); avancerPartie(L, 2000);
  assert.equal(mondeDe(L).etatJ2.pioche.etat, PI_OUVERTE);
  const avant = JSON.stringify(mondeDe(L).etatJ2.pioche); evenements(L);
  choisirCarte(L, { passer: true });
  assert.ok(evenements(L).some(e => e.type === 'refus' && e.code === 5 && e.commande === 'pioche'));
  assert.equal(JSON.stringify(mondeDe(L).etatJ2.pioche), avant);
});

test('J3-43 (4) : une souche touchée (contact pendant 60 tics, 6 pas) — la 4e carte est sa greffe ; 59 tics (5 pas), elle vient des locus ; sa greffe acquise, des locus', () => {
  const { monde, orgs } = sceneContact({ graine: 1 });
  const j = orgs[0];
  let t = 0;
  for (; t < 3000 && j.pasContactSuite[1] < 5; t++) { avancer(monde); monde.evenements.length = 0; }
  assert.equal(j.pasContactSuite[1], 5, `5 pas de contact de suite (tic ${monde.tic})`);
  assert.equal(j.etatJ2.touchees & (1 << 2), 0, 'Azur (souche 2) pas encore touchée');
  PIOCHE.ouvrirPiocheActeII(monde);
  const C = monde.etatJ2.pioche.cartes;
  assert.equal(C[3].greffe, 0); assert.ok(C[3].locus >= 0, '4e carte des locus');
  monde.etatJ2.pioche.etat = 0;
  for (let k = 0; k < 10; k++) { avancer(monde); monde.evenements.length = 0; }
  assert.equal(j.pasContactSuite[1], 6, 'un pas de plus');
  assert.notEqual(j.etatJ2.touchees & (1 << 2), 0, 'Azur touchée');
  PIOCHE.ouvrirPiocheActeII(monde);
  assert.deepEqual({ ...C[3] }, { locus: -1, allele: -1, greffe: 1 }, 'la 4e carte : l\'Arborescence, greffe d\'Azur');
  for (const k of [0, 1, 2]) assert.equal(C[k].greffe, 0, `carte ${k} : un allèle`);
  monde.etatJ2.pioche.etat = 0;
  acquerir(j, { greffe: 1 });
  PIOCHE.ouvrirPiocheActeII(monde);
  assert.equal(C[3].greffe, 0, 'la greffe acquise : la 4e carte vient des locus'); assert.ok(C[3].locus >= 0);
});

test('J3-43 (5) : perte de 40 % de biomasse, 5 cartes ; à 39 %, 4', () => {
  for (const [perte, n] of [[0.4, 5], [0.39, 4]]) {
    const P = partieII({}), m = mondeDe(P), o = m.organismes[1];
    avancerPartie(P, 100);
    const b = PIOCHE.biomasse(m, o);
    let pic = b / (1 - perte); while ((pic - b) / pic < perte) pic *= 1 + 1e-15;
    o.etatJ2.evolution.picBiomasse = pic;
    PIOCHE.ouvrirPiocheActeII(m);
    const Pi = m.etatJ2.pioche;
    assert.ok(Math.abs(Pi.perte - perte) < 1e-9, `perte ${Pi.perte}`);
    assert.equal(Pi.cartes.filter(c => c.locus >= 0 || c.greffe > 0).length, n, `perte ${perte}`);
    assert.equal(evenements(P).find(e => e.type === 'piocheOuverte').cartes, n);
  }
});

test('J3-43 (6) : tirage sans remise et déterministe, hash32(graine, rang, 8·numero + i) parmi les allèles non acquis du lot ; aucune carte acquise tant qu\'il en reste', () => {
  const tirage = (graine, prep = null) => {
    const P = partieII({ graine }), m = mondeDe(P), o = m.organismes[1];
    avancerPartie(P, 20);
    if (prep) prep(o);
    const pioches = [];
    for (let k = 0; k < 2; k++) { PIOCHE.ouvrirPiocheActeII(m); pioches.push(m.etatJ2.pioche.cartes.map(c => ({ ...c }))); m.etatJ2.pioche.etat = 0; }
    return { m, o, pioches };
  };
  for (let graine = 1; graine <= 3; graine++) {
    const { m, o, pioches } = tirage(graine);
    pioches.forEach((cartes, a) => {
      const numero = a + 1, restants = ALLELES.filter(x => !estAcquis(o, x) && o.genome[x.locus] !== x.allele).map(x => [x.locus, x.allele]);
      const vues = cartes.filter(c => c.locus >= 0);
      assert.equal(vues.length, 4);
      vues.forEach((c, i) => {
        const r = hash32(m.graine, m.etatJ2.lieu.rang, 8 * numero + i) % restants.length;
        assert.deepEqual([c.locus, c.allele], restants[r], `graine ${graine}, pioche ${numero}, carte ${i}`);
        restants.splice(r, 1);
      });
      assert.equal(new Set(vues.map(c => `${c.locus}.${c.allele}`)).size, 4, 'sans doublon');
    });
    // déterministe : même graine, même numéro, mêmes cartes
    assert.deepEqual(tirage(graine).pioches, pioches);
  }
  assert.notDeepEqual(tirage(1).pioches[0], tirage(1).pioches[1], 'le numéro change le tirage');
  // deux allèles non acquis : ce sont les deux premières cartes ; les deux autres, des allèles acquis non portés
  const garder = [[2, 1], [5, 2]];
  const { o, pioches } = tirage(1, org => { for (const x of ALLELES) if (!garder.some(([l, a]) => l === x.locus && a === x.allele)) acquerir(org, x); org.genome[0] = 1; });
  const vues = pioches[0].filter(c => c.locus >= 0);
  assert.equal(vues.length, 4);
  assert.deepEqual(vues.slice(0, 2).map(c => [c.locus, c.allele]).sort(), garder.slice().sort(), 'les non acquis d\'abord');
  for (const c of vues.slice(2)) { assert.ok(estAcquis(o, c), 'puis des acquis'); assert.notEqual(o.genome[c.locus], c.allele, 'non portés'); }
});

test('J3-43, décision 140 (c) : à la victoire d\'un lieu de l\'acte II, lieu.pioche n\'ouvre une pioche que si elle est due (6 marques), passable', () => {
  // le lieu se gagne au tic 490 (graine 1) ; aucune marque due : aucune pioche, la partie finit sans pause
  const P = partieII({ n: 1 });
  avancerPartie(P, 2000);
  assert.equal(etatPartie(P).etat, 'gagne');
  assert.ok(!evenements(P).some(e => e.type === 'piocheOuverte'));
  assert.equal(mondeDe(P).etatJ2.pioche.etat, 0); assert.equal(etatPartie(P).pioche, false);
  // 6 marques dues au tic 480 (après la dernière fin de pouls) : la pioche s'ouvre avec lieuGagne, passable
  const Q = partieII({ n: 1 }), mq = mondeDe(Q);
  avancerPartie(Q, 480); mq.etatJ2.pioches.marquesDepuisPioche = 6; evenements(Q);
  avancerPartie(Q, 2000);
  const ev = evenements(Q), g = ev.find(e => e.type === 'lieuGagne'), o = ev.find(e => e.type === 'piocheOuverte');
  assert.ok(g && o); assert.equal(o.tic, g.tic); assert.ok(ev.indexOf(o) > ev.indexOf(g));
  assert.equal(o.passable, 1);
  assert.equal(mq.etatJ2.pioche.etat, PI_PASSABLE); assert.equal(mq.etatJ2.pioches.marquesDepuisPioche, 0);
});

test('J3-43, décision 140 (c) : une pioche due quand le lieu est gagné et qu\'une expression attend est gardée (le compte reste, rien ne s\'ouvre)', () => {
  const P = partieII({ n: 1 }), m = mondeDe(P), o = m.organismes[1];
  avancerPartie(P, 480);
  acquerir(o, { locus: 0, allele: 1 }); o.etatJ2.expressionEnAttente = { locus: 0, allele: 1 };
  m.etatJ2.pioches.marquesDepuisPioche = 7; evenements(P);
  avancerPartie(P, 2000);
  assert.equal(etatPartie(P).etat, 'gagne');
  assert.ok(!evenements(P).some(e => e.type === 'piocheOuverte' || e.type === 'expression'), 'l\'attente n\'est pas levée avant la victoire');
  assert.equal(m.etatJ2.pioche.etat, 0);
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 7, 'gardée : le compte passe au lieu suivant');
});

// J3-43, décision 140 (c) : les automates de l'acte II prennent la pioche passable comme une pioche ouverte (la carte 0) ;
// les boucles des outils (tools/arene.mjs jouer, tools/arene-acte2.mjs, tools/verif-dedale.mjs) passent par
// prendrePiochePassable (tools/automates/pioche-passable.mjs) après l'automate de chaque tic : sans elle, une pioche ouverte
// au milieu du lieu y figerait la partie (avancerPartie rend 0) ou l'arrêterait.
test('J3-43, décision 140 (c) : les boucles des outils prennent la carte 0 à la pioche passable (prendrePiochePassable ; arene.mjs jouer)', async () => {
  const { prendrePiochePassable } = await import('../tools/automates/pioche-passable.mjs');
  const { jouer } = await import('../tools/arene.mjs');
  // hors pioche passable : rien
  const Q = partieII({}); avancerPartie(Q, 10);
  assert.equal(prendrePiochePassable(Q), false);
  assert.equal(journal(Q).length, 0);
  // la première pioche (état 1, La lampe) : rien non plus (son choix reste aux outils du J2)
  const L = partieII({ n: 1, acte: 1 }); avancerPartie(L, 2000);
  assert.equal(mondeDe(L).etatJ2.pioche.etat, PI_OUVERTE);
  assert.equal(prendrePiochePassable(L), false);
  // une pioche passable : la carte 0, inscrite au journal, et la partie reprend
  const P = partieII({ compte: 6 }); avancerPartie(P, 600);
  assert.equal(mondeDe(P).etatJ2.pioche.etat, PI_PASSABLE);
  assert.equal(prendrePiochePassable(P), true);
  assert.deepEqual(journal(P).map(e => e.commande), [{ type: 'pioche', carte: 0, org: 1 }]);
  assert.equal(avancerPartie(P, 10), 10);
  // arene.mjs jouer : le compte à 6 après le premier tic, la pioche s'ouvre au tic 59 ; la partie va jusqu'à la durée
  const r = jouer({ source: lieuII(), graine: 1, duree: 200, suivre: (R, ev, t) => { if (t === 0) mondeDe(R).etatJ2.pioches.marquesDepuisPioche = 6; } });
  assert.equal(mondeDe(r.P).tic, 200, 'la partie n\'est pas figée à la pioche');
  assert.deepEqual(journal(r.P).filter(e => e.commande.type === 'pioche').map(e => [e.tic, e.commande.carte]), [[60, 0]]);
});
