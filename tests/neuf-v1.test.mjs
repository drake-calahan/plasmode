// Lot V1, corrections après la contre-épreuve du joueur neuf (docs/v2/j3/neuf-v1.md, § 6 ; cahier du jalon 3, § 0.33,
// décision 148 e). Chaque essai prend un défaut reproduit du rapport :
//   (M1) majeur : la feuille Dévorer / Épargner restait ouverte après la levée de la merci (« 0:00 · Temps arrêté :
//        choisis »), et [Épargner] puis [Confirmer] y lançaient un acte que la logique refuse sans le dire (refus 14) ;
//   (M2) majeur : l'aperçu d'une Morsure ne nommait pas la Morsure (« + 23 − 8 − 1 ± 0 = + 14 · 2 meurent · 0 tombent ») ;
//   (m1) mineur : l'épingle d'une Morsure se lisait « Cible : sol », dans sa feuille et dans « Remplacer quelle épingle ? » ;
//   (m2) mineur : le bandeau comptait deux fois le jeton d'une Morsure (pris par son épingle et immobilisé), d'où des
//        logements d'Appels qui passent de 2 à 4 puis reviennent sans cause ;
//   (m3) mineur : la légende de lentille passait sous la feuille du bas (panneau Pouls), et les étiquettes « tombe dans N
//        pouls » de la Solidité se posaient sur les étiquettes de la scène (« ton Artère », Azur) ;
//   (m4) outil : au banc, __v2.avancer traversait la pause de la merci (18 s sautées sans arrêt).
// Mutations qui doivent faire échouer ces essais : la fermeture de la feuille Traiter ôtée de trameJ2 ; [Épargner] sans
// le test de la merci ; le nom de l'acte ôté du fantôme ; cibleEpingle qui ignore le type 5 ; l'épingle de Morsure
// comptée « pris » ; la légende laissée à sa place sous une feuille ouverte ; `eviter` ignoré par fronts() ;
// etiquettesScene sans les étiquettes « tombe » ; __v2.avancer sans l'arrêt à la pause qui commence.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { disposition as dispositionHud, modeleHud, feuilleDe, questionDe, creerHud } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { couchesJ2, etiquettesScene, creerLentilles } from '../src/interface/lentilles.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { mondeDe } from '../src/jeu/partie.js';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { creerNaifContact } from '../tools/automates/naif-contact-ecran.mjs';
import { TYPE_MORSURE } from '../src/logique/intention.js';
import { creerDocument } from './aides/dom.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const source = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const LIEU = JSON.parse(source('../src/logique/lieux/contact.json'));
// (refondu au lot S1-1a du sprint S1, § 0.4 : les tics de ces vues — la merci au tic 2 571, le front au tic 1 151 — ont été relevés
// avant les données S1 de Premier contact ; les parties qui les donnent se jouent donc sans elles, `source` ; ancienne forme :
// partieEcranJ2('contact', 1, { … }) sur le lieu livré)
const NOTIONS = [...LIEU.notions, ...(LIEU.aides || [])], ACTES = LIEU.actes ?? ['devorer', 'epargner'];
const cloner = v => { const c = {}; for (const [k, x] of Object.entries(v)) c[k] = ArrayBuffer.isView(x) ? x.slice() : x; return c; };
const recouvre = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
// deux étiquettes centrées (x, y au centre ; l, h)
const chevauche = (p, q) => Math.abs(p.x - q.x) < (p.l + q.l) / 2 && Math.abs(p.y - q.y) < (p.h + q.h) / 2;
function cameraDe(v, L = 1400, H = 966) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, dispositionHud(L, H, { j2: true, u1: true }).marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}
// une ligne de merci active du joueur au champ 28
function marqueMerci(v) {
  for (let r = 0; r < F.ME_LIGNES; r++) { const b = r * F.MC_LARGEUR; if (v.mercisCicatrices[b] !== F.VIDE && v.mercisCicatrices[b + 3] === F.JOUEUR && v.mercisCicatrices[b + 2] > v.tic) return true; }
  return false;
}

