// Lot V1 du sprint S1 (cahier du jalon 3, § 0.33, décision 148) : les victoires lisibles.
//   (a) le diagnostic de Premier contact (148 a) : la sonde tools/sondes/merci-contact-v1.mjs (décisions 78 f et 86 j : une
//       sonde dont un chiffre est cité vit au dépôt, sa fumée ici) joue Premier contact à l'écran — la politique à l'écran
//       du lieu (creerPolitiqueEcran('contact'), gestes bruités) et le joueur naïf qui mord Azur là où l'écran l'y invite
//       (tools/automates/naif-contact-ecran.mjs, qui ne lit que la vue observée) — et rend, par partie, si un cœur d'Azur
//       passe à la merci du joueur, au tic, par quelle voie (pression ou siège), le plus long compte de pas, l'issue ;
// Mutations qui doivent faire échouer ces essais : la sonde qui lit la merci d'un autre attaquant ; le tic de la merci
// pris à sa fin (fin au lieu de fin − 180) ; le naïf qui importe la logique ; le naïf qui ne mord jamais.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const RACINE = new URL('..', import.meta.url).pathname;
const source = f => readFileSync(new URL(f, import.meta.url), 'utf8');

// (a) la fumée de la sonde : graine 1, la politique à l'écran et le naïf « étiquette » ; une ligne par partie, puis un
// résumé par joueur.
test('V1 (a) : fumée de tools/sondes/merci-contact-v1.mjs — Premier contact joué à l\'écran, la merci d\'Azur relevée (tic, voie, compte), l\'issue', () => {
  const sortie = execFileSync(process.execPath, [RACINE + 'tools/sondes/merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'ecran,naif', '--json'], { encoding: 'utf8' });
  const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
  const parties = lignes.filter(l => !l.resume), resumes = lignes.filter(l => l.resume);
  assert.equal(parties.length, 2, sortie);
  assert.equal(resumes.length, 2, sortie);
  const ecran = parties.find(l => l.joueur === 'ecran'), naif = parties.find(l => l.joueur === 'naif');
  assert.ok(ecran && naif, sortie);
  for (const p of parties) {
    assert.equal(p.graine, 1);
    for (const cle of ['merci', 'ticMerci', 'voie', 'compteMax', 'ticBreche', 'issue', 'cellulesAzur', 'picAzur', 'soumises']) assert.ok(cle in p, `${p.joueur} : ${cle}`);
    assert.ok(['gagne', 'perdu'].includes(p.issue.etat), JSON.stringify(p.issue));
    assert.ok(Number.isInteger(p.compteMax) && p.compteMax >= 0 && p.compteMax <= 6, `${p.joueur} : compteMax ${p.compteMax}`);
    if (p.merci) {
      assert.equal(p.compteMax, 6, `${p.joueur} : à merci, le compte a atteint 6`);
      assert.ok(Number.isInteger(p.ticMerci) && p.ticMerci >= 0 && p.ticMerci <= p.issue.tic, `${p.joueur} : tic de la merci ${p.ticMerci}`);
      assert.ok(['pression', 'siege'].includes(p.voie), `${p.joueur} : voie ${p.voie}`);
    } else {
      assert.equal(p.ticMerci, null); assert.equal(p.voie, null);
    }
  }
  // la politique à l'écran, graine 1 : Azur à merci, traitée, le lieu gagné après la merci (mesuré avant le lot : gagné au tic 2 580)
  assert.equal(ecran.merci, true, JSON.stringify(ecran));
  assert.equal(ecran.issue.etat, 'gagne');
  assert.equal(ecran.soumises.traiter, 1);
  assert.ok(ecran.ticMerci < ecran.issue.tic && ecran.issue.tic - ecran.ticMerci <= 180, `merci ${ecran.ticMerci}, victoire ${ecran.issue.tic}`);
  // le naïf mord Azur (au moins une Morsure jouée par ses gestes)
  assert.ok((naif.soumises.mordre ?? 0) >= 1, JSON.stringify(naif.soumises));
  for (const r of resumes) {
    assert.equal(r.parties, 1);
    assert.ok(Number.isInteger(r.mercis) && r.mercis <= r.parties && Number.isInteger(r.gagnees), JSON.stringify(r));
    assert.equal(r.mercis, parties.filter(p => p.joueur === r.joueur && p.merci).length);
  }
});

// (a) le naïf ne lit que l'écran : son module n'importe que l'interface (src/interface/), jamais la logique ni le jeu.
test('V1 (a) : le joueur naïf de Premier contact (tools/automates/naif-contact-ecran.mjs) n\'importe que src/interface/', () => {
  const f = 'tools/automates/naif-contact-ecran.mjs';
  assert.ok(existsSync(RACINE + f), `${f} manque`);
  const imports = [...source('../' + f).matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map(m => m[1]);
  assert.ok(imports.length >= 1);
  for (const i of imports) assert.match(i, /^\.\.\/\.\.\/src\/interface\//, `import ${i}`);
});

// ---------------------------------------------------------------------------------------------------------------- (b)
// (b) L'objectif dit comment gagner (148 b). Le champ 47 « Voies de la rivale » (neuf, écrit par la logique : trame.js,
// docs/v2/trame.md) porte, à l'objectif rivale, le plus long compte de pas de merci d'un cœur de la souche visée envers le
// joueur (VO_PRESSION, 0 à 6), le nombre de pas de la merci (VO_PAS : MERCI.pas), les cellules vivantes de la souche visée
// (VO_RESTE) et le siège (VO_SIEGE : bit 1 la brèche coupée, bit 2 la souche assiégée) ; −1 partout hors de l'objectif
// rivale. Le panneau Objectif de Premier contact en tire ses deux voies ; la Menace dit la merci et son temps ; la feuille
// Dévorer / Épargner ouverte d'elle-même à la merci garde le corps d'Azur au-dessus d'elle (la caméra le remonte).
// Mutations qui doivent faire échouer ces essais : VO_RESTE pris aux cellules révélées (champ 23) ; VO_PRESSION au compte
// d'un autre attaquant ; le panneau qui calcule le reste à l'écran ; la Menace de la merci prise à une ligne de comptage
// (fin −1) ; la caméra laissée où elle est à l'ouverture de la feuille.
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { disposition as dispositionHud, modeleHud, marqueurMenace } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle, HAUTEUR_FEUILLE } from '../src/interface/controle.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { MERCI, assiegee } from '../src/logique/traiter.js';

const LIEU = n => JSON.parse(source(`../src/logique/lieux/${n}.json`));

// refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; le titre de l'essai garde le nombre de V1, où finit le champ 47
test('V1 (b) : le champ 47 « Voies de la rivale », Int32 × 4, après le champ 46 ; la trame fait 78·N + 17 448 octets', () => {
  for (const [W, H] of [[2, 2], [120, 120], [160, 100]]) {
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « const d = F.disposition(W, H), c = d.champs[d.champs.length - 1], N = W * H; »
    const d = F.disposition(W, H), c = d.champs[46], N = W * H;
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.champs.length, 47); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs.length, 48); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.champs.length, 50); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.champs.length, 51); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs.length, 53); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « champs.length, 56 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.champs.length, 56); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la décision 258 (lot T3-6), le champ 62 suit le champ 61 : 62 champs, 80·N + 20 504 octets ; avant : 61 champs, 80·N + 20 208 octets, les champs 57 et 61 après le champ 60 (T3-1, T2b-10)
    assert.equal(d.champs.length, 62);
    assert.equal(c.numero, 47); assert.equal(c.nom, 'voies'); assert.equal(c.titre, 'Voies de la rivale');
    assert.equal(c.decalage, 78 * N + 17432, 'à la place de la fin de la trame d\'avant');
    assert.deepEqual({ type: d.parties.voies.type, lignes: d.parties.voies.lignes, largeur: d.parties.voies.largeur }, { type: 'Int32', lignes: 1, largeur: 4 });
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17448); assert.equal(F.tailleTrame(W, H), 78 * N + 17448); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 78 * N + 17856); assert.equal(F.tailleTrame(W, H), 78 * N + 17856); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 78 * N + 18080); assert.equal(F.tailleTrame(W, H), 78 * N + 18080); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 78 * N + 18104); assert.equal(F.tailleTrame(W, H), 78 * N + 18104); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 79 * N + 18248); assert.equal(F.tailleTrame(W, H), 79 * N + 18248); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 79 * N + 18700); assert.equal(F.tailleTrame(W, H), 79 * N + 18700); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la décision 258 (lot T3-6), le champ 62 suit le champ 61 : 62 champs, 80·N + 20 504 octets ; avant : 61 champs, 80·N + 20 208 octets, les champs 57 et 61 après le champ 60 (T3-1, T2b-10)
    assert.equal(c.decalage + c.longueur, 78 * N + 17448); assert.equal(d.taille, 80 * N + 20504); assert.equal(F.tailleTrame(W, H), 80 * N + 20504);
  }
  assert.deepEqual([F.VO_PRESSION, F.VO_PAS, F.VO_RESTE, F.VO_SIEGE, F.VO_LARGEUR], [0, 1, 2, 3, 4]);
  assert.deepEqual([F.VO_BRECHE, F.VO_ASSIEGEE], [1, 2]);
});

