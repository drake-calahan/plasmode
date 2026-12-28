// Décision 211-5 du J3 (cahier, § 0.93) : « Un bras arrêté devant une plaie dit la plaie et son temps, qu'une pointe la vise ou non ; jamais “il attend du sucre”. » Un joueur neuf coupe un bras
// d'Azur devant le sien, et appelle au-delà : sa plaie ferme les trois cellules où son bras pousserait, aucune de ses pointes ne la vise plus, et l'écran accusait le sucre, ou un reste d'Azur.
// La règle dit maintenant les cellules libres qu'une plaie ferme (PL_SOL_EN_PLAIE, champ 53), comme elle dit les pointes qui en visent une (PL_PLAIE, décision 185).
// Mesure contre le monde, ceux qui agissent à part de ceux qui attendent (décision 213 a) : tools/sondes/plaie-211.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { empreinteMonde } from '../src/logique/monde.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const racine = new URL('..', import.meta.url), AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' ');
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];
const DEVANT = [[67, 51], [67, 52], [67, 53]];   // les trois cellules plus proches de l'Appel que la tête
const ordre = (sans, dabord) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = 2; l[1] = dabord; l[2] = 0; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = 240; return l; };
/** Une trame : `ferme`, les cellules libres qu'une plaie ferme ; `plaies` : [x, y, rayon, tic où elle se ferme] ; `murs` écrits après coup. */
function lire(tic, { ferme = DEVANT, plaies = [[68, 52, 3, 700]], etrangers = [], murs = [], corps = CORPS, sans = 100 } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles: [APPEL], jetons: { libres: 1 }, tic, s1: { ordres: [ordre(sans, 0)] }, j2: { ...codeAzur(corps.length, etrangers.length), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), ...plaies] } }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  for (const [x, y] of murs) v.proprio[y * W + x] = 255;
  for (const [x, y] of ferme) v.porteeLame[y * W + x] |= F.PL_SOL_EN_PLAIE;
  return v;
}
const mot = r => { const s = r.modele.services.find(q => q.mot !== null && q.mot !== undefined); return s === undefined ? null : net(s.mot); };
const dit = (o, tic = 300) => { const r = creerRessenti(); r.trame(lire(tic, o)); return mot(r); };
/** Le mot à chaque changement, de 300 à `fin`, l'état donné par `etat(tic)`. */
function suite(etat, fin) { const r = creerRessenti(), L = []; let m; for (let tic = 300; tic <= fin; tic++) { r.trame(lire(tic, etat(tic))); const q = mot(r)?.replace(/ \d+:\d\d$/, '') ?? null; if (q !== m) L.push([tic, m = q]); } return L; }
const PLAIE = 'une plaie l\'arrête encore', SUCRE = 'il attend du sucre';

test('211-5 : aucune pointe ne vise la plaie, mais elle ferme toutes les cellules où ce bras pousserait — l\'Appel dit la plaie et son temps. Avant : « il attend du sucre »', () => {
  assert.equal(dit(), `${PLAIE} 0:40`);
  // la plaie ferme une cellule, Azur ou un mur les autres : quand elle se ferme, le bras passe
  assert.equal(dit({ ferme: [[67, 52]], etrangers: [[67, 51, AZUR], [67, 53, AZUR]] }), `${PLAIE} 0:40`);
  assert.equal(dit({ ferme: [[67, 51], [67, 52]], murs: [[67, 53]] }), `${PLAIE} 0:40`);
});

test('211-5 : une seule cellule libre et ouverte devant lui, et ce n\'est pas la plaie qui l\'arrête ; ni une plaie derrière lui, ni un cercle seul', () => {
  for (const ferme of [DEVANT.slice(1), DEVANT.slice(0, 2), [[65, 51], [66, 51], [65, 53]], []]) assert.equal(dit({ ferme }), SUCRE, JSON.stringify(ferme));
  assert.equal(dit({ ferme: [], etrangers: DEVANT.map(c => [...c, AZUR]) }), 'Azur lui barre le passage');
  // un coin tenu par Azur ferme le pas en diagonale : seule la cellule d'en face compte
  assert.equal(dit({ ferme: [[67, 52]], etrangers: [[66, 51, AZUR], [66, 53, AZUR]] }), `${PLAIE} 0:40`);
});

