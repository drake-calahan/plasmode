// Tâche S1-2c2 (décision 164 h du cahier du J3, § 0.46, et les défauts vus par docs/v2/s1/lot-s1-2c1b.md § 5) : ce que l'écran montre des
// ordres sans se marcher dessus. Relevé avant : « 3 S » d'une Poussée écrit sur « d'abord », à la même épingle ; « 2 » et « 2 · d'abord »
// côte à côte pendant « Remplacer quelle épingle ? » ; « 3 · en attente » posé sur un flocon ; « Ton cœur ne reçoit rien » collé sous
// « Rompu ici » ; la bulle de première rencontre qui prend le toucher donné à la carte et couvre les puces de la feuille ou la Route ;
// au portrait, le texte fixe de l'objectif, sans sa barre ; aucun moyen de couper les raccourcis d'une lettre (WCAG 2.1.4).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c2.mjs.
import { BULLES_TEXTES } from '../src/interface/textes/acte1.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerDocument, role, chercher, visible } from './aides/dom.mjs';
import { creerHud, disposition, modeleHud, placeBulle, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerRencontres, BULLES } from '../src/interface/rencontres.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { echelleEcran } from '../src/interface/echelle.js';
import { casesBarre } from '../src/interface/ordres.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { doigt, pageDe, vueDe } from './aides/viser-163.mjs';
import { banc, resume, CORPS, AZUR, JALONS, TOUT } from './aides/ordres-s2c1.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]];
const net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const recouvre = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/** Une ligne du champ 50 : le type de l'épingle, d'abord, cellules servies, jalon courant et nombre de jalons, leurs places, sans progrès, reste avant l'usure. */
const ordre = ({ o = 1, dabord = 0, servie = 3, sans = 0, courant = 0, jalons = [], reste = -1 } = {}) => {
  const xy = [0, 1, 2, 3].flatMap(k => jalons[k] ?? [-1, -1]);
  return [o, dabord, servie, 0, sans, courant, jalons.length, ...xy, 1, reste];
};
const EPINGLES = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 9, x: 30, y: 84, t0: 200 }];
/** Le banc de la barre, vu à la page entière (les deux toiles) à cette taille ; `plus` s'ajoute à la trame. */
function page(taille, plus = {}, etat = {}) {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), ...plus.j2 };
  const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: EPINGLES, jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }], gisements: [], taches: [], tic: 300, ...plus, j2 }));
  const b = doigt(vue, { camera: { cx: 52, cy: 52, rayon: 50 }, taille });
  return { vue, b, ...pageDe(vue, b.camera, { etat }) };
}
/** Tout ce que les deux toiles écrivent de mots posés : ceux du ressenti et ceux du J2, en boîtes centrées. */
const motsPoses = p => [...p.scene.ressenti.etiquettes, ...p.mots.filter(m => m.l > 0)];

// (Refondu à la décision 182 (c) du J3 : l'épingle dit ce que la Poussée a fait de son chemin, « 1 cellule sur 15 », champ 56 ; formes d'avant : le reste à verser, « 3 S » et « 20 S »)
const chemin = (n, faites) => ({ cheminsPoussee: [[3, n, faites, 750, 750 * faites, 340]] });
test('164 (h) : « 1 cellule sur 15 » d\'une Poussée ne s\'écrit plus sur « d\'abord », à la même épingle, aux trois tailles', () => {
  for (const taille of TAILLES) for (const [n, faites, mot] of [[15, 1, '1 cellule sur 15'], [15, 12, '12 cellules sur 15']]) {
    const p = page(taille, { s1: { ordres: [ordre({ dabord: 1 }), ordre({ servie: 0 })], ...chemin(n, faites) }, j2: { poussees: [[1, 0, 3, 5, 340]] } }), ou = taille.join(' × ');
    const pousse = p.mots.find(m => net(m.texte) === mot); assert.ok(pousse, `${ou} : ce que la Poussée a fait est écrit`);
    const dit = p.scene.ressenti.etiquettes.filter(e => e.genre === 'service');
    assert.ok(dit.some(e => /d.abord/.test(e.texte)), `${ou} : « d'abord » se dit encore, à côté : ${JSON.stringify(dit.map(e => e.texte))}`);
    for (const e of p.scene.ressenti.etiquettes) assert.ok(!recouvre(e, pousse), `${ou} : « ${e.texte} » (${e.x}, ${e.y}) sur « ${pousse.texte} » (${pousse.x}, ${pousse.y})`);
  }
});

