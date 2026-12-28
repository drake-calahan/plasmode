// Lot U1e du J3, décision 138 (c) : les incompréhensions de la relecture finale à l'œil neuf
// (travail/ui-u1/relecture-finale.md), une par essai.
//   Le détour : ce qu'est un prélèvement et ce qui fait monter son compte (le passage du scalpel), et le délai pour
//   relier après chacun (objectif.duree, 900 tics, 1:30) ; « épingle » dite (la marque de ton Appel) et [Poussée] montrée
//   (la bulle Cœur repu posée sur ton épingle, le bouton nommé) ; les quatre termes de l'Économie nommés (Revenu,
//   Entretien, Pertes, Échanges) ; un seul mot, « flocon », pour le flocon de l'objectif (le carnet disait « grain ») ;
//   chaque cran du Pouls dit ce qu'il fait et ce qu'il risque, et le cran en cours est écrit « en cours ».
//   Premier contact : l'Humeur écrite « de − 10 à + 3 » (et non « − 10 → 3 ») et ce qu'elle fait ; le laborantin et la
//   Vigilance expliqués sur la carte Dévorer ; la carte de fin dit le choix fait ; la bulle Délié se pose sur la part
//   séparée et dit comment la recoudre ; la ligne du Pont dit ce que fait la Lame.
//   Partout : les deux boutons du temps diffèrent par le signe et par le mot (« ❚❚ Pause » / « ▶ Jouer », et
//   « ◷ × 1 » pour la vitesse ; avant, « ❚❚ Pause » et « ▶ pause »).
// Mutations qui doivent faire échouer ces essais : le mot « pause » rendu au bouton du temps ; le signe ▶ gardé à la
// vitesse ; la condition du Détour sans son délai ; un terme de l'Économie sans son nom ; « grain » rendu à une ligne du
// Détour ; un cran sans effet ; « en cours » sur un autre cran que celui de la trame ; la flèche de l'Humeur rendue ; la
// ligne du choix écrite à la fin d'un autre lieu ; la bulle Délié posée sur le corps relié.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerHud, modeleHud, disposition, panneauPouls, bandeau, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2, carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { creerRencontres } from '../src/interface/rencontres.js';
import { choixAzur, creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import * as A1 from '../src/interface/textes/acte1.js';
import * as TE from '../src/interface/textes/eveil.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(['detour', 'contact'].map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));
const conforme = (t, ou) => { const m = relever(t); assert.deepEqual(m, [], `${ou} : ${decrireManques(t, m)}`); };

// la vue du lieu au tic `tic` (la trame après tic + 1 pas), joué sans commande (graine 1)
function vueDe(nom, tic) {
  const P = creerPartie(LIEUX[nom], { graine: 1 });
  avancerPartie(P, tic + 1);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
function cameraDe(v, L = 823, H = 707) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
const signeMot = b => b.children.filter(c => c.tagName === 'SPAN').map(c => c.textContent);

test('U1e (c) partout : les deux boutons du temps diffèrent par le signe et par le mot, en marche, en pause et à la vitesse 0 du banc', () => {
  const v = vueDe('detour', 0);
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle });
    const d = hud.disposer(L, H, { u1: true });
    const cas = [
      [{}, { choisie: 1, effective: null }, ['❚❚', 'Pause'], ['◷', '× 1']],
      // (vu au banc final-2 : « Reprendre » débordait du bouton de 56 px ; forme d'avant : ['▶', 'Reprendre'])
      [{ pause: true }, { choisie: 1, effective: null }, ['▶', 'Jouer'], ['◷', '× 1']],
      // (refondu, décision 249 c, 9, T2b-19 : « × 0 » ? ; forme d'avant : « × 0 »)
      [{}, { choisie: 0, effective: null }, ['❚❚', 'Pause'], ['◷', 'arrêt']],
      [{}, { choisie: 4, effective: null }, ['❚❚', 'Pause'], ['◷', '× 4']],
    ];
    for (const [etat, vitesse, pause, temps] of cas) {
      hud.image(modeleHud({ vue: v, etat, camera: cameraDe(v, L, H), disposition: d, vitesse }));
      const p = signeMot(role(document.body, 'pause')), t = signeMot(role(document.body, 'vitesse'));
      assert.deepEqual(p, pause, `${L} : Pause (${JSON.stringify(etat)}, × ${vitesse.choisie})`);
      assert.deepEqual(t, temps, `${L} : vitesse (${JSON.stringify(etat)}, × ${vitesse.choisie})`);
      assert.notEqual(p[0], t[0], 'deux signes différents'); assert.notEqual(p[1].toLowerCase(), t[1].toLowerCase(), 'deux mots différents');
      for (const x of [...p, ...t]) conforme(x, 'bouton du temps');
    }
  }
});

