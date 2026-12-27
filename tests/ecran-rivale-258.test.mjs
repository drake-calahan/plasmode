// Lot T3-6, décision 258 (a) du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : les signes et les phrases que l'écran a pour Azur valent pour toute rivale montrée, sous son nom. La même scène, avec Azur puis avec
// Carmin : la carte, la souris, la feuille et le carnet disent la même chose, au nom près. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as V from '../src/interface/vue-ecran.js';
import { motEpingleRivale } from '../src/interface/annonces.js';
import { repasDeLaRivale } from '../src/interface/feuille-azur.js';
import { creerPression } from '../src/interface/pression.js';
import { pageDe } from './aides/signes-206.mjs';

const { celluleAzur, etatAzur, cellulesAzurVues, soucheMontree } = V;
const STOCK = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 }, AZUR = 2, CARMIN = 3;
/** Une rivale de souche `souche` : son bloc, x 28 à 32, cœur en (30, 20), un bras d'une case jusqu'au flocon en (40, 20) ; le joueur, x 14 à 18 ; `change(vue)` : ce qui y arrive. `voit` : le joueur voit la case (x, y). */
function vueDe(souche, { change = null, voit = () => true, flocons = [[40, 20, 50]] } = {}) {
  const monde = creerMonde({ largeur: 80, hauteur: 80, graine: 1, notions: ['appel', 'coupe', 'morsure', 'poussee'], nutriments: 2 }), L = monde.L;
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), elle = creerCorps(monde, { nom: 'elle' });
  for (const [x, y, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon: 1, quantite, richesse: 1.5 });
  elle.etatJ2.souche = souche; elle.etatJ2.rivale = true;
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, elle, y * L + x, 1);
  for (let x = 33; x <= 40; x++) naitre(monde, elle, 20 * L + x, 1);
  for (let y = 18; y <= 22; y++) for (let x = 14; x <= 18; x++) naitre(monde, joueur, y * L + x, 1);
  placerCoeur(monde, elle, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 16); installerLieu(monde, { nom: 'essai', fin: 7210, objectif: STOCK });
  monde.tic = 299; composerCorps(monde); for (let i = 0; i < monde.N; i++) joueur.revele[i] = voit(i % L, (i / L) | 0) ? 1 : 0;
  const tampon = new ArrayBuffer(F.tailleTrame(L, monde.H)), E = creerEcrivain(monde, [tampon]); ecrireTrame(E, 0); const v = creerLecteur().lire(tampon); if (change !== null) change(v); return v;
}
const enAzur = t => (typeof t === 'string' ? t.replace(/de Carmin/g, 'd\'Azur').replace(/Carmin/g, 'Azur') : t);
/** Tout ce que la page dit d'une vue : les mots de la carte, l'étiquette de son cœur, la phrase de la souris aux points donnés, les lignes du carnet. */
function dits(v, points = []) { const p = pageDe(v); return { mots: p.N.mots, etiquette: p.s.azur?.texte ?? null, souris: points.map(([x, y]) => p.au(x, y)), carnet: p.annonces.map(a => a.texte) }; }
const pareils = (o, points, motif) => { const a = dits(vueDe(AZUR, o), points), c = dits(vueDe(CARMIN, o), points); assert.match(JSON.stringify(a), motif); assert.match(JSON.stringify(c), new RegExp(motif.source.replace(/d'Azur/g, 'de Carmin').replace(/Azur/g, 'Carmin'))); assert.doesNotMatch(JSON.stringify(c), /Azur/); assert.deepEqual(JSON.parse(enAzur(JSON.stringify(c))), a); };

test('258 (a), écran : la rivale montrée est celle de la trame (champ 62) ; sans lui, Azur, la forme d\'avant', () => {
  assert.equal(soucheMontree(vueDe(CARMIN)), CARMIN); assert.equal(soucheMontree(vueDe(AZUR)), AZUR); assert.equal(soucheMontree({}), AZUR); const v = vueDe(CARMIN); v.rivale.fill(-1); assert.equal(soucheMontree(v), AZUR);
});

test('258 (a), écran : sa cellule, son état et ses cellules vues sont ceux de Carmin comme d\'Azur', () => {
  const cache = { voit: (x, y) => x > 33 };
  for (const o of [{}, cache]) { const a = vueDe(AZUR, o), c = vueDe(CARMIN, o); assert.ok(celluleAzur(a) >= 0); assert.equal(celluleAzur(c), celluleAzur(a)); assert.ok(cellulesAzurVues(a) > 0); assert.equal(cellulesAzurVues(c), cellulesAzurVues(a)); assert.equal(etatAzur(c), etatAzur(a)); assert.ok(etatAzur(a) >= 0); }
});

test('258 (a), écran : son cœur porte son nom, à la carte et à la souris ; hors de ta vue, son corps dit qu\'on ne le voit pas', () => {
  pareils({}, [[30, 20]], /Cœur d'Azur/); pareils({ voit: (x, y) => x > 33 }, [[36, 20]], /Azur/);
});

test('258 (a), écran : le compte de son cœur pressé dit son nom', () => {
  const presse = v => { v.voies[F.VO_PRESSION] = 3; v.voies[F.VO_PAS] = 6; v.presse.set([31, 20, 3, 40, 12, 1]); };
  const t = s => { const P = creerPression(), v = vueDe(s), w = vueDe(s, { change: presse }); v.tic = 240; P.trame(v); P.trame(w); return [P.etat.texte, P.etat.court]; };
  assert.match(t(AZUR)[0], /^Cœur d'Azur/); assert.match(t(CARMIN)[0], /^Cœur de Carmin/); assert.deepEqual(t(CARMIN).map(enAzur), t(AZUR)); pareils({ change: presse }, [[30, 20]], /Cœur d'Azur/);
});

test('258 (a), écran : affamée, son Appel sur un flocon dit qu\'elle vient y manger ; et sa feuille d\'où son cœur mange', () => {
  const l = { decompte: -1, genre: F.GENRES_INTENTION.appelGisement, x: 40, y: 20, cible: 0 }, faim = v => { v.vivres[F.VI_FAIM] = 1; };
  for (const s of [AZUR, CARMIN]) assert.equal(enAzur(motEpingleRivale(vueDe(s, { change: faim }), l, s)), 'Azur vient manger ici');
  assert.equal(motEpingleRivale(vueDe(CARMIN, { change: faim }), l, 4), null);      // une autre souche que celle dont le champ 51 dit la faim
  const r = (s, o) => repasDeLaRivale(vueDe(s, o), s, 30, 20); assert.ok(r(AZUR, {}) !== null); assert.equal(enAzur(r(CARMIN, {})), r(AZUR, {}));
  const seule = { flocons: [], change: faim }; assert.ok(r(AZUR, seule) !== null); assert.equal(enAzur(r(CARMIN, seule)), r(AZUR, seule)); assert.equal(repasDeLaRivale(vueDe(CARMIN), 4, 30, 20), null);
});