test('V1 (b) : hors de l\'objectif rivale (Éveil, La lampe), le champ 47 vaut −1 partout', () => {
  for (const n of ['eveil', 'lampe']) {
    const P = creerPartie(LIEU(n), { graine: 1 }); avancerPartie(P, 2);
    const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0)); rendreTrame(P, T.buffer);
    assert.deepEqual([...v.voies], [-1, -1, -1, -1], n);
  }
});

// Premier contact, graine 1, joué par la politique à l'écran jusqu'à la merci (au tic 2 571 dans le relevé
// docs/v2/j3/merci-contact-v1.jsonl) : chaque trame est comparée au monde du même tic, la vue de la merci gardée.
const CONTACT = (() => {
  let attendu = null, ecarts = [], vues = 0, merci = null, avant = null, maxPression = 0;
  // (refondu au lot S1-1a du sprint S1, § 0.4 : ce relevé est d'avant les données S1 de Premier contact ; forme d'avant : le
  // lieu livré, sans `source`)
  partieEcranJ2('contact', 1, {
    source: sansS1(LIEU('contact')), duree: 2700,
    suivre: P => {
      const m = mondeDe(P), az = m.organismes.find(o => o && o.etatJ2 && o.etatJ2.souche === 2 && o.id !== 1);
      let p = 0;
      for (const l of m.etatJ2.mercis) if (l.org === az.id && l.attaquant === 1 && l.compte > p) p = l.compte;
      attendu = { tic: m.tic, pression: Math.min(p, MERCI.pas), reste: az.n, siege: (m.etatJ2.brecheC === 1 ? 1 : 0) | (assiegee(m, az) ? 2 : 0) };
    },
    voir: v => {
      vues++;
      const o = [v.voies[F.VO_PRESSION], v.voies[F.VO_PAS], v.voies[F.VO_RESTE], v.voies[F.VO_SIEGE]];
      const a = [attendu.pression, MERCI.pas, attendu.reste, attendu.siege];
      if (o.some((x, k) => x !== a[k]) && ecarts.length < 5) ecarts.push({ tic: v.tic, trame: o, monde: a });
      if (o[0] > maxPression) maxPression = o[0];
      if (merci === null && marqueMerci(v)) merci = { vue: cloner(v), tic: v.tic };
      if (merci === null && v.tic === 2000) avant = cloner(v);
    },
  });
  return { ecarts, vues, merci, avant, maxPression };
})();
// une ligne de merci active du joueur au champ 28 (fin ≥ 0 : pas une ligne de comptage)
function marqueMerci(v) {
  for (let r = 0; r < F.ME_LIGNES; r++) { const b = r * F.MC_LARGEUR; if (v.mercisCicatrices[b] !== F.VIDE && v.mercisCicatrices[b + 3] === F.JOUEUR && v.mercisCicatrices[b + 2] > v.tic) return true; }
  return false;
}
// une copie de la vue (ses tableaux copiés : le tampon de la trame est rendu à la partie)
function cloner(v) {
  const c = {};
  for (const [k, x] of Object.entries(v)) c[k] = ArrayBuffer.isView(x) ? x.slice() : x;
  return c;
}