test('164 (h) : la Poussée d\'une Route s\'écrit au-dessus du rang de son jalon, pas dessus', () => {
  for (const taille of TAILLES) {
    const e = echelleEcran(...taille), p = page(taille, { epingles: [{ numero: 3, x: JALONS[0][0], y: JALONS[0][1], t0: 100, type: 4 }], s1: { ordres: [ordre({ o: 4, courant: 1, jalons: JALONS.slice(0, 2) })], ...chemin(15, 2) }, j2: { poussees: [[1, 0, 3, 20, 340]] } });
    const m = p.mots.find(q => net(q.texte) === '2 cellules sur 15'), q = versEcran(p.b.camera, JALONS[0][0] + 0.5, JALONS[0][1] + 0.5);
    assert.ok(m, taille.join(' × ')); assert.ok(m.y + m.h / 2 <= q.y - (21 + 11) * e + 1, `${taille.join(' × ')} : bas du mot ${m.y + m.h / 2}, sommet de la goutte ${q.y - 32 * e}`);
  }
});

test('S1-2c1b § 5 : pendant « Remplacer quelle épingle ? », chaque épingle dit son numéro une fois ; la question fermée, il revient au mot de service', () => {
  for (const taille of TAILLES) {
    const plus = { s1: { ordres: [ordre({ dabord: 1 }), ordre({ servie: 0 })] }, jetons: { libres: 0 } };
    const dite = p => p.scene.ressenti.etiquettes.filter(e => e.genre === 'service').map(e => e.texte).sort();
    assert.deepEqual(dite(page(taille, plus)), ['1 · d\'abord', '2 · en attente'], taille.join(' × '));
    const p = page(taille, plus, { question: { x: 50, y: 60, typeAppel: 'etendue' } });
    assert.deepEqual(p.scene.marques.map(m => m.texte).sort(), ['1', '2'], 'les numéros de la question');
    assert.deepEqual(dite(p), ['d\'abord', 'en attente'], `${taille.join(' × ')} : le numéro n'est plus dit deux fois`);
  }
});

test('S1-2c1b § 5 : « en attente » ne se pose pas sur un flocon quand une autre place est libre', () => {
  // un flocon au-dessus de l'épingle, là où le mot se pose d'abord ; puis rien : le mot reste au-dessus d'elle
  const c = { largeurEcran: 800, hauteurEcran: 600, echelle: 6 }, P = (x, y) => ({ x, y });
  const m = { services: [{ numero: 3, rang: 1, x0: 200, y0: 300, x1: 400, y1: 300, etat: 'attente', dabord: false, texte: 'en attente', use: null, route: false }], ruptures: [], ondes: [], usees: [], sites: [], coeurs: [], tombes: [], sauts: [], trous: [], parees: [] };
  const mesurer = t => 7 * t.length, pose = evites => placerRessenti(m, c, P, { mesurer, evites }).etiquettes[0];
  const epingle = { x: 400, y: 290, l: 18, h: 24 }, libre = pose([epingle]);
  assert.ok(libre.y < 300 && libre.x === 400, 'sa place : au-dessus de sa tête');
  const flocon = { x: 400, y: 262, l: 40, h: 40 }, ecarte = pose([epingle, flocon]);
  assert.ok(ecarte && !recouvre(ecarte, flocon), JSON.stringify(ecarte));
  // le flocon que son épingle désigne ne la chasse pas : le mot reste au-dessus d'elle
  assert.deepEqual(pose([epingle, { x: 400, y: 300, l: 44, h: 44 }]), libre);
  // cerné de flocons, il se dit quand même : aucune place ne valait mieux
  assert.ok(pose([epingle, { x: 400, y: 200, l: 700, h: 180 }, { x: 400, y: 400, l: 700, h: 180 }, { x: 250, y: 300, l: 260, h: 40 }, { x: 550, y: 300, l: 260, h: 40 }]));
});