test('U1e (c) Le détour : le panneau Objectif dit ce qu\'est un prélèvement, ce qui fait monter son compte et le délai pour relier', () => {
  assert.equal(LIEUX.detour.objectif.duree, 900, 'le délai de detour.json : 900 tics, 1:30');
  for (const tic of [0, 3700]) {
    const v = vueDe('detour', tic), d = disposition(823, 707, { u1: true, j2: true });
    const p = modeleHud({ vue: v, etat: {}, camera: cameraDe(v), disposition: d }).bandeau.panneau;
    assert.equal(p.but, 'Relie le flocon riche');
    // (vu au banc final-2 : deux lignes de condition et trois d'issue, le panneau à 193 px sous la Menace. Forme d'avant :
    //   'Après chaque prélèvement, relie-le dans la 1:30.' ;
    //   'Un prélèvement : le scalpel coupe ton chemin le plus passant. Le compte monte à chaque coupe.')
    // (vu au banc final-2 en 1400 × 966 : à 19 px dans 262 px, une ligne tient 29 signes ; « Après un coup, relie-le en
    // 1:30. » et « Prélèvement : un coup de scalpel. » y passaient sur deux lignes, sous la Menace. Formes d'avant celles-ci)
    assert.equal(p.condition, 'Coupé ? Relie-le en 1:30.', `tic ${tic}`);
    assert.equal(p.issue, 'Prélèvement : une coupe.', `tic ${tic}`);
    assert.match(p.etape, /^Prélèvements : [0-2] sur 2$/);
    for (const t of [p.condition, p.issue]) conforme(t, 'panneau du Détour');
  }
});

test('U1e (c) Le détour : la bulle Cœur repu se pose sur ton épingle, dit ce qu\'est une épingle et nomme [Poussée] ; la ligne du carnet aussi', () => {
  const vide = (W = 20, H = 20) => {
    const plein = (n, x) => new Float32Array(n).fill(x);
    return {
      tic: 5, W, H, N: W * H, proprio: new Uint8Array(W * H), delieN: 0, delieX: 0, objectif: Float32Array.from([2, 0, 1, -1, -1, -1]),
      gisements: plein(F.GI_LIGNES * F.GI_LARGEUR, F.VIDE), taches: plein(F.TA_LIGNES * F.TA_LARGEUR, F.VIDE),
      epingles: plein(F.EP_LIGNES * F.EP_LARGEUR, F.VIDE), coeurs: plein(F.CO_LIGNES * F.CO_LARGEUR, F.VIDE),
      structures: plein(F.ST_LIGNES * F.ST_LARGEUR, F.VIDE), souches: plein(F.SO_LIGNES * F.SO_LARGEUR, F.VIDE),
      observateur: new Float32Array(F.OBS_LARGEUR), annonces: new Float32Array(F.AN_LIGNES * F.AN_LARGEUR),
      jetons: Float32Array.from({ length: F.JE_PREMIER + F.JE_LIGNES * F.JE_LARGEUR }, (_, k) => (k === F.JE_LIBRES ? 1 : 0)), poussees: plein(F.PO_LIGNES * F.PO_LARGEUR, F.VIDE),
    };
  };
  const R = creerRencontres({ lieu: 'detour', notions: ['poussee'], vues: 0b111 });   // objectif, épingle et menace déjà vues
  const v = vide();
  v.epingles[F.EP_NUMERO] = 4; v.epingles[F.EP_X] = 12; v.epingles[F.EP_Y] = 9;
  v.coeurs[F.CO_X] = 3; v.coeurs[F.CO_Y] = 3; v.coeurs[F.CO_REPU] = 1; v.coeurs[F.CO_TRESOR] = 40;
  R.trame(v, 0, {});
  const b = R.bulle();
  assert.equal(b.id, 'repu');
  assert.deepEqual([b.ancre.genre, b.ancre.x, b.ancre.y], ['monde', 12, 9], 'sur l\'épingle, pas sur le cœur');
  // (refondu, décision 249 c, 5, T2b-19 ; formes d'avant : « Cœur repu : ton Trésor est plein, ton cœur ne tire plus. », « Ton cœur est repu : ton Trésor est plein. »)
  assert.equal(b.texte, `Ton Trésor est plein, ton cœur n'en prend plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [${A1.bouton('poussee')}].`);
  // (refondu, décision 157 j ; forme d'avant : sans épingle, elle se posait sur le cœur et disait « Touche une épingle, la marque
  // d'un Appel : sa feuille offre [Poussée] ») sans épingle, elle attend
  const Q = creerRencontres({ lieu: 'detour', notions: ['poussee'], vues: 0b111 }), w = vide();
  w.coeurs[F.CO_X] = 3; w.coeurs[F.CO_Y] = 3; w.coeurs[F.CO_REPU] = 1; w.coeurs[F.CO_TRESOR] = 40;
  Q.trame(w, 0, {});
  assert.equal(Q.bulle(), null);
  const l = A1.LIGNES_ACTE_I.find(x => x.id === 'detour.repu');
  assert.equal(A1.texteLigne(l, {}), `Ton Trésor est plein : ton cœur n'en prend plus. Avec un Appel libre, la feuille d'une épingle offre [${A1.bouton('poussee')}] : elle y pousse jusqu'à 15 cellules en 6 s.`);   // (refondu à la décision 182 (a) du J3 ; forme d'avant : « elle y envoie 40 S. »)
  for (const t of [b.texte, A1.texteLigne(l, {})]) conforme(t, 'repu');
});

