// Décision 154 du J3 (sprint S1, lot S1-1f), à l'écran : (c) la ligne d'état d'un corps sans Appel et les trois crans de
// Curiosité, (d) un Appel ne se confond plus avec un flocon, (e) une Morsure usée se dit, (f) un geste sur le corps ou près
// d'Azur répond toujours, (h) La lampe sans « 0:30 », (n1, n2) les deux mineurs de contre-s1-1d-b.md. Trames fabriquées.
// Mutations qui doivent faire échouer un essai : la ligne d'état montrée pendant un Appel, un Appel qui attend son tic ou un
// refus ; « attend » écrit au cran 2 ; la ligne écrite sous la règle d'avant ; l'Appel redessiné en disque sur sa cible ; la
// Morsure usée sans ligne de carnet ; [Appel] offert sur une cellule d'Azur ; Z1 et Z12 (les verrous lus après les réglages ;
// le cran tenu, recliqué, qui ne verrouille rien à l'écran).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur, RAISONS, COMMANDES } from '../src/interface/lecteur-trame.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, modeleHud, disposition, panneauPouls, placeBulle, carteDe } from '../src/interface/hud.js';
import { blocages, placeExiste } from './aides/bulles-208.mjs';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { TEXTES_BULLES } from '../src/interface/rencontres.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { gisementDe } from '../src/interface/vue-ecran.js';
import { selectionner, floconDessine, TETE_EPINGLE, SOMMET_EPINGLE } from '../src/interface/selection.js';
import * as T from '../src/interface/textes/ressenti.js';
import * as T1 from '../src/interface/textes/acte1.js';
import { relever } from './aides/lexique.mjs';
import { creerDocument } from './aides/dom.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const EPINGLES = [{ numero: 3, x: 60, y: 40, t0: 100 }], NOTIONS = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];
const seul = k => ({ s1: { budget: [0, 0, 0, 0, 0, 0, 0, k] } });
const lire = o => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 3 }, tic: 300, ...o }));
const cam = (l = 1400, h = 966) => { const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, l, h); poserBoite(c, { cx: 60, cy: 52, rayon: 30 }); return c; };
const modele = (o, etat = {}, [l, h] = [1400, 966]) => modeleHud({ vue: lire(o), etat, camera: cam(l, h), disposition: disposition(l, h, { j2: true, u1: true }), notions: NOTIONS });
const ATTEND = 'Aucun Appel : ton corps attend. Touche un endroit pour l\'y envoyer.';

test('154 c : sans Appel, une ligne d\'état dit ce que fait le corps — il attend, suit l\'odeur ou explore selon la règle que porte la trame ; rien pendant un Appel, un Appel qui attend son tic, un refus, ni sous la règle d\'avant', () => {
  assert.equal(modele(seul(3)).etatCorps?.texte, ATTEND);
  assert.equal(modele(seul(2)).etatCorps?.texte, 'Aucun Appel : ton corps suit l\'odeur des flocons. Touche un endroit pour l\'y envoyer.');
  assert.equal(modele(seul(1)).etatCorps?.texte, 'Aucun Appel : ton corps explore partout. Touche un endroit pour l\'y envoyer.');
  assert.equal(modele(seul(0)).etatCorps ?? null, null); assert.equal(modele({}).etatCorps ?? null, null);
  assert.equal(modele({ ...seul(3), epingles: EPINGLES }).etatCorps ?? null, null);
  assert.equal(modele(seul(3), { attendus: [{ genre: 'appel', x: 60, y: 30 }] }).etatCorps ?? null, null);
  assert.equal(modele(seul(3), { message: { cle: 'corps' } }).etatCorps ?? null, null);
  // une Morsure seule n'envoie pas le corps, et la ligne le dit (S1-1e, 154 o.2 ; forme d'avant : ATTEND, « ton corps attend »)
  const m = new Array(F.OR_LARGEUR).fill(-1); m[0] = 5;
  assert.equal(modele({ epingles: EPINGLES, s1: { ...seul(3).s1, ordres: [m] } }).etatCorps?.texte, 'Aucun Appel : mordre n\'attire pas ton corps. Touche un endroit pour l\'y envoyer.');
  for (const t of Object.values(T.ETATS_CORPS)) assert.deepEqual(relever(t), [], t);
});

