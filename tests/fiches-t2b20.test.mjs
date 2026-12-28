// Tâche T2b-20, décision 254 (b), point 1 : au téléphone, une fiche montre ses boutons. À l'ouverture, sans défiler, tous les boutons d'une fiche, d'un devis ou d'une question se voient en entier ; le texte passe après ;
// elle s'ouvre par le haut ; elle couvre la rangée Lentille, Pouls, zoom s'il le faut, la pause jamais. Relevé avant, sur la vraie page (tools/banc/fiches-254.mjs) : à 390 × 844, un bouton sur dix manquait à
// l'ouverture ; à 360 × 740, un sur quatre ; [Poussée] ne se voyait que sur deux fiches d'épingle sur vingt-six. Ici, la même page sur un document factice, avec une mise en page réduite à ce qui compte : des boutons
// posés l'un après l'autre, du texte qui se coupe, et le trou que la pause laisse. La vraie page est mesurée par la sonde : docs/v2/s1/lot-t2b-20.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { creerHud, modeleHud, STYLE, zoneFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerHauteurFeuille, creerBulleCede, GARDE_FEUILLE } from '../src/interface/vue-feuille.js';
import { casesBarre } from '../src/interface/ordres.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS, AZUR } from './aides/ordres-s2c1.mjs';

