// Décision 181 (a, b, c) du J3 (cahier du J3, § 0.63) : trois mots de S1-2e que le directeur a tranchés. (a) « A faim » reste au cœur dont le Trésor est
// vide et dont le corps ne gagne rien (163 k, aFaim) ; un cœur qui part parce qu'il lui
// arrive peu de sucre dit cela (refondu à la décision 183 (d), § 0.65 ; forme d'avant : « Plus rien à manger ici : … », faux 38 pouls sur 102 dans les
// parties des joueurs neufs, un flocon garni tout près du cœur : tools/sondes/mot-coeur-183.mjs). (b) « Il part dans N
// pouls » se dit à partir de la deuxième faim de suite : à la première, l'annonce se démentait au pouls suivant. (c) Dans un aperçu, l'Entretien et les
// Pertes se disent en mots, « 1 S de moins », « 1 S de plus » ; le Revenu et les Échanges gardent leur signe.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs (D).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { marcheDuCoeur } from '../src/interface/vue-ecran.js';
import { additionNommee, effetNomme } from '../src/interface/textes/eveil.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { lecteurDuMonde, rejouerNeuf } from './aides/rejeu-neuf.mjs';

const net = t => t.replaceAll('\u00a0', ' ');
const RIEN = 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit', RIEN_COURT = 'Ton cœur part manger', RIEN_DEPART = 'Peu de sucre arrive ici : ton cœur part dans 6 s';
const FAIM = 'Ton cœur a faim : il part vers ce qui te nourrit', FAIM_COURT = 'Ton cœur a faim : il part manger', FAIM_DEPART = 'Ton cœur a faim : il part dans 6 s';
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 52, 66, 40)];
/** Un cœur en marche (`faim` ≥ 3, sa cible) ou à la veille de marcher (`faim` 1 ou 2, l'échéance du champ 48). */
const lire = ({ tresor = 10, surplus = 20, faim = 5, tic = 300 } = {}) => F.creerLecteur().lire(trameEveil({ corps: CORPS, tic, bilan: { S: { surplus } },
  coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [60, 0, 0], faim, ...(faim >= 3 ? { cible: [66, 40] } : {}) }], s1: { echeances: [[4, 240, 420 - 60 * Math.min(faim, 3) + 59, 52, 52, Math.min(faim, 3)]] } }));
const fleche = (v, L, H) => net(scene(v, { lentille: 0 }, cameraDe(v, L, H)).fleche.texte);
const depart = v => { const r = creerRessenti(); r.trame(v); return r.modele.coeurs.map(c => net(c.texte)); };

test('181 (a) : un cœur en marche ne dit « a faim » que le Trésor vide et le corps sans gain ; sinon, que peu de sucre arrive là ; en route, avant le départ, et au téléphone', () => {
  // aux nombres que l'écran montre, comme 163 (k) : moins d'un demi S est un Trésor vide, un gain nul
  for (const [tresor, surplus, faim] of [[10, 20, false], [5, 20, false], [10, -3, false], [0, 20, false], [0.6, 0, false], [0, 0.6, false], [0, -3, true], [0.4, 0.4, true]]) {
    const v = lire({ tresor, surplus }), ou = `Trésor ${tresor}, gain ${surplus}`;
    assert.equal(fleche(v), faim ? FAIM : RIEN, ou); assert.equal(fleche(v, 390, 844), faim ? FAIM_COURT : RIEN_COURT, `${ou}, au téléphone`);
    assert.deepEqual(depart(lire({ tresor, surplus, faim: 2 })), [faim ? FAIM_DEPART : RIEN_DEPART], `${ou}, avant son premier pas`);
  }
  for (const t of [RIEN, RIEN_COURT, RIEN_DEPART]) assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
});

test('181 (a) : avant le départ, sans place pour le mot long, le court le dit : « Ton cœur part dans 6 s »', () => {
  const v = lire({ faim: 2 }), r = creerRessenti(); r.trame(v);
  const poser = L => { const c = cameraDe(v, L, 844); return placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 8 * t.length }).etiquettes.filter(e => e.genre === 'faim').map(e => net(e.texte)); };
  assert.deepEqual(poser(1400), [RIEN_DEPART]); assert.deepEqual(poser(360), ['Ton cœur part dans 6 s']);   // (« 6 s » tient à 390 ; avant, « 1 pouls » n'y tenait pas)
});