test('160 (f) : une épingle remplacée attend son jeton — la ligne ne dit plus « Aucun Appel », et le décompte dit que l\'Appel se pose, pas qu\'un jeton se libère', () => {
  const attente = (fin, o = {}) => ({ ...seul(3), jetons: { libres: 0, verrous: [{ fin, x: 80, y: 60, type: 'etendue', ...o }] } });
  for (const [fin, texte] of [[360, 'ton Appel se pose dans 6 s'], [330, 'ton Appel se pose dans 3 s'], [301, 'ton Appel se pose dans 1 s']]) {
    const m = modele(attente(fin)); assert.equal(m.etatCorps ?? null, null, texte); assert.equal(m.bandeau.decompte, texte); assert.deepEqual(relever(texte), []);
  }
  // une épingle levée : son jeton revient, sans Appel
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 0:03' »)
  const l = modele({ ...seul(3), jetons: { libres: 0, verrous: [{ fin: 330 }] } }); assert.equal(l.etatCorps?.texte, ATTEND); assert.equal(l.bandeau.decompte, 'Appel libre dans 3 s');
  // les deux : le décompte est celui du premier qui finit
  const deux = (a, b) => modele({ ...seul(3), jetons: { libres: 0, verrous: [{ fin: a }, { fin: b, x: 80, y: 60, type: 'etendue' }] } }).bandeau.decompte;
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 0:01' »)
  assert.equal(deux(310, 340), 'Appel libre dans 1 s'); assert.equal(deux(340, 310), 'ton Appel se pose dans 1 s'); assert.equal(deux(320, 320), 'ton Appel se pose dans 2 s');
});

test('160 (g) : la barre de Premier contact montre le compte écrit au-dessus d\'elle, k pas sur 6, et rien d\'autre', () => {
  const barre = k => {
    const vue = lire({ objectif: { id: F.OBJECTIFS.rivale, progres: 640, cible: 1000, fin: 6000 } });
    if (k === null) vue.voies.fill(-1); else { vue.voies.fill(0); vue.voies[F.VO_PRESSION] = k; vue.voies[F.VO_PAS] = 6; vue.voies[F.VO_RESTE] = 40; }
    return modeleHud({ vue, etat: {}, camera: cam(), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS }).bandeau.panneau;
  };
  for (const [k, mil] of [[0, 0], [1, 167], [3, 500], [5, 833], [6, 1000]]) { const p = barre(k); assert.equal(p.progres, mil, String(k)); assert.match(p.condition, new RegExp(`\\(${k}/6\\)$`)); }
  assert.equal(barre(null).progres, 0, 'sans le compte, une barre vide');
  assert.equal(modele({ objectif: { id: F.OBJECTIFS.tenir, progres: 640, cible: 1000, fin: 6000 } }).bandeau.panneau.progres, 640, 'les autres lieux gardent la leur');
});

test('154 c : la ligne tient dans la place des états — le panneau Économie au paysage, la place des refus au portrait —, jamais en carte', () => {
  for (const [l, h] of [[1400, 966], [823, 707], [369, 707]]) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(l, h, { u1: true, j2: true }); ecran.disposer(l, h, { u1: true, j2: true });
    const cherche = (e, r) => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === r) return c; const q = cherche(c, r); if (q) return q; } return null; };
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `e.textContent` tel quel)
    const texte = e => (e === null || e.hidden ? '' : (e.children ?? []).length ? e.children.map(texte).join('') : e.textContent.replaceAll('\u00a0', ' '));
    const d = disposition(l, h, { j2: true, u1: true }), ou = d.portrait ? 'refus' : 'economie-etat';
    for (const [o, vu] of [[seul(3), ATTEND], [{ ...seul(3), epingles: EPINGLES }, '']]) {
      const m = modele(o, {}, [l, h]);
      hud.image(m); ecran.image(m, lire(o), cam(l, h));
      const e = cherche(document.body, ou); assert.ok(e, `${l}×${h} : ${ou}`); assert.equal(texte(e), vu, `${l}×${h}`);
      // (vu sur la capture) en portrait, l'état n'a pas la couleur d'un refus : rien n'a été refusé
      if (d.portrait && vu !== '') {
        const etat = e.style.color; ecran.image({ ...m, refus: { texte: 'Ton corps y est déjà.' } }, lire(o), cam(l, h));
        assert.notEqual(e.style.color, etat, 'l\'état et le refus se distinguent');
      }
    }
  }
});