const D = await import('../src/interface/feuille-doigt.js').catch(() => ({})), pas = nom => (typeof D[nom] === 'function' ? D[nom] : () => assert.fail(`${nom} : pas encore`));
const TELEPHONES = [[390, 844], [360, 740], [412, 915]], HAUT_DOIGT = 44, BORD = 14, TETE = 10, LIGNE = 17, LETTRE = 7.2, ECART = 6;
// sans barre d'ordres (l'Éveil : la pause a sa propre rangée, sous Lentille et zoom), un rang de cases, puis deux, puis trois (au 360 × 740 du Dédale, plus rien sous la rangée)
const BARRES = { eveil: null, detour: casesBarre(['appel', 'cran']), contact: casesBarre(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter']), dedale: casesBarre(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'route', 'relier']) };

// ---------------------------------------------------------------- une mise en page réduite : ce que le navigateur ferait des boutons, du texte et du trou de la pause
/** Coule `contenu` dans une fiche de `L` px : [{ bouton: [l, h] } | { texte }], autour du trou { y, l, h } (dans la fiche), s'il y en a un. Rend les rectangles des boutons et la hauteur du tout. */
function couler(contenu, L, trou) {
  const W = L - 2 * BORD, boutons = []; let y = TETE, x = 0, rang = 0;
  const large = (a, h) => (trou !== null && a < trou.y + trou.h && a + h > trou.y ? W - (trou.l - BORD) : W), finir = () => { if (x > 0) { y += rang + ECART; x = 0; rang = 0; } };
  for (const c of contenu) {
    if (c.texte !== undefined) { finir(); for (let reste = c.texte.length; reste > 0;) { reste -= Math.max(1, Math.floor(large(y, LIGNE) / LETTRE)); y += LIGNE; } continue; }
    const [l, h] = c.bouton; if (x > 0 && x + l > large(y, Math.max(rang, h))) finir();
    while (x === 0 && l > large(y, h)) y++;   // plus large que ce que le trou laisse : dessous, comme un navigateur
    boutons.push({ x: BORD + x, y, l, h, nom: c.nom }); x += l + ECART; rang = Math.max(rang, h);
  }
  finir(); return { boutons, h: Math.ceil(y + TETE) };
}
const texte = n => ({ texte: 'x'.repeat(n) }), bouton = (nom, l, h = 48) => ({ nom, bouton: [l, h] });
// les fiches du relevé d'avant (leurs boutons à leur taille vraie, leurs textes à leur longueur), les plus chargées de chaque genre
const FICHES = {
  epingle: [texte(42), bouton('lever', 101), bouton('remplacer', 101), bouton('dabord', 96), bouton('tenir', 96), bouton('poussee', 101), texte(75), texte(50), texte(90)],
  gisement: [texte(33), bouton('cueillir', 132, 53), bouton('recolter', 131, 53), bouton('piller', 132, 53), bouton('appel', 131, 53), texte(60), texte(110)],
  coeur: [texte(12), bouton('deplacerCoeur', 145), texte(105), texte(60)],
  site: [texte(19), bouton('nourrir', 132), bouton('vouer', 107), texte(80)],
  structure: [texte(45), bouton('retracter', 96), bouton('trancher', 96), texte(70), texte(96)],
  branche: [texte(38), bouton('retracter', 96), texte(150)],
  rivale: [texte(24), bouton('morsure', 96), texte(120), texte(60)],
  objectif: [texte(16), texte(160)],
  attendue: [texte(39), bouton('lever', 96), texte(45)],
};

/** La page (HUD et écran du J2) à cette taille ; `image(etat, contenu, fantome)` : une image, la boîte ouverte ayant ce contenu, posé comme au navigateur. */
function page([L, H], barre) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), un = n => role(document.body, n);
  const o = { u1: true, j2: true, barre, portraitU1: barre === BARRES.dedale }; hud.disposer(L, H, o); const d = ecran.disposer(L, H, o), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
  const hauteur = creerHauteurFeuille({ racine: hud.racine, document }), P = { ...d.places.feuille }, S = { t: 1000, lectures: 0 };
  const px = v => (v === undefined || v === '' ? NaN : parseFloat(v)), lire = e => ({ x: px(e.style.left), y: px(e.style.top), l: px(e.style.width), h: px(e.style.height) });
  const modele = (etat, bulle = null) => modeleHud({ vue, etat: { jalons: [], ...etat }, camera: c, disposition: d, notions: ['morsure', 'poussee'], bulle });
  const p = { d, un, hud, hauteur, P, S, modele, refus: null, image(ouvert, contenu, fantome = null, ms = 16) {
    const etat = { jalons: [], ...ouvert }; S.t += ms; hauteur.avant(d, etat); const m = modeleHud({ vue, etat, camera: c, disposition: d, notions: ['morsure', 'poussee'] });
    m.question = ouvert.question ? { texte: 'Remplacer quelle épingle ?', annonce: '', epingles: [] } : null; m.fantome = fantome; m.refus = p.refus; hud.image(m); ecran.image(m, vue, c, etat, {});
    // la boîte ouverte, et ce qu'un navigateur en dirait : `fond` son contenu, `boutons` leurs places, au trou que ses variables creusent
    const e = un(ouvert.question ? 'question' : fantome !== null ? 'fantome' : 'feuille'), pose = () => { S.lectures++; const t = e.getAttribute('data-trou') === '1' ? { y: TETE + px(e.style['--trou-y']), l: px(e.style['--trou-l']) + BORD, h: px(e.style['--trou-b']) - px(e.style['--trou-y']) } : null; return couler(contenu, L, t); };
    const lue = (o, haut, h) => { Object.defineProperty(o, 'offsetTop', { get: haut, configurable: true }); Object.defineProperty(o, 'offsetHeight', { get: h, configurable: true }); return o; };
    const boutonsLus = contenu.filter(c => c.bouton).map(c => lue({}, () => pose().boutons.find(q => q.nom === c.nom).y, () => c.bouton[1])); e.getElementsByTagName = tag => (tag === 'button' ? boutonsLus : []);
    e.children.forEach((x, k) => lue(x, () => 0, () => (k === e.children.length - 1 ? pose().h - TETE : 0)));
    S.lectures = 0; const change = hauteur.image(d, m, etat, S.t), F = lire(e), { boutons, h } = pose(); return { change, m, e, F, contenu: h, trou: e.getAttribute('data-trou') === '1', boutons: boutons.map(b => ({ ...b, x: F.x + b.x, y: F.y + b.y })) };
  } };
  return p;
}
const ETATS = { feuille: { feuille: { genre: 'epingle', numero: 3, rang: 0, x: 60, y: 40, puces: [] } }, question: { question: { x: 60, y: 40 } }, fantome: { feuille: { genre: 'epingle', numero: 3, rang: 0, x: 60, y: 40, puces: [] }, fantome: { type: 'pousser', epingle: 3 } } };
const COEUR = { feuille: { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] } };
const DEVIS = { nom: 'Poussée', texte: 'Pousser', confirmer: 'Confirmer', inactif: false };
const croise = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
const BOITES = [...Object.entries(FICHES).map(([nom, c]) => [nom, ETATS.feuille, c, null]),
  ['question', ETATS.question, [texte(26), texte(60), bouton('un', 226, 48), bouton('deux', 226, 48), bouton('trois', 226, 48)], null],
  ...[60, 170, 330].map(n => [`devis de ${n} lettres`, ETATS.fantome, [texte(n), bouton('annuler', 96), bouton('confirmer', 97)], DEVIS]),
  ['devis d\'un bras que son Appel renverrait', ETATS.fantome, [texte(77), texte(50), texte(45), bouton('annuler', 96), bouton('leverRetracter', 145), bouton('confirmer', 97)], DEVIS]];

