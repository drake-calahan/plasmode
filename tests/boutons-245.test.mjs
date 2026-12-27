// Décision 245 (c) du J3 (cahier, § 0.127), lot T2b-17, points 9 et 10 du joueur au doigt (390 × 844) : ce que les boutons flottants couvrent et ce qui les couvre ; le panneau du revenu.
// Vu à la page : son cœur sous [Pouls], un toucher ouvrait le panneau ; « Aucun Appel : ton corps attend » écrit sur [Pouls] et [−], et sur le haut de la feuille ouverte ; la phrase qui explique
// un glissement, tue derrière le panneau du revenu, qui n'avait que cent pixels. Mutations : tools/sondes/mutations-t2b17.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran, deplacer, allerAuPalier, animer } from '../src/interface/camera.js';
import { creerHud, modeleHud, disposition, placeRefus, revenuMonte, zoneFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerDocument, role } from './aides/dom.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { TOUT } from './aides/ordres-s2c1.mjs';

const V = await import('../src/interface/vue-feuille.js'), net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const BARRE = casesBarre(TOUT), TELEPHONES = [[375, 812], [390, 844], [393, 852], [412, 915], [430, 932], [369, 905]], FLOTTANTS = ['lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse'];
const place = ([L, H], acte2 = true) => disposition(L, H, { j2: true, u1: true, portraitU1: acte2, barre: BARRE, carnetPage: acte2 });
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;
const lire = o => creerLecteur().lire(trameEveil({ corps: [...goutte(52, 52), ...segment(55, 52, 66, 52)], etrangers: [], epingles: [], jetons: { libres: 3 }, coeurs: [{ x: 52, y: 52 }], tic: 300, s1: { budget: [0, 0, 0, 0, 0, 0, 0, 3] }, ...o }));
const cam = (d, palier = 1) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, d.largeur, d.hauteur, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); if (palier !== 1) { allerAuPalier(c, palier); for (let k = 0; k < 80; k++) animer(c, 0.016); } return c; };

// ---------------------------------------------------------------- ce qui s'écrit au bas du téléphone

test('245 (c) : au téléphone, un refus ne s\'écrit ni sur un bouton flottant, ni sur la barre d\'ordres, ni sur ce qui se lit déjà en bas : la ligne du carnet, une feuille et ses puces', () => {
  for (const t of TELEPHONES) {
    const d = place(t), P = d.places, ou = t.join(' × ');
    for (const [quoi, pris] of [['rien', 0], ['la ligne du carnet', 1], ['une feuille', 2]]) {
      const r = placeRefus(d, d.largeur, 0, false, undefined, pris);
      for (const nom of FLOTTANTS) assert.equal(coupe(r, P[nom]), false, `${ou}, ${quoi} : sur ${nom}`);
      assert.equal(coupe(r, P.barre), false, `${ou}, ${quoi} : sur la barre`); if (pris === 1) assert.equal(coupe(r, P.carnet), false, `${ou} : sur la ligne du carnet`); if (pris === 2) assert.ok(!coupe(r, P.feuille) && !coupe(r, P.puces), `${ou} : sur la feuille`);
      assert.ok(r.y > d.disque.cy, `${ou}, ${quoi} : au bas de l'écran, pas sur les panneaux du haut`);
    }
    assert.ok(placeRefus(d, d.largeur).y >= P.pouls.y + P.pouls.h, `${ou} : rien en bas, il ne prend rien à la carte`);
  }
});