test('154 c : à l\'Éveil en portrait, où la page ne pose que la place des refus (placerRefus), la ligne d\'état s\'y montre aussi', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const refus = e => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === 'refus') return c; const q = refus(c); if (q) return q; } return null; };
  for (const [l, h, vu] of [[369, 905, true], [1400, 966, false]]) {
    ecran.placerRefus(disposition(l, h, { u1: true }), l);
    ecran.image(modele(seul(3), {}, [l, h]), lire(seul(3)), cam(l, h));
    assert.equal(refus(document.body).hidden, !vu, `${l}×${h}`);
  }
});

test('154 c : le panneau Économie passe à la ligne : « Trésor plein » et la ligne d\'état n\'en débordent pas (vu sur la capture à 1 400 px : la phrase s\'arrêtait à « Touche un »)', () => {
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8');
  for (const c of ['plein', 'corps']) assert.match(css, new RegExp(`\\.hud \\.economie \\.${c} \\{[^}]*max-width[^}]*white-space: normal`), c);
});

// vu au banc de la fenêtre (tools/verifier-ecran.mjs --fenetre, Carmin, 823 × 707 : la bulle coupait l'Économie de 30 × 112 px)
test('154 c : une bulle évite le panneau Économie à la largeur que lui donnent « Trésor plein » et la ligne d\'état (leur largeur au style, 12 px de marge de chaque côté, le bord), aux deux tailles du paysage', () => {
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'), max = c => Number(css.match(new RegExp(`\\.hud \\.economie \\.${c} \\{[^}]*max-width: calc\\((\\d+)px`))[1]);
  for (const c of ['plein', 'corps']) assert.equal(max(c), Number(css.match(/const LIGNE_ETAT = (\d+)/)[1]), `${c} : la place que la bulle évite est celle du style`);   // (208 b, 4) en bas, elle n'est plus jamais assez près pour le voir
  const vide = { surplus: '', addition: '', appels: '', tresor: null, stockP: null, pourri: null, plein: null, corps: null, nutriments: false, puces: { repu: false, delie: null } };
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }), E = d.places.economie;
    redimensionner(c, L, H); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
    for (const ligne of [{ corps: T.ETATS_CORPS[3] }, { plein: T.tresorPlein([...T.GESTES_TRESOR]) }]) {
      const x = E.x + E.l - Math.max(E.l, (max(Object.keys(ligne)[0]) + 24) * d.e + 2), fautes = []; let essais = 0;
      // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas ; ici le bas de l'écran, et un côté, sont pris, elle monte jusqu'aux panneaux. Forme d'avant : 576 ancres, la bulle près de chacune)
      for (const zones of blocages(d)) {
        if (!placeExiste(d, [{ x, y: E.y, l: E.x + E.l - x, h: E.h }, ...zones, ...['objectif', 'menace', 'temps', 'plus', 'moins', 'pouls', 'lame', 'lentille'].map(k => d.places[k]).filter(Boolean)], 270 * d.e, 110 * d.e)) continue; essais++;
        const b = placeBulle(d, c, { id: 'essai', titre: 'Première fois', texte: 'Le cœur a trop de sucre, il ne prend plus rien.', ancre: { genre: 'monde', x: 52, y: 52 } }, undefined, null, { ...vide, ...ligne }, zones);
        if (Math.min(b.x + b.l, E.x + E.l) - Math.max(b.x, x) > 0.5 && Math.min(b.y + b.h, E.y + E.h) - Math.max(b.y, E.y) > 0.5) fautes.push(zones);
      }
      assert.ok(essais > 40, `${essais}`);
      assert.deepEqual(fautes, [], `${L} × ${H}, ${Object.keys(ligne)[0]}`);
    }
  }
});

test('154 c, h : les trois crans de Curiosité disent ce que fait le corps ; le conseil de La lampe s\'accorde ; l\'étape de La lampe ne dit plus « 0:30 »', () => {
  const t = new Array(F.TB_LARGEUR).fill(0); t[F.TB_CRAN] = 1; t[F.TB_CURIOSITE] = 1; t[F.TB_PHI_COEUR] = 0.6; t[F.TB_VERROU] = -1;
  const rangee = k => panneauPouls(lire({ ...seul(k), j2: { tableauBord: [t] } }), ['curiosite']).rangees[0].crans.map(c => c.effet);
  assert.deepEqual(rangee(2), ['ne pousse jamais seul', 'suit l\'odeur des flocons', 'explore partout']);
  assert.deepEqual(rangee(0), ['', '', ''], 'sous la règle d\'avant, ces mots seraient faux');
  for (const e of rangee(2)) assert.ok(e.length <= 25, e);
  const debut = T1.LIGNES_ACTE_I.find(l => l.id === 'lampe.debut').texte;
  assert.equal(debut, 'Curiosité 1 : ton corps suit l\'odeur des flocons. À 2, il explore partout. Bouton Pouls.');
  assert.equal(T1.OBJECTIFS_PANNEAU.tenir.condition, '2. Après la lampe, tiens le flocon riche.');
});

