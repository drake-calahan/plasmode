// Sprint S1, lot S1-1e (docs/v2/s1/SPEC.md § 4.3, paire E ; décision 154 o.3 à o.5) : la politique à l'écran lit le trait de
// service qu'observer() rend, et rien d'autre ; elle pousse vers une épingle qui avance ; à La lampe, elle reconnaît son Appel
// posé à côté par le doigt et rejoue celui qui s'est usé. Et tout lieu dit où son corps va sans Appel.
// Mutations qui doivent faire échouer un essai : observer() qui rend le compteur avant que l'écran l'écrive ; une Morsure à
// trait ; la vue observée sans champ 50 ; la Poussée vers l'épingle « en attente » ou qui s'use ; la Poussée perdue faute
// d'épingle ; la cible reconnue à la cellule près ; le gisement d'une épingle usée encore « vain » ; son jeton oublié ;
// une épingle atteinte prise pour une usée ; un lieu neuf sans pousseChoisie, ou sans usureMorsure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { observer } from '../src/interface/observer.js';
import * as F from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { creerVueObservee } from '../src/interface/automates/vue-observee.js';
import { politiqueDetour, creerMemoireDetour } from '../src/interface/automates/politique-detour.js';
import { politiqueLampe, creerMemoireLampe } from '../src/interface/automates/politique-lampe.js';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const { OR_ORDRE, OR_DABORD, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE, OR_LARGEUR } = F;
/** Une ligne du champ 50 : ordre, servie, d'abord, tics sans progrès, tics qui restent. */
const ordre = (type, servie, { dabord = 0, sans = 0, reste = 300 - sans } = {}) => {
  const l = new Array(OR_LARGEUR).fill(-1);
  l[OR_ORDRE] = type; l[OR_DABORD] = dabord; l[OR_SERVIE] = servie; l[3] = 0; l[OR_SANS_PROGRES] = sans; l[OR_RESTE] = reste; l[15] = 0;
  return l;
};
const EP = [[60, 40, 1], [62, 40, 2], [64, 40, 1], [66, 40, 5], [68, 40, 2]].map(([x, y, type], k) => ({ numero: k + 1, x, y, type, t0: 100 }));
const LIGNES = [ordre(1, 4, { dabord: 1 }), ordre(2, 0, { sans: 149 }), ordre(1, 0, { sans: 200 }), ordre(5, 0, { sans: 180 }), ordre(2, -1, { reste: -1 })];
const vueDe = o => F.creerLecteur().lire(trameEveil({ tic: 599, epingles: EP, s1: { ordres: LIGNES }, ...o }));

// ---------------------------------------------------------------- ce que l'écran montre

test('S1-1e : observer() rend le trait de service de chaque épingle comme l\'écran l\'écrit — plein ou en attente, « d\'abord », « s\'use dans N » seulement une fois écrit ; rien pour une Morsure qui n\'en est pas là, ni sous « max »', () => {
  for (const ecran of [{}, { j2: true }]) assert.deepEqual(observer(vueDe(), ecran).epingles.map(e => e.service), [
    { etat: 'plein', dabord: true, use: null }, { etat: 'attente', dabord: false, use: null }, { etat: 'attente', dabord: false, use: 100 },
    { etat: null, dabord: false, use: 120 }, null]);
  assert.equal(observer(vueDe({ s1: { ordres: [LIGNES[0], LIGNES[1], LIGNES[2], ordre(5, 0, { sans: 60 })] } })).epingles[3].service, null, 'une Morsure qui mord : aucun trait');
  assert.deepEqual(observer(vueDe({ s1: undefined })).epingles.map(e => e.service), EP.map(() => null), 'une trame sans le champ');
});

test('S1-1e : la vue observée refait le champ 50 de ces seuls traits — le compteur que l\'écran n\'écrit pas encore n\'y est pas', () => {
  const v = creerVueObservee().lire(observer(vueDe(), { j2: true })), O = v.ordres;
  const lue = r => [OR_ORDRE, OR_DABORD, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE].map(c => O[r * OR_LARGEUR + c]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(lue), [[1, 1, 1, 0, -1], [2, 0, 0, 0, -1], [1, 0, 0, 150, 100], [5, 0, -1, 150, 120], [2, 0, -1, 0, -1], [0, 0, 0, 0, -1]]);
});

// ---------------------------------------------------------------- les politiques, sur une petite scène