test('U1e (c) Le détour : l\'Économie nomme ses quatre termes, sur deux lignes', () => {
  // (refondu, décision 249 c, 4, T2b-19 : le quatrième terme dit qui a pris quoi, et se tait à zéro ; il a remplacé « Échanges ± N » à l'acte I. L'acte II garde le mot)
  assert.equal(TE.additionNommee({ revenu: 28, entretien: -16, pertes: -3, echanges: 0 }), 'Revenu + 28 · Entretien − 16\nPertes − 3 · Échanges ± 0');
  assert.equal(TE.additionNommee({ revenu: 12.4, entretien: -12.2, pertes: -0.6, echanges: 0.3 }), 'Revenu + 12 · Entretien − 12\nPertes − 1 · Échanges ± 0');
  const v = vueDe('detour', 900), B = v.bilan;
  const e = bandeau(v, 0, { j2: true }).economie;
  assert.equal(e.addition, TE.additionNommee({ revenu: B[0], entretien: B[1], pertes: B[2], mot: '' }));
  for (const ligne of e.addition.split('\n')) conforme(ligne, 'addition nommée');
  // le DOM garde le saut de ligne
  assert.match(STYLE, /\.hud \.economie\.u1 \[data-role="economie-addition"\] \{ white-space: pre-line; \}/);
});

test('U1e (c) Le détour : un seul mot, « flocon » ; aucune ligne du Détour ne dit « grain »', () => {
  const lignes = A1.LIGNES_ACTE_I.filter(l => l.lieu === 'detour');
  for (const l of lignes) assert.doesNotMatch(A1.texteLigne(l, { e2: 1.2, r80: 30, r60: 12, scalpel: 600 }), /\bgrains?\b/i, l.id);
  assert.equal(A1.texteLigne(lignes.find(l => l.id === 'detour.gagne'), {}), 'Le flocon derrière la pierre est resté relié.');
  assert.equal(A1.texteLigne(lignes.find(l => l.id === 'detour.perdu'), {}), 'Le flocon derrière la pierre lui a échappé.');
});