// les tracés d'un dessin de la toile, sans leurs couleurs : [['arc', …], ['lineTo', …], …] par chemin
function chemins(o, etat = { feuille: null, lentille: 0, ruban: null }) {
  const document = creerDocument(), toile = document.createElement('canvas'), c = cam();
  creerLentilles({ toile, densite: () => 1 }).dessiner(lire(o), etat, c, { largeur: 1400, hauteur: 966 });
  const l = []; for (const a of toile.getContext('2d').appels) { if (a[0] === 'beginPath') l.push([]); else if (['arc', 'lineTo', 'moveTo'].includes(a[0])) l.at(-1)?.push(a); }
  return { l, c };
}
// (le voile du disque Z d'une épingle Tenir, bien plus large, n'est pas un signe posé sur la cible : au plus 20 px ici)
const cercle = (a, q) => a[3] <= 20 && a[0] === 'arc' && Math.abs(a[1] - q.x) < 1 && Math.abs(a[2] - q.y) < 1 && Math.abs(Math.abs(a[5] - a[4]) - 2 * Math.PI) < 1e-6;

test('154 d : un Appel n\'est jamais un disque posé sur sa cible, comme un flocon : c\'est une épingle, sa tête au-dessus et sa pointe sur la cible — posé, au sol, sur un flocon ou en attente de son tic', () => {
  const pointe = (o, etat) => {
    const { l, c } = chemins({ gisements: [], ...o }, etat), q = versEcran(c, 60.5, 40.5);
    assert.ok(!l.some(p => p.some(a => cercle(a, q))), 'aucun cercle centré sur la cible');
    // (la pointe est un sommet du chemin, départ ou arrivée ; première écriture : « a[0] === 'lineTo' » seul)
    const p = l.find(x => x.some(a => a[0] === 'arc' && Math.abs(a[1] - q.x) < 1 && a[2] < q.y - 6) && x.some(a => (a[0] === 'lineTo' || a[0] === 'moveTo') && Math.abs(a[1] - q.x) < 1 && Math.abs(a[2] - q.y) < 1));
    assert.ok(p, 'une tête au-dessus, une pointe sur la cible');
  };
  for (const type of ['etendue', 'gisement', 'tenir']) pointe({ epingles: [{ ...EPINGLES[0], type }] });
  pointe({ epingles: [] }, { feuille: null, lentille: 0, ruban: null, attendus: [{ genre: 'appel', x: 60, y: 40 }] });
  // le flocon garde son disque : les deux formes ne se confondent pas
  const f = chemins({ gisements: [{ numero: 1, x: 68, y: 40, reste: 234, resteInitial: 234 }] }), q = versEcran(f.c, 68.5, 40.5);
  assert.ok(f.l.some(p => p.some(a => cercle(a, q))), 'le flocon est un disque');
});

test('154 e : une Morsure qui n\'avance plus dit quand elle s\'use, puis s\'efface et le carnet dit pourquoi', () => {
  const ordre = (sans, reste) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = 5; l[1] = 0; l[F.OR_SANS_PROGRES] = sans; l[F.OR_RESTE] = reste; return l; };
  const E = [{ numero: 3, x: 72, y: 60, t0: 100 }], r = creerRessenti();
  r.trame(lire({ tic: 300, epingles: E, s1: { ordres: [ordre(140, 160)] } }));
  assert.ok(!r.modele.services.some(s => s.use), 'avant 15 s, rien');
  r.trame(lire({ tic: 301, epingles: E, s1: { ordres: [ordre(200, 100)] } }));
  assert.equal(r.modele.services.find(s => s.numero === 3)?.use, T.suse(100));
  r.trame(lire({ tic: 302, evenements: [{ type: 'morsureUsee', a1: 3, a2: 1, a3: 60 * 104 + 72 }] }));
  // (refondu, décision 186 d et e ; forme d'avant : « Ta Morsure vers l'est s'est épuisée : son bras n'avance plus. »)
  assert.deepEqual(r.annonces().map(a => a.texte), ['Ta Morsure vers la droite s\'est éteinte : elle ne prenait rien.']);
  assert.deepEqual(r.modele.usees.map(u => [u.x, u.y]), [[72, 60]]);
  assert.deepEqual(relever(T.ligneMorsureUsee(3, 0)), []);
});