/** La page réduite (HUD et écran du J2) à cette taille : `image(etat, plus)` rend ce que montre la ligne des refus et sa place. */
function page(t, acte2 = true) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const o = { j2: true, u1: true, portraitU1: acte2, barre: BARRE, carnetPage: acte2 }; hud.disposer(...t, o); const d = ecran.disposer(...t, { ...o, rang: 1 }), camera = cam(d), e = role(document.body, 'refus'), px = s => parseFloat(s);
  return { d, camera, document, image(etat = {}, plus = {}) {
    const m = modeleHud({ vue: lire({}), etat: { jalons: [], ...etat }, camera, disposition: d, notions: TOUT, ...plus }); hud.image(m); ecran.image(m, lire({}), camera, { jalons: [], ...etat }, {});
    return { m, dit: e.hidden ? null : net(e.textContent), place: { x: px(e.style.left), y: px(e.style.top), l: px(e.style.width), h: px(e.style.height) } };
  } };
}
const LIGNE = { voix: 'carnet', texte: 'L\'odeur que suivait ta Route s\'est montrée : elle finit maintenant à ce flocon.' }, COEUR = { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] }, BILAN = { genre: 'bilan', puces: [] };

test('245 (c) : « Aucun Appel » s\'écrit au téléphone sous les boutons, et se tait quand une feuille, une question ou la ligne du carnet se lit en bas ; elle revient ensuite', () => {
  for (const t of TELEPHONES) {
    const p = page(t), ou = t.join(' × '), seule = p.image(); assert.match(seule.dit ?? '', /^Aucun Appel : ton corps attend/, ou);
    for (const nom of FLOTTANTS) assert.equal(coupe(seule.place, p.d.places[nom]), false, `${ou} : sur ${nom}`); assert.equal(coupe(seule.place, p.d.places.barre), false, ou);
    assert.equal(p.image({ feuille: COEUR }).dit, null, `${ou} : la feuille du cœur se lit`); assert.equal(p.image({}, { ligne: LIGNE }).dit, null, `${ou} : le carnet parle`);
    assert.equal(p.image().dit, seule.dit, ou);
  }
  // un refus, lui, répond au geste : il s'écrit toujours, à côté de ce qui se lit
  const p = page([390, 844]); p.image(); const r = p.image({ feuille: COEUR, message: { cle: 'corps' } }); assert.ok(r.dit !== null && r.dit.length > 0); assert.equal(coupe(r.place, p.d.places.feuille), false); for (const nom of FLOTTANTS) assert.equal(coupe(r.place, p.d.places[nom]), false, nom);
  const c = p.image({ message: { cle: 'corps' } }, { ligne: LIGNE }); assert.ok(c.dit !== null); assert.equal(coupe(c.place, c.m.carnet.place), false);
  // au paysage, l'état du corps vit au panneau Économie, feuille ouverte ou non
  const large = page([1400, 966]); assert.match(large.image({ feuille: COEUR }).m.bandeau.economie.corps ?? '', /^Aucun Appel/);
});

test('245 (c) : le chemin de son cœur tenu jusqu\'à la sortie, il n\'y a plus rien à envoyer : « Aucun Appel » se tait', () => {
  const p = page([390, 844]), sortie = o => ({ versSortie: { pas: 2, x: 90, y: 52, ux: 1, uy: 0, allure: 4, dans: 3, tenu: false, ...o } });
  assert.match(p.image({}, sortie({})).dit ?? '', /^Aucun Appel/, 'son corps ne tient pas encore tout le chemin'); assert.equal(p.image({}, sortie({ tenu: true })).dit, null);
  const large = page([1400, 966]); assert.equal(large.image({}, sortie({ tenu: true })).m.bandeau.economie.corps ?? null, null); assert.match(large.image({}, sortie({})).m.bandeau.economie.corps ?? '', /^Aucun Appel/);
});