test('S1-2c1b § 5 : « Ton cœur ne reçoit rien » ne se colle plus à « Rompu ici » : l\'un passe, l\'autre se pose à côté ou attend', () => {
  const c = { largeurEcran: 800, hauteurEcran: 600, echelle: 6 }, P = (x, y) => ({ x, y }), mesurer = t => 7 * t.length;
  const m = (dx, dy) => ({ services: [], ondes: [], usees: [], sites: [], tombes: [], sauts: [], trous: [], parees: [], ruptures: [{ x: 400 + dx, y: 300 + dy, texte: 'Rompu ici', t0: 0 }], coeurs: [{ x: 400, y: 300, texte: 'Ton cœur ne reçoit rien' }] });
  let deux = 0;
  for (let dx = -60; dx <= 60; dx += 12) for (let dy = -60; dy <= 60; dy += 6) {
    const E = placerRessenti(m(dx, dy), c, P, { mesurer }).etiquettes, r = E.find(e => e.genre === 'rupture'), f = E.find(e => e.genre === 'faim');
    assert.ok(r, 'la rupture se dit toujours');
    if (f === undefined) continue;
    deux++;
    const cote = Math.abs(r.x - f.x) >= (r.l + f.l) / 2, ecart = Math.abs(r.y - f.y) - (r.h + f.h) / 2;
    assert.ok(cote || ecart >= 6, `rupture à (${dx}, ${dy}) : ${ecart} px entre les deux`);
  }
  assert.ok(deux > 100, `le cœur se dit encore : ${deux} sur 231`);
});

