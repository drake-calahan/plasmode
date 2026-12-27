// Lot T3-3 (décision 250 b et c du cahier du J3) : la carte de fin de tous les lieux se lit dans l'ordre : combien, pourquoi, le geste, et le lieu sur une ligne grise. Une défaite ne montre ni axe ni Profil ; une
// victoire les plie sous « Ton profil » ; la page du carnet se relit sur les deux. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t33.mjs (E).
import test from 'node:test';
import assert from 'node:assert/strict';
import { carteFinLieuModele, creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud, STYLE } from '../src/interface/hud.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { creerDocument, chercher, role } from './aides/dom.mjs';
import { FAIM, lire } from './aides/carte-194.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), LIEUX = ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'], PERDUES = ['finDatee', 'plusDeCellule', 'plusDeCoeur', 'objectifManque', 'stockInsuffisant', 'coeurDepartMort'];
const MARQUES = [{ categorie: 0, fait: 14 }, { categorie: 1, fait: 6 }], PROFIL = [0.4, 0.6, 0, 0, 0, 0], RANGS = { premiere: 0, cause: 1, geste: 2, suite: 3 };
const modele = (lieu, cause, o = {}) => carteFinLieuModele({ rang: rangLieu(lieu), cause, tic: 5046, pic: 214, coeurs: 0, marques: MARQUES, profil: PROFIL, ...o }), blocs = m => m.blocs.map(b => [b.genre, net(b.texte)]);
/** Azur, au temps écoulé, d'après des trames : ce que la carte de Premier contact sait d'elle. */
const azurDe = trames => { const s = creerSuiviAzur(); for (const t of trames) suivreAzur(lire(t), s); return s; };

