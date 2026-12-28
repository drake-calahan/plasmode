// Lot U1c du J3 (décision 125 ; audit de la passe d'interface, § 3.8 et § 4, maquette contact-2-merci-823, tâche U1-11
// du § 5) : la feuille de décision du cœur d'une rivale à merci, sous la disposition u1, en deux cartes côte à côte,
// Dévorer (bord rouge) et Épargner (bord bleu), chacune avec son effet en phrases ; en tête « Le cœur d'Azur ne tient
// plus · 0:18 » et, tant que le temps est arrêté, « Temps arrêté : choisis ». Chaque chiffre reste lu dans la trame
// (champs 23 et 28). Hors de u1 (portrait, ou sans la passe), la feuille Traiter du J2 ne change pas (hud-j2.test.mjs).
// L'essai de l'audit : la feuille tient dans HAUTEUR_FEUILLE × e (583 × 200 en 823 × 707, 1096 × 270 en 1400 × 966),
// estimé ici comme ecran-j2.test.mjs l'estime (largeurTexte : 8 px par caractère à 14 px), avec les mesures de la feuille
// de style ; le banc mesure ensuite la page réelle (scrollHeight ≤ clientHeight).
// Mutations qui doivent faire échouer ces essais : les cartes montrées hors de u1 ; un effet écrit sans le chiffre lu
// (l'Humeur d'après, « Vigilance + 4 ») ; « Temps arrêté » montré quand le temps court ; un bord de carte d'une autre
// couleur ; la feuille plus haute que sa place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { disposition, feuilleDe, creerHud, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { largeurTexte } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur, coderStructure, TYPES_STRUCTURE, GENRES_INTENTION, VIDE } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import * as A1 from '../src/interface/textes/acte1.js';

// (par l'espace de noms : avant le code, l'essai échoue sur ses assertions et non à l'import)
const feuilleTraiterCartes = o => A1.feuilleTraiterCartes(o), ARRET_CHOISIS = A1.ARRET_CHOISIS;

const TOUTES = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde'];
const ACTES = ['devorer', 'epargner'];
// (la vue de hud-j2.test.mjs : le joueur, Azur à 26 cellules, sa merci au champ 28 qui finit 180 tics plus tard)
const CORPS = [...segment(52, 52, 66, 52), [52, 51], [52, 53], [51, 52]];
const AZUR = [...segment(70, 60, 82, 60), ...segment(70, 61, 82, 61)].map(([x, y]) => [x, y, 2]);
function vue(o = {}) {
  const tic = o.tic ?? 600;
  return creerLecteur().lire(trameEveil({
    tic, corps: CORPS, etrangers: AZUR, structures: [{ numero: 7, t: 'tronc', cellules: segment(55, 52, 64, 52) }],
    epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 },
    j2: {
      souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, o.humeur ?? -1, o.merci === false ? 1 : 9, AZUR.length, 5000, 2000]],
      feuilles: [[1.5, 0.4, 2.2, 0, 0.7, GENRES_INTENTION.appelGisement, 68, 52, 3.2, 1.1]],
      structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 60, 0, 0, 1000, 1, 5]],
      intentionsAutres: [[2, GENRES_INTENTION.morsure, 66, 52, 1, tic + 100]],
      mercisCicatrices: o.merci === false ? [[VIDE, 0, 0, 0]] : [[2, 0, tic + 180, 1]],
      observateur: [0, 0, 0, 0, 0, 0, 0, 0], annonces: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
      tableauBord: [new Array(24).fill(0)], poussees: [[0, 0, 0, 0, 0]], epinglesJetons: [[3, 1, 0]],
      pioche: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1]], profilFin: [[0, 0, 0, 0, 0, 0]],
      apercusCartes: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    },
  }));
}
const TRAITER = { genre: 'traiter', org: 2 };
// (refondu au lot U1e, décision 138 c : le laborantin et la Vigilance expliqués, l'Humeur écrite « de − 1 à + 3 » et ce
// qu'elle fait. Formes d'avant : « Toute Azur meurt et tombe au sol en lysat. Le laborantin le saura : Vigilance + 4 au lieu
// suivant. » ; Épargner « Humeur d'Azur − 1 → 3. Tes Morsures sur elle sont levées ; elle reviendra. », « Humeur d'Azur + 4
// → 7 », « Humeur d'Azur − 10 → 3 ».)
// (refondu au lot S1-1d, S1-07 ; forme d'avant : « Toute Azur meurt en lysat. … »)
const DEVORER = 'Toute Azur meurt et nourrit le sol. Le laborantin qui t\'observe le saura : Vigilance + 4, il interviendra plus tôt.';
// (T2b-16, décision 244 ; formes d'avant : « Son Humeur passe de − 1 à + 3 : plus haute, plus elle te ménage. … », et « · Humeur − 1 » à la ligne d'Azur ; elles restent à l'acte II)
const EPARGNER = 'Elle épargnera ton cœur plus volontiers. Tes Morsures sont levées ; elle reviendra.';