/** La feuille CSS : ce que vaut `propriete` au dernier bloc dont le sélecteur est exactement `selecteur`. */
const css = (selecteur, propriete) => { let v = null; for (const m of STYLE.matchAll(/([^{}]+)\{([^}]*)\}/g)) if (m[1].replace(/\/\*[^]*?\*\//g, '').trim() === selecteur) { const d = new RegExp(`(?:^|;)\\s*${propriete}:\\s*([^;]+)`).exec(m[2]); if (d) v = d[1].trim(); } return v; };

test('164 (h) : une bulle de première rencontre ne prend le doigt que sur sa croix, qui offre 44 px ; toucher son texte touche la carte', () => {
  assert.equal(css('.hud .bulle', 'pointer-events'), 'none'); assert.equal(css('.hud .bulle .fermer', 'pointer-events'), 'auto');
  for (const cote of ['min-width', 'min-height']) assert.ok(Number(/(\d+)px/.exec(css('.hud .bulle .fermer', cote))[1]) >= 44, `${cote} : ${css('.hud .bulle .fermer', cote)}`);
  const document = creerDocument(); let fermee = 0;
  creerHud({ document, racine: document.body, controle: { bouton: () => true }, fermerBulle: () => { fermee++; } });
  const b = role(document.body, 'bulle'), croix = chercher(b, e => e.tagName === 'BUTTON' && e.getAttribute('data-nom') === 'fermer')[0];
  for (const f of b.ecouteurs.get('click') ?? []) f({ target: role(b, 'bulle-texte') });
  assert.equal(fermee, 0, 'le texte ne la ferme pas : il laisse passer le toucher');
  croix.ecouteurs.get('click')[0]({}); assert.equal(fermee, 1);
  assert.equal(croix.getAttribute('aria-label') ?? '', 'Fermer', 'la croix a un nom');
});

const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;
const BULLE = (x, y) => ({ id: 'pont', titre: 'Première fois', texte: BULLES_TEXTES.pont.texte(), ancre: { genre: 'monde', x, y } });

// (décision 186 f : au portrait aussi, une première rencontre se montre ; forme d'avant : « au portrait, aucune bulle (disposition sans u1) », et la règle n'y était pas lue)
test('164 (h) : la bulle de première rencontre évite les puces de la feuille ouverte, tant qu\'il y en a', () => {
  for (const taille of TAILLES) {
    const b = banc({ largeur: taille[0], hauteur: taille[1] }), d = disposition(...taille, { j2: true, u1: true, barre: casesBarre(TOUT) }), P = d.places.puces;
    const cible = { x: b.vue.W / 2, y: b.vue.H / 2 };
    let presDesPuces = 0;
    for (let y = 20; y < 104; y += 4) for (const x of [20, 40, 52, 66, 80]) {
      const q = versEcran(b.camera, x, y); if (Math.abs(q.y - P.y) > 260) continue;
      presDesPuces++;
      const feuille = { genre: 'structure', numero: 7, t: 1, puces: [{ genre: 'epingle', numero: 3 }, { genre: 'coeur', numero: 0 }] };
      const m = modeleHud({ vue: b.vue, etat: { ...b.etat(), feuille }, camera: b.camera, disposition: d, bulle: BULLE(x, y) });
      assert.ok(m.puces.length > 0, 'les puces sont montrées'); assert.ok(m.bulle !== null, `${taille.join(' × ')} : la bulle se montre`);
      assert.ok(!coupe(m.bulle, P), `${taille.join(' × ')}, (${x}, ${y}) : ${JSON.stringify([m.bulle.x, m.bulle.y, m.bulle.l, m.bulle.h])} sur les puces ${JSON.stringify(P)}`);
    }
    assert.ok(presDesPuces > 5, `${taille.join(' × ')} : ${presDesPuces} places près des puces, ${JSON.stringify(cible)}`);
  }
});

test('164 (h) : la bulle de première rencontre laisse lire la Route entre ses jalons', () => {
  let pire = 0, somme = 0, n = 0;
  for (const taille of TAILLES) {
    const b = banc({ largeur: taille[0], hauteur: taille[1] }), d = disposition(...taille, { j2: true, u1: true, barre: casesBarre(TOUT) }), J = JALONS.slice(0, 3);
    b.trame({ epingles: [{ numero: 3, x: J[0][0], y: J[0][1], t0: 100, type: 4 }], s1: { ordres: [ordre({ o: 4, courant: 1, jalons: J })] } });
    for (const [x, y] of [J[0], [76, 32], J[1], [70, 20], [66, 17]]) {
      const B = placeBulle(d, b.camera, BULLE(x, y), undefined, b.vue); let sous = 0, total = 0;
      for (let k = 0; k + 1 < J.length; k++) for (let q = 0; q <= 40; q++) {
        const p = versEcran(b.camera, J[k][0] + 0.5 + (J[k + 1][0] - J[k][0]) * q / 40, J[k][1] + 0.5 + (J[k + 1][1] - J[k][1]) * q / 40); total++;
        if (p.x > B.x && p.x < B.x + B.l && p.y > B.y && p.y < B.y + B.h) sous++;
      }
      pire = Math.max(pire, sous / total); somme += sous / total; n++;
    }
  }
  assert.ok(pire === 0, `au pire ${Math.round(100 * pire)} % du chemin sous la bulle, ${Math.round(100 * somme / n)} % en moyenne sur ${n} places`);
});

test('164 (h) : la bulle d\'une Route dit « Ta Route : ton corps gagne ce jalon, puis le suivant » ; celle d\'un Appel garde son texte', () => {
  const dire = (epingles, s1) => {
    const R = creerRencontres({ lieu: 'contact', notions: TOUT, vues: ((1 << BULLES.length) - 1) & ~(1 << BULLES.indexOf('epingle')) }), b = banc(); b.trame({ epingles, s1 });
    R.trame(b.vue, 0, {}); return R.bulle()?.texte ?? null;
  };
  const route = dire([{ numero: 3, x: JALONS[0][0], y: JALONS[0][1], t0: 100, type: 4 }], { ordres: [ordre({ o: 4, courant: 1, jalons: JALONS.slice(0, 3) })] });
  assert.equal(route, 'Ta Route : ton corps gagne ce jalon, puis le suivant.'); conforme(route);
  assert.equal(dire([EPINGLES[0]]), 'Ton Appel : ton corps pousse vers cette épingle.');
});

const A = 0b0010, B = 0b0100;
/** L'écran de Premier contact en portrait après ces trames `[tic, [reste, flocons, faim, cœur], compte, siège]` : le modèle et son DOM. */
function portrait(trames, [L, H] = [390, 844]) {
  const s = creerSuiviAzur(), document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle });
  creerEcranJ2({ document, hud: hud.racine, controle });
  const d = hud.disposer(L, H, { j2: true, u1: true });
  let m = null;
  for (const [tic, [reste, flocons, faim = 0, coeur = 0], compte = 0, siege = 0] of trames) {
    const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 2 }, tic, objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, s1: { vivres: [74, 70, reste, flocons, faim, coeur] }, j2: { ...codeAzur(CORPS.length, AZUR.length), voies: [compte, 6, 47, siege] } }));
    suivreAzur(v, s);
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur: s }); hud.image(m);
  }
  const o = role(document.body, 'objectif'), barre = role(o, 'objectif-barre');
  const lignes = chercher(o, e => e.className === 'ligne' && visible(e)).map(e => net(e.textContent)).filter(t => t !== '');
  return { d, lignes, barre: barre && visible(barre) ? barre.children[0].style.width : null, alerte: o.getAttribute('data-alerte') };
}
test('164 (h) : au portrait, la barre porte la condition vivante de l\'objectif et sa jauge, à la place du texte fixe', () => {
  // (refondu, décision 246 : tant qu'un flocon la nourrit, une seule phrase, la même qu'au panneau. Formes d'avant : « Le cœur d'Azur mange : encore 390 S » ; « Azur a faim : plus que 39 S »)
  // (refondu, décision 253 d : l'état d'Azur, plus son sucre ; la barre montre les secondes tenues sur 6. Formes d'avant : « Son cœur mange : encore 390 S », 20 % ; « … : encore 39 S », 74 % ; « Son cœur a un flocon de plus : encore 835 S » ;
  // et 87 % à deux secondes, 90 % à trois)
  const cas = [
    // (refondu, décision 260 d : en vue, la barre dit aussi que rien ne le presse. Forme d'avant : « Le cœur d'Azur mange sur un seul flocon »)
    [[[300, [520, A]], [310, [390, A]]], 'Azur a un flocon, rien ne presse son cœur', '0%', '0'],
    // (T2b-16, décision 244 : pour qui ? Forme d'avant : « Un flocon de plus : encore 835 S »)
    [[[300, [330, A]], [310, [835, A | B]]], 'Azur a un flocon de plus : 2 en tout', '0%', '1'],
    [[[300, [520, A]], [310, [39, A, 1]]], 'Azur a un flocon, rien ne presse son cœur', '0%', '0'],
    [[[300, [520, A]], [310, [0, 0, 1], 2, F.VO_ASSIEGEE]], 'Le cœur d\'Azur ne mange plus : 2 s sur 6', '33%', '0'],
    [[[300, [520, A]], [310, [400, A], 3]], 'Le cœur d\'Azur est pressé : 3 s sur 6', '50%', '0'],
  ];
  for (const taille of [[390, 844], [369, 905]]) for (const [trames, texte, barre, alerte] of cas) {
    const p = portrait(trames, taille);
    assert.equal(p.d.panneaux ? 'panneaux' : 'portrait', 'portrait');
    assert.deepEqual(p.lignes, [texte, '9:29'], taille.join(' × ')); assert.equal(p.barre, barre, texte); assert.equal(p.alerte, alerte, texte); conforme(texte);
    // (T2b-16, mesuré à la vraie page, 390 et 369 de large : 45 signes y tiennent sur deux lignes de 164 px, la barre garde ses 45 px de haut. Forme d'avant : 40)
    assert.ok(texte.length <= 45, `deux lignes au plus (§ 5.1) : ${texte.length} caractères`);
  }
  // sans les vivres (un lieu d'avant la donnée), le texte de l'objectif reste
  assert.deepEqual(portrait([[300, [-1, 0, 0, -1]]]).lignes[0], 'Azur : sans flocon ou cœur pressé, 6 s');
  assert.equal(portrait([[300, [-1, 0, 0, -1]]]).barre, null);
});