test('254 b 1 : au téléphone, à l\'ouverture, chaque bouton de chaque fiche, de la question et d\'un devis est entier dans sa boîte, haut de 44 px, et jamais sous la pause ; la boîte tient au-dessus de la barre', () => {
  for (const [lieu, barre] of Object.entries(BARRES)) for (const taille of TELEPHONES) for (const [nom, etat, contenu, fantome] of BOITES) {
    const p = page(taille, barre), r = p.image(etat, contenu, fantome), ou = `${lieu}, ${taille.join(' × ')}, ${nom}`, F = r.F, Q = p.d.places;
    for (const b of r.boutons) { assert.ok(b.h >= HAUT_DOIGT && b.y >= F.y && b.y + b.h <= F.y + F.h && b.x >= F.x && b.x + b.l <= F.x + F.l, `${ou} : [${b.nom}] ${JSON.stringify(b)} hors de ${JSON.stringify(F)}`); assert.ok(!croise(b, Q.temps), `${ou} : [${b.nom}] sous la pause`); }
    const bas = Q.barre?.y ?? taille[1]; assert.ok(F.y >= 0 && F.y + F.h <= bas, `${ou} : ${JSON.stringify(F)}, la barre à ${bas}`);
    // la rangée Lentille, Pouls, zoom : couverte entière, ou pas du tout ; la pause, elle, se touche toujours
    const haut = F.y <= Q.lentille.y; assert.ok(haut || F.y >= Q.temps.y + Q.temps.h, `${ou} : la rangée coupée en deux, ${F.y}`); assert.equal(p.un('hud').getAttribute('data-fiche') === 'haute', haut, ou); assert.equal(r.trou, haut, ou);
    assert.deepEqual({ y: Q.feuille.y, h: Q.feuille.h }, { y: F.y, h: F.h }, `${ou} : tout l'écran la croit là`);
  }
});

test('254 b 1 : une fiche ne prend que la place qu\'il lui faut : celle sous la rangée si tout y tient, sinon la rangée, et la carte seulement pour ses boutons ou ses trois premières lignes', () => {
  for (const [lieu, barre] of Object.entries(BARRES)) for (const taille of TELEPHONES) for (const [nom, etat, contenu, fantome] of BOITES) {
    const p = page(taille, barre), r = p.image(etat, contenu, fantome), ou = `${lieu}, ${taille.join(' × ')}, ${nom}`, F = r.F, Q = p.d.places, seule = couler(contenu, taille[0], null).h;
    if (seule <= p.P.h) { assert.equal(F.y, p.P.y, ou); assert.equal(F.h, seule, ou); continue; }
    assert.ok(F.y <= Q.lentille.y, `${ou} : elle ne tient pas sous la rangée`); const fond = Math.max(0, ...r.boutons.map(b => b.y + b.h - F.y));
    assert.ok(F.y === Q.lentille.y || F.h <= Math.max(fond + 60, 140), `${ou} : ${F.h} px de haut, ses boutons finissent à ${fond}`);
  }
});