test('U1-11 : sous u1, la feuille Traiter en deux cartes — titre, ligne d\'Azur, Dévorer et Épargner avec leur effet lu dans la trame', () => {
  const v = vue({ humeur: -1 });
  const f = feuilleDe(v, TRAITER, { notions: TOUTES, actes: ACTES, u1: true, pause: true });
  assert.equal(f.cartes, true, 'la feuille dit ses cartes');
  // (refondu au lot S1-1b, décision 153 a : le même mot que l'Objectif et la Menace. Forme d'avant : « Le cœur d'Azur ne
  // tient plus · 0:18 », ici et au DOM plus bas)
  assert.equal(f.titre, 'Azur est à ta merci · 0:18', 'le titre et le décompte de la merci (champ 28 : 180 tics)');
  assert.equal(f.arret, A1.ARRET_CHOISIS);
  assert.equal(A1.ARRET_CHOISIS, 'Temps arrêté : choisis');
  assert.deepEqual(f.vu, ['Azur : 26 cellules vues · Trésor 2 S'], 'cellules (vues : 153 c ; avant, « 26 cellules ») et Trésor au champ 23');
  assert.deepEqual(f.pourquoi, [], 'les effets passent dans les cartes');
  assert.deepEqual(f.decisions.map(d => [d.nom, d.texte, d.apercu]), [
    ['devorer', 'Dévorer', DEVORER],
    ['epargner', 'Épargner', EPARGNER],
  ]);
  // l'Humeur du champ 23, et celle d'après, max(h + 3, 3) : elle ne t'en veut plus, si elle t'en voulait (− 10 → 3)
  assert.equal(feuilleDe(vue({ humeur: 4 }), TRAITER, { notions: TOUTES, actes: ACTES, u1: true }).decisions[1].apercu.split('.')[0], 'Elle épargnera ton cœur plus volontiers');
  assert.equal(feuilleDe(vue({ humeur: -10 }), TRAITER, { notions: TOUTES, actes: ACTES, u1: true }).decisions[1].apercu.split(' :')[0], 'Elle ne t\'en veut plus');
  // le temps court : pas de « Temps arrêté »
  assert.equal(feuilleDe(v, TRAITER, { notions: TOUTES, actes: ACTES, u1: true, pause: false }).arret, null);
  // un acte fermé au lieu : sa carte n'est pas montrée ; la notion fermée : aucune carte
  assert.deepEqual(feuilleDe(v, TRAITER, { notions: TOUTES, actes: ['epargner'], u1: true }).decisions.map(d => d.nom), ['epargner']);
  assert.deepEqual(feuilleDe(v, TRAITER, { notions: ['appel'], actes: ACTES, u1: true }).decisions, []);
  // hors de u1 : la feuille du J2, inchangée
  const j2 = feuilleDe(v, TRAITER, { notions: TOUTES, actes: ACTES });
  assert.ok(!j2.cartes, 'sans u1, pas de cartes');
  assert.equal(j2.vu[0], 'Cœur d\'Azur à merci · 0:18');
  assert.ok(j2.decisions.every(d => d.apercu === undefined), 'sans u1, des boutons sans aperçu');
  // les textes passent le relevé du lexique
  const t = feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 66, tresor: 15, humeur: -10 });
  const textes = [f.titre, f.arret, ...f.vu, ...f.decisions.map(d => d.apercu), t.titre, ...t.vu, t.effets.devorer, t.effets.epargner];
  // (forme d'avant, corrigée avant le code : relever() prend un texte, pas une liste)
  //   const manques = relever(textes);
  //   assert.equal(manques.length, 0, decrireManques(manques));
  for (const x of textes) { const m = relever(x); assert.deepEqual(m, [], decrireManques(x, m)); }
});