test('V1 (b) : Premier contact, graine 1, joué à l\'écran : le champ 47 dit le compte de pas, les cellules d\'Azur et le siège du monde, à chaque trame', () => {
  assert.ok(CONTACT.vues > 2000, `${CONTACT.vues} trames`);
  assert.deepEqual(CONTACT.ecarts, [], 'trame contre monde');
  assert.equal(CONTACT.maxPression, 6, 'la pression monte à 6 sur 6 à la merci');
  assert.ok(CONTACT.merci !== null, 'la merci est vue à l\'écran avant le tic 2 700');
});

function cameraDe(v, L = 1400, H = 966) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, dispositionHud(L, H, { j2: true, u1: true }).marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}

test('V1 (b) : le panneau Objectif de Premier contact montre les deux voies et leur progression, lues au champ 47', () => {
  for (const [L, H] of [[1400, 966], [823, 707]]) {
    const d = dispositionHud(L, H, { j2: true, u1: true });
    const p = v => modeleHud({ vue: v, etat: {}, camera: cameraDe(v, L, H), disposition: d }, {}).bandeau.panneau;
    // (décision 258 a : la trame dit le cœur d'Azur dans tout lieu, celui d'archive compris, et le panneau en parle ; cet essai garde ce que le champ 47 donne seul. Forme d'avant : v = CONTACT.avant)
    // (T3-6, réunion avec v2 : décision 260 d, son cœur caché se dit sur la seconde voie, celle de le presser. Forme d'avant : `condition`)
    assert.match(p(CONTACT.avant).etape, /caché/);
    const v = cloner(CONTACT.avant); v.vivres.fill(-1); const n = v.voies[F.VO_PRESSION], N = v.voies[F.VO_RESTE];
    assert.ok(N > 0 && n >= 0 && n < 6, `pression ${n}, reste ${N}`);
    const q = p(v);
    // (refondu au lot S1-1b, décision 153 a et c : le moyen de la merci et son état, l'autre voie avec les cellules vues.
    // Forme d'avant : but « Épargner ou dévorer : mets son cœur à ta merci (pression ${n} sur 6) », condition « ou ne lui
    // laisse aucune cellule (reste ${N}) » ; plus bas « (reste 7) », « (pression 4 sur 6) », et sans le champ les deux sans
    // leur parenthèse)
    const siege = (v.voies[F.VO_SIEGE] & F.VO_ASSIEGEE) !== 0;
    assert.equal(q.but, 'Mets Azur à ta merci, puis choisis');
    assert.equal(q.condition, `${siege ? 'Elle est sans flocon' : 'Prive-la de flocons'} : 6 s de suite (${n}/6)`);
    // (refondu, décision 260 d : la seconde voie, presser son cœur, et ce qui le presse. Forme d'avant : « ou tue toutes ses cellules (reste ${N}, dont ${M} visibles) »)
    assert.equal(q.etape.replaceAll('\u00a0', ' '), 'ou presse son cœur, 6 s : tu ne le touches pas.');
    assert.equal(q.issue, 'À 0:00, le lieu est perdu.');
    const w = cloner(v); w.voies[F.VO_PRESSION] = 4;
    assert.match(p(w).condition, / : 6 s de suite \(4\/6\)$/);
    // une trame sans le champ (−1 ou 0 pas) : les voies sans leur parenthèse
    const x = cloner(v); x.voies.fill(-1);
    assert.equal(p(x).but, 'Mets Azur à ta merci, puis choisis');
    assert.equal(p(x).condition, 'Prive-la de flocons, 6 s de suite'); assert.equal(p(x).etape, 'ou presse son cœur, 6 s');
  }
});