test('254 b 1 : la pause et la vitesse restent par-dessus la fiche haute, les autres boutons de la rangée passent dessous ; sous une carte pleine, rien ne passe devant', () => {
  assert.match(STYLE, /\.hud\[data-fiche="haute"\][^{]*> \.temps \{ z-index: 2; \}/); assert.match(STYLE, /\.hud\[data-fiche="haute"\]:not\(:has\(> \.cartePleine:not\(\[hidden\]\)\)\)/);
  const p = page([360, 740], BARRES.dedale); p.image(ETATS.feuille, FICHES.epingle); assert.equal(p.un('hud').getAttribute('data-fiche'), 'haute'); p.image({ feuille: null }, FICHES.epingle); assert.notEqual(p.un('hud').getAttribute('data-fiche'), 'haute', 'fermée, plus rien');
});

test('254 b 1 : au portrait, les boutons d\'une fiche passent avant son texte, sous sa première ligne ; « Vu », « Pourquoi » et « Décision » ne prennent plus de ligne', () => {
  const p = page([390, 844], BARRES.contact); p.image(ETATS.feuille, FICHES.epingle); const f = p.un('feuille'), rang = n => f.children.indexOf(p.un(n)), titre = p.un('fiche-titre');
  assert.ok(titre !== null && !titre.hidden && titre.textContent.length > 0, 'la première ligne'); assert.equal(titre.textContent, p.un('vu').children[1].children[0].textContent, 'celle de Vu');
  assert.ok(rang('fiche-titre') < rang('decisions') && rang('decisions') < rang('vu') && rang('vu') < rang('pourquoi'), [rang('fiche-titre'), rang('decisions'), rang('vu'), rang('pourquoi')].join(' '));
  assert.match(STYLE, /\.hud \.feuille-j2\[data-forme="portrait"\] h3 \{ display: none; \}/); assert.match(STYLE, /\.hud \.feuille-j2\[data-forme="portrait"\]\[data-titre="1"\] section\.vu \.ligne:first-child \{ display: none; \}/);
  const l = page([823, 707], BARRES.contact); l.image(ETATS.feuille, FICHES.epingle); const g = l.un('feuille'), t = l.un('fiche-titre'); assert.ok(t === null || t.hidden, 'au paysage, rien ne change'); assert.ok(g.children.indexOf(l.un('vu')) < g.children.indexOf(l.un('decisions')));
});

test('254 b 1 : à l\'Éveil, la page du premier lieu, dont la fiche n\'a pas la forme des autres, [Lever] et le texte ne passent pas sous la pause : ses parties se suivent, les boutons avant le « Pourquoi », et laissent sa place au trou', () => {
  const bloc = STYLE.match(/@media \(orientation: portrait\) \{\n((?:\.hud \.feuille:not\(\[data-forme\]\).*\n)+)\}/)?.[1] ?? assert.fail('pas de règle pour elle'), regle = r => bloc.split('\n').find(l => l.startsWith(`.hud .feuille:not([data-forme])${r} {`)) ?? assert.fail(r);
  // étirées côte à côte, elles avaient toujours la hauteur de la fiche : la mesure (feuille-doigt.js) la croyait pleine, la montait sur la rangée, et [Lever], au bord droit, passait sous la pause
  assert.match(regle(''), /flex-direction: column;/); assert.match(regle(' section'), /flex: 0 0 auto;/); assert.match(regle(' h3'), /display: none;/); assert.match(regle(' section.decision'), /order: 1;/); assert.match(regle(' section.pourquoi'), /order: 2;/);
  assert.match(regle('[data-trou="1"]'), /padding-right: calc\(14px \+ var\(--trou-l\)\);/);
  const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true, etat: () => ({}) } }); hud.disposer(360, 740); assert.equal(role(document.body, 'feuille').getAttribute('data-forme') ?? '', '', 'elle est bien celle-là : seul l\'écran des ordres pose la forme');
});

test('254 b 1 : une fiche s\'ouvre par le haut, même après une autre que le doigt a fait défiler ; la même, elle, garde sa place', () => {
  const p = page([390, 844], BARRES.contact), f = p.un('feuille'); p.image(ETATS.feuille, FICHES.epingle); f.scrollTop = 70; p.image(ETATS.feuille, FICHES.epingle); assert.equal(f.scrollTop, 70, 'le joueur la lit');
  p.image(COEUR, FICHES.coeur); assert.equal(f.scrollTop, 0, 'une autre'); f.scrollTop = 70; p.image({ feuille: null }, FICHES.coeur); p.image(COEUR, FICHES.coeur); assert.equal(f.scrollTop, 0, 'rouverte');
});