// ---------------------------------------------------------------- le contrôle

function banc(o = {}) {
  const camera = cam(), soumis = [], lances = [], lecteur = creerLecteur();
  const ctl = creerControle({ camera, notions: NOTIONS, priorite: true, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), ralentir() {}, regler() {} });
  let t = 1000, tic = 300;
  const b = {
    ctl, soumis, lances, camera,
    trame(x = {}) { tic++; b.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 2 }, tic, j2: codeAzur(CORPS.length, AZUR.length), ...o, ...x })); ctl.trame(b.vue); return b; },
    clic([x, y], genre = 'souris') { const q = versEcran(camera, x + 0.5, y + 0.5); for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04); } return b; },
    m: () => modeleHud({ vue: b.vue, etat: ctl.etat(), camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: NOTIONS, actes: ['devorer', 'epargner'] }),
    ligne: () => b.m().refus?.texte ?? null,
  };
  return b.trame();
}

test('154 f : l\'Appel et le remplacement refusés « déjà là » se disent en mots ; un clic n\'importe où sur le corps, et à 14 px de lui, répond', () => {
  assert.equal(T.texteRefus(COMMANDES.appeler, RAISONS.dejaLa), 'Ton corps y est déjà : vise un endroit qu\'il n\'a pas atteint.');
  assert.equal(T.texteRefus(COMMANDES.remplacer, RAISONS.dejaLa), 'Ton corps y est déjà : vise un endroit qu\'il n\'a pas atteint.');
  for (const c of [...CORPS, ...CORPS.map(([x, y]) => [x, y - 1])]) {
    const b = banc(); b.clic(c); const e = b.ctl.etat();
    assert.ok(b.soumis.length > 0 || e.feuille || e.loupe || e.question || b.ligne() !== null, `(${c}) : rien`);
  }
});

test('154 f : près d\'un filament d\'Azur, tout clic répond ; sa feuille offre l\'Appel à l\'endroit touché quand il est libre, et l\'Appel part là ; sur une cellule d\'Azur, elle ne l\'offre pas', () => {
  let offerts = 0;
  for (let y = 57; y <= 63; y++) for (let x = 70; x <= 86; x++) {
    const b = banc(); b.clic([x, y], 'doigt'); const e = b.ctl.etat(), azur = AZUR.some(a => a[0] === x && a[1] === y);
    assert.ok(b.soumis.length > 0 || e.feuille || e.loupe || e.question || b.ligne() !== null, `(${x}, ${y}) : rien`);
    if (e.feuille?.genre !== 'rivale') continue;
    const offre = b.m().feuille.decisions.some(d => d.nom === 'appel');
    assert.equal(offre, !azur, `(${x}, ${y})`);
    if (!offre) continue;
    offerts++; assert.equal(b.ctl.bouton('appel'), true);
    assert.deepEqual(b.soumis, [{ type: 'appeler', x, y, typeAppel: 'etendue' }]); assert.equal(b.ctl.etat().feuille, null);
  }
  assert.ok(offerts > 0, 'un clic au bord du filament ouvre la feuille d\'Azur');
});

