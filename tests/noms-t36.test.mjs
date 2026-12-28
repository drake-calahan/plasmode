// Lot T3-6, ce que deux joueurs neufs ont lu à Carmin (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : « Ordre d'Azur » et « Cœur d'Azur. Cœur de Carmin. », dans un lieu où il n'y a que Carmin ; et une colonie de P
// marquée « 87 S » sur la carte, « 87 P » dans sa fiche. La trame dit la rivale dont parle l'écran dès le départ (champ 62) : un corps que la liste des souches (champ 23) ne connaît pas encore prend ce nom-là.
// Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as VUE from '../src/interface/vue-ecran.js';
import * as VISEE from '../src/interface/visee.js';
import * as LENTILLES from '../src/interface/lentilles.js';
import { creerLecteur, GENRES_INTENTION, SO_NUMERO, SO_LARGEUR, SO_LIGNES } from '../src/interface/lecteur-trame.js';
import { titreBulle } from '../src/interface/textes/titres.js';
import { nomSouche } from '../src/interface/textes/acte1.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { pageDe, cameraDe } from './aides/signes-206.mjs';

/** Une rivale en vue, une épingle à elle, et la liste des souches vide, comme aux premières secondes où un joueur neuf l'a vue ; `souche` : celle du champ 62. */
function vue(souche) {
  const v = creerLecteur().lire(trameEveil({ corps: goutte(52, 52), etrangers: [[70, 70, 2], [71, 70, 2], [70, 71, 2]], epingles: [], tic: 600, j2: { intentionsAutres: [[2, GENRES_INTENTION.poussee, 66, 66, 0, -1]] }, s1: { rivale: [2, souche] } }));
  for (let r = 0; r < SO_LIGNES; r++) assert.notEqual(v.souches[r * SO_LARGEUR + SO_NUMERO], 2, 'la liste des souches ne la connaît pas encore');
  return v;
}

test('une rivale que la liste des souches ne connaît pas encore porte le nom de celle du lieu, partout où l\'écran le lit', () => {
  for (const [s, nom] of [[3, 'Carmin'], [2, 'Azur']]) {
    const v = vue(s); for (const [ou, m] of [['vue-ecran.js', VUE], ['visee.js', VISEE], ['lentilles.js', LENTILLES]]) assert.equal(nomSouche(m.soucheDe(v, 2)), nom, `${ou}, ${nom}`);
  }
});

test('le titre d\'un signe d\'elle dit son nom à elle : son épingle, son cœur, son corps', () => {
  const v = vue(3), page = pageDe(v), dit = o => titreBulle(o.genre === 'secondAzur' ? 'secondAzur' : o.genre, page.signes.soucheDuSigne(o));
  assert.equal(dit({ genre: 'ordreAzur', wx: 66, wy: 66 }), 'Ordre de Carmin'); assert.equal(dit({ genre: 'coeurAzur', wx: 70, wy: 70 }), 'Cœur de Carmin'); assert.equal(dit({ genre: 'coeurPerdu', wx: 70, wy: 70 }), 'Cœur de Carmin, hors de vue');
  assert.equal(titreBulle('coeurAzur', pageDe(vue(2)).signes.soucheDuSigne({ genre: 'coeurAzur', wx: 70, wy: 70 })), 'Cœur d\'Azur');
});

test('un seul endroit lit la souche d\'un corps, et un seul dit Azur quand la trame ne nomme personne', () => {
  const D = new URL('../src/interface/', import.meta.url), F = readdirSync(D).filter(f => f.endsWith('.js')), lire = f => readFileSync(new URL(f, D), 'utf8');
  assert.deepEqual(F.filter(f => /(function soucheDe\b|const soucheDe = )/.test(lire(f))), ['vue-ecran.js']);
  assert.deepEqual(F.filter(f => /(\|\||:|\?\?) SOUCHE_AZUR\b/.test(lire(f))), ['vue-ecran.js']);
});

test('la lentille Flux écrit le reste d\'une colonie en P, celui d\'un flocon en S', () => {
  const carte = ['############', '#1111......#', '#1111......#', '#11........#', '#..........#', '#..........#', '#..........#', '############'];
  const v = creerLecteur().lire(fabriquerTrame({ carte, revele: true, gisements: [{ numero: 0, x: 8, y: 2, reste: 125, rayon: 1 }, { numero: 7, x: 8, y: 5, reste: 87, rayon: 1 }], j3: { retenue: [null, [1, 4, 87, 80, -1, 4]] } }));
  const { posees, cachees } = LENTILLES.etiquettesFlux(v, cameraDe(v)); assert.deepEqual([...posees, ...cachees].filter(e => e.genre === 'gisement').map(e => e.texte), ['125 S', '87 P']);
});