test('245 (c) : aucun aperçu n\'est couvert au téléphone : le trajet du cœur, [Rétracter], la Poussée, la Lame, avec leur feuille ou sans elle ; l\'état du corps se tait, un refus s\'écrit au-dessus', () => {
  const APERCUS = [{ type: 'deplacerCoeur', coeur: 0, x: 60, y: 52 }, { type: 'rendre', x: 60, y: 52 }, { type: 'pousser', epingle: 3 }, { type: 'couper', x0: 60, y0: 48, x1: 60, y1: 56 }];
  for (const t of TELEPHONES) for (const fantome of APERCUS) for (const feuille of [null, COEUR]) for (const h of [0, 140]) {
    const p = page(t), ou = `${t.join(' × ')}, ${fantome.type}`; if (h > 0) p.d.bandeFantome = h; assert.match(p.image().dit ?? '', /^Aucun Appel/, `${ou} : le témoin`);
    const etat = { fantome, feuille }; assert.equal(p.image(etat).dit, null, ou);
    const r = p.image({ ...etat, message: { cle: 'corps' } }), B = zoneFantome(p.d, { x: 0, y: 0, l: 0, h: 0 }); assert.ok(r.dit !== null, ou); assert.equal(coupe(r.place, B), false, `${ou} : le refus sur l'aperçu`); for (const nom of FLOTTANTS) assert.equal(coupe(r.place, p.d.places[nom]), false, `${ou} : sur ${nom}`);
    assert.match(p.image().dit ?? '', /^Aucun Appel/, `${ou} : l'aperçu fermé, il revient`);
  }
});

// ---------------------------------------------------------------- le panneau du revenu

test('245 (c) : au téléphone du dédale, le panneau du revenu prend la hauteur de ce qu\'il dit, au-dessus des boutons, et la ligne du carnet se lit dessous ; fermé, la feuille reprend sa place', () => {
  for (const t of TELEPHONES) {
    const p = page(t), ou = t.join(' × '), avant = { ...p.d.places.feuille }, hauteur = V.creerHauteurFeuille({ racine: p.document.body, document: p.document }), e = role(p.document.body, 'feuille');
    const image = (etat, haut, plus = {}) => { hauteur.avant(p.d, etat); Object.defineProperty(e, 'offsetHeight', { get: () => Math.min(haut, parseFloat(e.style.maxHeight) || Infinity), configurable: true }); const r = p.image(etat, plus); hauteur.image(p.d, r.m, etat, 1000); return r; };
    assert.equal(revenuMonte(p.d), true, ou);
    for (const haut of [90, 210]) {
      image({ feuille: BILAN }, haut, { ligne: LIGNE }); const r = image({ feuille: BILAN }, haut, { ligne: LIGNE }), F = p.d.places.feuille; assert.equal(F.h, haut, `${ou} : ${haut} px à lire`); assert.equal(parseFloat(e.style.top), F.y, ou);
      for (const nom of FLOTTANTS) assert.equal(coupe(F, p.d.places[nom]), false, `${ou} : sur ${nom}`); assert.ok(F.y >= p.d.disque.cy - p.d.disque.rayon, `${ou} : sous les panneaux du haut`);
      assert.ok(r.m.carnet !== null && !coupe(r.m.carnet.place, F), `${ou} : la phrase se lit à côté`); assert.deepEqual({ ...r.m.carnet.place }, { ...p.d.places.carnet }, `${ou} : à sa place`); assert.equal(r.m.objectifPlie, true, `${ou} : l'Objectif se plie`);
    }
    image({ feuille: BILAN }, 5000); assert.ok(p.d.places.feuille.y >= p.d.disque.cy - p.d.disque.rayon, `${ou} : trop long, il défile`);
    image({ feuille: BILAN }, NaN); assert.ok(p.d.places.feuille.y >= p.d.disque.cy - p.d.disque.rayon && p.d.places.feuille.h > 0, `${ou} : pas encore mesuré, il tient dans le disque`);
    image({ feuille: COEUR }, 80); assert.equal(p.d.places.feuille.y, avant.y, `${ou} : une autre feuille, à sa place`); hauteur.avant(p.d, { feuille: null }); assert.deepEqual({ ...p.d.places.feuille }, avant, ou);
  }
  // l'acte I et le paysage : sa place d'avant
  assert.equal(revenuMonte(place([390, 844], false)), false); assert.equal(revenuMonte(place([1400, 966])), false); assert.equal(revenuMonte(disposition(369, 905, { j2: true, u1: true, portraitU1: true })), false, 'Carmin n\'a pas de barre : la ligne n\'est pas sous les boutons');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /dite = ligneDuBas\(carnet, bulleVue, temps, acteII && \(\(!!etat\.feuille && !\(etat\.feuille\.genre === 'bilan' && revenuMonte\(d\)\)\) \|\| !!etat\.question\), arrete\(etat\)\)/);   // (la réunion de T3-3 : elle dit l'arrêt aussi, 250 d ; forme d'avant : sans « arrete(etat) »)
});