test('U1-11 : le modèle du HUD passe u1 et la pause à la feuille ; à la disposition sans u1, la feuille du J2', () => {
  const v = vue();
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { u1: true, j2: true }), c = camera(v, L, H);
    const m = modeleHud({ vue: v, etat: { feuille: TRAITER, pause: true }, camera: c, disposition: d, notions: TOUTES, actes: ACTES });
    assert.equal(m.feuille.cartes, true, `${L} × ${H}`);
    assert.equal(m.feuille.arret, A1.ARRET_CHOISIS);
    assert.equal(modeleHud({ vue: v, etat: { feuille: TRAITER }, camera: c, disposition: d, notions: TOUTES, actes: ACTES }).feuille.arret, null);
  }
  const d0 = disposition(823, 707, { j2: true });
  assert.ok(!modeleHud({ vue: v, etat: { feuille: TRAITER, pause: true }, camera: camera(v, 823, 707), disposition: d0, notions: TOUTES, actes: ACTES }).feuille.cartes);
});

function camera(v, L, H) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
// le nombre de lignes d'un texte coupé mot à mot dans `l` px (`k` : la taille du texte sur 14 px)
function motAMot(t, l, k = 1) {
  let n = 1, ligne = '';
  for (const m of t.split(' ')) { const e = ligne ? `${ligne} ${m}` : m; if (!ligne || largeurTexte(e) * k <= l) ligne = e; else { n++; ligne = m; } }
  return n;
}

test('U1-11 : la feuille de style des cartes (bords rouge et bleu, deux colonnes égales) et la feuille tient dans HAUTEUR_FEUILLE × e', () => {
  const regles = [
    '.hud .feuille-j2[data-cartes="1"] { flex-wrap: wrap; row-gap: 8px; align-content: flex-start; }',
    '.hud .feuille-j2[data-cartes="1"] h3, .hud .feuille-j2[data-cartes="1"] section.pourquoi { display: none; }',
    '.hud .feuille-j2[data-cartes="1"] section.vu, .hud .feuille-j2[data-cartes="1"] section.decision { flex: 1 0 100%; }',
    '.hud .feuille-j2[data-cartes="1"] section.decision > div { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }',
    '.hud .feuille-j2[data-cartes="1"] .action { min-width: 0; min-height: 0; text-align: left; padding: calc(8px * var(--e, 1)) calc(10px * var(--e, 1)); border: 2px solid; border-radius: 10px; font-size: var(--t-gros, 18px); line-height: calc(22px * var(--e, 1)); font-weight: 700; }',
    '.hud .feuille-j2[data-cartes="1"] .action[data-nom="devorer"] { border-color: #ff6a4d; }',
    '.hud .feuille-j2[data-cartes="1"] .action[data-nom="epargner"] { border-color: #6cb2ff; }',
    '.hud .feuille-j2[data-cartes="1"] .action .apercu { margin-top: 2px; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); font-weight: 400; color: #c9c1ab; opacity: 1; white-space: normal; }',
    '.hud .feuille-j2[data-cartes="1"] section.vu .ligne { color: #c9c1ab; line-height: calc(17px * var(--e, 1)); }',
    '.hud .feuille .entete { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex: 1 0 100%; line-height: calc(22px * var(--e, 1)); }',
    '.hud .feuille .entete .titre { font-weight: 700; white-space: nowrap; }',
    '.hud .feuille .entete .arret { white-space: nowrap; color: #ffd27a; border: 1px solid #ffd27a; border-radius: 999px; padding: 0 10px; line-height: calc(20px * var(--e, 1)); }',
    '.hud .feuille .entete .arret::before { content: "❚❚ "; }',
  ];
  for (const r of regles) assert.ok(STYLE.includes(r), `STYLE porte : ${r}`);
  // la feuille : padding 10 px 14 px (ecran-j2.test.mjs les lit) ; entête 22 e, écart 8, ligne d'Azur 17 e, écart 8 ; une
  // carte : bords 2 + 2, padding 8 e + 8 e, son nom 22 e, 2 px, puis l'effet en lignes de 17 e, dans (l − 10) / 2 − 4 − 20 e
  const pires = [feuilleTraiterCartes({ souche: 2, reste: 5990, cellules: 1999, tresor: 199, humeur: -10 }), feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 66, tresor: 15, humeur: 4 }), feuilleTraiterCartes({ souche: 2, reste: 5990, cellules: 1999, tresor: 199, humeur: -10, acte2: true })];   // (244) la phrase de l'acte II est la plus longue
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { u1: true, j2: true }), e = d.e, F = d.places.feuille, I = F.l - 28;
    for (const t of pires) {
      const entete = largeurTexte(t.titre) * e + 12 + (largeurTexte(`❚❚ ${ARRET_CHOISIS}`) + 22) * e;
      assert.ok(entete <= I, `${L} × ${H} : l'entête tient sur une ligne (${Math.round(entete)} px dans ${I})`);
      const carte = (I - 10) / 2 - 4 - 20 * e;
      const n = Math.max(motAMot(t.effets.devorer, carte, e), motAMot(t.effets.epargner, carte, e));
      const vuL = t.vu.reduce((s, x) => s + motAMot(x, I, e), 0);
      const haut = 20 + 22 * e + 8 + 17 * e * vuL + 8 + 4 + 16 * e + 22 * e + 2 + 17 * e * n;
      assert.ok(haut <= F.h, `${L} × ${H} : ${Math.round(haut)} px dans ${F.h} (effets sur ${n} lignes de ${Math.round(carte)} px)`);
    }
  }
});