test('V1 (b) : à la merci, la Menace le dit avec le temps restant, avant toute autre menace', () => {
  const v = CONTACT.merci.vue, M = marqueurMenace(v);
  let fin = -1;
  for (let r = 0; r < F.ME_LIGNES; r++) { const b = r * F.MC_LARGEUR; if (v.mercisCicatrices[b] !== F.VIDE && v.mercisCicatrices[b + 3] === F.JOUEUR) fin = v.mercisCicatrices[b + 2]; }
  assert.ok(M, 'une menace');
  assert.equal(M.genre, 'merci');
  assert.equal(M.reste, fin - v.tic);
  const s = Math.floor((fin - v.tic) / 10), temps = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  assert.match(M.titre, /Azur/); assert.match(M.titre, /merci/); assert.ok(M.titre.includes(temps), `${M.titre} contre ${temps}`);
  assert.match(M.ligne, /Dévorer/); assert.match(M.ligne, /Épargner/);
  assert.ok(M.texte.includes(temps));
  // une ligne de comptage (fin −1 : la trame l'écrit VIDE) ou une merci d'une rivale sur le joueur ne la donnent pas
  const w = cloner(v);
  for (let r = 0; r < F.ME_LIGNES; r++) { const b = r * F.MC_LARGEUR; if (w.mercisCicatrices[b + 3] === F.JOUEUR) w.mercisCicatrices[b + 3] = 2; }
  const M2 = marqueurMenace(w);
  assert.ok(M2 === null || M2.genre !== 'merci');
});

