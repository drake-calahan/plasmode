// Décision 168 (a) du J3 (cahier, § 0.50) : l'écran ne ment pas d'un délai. Le conseil du télégraphe écrivait « Azur mordra ici dans 10 s » ;
// il en dure 6 (donnees.js, `telegraphe` : 60 tics). Le mot lit la durée dans la donnée de la rivale, par la trame (champ 24, IA_T_EFFET), il
// ne l'écrit plus. Pour chaque délai dit par l'écran — le télégraphe d'une Morsure, la coupe annoncée, le sort d'un cœur —, le nombre affiché
// est celui de la donnée, à la seconde près, à chaque tic du compte à rebours.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-164.mjs, famille F.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { deciderRivale } from '../src/logique/rivales/rivale.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { MERCI } from '../src/logique/traiter.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCarnetActe1, dureeOuverture } from '../src/interface/carnet.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerCamera } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { couchesJ2 } from '../src/interface/lentilles.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';

const G = F.GENRES_INTENTION, DELAI = DONNEES_RIVALES.telegraphe;
// (refondu, lot T3-6, règle du directeur : l'ouverture du lieu reste le temps de lire ses mots, 9 s ici, puis le conseil sort. Forme d'avant : DUREE_LIGNE, 6 s, partout où l'on lit OUVERTURE)
const OUVERTURE = dureeOuverture(LIGNES_ACTE_I.find(l => l.id === 'contact.debut').texte);
/** Azur au contact du joueur, tout révélé : la règle y décide une Morsure au tic 4 (la scène de tests/rivale.test.mjs). */
function scene() {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const bloc = (o, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) naitre(monde, o, y * monde.L + x, 1); };
  bloc(azur, 10, 10, 12, 12); bloc(joueur, 13, 11, 13, 11); joueur.revele.fill(1);
  azur.etatJ2.prise[1] = 100; monde.contactN[11 * monde.L + 12] = 3; monde.tic = 4;
  return { monde, joueur, azur };
}
/** La trame du tic `m.tic`, écrite une fois ce tic joué, comme partie.js le fait. */
const lire = m => { const t = new ArrayBuffer(F.tailleTrame(m.L, m.H)); m.tic++; ecrireTrame(creerEcrivain(m, [t]), 0); m.tic--; const v = creerLecteur().lire(t); assert.equal(v.tic, m.tic); return v; };
const camera = creerCamera({ largeur: 60, hauteur: 40 }), DISPO = disposition(1400, 966, { j2: true, u1: true });
const nombre = (texte, re) => { const m = re.exec(texte); assert.ok(m, `« ${texte} »`); return Number(m[1]); };
const conseil = c => (c.ligne()?.id === 'contact.telegraphe' ? c.ligne().texte : null);

test('168 (a) : la règle télégraphie une Morsure, et le conseil comme l\'étiquette de l\'épingle disent son vrai délai à chaque tic, 6 s d\'abord et non 10', () => {
  const { monde, azur } = scene(), c = creerCarnetActe1({ lieu: 'contact' });
  c.trame(lire(monde), 0); c.avancer(OUVERTURE);   // (le conseil du tic 0 passe)
  assert.equal(deciderRivale(monde, azur.id, new Int32Array(8)), G.morsure);
  const { tEffet } = azur.etatJ2.telegraphes.find(t => t.genre === G.morsure), vus = [];
  assert.equal(tEffet - monde.tic, DELAI, 'la donnée de la rivale');
  for (; monde.tic < tEffet; monde.tic++) {
    const v = lire(monde), reste = (tEffet - v.tic) / 10; c.trame(v, OUVERTURE + (DELAI - 10 * reste) / 10);
    const dit = nombre(conseil(c), /^Azur mordra ici dans (\d+) s\. Double la cellule visée, ou coupe ce qui la nourrit\.$/); vus.push(dit);
    assert.equal(dit, Math.ceil(reste), `tic ${monde.tic} : à la seconde près`);
    // (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s », « Coupe d'Azur dans 3 s »
    assert.equal(nombre(couchesJ2(v, { lentille: 0 }, camera, { solidite: 0 }).epinglesRivales[0].texte, /^Azur te mord dans (\d+) s$/), dit, 'l\'étiquette et le conseil disent la même heure');
    monde.evenements.length = 0;
  }
  assert.equal(vus[0], DELAI / 10); assert.deepEqual([...new Set(vus)], [6, 5, 4, 3, 2, 1]);
});

test('168 (a) : deux Morsures annoncées, le conseil dit la première qui tombe, où que soit sa ligne dans la trame', () => {
  for (const [a, b] of [[DELAI, 25], [25, DELAI]]) {
    const { monde, azur } = scene(), c = creerCarnetActe1({ lieu: 'contact' }); c.trame(lire(monde), 0); c.avancer(OUVERTURE);
    assert.equal(deciderRivale(monde, azur.id, new Int32Array(8)), G.morsure);
    const [l, m] = azur.etatJ2.telegraphes; Object.assign(m, l); l.tEffet = monde.tic + a; m.tEffet = monde.tic + b;
    const v = lire(monde); assert.equal(couchesJ2(v, { lentille: 0 }, camera, { solidite: 0 }).epinglesRivales.length, 2, 'les deux sont à l\'écran');
    c.trame(v, OUVERTURE); assert.match(conseil(c), /^Azur mordra ici dans 3 s\./, `${a} et ${b} tics`);
  }
});