// Premier contact, graine 1 : la politique à l'écran jusqu'à la merci (tic 2 571 au relevé merci-contact-v1.jsonl) ; la
// vue de la merci gardée, et la première vue où un front au contact d'Azur perd (champ 21 de 1 à 254 : tic 1 151).
const avecFront = v => { for (let i = 0; i < v.N; i++) if (v.contact[i] >= 1 && v.contact[i] <= 254) return true; return false; };
let FRONT = null;
const MERCI = (() => {
  let vue = null;
  partieEcranJ2('contact', 1, { source: sansS1(LIEU), duree: 2700, voir: v => { if (vue === null && marqueMerci(v)) vue = cloner(v); if (FRONT === null && avecFront(v)) FRONT = cloner(v); } });
  return vue;
})();
// Premier contact, graine 1 : le joueur naïf (il mord Azur où l'écran l'y invite), 1 200 tics ; à chaque trame, les
// jetons du joueur dans la logique et les jetons montrés au bandeau ; la première vue où une épingle de Morsure est posée.
const NAIF = (() => {
  let P = null, morsure = null;
  const ecarts = [], d = dispositionHud(1400, 966, { j2: true, u1: true });
  let camera = null, vues = 0, avecMorsure = 0;
  partieEcranJ2('contact', 1, { source: sansS1(LIEU),
    duree: 1200, decider: creerNaifContact({ variante: 'etiquette' }).decider, suivre: p => { P = p; },
    voir: v => {
      vues++;
      camera ??= cameraDe(v);
      const logique = mondeDe(P).organismes[1].etat.jetons.length;
      const b = modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: NOTIONS, actes: ACTES }).bandeau;
      let mord = false;
      for (let r = 0; r < F.EP_LIGNES; r++) if (v.epingles[r * F.EP_LARGEUR] !== F.VIDE && v.epingles[r * F.EP_LARGEUR + F.EP_TYPE] === TYPE_MORSURE) mord = true;
      if (mord) { avecMorsure++; if (morsure === null) morsure = cloner(v); }
      if (b.jetons.length !== logique && ecarts.length < 5) ecarts.push({ tic: v.tic, logique, bandeau: [...b.jetons] });
    },
  });
  return { ecarts, morsure, vues, avecMorsure };
})();

// La vue de la merci levée : 181 tics plus tard, la ligne de merci libérée (traiter.js : merciLeve, ligne rendue), aucun
// événement de merci au tic.
function merciLevee(v) {
  const w = cloner(v);
  w.tic = v.tic + 181;
  for (let r = 0; r < F.ME_LIGNES; r++) { const b = r * F.MC_LARGEUR; if (w.mercisCicatrices[b + 3] === F.JOUEUR) w.mercisCicatrices[b] = F.VIDE; }
  w.evenements.fill(F.VIDE);
  return w;
}

test('V1 neuf (M1) : la feuille Dévorer / Épargner se ferme à la levée de la merci ; hors merci, [Épargner] ne lance rien', () => {
  assert.ok(MERCI, 'la merci vue avant le tic 2 700');
  const camera = cameraDe(MERCI);
  const controle = creerControle({ camera, notions: NOTIONS, actes: ACTES });
  controle.trame(MERCI);
  assert.equal(controle.etat().feuille?.genre, 'traiter', 'la feuille Traiter ouverte à la merci');
  // la merci levée (le joueur a repris le temps sans choisir) : la feuille se ferme
  const leve = merciLevee(MERCI);
  controle.trame(leve);
  const f = controle.etat().feuille;
  assert.ok(f === null || f.genre !== 'traiter', `feuille encore ouverte : ${JSON.stringify(f)}`);
  // et [Épargner], [Dévorer] ne lancent aucun fantôme
  for (const nom of ['epargner', 'devorer']) {
    assert.equal(controle.bouton(nom), false, `[${nom}] hors merci`);
    assert.equal(controle.etat().fantome, null, `aucun fantôme après [${nom}]`);
  }
  // l'aperçu ouvert pendant la merci (carte Épargner touchée) tombe avec elle : rien ne reste à confirmer
  const c2 = creerControle({ camera: cameraDe(MERCI), notions: NOTIONS, actes: ACTES });
  c2.trame(MERCI);
  assert.equal(c2.bouton('epargner'), true, '[Épargner] à la merci');
  assert.ok(c2.etat().fantome && c2.etat().fantome.acte === 'epargner');
  c2.trame(leve);
  assert.equal(c2.etat().fantome, null, 'le fantôme d\'Épargner annulé à la levée');
  assert.ok(c2.etat().feuille === null || c2.etat().feuille.genre !== 'traiter');
});