test('V1 (b) : la feuille Dévorer / Épargner s\'ouvre d\'elle-même à la merci, la caméra remonte le corps d\'Azur au-dessus d\'elle', () => {
  const v = CONTACT.merci.vue, L = 1400, H = 966, camera = cameraDe(v, L, H);
  const lieu = LIEU('contact'), notions = [...lieu.notions, ...(lieu.aides || [])];
  // la caméra posée pour qu'Azur soit au bas de l'écran (sous la feuille)
  let ymax = -1, xa = 0;
  for (let i = 0; i < v.N; i++) {
    const q = v.proprio[i];
    if (q === 2 && v.revele[i] !== 0) { const y = Math.floor(i / v.W); if (y > ymax) { ymax = y; xa = i % v.W; } }
  }
  assert.ok(ymax >= 0, 'des cellules d\'Azur révélées');
  camera.cy = ymax - (H * 0.45) / camera.echelle; camera.cx = xa;
  const e = Math.round(HAUTEUR_FEUILLE * (L >= 1400 ? 1.35 : 1)), limite = H - e;
  assert.ok(versEcran(camera, xa + 0.5, ymax + 0.5).y > limite, 'Azur sous la feuille avant l\'ouverture');
  const controle = creerControle({ camera, notions, actes: lieu.actes ?? ['devorer', 'epargner'] });
  controle.trame(v);
  const et = controle.etat();
  assert.ok(et.feuille && et.feuille.genre === 'traiter', 'la feuille Traiter ouverte d\'elle-même');
  assert.equal(et.pause, true, 'le temps arrêté');
  const c = camera.cible ?? camera;
  for (let i = 0; i < v.N; i++) {
    if (v.proprio[i] !== 2 || v.revele[i] === 0) continue;
    const x = i % v.W, y = (i - x) / v.W, p = versEcran({ ...camera, cx: c.cx, cy: c.cy, echelle: c.echelle }, x + 0.5, y + 0.5);
    assert.ok(p.y <= limite, `cellule (${x}, ${y}) d'Azur à ${p.y.toFixed(0)} px, sous le haut de la feuille (${limite})`);
  }
});

// ---------------------------------------------------------------------------------------------------------------- (c)
// (c) La carte de fin dit pourquoi (148 c). Chaque lieu de la campagne livré à l'écran (Éveil, Le détour, Premier contact,
// La lampe, Le dédale, Carmin) : une défaite dit sa cause en clair (une ligne sous le titre) et ce qui aurait gagné
// (« Pour gagner : … ») ; une victoire dit ce qui l'a donnée. « Fin datée » quitte l'écran du joueur : le titre de la fin
// datée est « Temps écoulé ». Les textes vivent dans src/interface/textes/fins.js ; les chiffres qu'ils citent sont ceux
// des données du lieu. La victoire à La lampe passe par la carte « Fin de l'acte I » (page.js : le dernier lieu de l'acte I
// gagné), qui dit à son tour ce qui l'a donnée.
// Mutations qui doivent faire échouer ces essais : ISSUES.finDatee rendu à « Fin datée » ; la ligne « Pour gagner » retirée
// d'un lieu ; un chiffre écrit à la main qui ne suit plus les données (3 flocons, 1:30, 90 P, 60 P) ; la ligne de victoire
// tue à La lampe.
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { carteFinModele, carteFinActeModele } from '../src/interface/hud.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { ISSUES, duree } from '../src/interface/textes/eveil.js';
import { relever, decrireManques } from './aides/lexique.mjs';

