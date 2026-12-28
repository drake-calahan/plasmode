// Lot T3-6, ouverture de La moisson (décisions 264, 276 h et 279 c du J3) : le lieu sort du banc. La lampe gagnée y mène ; l'adresse l'ouvre sans &banc ; la sauvegarde de La lampe reste tant que [Continuer] y mène, puisque
// l'acte II ne se sauve pas (Choix C5) : sans elle, fermer la page à Carmin renvoyait à Éveil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireAdresse, creerSeance, LIEUX_ECRAN_ACTE_II, LIEUX_BANC_ACTE_II } from '../src/jeu/page.js';
const lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'].map(n => [n, JSON.parse(readFileSync(new URL(`../src/logique/lieux/${n}.json`, import.meta.url), 'utf8'))]));

test('La moisson est ouverte : dans la liste de l\'écran, plus dans celle du banc ; l\'adresse la prend sans &banc, et la séance la joue', () => {
  assert.deepEqual([[...LIEUX_ECRAN_ACTE_II], [...LIEUX_BANC_ACTE_II]], [['carmin', 'dedale'], []]);
  const a = lireAdresse('?lieu=carmin'); assert.equal(a.lieu, 'carmin'); assert.equal(a.banc, false);
  const S = creerSeance({ lieux, lieu: 'carmin', campagne: false, titre: true }); assert.equal(S.rang(), 4); assert.equal(S.carteTitre().lieu, 'carmin');
});
test('hors banc, ?lieu=carmin et ?lieu=dedale ouvrent ce lieu, seul ; sans lieu, ou à l\'acte I, la page joue la campagne du début', () => {
  // vu sur la vraie page : l'adresse prenait le lieu, puis la séance jouait la campagne et ouvrait Éveil. L'acte I reste à la campagne : il se
  // sauve, et un lieu joué seul écraserait la partie gardée.
  for (const [q, lieu, rang] of [['?lieu=carmin', 'carmin', 4], ['?lieu=dedale', 'dedale', 8], ['', 'eveil', 0], ['?lieu=lampe', 'eveil', 0]]) {
    const a = lireAdresse(q), S = creerSeance({ lieux, graine: a.graine, campagne: a.campagne, lieu: a.lieu, titre: true });
    assert.deepEqual([S.rang(), S.carteTitre().lieu], [rang, lieu], q);
  }
  const p = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(p, /sauvegarde: !blocSession && !BANC && adresse\.campagne && enreg\.aSauvegarde\(\)/);
});
test('la page garde la sauvegarde de La lampe quand la carte de fin de l\'acte I mène à Carmin, et ne l\'efface qu\'avec [Rejouer l\'acte]', () => {
  const p = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(p, /if \(carte\.genre === 'acte'\) \{ ecranJ2\.finActe\(carte\); if \(!carte\.boutons\.includes\('continuer'\)\) enreg\.effacer\(\); \}/);
  assert.match(p, /rejouerActe: \(\) => \{ seance\.rejouerActe\(\); enreg\.effacer\(\);/);
});
