// Lot T3-6, décision 258 (b) et (c) du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : le champ 62 de la trame dit de quelle rivale parle l'écran, vers quel flocon elle avance, lequel elle a atteint, et si ta
// colonie est encore reliée à ton cœur. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { poserColonie } from '../src/logique/retenue.js';
import { stockCompte } from '../src/logique/lieux/objectifs-acte2.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const STOCK = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 }, AZUR = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } }, CARMIN = 3, TIC = 400;

/**
 * Au tic 400 : une rivale (son bloc, x 78 à 82, cœur en (80, 20), un bras d'une case vers la gauche jusqu'à x = `bout`, une case tous les `pas` tics), le joueur (son bloc, x 4 à 8, un bras jusqu'à la
 * colonie (24, 20)). `vu` : le joueur voit tout.
 */
function scene({ souche = CARMIN, objectif = STOCK, flocons = [[40, 20, 50]], bout = 50, pas = 20, vu = false, sans = false, colonie = true } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'], nutriments: 2 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), L = monde.L, elle = sans ? null : creerCorps(monde, { nom: 'elle' });
  for (const [x, y, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon: 2, quantite, richesse: 1.5 });
  if (colonie) { poserGisement(monde, { k: 1, x: 24, y: 20, rayon: 2, quantite: 8, richesse: 1.5 }); poserColonie(monde, flocons.length + 1, { capacite: 120, taux: 0.15 }); }
  if (elle) {
    elle.etatJ2.souche = souche; elle.etatJ2.rivale = true;
    for (let y = 18; y <= 22; y++) for (let x = 78; x <= 82; x++) naitre(monde, elle, y * L + x, 1);
    for (let x = 77; x >= bout; x--) naitre(monde, elle, 20 * L + x, 1);
    for (let a = 0; a < elle.n; a++) { const i = elle.liste[a], x = i % L; monde.ne[i] = x >= 78 ? 0 : Math.max(0, TIC - pas * (x - bout)); }
  }
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, y * L + x, 1);
  if (colonie) for (let x = 9; x <= 24; x++) naitre(monde, joueur, 20 * L + x, 1);
  if (elle) placerCoeur(monde, elle, 20 * L + 80); placerCoeur(monde, joueur, 20 * L + 6);
  if (objectif !== null) installerLieu(monde, { nom: 'essai', fin: 7210, objectif });
  monde.tic = TIC; composerCorps(monde); if (vu) joueur.revele.fill(1);
  return { monde, joueur, elle, L, ix: (x, y) => y * L + x };
}
const lire = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };
const venues = v => { const r = []; for (let b = 0; b < v.venues.length; b += F.VN_LARGEUR) if (v.venues[b + F.VN_NUMERO] >= 0) r.push(Array.from(v.venues.subarray(b, b + F.VN_LARGEUR))); return r; };
const colonies = v => { const r = []; for (let b = 0; b < v.colonies.length; b += F.CN_LARGEUR) if (v.colonies[b + F.CN_NUMERO] >= 0) r.push(Array.from(v.colonies.subarray(b, b + F.CN_LARGEUR))); return r; };
const { vient, bord, dessus } = F.ETATS_VENUE ?? {}, { sans, reliee, coupee } = F.ETATS_COLONIE ?? {};