const fins = () => import('../src/interface/textes/fins.js');
const conformeV1 = (t, ou) => { const m = relever(t); assert.deepEqual(m, [], `${ou} : ${decrireManques(t, m)}`); };
// les causes de défaite que chaque lieu peut rendre (regle.js, objectifs.js, objectifs-acte2.js)
const DEFAITES = {
  eveil: ['finDatee', 'plusDeCellule', 'plusDeCoeur'],
  detour: ['finDatee', 'objectifManque', 'plusDeCellule', 'plusDeCoeur'],
  contact: ['finDatee', 'plusDeCellule', 'plusDeCoeur'],
  lampe: ['finDatee', 'plusDeCellule', 'plusDeCoeur'],
  dedale: ['finDatee', 'objectifManque', 'plusDeCoeur', 'coeurDepartMort', 'plusDeCellule'],
  carmin: ['stockInsuffisant', 'colonieSousSeuil', 'plusDeCellule', 'plusDeCoeur'],
};
const ENTETE = 3;   // le titre du lieu, la durée, le pic

test('V1 (c) : Premier contact perdu au temps — « Temps écoulé : Azur n\'a été ni épargnée ni dévorée. Pour gagner : mets son cœur à ta merci, puis choisis. »', async () => {
  await fins();
  const c = carteFinLieuModele({ rang: rangLieu('contact'), cause: 'finDatee', tic: 5999, pic: 180 });
  assert.equal(c.titre, 'Temps écoulé');
  // (refondu au lot S1-1b, décision 153 a : la carte de défaite dit le moyen, et l'autre voie. Forme d'avant, dans les deux
  // lignes ci-dessous : « Pour gagner : mets son cœur à ta merci, puis choisis. »)
  // (refondu à la décision 162 g : les trois façons de faire ; forme d'avant : « const moyen = 'Pour gagner : prive Azur de
  // flocons, 6 s de suite ; à ta merci, choisis. Ou tue toutes ses cellules.'; »)
  // (refondu, lot T2b-7, décision 210-1 : un compte pressé ne repart plus de zéro. Forme d'avant : « Après 6 s de suite, elle est à ta merci : choisis. »)
  // (refondu à T3-3, retouche de la décision 250 : un seul geste. Forme d'avant : « Pour gagner : trois façons. Prends ses flocons avant elle, tranche à la Lame le bras qui la nourrit, ou presse son cœur. Après 6 s, elle est à ta merci : choisis. »)
  const moyen = 'Pour gagner : coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.';
  assert.deepEqual(c.lignes.slice(ENTETE), ['Azur n\'a été ni épargnée ni dévorée.', moyen]);
  assert.equal(`${c.titre} : ${c.lignes[ENTETE]} ${c.lignes[ENTETE + 1]}`,
    `Temps écoulé : Azur n'a été ni épargnée ni dévorée. ${moyen}`);
  assert.equal(ISSUES.finDatee, 'Temps écoulé');
});

test('V1 (c) : chaque lieu de la campagne, chaque cause de défaite — un titre qui n\'est pas « Fin datée », la cause en clair, puis « Pour gagner : … »', async () => {
  const { POUR_GAGNER } = await fins();
  for (const [lieu, causes] of Object.entries(DEFAITES)) {
    const rang = rangLieu(lieu);
    assert.ok(rang >= 0, lieu);
    for (const cause of causes) {
      const c = carteFinLieuModele({ rang, cause, tic: 4000, pic: 150 });
      const ou = `${lieu} · ${cause}`;
      assert.notEqual(c.titre, 'Fin datée', ou);
      assert.ok(!c.lignes.some(l => /Fin datée/.test(l)), ou);
      const fin = c.lignes.slice(ENTETE);
      assert.equal(fin.length, 2, `${ou} : ${JSON.stringify(c.lignes)}`);
      assert.ok(fin[0].length > 0 && !fin[0].startsWith('Pour gagner'), `${ou} : la cause d'abord`);
      assert.equal(fin[1], `Pour gagner : ${POUR_GAGNER[lieu]}`, ou);
      conformeV1(c.titre, ou); for (const l of fin) conformeV1(l, ou);
    }
  }
});

