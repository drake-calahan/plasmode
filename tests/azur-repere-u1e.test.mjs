// Lot U1e du J3, corrections après contre-épreuve (contre-u1e.md, m1 ; décision 138 b). Le repère « Azur » (anneau en
// pointillé et étiquette sur son départ) se pose tant qu'aucune cellule d'Azur n'est révélée, sauf si le champ 23 la dit
// non vivante. Mais après Dévorer, Azur n'a plus de cellule et sa ligne du champ 23 redevient VIDE (Choix 7 de lot-u1e.md :
// SO_DEVOREE n'est jamais écrit) : etatAzur rend −1, comme pour une souche jamais vue, et le repère revenait sur son
// départ, sous le voile de la carte de fin (contact-30-fin du banc final-2 ; sonde de la contre-épreuve sur le journal du
// banc, graine 2, tic 2 880 : etat −1, repere vrai, choix 'devoree'). La trame seule ne distingue pas « jamais vue » de
// « morte, ligne vidée » ; le suivi d'Azur (creerSuiviAzur, suivreAzur), qui lit toutes les trames, le sait.
// La vraie partie : le journal du Scripté à Premier contact, graine 2 (tests/donnees/j2-contact-g2.json, J2-45), rejoué
// trame par trame ; Azur vue au tic 844, dévorée au tic 3 240 (la dernière trame : ligne VIDE, aucune cellule).
// Attendu : repereAzur(vue, suivi, depart) rend le départ tant qu'Azur n'a pas été vue, ou qu'elle est vue vivante ; null
// une fois dévorée ou morte (choix 'devoree' ou 'aucune', ou vue puis sa ligne vide) ; et la scène, avec ce qu'il rend,
// n'a plus de repère après Dévorer.
// Mutations qui doivent faire échouer ces essais : repereAzur rend toujours le départ (la forme d'avant : principal.js passe
// lieuEcran.azur sans regarder le suivi) ; repereAzur ignore le suivi (null seulement si le champ 23 dit morte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import * as VE from '../src/interface/vue-ecran.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const J = lire('./donnees/j2-contact-g2.json');
// (S1 § 0.4 : le journal rejoué a été enregistré avant les données S1 du lieu ; ancienne forme : lire('…/contact.json') tel quel)
const LIEU = sansS1(lire('../src/logique/lieux/contact.json'));
const DEPART = ecranDuLieu(LIEU).azur;
function camera(v) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, 823, 707); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
// la partie rejouée trame par trame, le suivi d'Azur lu à chaque trame comme principal.js ; rend les vues aux tics voulus
let PARTIE = null;
function partie() {
  if (PARTIE) return PARTIE;
  const P = creerPartie(LIEU, { graine: J.graine, journal: J.journal }), L = creerLecteur(), s = VE.creerSuiviAzur();
  const vues = new Map(), suivis = new Map(), garder = new Set([0, 843, 844, 2000, 3239, 3240]);
  for (let t = 0; t < J.duree; t++) {
    avancerPartie(P, 1);
    const T = prendreTrame(P), v = L.lire(T.buffer.slice(0));
    rendreTrame(P, T.buffer);
    VE.suivreAzur(v, s);
    if (garder.has(v.tic)) { vues.set(v.tic, v); suivis.set(v.tic, { ...s }); }
  }
  return (PARTIE = { vues, suivis });
}

test('U1e (m1 de contre-u1e) : la vraie partie (Scripté, graine 2) : Azur vue au tic 844, dévorée au tic 3 240, sa ligne du champ 23 vide après', () => {
  const { vues, suivis } = partie();
  assert.equal(VE.etatAzur(vues.get(843)), -1, 'jamais vue au tic 843');
  assert.ok(VE.etatAzur(vues.get(844)) >= 0 && VE.celluleAzur(vues.get(844)) >= 0, 'vue au tic 844');
  const v = vues.get(3240);
  assert.equal(VE.etatAzur(v), -1, 'après Dévorer, la ligne d\'Azur est vide');
  assert.ok(VE.celluleAzur(v) < 0, 'aucune cellule');
  assert.equal(suivis.get(3240).choix, 'devoree');
  // le défaut, tel que principal.js le faisait (le départ passé tel quel à la scène) : le repère revient après Dévorer
  const a = scene(v, {}, camera(v), { u1: true, azur: DEPART }).azur;
  assert.ok(a && a.repere === true, 'le départ passé tel quel : la scène pose le repère (la toile ne voit que la trame)');
});

test('U1e (m1 de contre-u1e) : plus de repère « Azur » après Dévorer (la vraie trame du tic 3 240) ; le repère avant qu\'elle soit vue, l\'anneau quand elle l\'est', () => {
  assert.equal(typeof VE.repereAzur, 'function', 'repereAzur(vue, suivi, depart) exporté par vue-ecran.js');
  const { vues, suivis } = partie();
  // après Dévorer : ni départ ni repère
  const v = vues.get(3240), s = suivis.get(3240);
  assert.equal(VE.repereAzur(v, s, DEPART), null, 'dévorée : plus de départ');
  assert.equal(scene(v, {}, camera(v), { u1: true, azur: VE.repereAzur(v, s, DEPART) }).azur, null, 'dévorée : plus de repère');
  // vue puis sa ligne vide, sans geste lu (une trame perdue) : morte, plus de repère
  assert.equal(VE.repereAzur(v, { org: 2, choix: null }, DEPART), null, 'vue, puis ligne vide : plus de départ');
  // morte sans être dévorée
  assert.equal(VE.repereAzur(v, { org: 2, choix: 'aucune' }, DEPART), null, 'morte : plus de départ');
  // avant d'être vue : le repère sur son départ, comme 138 (b) le veut
  for (const t of [0, 843]) {
    const w = vues.get(t), a = scene(w, {}, camera(w), { u1: true, azur: VE.repereAzur(w, suivis.get(t), DEPART) }).azur;
    assert.equal(VE.repereAzur(w, suivis.get(t), DEPART), DEPART, `tic ${t} : le départ`);
    assert.ok(a && a.repere === true, `tic ${t} : le repère`);
  }
  // vue : l'anneau de sa cellule (pas de repère)
  const w = vues.get(2000), a = scene(w, {}, camera(w), { u1: true, azur: VE.repereAzur(w, suivis.get(2000), DEPART) }).azur;
  assert.ok(a && a.repere === false, 'tic 2 000 : l\'anneau de la cellule vue');
});
