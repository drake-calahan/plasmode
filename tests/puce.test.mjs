// J1-15 Puce ancrée (cahier du J1, § 5.7 ; B2) : à la première apparition de chaque nom (Tronc, Artère, Delta ou
// Éventail, Étoile, Avancée, Fragment), la structure est nommée par une puce posée à moins d'une cellule de son
// empreinte, à chaque image, pendant au moins 3 s d'affichage. Mesure : sur une chronique fabriquée image par image (60
// images par seconde, aux vitesses × 0,5 à × 4, la caméra qui change de palier et se déplace pendant l'affichage), puis sur
// les trames de la graine 1 de J1-01 dès que le lot A les aura (le passage final est celui du lot C).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { creerEmergences, pucesEcran, disposition, DUREE_PUCE } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versMonde, allerAuPalier, animer, deplacer } from '../src/interface/camera.js';
import { creerLecteur, ST_NUMERO, ST_LARGEUR, ST_LIGNES, EN_TIC, EN_POULS } from '../src/interface/lecteur-trame.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const IMAGES = 60;
// La chronique : chaque structure, ses tics de vie [de, a) et ses cellules au tic t (classe : c, ou une fonction du tic).
const CHRONIQUE = [
  { numero: 11, t: 'tronc', c: t => (t >= 700 ? 1 : 0), de: 100, a: Infinity, cellules: () => segment(56, 52, 66, 52) },
  { numero: 31, t: 'avancee', de: 150, a: 400, cellules: t => { const s = Math.floor((t - 150) / 10); return segment(56 + s, 40, 59 + s, 40); } },
  { numero: 21, t: 'delta', de: 300, a: Infinity, cellules: () => [...segment(40, 60, 34, 66), ...segment(41, 60, 33, 60), ...segment(40, 59, 34, 54)] },
  { numero: 41, t: 'etoile', de: 500, a: Infinity, cellules: () => [[52, 52], [53, 52], [51, 52], [52, 53], [52, 51], [54, 52], [50, 52]] },
  { numero: 61, t: 'fragment', de: 800, a: 1100, cellules: () => [[70, 70], [71, 70], [70, 71], [71, 71]] },
  { numero: 12, t: 'tronc', de: 900, a: Infinity, cellules: () => segment(30, 40, 40, 40) },
  { numero: 22, t: 'delta', c: 1, de: 1000, a: 1005, cellules: () => [...segment(60, 66, 64, 70), ...segment(60, 66, 65, 66)] },
];
// Les premières apparitions attendues : nom, identité, tic.
const PREMIERES = [['Tronc', 11, 100], ['Avancée', 31, 150], ['Delta', 21, 300], ['Étoile', 41, 500], ['Artère', 11, 700], ['Fragment', 61, 800], ['Éventail', 22, 1000]];
const FIN = 1200;

const vivantes = t => CHRONIQUE.filter(s => t >= s.de && t < s.a);
const classe = (s, t) => (typeof s.c === 'function' ? s.c(t) : s.c ?? 0);
const cellulesDe = (numero, t) => { const s = vivantes(t).find(x => x.numero === numero); return s ? s.cellules(t) : null; };

// La trame du tic t : fabriquée une fois par état de la chronique, le tic récrit dans l'en-tête.
function fabrique() {
  const cache = new Map();
  return t => {
    const structures = vivantes(t).map(s => ({ numero: s.numero, t: s.t, c: classe(s, t), cellules: s.cellules(t) }));
    const cle = JSON.stringify(structures);
    let tampon = cache.get(cle);
    if (!tampon) {
      const corps = [...goutte(52, 52), ...structures.flatMap(s => s.cellules)];
      tampon = trameEveil({ tic: t, corps, structures });
      cache.set(cle, tampon);
    }
    const entete = new Uint32Array(tampon, 0, 5);
    entete[EN_TIC] = t; entete[EN_POULS] = Math.floor(t / 60);
    return tampon;
  };
}