// (corrections après la contre-épreuve de S1-1f, m2 : [Appel] sur la feuille d'Azur partait toujours « étendue » à la cellule
// touchée, même sur un flocon ou à 14 px de lui ; les feuilles d'une structure et d'une épingle d'Azur ne l'offraient pas)
test('154 f : près d\'Azur, [Appel] envoie ce que le même toucher enverrait sans elle (le flocon sous le doigt ou à l\'aimant près, sinon la cellule) ; la feuille d\'une structure ou d\'une épingle d\'Azur l\'offre aussi, et changer de puce le garde', () => {
  const G = [{ numero: 0, x: 78, y: 58, reste: 200, resteInitial: 200 }], j2 = { ...codeAzur(CORPS.length, AZUR.length),
    structuresAutres: [[2, 93, F.coderStructure(F.TYPES_STRUCTURE.pont, 0), 74, 60, F.coderEtat(false, 6), 0, 1000, 0, 5]], intentionsAutres: [[2, 2, 83, 62, 0, -1]] };
  // (refondu à la décision 163 a : la peau d'Azur passe devant ses structures, qui sont dans les puces ; chaque puce d'Azur est jouée.
  // Forme d'avant : seule la feuille du premier toucher l'était, et vus.structureAutre > 5 se comptait sur elle)
  // (refondu à la décision 164 a : là où un flocon libre et la peau d'Azur sont tous deux sous le doigt, ce bouton est le premier de la
  // feuille et s'appelle [Appel au flocon]. Forme d'avant : `decisions.some(d => d.nom === 'appel')` et `bouton('appel')` partout)
  const offert = b => { const D = b.m().feuille.decisions, A = D.filter(d => d.nom === 'appel' || d.nom === 'appelFlocon'); assert.ok(A.length <= 1, 'deux boutons d\'Appel');
    return A.length === 0 ? null : { nom: A[0].nom, premier: D[0] === A[0] }; };
  let douteux = 0, cedes = 0;
  const vus = {}, types = {}, DELLE = ['rivale', 'structureAutre', 'epingleRivale'];
  for (const genre of ['doigt', 'souris']) for (let y = 54; y <= 64; y++) for (let x = 69; x <= 87; x++) {
    if (AZUR.some(a => a[0] === x && a[1] === y)) continue;
    const b = banc({ gisements: G, j2 }); b.clic([x, y], genre); const f = b.ctl.etat().feuille;
    if (!f) continue;
    assert.ok(['rivale', 'structureAutre', 'epingleRivale'].includes(f.genre), f.genre);
    const ou = `${genre}, (${x}, ${y}), ${f.genre}`;
    const o = offert(b); assert.ok(o, `${ou} : sans [Appel]`);
    const seul = banc({ gisements: G, etrangers: [], j2: codeAzur(CORPS.length, 0) }); seul.clic([x, y], genre);
    assert.equal(seul.soumis.length, 1, ou);
    // (refondu à la décision 192, T2b-1b : la cellule du flocon que l'Appel viserait sans elle est à elle : il va à une cellule libre du même flocon, un bras n'arrive
    // jamais sur la cellule d'une autre. Forme d'avant : `b.soumis` égal à `seul.soumis` partout, l'Appel envoyé sur sa cellule)
    const s0 = seul.soumis[0], ligne = gisementDe(b.vue, s0.y * b.vue.W + s0.x);
    if (s0.typeAppel === 'gisement' && b.vue.proprio[s0.y * b.vue.W + s0.x] === 2) {
      const pres = (px, py) => Math.hypot(Math.max(0, px - x - 0.5, x + 0.5 - px - 1), Math.max(0, py - y - 0.5, y + 0.5 - py - 1));
      let c = null; for (let i = 0; i < b.vue.N; i++) { const px = i % b.vue.W, py = (i - px) / b.vue.W; if (b.vue.proprio[i] === 0 && gisementDe(b.vue, i) === ligne && (c === null || pres(px, py) < pres(c.x, c.y))) c = { x: px, y: py }; }
      Object.assign(s0, c); cedes++;
    }
    // sur le flocon (sa cellule, ou le cercle que l'écran dessine) et la feuille d'Azur ouverte : [Appel au flocon], le premier ; à l'aimant près, [Appel], après les ordres
    const flocon = f.genre === 'rivale' && (gisementDe(b.vue, y * b.vue.W + x) >= 0 || floconDessine(b.vue, x + 0.5, y + 0.5) !== null);
    assert.equal(o.nom, flocon ? 'appelFlocon' : 'appel', ou); if (f.genre === 'rivale') assert.equal(o.premier, flocon, ou); if (flocon) { douteux++; assert.equal(seul.soumis[0].typeAppel, 'gisement', ou); }
    // (d'une puce à l'autre, l'endroit touché reste)
    for (let k = 1; k < f.puces.length; k++) { assert.equal(b.ctl.bouton('puce'), true); if (['rivale', 'structureAutre', 'epingleRivale'].includes(b.ctl.etat().feuille.genre)) assert.equal(offert(b)?.nom, o.nom, `${ou}, puce ${k}`); }
    if (b.ctl.etat().feuille.genre !== f.genre) b.ctl.bouton('puce');
    assert.equal(b.ctl.bouton(o.nom), true, ou);
    assert.deepEqual(b.soumis, seul.soumis, ou);
    vus[f.genre] = (vus[f.genre] ?? 0) + 1;
    f.puces.forEach((q, k) => {
      if (k === 0 || !DELLE.includes(q.genre)) return;
      const c = banc({ gisements: G, j2 }); c.clic([x, y], genre); assert.equal(c.ctl.bouton('puce', k), true);
      assert.equal(c.ctl.etat().feuille.genre, q.genre); assert.equal(c.ctl.bouton(o.nom), true, `${ou}, puce ${k}`); assert.deepEqual(c.soumis, seul.soumis, `${ou}, puce ${k}`);
      vus[q.genre] = (vus[q.genre] ?? 0) + 1;
    });
    types[seul.soumis[0].typeAppel] = (types[seul.soumis[0].typeAppel] ?? 0) + 1;
  }
  assert.ok(vus.rivale > 10 && vus.structureAutre > 5 && vus.epingleRivale > 2, JSON.stringify(vus));
  assert.ok(types.gisement > 5 && types.etendue > 20, JSON.stringify(types));
  assert.ok(douteux > 5, `douteux : ${douteux}`); assert.ok(cedes > 0, 'une cellule du flocon qu\'elle tient a été visée');
});