test('164 (h), WCAG 2.1.4 : les raccourcis d\'une lettre se coupent ; coupés, aucune lettre ne donne d\'ordre et le clavier donne encore les siens', () => {
  const b = banc();
  assert.equal(b.ctl.raccourcis(), true, 'actifs au départ');
  b.touche('KeyT'); assert.equal(resume(b), 'tenir'); b.touche('Escape');
  b.ctl.raccourcis(false); assert.equal(b.ctl.raccourcis(), false);
  for (const code of ['KeyT', 'KeyJ', 'KeyF', 'KeyL', 'KeyC', 'KeyV', 'KeyB', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Digit1', 'Digit2', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract']) {
    const avant = JSON.stringify([resume(b), b.etat().croix, b.etat().lentille, b.soumis.length]);
    assert.equal(b.touche(code), false, `${code} reste au navigateur`); assert.equal(JSON.stringify([resume(b), b.etat().croix, b.etat().lentille, b.soumis.length]), avant, code);
  }
  assert.equal(b.etat().clavier, false, 'les cases ne montrent pas une lettre morte');
  // le clavier sans lettres : Maj et une flèche posent la croix, la case se presse, Entrée donne l'ordre
  assert.equal(b.touche('Shift+ArrowRight'), true); assert.deepEqual(b.etat().croix, { x: 52, y: 52 }, 'la croix, sur le cœur');
  b.ordre('tenir'); assert.equal(resume(b), 'tenir');
  for (let k = 0; k < 8; k++) b.touche('ArrowRight');
  b.touche('Enter'); assert.equal(b.soumis.length, 1, 'Entrée donne l\'ordre'); assert.equal(b.soumis[0].ordre, 'tenir');
  assert.equal(b.touche('Tab'), false, 'Tab va aux boutons : les cases n\'ont plus de lettre'); assert.equal(b.touche('Space'), true, 'Espace n\'est pas une lettre');
  b.ctl.raccourcis(true); b.touche('KeyJ'); assert.equal(resume(b), 'route 0');
});

