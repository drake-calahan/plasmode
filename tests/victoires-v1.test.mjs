// Lot V1 du sprint S1 (cahier du jalon 3, § 0.33, décision 148) : les victoires lisibles.
//   (a) le diagnostic de Premier contact (148 a) : la sonde tools/sondes/merci-contact-v1.mjs (décisions 78 f et 86 j : une
//       sonde dont un chiffre est cité vit au dépôt, sa fumée ici) joue Premier contact à l'écran — la politique à l'écran
//       du lieu (creerPolitiqueEcran('contact'), gestes bruités) et le joueur naïf qui mord Azur là où l'écran l'y invite
//       (tools/automates/naif-contact-ecran.mjs, qui ne lit que la vue observée) — et rend, par partie, si un cœur d'Azur
//       passe à la merci du joueur, au tic, par quelle voie (pression ou siège), le plus long compte de pas, l'issue ;
// Mutations qui doivent faire échouer ces essais : la sonde qui lit la merci d'un autre attaquant ; le tic de la merci
// pris à sa fin (fin au lieu de fin − 180) ; le naïf qui importe la logique ; le naïf qui ne mord jamais.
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

test('V1 (b) : le champ 47 « Voies de la rivale », Int32 × 4, après le champ 46 ; la trame fait 78·N + 17 448 octets', () => {
  for (const [W, H] of [[2, 2], [120, 120], [160, 100]]) {
    const d = F.disposition(W, H), c = d.champs[d.champs.length - 1], N = W * H;
    assert.equal(d.champs.length, 47);
    assert.equal(c.numero, 47); assert.equal(c.nom, 'voies'); assert.equal(c.titre, 'Voies de la rivale');
    assert.equal(c.decalage, 78 * N + 17432, 'à la place de la fin de la trame d\'avant');
    assert.deepEqual({ type: d.parties.voies.type, lignes: d.parties.voies.lignes, largeur: d.parties.voies.largeur }, { type: 'Int32', lignes: 1, largeur: 4 });
    assert.equal(d.taille, 78 * N + 17448); assert.equal(F.tailleTrame(W, H), 78 * N + 17448);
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
  partieEcranJ2('contact', 1, {
    duree: 2700,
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
    const v = CONTACT.avant, n = v.voies[F.VO_PRESSION], N = v.voies[F.VO_RESTE];
    assert.ok(N > 0 && n >= 0 && n < 6, `pression ${n}, reste ${N}`);
    const q = p(v);
    assert.equal(q.but, `Épargner ou dévorer : mets son cœur à ta merci (pression ${n} sur 6)`);
    assert.equal(q.condition, `ou ne lui laisse aucune cellule (reste ${N})`);
    assert.equal(q.issue, 'À 0:00, le lieu est perdu.');
    // le reste vient de la trame, pas des cellules révélées : un autre nombre au champ 47 change le panneau
    const w = cloner(v); w.voies[F.VO_RESTE] = 7; w.voies[F.VO_PRESSION] = 4;
    assert.equal(p(w).condition, 'ou ne lui laisse aucune cellule (reste 7)');
    assert.equal(p(w).but, 'Épargner ou dévorer : mets son cœur à ta merci (pression 4 sur 6)');
    // une trame sans le champ (−1 ou 0 pas) : les voies sans leur parenthèse
    const x = cloner(v); x.voies.fill(-1);
    assert.equal(p(x).but, 'Épargner ou dévorer : mets son cœur à ta merci');
    assert.equal(p(x).condition, 'ou ne lui laisse aucune cellule');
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
