// Décision 208 (b 5) du J3 (cahier, § 0.90), lot T2b-4, et les réponses du 26/12 : les mots du jeu. Un pouls est un débit ou un moment (« 3 S par pouls », « au prochain pouls ») ; une
// durée se dit en secondes, partout : « dans 3 pouls » ne disait rien à qui ne sait pas qu'un pouls dure six secondes. Le bouton s'appelle toujours « Lame » : un bouton qui change
// de nom fait douter du nom. Un passage fermé dit par quoi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { combat, resteDe, verrouille, consequencesFantome } from '../src/interface/textes/ressenti.js';
import { decompteVerrou, decomptePose, attentePouls, phraseFaim, etiquetteDepart, departCourt } from '../src/interface/textes/eveil.js';
import { effetRetracter, aideOrdre, LAME_SANS_APPEL } from '../src/interface/textes/ordres.js';
import { tombeDans } from '../src/interface/textes/acte1.js';
import { creerBarre, STYLE_BARRE } from '../src/interface/barre.js';
import { creerDocument, chercher, role } from './aides/dom.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), SRC = new URL('../src/', import.meta.url);
/** Les chaînes écrites dans un module, commentaires ôtés. */
const code = t => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|[^:'"`])\/\/ .*$/, '$1')).join('\n');

test('208 b, 5 : aucune durée ne se dit en pouls, dans aucun texte du jeu', () => {
  // « Fantôme 10 pouls » est un nom provisoire que l'écran remplace (RENOMMAGES_ARRETES : « Lire »)
  const vus = [], lire = (dossier, noms) => { for (const n of noms) for (const [k, l] of code(readFileSync(new URL(dossier + n, SRC), 'utf8')).split('\n').entries()) for (const m of l.replaceAll('Fantôme 10 pouls', '').matchAll(/(\d|\}|\b(?:un|une|deux|trois|quelques|plusieurs|des|cinq|dix))[\s\u00a0]pouls\b/g)) vus.push(`${n}, ligne ${k + 1} : ${l.slice(Math.max(0, m.index - 30), m.index + 12)}`); };
  lire('interface/textes/', readdirSync(new URL('interface/textes/', SRC))); lire('interface/', readdirSync(new URL('interface/', SRC)).filter(n => n.endsWith('.js'))); lire('jeu/', ['page.js', 'principal.js']);
  assert.deepEqual(vus, []);
});
// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « Reste d'Azur : il use encore ce qui le touche », « Reste d'Azur : coupé de son cœur, il tombe en moins de 36 s »)
test('208 b, 5 : les mêmes temps, en secondes ; ce que le jeu arrondit au-dessus se dit « en moins de »', () => {
  const C = { n: 2, soi: true, miennes: 1, leurs: 0, souche: 2 }, dits = [combat(C), combat(C, true), tombeDans(3), tombeDans(1, false), resteDe(2, 4), resteDe(2, 6, false), resteDe(2, 0)].map(net);
  assert.deepEqual(dits, ['Ta cellule tombe en moins de 12 s contre Azur', 'Ta cellule contre Azur : 12 s', 'Ta cellule tombe en moins de 18 s', 'Une cellule à elle tombe en moins de 6 s', 'Bras coupé d\'Azur : il use encore ce qui le touche, et tombe en moins de 24 s', 'Bras coupé d\'Azur : il tombe en moins de 36 s', 'Bras coupé d\'Azur : il use encore ce qui le touche']);
  assert.deepEqual([decompteVerrou(60), decompteVerrou(41), decompteVerrou(1), decomptePose(60), decomptePose(23), attentePouls(20)].map(net), ['Appel libre dans 6 s', 'Appel libre dans 5 s', 'Appel libre dans 1 s', 'ton Appel se pose dans 6 s', 'ton Appel se pose dans 3 s', 'Premier pouls dans 4 s']);
  assert.equal(net(phraseFaim(2, { secondes: 9 })), 'Ton cœur va suivre ce qui te nourrit : il part dans 9 s.'); assert.equal(net(etiquetteDepart(9)), 'Ton cœur a faim : il part dans 9 s'); assert.equal(net(departCourt(4)), 'Ton cœur part dans 4 s');
  assert.equal(net(verrouille(24)), 'verrouillé · 24 s'); assert.equal(net(effetRetracter(26, 11)), 'Rétracter : 26 cellules, 11 S reviennent dans ton corps en 18 s'); /* (refondu, décision 254 c, 4, lot T3-5 : où va ce S) formes d'avant : « Rétracter : 26 cellules te rendent 11 S en 18 s » ; (T3-2) « 26 cellules rendent 11 S en 18 s », sous « Rétracter · Pertes : 3 S de plus » */ assert.equal(net(consequencesFantome({ jeton: 2 })), 'Appel bloqué 12 s');
});