// (refondu, décision 260 a, 6 : ce qui attend plus de six secondes ne sort plus ; forme d'avant : le conseil sortait à son tour, sans son délai)
test('168 (a), 260 (a, 6) : le conseil resté trop longtemps derrière un autre ne sort pas ; à l\'écran quand l\'annonce tombe, il ne donne plus de délai ; sans un lieu montré, il attend', () => {
  const { monde, azur, joueur } = scene(), c = creerCarnetActe1({ lieu: 'contact' });
  assert.equal(deciderRivale(monde, azur.id, new Int32Array(8)), G.morsure);
  c.trame(lire(monde), 0); monde.evenements.length = 0;                      // le conseil du tic 0 est à l'écran : le sien attend son tour
  const t = azur.etatJ2.telegraphes.find(l => l.genre === G.morsure);
  monde.tic = t.tEffet + 1; t.genre = 0; t.tEffet = -1; c.trame(lire(monde), OUVERTURE); assert.ok(monde.tic > 60);
  assert.equal(conseil(c), null);
  // à l'écran quand l'annonce tombe (partie, ou parée) : le dernier délai ne reste pas
  const s = scene(), d = creerCarnetActe1({ lieu: 'contact' });
  d.trame(lire(s.monde), 0); d.avancer(OUVERTURE); deciderRivale(s.monde, s.azur.id, new Int32Array(8));
  d.trame(lire(s.monde), OUVERTURE); assert.match(conseil(d), /dans 6 s/);
  s.monde.evenements.length = 0; s.monde.tic += 20; const l = s.azur.etatJ2.telegraphes.find(x => x.genre === G.morsure); l.genre = 0; l.tEffet = -1;
  d.trame(lire(s.monde), OUVERTURE + 2); assert.equal(conseil(d), 'Azur a visé ici. Double la cellule visée, ou coupe ce qui la nourrit.');
  // une Morsure dont le lieu est dans l'ombre n'a pas d'épingle à l'écran : « ici » n'y est nulle part
  const o = scene(), e = creerCarnetActe1({ lieu: 'contact' }); o.joueur.revele.fill(0);
  e.trame(lire(o.monde), 0); e.avancer(OUVERTURE); deciderRivale(o.monde, o.azur.id, new Int32Array(8));
  e.trame(lire(o.monde), OUVERTURE); assert.equal(conseil(e), null); assert.ok(joueur);
});

test('168 (a) : la coupe annoncée et le sort d\'un cœur disent leur vrai délai, à la seconde près, à chaque tic', () => {
  const { monde, azur, joueur } = scene(), l = azur.etatJ2.telegraphes[0], r = creerRessenti(), i = 11 * monde.L + 13;
  Object.assign(l, { genre: G.coupeEtrangere, x: 13, y: 11, cible: joueur.id, tEffet: monde.tic + DELAI, x1: 13, y1: 12, acte: 1 });
  placerCoeur(monde, joueur, i);
  for (; monde.tic < l.tEffet; monde.tic += 7) assert.equal(nombre(couchesJ2(lire(monde), { lentille: 0 }, camera, { solidite: 0 }).epinglesRivales[0].texte, /^Azur te coupe dans (\d+) s$/), Math.ceil((l.tEffet - monde.tic) / 10), `coupe, tic ${monde.tic}`);
  Object.assign(l, { genre: G.sort, x: i % monde.L, y: 11, tEffet: monde.tic + DELAI, x1: -1, y1: -1 });
  monde.evenements.push({ tic: monde.tic, type: 'sortAnnonce', org: azur.id, acte: 'devorer', cible: joueur.id, tEffet: l.tEffet });
  for (let k = 0; monde.tic < l.tEffet; monde.tic += 7, k++) {
    const v = lire(monde); r.trame(v); monde.evenements.length = 0;
    const m = modeleHud({ vue: v, etat: {}, camera, disposition: DISPO, notions: ['morsure'], sorts: r.modele.sorts }).menace; assert.ok(m, `le sort est au panneau Menace, tic ${monde.tic}`);
    const dit = nombre(m.titre, /^Azur va dévorer ton cœur dans 0:(\d\d)$/), reste = (l.tEffet - monde.tic) / 10;
    assert.ok(Math.abs(dit - reste) < 1, `sort, tic ${monde.tic} : « ${m.titre} » pour ${reste} s`); if (k === 0) assert.equal(dit, DELAI / 10);
  }
});

test('168 (a) : aucun texte de l\'écran n\'écrit un délai en dur ; les « 6 s de suite » de la merci sont les pas de la règle', () => {
  const ici = new URL('../src/interface/textes/', import.meta.url);
  for (const f of readdirSync(ici)) for (const [k, ligne] of readFileSync(new URL(f, ici), 'utf8').split('\n').entries()) if (!/^\s*(\/\/|\*|\/\*)/.test(ligne)) assert.doesNotMatch(ligne.replace(/\s\/\/ .*$|\/\*.*?\*\//g, ''), /dans \d+ s\b/, `${f}, ligne ${k + 1}`);
  const dits = LIGNES_ACTE_I.filter(l => l.lieu === 'contact').map(l => texteLigne(l, { morsure: 60 })).flatMap(t => [...t.matchAll(/(\d+) s de suite/g)].map(m => Number(m[1])));
  assert.ok(dits.length >= 2); assert.deepEqual([...new Set(dits)], [MERCI.pas], 'un pas de merci par seconde');
});
