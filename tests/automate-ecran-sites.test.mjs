// J3-100, lot I3b (décision 106 h, rang 16 bis ; cahier du jalon 3, partie 5 § 5.3) : les cas de jouerJ2 que le lot I3
// laissait (src/interface/automates/ecran.js). L'automate à l'écran joue par les gestes de l'écran passés à controle.js,
// jamais par une commande directe :
// - vouer { site, carte } : toucher la place du site (la feuille du site, genre 'site', numero = site), la carte de ce
//   nom parmi celles de la ligne du champ 41 (observer().acte2.sites), [Confirmer] si le fantôme est celui voulu ;
// - fermer et ouvrir { site } : toucher la place du site (la feuille de l'organe), [Fermer] ou [Ouvrir], [Confirmer] ;
// - le Soin, `appeler { typeAppel: 'soin', site }` : toucher la place du site, [Nourrir d'abord] (sans fantôme ; la cible
//   de l'Appel est celle du contrôle, cibleSoin). Choix du lot I3b : la décision nomme son site (`site`, le rang de la
//   ligne du champ 41) ; sans `site`, (x, y) est la place du site visé (le site de place la plus proche, à égalité le plus
//   petit rang) ;
// - Passer, `pioche { passer: true }` : [Passer] (1 toucher) ;
// - la notion d'une décision : vouer porte celle de sa carte (citerne, bouche, sphincter…), le Soin la notion soin, comme
//   NOTION_DE_COMMANDE de tools/arene-acte2.mjs (décision 90 e) ; une décision d'une notion fermée n'est pas jouée.
// Mutations qui doivent faire échouer ces essais (tools/sondes/mutations-i3b.mjs, J1 à J7) : la notion de vouer prise à
// 'citerne' quelle que soit la carte ; le Soin gardé sous la notion appel ; la première carte du site prise quel que soit
// son nom ; [Passer] remplacé par [Prendre] ; le cas fermer et ouvrir ôté ; le Soin joué comme un Appel ordinaire ; le
// Soin sans site porté au premier site et non au plus proche.
// (Forme d'avant, corrigée après la sonde : la liste nommait « la carte prise par son rang dans la décision et non par son
// nom » et « [Confirmer] sans contrôle du site du fantôme ». La seconde survit, 0 échec sur 4 : l'automate n'arrive à
// [Confirmer] qu'après la feuille du site voulu et la carte de ce site ; le contrôle lance alors le fantôme de ce site-là,
// seul possible. Le contrôle du fantôme est une garde que rien ici ne peut mettre en défaut, comme au N1 de
// automate-ecran-acte2.test.mjs.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

// la carte, les gisements, la Retenue et les sites des essais des gestes (tests/gestes-acte2.test.mjs, lot I3)
const CARTE = [
  '############',
  '#1111......#',
  '#1111......#',
  '#11........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
const W = 12, H = 8;
const GISEMENTS = [
  { numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 },
  { numero: 3, x: 8, y: 5, reste: 40, rayon: 2 },
  { numero: 1, x: 4, y: 5, reste: 33.3, rayon: 2 },
];
const RETENUE = [[1, 4, 80.5, 79.6, -1, 3.94], null, [2, -1, 33.3, -1, 17, 6.46]];
const TS = { pont: 3, delta: 1 };
// [piste, type, x, y, maturité, vocation, état, construit, c1, c2, c3, s1, s2, s3, fin du verrou, drapeaux]
const SITES = [
  [4, TS.pont, 6, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],            // 0 : germe sur le Pont 4 (hors du corps)
  [2, TS.delta, 9, 3, 10, 0, 1, 0, 1, 4, 0, 930, 610, 0, -1, 0],      // 1 : mûr, Citerne et Bouche
  [6, TS.pont, 7, 6, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 0],      // 2 : Sphincter actif, ouvert
  [7, TS.pont, 10, 4, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 1],     // 3 : Sphincter actif, fermé
  [-1, TS.pont, 2, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],           // 4 : germe fabriqué, sa place dans le corps
];
const PONT4 = new Set([2 * W + 3, 2 * W + 4, 1 * W + 4]);
const TOUTES = ['appel', 'citerne', 'bouche', 'sphincter', 'soin', 'pioche'];
// la pioche (champ 30) : état 3 passable, 1 ouverte ; trois cartes, focus vide (tests/pioche-acte2.test.mjs)
const ligneP = etat => [etat, 3, 0, 3, 0, -1, -1, 1, -1, -1, 3, 0, 0, 0, 0, 0, 0, -1, -1, -1];

function banc({ notions = TOUTES, decider, graine = 1, pioche = null } = {}) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], lances = [];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  const automate = creerAutomateEcran({ controle, camera, graine, notions, decider, parGestes: true });
  const vue = creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic: 659, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 },
    structures: [{ numero: 4, t: 'pont', x: 4, y: 2 }], structure: (x, y, i) => (PONT4.has(i) ? 1 : 0), j3: { retenue: RETENUE, sitesOrgane: SITES },
    ...(pioche === null ? {} : { j2: { pioche: [ligneP(pioche)], souches: [[1, 1, 0, 0, 2, 0, 1, 10, 0, 0]] } }),
  }));
  controle.trame(vue);
  automate.trame(vue);
  const g = automate.gestes().filter(e => e.genre !== 'touche').map(e => (e.genre === 'bouton' ? e.nom : e.genre));
  return { controle, automate, soumis, lances, gestes: g };
}
const une = d => (o, sortie) => { sortie.length = 0; sortie.push({ ...d }); return 1; };