// ---------------------------------------------------------------- son cœur sous un bouton

const RAYON = 12;
/** Une vue du téléphone agrandie, son cœur amené à `[x, y]` px ; `image()` : une image de la page. */
function scene(t, [x, y], { reduit = false, palier = 2 } = {}) {
  const d = place(t), camera = cam(d, palier), M = V.creerVueFeuille({ camera, reduit: () => reduit }), G = { pointeur() {}, annuler() {} }; M.suivre(G);
  const s = { d, camera, M, G, t: 1000, coeur: { x: 52, y: 52 }, etat: {}, ou: () => { const p = versEcran(camera, s.coeur.x + 0.5, s.coeur.y + 0.5); return p; },
    amener(X, Y) { const p = s.ou(); deplacer(camera, X - p.x, Y - p.y); return s; }, pose: () => [camera.cx, camera.cy, camera.echelle].join(),
    image(n = 1) { for (let k = 0; k < n; k++) { s.t += 16; animer(camera, 0.016); M.image(s.t); const vue = lire({ coeurs: [{ x: s.coeur.x, y: s.coeur.y }] }), etat = { jalons: [], ...s.etat }, ouvert = (!!s.etat.feuille && s.etat.feuille.genre !== 'pouls') || !!s.etat.question || !!s.etat.fantome; M.voir(ouvert ? { cle: 'x', trait: V.semer([], []), rects: [], zone: V.zoneCarte(d) } : null, V.coeurCouvert(d, vue, camera, etat)); } return s; },
    libre: () => { const p = s.ou(), b = { x: p.x - RAYON, y: p.y - RAYON, l: 2 * RAYON, h: 2 * RAYON }; return FLOTTANTS.every(n => !coupe(b, d.places[n])); } };
  s.image(3); return s.amener(x, y);
}
const milieu = r => [r.x + r.l / 2, r.y + r.h / 2];

test('245 (c) : son cœur arrivé sous un bouton flottant, la carte glisse au plus court pour l\'en sortir, au téléphone comme au paysage, en moins d\'un quart de seconde ; « moins de mouvement » la place d\'un coup', () => {
  for (const t of [[390, 844], [369, 905], [823, 707], [1400, 966]]) for (const nom of FLOTTANTS) {
    const s = scene(t, milieu(place(t).places[nom])), avant = s.ou(), ou = `${t.join(' × ')}, ${nom}`; assert.equal(s.libre(), false, ou);
    s.image(16); const apres = s.ou(), B = place(t).places[nom]; assert.equal(s.libre(), true, `${ou} : ${avant.x | 0}, ${avant.y | 0} → ${apres.x | 0}, ${apres.y | 0}`);
    assert.ok(Math.hypot(apres.x - avant.x, apres.y - avant.y) <= Math.hypot(B.l, B.h) + 4 * RAYON + (t[0] > t[1] ? 2 * B.h : 0), `${ou} : au plus court`); const p = s.pose(); s.image(20); assert.equal(s.pose(), p, `${ou} : elle ne bouge plus`);
  }
  const s = scene([390, 844], milieu(place([390, 844]).places.pouls), { reduit: true }); s.image(3); assert.equal(s.libre(), true);
});