/** Ses deux parties, rejouées une fois : à chaque tic, ce que la carte dit du cœur, et ce que la trame en porte. */
let releve = null;
function sesParties() {
  if (releve !== null) return releve;
  releve = [];
  for (const [graine, fin] of [[21, 3300], [22, 3100]]) {
    let lire = null, camera = null; const r = creerRessenti();
    rejouerNeuf(graine, { joueur: 'e', fin, suivre(m) {
      lire ??= lecteurDuMonde(m); const v = lire(), C = v.coeurs; r.trame(v); camera ??= cameraDe(v);
      const f = scene(v, { lentille: 0 }, camera).fleche;
      releve.push({ graine, tic: v.tic, faim: C[F.CO_FAIM], tresor: C[F.CO_TRESOR], gain: v.bilan[F.BI_SURPLUS], marche: v.chemins[F.CM_PAS] > 0, feuille: marcheDuCoeur(v, 0),
        dits: [...r.modele.coeurs.map(c => net(c.texte)), ...(f !== null && f.trait ? [net(f.texte)] : [])] });
    } });
  }
  return releve;
}

test('181 (a) : ses deux parties — la carte dit « a faim » quand son Trésor est vide et que rien n\'entre, « Peu de sucre arrive ici » sinon', () => {
  const vus = { rien: 0, faim: 0 };
  for (const o of sesParties()) for (const t of o.dits) {
    const vide = o.tresor < 0.5 && o.gain < 0.5; vus[vide ? 'faim' : 'rien']++;
    assert.equal(/a faim/.test(t), vide, `graine ${o.graine}, tic ${o.tic} : « ${t} », Trésor ${o.tresor}, gain ${o.gain}`); assert.equal(/^Peu de sucre arrive ici/.test(t), !vide);
  }
  assert.ok(vus.rien > 500 && vus.faim > 200, JSON.stringify(vus));
});

test('181 (b) : ses deux parties — « il part dans » ne se dit pas à la première faim, démentie un pouls plus tard à 4:24 (graine 21) et 5:00 (graine 22) ; à la deuxième de suite, il se dit, et le cœur part au pouls suivant', () => {
  const R = sesParties(), dire = o => o.dits.some(t => /part dans/.test(t)), un = R.filter(o => o.faim === 1), deux = R.filter((o, k) => o.faim === 2 && o.tic > 600 && R[k - 1].faim === 1);
  assert.ok(un.filter(o => o.tic > 600).length >= 200, `${un.length} tics de première faim`);
  assert.deepEqual(un.filter(o => dire(o) || o.feuille !== null).map(o => [o.graine, o.tic]).slice(0, 3), [], 'ni sur la carte, ni à la feuille du cœur');
  assert.deepEqual(deux.map(o => [o.graine, o.tic, dire(o), R.find(q => q.graine === o.graine && q.tic === o.tic + 60).marche]), [[21, 3179, true, true], [22, 1499, true, true]]);
});

test('181 (c) : dans un aperçu, une dépense qui baisse se dit « de moins », une qui monte « de plus » ; le Revenu et les Échanges gardent leur signe ; l\'Économie ne change pas', () => {
  const dit = (...t) => net(effetNomme(...t));
  assert.equal(dit(0, 1, 1, 0), 'Entretien : 1 S de moins · Pertes : 1 S de moins', 'sa coupe de 6:33, graine 21 (forme d\'avant : « effet : Entretien + 1 · Pertes + 1 »)');
  assert.equal(dit(23, -8, -1, -2), 'effet : Revenu + 23 · Entretien : 8 S de plus · Pertes : 1 S de plus · Échanges − 2');
  assert.equal(dit(0, -2.4, 0, 1), 'Entretien : 2 S de plus · Échanges + 1');
  assert.equal(dit(0, 0, 0, -1), 'effet : Échanges − 1'); assert.equal(dit(0.3, -0.4, 0, 0), 'effet : ton sucre ne change pas');
  assert.equal(net(additionNommee({ revenu: 28, entretien: -16, pertes: -3, echanges: 0 })), 'Revenu + 28 · Entretien − 16\nPertes − 3 · Échanges ± 0');
  for (const t of [dit(3, 1, -2, 1), dit(0, 1, 0, 0)]) assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
});