test('250 (b) : au plus une première ligne, puis la cause, puis le geste, à tous les lieux et pour toutes les fins ; aucun mot de la carte ne se perd', () => {
  assert.deepEqual(LIEUX.filter(l => !LIEUX_CAMPAGNE.includes(l)), []);
  for (const lieu of LIEUX) for (const cause of ['objectif', ...PERDUES]) for (const x of [{}, { stockP: 12 }, { aSuivre: true }]) {
    const m = modele(lieu, cause, x), g = m.blocs.map(b => RANGS[b.genre]), ou = `${lieu} ${cause}`; assert.deepEqual(g, [...g].sort((a, b) => a - b), ou); assert.ok(g.filter(k => k === 0).length <= 1 && g.every(k => k >= 0), ou);
    for (const b of m.blocs) { assert.equal(b.genre === 'geste', /^Pour gagner/.test(b.texte), `${ou} : ${b.texte}`); const r = relever(net(b.texte)); assert.deepEqual(r, [], decrireManques(b.texte, r)); }
    assert.equal(net(m.blocs.map(b => b.texte).sort().join(' ')), net(m.lignes.slice(3).sort().join(' ')), ou);
    if (cause === 'objectif' && lieu !== 'lampe') assert.equal(m.blocs[0].genre, 'premiere', ou);   // (La lampe gagnée : la carte de l'acte)
  }
  assert.deepEqual(blocs(modele('carmin', 'stockInsuffisant', { stockP: 12 })).map(b => b[0]), ['premiere', 'cause', 'geste'], 'le P qu\'il restait passe avant le geste');
});
// (retouche de la décision 250) Forme d'avant : deux gestes, celui de cette partie (« Tranche à la Lame le bras qui la nourrit. ») puis « Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s. » ;
// et deux causes blanches sous un compte trop court (« À la fin, elle mangeait sur un flocon… »). Les phrases, une par façon de perdre : tests/temps-194.test.mjs
test('250 (b), Premier contact perdu : ce qui s\'est passé, une seule cause blanche, un seul geste jaune ; tes coupes, un fait, viennent dessous', () => {
  const fin = (trames, cause = 'finDatee') => blocs(modele('contact', cause, { azur: azurDe(trames) })), LAME = ['geste', 'Pour gagner : tranche à la Lame le bras qui la nourrit.'], cache = { x: -1 };
  assert.deepEqual(fin([{ tic: 10 }, { tic: 5999 }]), [['premiere', 'Azur mangeait encore sur un flocon, depuis le début.'], ['cause', 'Ce qui a manqué : une coupe. Un seul trait l\'affamait à la fin.'], LAME]);
  assert.deepEqual(fin([{ tic: 10, ...cache }, { tic: 5999, ...cache }]).slice(1), [['cause', 'Ce qui a manqué : tu ne voyais pas son cœur.'], ['geste', 'Pour gagner : pose un Appel vers elle, puis coupe ce qui la nourrit.']], 'ses mots, à la lettre');
  const presse = fin([{ tic: 10 }, { tic: 900, merci: [3, 0, 0] }, { tic: 960, merci: [0, 0, 0] }, { tic: 5999 }]); assert.deepEqual(presse.map(b => b[0]), ['premiere', 'cause', 'geste']); assert.equal(presse[0][1], 'Tu as pressé le cœur d\'Azur jusqu\'à 3 s : il en faut 6.');
  const coups = { coupes: 2, tuees: 3 }, avec = fin([{ tic: 10 }, { tic: 5999, coups }]); assert.deepEqual(avec.slice(2), [LAME, ['suite', 'Tes 2 coupes ont tué 3 cellules d\'Azur, sans rien lui ôter à manger.']]);
  const DEVORE = [['premiere', 'Azur a pressé ton cœur 6 s, puis l\'a dévoré, et ton corps avec.'], ['geste', 'Pour gagner : tranche à la Lame ce qui presse ton cœur, sans attendre.']]; for (const cause of ['plusDeCellule', 'plusDeCoeur']) assert.deepEqual(fin([{ tic: 10 }, { tic: 20, merci: [6, 0, 0] }, { tic: 30, evenements: [['devore', 1, 2]] }], cause), DEVORE);
  const choix = fin([{ tic: 10 }, { tic: 2200, reste: 0, flocons: 0, merci: FAIM, evenements: [['coeurAMerci', 0, 2, 1]] }, { tic: 2400, evenements: [['merciLeve', 0, 2]] }, { tic: 5999 }]); assert.deepEqual(choix, [['premiere', 'Azur a été à ta merci, mais tu n\'as pas choisi à temps.'], ['geste', 'Pour gagner : choisis Dévorer ou Épargner tant que le temps est arrêté.']]);
  // sans rien savoir d'Azur : la cause, et le geste du lieu ; il ne porte ni nombre, ni nom de flocon (T2b-2 va changer ce lieu)
  for (const cause of ['plusDeCellule', 'plusDeCoeur']) { const b = blocs(modele('contact', cause)); assert.deepEqual(b.map(x => x[0]), ['premiere', 'geste']); assert.equal(b[1][1], 'Pour gagner : coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.'); }
  const gagnee = blocs(modele('contact', 'objectif', { azur: azurDe([{ tic: 10 }, { tic: 4000, merci: FAIM, coups }]), choix: 'epargnee' })); assert.equal(gagnee[0][1], 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.'); assert.ok(gagnee.length === 3 && gagnee.slice(1).every(b => b[0] === 'cause'), 'gagnée, rien ne change');
});
test('250 (b), 4 : le lieu, la durée et le plus grand nombre de cellules, trois mots courts pour une ligne grise', () => {
  assert.deepEqual(modele('dedale', 'objectif').lignes.slice(0, 3).map(net), ['Le dédale', '8:24', '214 cellules au plus']); assert.equal(net(modele('contact', 'finDatee', { pic: 1 }).lignes[2]), '1 cellule au plus');
  for (const lieu of LIEUX) { const l = net(modele(lieu, 'finDatee', { tic: 8999, pic: 1200 }).lignes.slice(0, 3).join(' · ')); assert.ok(l.length <= 48, l); const r = relever(l); assert.deepEqual(r, [], decrireManques(l, r)); }
});
test('250 (c) : perdue, ni axe ni Profil, à aucun lieu ; gagnée, ils sont à part, avec les mêmes mots ; ce qui est compté ne change pas', () => {
  for (const lieu of LIEUX) {
    for (const cause of PERDUES) { const m = modele(lieu, cause); assert.deepEqual(m.profil, [], `${lieu} ${cause}`); assert.doesNotMatch(m.lignes.join(' '), /\+ 1|Profil/); }
    const m = modele(lieu, 'objectif'); assert.deepEqual(m.profil.map(net), ['Réseau + 1 : Filet tenu', 'Prédation + 1 : Morsure tenue', 'Profil : Réseau 40 % · Prédation 60 % · Alliance 0 % · Exploration 0 % · Sobriété 0 % · Apprentissage 0 %']); assert.doesNotMatch(m.lignes.join(' '), /\+ 1|Profil/);
    assert.deepEqual(modele(lieu, 'objectif', { marques: [] }).profil, [], 'sans marque, rien à plier');
  }
});

// ---------------------------------------------------------------- la page

function pageFin(carte) {
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(390, 844); ecran.disposer(390, 844);
  const fin = { genre: 'lieu', tic: 5046, pic: 214, coeurs: 0, boutons: ['rejouer'], marques: MARQUES, profil: PROFIL, ...carte, rang: rangLieu(carte.lieu) }; ecran.carnet({ rang: fin.rang, page: null }); ecran.fin(fin);
  const f = role(document.body, 'fin-j2'), un = (cle, r = f) => chercher(r, e => e.getAttribute && e.getAttribute('data-role') === cle)[0] ?? null, vus = () => chercher(f, e => e.getAttribute && e.getAttribute('data-genre') !== null).map(e => [e.getAttribute('data-genre'), net(e.textContent)]);
  return { f, un, vus, boutons: () => chercher(f, e => e.tagName === 'BUTTON').map(b => net(b.textContent)) };
}
test('250 (b et c) à l\'écran : la première ligne, les causes, le geste, la ligne grise, « Ton profil » plié, puis les boutons ; le mot les ouvre et les ferme, et dit son état', () => {
  const p = pageFin({ lieu: 'dedale', cause: 'objectif' }), v = p.vus(); assert.deepEqual(v.map(x => x[0]), ['premiere', 'entete']); assert.equal(v[1][1], 'Le dédale · 8:24 · 214 cellules au plus');
  const mot = chercher(p.f, e => e.getAttribute && e.getAttribute('data-nom') === 'profil')[0], lignes = p.un('profil-lignes'), touche = () => mot.ecouteurs.get('click').forEach(f => f()); assert.equal(net(mot.textContent), 'Ton profil'); assert.equal(mot.getAttribute('aria-expanded'), 'false'); assert.equal(lignes.hidden, true);
  assert.match(lignes.children.at(-1).textContent, /%\u00a0· Alliance/); for (const e of lignes.children) assert.doesNotMatch(e.textContent, / ·/, 'un point médian reste collé au mot d\'avant : aucune ligne ne commence par lui'); touche(); assert.equal(mot.getAttribute('aria-expanded'), 'true'); assert.equal(lignes.hidden, false); assert.deepEqual(lignes.children.map(e => net(e.textContent)), modele('dedale', 'objectif').profil.map(net)); touche(); assert.equal(lignes.hidden, true); assert.equal(mot.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(p.boutons().slice(0, 1), ['Ton profil'], 'avant les boutons');
  const q = pageFin({ lieu: 'dedale', cause: 'finDatee' }); assert.deepEqual(q.vus().map(x => x[0]), ['premiere', 'geste', 'entete']); assert.doesNotMatch(q.f.textContent, /Profil|\+ 1/);
});
test('250 (b) : les tailles et les couleurs, écrites dans la feuille de style : la première ligne plus grande que toutes les autres et plus petite que le titre ; la cause blanche, le geste jaune, l\'en-tête gris, lisibles sur le fond', () => {
  const regle = s => { const m = new RegExp(`\\.cartePleine \\.lignes div\\[data-genre="${s}"\\] \\{([^}]*)\\}`).exec(STYLE); assert.ok(m, s); return m[1]; }, px = t => Number(/font-size: calc\((\d+)px/.exec(t)?.[1] ?? (/--t-titre/.test(t) ? 16 : /--t,/.test(t) ? 14 : 16)), couleur = t => /[^-]color: (#[0-9a-f]{3,6})/.exec(` ${t}`)[1];
  const titre = Number(/\.cartePleine h2 \{[^}]*font-size: calc\((\d+)px/.exec(STYLE)[1]); assert.ok(px(regle('premiere')) > 16 && px(regle('premiere')) < titre); assert.equal(px(regle('cause')), 16); assert.equal(px(regle('geste')), 16); assert.equal(px(regle('entete')), 14);
  assert.deepEqual([couleur(regle('cause')), couleur(regle('geste'))], ['#fff', '#ffd27a']); const g = couleur(regle('entete')), c = [1, 3, 5].map(k => parseInt(g.slice(k, k + 2), 16) / 255).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)), L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; assert.ok((L + 0.05) / (0.003 + 0.05) >= 4.5, `${g} : ${L}`);
});
test('la page du carnet se relit sur la carte de fin, gagnée ou perdue, quand le lieu en a une ; avant, seulement si l\'événement qui l\'ouvre était tombé : au dédale, un cul-de-sac', () => {
  for (const cause of ['objectif', 'finDatee']) { const p = pageFin({ lieu: 'dedale', cause }); assert.ok(p.boutons().includes('Carnet'), cause); assert.ok(!pageFin({ lieu: 'contact', cause }).boutons().includes('Carnet')); }
});