test('245 (c) : à moitié sous un bouton, il en sort aussi ; à côté, sur la barre, ou hors de l\'écran, la carte reste où le joueur l\'a mise', () => {
  const d = place([390, 844]), P = d.places.pouls, bord = scene([390, 844], [P.x + P.l / 2, P.y - 5]); bord.image(16); assert.equal(bord.libre(), true, 'à moitié couvert');
  for (const [x, y, ou] of [[195, 400, 'au milieu'], [P.x + P.l / 2, P.y - 40, 'juste au-dessus'], [195 - 56, P.y + 28, 'entre deux boutons'], [150, d.places.barre.y + 40, 'sous la barre'], [195, -60, 'hors de l\'écran']]) { const s = scene([390, 844], [x, y]); s.image(); const p = s.pose(); s.image(20); assert.equal(s.pose(), p, ou); }
});

test('245 (c) : la carte ne glisse pas sous le doigt, ni pendant qu\'une feuille, une question, un aperçu ou un ordre armé est là ; ensuite, si', () => {
  const ici = milieu(place([390, 844]).places.pouls), s = scene([390, 844], ici); s.G.pointeur({ phase: 'bas', id: 1 }); let p = s.pose(); s.image(20); assert.equal(s.pose(), p, 'le doigt posé'); s.G.pointeur({ phase: 'haut', id: 1 }); s.image(20); assert.equal(s.libre(), true, 'le doigt levé');
  for (const etat of [{ feuille: { genre: 'pouls', puces: [] } }, { arme: 'route' }, { lame: true }, { loupe: { x: 1, y: 1 } }]) { const q = scene([390, 844], ici); q.etat = etat; p = q.pose(); q.image(20); assert.equal(q.pose(), p, JSON.stringify(etat)); q.etat = {}; q.image(20); assert.equal(q.libre(), true, `${JSON.stringify(etat)}, puis rien`); }
});

test('245 (c) : il marche vers les boutons : à chaque pas il reste visible, et la carte ne glisse pas à chaque pas', () => {
  const d = place([390, 844]), P = d.places.pouls, s = scene([390, 844], [P.x + P.l / 2, P.y - 60], { palier: 3 }); s.image(20); let glisse = 0;
  for (let k = 0; k < 14; k++) { s.coeur.y++; const p = s.pose(); s.image(20); if (s.pose() !== p) glisse++; assert.equal(s.libre(), true, `pas ${k + 1}`); }
  assert.ok(glisse > 0 && glisse <= 7, `${glisse} glissements en 14 pas`);
});

test('245 (c) : la page le joue', () => { assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /vueFeuille\.voir\(annonce\([^\n]*\), coeurCouvert\(d, vue, camera, etat\)\)/); });

// ---------------------------------------------------------------- la bulle et ce que lit la feuille

test('245 (c) : une bulle ne se pose pas sur le cœur que la feuille ouverte lit ; faute de place, elle attend', () => {
  const camera = cam(place([390, 844])), d = place([390, 844]), vue = lire({}), A = V.traitAnnonce({ etat: { feuille: COEUR }, vue, scene: null, services: [], camera }), p = versEcran(camera, 52.5, 52.5), datees = [];
  const cede = V.creerBulleCede(), bulle = { id: 'essai' }; assert.equal(cede.avant(A, bulle, datees), bulle); assert.ok(datees.some(b => p.x >= b.x && p.x <= b.x + b.l && p.y >= b.y && p.y <= b.y + b.h), 'sa place est gardée');
  const m = { bulle: { x: p.x - 100, y: p.y - 40, l: 200, h: 80 } }; cede.apres(A, m); assert.equal(m.bulle, null); assert.equal(cede.cede(), true); void d;
  const loin = { bulle: { x: p.x - 100, y: p.y + 60, l: 200, h: 60 } }, autre = V.creerBulleCede(); autre.apres(A, loin); assert.ok(loin.bulle !== null);
});
