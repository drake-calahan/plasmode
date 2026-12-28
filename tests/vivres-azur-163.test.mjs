// Décision 163 (h) du J3 (cahier, § 0.45) : le signal qu'attendre échoue ne se tait plus. Le quatrième joueur neuf, graine 14, de 2:10 à 2:30 :
// les vivres du cœur d'Azur passent de 235 à 835 S « sans un mot, sans couleur, et la barre d'objectif est vide » (docs/v2/s1/neuf-s1-1-d.md).
// Quand un flocon de plus se met à nourrir son cœur, la ligne du panneau le dit 6 s en couleur d'alerte, le carnet le dit une fois, et la
// barre de l'objectif retombe : vide au plus haut vu, elle se remplit quand ses vivres baissent (80 %), le dernier cinquième compte les 6 s.
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-163b.mjs) : la barre qui ne montre que le compte ; le plus haut oublié
// d'une trame à l'autre ; le flocon de plus dit du premier repas, d'un flocon perdu puis repris (au carnet), d'un autre cœur, ou plus de 6 s ;
// le flocon de plus dit d'un cœur pressé ; la couleur d'alerte tue ; la page qui ne passe pas son suivi au panneau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { disposition, modeleHud, creerHud } from '../src/interface/hud.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { creerCarnetActe1, DUREE_LIGNE } from '../src/interface/carnet.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 62, 52)], CORPS_AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
/** Une trame de Premier contact : ses vivres [reste, flocons, faim, cœur], le compte de pas et le siège. */
const lire = (tic, [reste, flocons, faim = 0, coeur = 0], compte = 0, siege = 0) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: CORPS_AZUR, epingles: [], jetons: { libres: 2 }, tic,
  objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, s1: { vivres: [74, 60, reste, flocons, faim, coeur] }, j2: { ...codeAzur(CORPS.length, CORPS_AZUR.length), voies: [compte, 6, 47, siege] } }));
const LARGEURS = [[1400, 966], [823, 707]];
function panneau(v, suiviAzur, [L, H] = LARGEURS[0]) {
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return structuredClone(modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur }, {}).bandeau.panneau);
}
/** Le panneau après chacune de ces trames, vues par la page dans l'ordre. */
const suite = trames => { const s = creerSuiviAzur(); return trames.map(t => { const v = lire(...t); suivreAzur(v, s); return panneau(v, s); }); };
// (S1-2c2) forme d'avant : `${n} S`, une espace ordinaire ; le nombre et son « S » se séparaient en fin de ligne (tests/captures-s2c2.test.mjs)
// (T2b-16, décision 244) Formes d'avant : « Un flocon de plus : encore 57 S »
// (refondu, décision 253 d : l'état d'Azur, plus son sucre. Formes d'avant : « Son cœur mange : encore 330 S. », « Son cœur a un flocon de plus : encore 835 S »)
const A = 0b0010, B = 0b0100, C = 0b1000, MANGE = n => `Prive-la de flocons, 6 s de suite. ${n === 1 ? 'Un seul flocon nourrit son cœur' : `Son cœur mange sur ${n}\u00a0flocons`}.`, DE_PLUS = n => `Son cœur a un flocon de plus : ${n} en tout`;

