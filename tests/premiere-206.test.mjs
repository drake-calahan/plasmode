// Décision 206 (b, 5) du J3 (cahier, § 0.88), lot T2b-4 : la première fois qu'un signe se montre, sa phrase s'écrit à la ligne du bas, ses quatre coins crème autour de lui, une
// seule fois dans la campagne ; et la page des gestes gagne « Les signes », avec les mêmes dessins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPremieres, DUREE_PREMIERE, LUE, VU, SIGNES_DITS } from '../src/interface/premieres.js';
import { creerSignes } from '../src/interface/signes.js';
import { LEGENDE_SIGNES, SIGNES_TITRE, legendeSignes } from '../src/interface/textes/signes.js';
import { COULEURS_SIGNES, DESSINS } from '../src/interface/dessins-signes.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerEnregistrement } from '../src/jeu/enregistrement.js';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { creerDocument, role, chercher as tous, visible } from './aides/dom.mjs';
import { creerHud } from '../src/interface/hud.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { retenu } from './aides/mots-bras.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), CREME = '#f1ead6', rang = cle => SIGNES_DITS.indexOf(cle);
/** Des signes montrés : `m` : { clé: { texte, wx, wy } } ; premieres.js n'en lit que cela, et, d'un bras, son mot (241 a) : `phrase` est alors ce qu'en dit la souris. */
const signes = m => ({ premiers: SIGNES_DITS.map(cle => m[cle] ?? null), phraseDuSigne: o => o.phrase ?? o.texte, soucheDuSigne: () => 2 });
// (T2b-16, réunion avec T2b-15) `attend` : « Peu de sucre », le mot de la carte, à un bras ou à ton cœur ; forme d'avant : une goutte, et le titre « Goutte »
const SUCRE = { genre: 'coeur', nom: 'mot', texte: 'Peu de sucre', phrase: 'Il attend du sucre.', wx: 60, wy: 40 }, BARRE = { genre: 'bras', nom: 'mot', texte: 'Bras bloqué', phrase: 'Un mur l\'arrête.', wx: 40, wy: 30 };
/** Joue de `t0` à `t1` (s) : une trame par dixième de seconde ; `f(t)` : ce que l'écran montre, { signes, cachee }. Rend [t, titre] à chaque changement. */
function jouer(P, t0, t1, f) {
  const L = []; let avant;
  for (let k = Math.round(10 * t0); k <= Math.round(10 * t1); k++) {
    const t = k / 10, o = f(t); P.trame(k, t, o.signes ?? signes({})); P.avancer(t, o.cachee === true);
    const b = P.bulle(), dit = b === null || b.partante ? null : b.titre; if (dit !== avant) L.push([t, dit]); avant = dit;
  }
  return L;
}