test('n1 (contre-s1-1d-b.md) : une Morsure due abandonnée parce que le jeu a ouvert une feuille ne dit pas que le joueur l\'a ouverte', () => {
  assert.equal(T.MESSAGES_GESTE.morsureQuittee, 'Morsure annulée : autre chose s\'est ouvert. Touche la rivale pour recommencer.');
});

test('n2 (contre-s1-1d-b.md, Z1 et Z12) : le cran déjà tenu, recliqué, est une commande que la règle verrouille ; dès la trame qui la prend, un autre cran est refusé au clic', () => {
  const tableau = verrou => { const t = new Array(F.TB_LARGEUR).fill(0); t[F.TB_CRAN] = 2; t[F.TB_CURIOSITE] = 1; t[F.TB_PHI_COEUR] = 0.6; t[F.TB_VERROU] = verrou; return { j2: { ...codeAzur(CORPS.length, AZUR.length), tableauBord: [t] } }; };
  const b = banc(tableau(-1)); b.ctl.bouton('pouls'); b.ctl.bouton('cran', 'cran', 2);
  assert.deepEqual(b.soumis, [{ type: 'regler', parametre: 'cran', valeur: 2 }]);
  b.trame(tableau(b.vue.tic + 301));   // la commande jouée : le même cran, verrouillé 300 tics
  assert.equal(b.ctl.bouton('cran', 'cran', 4), false); assert.equal(b.soumis.length, 1, 'rien que la règle refuserait');
  assert.match(b.ligne() ?? '', /^Réglage verrouillé/);
});

test('154 d : un toucher sur la tête de l\'épingle la choisit ; une épingle dont la cible est sous le doigt passe avant', () => {
  const vue = lire({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 60, y: 38, t0: 120 }] });
  const e = 6.5, a = 8, tete = n => selectionner(vue, 60.5, (n === 3 ? 40.5 : 38.5) - TETE_EPINGLE / e, e, a).candidats.filter(c => c.genre === 'epingle').map(c => c.numero);
  assert.equal(tete(4)[0], 4, 'la tête de l\'épingle 4, loin de toute cible');
  // la tête de l'épingle 3 touche la cible de l'épingle 4 : la cible la plus proche du doigt gagne
  assert.deepEqual(tete(3), [4, 3]);
  const seule = lire({ epingles: EPINGLES }), touche = dy => selectionner(seule, 60.5, 40.5 - dy / e, e, 0).candidats.some(c => c.genre === 'epingle');
  assert.equal(touche(SOMMET_EPINGLE - 1), true, 'le sommet de la tête'); assert.equal(touche(SOMMET_EPINGLE + 3), false, 'au-dessus d\'elle, rien');
});

// ---------------------------------------------------------------- m6 de la contre-épreuve : la bulle et ce qui est ouvert