test('U1-11 : le DOM — la feuille porte data-cartes, son entête (titre, Temps arrêté), deux cartes nommées avec leur effet ; leur toucher va au contrôle', () => {
  const document = creerDocument(), appels = [], controle = { bouton: (...a) => { appels.push(a); return true; } };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const v = vue({ humeur: -1 });
  hud.disposer(823, 707, { u1: true }); const d = ecran.disposer(823, 707, { u1: true });
  const c = camera(v, 823, 707);
  const image = etat => { const m = modeleHud({ vue: v, etat, camera: c, disposition: d, notions: TOUTES, actes: ACTES }); hud.image(m); ecran.image(m, v, c, etat); return m; };
  image({ feuille: TRAITER, pause: true });
  const feuille = role(document.body, 'feuille');
  assert.ok(visible(feuille));
  assert.equal(feuille.getAttribute('data-cartes'), '1');
  const entete = role(feuille, 'feuille-entete');
  assert.ok(entete && visible(entete), 'l\'entête des cartes');
  assert.equal(role(entete, 'feuille-titre').textContent, 'Azur est à ta merci · 0:18');
  const arret = role(entete, 'feuille-arret');
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : une espace ordinaire)
  assert.ok(visible(arret)); assert.equal(arret.textContent, 'Temps arrêté\u00a0: choisis');
  const cartes = chercher(feuille, e => e.tagName === 'BUTTON' && ['devorer', 'epargner'].includes(e.getAttribute('data-nom')));
  assert.deepEqual(cartes.map(b => b.getAttribute('data-nom')), ['devorer', 'epargner']);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `textContent` tel quel)
  const effet = b => chercher(b, e => e.getAttribute && e.getAttribute('data-role') === 'apercu')[0]?.textContent.replaceAll('\u00a0', ' ');
  assert.equal(effet(cartes[0]), DEVORER);
  assert.equal(effet(cartes[1]), EPARGNER);
  cartes[0].declencher('click'); cartes[1].declencher('click');
  assert.deepEqual(appels, [['devorer'], ['epargner']]);
  // le temps repart : l'entête reste, sans « Temps arrêté »
  image({ feuille: TRAITER });
  assert.ok(visible(entete) && !visible(arret));
  // une autre feuille : ni cartes ni entête
  image({ feuille: { genre: 'rivale', org: 2, x: 80, y: 61 } });
  assert.equal(feuille.getAttribute('data-cartes'), '0');
  assert.ok(!visible(entete));
});
