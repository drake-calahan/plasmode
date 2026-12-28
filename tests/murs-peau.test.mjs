// Lot P1 du J3, décision 122 (a) : les murs à l'écran. La peau dessine les murs lus dans la trame, et seulement là : les
// cellules PROPRIO_MUR (champ 3) du dedans de la boîte ronde, avec leurs brèches ouvertes, en rocher comme la v1
// (render.js, wallM). Le bord de la boîte, lui, est le verre que dessine déjà la composition (uDisque). Le masque est une
// fonction pure de la trame (src/peau/murs.js, masqueMurs), éprouvée ici sous Node sur les cinq lieux livrés à l'écran
// avec murs : le relevé attendu est tiré des données du lieu (murs.rectangles, murs.anneaux et leurs brèches), à la
// cellule près, sans passer par le code de la peau. L'Éveil et La lampe n'ont aucun mur intérieur : leur masque est vide.
// L'appel (la texture des murs remplie à chaque chargement de lieu et à chaque reprise, lue par la composition de la peau)
// est couvert par un essai texte (3) et par les mutations de tools/sondes/mutations-p1.mjs.
// Mutations qui doivent faire échouer ces essais : le bord de la boîte compté comme mur intérieur ; une brèche fermée
// (le masque lu sur `tache` au lieu de `proprio`, ou toute cellule non libre) ; la sortie non remise à zéro ; l'appel ôté
// de creerMoteur ou de remplacer ; la composition qui lit les murs au point affiché au lieu du point logique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, prendreTrame } from '../src/jeu/partie.js';
import { creerLecteur, PROPRIO_MUR } from '../src/interface/lecteur-trame.js';

const lireLieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const lireTexte = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');
const murs = () => import('../src/peau/murs.js');

// la vue d'une partie du lieu `nom`, au tic `tics` (le tic 0 joué : la première trame que montre la page)
function vueDe(nom, tics = 1, graine = 1) {
  const P = creerPartie(lireLieu(nom), { graine });
  avancerPartie(P, tics);
  const t = prendreTrame(P);
  return creerLecteur().lire(t.buffer);
}

// Le relevé attendu, tiré des données du lieu : les cellules des rectangles (bornes comprises) et celles des anneaux
// (rayonInterieur² < d² ≤ rayonExterieur²) hors de leurs brèches (bornes comprises), dans la maille.
function relevePrevu(d) {
  const W = d.largeur, H = d.hauteur, m = new Uint8Array(W * H);
  const dans = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  for (const r of d.murs.rectangles ?? []) for (let y = Math.max(0, r.y0); y <= Math.min(H - 1, r.y1); y++) for (let x = Math.max(0, r.x0); x <= Math.min(W - 1, r.x1); x++) m[y * W + x] = 1;
  for (const a of d.murs.anneaux ?? []) {
    const ri2 = a.rayonInterieur ** 2, re2 = a.rayonExterieur ** 2, B = a.breches ?? [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d2 = (x - a.cx) ** 2 + (y - a.cy) ** 2;
      if (d2 > ri2 && d2 <= re2 && !B.some(r => dans(r, x, y))) m[y * W + x] = 1;
    }
  }
  return m;
}
const cellules = (m, W) => { const l = []; for (let i = 0; i < m.length; i++) if (m[i]) l.push([i % W, (i - (i % W)) / W]); return l; };

test('P1 (1), décision 122 (a) : masqueMurs — les murs intérieurs de la trame, à la cellule près sur le relevé des données du lieu (Premier contact, Le détour, Le dédale), brèches ouvertes ; aucun à l\'Éveil ni à La lampe', async () => {
  const { masqueMurs } = await murs();
  assert.equal(typeof masqueMurs, 'function', 'masqueMurs exporté par src/peau/murs.js');
  for (const nom of ['contact', 'detour', 'dedale', 'eveil', 'lampe']) {
    const d = lireLieu(nom), vue = vueDe(nom), W = vue.W;
    assert.deepEqual([vue.W, vue.H], [d.largeur, d.hauteur], nom);
    const m = masqueMurs(vue);
    assert.ok(m instanceof Uint8Array && m.length === vue.N, `${nom} : un Uint8Array de N valeurs`);
    assert.ok(m.every(v => v === 0 || v === 255), `${nom} : 0 ou 255`);
    const prevu = relevePrevu(d), vus = cellules(m, W), attendus = cellules(prevu, W);
    // à la cellule près : chaque cellule du masque est un mur des données, et chaque mur des données est au masque
    const ecarts = [];
    for (let i = 0; i < vue.N; i++) if ((m[i] === 255) !== (prevu[i] === 1)) ecarts.push([i % W, (i - (i % W)) / W, m[i], prevu[i]]);
    assert.deepEqual(ecarts.slice(0, 10), [], `${nom} : ${ecarts.length} cellule(s) d'écart entre le masque et le relevé`);
    assert.equal(vus.length, attendus.length, nom);
    // chaque cellule du masque est PROPRIO_MUR dans la trame : la peau ne dessine que là
    for (let i = 0; i < vue.N; i++) if (m[i]) assert.equal(vue.proprio[i], PROPRIO_MUR, `${nom} : (${i % W}, ${(i / W) | 0}) n'est pas un mur de la trame`);
    if (nom === 'eveil' || nom === 'lampe') assert.equal(vus.length, 0, `${nom} : aucun mur intérieur`);
    else assert.ok(vus.length > 50, `${nom} : ${vus.length} cellules de mur intérieur`);
    // les brèches sont ouvertes : aucune de leurs cellules de l'anneau n'est au masque
    for (const a of d.murs.anneaux ?? []) for (const r of a.breches ?? []) {
      let dansAnneau = 0;
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        const d2 = (x - a.cx) ** 2 + (y - a.cy) ** 2;
        if (d2 > a.rayonInterieur ** 2 && d2 <= a.rayonExterieur ** 2) { dansAnneau++; assert.equal(m[y * W + x], 0, `${nom} : la brèche ${JSON.stringify(r)} est ouverte en (${x}, ${y})`); }
      }
      assert.ok(dansAnneau > 0, `${nom} : la brèche ${JSON.stringify(r)} coupe son anneau`);
    }
  }
  // les nombres du Dédale : trois anneaux à trois brèches et deux rectangles
  const D = lireLieu('dedale');
  assert.equal(D.murs.anneaux.length, 3);
  assert.equal(D.murs.rectangles.length, 2);
});