// (antérieur au lot : la bulle « Cœur repu » couvrait le panneau Pouls ouvert de 365 × 98 px à La lampe ; elle évitait le bouton
// Pouls, non son panneau, ni la feuille du bas)
test('S1-05 : la bulle de première rencontre ne coupe ni le panneau Pouls ouvert, à sa place ou remonté au-dessus d\'une menace, ni la feuille du bas, où que soit ce qu\'elle désigne', () => {
  const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
  const vue = creerLecteur().lire(trameEveil({ tic: 300 })), fautes = [];
  let vues = 0, hautes = 0;
  for (const [l, h] of [[1400, 966], [823, 707]]) for (const ouverte of ['pouls', 'pouls menacé', 'coeur']) {
    const d = disposition(l, h, { j2: true, u1: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true });
    redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const f = d.places.feuille, menaces = ouverte === 'pouls menacé' ? [{ x: f.x + f.l / 2, y: f.y + f.h - 20, l: 60, h: 30 }] : [];
    const feuille = ouverte === 'coeur' ? { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] } : { genre: 'pouls' };
    for (let y = 6; y < 98; y += 4) for (let x = 6; x < 98; x += 4) {
      if ((x - 52) ** 2 + (y - 52) ** 2 > 49 * 49) continue;
      const bulle = { id: 'repu', titre: TEXTES_BULLES.repu.titre, texte: TEXTES_BULLES.repu.texte(0), ancre: { genre: 'monde', x, y, place: null } };
      const m = modeleHud({ vue, etat: { feuille }, camera, disposition: d, notions: NOTIONS, menaces, bulle }), p = ouverte === 'coeur' ? f : m.pouls.place;
      vues++; if (p !== f) hautes++;
      if (coupe(m.bulle, p)) fautes.push(`${l} × ${h}, ${ouverte}, (${x}, ${y})`);
      for (const n of ['objectif', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame']) if (d.places[n] && coupe(m.bulle, d.places[n])) fautes.push(`${l} × ${h}, ${ouverte}, (${x}, ${y}) : ${n}`);
    }
  }
  assert.ok(vues > 2000 && hautes > 400, `${vues}, ${hautes}`);
  assert.deepEqual(fautes.slice(0, 6), [], `${fautes.length} sur ${vues}`);
});

test('160 (i) : la carte d\'un flocon dit qui le tient — toi, Azur, ou les deux — et ne montre jamais une distance qui n\'existe pas', () => {
  const flocon = (tenu, etrangers, corps = CORPS) => {
    const v = lire({ corps, etrangers, gisements: [{ numero: 4, x: 78, y: 60, reste: 9, resteInitial: 100, debit: 6, tenu, rayon: 3 }] }), c = cam(), d = disposition(1400, 966, { j2: true, u1: true });
    const p = versEcran(c, 78.5, 60.5), lecture = { x: Math.floor(p.x), y: Math.floor(p.y), doigt: false };
    const sans = carteDe(v, lecture, c, d).lignes, entree = { vue: v, etat: { lecture }, camera: c, disposition: d, notions: NOTIONS };
    assert.deepEqual([...modeleHud(entree, {}).lecture.lignes], sans, 'carteDans = carteDe');
    for (const t of sans) { assert.deepEqual(relever(t), [], t); assert.doesNotMatch(t, /Infinity|NaN/); }
    return sans;
  };
  const pres = [...CORPS, ...segment(67, 52, 78, 58)];
  // Azur dans le disque : son nom ; le centre sous elle, aucune distance
  const a = flocon(0, AZUR); assert.match(a[0], /^Flocon \S+, tenu par Azur : 9 S restent$/); assert.equal(a.at(-1), 'Aucun chemin libre n\'y mène depuis ton corps.');
  assert.match(flocon(1, AZUR, pres)[0], /^Flocon \S+, tenu par toi et Azur : 9 S restent$/);
  // Azur ailleurs : les lignes d'avant
  const loin = segment(72, 70, 84, 70).map(([x, y]) => [x, y, 2]);
  const l = flocon(0, loin); assert.match(l[0], /^Flocon \S+, pas tenu : 9 S restent$/); assert.match(l.at(-1), /^Ta cellule la plus proche est à \d+(,\d)? cellules\.$/);
  assert.match(flocon(1, loin, pres)[0], /^Flocon \S+, tenu : 9 S restent$/);
  // au bord : une cellule d'Azur à 3 cases tient, à 4 non (la règle du disque de rayon 3)
  assert.match(flocon(0, [[81, 60, 2]])[0], /tenu par Azur/); assert.match(flocon(0, [[82, 60, 2]])[0], /pas tenu/); assert.match(flocon(0, [[81, 63, 2]])[0], /pas tenu/, 'le coin du carré est hors du disque');
});