test('206 b, 5 : un signe montré depuis une seconde a sa phrase, avec son nom, et la garde dix secondes ; une seule fois dans la campagne', () => {
  const P = creerPremieres(), vu = signes({ attend: SUCRE }); assert.equal(P.bulle(), null);
  assert.deepEqual(jouer(P, 0, 30, () => ({ signes: vu })), [[0, null], [VU / 10, 'Peu de sucre'], [VU / 10 + DUREE_PREMIERE, null]]); assert.equal(P.vus(), 1 << rang('attend'));
  const Q = creerPremieres({ vus: P.vus() }); assert.deepEqual(jouer(Q, 0, 30, () => ({ signes: vu })), [[0, null]], 'relu de la campagne');
  const R = creerPremieres(); jouer(R, 0, 2, () => ({ signes: vu })); const b = R.bulle(); assert.deepEqual([b.id, b.titre, b.texte, b.signe], ['signe-attend', 'Peu de sucre', 'Il attend du sucre.', rang('attend')]); assert.deepEqual([b.ancre.genre, b.ancre.x, b.ancre.y], ['monde', 60, 40]);
});
test('206 b, 5 : un signe qui passe sans rester n\'a pas de phrase ; une phrase partie avant qu\'on l\'ait lue revient à la prochaine fois', () => {
  const P = creerPremieres(); assert.deepEqual(jouer(P, 0, 8, t => ({ signes: signes(t * 10 % 10 < 8 ? { attend: SUCRE } : {}) })), [[0, null]], 'il n\'est jamais resté une seconde');
  const Q = creerPremieres(), L = jouer(Q, 0, 40, t => ({ signes: signes(t < 3 || t >= 20 ? { attend: SUCRE } : {}) }));
  assert.deepEqual(L.map(q => q[1]), [null, 'Peu de sucre', null, 'Peu de sucre', null]); assert.ok(L[2][0] >= 3 && L[2][0] <= 3.11, `partie avec son signe : ${L[2][0]}`);   // (219 c ; forme d'avant : une seconde après lui) assert.ok(L[4][0] - L[3][0] >= DUREE_PREMIERE - 0.01, 'entière cette fois');
  const R = creerPremieres(); jouer(R, 0, 20, t => ({ signes: signes(t < VU / 10 + LUE + 0.5 ? { attend: SUCRE } : {}) })); assert.equal(R.vus(), 1 << rang('attend'), 'lue : elle ne revient pas');
});
test('219 c : la phrase et son signe meurent ensemble : ni une seconde de plus, ni un fondu ; la partie en pause aussi ; lue ou non, elle ne parle jamais d\'un signe absent', () => {
  // au second passage, à L13 : « Flèche bleue, queue fendue » en bas, et pas de flèche à l'image ; quatre lecteurs sur quatre l'ont cherchée (forme d'avant : dix tics sans lui, puis 0,6 s de fondu)
  for (const duree of [1.5, 3, LUE + 2]) {
    const P = creerPremieres(), la = signes({ recule: SUCRE }), rien = signes({}); jouer(P, 0, VU / 10 + duree, () => ({ signes: la })); assert.notEqual(P.bulle(), null); const v = P.version(), t = VU / 10 + duree + 0.1;
    P.trame(Math.round(10 * t), t, rien); assert.equal(P.bulle(), null, `${duree} s : la trame d'après`); assert.ok(P.version() > v, 'l\'image se refait'); assert.equal(P.vus(), duree >= LUE ? 1 << rang('recule') : 0, `${duree} s : ${duree >= LUE ? 'lue' : 'elle reviendra'}`);
    // l'image suivante ne montre plus le signe, et la partie est en pause : pas de trame
    const Q = creerPremieres(); jouer(Q, 0, VU / 10 + duree, () => ({ signes: la })); Q.avancer(t, true, rien); assert.equal(Q.bulle(), null, `${duree} s : en pause`); assert.equal(Q.vus(), P.vus());
    // un autre signe est là : la phrase du premier ne passe pas à lui
    const R = creerPremieres(); jouer(R, 0, VU / 10 + duree, () => ({ signes: la })); R.avancer(t, false, signes({ attend: BARRE })); assert.equal(R.bulle(), null);
  }
  // son temps fini, le signe encore là : elle s'efface en 0,6 s ; le signe s'en va pendant ce fondu : elle aussi
  const S = creerPremieres(), la = signes({ recule: SUCRE }); jouer(S, 0, VU / 10 + DUREE_PREMIERE, () => ({ signes: la })); assert.equal(S.bulle().partante, true); S.avancer(VU / 10 + DUREE_PREMIERE + 0.1, false, signes({})); assert.equal(S.bulle(), null);
});
test('206 b, 5 et 206 d : une phrase à la fois, ce qui menace ton corps d\'abord ; ce qui passe devant elle arrête son temps', () => {
  const P = creerPremieres(), deux = signes({ attend: SUCRE, bloque: BARRE }), L = jouer(P, 0, 40, () => ({ signes: deux })); assert.deepEqual(L.map(q => q[1]).filter(q => q !== null), ['Bras bloqué', 'Peu de sucre'], '(241 a) le mot de la carte est le titre ; forme d\'avant : « Flèche contre une barre »');
  const Q = creerPremieres(), MONTRES = SIGNES_DITS.filter(cle => cle !== 'mange'), tous = signes(Object.fromEntries(MONTRES.map(cle => [cle, { texte: cle, wx: 1, wy: 1, ...(cle === 'passe' || cle === 'bloque' || cle === 'attend' ? { genre: 'bras', nom: 'mot' } : {}) }]))), ordre = jouer(Q, 0, 11 * SIGNES_DITS.length + 5, () => ({ signes: tous })).map(q => q[1]).filter(q => q !== null); assert.equal(ordre.length, MONTRES.length); assert.equal(new Set(ordre).size, MONTRES.length - 1, '(décision 254 b 7) le second cœur d\'Azur, qui naît ou qui vit, a un seul titre, et pas celui du premier ; forme d\'avant (232 d) : « Cœur dans un losange », le premier et le second'); assert.ok(!ordre.includes(''), '(241 a) « mange » n\'est plus un signe, et n\'est plus dans le compte ; forme d\'avant : tous les noms de la liste'); assert.deepEqual(ordre.slice(0, 4), ['Azur va couper', 'Azur mord ici', 'Azur t\'a coupé', 'Tu recules ici'], '(décision 254 b 7) ce qui arrive, et qui ; forme d\'avant : « Ciseaux », « Gueule dans un losange », « Croix orange », « Flèche bleue, queue fendue »'); assert.equal(ordre.filter(t => t === 'Second cœur d\'Azur').length, 2); assert.ok(ordre.includes('Cœur d\'Azur'));
  const R = creerPremieres(); assert.deepEqual(jouer(R, 0, 40, t => ({ signes: signes({ attend: SUCRE }), cachee: t >= 3 && t < 9 })).slice(1), [[1, 'Peu de sucre'], [17, null]], 'six secondes cachée, six de plus');
  const S = creerPremieres(); jouer(S, 0, 2, () => ({ signes: deux })); S.fermer(); assert.equal(S.bulle(), null); assert.equal(S.vus(), 1 << rang('bloque'), 'la croix : elle est dite');
});
test('206 b, 5 : sa phrase est celle que dit la souris, et elle suit son temps ; ses coins sont autour du signe, non de ce qu\'il nomme', () => {
  // (décision 244 ; forme d'avant : [2, coupe, 66, 53, 60], sans cible ni date ; une coupe pour une autre n'a plus de signe : celle-ci te vise, dans 6 s)
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] }, q = pageDe(lire([], { tic: 300, taches: [], j2 }), {}), k = rang('ciseaux'), o = q.signes.premiers[k];
  assert.ok(o !== null && o.nom === 'ciseaux'); assert.equal(q.signes.phraseDuSigne(o), q.signes.phraseSous(o.x, o.y)); assert.equal(q.signes.premiers.filter(p => p !== null).length, 1);
  const bulle = { id: 'signe-ciseaux', titre: 'Ciseaux', texte: 'x', partante: false, signe: k, ancre: { genre: 'monde', x: 66, y: 53, place: null } }, b = pageDe(lire([], { tic: 300, j2 }), { bulle });
  const T = b.N.traits.filter(t => t.couleur === CREME && t.n === 4); assert.equal(T.length, 1); const P = T[0].chemins.flat(), s = b.signes.premiers[k], x = P.map(p => p[0]), y = P.map(p => p[1]);
  assert.ok(Math.min(...x) < s.x - s.l / 2 && Math.max(...x) > s.x + s.l / 2 && Math.min(...y) < s.y - s.h / 2 && Math.max(...y) > s.y + s.h / 2, 'autour du signe'); assert.ok(Math.max(...y) - Math.min(...y) < s.h + 30 * b.d.e, 'au plus près');
});
test('206 b, 5 : le temps de la phrase est celui du signe, seconde après seconde ; et le signe qu\'elle désigne reste le même quand un autre pareil se montre', () => {
  const P = creerPremieres(), o = { texte: 'dans 9 s', wx: 60, wy: 40 }; jouer(P, 0, 2, () => ({ signes: signes({ ciseaux: o }) })); const v = P.version(); assert.equal(P.bulle().texte, 'dans 9 s');
  jouer(P, 2.1, 3, () => ({ signes: signes({ ciseaux: { texte: 'dans 8 s', wx: 61, wy: 41 } }) })); assert.deepEqual([P.bulle().texte, P.bulle().ancre.x, P.bulle().ancre.y], ['dans 8 s', 61, 41]); assert.ok(P.version() > v, 'l\'image se refait');
  const S = creerSignes(), page = L => pageDe(lire([], { epingles: L.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })) }), { signes: S, modele: m => { for (const [numero, x, y] of L) { m.services.push({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: 1, garde: null, mot: null, mots: null, motsNus: null, route: false, coupe: null }); m.arrets.push({ numero, cause: 'mur', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); m.causes.push(retenu(numero, 'mur')); } } });
  page([[2, 40, 30]]); assert.equal(S.premiers[rang('bloque')].numero, 2); page([[1, 60, 40], [2, 40, 30]]); assert.equal(S.premiers[rang('bloque')].numero, 2, 'pas l\'autre'); page([[1, 60, 40]]); assert.equal(S.premiers[rang('bloque')].numero, 1);
});
test('206 b, 5, vu sur la vraie page : une phrase ne passe pas sous le titre d\'un autre signe : ce que le signe montrait a changé depuis l\'image, elle se tait, et la sienne reste jusqu\'à ce qu\'il parte', () => {
  // forme d'avant : « Goutte : L'épingle 3 passe d'abord », une seconde et demie ; la trame suivante avait déjà changé la cause, et l'image non
  const bras = { numero: 1, rang: 1, x0: 57, y0: 40, x1: 60, y1: 40, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: 1, garde: null, mot: null, mots: null, motsNus: null, route: false, coupe: null }, arret = cause => ({ numero: 1, cause, t0: 250, fin: 0, org: 2, rang: 3, reste: false, route: false, neuf: false });
  const page = cause => pageDe(lire([], { epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), { modele: m => { m.services.push({ ...bras, coupe: cause === 'coupe' ? { x: 50, y: 40, ax: 55, ay: 40 } : null }); if (cause !== null) { m.arrets.push(arret(cause)); m.causes.push(retenu(1, cause, { rang: 3 })); } } });
  for (const [cle, cause, apres] of [['attend', 'sucre', 'dabord'], ['passe', 'dabord', 'sucre'], ['bloque', 'mur', 'sucre'], ['coupe', 'coupe', 'dabord']]) {
    const q = page(cause), o = q.signes.premiers[rang(cle)]; assert.ok(o !== null, cle); assert.notEqual(q.signes.phraseDuSigne(o), null, `${cle} : à l'image`);
    q.modele.arrets[0] = arret(apres); q.modele.causes[0] = retenu(1, apres, { rang: 3 }); q.modele.services[0] = { ...bras }; assert.equal(q.signes.phraseDuSigne(o), null, `${cle} : la cause est « ${apres} »`);
    q.modele.services.length = 0; assert.equal(q.signes.phraseDuSigne(o), null, `${cle} : son épingle est partie`);
  }
  // elle garde sa phrase vraie d'avant, puis s'en va avec son signe
  const P = creerPremieres(); let dit = 'Il attend du sucre.'; const S = { premiers: signes({ attend: SUCRE }).premiers, phraseDuSigne: () => dit }; jouer(P, 0, 3, () => ({ signes: S })); dit = null; jouer(P, 3.1, 3.2, () => ({ signes: S })); assert.equal(P.bulle().texte, 'Il attend du sucre.');
  jouer(P, 3.3, 5.5, () => ({ signes: signes({}) })); assert.equal(P.bulle(), null);
});
test('206 b, 5 : chaque signe de la carte a sa première fois : la flèche de qui avance, tes bras, ta coupe, ce qu\'une rivale annonce', () => {
  assert.deepEqual([...SIGNES_DITS], ['avance', 'recule', 'attend', 'passe', 'bloque', 'coupe', 'ciseaux', 'mord', 'finit', 'coeurAzur', 'mange', 'nait', 'second', 'secondAzur', 'presse', 'ordreAzur', 'odeur', 'coeurPerdu', 'repas', 'mur', 'grise', 'plaie'], '(260 d : la plaie d\'une coupe ; 249 c, 6, T2b-19 : la pierre grise, et la chair d\'Azur coupée de son cœur ; forme d\'avant : dix-neuf, le dernier « repas » ; 218 b : le filet de ce qui nourrit son cœur ; 228 d : le cercle en tirets ; réunion avec T2b-5, 219 d ; forme d\'avant : douze, le dernier « reste », un cœur brisé)');
  // (T2b-16, réunion avec T2b-15) `attend`, `passe` et `bloque` n'ont plus de ligne : « Bras affamé », « L'Appel 2 d'abord » et « Bras bloqué » se lisent seuls ; `mange` : la goutte pleine d'Azur est partie. Leur place reste dans la sauvegarde. Forme d'avant : une ligne par signe
  assert.deepEqual(LEGENDE_SIGNES.map(s => s.cle).filter(c => c !== 'forme' && c !== 'anneau'), SIGNES_DITS.filter(c => !['secondAzur', 'mange', 'attend', 'passe', 'bloque'].includes(c)), '(232 d) un cœur d\'Azur, premier ou second, n\'a qu\'une ligne');
  const service = o => ({ numero: 1, rang: 1, x0: 57, y0: 40, x1: 60, y1: 40, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: 1, garde: null, mot: null, mots: null, motsNus: null, route: false, coupe: null, ...o });
  const quoi = f => { const q = pageDe(lire([], { taches: [], epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), { modele: f }); return SIGNES_DITS.filter((_, k) => q.signes.premiers[k] !== null); };
  const arret = cause => m => { m.services.push(service()); m.arrets.push({ numero: 1, cause, t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); m.causes.push(retenu(1, cause)); };
  assert.deepEqual(['sucre', 'dabord', 'mur', 'rivale', 'usure'].map(c => quoi(arret(c)).join()), ['attend', 'passe', 'bloque', 'bloque', 'bloque']);
  assert.deepEqual(quoi(m => { m.services.push(service({ coupe: { ax: 58, ay: 42, x: 56, y: 44 } })); m.arrets.push({ numero: 1, cause: 'coupe', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); }), ['coupe']);
});
test('206 b, 5 : ce que la campagne a vu se garde à côté de sa sauvegarde, et s\'efface avec elle', () => {
  const M = new Map(), memoire = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v), removeItem: k => M.delete(k) };
  const E = creerEnregistrement({ nom: 'essai', memoire }); assert.equal(E.signes(), 0); E.noterSignes(37); assert.equal(E.signes(), 37); assert.equal(E.rencontres(), 0, 'à part des bulles'); E.effacer(); assert.equal(E.signes(), 0);
  M.set([...M.keys()][0] ?? 'x', 'abc'); assert.equal(E.signes(), 0);
});
test('206 b, 5 : la page suit les signes, et ses autres bulles passent devant', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  // (215 d, T2b-9) toutes deux cèdent à la ligne d'une coupe annoncée ; forme d'avant : « propositions.proposition() ?? rencontres.bulle() ?? premieres.bulle() »
  assert.match(src, /propositions\.proposition\(\) \?\? bulleQuiReste\(carnet, rencontres\.bulle\(\) \?\? premieres\.bulle\(\)\)/); assert.match(src, /creerPremieres\(\{ vus: enreg\.signes\(\) \}\)/); assert.match(src, /enreg\.noterSignes\(/);
  assert.match(src, /premieres\.avancer\(temps, [^;]*, signesMontres \? signes : null\)/, '(219 c) à chaque image, en pause aussi, elle sait si son signe est là');
});

// ---------------------------------------------------------------- la page des gestes

/** La page des gestes d'un lieu : [clé, texte, toile] par signe. */
function pageGestes(notions) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle, actions: {} }).aide(undefined, notions); const aide = role(document.body, 'aide-gestes'); assert.ok(visible(aide));
  return { aide, titre: role(aide, 'signes-titre'), lignes: tous(aide, e => e.getAttribute('data-role') === 'signe').map(e => ({ cle: e.getAttribute('data-signe'), texte: net(e.textContent), toiles: tous(e, q => q.tagName === 'CANVAS') })) };
}
test('206 b, 5 : la page des gestes a « Les signes » : chacun son dessin, celui de la carte, son nom et ce qu\'il dit', () => {
  const N = ['appel', 'priorite', 'cran', 'poussee', 'route', 'coupe', 'morsure', 'traiter'], p = pageGestes(N); assert.equal(p.titre.textContent, SIGNES_TITRE); assert.equal(SIGNES_TITRE, 'Les signes');
  assert.deepEqual(p.lignes.map(l => l.cle), LEGENDE_SIGNES.map(s => s.cle)); for (const l of p.lignes) { const s = LEGENDE_SIGNES.find(q => q.cle === l.cle); assert.equal(l.texte, `${s.nom} : ${s.dit}`); assert.ok(l.texte.length <= 90, l.texte); }
  for (const l of p.lignes) for (const t of l.toiles) assert.ok(t.contexte !== null && t.contexte.appels.some(a => a[0] === (l.cle === 'odeur' ? 'fill' : 'stroke')), `${l.cle} : dessiné`);   // (219 d) une odeur est une tache, sans trait
  const couleurs = cle => p.lignes.find(l => l.cle === cle).toiles[0].contexte.appels.filter(a => a[0] === '=fillStyle' || a[0] === '=strokeStyle').map(a => a[1]);
  assert.ok(couleurs('avance').includes(COULEURS_SIGNES.or)); assert.ok(couleurs('recule').includes(COULEURS_SIGNES.bleu)); assert.ok(couleurs('ciseaux').includes(COULEURS_SIGNES.rouge)); assert.ok(couleurs('coupe').includes(COULEURS_SIGNES.orange)); assert.deepEqual(Object.keys(DESSINS).sort(), ['ciseaux', 'coeur', 'creux', 'epingle', 'machoires', 'oeil'], 'forme d\'avant : huit au moins, dont la goutte, la pause, la barre et la croix, que leurs mots remplacent (241 a, b)');
  const L = tous(p.aide, e => e.getAttribute('data-role') !== null).map(e => e.getAttribute('data-role')); assert.ok(L.lastIndexOf('geste') < L.indexOf('signes-titre'), 'les gestes d\'abord');
});
test('206 b, 5 et 91 a : un lieu sans rivale ne parle pas d\'elle ; sans Morsure, pas de Morsure', () => {
  const eveil = pageGestes(['appel', 'priorite']); assert.deepEqual(eveil.lignes.map(l => l.cle), ['coupe', 'odeur', 'mur', 'plaie'], '(refondu, 260 d : une coupe s\'y fait aussi, celle du coup annoncé du Détour, observateur.js ; 249 c, 6 : la pierre grise est dans tous les lieux ; 241 a, b) les mots des bras et du cœur n\'ont plus de ligne, et aucun anneau ne se vide encore ici ; formes d\'avant : `anneau`, `attend`, `passe` et `bloque` aussi'); assert.doesNotMatch(eveil.aide.textContent, /rivale va|losange/);
  assert.ok(!legendeSignes(['appel', 'poussee']).some(s => s.cle === 'finit')); assert.ok(legendeSignes(['appel', 'poussee']).some(s => s.cle === 'ciseaux'));
});
