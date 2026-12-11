// La sauvegarde de la page (cahier du J1, § 3.8, lot C) : tous les 100 tics, copierEtat dans l'un de deux tampons
// préalloués ; écriture atomique (nouvelle clé, somme vérifiée au format PLSM, bascule, ancienne gardée), comprimée et
// rangée de façon asynchrone ; à la page cachée, la queue du journal part de façon synchrone dans la mémoire locale, avec
// la clé de la dernière sauvegarde complète ; la reprise appelle restaurerPartie(source, sauvegarde, { queue }). Tout
// accès au stockage est gardé : sans stockage, pas de [Continuer], et rien ne lève.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, soumettreJoueur, restaurerPartie, empreintePartie, journal } from '../src/jeu/partie.js';
import { creerStockage, supportMemoire } from '../src/jeu/stockage.js';
import { creerEnregistrement, PERIODE } from '../src/jeu/enregistrement.js';

const EVEIL = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

function memoireLocale() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, m };
}
// joue n tics un par un, en appelant l'enregistrement après chacun (comme la boucle de la page)
function jouer(P, n, E) { for (let i = 0; i < n; i++) { avancerPartie(P, 1); if (E) E.apresTic(P); } }

test('enregistrement : sauvegarde tous les 100 tics, page cachée, reprise identique à la partie sans interruption', async () => {
  assert.equal(PERIODE, 100);
  const support = supportMemoire(), memoire = memoireLocale();
  const E = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'eveil' });
  assert.equal(E.disponible(), true);
  assert.equal(E.aSauvegarde(), false);
  const P = creerPartie(EVEIL, { graine: 2 });
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' });
  jouer(P, 250, E);
  await E.attendre();
  const cles = await support.lister();
  // deux sauvegardes faites (tics 100 et 200), la plus récente désignée, l'ancienne gardée
  assert.equal(cles.filter(c => c.startsWith('eveil.')).length, 2, cles.join(', '));
  assert.equal(E.aSauvegarde(), true);
  assert.equal(E.derniere().tic, 200);
  // des commandes après la dernière sauvegarde : seule la queue du journal les garde
  soumettreJoueur(P, { type: 'appeler', x: 72, y: 30, typeAppel: 'gisement' });
  jouer(P, 30, E);
  soumettreJoueur(P, { type: 'appeler', x: 27, y: 77, typeAppel: 'etendue' });
  jouer(P, 5, E);
  E.cacher(P);
  const q = JSON.parse(memoire.getItem('plasmode.v2.queue.eveil'));
  assert.equal(q.cle, E.derniere().cle);
  assert.equal(q.queue.length, 2);
  // la reprise, dans une « page neuve »
  const E2 = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'eveil' });
  assert.equal(E2.aSauvegarde(), true);
  const r = await E2.charger();
  assert.ok(r.sauvegarde instanceof ArrayBuffer);
  const R = restaurerPartie(EVEIL, r.sauvegarde, { queue: r.queue });
  jouer(R, 600 - 200, null);
  jouer(P, 600 - 285, null);
  assert.equal(empreintePartie(R), empreintePartie(P));
  assert.deepEqual(journal(R).slice(-2), journal(P).slice(-2));
});

test('enregistrement : une sauvegarde corrompue n\'est pas désignée ; la précédente reste lisible', async () => {
  const support = supportMemoire(), memoire = memoireLocale();
  const E = creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'eveil' });
  const P = creerPartie(EVEIL, { graine: 1 });
  jouer(P, 100, E);
  await E.attendre();
  const bonne = E.derniere();
  // le support abîme les octets écrits ensuite : la vérification refuse la bascule
  const ecrire = support.ecrire;
  support.ecrire = async (cle, o) => { const c = new Uint8Array(o); if (cle.startsWith('eveil.')) c[c.length >> 1] ^= 0xff; return ecrire(cle, c); };
  jouer(P, 100, E);
  await E.attendre();
  assert.deepEqual(E.derniere(), bonne);
  support.ecrire = ecrire;
  const r = await creerEnregistrement({ stockage: creerStockage(support), memoire, nom: 'eveil' }).charger();
  const R = restaurerPartie(EVEIL, r.sauvegarde, { queue: r.queue });
  assert.equal(R.monde.tic, 100);
});

test('enregistrement : sans stockage ni mémoire, rien ne lève et il n\'y a pas de [Continuer]', async () => {
  const jette = () => { throw new Error('refusé'); };
  const memoire = { getItem: jette, setItem: jette, removeItem: jette };
  const stockage = { ecrire: async () => { throw new Error('refusé'); }, lire: async () => { throw new Error('refusé'); }, supprimer: async () => {}, lister: async () => [] };
  for (const o of [{ stockage: null, memoire: null }, { stockage, memoire }]) {
    const E = creerEnregistrement({ ...o, nom: 'eveil' });
    const P = creerPartie(EVEIL, { graine: 1 });
    jouer(P, 120, E);
    await E.attendre();
    E.cacher(P);
    assert.equal(E.aSauvegarde(), false);
    assert.equal(await E.charger(), null);
  }
});

test('enregistrement : la copie ne réserve rien après la première (deux tampons préalloués)', () => {
  const E = creerEnregistrement({ stockage: null, memoire: null, nom: 'eveil', periode: 1 });
  const P = creerPartie(EVEIL, { graine: 1 });
  jouer(P, 3, E);
  const tampons = E.tampons();
  assert.equal(tampons.length, 2);
  jouer(P, 4, E);
  assert.deepEqual(E.tampons(), tampons);
  assert.ok(E.mesures().copies >= 7 && E.mesures().copie.moy >= 0);
});

test('enregistrement : la partie reste opaque (§ 3.3) — aucun champ interne lu (monde, journal), seulement le contrat', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/jeu/enregistrement.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(source, /\bP\s*\.\s*(monde|journal|tampons|lecteur)\b/, 'un champ interne de la partie est lu');
});