test('V1 neuf (M2) : l\'aperçu d\'un acte nomme l\'acte — « Morsure · … », « Épargner · … », « Dévorer · … »', () => {
  const v = cloner(MERCI), L = 1400, H = 966, camera = cameraDe(v, L, H), d = dispositionHud(L, H, { j2: true, u1: true });
  const cas = [[{ type: 'mordre', cible: 2, x: 90, y: 57 }, 'Morsure'], [{ type: 'traiter', cible: 2, acte: 'epargner' }, 'Épargner'], [{ type: 'traiter', cible: 2, acte: 'devorer' }, 'Dévorer']];
  for (const [fantome, nom] of cas) {
    const m = modeleHud({ vue: v, etat: { fantome }, camera, disposition: d, notions: NOTIONS, actes: ACTES });
    assert.equal(m.fantome?.nom, nom, `${fantome.type} ${fantome.acte ?? ''}`);
  }
  // à l'écran : le texte de la boîte du fantôme commence par le nom, en calcul comme prêt (champ 31, statut 2)
  for (const statut of [1, 2]) {
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    const dd = hud.disposer(L, H, { u1: true }); ecran.disposer(L, H, { u1: true });
    const w = cloner(v); w.pause[1] = statut;
    const m = modeleHud({ vue: w, etat: { fantome: cas[0][0] }, camera, disposition: dd, notions: NOTIONS, actes: ACTES });
    ecran.image(m, w, camera, { fantome: cas[0][0] }, {});
    const t = document.body.querySelector('[data-role=fantome-texte]')?.textContent ?? '';
    assert.match(t, /^Morsure · /, `statut ${statut} : « ${t} »`);
    // (refondu au lot S1-1d, SPEC S1 § 3.3 point 5 : l'aperçu prêt dit ce que l'acte entraîne, et ne dit plus « 0 meurent » d'une
    // Morsure sans mort prévue ; le compte des morts est éprouvé par tests/ressenti-s1.test.mjs. Forme d'avant : « /meurent/ »)
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « /jeton pris tant qu'elle mord/ »)
    if (statut === 2) assert.match(t, /Appel pris tant qu'elle mord/);
  }
});

test('V1 neuf (m1) : l\'épingle d\'une Morsure se lit « Cible : Morsure sur Azur », dans sa feuille et dans la question', () => {
  const v = NAIF.morsure;
  assert.ok(v, 'une Morsure posée par le naïf avant le tic 1 200');
  let numero = -1;
  for (let r = 0; r < F.EP_LIGNES; r++) if (v.epingles[r * F.EP_LARGEUR] !== F.VIDE && v.epingles[r * F.EP_LARGEUR + F.EP_TYPE] === TYPE_MORSURE) numero = v.epingles[r * F.EP_LARGEUR];
  const f = feuilleDe(v, { genre: 'epingle', numero });
  const vu = [f.vu].flat()[0];
  assert.match(vu, /^Cible : Morsure sur Azur · âge /, vu);
  const q = questionDe(v, { cible: { x: 50, y: 50 } });
  const ligne = q.epingles.find(e => e.numero === numero);
  assert.match([ligne.texte].flat()[0], /^Cible \d : Morsure sur Azur · âge /);
  // un Appel garde sa cible (sol, flocon ou tache)
  for (const e of q.epingles) if (e.numero !== numero) assert.doesNotMatch([e.texte].flat()[0], /Morsure/);
});

test('V1 neuf (m2) : le bandeau montre autant de jetons que le joueur en a — le jeton d\'une Morsure, immobilisé, n\'est pas aussi « pris »', () => {
  assert.ok(NAIF.vues > 1000, `${NAIF.vues} trames`);
  assert.ok(NAIF.avecMorsure > 0, 'des trames avec une épingle de Morsure');
  assert.deepEqual(NAIF.ecarts, [], 'jetons du bandeau contre jetons de la logique');
});

test('V1 neuf (m3) : la légende de lentille ne passe pas sous la feuille du bas ni sous le panneau Pouls', () => {
  const v = MERCI;
  for (const [L, H] of [[1400, 966], [823, 707]]) {
    const d = dispositionHud(L, H, { j2: true, u1: true }), camera = cameraDe(v, L, H);
    const pouls = modeleHud({ vue: v, etat: { lentille: 2, feuille: { genre: 'pouls' } }, camera, disposition: d, notions: NOTIONS, actes: ACTES });
    assert.ok(pouls.pouls && pouls.legende, `${L} : Pouls et légende montrés`);
    assert.ok(!recouvre(pouls.legende.place, pouls.pouls.place), `${L} : légende ${JSON.stringify(pouls.legende.place)} sous le Pouls ${JSON.stringify(pouls.pouls.place)}`);
    const feuille = modeleHud({ vue: v, etat: { lentille: 2, feuille: { genre: 'traiter', org: 2, leve: false, puces: [] } }, camera, disposition: d, notions: NOTIONS, actes: ACTES });
    assert.ok(feuille.feuille && feuille.legende, `${L} : feuille et légende montrées`);
    assert.ok(!recouvre(feuille.legende.place, d.places.feuille), `${L} : légende ${JSON.stringify(feuille.legende.place)} sous la feuille ${JSON.stringify(d.places.feuille)}`);
    // sans feuille, la légende garde sa place
    const seule = modeleHud({ vue: v, etat: { lentille: 2 }, camera, disposition: d, notions: NOTIONS, actes: ACTES });
    assert.deepEqual(seule.legende.place, d.places.legende, `${L} : la place d'avant sans feuille`);
  }
});

test('V1 neuf (m3) : une étiquette « tombe dans N pouls » ne se pose pas sur une étiquette de la scène, et les puces l\'évitent', () => {
  assert.ok(FRONT, 'un front qui perd, vu avant la merci');
  const v = FRONT, camera = cameraDe(v), etat = { lentille: 2 };
  const libre = couchesJ2(v, etat, camera, { solidite: 2, sortie: {} });
  assert.ok(libre.solidite && libre.solidite.tombe.length > 0, 'des fronts au contact d\'Azur');
  const t0 = libre.solidite.tombe[0], obstacle = { x: t0.x, y: t0.y, l: t0.l, h: t0.h };
  const evite = couchesJ2(v, etat, camera, { solidite: 2, sortie: {}, eviter: [obstacle] });
  for (const t of evite.solidite.tombe) assert.ok(!chevauche(t, obstacle), `« ${t.texte} » sur l'étiquette de la scène`);
  // la toile : les étiquettes « tombe » posées sont rendues avec la scène, et etiquettesScene les donne aux puces
  const document = creerDocument(), toile = document.createElement('canvas');
  const s = creerLentilles({ toile, densite: () => 1 }).dessiner(v, etat, camera, { largeur: 1400, hauteur: 966, j2: { solidite: 2 }, u1: true });
  assert.ok(Array.isArray(s.tombe) && s.tombe.length > 0, 'la scène porte ses étiquettes « tombe »');
  const liste = etiquettesScene(s, []);
  for (const t of s.tombe) assert.ok(liste.includes(t), `« ${t.texte} » dans etiquettesScene`);
});

test('V1 neuf (m4) : au banc, __v2.avancer s\'arrête au tic où le contrôle met le jeu en pause (la merci), et le dit', () => {
  const p = source('../src/jeu/principal.js');
  const corps = /avancer\(s\) \{([\s\S]*?)\n    \},/.exec(p)?.[1] ?? '';
  assert.ok(corps.length > 0, 'avancer(s) trouvé');
  // la pause d'avant l'appel est lue, et la boucle s'arrête quand une pause commence pendant l'appel
  assert.match(corps, /const pauseAvant = controle\.etat\(\)\.pause/);
  assert.match(corps, /if \(!pauseAvant && controle\.etat\(\)\.pause\) break;/);
  // le contrôle met bien le jeu en pause à la merci, au banc comme en jeu (sa vitesse d'entrée vaut 1)
  const c = creerControle({ camera: cameraDe(MERCI), notions: NOTIONS, actes: ACTES });
  assert.equal(c.etat().pause, false);
  c.trame(MERCI);
  assert.equal(c.etat().pause, true, 'la merci met en pause');
});
