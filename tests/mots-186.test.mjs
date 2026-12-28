// Tâche S1-2f (décision 186 d et e du cahier du J3, § 0.68). (d) Un Appel s'éteint, un bras s'use : « Ton Appel s'use dans 0:15 : ce bras s'use contre un
// reste d'Azur » disait deux choses d'un mot. (e) « Ton Appel vers la droite s'est épuisé : rien n'y mène » se lisait d'un Appel qu'une plaie ou Azur
// arrêtait, et que l'écran avait dit : le carnet dit maintenant la dernière cause écrite sur l'épingle. Critère 186-4 : l'essai 2 lit tous les textes.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import * as T from '../src/interface/textes/ressenti.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TETE = [66, 52], CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)], BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, AZUR]);
const APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, PLAIE = fin => [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), [...TETE, 3, fin]];
// (190 a, 190-1 : servie, une épingle n'attend du sucre qu'à dix-huit secondes ; ici aucune pointe ne l'est. Forme d'avant : `l[2] = 1`)
const ordre = ({ o = 2, sans = 60, reste = 240, passage = [0, 0] } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = o; l[1] = 0; l[2] = 0; l[3] = 0; l[4] = sans; l[F.OR_JALON] = passage[0]; l[F.OR_NB_JALONS] = passage[1]; l[15] = 1; l[16] = reste; return l; };
function lire({ corps = CORPS, etrangers = [], gris = [], plaies = null, visent = [], ordres = [ordre()], epingles = [APPEL], ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic: 300, s1: { ordres }, j2: { ...codeAzur(corps.length, etrangers.length), ...(plaies ? { mercisCicatrices: plaies } : {}) }, ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  for (const [x, y] of visent) v.porteeLame[y * W + x] |= F.PL_PLAIE;
  for (const [x, y] of gris) v.cellules[F.CE_LARGEUR * (y * W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  return v;
}
// la largeur d'une étiquette sur la vraie page : 6,4 à 6,7 px par signe en 600 à 14 px (823 × 707, 390 × 844) ; 19 px à 1400 × 966 (échelle 1,35). (Forme d'avant : 6 px
// partout, mesuré sur une police de 12 px)
const largeurMot = L => t => 6.7 * (L === 1400 ? 19 / 14 : 1) * t.length + 8;
/** L'épingle `numero` s'éteint au tic `tic`, à sa place. */
const eteinte = (tic, { type = 'epingleUsee', numero = 3, x = 80, y = 52, ...o } = {}) => lire({ tic, epingles: [], ordres: [], evenements: [{ type, a1: numero, a2: 1, a3: y * W + x }], ...o });
/** Ce que le carnet dit de sa fin, après ces trames. */
const fin = (trames, o = {}) => { const r = creerRessenti(); for (const t of trames) r.trame(lire(t)); const dernier = (trames.at(-1)?.tic ?? 300) + 1; r.trame(eteinte(dernier, o)); return r.annonces().filter(a => a.cle === 'usure').map(a => net(a.texte)); };

// ---------------------------------------------------------------- (d)

// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « ce bras s'use contre un reste d'Azur »)
test('186 (d) : un Appel, une Route, une Morsure s\'éteignent ; un bras s\'use', () => {
  const E = F.TYPES_EPINGLE, mot = net(T.motArret({ cause: 'usure', org: 2, reste: true }, 0, F.SOUCHE_AZUR));
  assert.equal(mot, 'ce bras s\'use contre un bras coupé d\'Azur');
  assert.equal(net(T.suse(150, E.etendue, mot)), 'Ton Appel s\'éteint dans 0:15 : ce bras s\'use contre un bras coupé d\'Azur');
  assert.equal(net(T.suse(120, E.route, 'elle attend du sucre')), 'Ta Route s\'éteint dans 0:12 : elle attend du sucre');
  assert.equal(net(T.suse(120, F.TYPE_MORSURE)), 'Ta Morsure s\'éteint dans 0:12 : elle ne prend rien');
  assert.equal(net(T.suse(6, E.etendue, 'il attend du sucre')), 'Ton Appel s\'éteint : il attend du sucre');
  assert.deepEqual(T.etiquettesArret({ use: 120, mot: 'un mur l\'arrête' }).map(net), ['Ton Appel s\'éteint dans 0:12 : un mur l\'arrête', 'S\'éteint dans 0:12 : un mur l\'arrête', 'Un mur l\'arrête']);
  for (const type of [E.etendue, E.route, F.TYPE_MORSURE]) for (const t of [150, 6]) conforme(net(T.suse(t, type)));
});

test('186-4 : dans tout ce que le jeu écrit, aucun « s\'use » ni « s\'est épuisé » n\'est dit d\'un Appel, d\'une Route ou d\'une Morsure', () => {
  // toutes les phrases que ces deux fonctions et le carnet composent
  const E = F.TYPES_EPINGLE, TYPES = [E.etendue, E.gisement, E.route, E.relier, E.tenir, F.TYPE_MORSURE], CAUSES = ['coupe', 'plaie', 'rivale', 'mur', 'usure', 'dabord', 'sucre'], dits = [];   // (190 b : `dabord`, septième cause ; forme d'avant : six)
  for (const cause of [null, ...CAUSES]) for (const route of [false, true]) for (const reste of [false, true]) {
    const a = cause === null ? null : { cause, fin: 420, org: 2, rang: 2, reste, route }, mot = a === null ? null : T.motArret(a, 300, F.SOUCHE_AZUR);
    for (const type of TYPES) for (const use of [6, 120]) for (const garde of [null, 'd\'abord', '3 cellules sur 8']) dits.push(T.suse(use, type, mot), ...T.etiquettesArret({ rang: 1, garde, mot, use, type }));
    dits.push(T.ligneUsure(3, 0, a, F.SOUCHE_AZUR), T.ligneUsure(0, 0, a), ...(a === null ? [] : [T.phraseArret(a, 300, F.SOUCHE_AZUR), T.ligneArret(a, 300, 3, 0, F.SOUCHE_AZUR)]));
  }
  dits.push(T.ligneMorsureUsee(3, 0), T.ligneMorsureUsee(0, 0));
  const FAUX = /(?:appels?|routes?|morsures?|épingles?)\b[^.:;«»]*?s['’](?:use|usent|usait|est usée?|est épuisée?|épuise)\b/i, SEUL = /^(?:\d · )?s['’](?:use|épuise)\b/i;
  const mauvais = dits.map(net).filter(t => FAUX.test(t) || SEUL.test(t)); assert.deepEqual([...new Set(mauvais)], []); assert.ok(dits.length > 500);
  // et toutes les chaînes écrites dans l'interface (l'aide, les bulles, le carnet, les feuilles), hors des commentaires
  const dossiers = ['../src/interface/', '../src/interface/textes/', '../src/jeu/'], trouves = []; let lus = 0;
  for (const d of dossiers) for (const f of readdirSync(new URL(d, import.meta.url)).filter(n => n.endsWith('.js'))) {
    const code = readFileSync(new URL(d + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1').replaceAll('\\\'', '\''); lus++;
    for (const ligne of code.split('\n')) for (const m of ligne.matchAll(/[^'`"]{0,60}s['’](?:use|usent|est usée?|est épuisée?|épuise)\b/gi)) trouves.push([f, m[0].trim()]);
  }
  assert.ok(lus >= 60, `${lus} fichiers`);
  // ce qui reste : un bras, des cellules, et une colonie qui se vide ; les noms qu'aucune phrase ne dit
  // (décision 241 a, lot T2b-15) « S'use contre Azur », à l'épingle, se dit d'un bras : la seule phrase qui commence par là, et la souris dit « Ce bras s'use contre Azur ». Forme d'avant : aucune
  const bras = trouves.filter(([f, t]) => f === 'mots-bras.js' && t === 'S\'use'); assert.equal(bras.length, 1); trouves.splice(trouves.indexOf(bras[0]), 1);
  const permis = /(?:ce bras|\$\{leurs\} \$\{de\}|\$\{contre\}|parToi \? .*|mordue.*|:?) s'usent?$|ne s'épuise$|^ s'usent$/;
  assert.deepEqual(trouves.filter(([, t]) => FAUX.test(t) || SEUL.test(t) || /quoi\} s/.test(t) || !(permis.test(` ${t}`) || /s'usent$/.test(t) || /ce bras s'use$/.test(t))), []);
});

test('186 (d) : aux trois tailles, chaque épingle garde la même étiquette, longue ou courte, qu\'avec le mot d\'avant ; sur une ligne', () => {
  const scenes = [[{ etrangers: BARRE, ordres: [ordre({ sans: 200, reste: 120 })] }], [{ ordres: [ordre({ sans: 200, reste: 120 })] }], [{ plaies: PLAIE(420), visent: [TETE], ordres: [ordre({ sans: 200, reste: 120 })] }],
    [{ epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: 4, sans: 200, reste: 120 })] }], [{ etrangers: BARRE, epingles: [{ ...APPEL, type: F.TYPE_MORSURE }], ordres: [ordre({ o: 5, sans: 200, reste: 120 })] }]];
  const rang = (services, vue, [L, H]) => {
    const c = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 60, cy: 52, rayon: 40 });
    const m = { ...creerRessenti().modele, services }, e = placerRessenti(m, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: largeurMot(L) }).etiquettes.find(q => q.genre === 'usure');
    return e === undefined ? null : [services[0].mots.indexOf(e.texte), e.h];
  };
  let vues = 0;
  for (const s of scenes) for (const taille of [[1400, 966], [823, 707], [390, 844]]) {
    const r = creerRessenti(); let v = null; for (const t of s) { v = lire(t); r.trame(v); }
    const S = r.modele.services; assert.ok(S.length === 1 && S[0].mots.some(t => /[sS]'éteint/.test(t)), S[0]?.mots?.join(' | '));
    const avant = S.map(o => ({ ...o, mots: o.mots.map(t => t.replace(/([sS])'éteint/, '$1\'use')) })), la = rang(S, v, taille);
    assert.ok(la !== null); assert.deepEqual(la, rang(avant, v, taille), `${taille.join(' × ')} : ${S[0].mots[0]}`); vues++;
  }
  assert.equal(vues, 15);
});