test('J3-100 (lot I3b, vouer) : le site touché, la carte de ce nom, [Confirmer] — 3 touchers, la commande champ par champ ; la notion est celle de la carte', () => {
  for (const carte of ['citerne', 'bouche']) {
    for (const graine of [1, 2, 3]) {
      const b = banc({ decider: une({ type: 'vouer', site: 1, carte }), graine });
      const attendu = { type: 'vouer', site: 1, carte };
      assert.deepEqual(b.lances, [attendu], `${carte}, graine ${graine} : le fantôme lancé par le contrôle`);
      assert.deepEqual(b.soumis, [attendu], `${carte}, graine ${graine} : la commande confirmée`);
      assert.deepEqual(b.automate.bilan().jouees, { vouer: 1 });
      assert.deepEqual(b.gestes, ['toucher', 'vouer', 'confirmer'], `${carte} : trois touchers`);
    }
  }
  // la notion de la carte : vouer Bouche sans la notion bouche n'est pas jouée, même avec citerne ; Citerne sans citerne
  // non plus, même avec bouche
  const sansBouche = banc({ notions: ['appel', 'citerne'], decider: une({ type: 'vouer', site: 1, carte: 'bouche' }) });
  const sansCiterne = banc({ notions: ['appel', 'bouche'], decider: une({ type: 'vouer', site: 1, carte: 'citerne' }) });
  assert.deepEqual([sansBouche.automate.decisions(), sansCiterne.automate.decisions()], [[], []], 'décisions filtrées par la notion de la carte');
  assert.deepEqual([sansBouche.soumis, sansCiterne.soumis, sansBouche.lances, sansCiterne.lances], [[], [], [], []]);
  const avecBouche = banc({ notions: ['appel', 'bouche'], decider: une({ type: 'vouer', site: 1, carte: 'bouche' }) });
  assert.deepEqual(avecBouche.soumis, [{ type: 'vouer', site: 1, carte: 'bouche' }], 'Bouche avec la seule notion bouche');
  // une carte que le site n'offre pas, un germe : manqués, rien de soumis
  for (const d of [{ type: 'vouer', site: 1, carte: 'sphincter' }, { type: 'vouer', site: 0, carte: 'citerne' }]) {
    const b = banc({ decider: une(d) });
    assert.deepEqual([b.soumis, b.lances], [[], []], JSON.stringify(d));
    assert.equal(b.automate.bilan().manques.length, 1, `${JSON.stringify(d)} : manqué au bilan`);
  }
});