test('V1 (c) : chaque victoire dit ce qui l\'a donnée, sans « Pour gagner »', async () => {
  await fins();
  const gagne = (lieu, x = {}) => carteFinLieuModele({ rang: rangLieu(lieu), cause: 'objectif', tic: 3000, pic: 200, ...x }).lignes.slice(ENTETE);
  assert.deepEqual(gagne('eveil'), ['Tu as tenu 3 flocons à la fois.']);
  assert.deepEqual(gagne('detour'), ['Le flocon riche est resté relié après les 2 prélèvements.']);
  assert.deepEqual(gagne('contact', { choix: 'epargnee' }), ['Tu as épargné Azur.']);
  assert.deepEqual(gagne('contact', { choix: 'devoree' }), ['Tu as dévoré Azur.']);
  assert.deepEqual(gagne('contact', { choix: 'aucune' }), ['Azur n\'a plus de cellule.']);
  // (refondu au lot S1-1b, décision 153 b ; forme d'avant : « ['Azur est épargnée, ou n'a plus de cellule.'] »)
  assert.deepEqual(gagne('contact'), ['Azur n\'a plus de cellule.']);
  assert.deepEqual(gagne('dedale'), ['Ton cœur de départ est sorti.']);
  // (décision 264 e, lot T3-6 : le but de 263, à l'heure de l'écran ; forme d'avant : « ['Tu as gardé 100 P, et tes 2 colonies au-dessus de 60 P.'] »)
  // (décision 267 b : elle se gagne dès que les deux sont vrais, dans la dernière minute ; forme d'avant : « ['À 0:00, tu avais tes 90 P en stock, et tes 2 colonies au-dessus de 60 P.'] »)
  assert.deepEqual(gagne('carmin'), ['Tu as eu en même temps 75 P en stock et tes 2 colonies au-dessus de 60 P.']);
  for (const l of ['eveil', 'detour', 'contact', 'dedale', 'carmin']) {
    assert.ok(!gagne(l).some(x => x.startsWith('Pour gagner')), l);
    assert.equal(carteFinLieuModele({ rang: rangLieu(l), cause: 'objectif', tic: 1, pic: 1 }).titre, 'Objectif tenu');
  }
  // La lampe gagnée : la carte « Fin de l'acte I » le dit, juste après le sort d'Azur
  const a = carteFinActeModele({ sort: 'epargnee', profil: [0, 0, 0, 0, 0, 0] });
  assert.equal(a.lignes[0], 'Azur épargnée');
  assert.equal(a.lignes[1], 'La lampe : tu as touché le flocon caché, puis tenu le riche après la lampe.');
  conformeV1(a.lignes[1], 'acte I');
  // Éveil joué hors campagne (la carte du J1, hud.js) : la même cause et le même « Pour gagner »
  const j1 = carteFinModele({ cause: 'finDatee', tics: 4800, pic: 640, tenus: 2, cible: 3 });
  assert.equal(j1.titre, 'Temps écoulé');
  assert.deepEqual(j1.lignes, ['Durée 8:00', 'Pic de cellules : 640', 'Flocons tenus 2/3', 'Tu n\'as pas tenu 3 flocons à la fois.', 'Pour gagner : tiens 3 flocons à la fois, hors le premier.']);
  assert.deepEqual(carteFinModele({ cause: 'objectif', tics: 2380, pic: 812, tenus: 3, cible: 3 }).lignes.slice(3), ['Tu as tenu 3 flocons à la fois.']);
});