// (survivante R4 de mutations-s2f.mjs : depuis que les mots se posent à plat, sans nombre en boîte, aucun essai ne lisait que le second évite le premier)
test('186 (d), étiquettes : deux épingles voisines qui s\'éteignent disent chacune la leur, l\'une à côté de l\'autre ; aux trois tailles', () => {
  const v = lire({ ordres: [ordre({ sans: 200, reste: 120 })] }), r = creerRessenti(); r.trame(v); const [une] = r.modele.services;
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 60, cy: 52, rayon: 40 });
    const voisine = { ...une, numero: une.numero + 1, x1: une.x1 + 1, y1: une.y1 }, m = { ...creerRessenti().modele, services: [une, voisine] };
    const E = placerRessenti(m, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: largeurMot(L) }).etiquettes.filter(q => q.genre === 'usure');
    assert.equal(E.length, 2, `${L} × ${H}`); const [a, b] = E;
    assert.ok(Math.abs(a.x - b.x) >= (a.l + b.l) / 2 - 1 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1, `${L} × ${H} : « ${b.texte} » sur « ${a.texte} »`);
  }
});

test('186 (d) : un Relier dont l\'écran ne sait pas encore le passage ne dit pas « 0 cellule sur 0 »', () => {
  const dit = passage => { const r = creerRessenti(); r.trame(lire({ epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.relier }], ordres: [ordre({ o: 7, sans: 200, reste: 120, passage })] })); return net(r.modele.services[0].mots[0]); };
  assert.deepEqual([dit([0, 0]), dit([3, 8])], ['Ton Appel s\'éteint dans 0:12 : il n\'avance plus', '3 cellules sur 8 · Ton Appel s\'éteint dans 0:12 : il n\'avance plus']);
});