test('U1e (c) Le détour : chaque cran du Pouls dit ce qu\'il fait et ce qu\'il risque ; le cran en cours est écrit « en cours »', () => {
  const v = vueDe('detour', 900), notions = [...LIEUX.detour.notions, ...(LIEUX.detour.aides ?? [])];
  const R = panneauPouls(v, notions).rangees.find(r => r.parametre === 'cran');
  assert.ok(R, 'la rangée du cran');
  // (vu au banc final-2, detour-40-pouls : 193 et 177 px pour une colonne de 165. Forme d'avant :
  //   ['un chemin seul : coupé, délié', 'deux chemins tiennent', 'plus de chemins, plus cher'])
  // (T2b-16, décision 244) Formes d'avant : « un chemin : coupé, délié », « Délié : une part de ton corps… »
  assert.deepEqual(R.crans.map(c => c.effet), ['un chemin seul, fragile', 'deux chemins tiennent', 'plus de chemins, cher']);
  assert.deepEqual(R.crans.map(c => c.etat), R.crans.map(c => (c.courant ? 'en cours' : '')));
  assert.equal(R.crans.filter(c => c.etat === 'en cours').length, 1);
  for (const c of R.crans) conforme(c.effet, 'effet du cran');
  // le DOM : sous u1, le cran porte son nom, ses chiffres, son effet, puis « en cours » s'il l'est
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707, { u1: true }); ecran.disposer(823, 707, { u1: true });
  ecran.image({ boutons: { pouls: true, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: { rangees: [R] }, fantome: null, pioche: null }, null, null, {}, {});
  const crans = [];
  (function chercher(e) { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-nom') === 'cran') crans.push(c); chercher(c); } })(document.body);
  assert.equal(crans.length, 3);
  crans.forEach((b, k) => {
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `c.textContent` tel quel)
    const enfants = b.children.map(c => [c.className, c.textContent.replaceAll('\u00a0', ' ')]);
    const attendu = [['nom', R.crans[k].nom], ['detail', R.crans[k].detail], ['effet', R.crans[k].effet]];
    if (R.crans[k].courant) attendu.push(['etat', 'en cours']);
    assert.deepEqual(enfants, attendu, `cran ${k}`);
  });
  for (const r of ['.hud .cran .effet { display: block; font-size: var(--t, 14px); line-height: calc(15px * var(--e, 1)); color: #c9c1ab; white-space: nowrap; }',
    '.hud .cran .etat { position: absolute; right: calc(8px * var(--e, 1)); top: calc(3px * var(--e, 1)); font-size: var(--t, 14px); line-height: calc(18px * var(--e, 1)); color: #ffd27a; }']) assert.ok(STYLE.includes(r), `STYLE porte : ${r}`);
});

test('U1e (c) et 244, Premier contact : l\'Humeur dit ce qu\'elle fait, sans chiffre à l\'acte I ; le laborantin et la Vigilance sont expliqués', () => {
  const t = A1.feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 66, tresor: 15, humeur: -10 });
  // (corrigé avant le code : la feuille en cartes doit tenir dans HAUTEUR_FEUILLE × e, merci-u1 ; une ligne de plus au Vu
  // et des effets de 5 et 6 lignes la débordaient (255 px dans 200 à 823 × 707). L'Humeur se dit sur la carte Épargner, le
  // Vu garde sa ligne, chaque effet tient en 4 lignes. Forme d'avant :
  //   assert.equal(t.effets.epargner, 'Son Humeur passe de − 10 à + 3. Tes Morsures sur elle sont levées ; elle reviendra.');
  //   assert.equal(t.vu[1], 'Humeur : ce qu\'Azur pense de toi. À − 5 ou moins, elle vise ton cœur.');
  //   assert.equal(t.effets.devorer, 'Toute Azur meurt et tombe au sol en lysat. Le laborantin, qui observe la boîte, le saura : Vigilance + 4 au lieu suivant. Plus elle monte, plus tôt il intervient.');
  //   assert.equal(…({ souche: 2, humeur: 1 }).effets.epargner, 'Son Humeur passe de + 1 à + 4. Tes Morsures sur elle sont levées ; elle reviendra.');)
  // (T2b-16, décision 244) À l'acte I, sans chiffre ; la forme d'avant reste à l'acte II, où le Troc et le Pacte le demandent
  assert.equal(t.effets.epargner, 'Elle ne t\'en veut plus : elle épargnera ton cœur plus volontiers. Tes Morsures sont levées ; elle reviendra.');
  assert.equal(A1.feuilleTraiterCartes({ souche: 2, humeur: -10, acte2: true }).effets.epargner, 'Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. Tes Morsures sont levées ; elle reviendra.');
  assert.doesNotMatch(t.effets.epargner, /→/);
  assert.equal(t.vu.length, 1, 'le Vu garde sa ligne');
  // (refondu au lot S1-1d, S1-07 ; forme d'avant : « Toute Azur meurt en lysat. … »)
  assert.equal(t.effets.devorer, 'Toute Azur meurt et nourrit le sol. Le laborantin qui t\'observe le saura : Vigilance + 4, il interviendra plus tôt.');
  assert.equal(A1.feuilleTraiterCartes({ souche: 2, humeur: 1, acte2: true }).effets.epargner, 'Son Humeur passe de + 1 à + 4 : plus haute, plus elle te ménage. Tes Morsures sont levées ; elle reviendra.');
  for (const x of [...t.vu, t.effets.devorer, t.effets.epargner]) conforme(x, 'carte Traiter');
});