test('V1 (c) : les chiffres des cartes de fin suivent les données des lieux ; les textes vivent dans textes/fins.js', async () => {
  const { POUR_GAGNER, RAISONS_FIN, VICTOIRES } = await fins();
  const ev = LIEU('eveil').objectif, de = LIEU('detour').objectif, ca = LIEU('carmin').objectif;
  assert.match(POUR_GAGNER.eveil, new RegExp(`tiens ${ev.n} flocons`));
  assert.match(VICTOIRES.eveil, new RegExp(`${ev.n} flocons`));
  assert.match(RAISONS_FIN.eveil.finDatee, new RegExp(`${ev.n} flocons`));
  assert.ok(POUR_GAGNER.detour.includes(duree(de.duree)), POUR_GAGNER.detour);
  assert.ok(RAISONS_FIN.detour.objectifManque.includes(duree(de.duree)), RAISONS_FIN.detour.objectifManque);
  assert.ok(VICTOIRES.detour.includes(`${de.prelevements.length} prélèvements`), VICTOIRES.detour);
  assert.ok(POUR_GAGNER.carmin.includes(`${ca.quantite} P`) && POUR_GAGNER.carmin.includes(`${ca.colonies} P`), POUR_GAGNER.carmin);
  assert.deepEqual(Object.keys(POUR_GAGNER).sort(), ['carmin', 'contact', 'dedale', 'detour', 'eveil', 'lampe']);
  for (const t of Object.values(POUR_GAGNER)) conformeV1(t, 'Pour gagner');
  // aucun texte de fin écrit dans le code de l'écran ; « Fin datée » n'est plus dans aucun texte montré
  for (const f of ['../src/interface/ecran-j2.js', '../src/interface/hud.js']) assert.ok(!source(f).includes('Pour gagner'), f);
  for (const f of ['eveil', 'acte1', 'acte2', 'campagne', 'fins']) {
    const code = source(`../src/interface/textes/${f}.js`).split('\n').filter(l => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n');
    assert.ok(!/['"`]Fin datée/.test(code), `textes/${f}.js`);
  }
});

// (b, vu au banc v1-contact-captures, contact-1400-g4-03-merci) Le panneau Objectif de Premier contact à deux voies grandit
// avec ses lignes (height: auto) : 99 px de son bas couvraient la Menace « À ta merci » en 1400 × 966. La Menace se pose
// sous le bas réel du panneau (offsetHeight), à l'écart de la disposition, et jamais plus haut que sa place.
// Mutation qui doit faire échouer cet essai : la Menace laissée à sa place quand le panneau la dépasse.
import { creerDocument } from './aides/dom.mjs';
import { creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

test('V1 (b) : la Menace se pose sous le panneau Objectif quand il grandit, jamais plus haut que sa place', () => {
  for (const [L, H] of [[1400, 966], [823, 707]]) {
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H, { u1: true }); const d = ecran.disposer(L, H, { u1: true });
    const P = d.places, ecart = Math.round(8 * d.e);
    const trouver = (e, role) => { if (e.getAttribute && e.getAttribute('data-role') === role) return e; for (const c of e.children ?? []) { const r = trouver(c, role); if (r) return r; } return null; };
    const objectif = trouver(hud.racine, 'objectif'), menace = trouver(hud.racine, 'menace');
    assert.ok(objectif && menace, `${L} × ${H}`);
    const m = { boutons: { pouls: true, lame: true, lameArmee: false }, menace: { genre: 'merci', texte: 'À ta merci · 0:17', mot: 'À ta merci', titre: 'Azur à ta merci, encore 0:17', ligne: 'Choisis Dévorer ou Épargner avant la fin.' }, feuille: null, pouls: null, fantome: null, pioche: null };
    // un panneau haut : la Menace passe dessous
    objectif.offsetHeight = P.menace.y - P.objectif.y + 99;
    ecran.image(m, null, null, {}, {});
    assert.equal(parseInt(menace.style.top, 10), P.objectif.y + objectif.offsetHeight + ecart, `${L} × ${H} : sous le panneau`);
    // un panneau court (ou sans mesure) : la Menace reste à sa place
    objectif.offsetHeight = 40;
    ecran.image(m, null, null, {}, {});
    assert.equal(parseInt(menace.style.top, 10), Math.round(P.menace.y), `${L} × ${H} : à sa place`);
  }
});