const W = 60, H = 60, N = W * H;
const disque = (cx, cy, r) => { const l = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) l.push([x, y]); return l; };
const lecteur = F.creerLecteur();
/** La décision d'une politique, sur la trame (observee : false) ou sur ce qu'observer() en montre. */
function decider(politique, memoire, d, observee) {
  const proprio = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) proprio[i] = 255; }
  for (const [x, y] of disque(30, 30, 2)) proprio[y * W + x] = 1;
  const t = lecteur.lire(fabriquerTrame({ W, H, proprio, taches: TACHES, ...d })), vue = observee ? creerVueObservee().lire(observer(t, { j2: true })) : t, sortie = [];
  politique(vue, distancesCorps(vue, new Int32Array(N)), sortie, memoire);
  return sortie.map(c => ({ ...c }));
}
const TACHES = [{ numero: 1, cx: 20, cy: 30, classe: 'moyenne' }, { numero: 3, cx: 30, cy: 52, classe: 'riche' }, { numero: 5, cx: 44, cy: 18, classe: 'petite' }];
const appel = (x, y, typeAppel) => ({ type: 'appeler', x, y, typeAppel });
const REPU = [{ x: 30, y: 30, tresor: [12], repu: 1 }];

test('S1-1e, 154 (o.3) : au Détour, la Poussée ne va qu\'à une épingle qui avance — jamais « en attente », jamais « s\'use dans N » ; aucune ne va : elle attend la première ; sans trait de service, la plus proche de F3, comme avant', () => {
  for (const observee of [false, true]) {
    const E = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
    const jouer = (ordres, tic, m) => decider(politiqueDetour, m, { tic, epingles: E, coeurs: REPU, jetons: { libres: 1 }, ...(ordres ? { s1: { ordres } } : {}) }, observee);
    const neuve = () => { const m = creerMemoireDetour(); decider(politiqueDetour, m, { tic: 0 }, observee); return m; }, pousser = epingle => [{ type: 'pousser', epingle }];
    assert.deepEqual(jouer([ordre(2, 3), ordre(2, 2)], 59, neuve()), pousser(2), 'les deux avancent : la plus proche de F3');
    assert.deepEqual(jouer([ordre(2, 3), ordre(2, 0)], 59, neuve()), pousser(1), 'celle de F3 est en attente');
    assert.deepEqual(jouer([ordre(2, 3), ordre(2, 2, { sans: 200 })], 59, neuve()), pousser(1), 'celle de F3 s\'use');
    const m = neuve();
    assert.deepEqual(jouer([ordre(2, 0), ordre(2, 0)], 59, m), [], 'aucune n\'avance');
    assert.deepEqual(jouer([ordre(2, 0), ordre(2, 1)], 119, m), pousser(2), 'elle part dès qu\'une avance');
    assert.deepEqual(jouer([ordre(2, -1, { reste: -1 }), ordre(2, -1, { reste: -1 })], 59, neuve()), pousser(2), 'service « max »');
    assert.deepEqual(jouer(null, 59, neuve()), pousser(2), 'aucune ligne d\'ordre');
  }
});

const F1 = { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 };
const lampe = (m, d, observee = true) => decider(politiqueLampe, m, { jetons: { libres: 1 }, ...d }, observee);

test('S1-1e, 154 (o.4) : à La lampe, l\'épingle que le doigt a posée à côté de la cible est la sienne : un second Appel ne part pas au même endroit ; à plus de 3 cellules, c\'en est une autre', () => {
  const une = [[2, 1799, 3599, 4199, 0b11, 30, 30, 0, -1, -1, -1, 0]];
  for (const [x, y, sienne] of [[30, 52, true], [28, 50, true], [32, 54, true], [30, 55, true], [30, 48, false], [33, 53, false]]) {
    const m = creerMemoireLampe();
    lampe(m, { tic: 0 }); lampe(m, { tic: 1799, j2: { annonces: une } });
    assert.deepEqual(lampe(m, { tic: 1859, epingles: [{ numero: 4, x, y, type: 2 }], j2: { annonces: une } }), sienne ? [] : [appel(30, 52, 'etendue')], `(${x}, ${y})`);
  }
});