test('U1e (c) Premier contact : la carte de fin dit le choix fait ; un autre lieu n\'a pas cette ligne', () => {
  const rang = 2;
  assert.deepEqual(carteFinLieuModele({ rang, cause: 'objectif', tic: 2900, pic: 200, choix: 'epargnee' }).lignes.slice(3), ['Tu as épargné Azur.']);
  assert.deepEqual(carteFinLieuModele({ rang, cause: 'objectif', tic: 2900, pic: 200, choix: 'devoree' }).lignes.slice(3), ['Tu as dévoré Azur.']);
  assert.deepEqual(carteFinLieuModele({ rang, cause: 'objectif', tic: 2900, pic: 200, choix: 'aucune' }).lignes.slice(3), ['Azur n\'a plus de cellule.']);
  // (refondu au lot V1 du J3, décision 148 c : une victoire dit ce qui l'a donnée, même sans choix lu, et Le détour dit la
  // sienne, textes/fins.js) ; forme d'avant :
  //   assert.equal(carteFinLieuModele({ rang, cause: 'objectif', tic: 2900, pic: 200 }).lignes.length, 3, 'sans choix lu : trois lignes, comme avant');
  //   assert.equal(carteFinLieuModele({ rang: 1, cause: 'objectif', tic: 5510, pic: 200, choix: 'epargnee' }).lignes.length, 3, 'Le détour : pas de ligne d\'Azur');
  assert.deepEqual(carteFinLieuModele({ rang, cause: 'objectif', tic: 2900, pic: 200 }).lignes.slice(3), ['Azur n\'a plus de cellule.'],
    // (refondu au lot S1-1b, décision 153 b : une victoire dit sa voie ; forme d'avant : « ['Azur est épargnée, ou n'a plus de
    // cellule.'], 'sans choix lu : la victoire générale' »)
    'sans choix lu : la seule voie qui reste');
  assert.deepEqual(carteFinLieuModele({ rang: 1, cause: 'objectif', tic: 5510, pic: 200, choix: 'epargnee' }).lignes.slice(3), ['Le flocon riche est resté relié après les 2 prélèvements.'], 'Le détour : pas de ligne d\'Azur');
  // le choix lu au champ 23 : épargnée, dévorée, sans cellule ; null tant qu'Azur vit (ou n'est pas vue)
  const v = vueDe('contact', 0);
  assert.equal(choixAzur(v), null);
  const S = v.souches, ligne = etat => { S[F.SO_LARGEUR + F.SO_NUMERO] = 2; S[F.SO_LARGEUR + F.SO_SOUCHE] = F.SOUCHE_AZUR; S[F.SO_LARGEUR + F.SO_ETAT] = etat; };
  ligne(F.SO_VIVANT | F.SO_EPARGNEE); assert.equal(choixAzur(v), 'epargnee');
  ligne(F.SO_DEVOREE); assert.equal(choixAzur(v), 'devoree');
  ligne(0); assert.equal(choixAzur(v), 'aucune');
  ligne(F.SO_VIVANT); assert.equal(choixAzur(v), null);
  for (const x of ['Tu as épargné Azur.', 'Tu as dévoré Azur.', 'Azur n\'a plus de cellule.']) conforme(x, 'fin');
});