test('211-5 : le temps est celui de la première cellule qui s\'ouvre ; de deux plaies sur la même cellule, la dernière à se fermer', () => {
  const deux = [[67, 46, 5, 500], [67, 58, 5, 640]];   // l'une ferme la cellule du haut, l'autre celle du bas
  assert.equal(dit({ plaies: deux }), `${PLAIE} 0:20`);
  assert.equal(dit({ ferme: [[67, 52]], murs: [[67, 51], [67, 53]], plaies: [[67, 52, 3, 500], [67, 52, 3, 640]] }), `${PLAIE} 0:34`);
});

test('211-5 : le mot suit la plaie — il s\'en va quand elle se ferme, revient sur une plaie neuve avec son temps, et le bras coupé passe avant', () => {
  const vive = fin => ({ plaies: [[68, 52, 3, fin]] }), rien = { ferme: [], plaies: [] };
  assert.deepEqual(suite(t => (t < 420 ? vive(420) : rien), 440), [[300, PLAIE], [420, SUCRE]]);
  const r = creerRessenti(); for (let tic = 300; tic <= 340; tic++) r.trame(lire(tic, vive(tic < 330 ? 420 : 690))); assert.equal(mot(r), `${PLAIE} 0:35`, 'une plaie neuve sur l\'ancienne');
  assert.equal(dit({ corps: [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, ...TETE)] }), 'ce bras est coupé de ton cœur');
});

test('211-5 : PL_SOL_EN_PLAIE est sur chaque cellule où une plaie refuse la naissance, et nulle part ailleurs, à chaque tic ; l\'écrire ne touche pas à l\'état', () => {
  // la plaie, relue ici sans la règle (coupe.js) : le champ `cicatrice` du monde porte sa fin, modulo 65 536
  const enPlaie = (m, i) => { const c = m.cicatrice[i], r = c === 0 ? 0 : (c - m.tic) & 0xffff; return r > 0 && r <= 1800; };
  let lireMonde = null, posees = 0, fermees = 0; const faux = [];
  rejouerNeuf(21, { joueur: 'e', fin: 2560, suivre(m) {
    if (m.tic < 2200 || m.tic % 7 !== 0) return;
    const avant = empreinteMonde(m), v = (lireMonde ??= lecteurDuMonde(m))(); assert.equal(empreinteMonde(m), avant);
    for (let i = 0; i < m.N; i++) { const bit = (v.porteeLame[i] & F.PL_SOL_EN_PLAIE) !== 0, vrai = enPlaie(m, i); if (bit !== vrai) faux.push([m.tic, i % m.L, (i / m.L) | 0, bit, vrai]); if (bit) posees++; else if (m.cicatrice[i] !== 0) fermees++; }
  } });
  assert.deepEqual(faux.slice(0, 5), []); assert.ok(posees > 500 && fermees > 0, `${posees} posées, ${fermees} plaies finies et pas encore effacées`);
  // un bit à lui, et l'écran seul le lit, pour dire ce qui arrête un Appel et ce qu'un Appel ne recoudrait pas : aucune conduite
  assert.equal(F.PL_SOL_EN_PLAIE & (F.PL_TRAIT | F.PL_BOUT | F.PL_BRAS | F.PL_PLAIE | F.PL_SANS_APPEL), 0); assert.ok(F.PL_SOL_EN_PLAIE > 0 && F.PL_SOL_EN_PLAIE < 256);
  const L = []; const parcourir = d => { for (const e of readdirSync(new URL(d, racine), { withFileTypes: true })) if (e.isDirectory()) parcourir(`${d}${e.name}/`); else if (/\.m?js$/.test(e.name) && readFileSync(new URL(d + e.name, racine), 'utf8').includes('PL_SOL_EN_PLAIE')) L.push(d + e.name); };
  for (const d of ['src/', 'tools/automates/']) parcourir(d);
  assert.deepEqual(L.sort(), ['src/interface/arret.js', 'src/interface/hater.js', 'src/interface/plaies.js', 'src/interface/ressenti.js', 'src/logique/coupe.js', 'src/logique/trame-format.js']);   // (ressenti.js, 211-6 : une boucle coupée là ne se recoud pas encore ; plaies.js, 260 d : ce sol se dessine ; hater.js, 266 d : la fiche de ce sol ; forme d'avant : sans hater.js)
});