// (vu sur la vraie page, à la réunion avec T3-5) Une fiche qui couvre la rangée relève la pause d'une règle plus précise que celle de la garde : pendant la demi-seconde, la garde prenait la pause. Ici, la règle que le navigateur choisit
test('254 b 1 : la garde d\'un second toucher ne prend pas la pause, même sous une fiche qui couvre la rangée', () => {
  const poids = s => (s.match(/\.[a-zA-Z]|\[/g) ?? []).length, regles = [...STYLE.matchAll(/^(\.hud[^{}\n]*) > \.temps \{ z-index: (\d+); \}/gm)].map(m => ({ sel: m[1], z: Number(m[2]) }));
  const choisie = (haute, garde) => regles.filter(r => (haute || !r.sel.includes('data-fiche="haute"')) && (garde || !r.sel.includes('data-garde="1"'))).reduce((a, r) => (a === null || poids(r.sel) >= poids(a.sel) ? r : a), null)?.z ?? 0;
  const p = page([390, 844], BARRES.contact); p.image(ETATS.feuille, FICHES.epingle); p.image(ETATS.fantome, BOITES.at(-2)[2], DEVIS); const garde = Number(/z-index:(\d+)/.exec(p.un('feuille-garde').style.cssText)[1]);
  assert.ok(regles.length >= 2); assert.ok(garde > choisie(true, false), 'sans la garde, elle est sous elle'); for (const haute of [false, true]) assert.ok(choisie(haute, true) > garde, `${haute ? 'une fiche haute' : 'une fiche basse'} : ${choisie(haute, true)} contre ${garde}`);
});

test('254 b 1 : au portrait, un devis prend la place de la fiche dont il vient ; un second toucher au même endroit, dans la demi-seconde, n\'atteint pas [Confirmer]', () => {
  const p = page([390, 844], BARRES.contact), garde = () => p.un('feuille-garde'); const avant = p.image(ETATS.feuille, FICHES.epingle).F; const r = p.image(ETATS.fantome, BOITES.at(-2)[2], DEVIS), z = zoneFantome(p.d, { x: 0, y: 0, l: 0, h: 0 });
  assert.equal(p.un('hud').getAttribute('data-devis'), '1'); assert.match(STYLE, /\.hud\[data-devis="1"\] > \.feuille-j2\[data-forme="portrait"\] \{ display: none; \}/); assert.deepEqual([z.y, z.h], [r.F.y, r.F.h], 'la place que tout l\'écran lit');
  assert.ok(garde() !== null && !garde().hidden, 'gardée'); assert.equal(p.un('hud').getAttribute('data-garde'), '1'); assert.match(STYLE, /\.hud\[data-garde="1"\] > \.temps \{ z-index: 6; \}/, 'la pause, elle, répond toujours'); assert.deepEqual([parseFloat(garde().style.top), parseFloat(garde().style.height)], [Math.min(avant.y, r.F.y), Math.max(avant.y + avant.h, r.F.y + r.F.h) - Math.min(avant.y, r.F.y)]);
  p.image(ETATS.fantome, BOITES.at(-2)[2], DEVIS, GARDE_FEUILLE + 20); assert.ok(garde().hidden, 'une demi-seconde après, [Confirmer] répond'); assert.equal(p.un('hud').getAttribute('data-garde'), '0');
  p.image({ feuille: null }, []); assert.notEqual(p.un('hud').getAttribute('data-devis'), '1');
  const q = page([390, 844], BARRES.contact); q.image({ feuille: null, fantome: ETATS.fantome.fantome }, BOITES.at(-2)[2], DEVIS); assert.ok(q.un('feuille-garde') === null || q.un('feuille-garde').hidden, 'le devis d\'un trait tiré sur la carte : rien à garder');
});

test('254 b 1 : au portrait, un aperçu s\'écrit depuis le haut de sa boîte ; centré, il descendait de 22 px dans une boîte plus haute que lui, et [Lever et rétracter] passait sous la pause (Carmin, 360 × 740)', () => {
  // (vu à la table des fiches de la tête réunie : un navigateur récent centre aussi un bloc ; au paysage, l'aperçu est une rangée, centrée comme avant)
  for (const [taille, attendu] of [...TELEPHONES.map(t => [t, 'normal']), [[1400, 966], 'center'], [[823, 412], 'center']]) assert.equal(page(taille, BARRES.contact).un('fantome').style.alignContent, attendu, taille.join(' × '));
});

test('254 b 1 : ni une bulle ni un refus ne s\'écrivent sur une fiche ouverte : la bulle s\'en écarte, la question comprise, ou attend qu\'elle se ferme ; le refus passe au-dessus des puces, qui montent avec la fiche', () => {
  const BULLE = { id: 'pont', titre: 'Première fois', texte: 'Un bras a rejoint un autre : le sucre passe des deux côtés, et une coupe ne sépare plus rien.', ancre: { genre: 'monde', x: 60, y: 40 } };
  for (const [lieu, barre] of Object.entries(BARRES)) for (const taille of TELEPHONES) for (const [nom, etat, contenu, fantome] of BOITES.filter(b => /question|devis|epingle/.test(b[0]))) {
    const p = page(taille, barre), ou = `${lieu}, ${taille.join(' × ')}, ${nom}`; p.image(etat, contenu, fantome); const b = p.modele({ ...etat, ...(etat.question ? {} : { fantome: fantome ? etat.fantome : null }) }, BULLE).bulle, F = p.d.places.feuille, A = { trait: { n: 0, nc: 0 } };
    const m = { bulle: b === null ? null : { ...b } }; creerBulleCede().apres(A, m, F); assert.ok(m.bulle === null || !croise(m.bulle, F), `${ou} : ${JSON.stringify(m.bulle)} sur ${JSON.stringify(F)}`);
    const dessus = { bulle: { x: F.x + 20, y: F.y - 30, l: 200, h: 60 } }, cede = creerBulleCede(); cede.apres(A, dessus, F); assert.ok(dessus.bulle === null && cede.cede(), `${ou} : à moitié sur la fiche, elle attend`);
    if (taille[0] !== 360) assert.ok(b !== null && !croise(b, F), `${ou} : elle a sa place ailleurs`);
  }
  const p = page([360, 740], BARRES.dedale), ligne = () => { const r = p.un('refus'); return { x: parseFloat(r.style.left), y: parseFloat(r.style.top), l: parseFloat(r.style.width), h: parseFloat(r.style.height) }; }; p.refus = { texte: 'Aucun Appel libre : lève une épingle.' };
  p.image({ feuille: null }, []); p.image(ETATS.feuille, FICHES.epingle); p.image(ETATS.feuille, FICHES.epingle); assert.ok(p.d.places.feuille.y < p.d.places.lentille.y, 'la fiche haute'); assert.ok(!croise(ligne(), p.d.places.puces) && !croise(ligne(), p.d.places.feuille), `${JSON.stringify(ligne())} sur ${JSON.stringify(p.d.places.puces)}`);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /bulleCede\.apres\(A, mImage, d === null \? null : d\.places\.feuille, gardeSortie\);/);
});