test('U1e (c) Premier contact : la bulle Délié se pose sur la part séparée et dit comment la recoudre', () => {
  const W = 24, H = 24, plein = (n, x) => new Float32Array(n).fill(x);
  const v = {
    tic: 40, W, H, N: W * H, proprio: new Uint8Array(W * H), veines: new Float32Array(W * H * F.VE_LARGEUR), delieN: 1, delieX: 9.2,
    objectif: Float32Array.from([3, 0, 1, -1, -1, -1]), gisements: plein(F.GI_LIGNES * F.GI_LARGEUR, F.VIDE), taches: plein(F.TA_LIGNES * F.TA_LARGEUR, F.VIDE),
    epingles: plein(F.EP_LIGNES * F.EP_LARGEUR, F.VIDE), coeurs: plein(F.CO_LIGNES * F.CO_LARGEUR, F.VIDE),
    structures: plein(F.ST_LIGNES * F.ST_LARGEUR, F.VIDE), souches: plein(F.SO_LIGNES * F.SO_LARGEUR, F.VIDE),
    observateur: new Float32Array(F.OBS_LARGEUR), annonces: new Float32Array(F.AN_LIGNES * F.AN_LARGEUR),
  };
  // le corps relié : (2..6, 3), le cœur en (2, 3) ; la part séparée : (15..17, 14), sans veine vers le corps
  const cellule = (x, y) => { const i = y * W + x; v.proprio[i] = F.JOUEUR; for (let k = 0; k < 4; k++) v.veines[i * F.VE_LARGEUR + F.VE_D + k] = 1; };
  for (let x = 2; x <= 6; x++) cellule(x, 3);
  for (let x = 15; x <= 17; x++) cellule(x, 14);
  v.coeurs[F.CO_X] = 2; v.coeurs[F.CO_Y] = 3;
  const R = creerRencontres({ lieu: 'contact', notions: [], vues: 0 });
  R.trame(v, 0, {});
  const b = R.bulle();
  assert.equal(b.id, 'delie');
  assert.equal(b.ancre.genre, 'monde', 'sur la carte, plus sous l\'Économie');
  assert.ok(b.ancre.y === 14 && b.ancre.x >= 15 && b.ancre.x <= 17, `sur la part séparée (${b.ancre.x}, ${b.ancre.y})`);
  assert.equal(b.texte, 'Bras coupé : cette part de ton corps n\'est plus reliée au cœur. Elle coûte 9 S par pouls. Pour la recoudre, touche-la.');   // (décision 157 d : un toucher la recoud ; avant : « pose un Appel sur elle »)
  conforme(b.texte, 'bulle Délié');
});

test('U1e (c) Premier contact : la ligne du Pont dit ce que fait la Lame', () => {
  const l = A1.LIGNES_ACTE_I.find(x => x.id === 'contact.pont');
  const t = A1.texteLigne(l, {});
  assert.equal(t, `La Lame coupe une veine. Arme-la, traverse le Pont d'Azur, puis [${A1.bouton('confirmer')}] : la part d'au-delà n'est plus reliée à son cœur. À la souris : glisser au bouton droit.`);
  conforme(t, 'contact.pont');
});