// (refondu, décision 253 d. Forme d'avant, deux essais : la barre se remplissait quand ses vivres baissaient, 80 % à sec, et le dernier cinquième comptait les 6 s. Sans nombre au-dessus d'elle, elle se
// lisait « j'ai presque gagné » pendant qu'Azur mangeait. Elle montre la victoire elle-même ; ce que l'essai gardait reste, une barre qui ne dit que ce qui est écrit au-dessus d'elle, 160 g)
test('163 (h) : au panneau, la barre est vide tant que son cœur mange, quoi qu\'il lui reste, puis compte les 6 s', () => {
  const p = suite([[300, [520, A]], [310, [390, A]], [320, [260, A]], [330, [1040, A | B]], [430, [780, A | B]], [440, [0, 0, 1], 0, F.VO_ASSIEGEE], [450, [0, 0, 1], 3, F.VO_ASSIEGEE], [460, [520, B]]]);
  assert.deepEqual(p.map(q => q.progres), [0, 0, 0, 0, 0, 0, 500, 0]);
  assert.equal(p[2].condition, MANGE(1)); assert.equal(p[6].condition.replaceAll('\u00a0', ' '), 'Son cœur ne mange plus : 6 s de suite (3/6)');
  for (const taille of LARGEURS) { const s = creerSuiviAzur(), v = lire(300, [520, A]), w = lire(310, [260, A], 2); suivreAzur(v, s); suivreAzur(w, s); assert.equal(panneau(v, s, taille).progres, 0); assert.equal(panneau(w, s, taille).progres, 333, 'on presse son cœur : le compte'); }
});

test('163 (h) : un flocon de plus se dit 6 s, en alerte, à la place de la ligne, avec le compte de ses flocons', () => {
  const p = suite([[300, [330, A]], [310, [835, A | B]], [369, [828, A | B]], [370, [827, A | B]]]);
  assert.deepEqual(p.map(q => q.condition), [MANGE(1), DE_PLUS(2), DE_PLUS(2), MANGE(2)]);
  assert.deepEqual(p.map(q => q.alerte), [false, true, true, false]);
  conforme(DE_PLUS(2));
  // elle avait faim : le flocon de plus se dit d'abord
  assert.equal(suite([[300, [60, A, 1]], [310, [174, A | B, 1]]])[1].condition, DE_PLUS(2));
});

test('163 (h) : rien de tel pour son premier repas, un flocon perdu, un autre cœur, un cœur assiégé ou pressé, ou une partie recommencée', () => {
  const dernier = trames => suite(trames).at(-1);
  assert.equal(dernier([[300, [330, A]]]).alerte, false, 'la première trame');
  assert.equal(dernier([[300, [0, 0]], [310, [330, A]]]).alerte, false, 'son premier repas');
  assert.equal(dernier([[300, [330, A | B]], [310, [200, B]]]).alerte, false, 'un flocon perdu');
  assert.equal(dernier([[300, [330, A, 0, 0]], [310, [200, B | C, 0, 1]]]).alerte, false, 'un autre cœur, moins nourri');
  assert.equal(dernier([[300, [330, A]], [310, [835, A | B]], [320, [0, 0, 1], 0, F.VO_ASSIEGEE]]).alerte, false, 'tranchée aussitôt : le siège se dit');
  // (décision 253 d : un flocon n'est perdu qu'après trois secondes, et disputé il ne fait plus clignoter la phrase. Forme d'avant : reperdu une seconde après, au tic 320)
  assert.equal(dernier([[300, [330, A]], [310, [835, A | B]], [341, [335, A]]]).alerte, false, 'le flocon reperdu : il ne la nourrit plus');
  // (refondu, lot T2b-7, décision 210-1. Forme d'avant : « Son cœur est pressé : 6 s de suite (2/6) »)
  assert.equal(dernier([[300, [330, A]], [310, [835, A | B], 2]]).condition, 'Son cœur est pressé : 2 s sur 6');
  const p = suite([[300, [330, A]], [310, [835, A | B]], [5, [520, A]]]).at(-1);
  assert.equal(p.alerte, false);
  // (contre-épreuve de 163 b, D5) et ses flocons d'avant sont oubliés : le premier repas de la partie neuve n'est pas un flocon de plus
  assert.equal(dernier([[300, [330, A]], [310, [835, A | B]], [5, [0, 0]], [15, [520, A]]]).alerte, false, 'une partie recommencée : son premier repas');
});