test('P1 (2), décision 122 (a) : masqueMurs est pur — le bord de la boîte (relié au bord de la maille) n\'y est pas, la trame n\'est pas changée, la sortie est réécrite en entier, le masque ne bouge pas en jeu', async () => {
  const { masqueMurs } = await murs();
  const vue = vueDe('dedale'), W = vue.W, H = vue.H, N = vue.N;
  const avant = Uint8Array.from(vue.proprio);
  const m = masqueMurs(vue);
  assert.deepEqual(Uint8Array.from(vue.proprio), avant, 'la trame lue n\'est pas changée');
  // le bord de la boîte : toutes les cellules de mur du bord de la maille, et celles qui leur sont reliées, hors du masque
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) assert.equal(m[y * W + x], 0, `(${x}, ${y})`);
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) assert.equal(m[y * W + x], 0, `(${x}, ${y})`);
  const D = lireLieu('dedale'), b = D.murs.boiteRonde;
  let dehors = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - b.cx) ** 2 + (y - b.cy) ** 2 > b.rayon ** 2) { dehors++; assert.equal(m[y * W + x], 0, `hors de la boîte : (${x}, ${y})`); }
  assert.ok(dehors > 1000, `${dehors} cellules hors de la boîte`);
  // chaque mur de la trame est soit au masque, soit relié au bord de la maille par des murs (le verre de la boîte)
  const relie = new Uint8Array(N), file = [];
  for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; if ((x === 0 || y === 0 || x === W - 1 || y === H - 1) && vue.proprio[i] === PROPRIO_MUR) { relie[i] = 1; file.push(i); } }
  while (file.length) {
    const i = file.pop(), x = i % W, y = (i - x) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, c = y + dy;
      if (a < 0 || c < 0 || a >= W || c >= H) continue;
      const j = c * W + a;
      if (!relie[j] && vue.proprio[j] === PROPRIO_MUR) { relie[j] = 1; file.push(j); }
    }
  }
  for (let i = 0; i < N; i++) if (vue.proprio[i] === PROPRIO_MUR) assert.ok((m[i] === 255) !== (relie[i] === 1), `(${i % W}, ${(i / W) | 0}) : au masque ou au bord, l'un des deux`);
  // la sortie donnée est réécrite en entier (une sortie sale ne laisse rien)
  const sale = new Uint8Array(N).fill(7);
  assert.equal(masqueMurs(vue, sale), sale, 'la sortie donnée est rendue');
  assert.deepEqual(sale, m);
  assert.throws(() => masqueMurs(vue, new Uint8Array(N - 1)), RangeError, 'une sortie trop courte');
  // en jeu (tic 600) : les murs ne changent pas, le masque non plus
  assert.deepEqual(masqueMurs(vueDe('dedale', 601)), m, 'le masque du tic 600 est celui du tic 0');
  assert.deepEqual(masqueMurs(vueDe('contact', 601)), masqueMurs(vueDe('contact')), 'Premier contact, tic 600');
});