test('U1e (c) Premier contact : le choix sur Azur suivi de trame en trame, jusqu\'à la carte de fin (vu au banc final-2)', () => {
  // Au banc final-2 (contact, 823), la carte de fin n'avait pas sa ligne : Dévorer retire toutes les cellules d'Azur
  // (traiter.js), sa ligne du champ 23 redevient VIDE (trame.js : vues = 0) et le bit 2 « dévorée » n'y est jamais écrit.
  // La page suit donc le choix à travers les trames : l'événement devore (ou epargne) du joueur sur Azur au champ 17,
  // l'état épargnée au champ 23, organismeMort d'Azur sans geste du joueur (« aucune cellule »).
  const v = vueDe('contact', 0), S = v.souches, E = v.evenements;
  const vider = () => { E.fill(0); for (let r = 0; r < F.SO_LIGNES; r++) if (S[r * F.SO_LARGEUR + F.SO_SOUCHE] === F.SOUCHE_AZUR) S[r * F.SO_LARGEUR + F.SO_NUMERO] = F.VIDE; };
  const azur = etat => { S[F.SO_LARGEUR + F.SO_NUMERO] = 2; S[F.SO_LARGEUR + F.SO_SOUCHE] = F.SOUCHE_AZUR; S[F.SO_LARGEUR + F.SO_ETAT] = etat; };
  const ev = (r, type, a1, a2) => { E[r * F.EV_LARGEUR + F.EV_TYPE] = type; E[r * F.EV_LARGEUR + F.EV_A1] = a1; E[r * F.EV_LARGEUR + F.EV_A2] = a2; };
  // Dévorer : Azur vue vivante, puis l'événement devore (org 2, par le joueur) et sa ligne vide dans la même trame
  let s = creerSuiviAzur();
  vider(); azur(F.SO_VIVANT | F.SO_A_MERCI); assert.equal(suivreAzur(v, s), null, 'vivante, à merci : pas encore de choix');
  vider(); ev(0, F.EVENEMENTS.devore, 2, F.JOUEUR); ev(1, F.EVENEMENTS.organismeMort, 2, 0);
  assert.equal(choixAzur(v), null, 'la trame seule ne le dit pas : la ligne d\'Azur est vide');
  assert.equal(suivreAzur(v, s), 'devoree');
  vider(); assert.equal(suivreAzur(v, s), 'devoree', 'gardé dans les trames suivantes');
  assert.deepEqual(carteFinLieuModele({ rang: 2, cause: 'objectif', tic: 2880, pic: 165, choix: s.choix }).lignes.slice(3), ['Tu as dévoré Azur.']);
  // Épargner : l'événement epargne, puis l'état épargnée au champ 23
  s = creerSuiviAzur();
  vider(); azur(F.SO_VIVANT); suivreAzur(v, s);
  vider(); azur(F.SO_VIVANT); ev(0, F.EVENEMENTS.epargne, 2, F.JOUEUR); assert.equal(suivreAzur(v, s), 'epargnee');
  s = creerSuiviAzur();
  vider(); azur(F.SO_VIVANT | F.SO_EPARGNEE); assert.equal(suivreAzur(v, s), 'epargnee');
  // Azur morte sans geste du joueur : plus aucune cellule
  s = creerSuiviAzur();
  vider(); azur(F.SO_VIVANT); suivreAzur(v, s);
  vider(); ev(0, F.EVENEMENTS.organismeMort, 2, 0); assert.equal(suivreAzur(v, s), 'aucune');
  // le geste d'une autre souche, ou la mort d'un autre organisme, ne comptent pas
  s = creerSuiviAzur();
  vider(); azur(F.SO_VIVANT); suivreAzur(v, s);
  vider(); azur(F.SO_VIVANT); ev(0, F.EVENEMENTS.devore, 2, 3); ev(1, F.EVENEMENTS.organismeMort, 3, 0); assert.equal(suivreAzur(v, s), null);
});

test('U1e (c) vu au banc final-2 : chaque texte neuf tient sa place en 823 × 707', () => {
  // Mesures du banc final-2 (Chromium, 14 px) : 6,7 px par signe environ. Le panneau Objectif (262 px, 136 de haut) tient
  // une ligne de condition et une d'issue de 34 signes au plus en 823 × 707, de 29 en 1400 × 966 (19 px dans 262 px) :
  // 27 au plus pour garder une marge ; la colonne d'un cran (165 px), 24 signes ; un bouton de
  // coin (56 px), un mot de 8 signes au plus (« Lentille » tient, « Reprendre » débordait).
  for (const t of [A1.OBJECTIFS_PANNEAU.relie.condition, A1.OBJECTIFS_PANNEAU.relie.issue, A1.OBJECTIFS_PANNEAU.rivale.issue]) assert.ok([...t].length <= 27, `une ligne : ${t}`);
  for (const t of A1.EFFETS_CRANS) assert.ok([...t].length <= 24, `un cran : ${t}`);
  for (const [nom, [, mot]] of Object.entries(A1.SIGNES_BOUTONS)) assert.ok([...mot].length <= 8, `bouton ${nom} : ${mot}`);
  // l'Économie à deux lignes d'addition et deux puces : 183 px au banc (detour-43-bulle-delie) ; sa place les tient
  const d = disposition(823, 707, { u1: true, j2: true });
  assert.ok(d.places.economie.h >= 184, `place de l'Économie : ${d.places.economie.h} px`);
});