test('163 (h) : au carnet de Premier contact, une fois, la première fois qu\'Azur trouve un autre flocon', () => {
  const ligne = LIGNES_ACTE_I.find(l => l.id === 'contact.flocon'), TEXTE = 'Azur a trouvé un autre flocon : attendre ne l\'affamera pas. Tranche son bras ou prends-lui la place.';
  assert.ok(ligne, 'la ligne existe'); assert.equal(ligne.voix, 'conseil'); assert.equal(texteLigne(ligne, {}), TEXTE); conforme(TEXTE);
  const jouer = vivres => {
    const c = creerCarnetActe1({ lieu: 'contact' });
    let temps = 0;
    vivres.forEach((x, k) => { c.trame(lire(300 + 10 * k, x), temps, { notions: [] }); for (let q = 0; q < 3 * DUREE_LIGNE; q++) c.avancer(temps += 1); });
    return c.historique.map(l => l.id).filter(i => i === 'contact.flocon').length;
  };
  assert.equal(jouer([[330, A], [300, A]]), 0);
  assert.equal(jouer([[330, A], [0, 0], [300, A]]), 0, 'le même flocon repris n\'est pas un autre');
  assert.equal(jouer([[330, A], [835, A | B], [700, B], [900, B | C]]), 1);
});

test('163 (h) : la page le montre : la ligne en couleur d\'alerte (data-alerte), la barre à sa largeur', () => {
  const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true } }), d = hud.disposer(1400, 966, { j2: true, u1: true });
  const s = creerSuiviAzur(), sortie = {}, montrer = v => { suivreAzur(v, s); const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, 1400, 966, d.marges); hud.image(modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur: s }, sortie)); };
  const condition = role(document.body, 'objectif-condition'), barre = role(document.body, 'objectif-barre');
  montrer(lire(300, [400, A])); assert.equal(condition.getAttribute('data-alerte'), '0');
  // (refondu, décision 253 d : les secondes tenues ; forme d'avant : 40 % à deux cents S sur quatre cents)
  montrer(lire(310, [200, A], 3)); assert.equal(barre.children[0].style.width, '50%');
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `condition.textContent` tel quel)
  montrer(lire(320, [835, A | B])); assert.equal(condition.textContent.replaceAll('\u00a0', ' '), DE_PLUS(2).replaceAll('\u00a0', ' ')); assert.equal(condition.getAttribute('data-alerte'), '1'); assert.equal(barre.children[0].style.width, '0%');
  montrer(lire(390, [835, A | B])); assert.equal(condition.getAttribute('data-alerte'), '0');
  // la vraie page passe son suivi au modèle du HUD (la suite n'ouvre pas principal.js : décision 156 f)
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeHud = \{[^\n]*\bsuiviAzur\b/);
});

// (Refondu à la décision 186 (i) : la partie est de nouveau celle de l'écran, où elle l'atteint au tic 1 383, à dix près, la forme de 163. Forme d'avant :
// la conduite de 177, qui n'a pas joué cette partie, l'y menait au tic 1 240)
// (refondu, décision 253 d. Forme d'avant : la barre montait à trois cents millièmes au moins, et se vidait à cet instant)
test('163 (h) : au rejeu de la graine 14, l\'arrivée d\'Azur sur le flocon du centre se dit, et la barre ne promet rien : vide du début à la fin', () => {
  let lireM = null, dit = -1;
  const s = creerSuiviAzur(), barres = new Set();
  rejouerNeuf(14, { fin: 1500, suivre(m) {
    lireM ??= lecteurDuMonde(m); const v = lireM(); suivreAzur(v, s);
    if (v.tic % 20 !== 0 && v.tic < 1380) return;
    const p = panneau(v, s); barres.add(p.progres);
    if (p.alerte && dit < 0) { dit = v.tic; assert.match(p.condition, /^Son cœur a un flocon de plus : 2 en tout$/); }
  } });
  assert.ok(dit >= 1370 && dit <= 1390, `dit au tic ${dit}`); assert.deepEqual([...barres], [0]);
});