// L'appel (décision 122 a : « L'appel à setWalls, ou son équivalent, est couvert par un essai texte ou par une mutation ») :
// la page (principal.js) remplit la texture des murs de la peau au chargement du lieu (creerMoteur, sur la trame du tic 0)
// et à chaque reprise (remplacer) ; SimPeau (sim.js) l'envoie à sa texture `murs` ; la composition de la peau (render.js,
// COMPOSE_PEAU_FS) la lit au point logique sous le pixel (p, celui du corps : les ondes courbent la maille), en rocher.
test('P1 (3), décision 122 (a) : l\'appel — principal.js remplit les murs au chargement et à la reprise, SimPeau les envoie à sa texture, la composition de la peau les lit au point logique', () => {
  const P = lireTexte('src/jeu/principal.js'), S = lireTexte('src/sim.js'), R = lireTexte('src/render.js');
  assert.match(P, /import \{ masqueMurs \} from '\.\.\/peau\/murs\.js';/, 'principal.js importe masqueMurs');
  // creerMoteur : la texture remplie à la création du moteur, depuis le masque donné
  const cm = P.slice(P.indexOf('export function creerMoteur('), P.indexOf('export function boiteDe('));
  assert.match(cm, /\bmurs = null\b/, 'creerMoteur prend `murs`');
  assert.match(cm, /if \(murs !== null\) sim\.setMurs\(murs\);/, 'creerMoteur envoie les murs à SimPeau');
  // le chargement du lieu : le moteur reçoit le masque de la trame du tic 0
  assert.match(P, /creerMoteur\(\{ canvas: toile, W, H, graine: FIL \? graine : P\.graine, ech, boite, murs: masqueMurs\(vue, masque\) \}\)/, 'au chargement, le masque de la trame');
  // la reprise : remplacer() remet les murs de la partie reprise
  const rp = P.slice(P.indexOf('function remplacer(R) {'), P.indexOf('function commencer() {'));
  assert.match(rp, /M\.sim\.setMurs\(masqueMurs\(vue, masque\)\);/, 'remplacer() remet les murs');
  // SimPeau : la texture des murs, à la résolution de la maille, filtrée (le bord à mi-chemin entre deux cellules)
  const sp = S.slice(S.indexOf('export class SimPeau'));
  assert.match(sp, /this\.murs = tex\(gl, this\.W, this\.H, gl\.R8, gl\.RED, UB, LIN\);/, 'SimPeau crée la texture des murs');
  assert.match(sp, /setMurs\(masque\) \{/, 'SimPeau.setMurs');
  assert.match(sp, /gl\.texSubImage2D\(gl\.TEXTURE_2D, 0, 0, 0, this\.W, this\.H, gl\.RED, gl\.UNSIGNED_BYTE, masque\);/, 'setMurs envoie le masque');
  // la composition de la peau : la texture liée, lue au point logique p, la roche de la v1
  const dp = R.slice(R.indexOf('drawPeau(sim, time, E) {'), R.indexOf('_suite(sim, time, lapse, sansHalo = false) {'));
  assert.match(dp, /bindTex\(gl, 5, sim\.murs, pr\.u\.uMur\);/, 'drawPeau lie la texture des murs');
  const fs = R.slice(R.indexOf('const COMPOSE_PEAU_FS'), R.indexOf('const LAPSE_FS'));
  assert.match(fs, /uniform sampler2D [^;]*\buMur\b/, 'le nuanceur déclare uMur');
  assert.match(fs, /float mr = texture\(uMur, clamp\(p\/uSim, 0\.0, 1\.0\)\)\.r;/, 'les murs lus au point logique p');
  assert.match(fs, /float murM = smoothstep\(0\.42, 0\.58, mr\);/, 'le bord du mur comme wallM de la v1');
  assert.match(fs, /col = mix\(col, rock, murM\);/, 'la roche posée sur la gélose');
});

// (Ajout du lot P1, après la sonde mutations-p1 : M2, « les cellules d'un autre organisme comptées comme murs »,
// survivait à (1) et (2), dont les trames du tic 1 n'ont que le joueur.) Une trame fabriquée : le bord en murs, un mur
// intérieur (une rangée), le joueur (1), une rivale (2), un Phage ou une troisième souche (3, 4) ; seul le mur intérieur
// est au masque. Mutation qui doit faire échouer l'essai : M2 (tools/sondes/mutations-p1.mjs).
test('P1 (4), décision 122 (a) : masqueMurs ne prend que PROPRIO_MUR — ni le joueur, ni une rivale, ni une autre souche', async () => {
  const { masqueMurs } = await murs();
  const { fabriquerTrame } = await import('./aides/fabrique-trame.mjs');
  const W = 24, H = 12;
  const carte = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#'
    : y === 6 && x >= 8 && x <= 15 ? '#' : y === 3 && x >= 3 && x <= 6 ? '1' : y === 3 && x >= 14 && x <= 17 ? '2' : y === 9 && x >= 3 && x <= 6 ? '3' : y === 9 && x >= 14 && x <= 17 ? '4' : '.')).join(''));
  const vue = creerLecteur().lire(fabriquerTrame({ carte, tic: 0 }));
  const valeurs = new Set(vue.proprio);
  for (const v of [0, 1, 2, 3, 4, PROPRIO_MUR]) assert.ok(valeurs.has(v), `la trame porte la valeur ${v}`);
  const m = masqueMurs(vue), au = [];
  for (let i = 0; i < vue.N; i++) if (m[i] === 255) au.push([i % W, (i - (i % W)) / W]);
  assert.deepEqual(au, Array.from({ length: 8 }, (_, k) => [8 + k, 6]), 'le seul mur intérieur, rien des organismes');
});