const PHRASE = 'Sans Appel libre, la Lame ne coupe que ton corps.';
function barre() {
  const document = creerDocument(), parent = document.createElement('div'); document.body.appendChild(parent);
  const b = creerBarre({ document, parent, controle: { bouton() {} }, placer() {} }); b.disposer({ places: { cases: { lame: {}, route: {} }, aide: {} } }, [{ nom: 'lame', ouverte: true }, { nom: 'route', ouverte: true }]);
  const ligne = role(parent, 'ligne-ordre'), lame = role(parent, 'ordre-lame'), etat = { arme: null, lame: false, jalons: [] };
  return { b, lame, etat, mot: () => net(chercher(lame, e => e.className === 'mot')[0].textContent), dit: () => (ligne.hidden ? null : net(role(parent, 'aide-ordre').textContent)) };
}
test('réponse du 26/12 : le bouton s\'appelle toujours « Lame » ; sans Appel libre, il garde ses tirets, et son nom entier pour un lecteur d\'écran', () => {
  const { b, lame, etat, mot } = barre(); for (const libres of [2, 0, 1, 0]) { b.image(etat, false, libres); assert.equal(mot(), 'Lame', `${libres}`); assert.equal(lame.getAttribute('data-prive') ?? '0', libres > 0 ? '0' : '1'); assert.equal(net(lame.getAttribute('aria-label') ?? 'Lame'), libres > 0 ? 'Lame' : 'Lame, 0 Appel libre', '(refondu, décision 249 c, T2b-19 ; forme d\'avant : « Lame, sans Appel libre »)'); }
  assert.match(STYLE_BARRE, /data-prive="1"\] \{ border-style: dashed/); assert.equal(LAME_SANS_APPEL.mot, undefined);
});
test('réponse du 26/12 : la phrase vient à la ligne du bas, au survol, au clavier et à l\'armement ; avec un Appel libre, elle n\'y est pas', () => {
  const { b, lame, etat, dit } = barre(), image = (libres, o = {}) => { b.image({ ...etat, ...o }, false, libres); return dit(); };
  assert.equal(image(0), null, 'au repos, rien');
  for (const [vient, part] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) {
    lame.declencher(vient, { pointerType: 'mouse' }); assert.equal(image(0), PHRASE, vient); assert.equal(image(1), null, `${vient} : avec un Appel, la Lame n'a rien à en dire`);
    assert.match(image(0, { arme: 'route' }), /^Route/, 'un ordre armé garde sa ligne'); lame.declencher(part, { pointerType: 'mouse' }); assert.equal(image(0), null, part);
  }
  assert.equal(image(0, { lame: true }), PHRASE, 'armée'); assert.equal(net(aideOrdre({ lame: true, jalons: [] }, 0).texte), PHRASE);
  // un doigt posé n'est pas un survol : il l'arme, ou rien
  lame.declencher('pointerenter', { pointerType: 'touch' }); assert.equal(image(0), null);
});

test('204 a : ce qui pousse du corps s\'appelle un bras, partout ; « branche » ne se dit plus, sauf de la Fourche', () => {
  // seules les chaînes montrées comptent : ni les noms de champs (`branches`), ni les commentaires ; lexique.js est la liste des mots permis
  const vus = [];
  for (const n of readdirSync(new URL('interface/textes/', SRC)).filter(f => f !== 'lexique.js')) for (const l of code(readFileSync(new URL(`interface/textes/${n}`, SRC), 'utf8')).split('\n'))
    for (const m of l.matchAll(/(['`])((?:\\.|(?!\1).)*)\1/g)) if (/(^|[^$\w.{])[Bb]ranches?(?!\w|\))/.test(m[2])) vus.push(m[2]);
  assert.deepEqual(vus, ['trois branches à environ 120°']);
});