// ---------------------------------------------------------------- (e)

test('186 (e) : le carnet dit la dernière cause écrite sur l\'épingle ; « rien n\'y mène » seulement si aucune ne l\'a été', () => {
  const tard = { ordres: [ordre({ sans: 299, reste: 1 })] }, COUPE = [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, ...TETE)];
  assert.deepEqual(fin([{ plaies: PLAIE(420), visent: [TETE], ...tard }]), ['Ton Appel vers la droite s\'est éteint : une plaie l\'arrêtait.']);
  assert.deepEqual(fin([{ etrangers: BARRE, ...tard }]), ['Ton Appel vers la droite s\'est éteint : Azur lui barrait le passage.']);
  assert.deepEqual(fin([{ corps: COUPE, ...tard }]), ['Ton Appel vers la droite s\'est éteint : ce bras était coupé de ton cœur.']);
  assert.deepEqual(fin([tard]), ['Ton Appel vers la droite s\'est éteint : il attendait du sucre.']);
  assert.deepEqual(fin([{ epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: 4, sans: 299, reste: 1 })] }]), ['Ta Route vers la droite s\'est éteinte : elle attendait du sucre.']);
  const ELLE = [[68, 51, AZUR], [68, 52, AZUR], [68, 53, AZUR]], gris = [[68, 51], [68, 53]];
  assert.deepEqual(fin([{ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris, tic: 299, ordres: [ordre({ sans: 0 })] }, { tic: 300, etrangers: ELLE, gris, ...tard }]), ['Ton Appel vers la droite s\'est éteint : ce bras s\'usait contre un bras coupé d\'Azur.']);
  assert.equal(net(T.ligneUsure(3, 0, { cause: 'mur' })), 'Ton Appel vers la droite s\'est éteint : un mur l\'arrêtait.');
  // aucune cause dite : elle s'éteint avant qu'un mot ait pu s'écrire
  assert.deepEqual(fin([{ ordres: [ordre({ sans: 10 })] }]), ['Ton Appel vers la droite s\'est éteint : rien n\'y mène.']);
  for (const t of [fin([{ etrangers: BARRE, ...tard }])[0], fin([tard])[0], net(T.ligneMorsureUsee(3, 0))]) conforme(t);
});