// La distance d'un point du monde aux carrés des cellules d'une empreinte (0 dans une cellule).
function distanceEmpreinte(p, cellules) {
  let d = Infinity;
  for (const [x, y] of cellules) {
    const dx = Math.max(x - p.x, 0, p.x - (x + 1)), dy = Math.max(y - p.y, 0, p.y - (y + 1));
    d = Math.min(d, Math.hypot(dx, dy));
  }
  return d;
}

const cameraEveil = () => {
  const c = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(c, 823, 707, disposition(823, 707).marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return c;
};

/**
 * Joue la chronique à la vitesse v, image par image. `pauses` : [[début, fin]] en secondes d'affichage, où le jeu ne
 * avance pas ; `bouger` : la caméra change de palier et se déplace pendant l'affichage. Rend, par identité, les images où
 * sa puce est montrée (temps, nom, distance à l'empreinte), et le suivi.
 */
function jouer(v, { pauses = [], bouger = true } = {}) {
  const camera = cameraEveil(), lecteur = creerLecteur(), trame = fabrique(), captures = [];
  const suivi = creerEmergences({ capturer: a => { captures.push({ ...a }); return `image ${a.nom}`; } });
  const montrees = new Map(), lectures = new Map();
  let jeu = 0, tic = -1, vue = null;
  for (let n = 0; tic < FIN; n++) {
    const temps = n / IMAGES;
    if (!pauses.some(([a, b]) => temps >= a && temps < b)) jeu += v * 10 / IMAGES;
    while (tic < Math.min(FIN, Math.floor(jeu))) {
      tic++;
      vue = lecteur.lire(trame(tic));
      suivi.trame(vue, temps);
      for (const s of vivantes(tic)) if (!lectures.has(s.numero)) lectures.set(s.numero, temps);
    }
    if (bouger) {
      const k = n % (12 * IMAGES);
      if (k === 2 * IMAGES) allerAuPalier(camera, 1, 500, 300);
      if (k > 3 * IMAGES && k < 5 * IMAGES && k % 30 === 0) deplacer(camera, 25, -15);
      if (k === 8 * IMAGES) allerAuPalier(camera, 2, 300, 400);
      if (k === 10 * IMAGES) allerAuPalier(camera, 0);
      animer(camera, 1 / IMAGES);
    }
    for (const p of pucesEcran(vue, suivi.actives(vue, temps, null), camera)) {
      const w = versMonde(camera, p.x, p.y), cellules = cellulesDe(p.numero, tic);
      if (!montrees.has(p.numero)) montrees.set(p.numero, []);
      montrees.get(p.numero).push({ temps, nom: p.nom, tic, distance: cellules ? distanceEmpreinte(w, cellules) : Infinity });
    }
  }
  return { montrees, lectures, suivi, captures };
}

for (const v of [0.5, 1, 2, 4]) {
  test(`J1-15 : chronique fabriquée à × ${String(v).replace('.', ',')} — chaque premier nom a sa puce, ancrée à chaque image, 3 s au moins`, () => {
    const { montrees, suivi, captures } = jouer(v);
    for (const [nom, numero, tic] of PREMIERES) {
      const images = (montrees.get(numero) ?? []).filter(m => m.nom === nom);
      assert.ok(images.length > 0, `${nom} : une puce`);
      // dès l'image où la trame qui la montre est lue, à moins d'une cellule de l'empreinte à chaque image
      assert.equal(images[0].tic, tic, `${nom} : la puce paraît avec la structure`);
      for (const m of images) assert.ok(m.distance < 1, `${nom} : puce à ${m.distance.toFixed(2)} cellule de l'empreinte (${m.temps.toFixed(2)} s)`);
      const duree = images.length / IMAGES, vie = (CHRONIQUE.find(s => s.numero === numero).a - tic) / (10 * v);
      if (vie >= 3) assert.ok(duree >= 3 - 1e-9, `${nom} : ${duree.toFixed(2)} s d'affichage`);
      // une structure qui disparaît plus tôt emporte sa puce : jamais une puce loin d'une empreinte
      else assert.ok(Math.abs(duree - vie) <= 1 / IMAGES + 1e-9, `${nom} : montrée ${duree.toFixed(3)} s, vivante ${vie.toFixed(3)} s`);
      assert.ok(duree <= DUREE_PUCE + 1e-9, `${nom} : ${duree} s, au plus ${DUREE_PUCE} s`);
    }
    // le second Tronc n'est pas une première apparition : aucune puce
    assert.equal(montrees.has(12), false);
    // la planche datée : chaque première apparition, son tic et l'image prise par la page, dans l'ordre du temps
    assert.deepEqual(suivi.planche().map(e => [e.nom, e.numero, e.tic, e.image]), PREMIERES.map(([nom, numero, tic]) => [nom, numero, tic, `image ${nom}`]));
    assert.deepEqual(captures.map(a => a.nom), PREMIERES.map(p => p[0]));
  });
}

test('J1-15 : la durée de la puce se compte en temps d\'affichage — en pause, la puce part après sa durée', () => {
  // × 1 : le Delta naît au tic 300, vers 30 s ; la partie est en pause de 30 s à 45 s d'affichage
  const { montrees, lectures } = jouer(1, { pauses: [[30.2, 45]], bouger: false });
  const delta = montrees.get(21).filter(m => m.nom === 'Delta');
  assert.ok(lectures.get(21) < 30.2, 'le Delta est lu avant la pause');
  const duree = delta.length / IMAGES;
  assert.ok(duree >= 3 && duree <= DUREE_PUCE + 1e-9, `${duree} s`);
  assert.ok(delta[delta.length - 1].temps < 45, 'partie avant la reprise');
});

test('J1-15 : la puce du premier Tronc reste avec son aparté, ancrée à son identité', () => {
  const camera = cameraEveil(), lecteur = creerLecteur(), trame = fabrique(), suivi = creerEmergences();
  let vue = null;
  for (let t = 0; t <= 540; t++) { vue = lecteur.lire(trame(t)); suivi.trame(vue, t / 10); }
  // à 54 s, la puce du Tronc (vue à 10 s) a fini, celle de l'Étoile (vue à 50 s) non ; la ligne de l'aparté remontre le
  // Tronc tant qu'elle est affichée
  const ligne = { cle: 'premierTronc', voix: 'aparte', texte: 'Un de ses chemins épaissit. Tout passe par lui.', debut: 52, fin: 58, puce: { identite: 11, cellule: 52 * 104 + 61 } };
  assert.deepEqual(suivi.actives(vue, 54, null).map(a => a.numero), [41]);
  const actives = suivi.actives(vue, 54, ligne);
  assert.deepEqual(actives.map(a => [a.numero, a.nom]), [[41, 'Étoile'], [11, 'Tronc']]);
  const p = pucesEcran(vue, actives, camera).find(a => a.numero === 11), w = versMonde(camera, p.x, p.y);
  assert.ok(distanceEmpreinte(w, cellulesDe(11, 540)) < 1);
  // (refondu, décision 206 d : une ligne peut attendre sous une bulle, ses heures ne sont plus celles de l'écran ; la page ne donne que la ligne montrée. Forme d'avant : la
  // même ligne, relue après sa fin)
  assert.deepEqual(suivi.actives(vue, 58, null).map(a => a.numero), [], 'la ligne est finie, l\'Étoile aussi');
});

test('J1-15 : la puce se pose au centre de la cellule de sa puce (champ 15) et son étiquette passe sous elle près du haut de l\'écran', () => {
  const camera = cameraEveil(), lecteur = creerLecteur();
  const vue = lecteur.lire(trameEveil({ structures: [{ numero: 5, t: 'avancee', cellules: segment(50, 4, 54, 4) }, { numero: 6, t: 'tronc', cellules: segment(56, 52, 66, 52) }] }));
  const S = vue.structures, puces = [];
  for (let r = 0; r < ST_LIGNES; r++) if (S[r * ST_LARGEUR + ST_NUMERO] >= 0) puces.push({ numero: S[r * ST_LARGEUR + ST_NUMERO], x: S[r * ST_LARGEUR + 2], y: S[r * ST_LARGEUR + 3] });
  const actives = puces.map(p => ({ ...p, nom: 'x', rang: 0 }));
  for (const p of pucesEcran(vue, actives, camera)) {
    const w = versMonde(camera, p.x, p.y), q = puces.find(x => x.numero === p.numero);
    assert.ok(Math.abs(w.x - (q.x + 0.5)) < 1e-9 && Math.abs(w.y - (q.y + 0.5)) < 1e-9);
    assert.equal(p.dessus, p.numero !== 5, 'près du haut de l\'écran, l\'étiquette passe dessous');
  }
});

// ---------------------------------------------------------------- les parties réelles du lot A

const FICHIERS_A = ['../src/jeu/partie.js', '../src/logique/lieux/eveil.json', process.env.J1_JOURNAL || './donnees/j1-01-g1.json'].map(f => new URL(f, import.meta.url));
// (l'arène des passages finaux, tools/arene-ecran.mjs, rejoue ces essais sur d'autres graines : J1_GRAINE et J1_JOURNAL)
const GRAINE_J1 = Number(process.env.J1_GRAINE || 1);
const manquant = FICHIERS_A.find(u => !existsSync(u));
const raison = manquant ? `les parties du lot A ne sont pas encore là (${manquant.pathname.split('/').slice(-2).join('/')} manque)` : false;

test('J1-15 : graine 1 de J1-01 — chaque premier nom a sa puce, à moins d\'une cellule de son empreinte (champ 4), 3 s au moins à × 4', { skip: raison }, async () => {
  const partie = await import(FICHIERS_A[0]);
  // (S1 § 0.4 : le journal gelé du dépôt se rejoue sans les données S1 du lieu, un journal neuf de l'arène (J1_JOURNAL) sur le lieu
  // livré ; ancienne forme : le lieu livré dans les deux cas)
  const livre = JSON.parse(readFileSync(FICHIERS_A[1], 'utf8')), lieu = process.env.J1_JOURNAL ? livre : sansS1(livre), donnees = JSON.parse(readFileSync(FICHIERS_A[2], 'utf8'));
  const journal = Array.isArray(donnees) ? donnees : donnees.journal;
  const p = partie.creerPartie(lieu, { graine: GRAINE_J1, journal }), lecteur = creerLecteur(), camera = cameraEveil(), suivi = creerEmergences();
  const montrees = new Map();
  for (let tic = 0; tic < 4800 && partie.etatPartie(p).etat === 'enCours'; tic++) {
    partie.avancerPartie(p, 1);
    for (let pris = partie.prendreTrame(p); pris; pris = partie.prendreTrame(p)) {
      const vue = lecteur.lire(pris.buffer), temps = vue.tic / 40;   // × 4 : 40 tics par seconde d'affichage
      suivi.trame(vue, temps);
      for (const a of pucesEcran(vue, suivi.actives(vue, temps, null), camera)) {
        const w = versMonde(camera, a.x, a.y), cellules = [];
        for (let i = 0; i < vue.N; i++) if (vue.structure[i] === a.rang + 1) cellules.push([i % vue.W, Math.floor(i / vue.W)]);
        if (!montrees.has(a.numero + a.nom)) montrees.set(a.numero + a.nom, []);
        montrees.get(a.numero + a.nom).push(distanceEmpreinte(w, cellules));
      }
      partie.rendreTrame(p, pris.buffer);
    }
  }
  const premieres = suivi.planche();
  assert.ok(premieres.some(e => e.nom === 'Tronc'), premieres.map(e => e.nom).join(', '));
  for (const e of premieres) {
    const d = montrees.get(e.numero + e.nom) ?? [];
    assert.ok(d.length / 40 >= 3, `${e.nom} : ${(d.length / 40).toFixed(2)} s d'affichage à × 4`);
    assert.ok(d.every(x => x < 1), `${e.nom} : à ${Math.max(...d).toFixed(2)} cellule de son empreinte`);
  }
});