test('258 (b), champ 62 : la forme, la place et la taille ; docs/v2/trame.md le dit', () => {
  for (const [W, H] of [[104, 104], [114, 114]]) {
    const d = F.disposition(W, H), c = d.champs.at(-1), N = W * H;
    assert.equal(c.numero, 62); assert.equal(c.nom, 'venues'); assert.equal(c.decalage, 80 * N + 20208); assert.equal(c.longueur, 296); assert.equal(d.taille, 80 * N + 20504);
    assert.deepEqual(c.parties.map(p => (typeof p === 'string' ? p : p.nom)), ['rivale', 'venues', 'colonies']);
    assert.deepEqual([d.parties.rivale, d.parties.venues, d.parties.colonies].map(p => [p.type, p.lignes, p.largeur]), [['Int32', 1, F.RI_LARGEUR], ['Int32', F.VN_LIGNES, F.VN_LARGEUR], ['Int32', F.CN_LIGNES, F.CN_LARGEUR]]);
  }
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['`rivale`', '`venues`', '`colonies`', '80·N + 20 504 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('258 (a), champ 62 : la rivale montrée, son numéro et sa souche ; Azur ou Carmin, en vue ou non ; −1 sans elle', () => {
  assert.deepEqual(Array.from(lire(scene()).rivale), [2, CARMIN]);
  assert.deepEqual(Array.from(lire(scene({ souche: 2, objectif: AZUR })).rivale), [2, 2]);
  const v = lire(scene({ sans: true })); assert.deepEqual(Array.from(v.rivale), [-1, -1]); assert.deepEqual(venues(v), []);
});

test('258 (b), champ 62 : elle avance vers un flocon (six cases gagnées en 20 s, à 16 cases ou moins), même hors de ta vue ; elle est au bord ; elle est dessus', () => {
  // une case toutes les 2 s : dix cases en 20 s ; le bout de son bras à 16 cases du flocon, puis à 17
  assert.deepEqual(venues(lire(scene({ bout: 56 }))), [[0, vient, 0, 0, 1]]); assert.deepEqual(venues(lire(scene({ bout: 57 }))), []);
  // six cases en 20 s : elle vient ; cinq : non
  assert.deepEqual(venues(lire(scene({ bout: 50, pas: 34 }))), [[0, vient, 0, 0, 1]]); assert.deepEqual(venues(lire(scene({ bout: 50, pas: 40 }))), []);
  // à cinq cases, au bord, qu'elle avance ou non ; à six, il faut qu'elle avance
  assert.deepEqual(venues(lire(scene({ bout: 45, pas: 400 }))), [[0, bord, 0, 0, 1]]); assert.deepEqual(venues(lire(scene({ bout: 46, pas: 400 }))), []);
  // sur une de ses cases : dessus
  assert.deepEqual(venues(lire(scene({ bout: 42 }))), [[0, dessus, 0, 0, 1]]);
  // un flocon plus près de son cœur que du tien le dit : (43, 20) est à 37 cases des deux, (44, 20) à 38 et 36
  assert.deepEqual(venues(lire(scene({ bout: 53, flocons: [[43, 20, 50]] }))), [[0, vient, 0, 0, 1]]); assert.deepEqual(venues(lire(scene({ bout: 53, flocons: [[44, 20, 50]] }))), [[0, vient, 0, 0, 0]]);
  // un flocon vide n'attire pas un mot
  const s = scene({ bout: 50 }); for (let k = 0; k < s.monde.K; k++) for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === 1) s.monde.reserve[k][i] = 0; s.monde.etat.gisements[1].reste = 0; assert.deepEqual(venues(lire(s)), []);
  // ce qui n'est plus relié à son cœur ne vient nulle part
  const c = scene({ bout: 50 }); mourir(c.monde, c.elle, c.ix(70, 20)); composerCorps(c.monde); for (let a = 0; a < c.elle.n; a++) { const i = c.elle.liste[a]; if (i % c.L < 70) c.monde.tDelie[i] = 3; } assert.deepEqual(venues(lire(c)), []);
  // avant 20 s, on ne sait pas si elle avance
  const t = scene({ bout: 50 }); t.monde.tic = 150; assert.deepEqual(venues(lire(t)), []);
});

test('258 (b), champ 62 : une colonie est plus près des autres : trois cases gagnées en 20 s, à 8 cases ou moins ; et ce que tu y tiens', () => {
  const f = [];                                      // la colonie seule, en (24, 20) ; le joueur y a trois cases (x 22 à 24)
  assert.deepEqual(venues(lire(scene({ flocons: f, bout: 32 }))), [[0, vient, 3, 1, 1]]); assert.deepEqual(venues(lire(scene({ flocons: f, bout: 33 }))), []);
  assert.deepEqual(venues(lire(scene({ flocons: f, bout: 32, pas: 60 }))), [[0, vient, 3, 1, 1]]); assert.deepEqual(venues(lire(scene({ flocons: f, bout: 32, pas: 100 }))), []);
});

test('258 (c), champ 62 : une colonie reliée à ton cœur compte ; coupée, ses cases ne comptent plus, au tic même ; sans une case, elle n\'est pas à toi', () => {
  const s = scene({ sans: true }), g = 1; assert.deepEqual(colonies(lire(s)), [[g, reliee, 3]]);
  for (let a = 0; a < s.joueur.n; a++) s.monde.provision[1][s.joueur.liste[a]] = 1;
  const avant = stockCompte(s.monde, s.joueur, 1);
  mourir(s.monde, s.joueur, s.ix(15, 20)); composerCorps(s.monde); s.monde.tic++;
  assert.deepEqual(colonies(lire(s)), [[g, coupee, 3]]); assert.ok(stockCompte(s.monde, s.joueur, 1) < avant);
  // un cœur provisoire dans la part coupée ne la fait pas compter
  placerCoeur(s.monde, s.joueur, s.ix(20, 20)); s.joueur.etat.coeurs.at(-1).provisoire = 1; composerCorps(s.monde); assert.deepEqual(colonies(lire(s)), [[g, coupee, 3]]);
  s.joueur.etat.coeurs.at(-1).provisoire = 0; assert.deepEqual(colonies(lire(s)), [[g, reliee, 3]]);
  // une seule case qui tient encore, et ton stock la compte encore
  const q = scene({ sans: true }); mourir(q.monde, q.joueur, q.ix(23, 20)); composerCorps(q.monde); assert.deepEqual(colonies(lire(q)), [[g, reliee, 2]]);
  const u = scene({ sans: true }); mourir(u.monde, u.joueur, u.ix(22, 20)); composerCorps(u.monde); assert.deepEqual(colonies(lire(u)), [[g, coupee, 2]]);
  const r = scene({ sans: true }); for (let x = 22; x <= 24; x++) mourir(r.monde, r.joueur, r.ix(x, 20)); composerCorps(r.monde); assert.deepEqual(colonies(lire(r)), [[g, sans, 0]]);
  // hors d'un objectif de stock, rien : ce champ ne parle que de ce que l'objectif compte
  assert.deepEqual(colonies(lire(scene({ sans: true, objectif: null }))), []);
});