test('164 (h), WCAG 2.1.4 : la page des gestes porte ce choix, gardé d\'une partie à l\'autre ; la lettre d\'une case ne s\'annonce plus', async () => {
  const { creerRaccourcis, CLE_RACCOURCIS } = await import('../src/interface/raccourcis.js');
  const table = new Map(), memoire = { lire: c => table.get(c) ?? null, ecrire: (c, v) => { table.set(c, v); } };
  const document = creerDocument(), b = banc(), R = creerRaccourcis({ controle: b.ctl, memoire }), hud = creerHud({ document, racine: document.body, controle: b.ctl });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle: b.ctl, actions: { raccourcis: R } }), d = { j2: true, u1: true, barre: casesBarre(TOUT) };
  hud.disposer(823, 707, d); ecran.disposer(823, 707, d);
  const caseTenir = () => chercher(document.body, e => e.getAttribute('data-ordre') === 'tenir')[0];
  const image = () => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, d) }); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); };
  image(); assert.equal(caseTenir().getAttribute('aria-keyshortcuts'), 'T'); assert.equal(caseTenir().tabIndex, -1);
  ecran.aide(() => {}, TOUT);
  const choix = chercher(document.body, e => e.tagName === 'BUTTON' && e.getAttribute('data-nom') === 'raccourcis')[0]; assert.ok(choix, 'le bouton des raccourcis');
  assert.equal(net(choix.textContent), 'Raccourcis d\'une lettre : actifs'); conforme(choix.textContent);
  choix.ecouteurs.get('click')[0]({});
  assert.equal(net(choix.textContent), 'Raccourcis d\'une lettre : coupés'); conforme(choix.textContent); assert.equal(b.ctl.raccourcis(), false); assert.equal(table.get(CLE_RACCOURCIS), 'coupes');
  const dit = role(document.body, 'raccourcis-dit'); assert.ok(dit && dit.textContent.length > 0, 'il dit comment faire sans'); conforme(dit.textContent);
  image(); assert.equal(caseTenir().getAttribute('aria-keyshortcuts') ?? '', ''); assert.equal(caseTenir().tabIndex, 0, 'la case se prend par Tab');
  // la séance suivante le relit
  const c = banc(); creerRaccourcis({ controle: c.ctl, memoire }); assert.equal(c.ctl.raccourcis(), false);
  choix.ecouteurs.get('click')[0]({}); assert.equal(table.get(CLE_RACCOURCIS), 'actifs'); image(); assert.equal(caseTenir().getAttribute('aria-keyshortcuts'), 'T');
  // un stockage refusé : actifs, sans erreur
  const e = banc(); creerRaccourcis({ controle: e.ctl, memoire: { lire: () => { throw new Error('refusé'); }, ecrire: () => { throw new Error('refusé'); } } }).changer(false); assert.equal(e.ctl.raccourcis(), false);
});