test('S1-1e, 154 (o.4) : à La lampe, une épingle usée n\'est pas une épingle atteinte — son flocon n\'est plus un Appel vain, et son jeton reste dû jusqu\'à ce qu\'un Appel parte ; une épingle atteinte garde les 600 tics de la décision 83 b', () => {
  const autre = { numero: 2, x: 44, y: 18, type: 2 }, sienne = (x, y) => [autre, { numero: 3, x, y, type: 1 }];
  for (const use of [true, false]) for (const observee of [false, true]) {
    const m = creerMemoireLampe(), O = sans => ({ s1: { ordres: [ordre(2, 3), ordre(1, 1, { sans })] } }), G = { gisements: [F1] };
    lampe(m, { tic: 0 }, observee);
    lampe(m, { tic: 59, epingles: [{ numero: 1, x: 20, y: 30, type: 2 }, autre], jetons: { libres: 0 } }, observee);
    assert.deepEqual(lampe(m, { tic: 119, epingles: [autre], ...G }, observee), [appel(20, 31, 'gisement')]);
    lampe(m, { tic: 179, epingles: sienne(21, 30), ...G, jetons: { libres: 0 }, ...O(use ? 280 : 0) }, observee);
    assert.deepEqual(lampe(m, { tic: 239, epingles: [autre], ...G }, observee), use ? [appel(20, 31, 'gisement')] : [], use ? 'usée : F1 rappelé' : 'atteinte : vain 600 tics');
  }
  // rien à appeler quand elle s'use : le jeton n'est pas perdu, le premier gisement vu l'a
  const m = creerMemoireLampe(), une = { s1: { ordres: [ordre(2, 3), ordre(1, 1, { sans: 280 })] } };
  lampe(m, { tic: 0 }); lampe(m, { tic: 59, epingles: sienne(20, 31), jetons: { libres: 0 }, ...une });
  assert.deepEqual(lampe(m, { tic: 119, epingles: [autre] }), []); assert.deepEqual(lampe(m, { tic: 179, epingles: [autre] }), []);
  assert.deepEqual(lampe(m, { tic: 239, epingles: [autre], gisements: [F1] }), [appel(20, 31, 'gisement')]);
  assert.deepEqual(lampe(m, { tic: 299, epingles: [autre], gisements: [{ numero: 7, x: 40, y: 40, reste: 900 }] }), [appel(40, 40, 'gisement')], 'cet Appel, atteint entre deux décisions, rend le sien');
  assert.deepEqual(lampe(m, { tic: 359, epingles: [autre, { numero: 9, x: 40, y: 40, type: 1 }], gisements: [{ numero: 8, x: 50, y: 20, reste: 900 }] }), [], 'le jeton dû n\'a servi qu\'une fois');
});

test('S1-1e, 154 (o.4) : à La lampe, une épingle qui s\'usait et que la politique lève elle-même (étape 3, une lampe annoncée) ne laisse aucun jeton dû', () => {
  const une = [[2, 1799, 3599, 4199, 0b11, 30, 30, 0, -1, -1, -1, 0]], riche = { numero: 5, x: 30, y: 52, type: 2 }, loin = { gisements: [{ numero: 8, x: 12, y: 20, reste: 900 }] };
  for (const sans of [280, 0]) {
    const m = creerMemoireLampe();
    lampe(m, { tic: 0 });
    lampe(m, { tic: 1739, epingles: [{ numero: 4, x: 34, y: 34, type: 1 }], s1: { ordres: [ordre(1, 1, { sans })] } });
    const l = lampe(m, { tic: 1799, epingles: [{ numero: 4, x: 34, y: 34, type: 1 }], s1: { ordres: [ordre(1, 1, { sans })] }, j2: { annonces: une } });
    assert.ok(l.some(c => c.type === 'rappeler' && c.epingle === 4), JSON.stringify(l));
    assert.deepEqual(lampe(m, { tic: 1859, epingles: [riche], ...loin, j2: { annonces: une } }), [], `${sans} tics sans progrès avant d'être levée`);
  }
});

test('S1-1e, 154 (o.4) : La lampe jouée à l\'écran, graine 7, est gagnée (plusDeCoeur au tic 4 795 avant : trois jetons sur le même point, F1 jamais rappelé)', () => {
  const r = partieEcranJ2('lampe', 7);
  assert.equal(r.gagne, true, JSON.stringify(r.issue));
});

// ---------------------------------------------------------------- 154 (o.5) : les données que tout lieu dit

/** Ce que le lieu `d` ne dit pas, des données de « le corps n'obéit qu'au joueur » (décisions 154 a et e). */
function manques(d) {
  const l = [], ouverte = n => [...d.notions ?? [], ...d.aides ?? []].includes(n);
  if (!Object.hasOwn(d, 'pousseChoisie')) l.push('pousseChoisie');
  // l'usure ne se lit que sous le service « relatif » (charger.js) : là où la Morsure et l'usure des Appels sont ouvertes
  if (ouverte('morsure') && d.service === 'relatif' && !Object.hasOwn(d, 'usureMorsure')) l.push('usureMorsure');
  return l;
}
test('S1-1e, 154 (o.5) : tout lieu de src/logique/lieux/ déclare pousseChoisie, et usureMorsure là où la Morsure s\'ouvre sous l\'usure : un lieu neuf ne peut pas l\'oublier', () => {
  const dossier = new URL('../src/logique/lieux/', import.meta.url), vus = [];
  for (const f of readdirSync(dossier, { recursive: true }).filter(n => n.endsWith('.json')).sort()) {
    const d = JSON.parse(readFileSync(new URL(f, dossier), 'utf8'));
    if (f === 'notions.json') continue;   // la table des notions : pas un lieu
    vus.push(f); assert.deepEqual(manques(d), [], f);
  }
  for (const nom of ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']) assert.ok(vus.includes(`${nom}.json`), nom);
  // l'essai voit l'oubli
  const { pousseChoisie, usureMorsure, ...sans } = JSON.parse(readFileSync(new URL('contact.json', dossier), 'utf8'));
  assert.deepEqual(manques(sans), ['pousseChoisie', 'usureMorsure']);
  assert.deepEqual(manques({ ...sans, pousseChoisie: 0, notions: ['appel'], aides: [] }), []);
});