test('186 (e) : la dernière, pas la première ; celle qu\'un progrès a fait taire compte encore ; celle d\'une autre épingle, jamais', () => {
  const plus = n => ({ corps: [...CORPS, ...segment(67, 52, 66 + n, 52)], ordres: [ordre({ sans: 0 })] });
  // (187 a : d'un remède à un autre, le mot ne change qu'au bout d'une demi-seconde, d'où le tic 405 ; forme d'avant : le tic 400 seul)
  assert.deepEqual(fin([{ tic: 300, etrangers: BARRE }, { tic: 400 }, { tic: 405 }]), ['Ton Appel vers la droite s\'est éteint : il attendait du sucre.'], 'la dernière écrite');
  assert.deepEqual(fin([{ tic: 300, etrangers: BARRE }, { tic: 400, ...plus(1) }, { tic: 405, ...plus(1) }]), ['Ton Appel vers la droite s\'est éteint : Azur lui barrait le passage.'], 'elle a été dite, rien d\'autre depuis');
  assert.deepEqual(fin([{ tic: 300, etrangers: BARRE }], { numero: 8 }), ['Ton Appel vers la droite s\'est éteint : rien n\'y mène.'], 'une autre épingle');
  // une partie rejouée du début ne garde rien de la précédente
  const r = creerRessenti(); r.trame(lire({ tic: 300, etrangers: BARRE })); r.trame(lire({ tic: 10, ordres: [ordre({ sans: 0 })] })); r.trame(eteinte(11));
  assert.deepEqual(r.annonces().map(a => net(a.texte)), ['Ton Appel vers la droite s\'est éteint : rien n\'y mène.']);
  // une Morsure : ce que son étiquette disait
  assert.deepEqual(fin([{ epingles: [{ ...APPEL, type: F.TYPE_MORSURE }], ordres: [ordre({ o: 5, sans: 299, reste: 1 })] }], { type: 'morsureUsee' }), ['Ta Morsure vers la droite s\'est éteinte : elle ne prenait rien.']);
});

test('186 (d) : un côté se dit comme on le voit à l\'écran : la droite, le haut à gauche', () => {
  assert.deepEqual([[9, 0], [9, 9], [0, 9], [-9, 9], [-9, 0], [-9, -9], [0, -9], [9, -9], [0, 0]].map(([x, y]) => T.direction(x, y)), ['la droite', 'le bas à droite', 'le bas', 'le bas à gauche', 'la gauche', 'le haut à gauche', 'le haut', 'le haut à droite', '']);
});