test('254 b 1 : la hauteur ne se cherche qu\'une fois : une image où rien ne change lit la fiche et n\'écrit rien, et une ligne de plus ne la fait pas sauter de part et d\'autre de la rangée', () => {
  const p = page([390, 844], BARRES.contact); assert.equal(p.image(ETATS.feuille, FICHES.epingle).change, true); const f = p.un('feuille'), poser = f.setAttribute; let ecrits = 0; f.setAttribute = (n, v) => { if (n === 'data-trou') ecrits++; poser.call(f, n, v); };
  assert.equal(p.image(ETATS.feuille, FICHES.epingle).change, false); assert.equal(ecrits, 0, 'elle ne se cherche pas une hauteur à chaque image');
  const q = page([390, 844], BARRES.contact), juste = n => [texte(20), bouton('un', 96), texte(n)]; let n = 1; while (couler(juste(n + 10), 390, null).h <= q.P.h) n += 10;
  const sous = q.image(ETATS.feuille, juste(n)).F; assert.equal(sous.y, q.P.y); const haute = q.image(ETATS.feuille, juste(n + 60)).F; assert.ok(haute.y < q.P.y); assert.equal(q.image(ETATS.feuille, juste(n)).F.y, haute.y, 'elle ne redescend pas sous le doigt');
  q.image({ feuille: null }, []); assert.equal(q.image(ETATS.feuille, juste(n)).F.y, q.P.y, 'rouverte, elle reprend la place la plus basse');
});

test('254 b 1 : la hauteur, seule : jamais un bouton hors de la fiche, quel que soit le nombre de boutons et la longueur des textes', () => {
  let cas = 0; for (const sous of [0, 58, 100, 150, 194, 243]) for (const L of [360, 390, 412]) for (let n = 0; n < 8; n++) for (const mots of [10, 60, 140, 320]) for (const l of [96, 132, 226]) {
    const contenu = [texte(30), ...Array.from({ length: n }, (_, k) => bouton(`b${k}`, l)), texte(mots)], Z = { bas: 720, haut: 720 - sous - 56, trou: 720 - sous - 56, b: 56 }, trouDe = y => (y === null ? null : { y, l: 120, h: 56 });
    const r = pas('hauteurAuDoigt')(Z, y => { const q = couler(contenu, L, trouDe(y)); return { contenu: q.h, boutons: Math.max(0, ...q.boutons.map(b => b.y + b.h)) }; }), q = couler(contenu, L, trouDe(r.trou)), ou = JSON.stringify({ sous, L, n, mots, l, r });
    for (const b of q.boutons) assert.ok(b.y + b.h <= r.h, ou); assert.ok(r.trou === null ? r.h <= sous : r.h >= sous + 56 && r.trou === r.h - sous - 56, ou); assert.ok(r.h >= Math.min(q.h, 128), `${ou} : son titre et deux lignes, boutons ou non`); cas++;
  }
  assert.ok(cas > 1000);
});
