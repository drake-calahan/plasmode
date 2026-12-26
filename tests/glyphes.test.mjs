// Génome des rivales, glyphes et contre-allèles (cahier du J3, partie 3 § 2.10 et § 5.4 ; lot E1) :
//   - glyphes(org) : les allèles des locus Paroi, Rythme, Métabolisme et Reproduction, codés sur 2 bits chacun, dans cet
//     ordre (Paroi bits 0-1, Rythme 2-3, Métabolisme 4-5, Reproduction 6-7 ; Choix de rangement : le cahier dit « codés
//     sur 2 bits » sans l'ordre) ;
//   - glyphesCommuns(a, b) : le nombre de ces 4 locus où a et b portent le même allèle (le sauvage compte) ;
//   - appliquerContre(monde, rivale, contres) : une rivale qui revient reçoit le contre de la famille dominante du joueur
//     (argmax de s_c, profil de campagne du joueur), s'il existe ; le contre remplace l'allèle de son locus ;
//   - champ 23, colonne SO_ALLELES : bits 2-3 Rythme et 6-7 Paroi (déjà là), 8-9 Métabolisme et 10-11 Reproduction.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/logique/evolution/glyphes.js';
import * as F from '../src/logique/trame-format.js';
import { L_PLASTICITE, L_RYTHME, L_LARGEUR, L_PAROI, L_METABOLISME, L_MEMOIRE, L_REPRODUCTION } from '../src/logique/evolution/genome.js';
import { creerPartie, avancerPartie, mondeDe, republierTrame, prendreTrame, rendreTrame } from '../src/jeu/partie.js';

const org = genome => ({ genome: Uint8Array.from(genome) });
const sauvage = () => new Array(8).fill(0);

test('glyphes : les 4 locus Paroi, Rythme, Métabolisme et Reproduction, 2 bits chacun', () => {
  assert.deepEqual(G.LOCUS_GLYPHES, [L_PAROI, L_RYTHME, L_METABOLISME, L_REPRODUCTION]);
  assert.equal(G.glyphes(org(sauvage())), 0);
  const g = sauvage(); g[L_PAROI] = 2; g[L_RYTHME] = 3; g[L_METABOLISME] = 1; g[L_REPRODUCTION] = 3;
  assert.equal(G.glyphes(org(g)), 2 | 3 << 2 | 1 << 4 | 3 << 6);
  // les autres locus ne sont pas des glyphes
  const h = sauvage(); h[L_PLASTICITE] = 1; h[L_LARGEUR] = 2; h[L_MEMOIRE] = 3;
  assert.equal(G.glyphes(org(h)), 0);
});

test('glyphes : glyphesCommuns compte les égalités des 4 locus, le sauvage compris', () => {
  assert.equal(G.glyphesCommuns(org(sauvage()), org(sauvage())), 4);
  const a = sauvage(); a[L_PAROI] = 1;
  assert.equal(G.glyphesCommuns(org(a), org(sauvage())), 3);
  const b = sauvage(); b[L_PAROI] = 1; b[L_METABOLISME] = 3;
  assert.equal(G.glyphesCommuns(org(a), org(b)), 3);
  b[L_RYTHME] = 2; b[L_REPRODUCTION] = 1;
  assert.equal(G.glyphesCommuns(org(a), org(b)), 1);
  // un locus hors des glyphes ne change rien
  const c = sauvage(); c[L_PLASTICITE] = 3; c[L_MEMOIRE] = 2;
  assert.equal(G.glyphesCommuns(org(c), org(sauvage())), 4);
  assert.equal(G.glyphesCommuns(org(a), org(b)), G.glyphesCommuns(org(b), org(a)), 'symétrique');
});

// un monde réduit à ce que lit appliquerContre : le joueur (profil : offertes 6, obtenues 6) et une rivale
function mondeContre(offertes, obtenues) {
  const joueur = { id: 1, genome: new Uint8Array(8), profil: Uint16Array.from([...offertes, ...obtenues]) };
  const rivale = { id: 2, genome: new Uint8Array(8) };
  return { organismes: [null, joueur, rivale], rivale };
}
const CONTRES = { reseau: { locus: L_PAROI, allele: 1 }, predation: { locus: L_PAROI, allele: 2 }, alliance: null, sobriete: { locus: L_METABOLISME, allele: 3 } };

test('contre-allèle : la famille dominante du joueur (argmax de s_c) donne son contre à la rivale qui revient', () => {
  // Prédation : 3 obtenues sur 4 offertes (P = 0,75) ; Réseau 1 sur 4 (0,25) : Prédation domine
  let { organismes, rivale } = mondeContre([4, 4, 0, 0, 0, 0], [1, 3, 0, 0, 0, 0]);
  rivale.genome[L_PAROI] = 3; rivale.genome[L_RYTHME] = 1;
  assert.deepEqual(G.appliquerContre({ organismes }, rivale.id, CONTRES), { locus: L_PAROI, allele: 2 });
  assert.equal(rivale.genome[L_PAROI], 2, 'le contre remplace l\'allèle de son locus');
  assert.equal(rivale.genome[L_RYTHME], 1, 'les autres locus restent ceux de la table');
  // Sobriété domine : contre au Métabolisme
  ({ organismes, rivale } = mondeContre([2, 0, 0, 0, 2, 0], [1, 0, 0, 0, 2, 0]));
  assert.deepEqual(G.appliquerContre({ organismes }, rivale.id, CONTRES), { locus: L_METABOLISME, allele: 3 });
  assert.equal(rivale.genome[L_METABOLISME], 3);
});