test('J3-100 (lot I3b, fermer et ouvrir) : l\'organe touché, [Fermer] ou [Ouvrir], [Confirmer] — 3 touchers ; [Fermer] d\'un Sphincter fermé manqué', () => {
  for (const [d, bouton] of [[{ type: 'fermer', site: 2 }, 'fermerSphincter'], [{ type: 'ouvrir', site: 3 }, 'ouvrirSphincter']]) {
    for (const graine of [1, 2, 3]) {
      const b = banc({ decider: une(d), graine });
      assert.deepEqual(b.lances, [d], `${d.type}, graine ${graine}`);
      assert.deepEqual(b.soumis, [d]);
      assert.deepEqual(b.automate.bilan().jouees, { [d.type]: 1 });
      assert.deepEqual(b.gestes, ['toucher', bouton, 'confirmer']);
    }
  }
  const deja = banc({ decider: une({ type: 'fermer', site: 3 }) });
  assert.deepEqual([deja.soumis, deja.lances], [[], []]);
  assert.equal(deja.automate.bilan().manques.length, 1);
  const sans = banc({ notions: ['appel', 'citerne'], decider: une({ type: 'fermer', site: 2 }) });
  assert.deepEqual([sans.automate.decisions(), sans.soumis], [[], []], 'sans la notion sphincter');
});

test('J3-100 (lot I3b, Soin) : le site touché, [Nourrir d\'abord] — 2 touchers ; la cible est celle du contrôle ; la notion soin', () => {
  // le germe 0 (Pont 4, place (6, 5)) : cible (4, 2) ; le germe 4 (place (2, 2) dans le corps) : sa place
  for (const [d, cible] of [[{ site: 0 }, [4, 2]], [{ site: 4 }, [2, 2]], [{ x: 6, y: 5 }, [4, 2]], [{ x: 2, y: 2 }, [2, 2]]]) {
    const b = banc({ decider: une({ type: 'appeler', typeAppel: 'soin', ...d }) });
    assert.deepEqual(b.soumis, [{ type: 'appeler', typeAppel: 'soin', x: cible[0], y: cible[1] }], JSON.stringify(d));
    assert.deepEqual(b.lances, [], 'sans fantôme');
    assert.deepEqual(b.automate.bilan().jouees, { appeler: 1 });
    assert.deepEqual(b.gestes, ['toucher', 'nourrir'], `${JSON.stringify(d)} : deux touchers`);
  }
  // la notion soin, et non appel : sans elle, la décision n'est pas jouée ; avec la seule notion soin, elle l'est
  const sans = banc({ notions: ['appel', 'citerne'], decider: une({ type: 'appeler', typeAppel: 'soin', site: 0 }) });
  assert.deepEqual([sans.automate.decisions(), sans.soumis], [[], []]);
  const seule = banc({ notions: ['soin'], decider: une({ type: 'appeler', typeAppel: 'soin', site: 0 }) });
  assert.deepEqual(seule.soumis, [{ type: 'appeler', typeAppel: 'soin', x: 4, y: 2 }]);
  // un site sans cellule du corps (le mûr 1 : Delta 2 hors du champ 15, place hors du corps) : manqué
  const hors = banc({ decider: une({ type: 'appeler', typeAppel: 'soin', site: 1 }) });
  assert.deepEqual(hors.soumis, []);
  assert.equal(hors.automate.bilan().manques.length, 1);
});

test('J3-100 (lot I3b, Passer) : la pioche passable, [Passer] — 1 toucher ; la pioche ouverte (état 1) : manqué', () => {
  const b = banc({ decider: une({ type: 'pioche', passer: true }), pioche: 3 });
  assert.deepEqual(b.soumis, [{ type: 'pioche', passer: true }]);
  assert.deepEqual(b.gestes, ['passer']);
  assert.deepEqual(b.automate.bilan().jouees, { pioche: 1 });
  const ouverte = banc({ decider: une({ type: 'pioche', passer: true }), pioche: 1 });
  assert.deepEqual(ouverte.soumis, []);
  assert.equal(ouverte.automate.bilan().manques.length, 1);
  // la pioche d'une carte reste [carte k] puis [Prendre]
  const prendre = banc({ decider: une({ type: 'pioche', carte: 1 }), pioche: 3 });
  assert.deepEqual(prendre.soumis, [{ type: 'pioche', carte: 1 }]);
  assert.deepEqual(prendre.gestes, ['carte', 'prendre']);
});