test('contre-allèle : rien sans contre pour la famille (Alliance : null), pour Exploration ou Apprentissage, ou sans profil', () => {
  let { organismes, rivale } = mondeContre([0, 0, 2, 0, 0, 0], [0, 0, 2, 0, 0, 0]);
  assert.equal(G.appliquerContre({ organismes }, rivale.id, CONTRES), null, 'Alliance : contre null');
  ({ organismes, rivale } = mondeContre([0, 0, 0, 2, 0, 0], [0, 0, 0, 2, 0, 0]));
  assert.equal(G.appliquerContre({ organismes }, rivale.id, CONTRES), null, 'Exploration : pas d\'archétype, pas de contre');
  ({ organismes, rivale } = mondeContre([0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 0, 3]));
  assert.equal(G.appliquerContre({ organismes }, rivale.id, CONTRES), null, 'Apprentissage : pas de contre');
  ({ organismes, rivale } = mondeContre([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]));
  assert.equal(G.appliquerContre({ organismes }, rivale.id, CONTRES), null, 'aucune offre : aucune famille dominante');
  assert.deepEqual([...rivale.genome], sauvage());
  // sans table (contres.json n'est pas encore écrit : lot E7), rien
  ({ organismes, rivale } = mondeContre([4, 4, 0, 0, 0, 0], [1, 3, 0, 0, 0, 0]));
  assert.equal(G.appliquerContre({ organismes }, rivale.id, null), null);
  // égalité de s_c : la première catégorie dans l'ordre du profil (Réseau avant Prédation ; Choix)
  ({ organismes, rivale } = mondeContre([2, 2, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0]));
  assert.deepEqual(G.appliquerContre({ organismes }, rivale.id, CONTRES), { locus: L_PAROI, allele: 1 });
});

test('champ 23 : SO_ALLELES porte Métabolisme (bits 8-9) et Reproduction (bits 10-11), avec Rythme et Paroi', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, 30);
  const t0 = prendreTrame(P); if (t0) rendreTrame(P, t0.buffer);
  const monde = mondeDe(P), o1 = monde.organismes[1], d = F.disposition(monde.L, monde.H);
  o1.genome[L_PLASTICITE] = 1; o1.genome[L_RYTHME] = 2; o1.genome[L_LARGEUR] = 3; o1.genome[L_PAROI] = 1;
  o1.genome[L_METABOLISME] = 3; o1.genome[L_REPRODUCTION] = 2;
  republierTrame(P);
  const t = prendreTrame(P), so = new Int32Array(t.buffer.slice(d.parties.souches.decalage, d.parties.souches.decalage + 4 * d.parties.souches.nombre));
  rendreTrame(P, t.buffer);
  const v = so[F.SO_ALLELES];
  assert.equal((v >> 2) & 3, 2, 'Rythme'); assert.equal((v >> 6) & 3, 1, 'Paroi');
  assert.equal((v >> 8) & 3, 3, 'Métabolisme'); assert.equal((v >> 10) & 3, 2, 'Reproduction');
  assert.equal(v, 1 | 2 << 2 | 3 << 4 | 1 << 6 | 3 << 8 | 2 << 10, 'Plasticité et Largeur gardent leurs bits 0-1 et 4-5');
});

// Lot E3, décision 106 (c) : les greffes portées en 2 × 4 bits au champ 23, colonne SO_ALLELES : case 0 aux bits 12-15,
// case 1 aux bits 16-19 (F.SO_GREFFES = 12) ; les bits 0 à 11 des allèles ne changent pas. L'écran les lit par
// greffesPortees(vue, org) (vue-ecran.js).
test('E3, décision 106 (c) : champ 23, SO_ALLELES porte les deux cases de greffe en 2 × 4 bits (bits 12-15 et 16-19) ; greffesPortees les relit', async () => {
  const { greffesPortees } = await import('../src/interface/vue-ecran.js');
  const { creerLecteur } = await import('../src/interface/lecteur-trame.js');
  assert.equal(F.SO_GREFFES, 12, 'premier bit des greffes');
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, 30);
  const t0 = prendreTrame(P); if (t0) rendreTrame(P, t0.buffer);
  const monde = mondeDe(P), o1 = monde.organismes[1], d = F.disposition(monde.L, monde.H);
  o1.genome[L_RYTHME] = 2; o1.genome[L_METABOLISME] = 3; o1.genome[L_REPRODUCTION] = 1;
  const lire = () => {
    republierTrame(P);
    const t = prendreTrame(P), buf = t.buffer.slice(0);
    const so = new Int32Array(buf.slice(d.parties.souches.decalage, d.parties.souches.decalage + 4 * d.parties.souches.nombre));
    rendreTrame(P, t.buffer);
    return { v: so[F.SO_ALLELES], vue: creerLecteur().lire(buf) };
  };
  let { v, vue } = lire();
  assert.equal(v >> 12, 0, 'aucune greffe : bits 12 et au-delà à 0');
  assert.deepEqual(greffesPortees(vue, 1), [0, 0]);
  o1.greffes[0] = 3; o1.greffes[1] = 1;
  ({ v, vue } = lire());
  assert.equal((v >> 12) & 15, 3, 'case 0 : Symbiose (3)'); assert.equal((v >> 16) & 15, 1, 'case 1 : Arborescence (1)');
  assert.equal(v & 0xfff, 2 << 2 | 3 << 8 | 1 << 10, 'les allèles gardent leurs bits 0 à 11');
  assert.deepEqual(greffesPortees(vue, 1), [3, 1]);
  o1.greffes[0] = 0; o1.greffes[1] = 7;
  ({ v, vue } = lire());
  assert.equal(v >>> 12, 7 << 4, 'case 0 vide, case 1 greffe 7');
  assert.deepEqual(greffesPortees(vue, 1), [0, 7]);
  assert.equal(greffesPortees(vue, 5), null, 'hors des lignes');
});
