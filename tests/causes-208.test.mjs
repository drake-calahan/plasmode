// Décision 208 du J3 (cahier, § 0.90), lot T2b-4 : « bloqué sans explication » est une plainte du joueur, et un bras arrêté sur sept ne disait pas par quoi. Trois cas : un bras que rien ne
// sert encore, un bras servi qui n'avance plus et dont le compte court, un bras arrivé sur son flocon par une part coupée qui vit seule. La souris, le doigt et la feuille en disent
// la cause ; la carte garde ses délais (190 a : une goutte après dix secondes, dix-huit si une pointe est servie). La vérité est lue dans le monde, par un autre code que l'écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { feuilleDe, modeleHud, disposition } from '../src/interface/hud.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { journalDePlan } from '../tools/sondes/arret-183.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, cameraDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { ...APPEL, numero: 5, x: 52, y: 80 }, CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];
const ENCLOS = [...segment(77, 49, 83, 49), ...segment(77, 55, 83, 55), ...segment(77, 50, 77, 54), ...segment(83, 50, 83, 54)], BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, 2]);
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, sans = 0, seuil = 1, reste = 300 - sans } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = seuil; l[F.OR_RESTE] = reste; return l; };
function lire({ corps = CORPS, etrangers = [], murs = [], ordres = [ordre()], epingles = [APPEL], tic = 300, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres }, j2: codeAzur(corps.length, etrangers.length), ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); for (const [x, y] of murs) v.proprio[y * W + x] = 255; return v;
}
const FEUILLE = { notions: ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'], actes: [] };
/** Ce que l'épingle dit à la souris, les noms de ses signes, et le « pourquoi » de sa feuille. */
const dire = (o, numero = 3) => { const v = lire(o), q = pageDe(v), e = [APPEL, AUTRE, ...(o?.epingles ?? [])].find(a => a.numero === numero); return { vue: v, q, souris: net(q.au(e.x, e.y)), signes: q.signes.pose.filter(s => s.genre === 'bras').map(s => s.nom), feuille: feuilleDe(v, { genre: 'epingle', numero }, { ...FEUILLE, arrets: q.modele.arrets, causes: q.modele.causes }).pourquoi.map(net) }; };

const RIEN = 'Rien n\'y pousse pour l\'instant : aucune pointe de ce bras n\'a assez de sucre.', SUCRE = 'Il attend du sucre. Peu de sucre arrive au bout de ce bras. Garde moins d\'Appels à la fois, ou prends un flocon plus près.';
const SEULE = 'Cette part de ton corps est coupée et vit seule : elle ne tient pas ce flocon pour toi. Touche-la pour la recoudre.';

test('208 : un bras que rien ne sert dit pourquoi dès la première seconde, à la souris et dans sa feuille ; la carte n\'a pas encore de signe', () => {
  const d = dire(); assert.equal(d.souris, RIEN); assert.deepEqual(d.signes, []); assert.equal(d.feuille[0], RIEN); conforme(RIEN);
  assert.ok(!d.feuille.some(t => /Rien ne pousse encore vers cette épingle/.test(t)), 'une chose se dit une fois');
  assert.equal(dire({ ordres: [ordre({ o: 1, tenues: 3, seuil: 8 })] }).souris, `3 cellules sur 8. ${RIEN}`);
  assert.equal(dire({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre()] }).souris, `Épingle 1. ${RIEN}`);
});
test('208 : ce qui l\'arrête n\'est pas toujours le sucre : un mur, Azur, une autre épingle d\'abord ; il le dit sans attendre', () => {
  assert.equal(dire({ murs: ENCLOS }).souris, 'Un mur l\'arrête. Appelle au coin du mur, puis derrière.'); assert.equal(dire({ etrangers: BARRE }).souris, 'Azur lui barre le passage. Mords-la ou coupe-la ici.');
  const deux = dire({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre({ dabord: 1, servie: 40 })] }); assert.equal(deux.souris, 'Épingle 1. L\'épingle 2 passe d\'abord. Retire-lui [D\'abord], ou attends qu\'elle arrive.');
  assert.equal(deux.feuille.filter(t => /passe d'abord/.test(t)).length, 1, deux.feuille.join(' | '));
  for (const o of [{ murs: ENCLOS }, { etrangers: BARRE }]) assert.deepEqual(dire(o).signes, [], 'cinq secondes avant un signe (183)');
});
test('208, 193 c : un bras servi dont le compte court dit ce qui l\'arrête, de quinze à dix-huit secondes aussi ; son signe est une goutte, puisqu\'il attend du sucre', () => {
  for (const sans of [150, 165, 179]) { const d = dire({ ordres: [ordre({ servie: 6, sans })] }), s = Math.floor((300 - sans) / 10); assert.equal(d.souris, `${SUCRE} Ton Appel s'éteint dans ${s} s.`); assert.deepEqual(d.signes, ['goutte'], `${sans}`); assert.equal(d.feuille[0], SUCRE); }
  assert.deepEqual(dire({ ordres: [ordre({ servie: 6, sans: 149 })] }).signes, []); assert.equal(dire({ ordres: [ordre({ servie: 6, sans: 149 })] }).souris, '', 'servi, sans compte : il avance lentement (190 a)');
});
test('208 : un flocon touché par une part coupée qui vit de son second cœur : elle ne le tient pas, et l\'écran le dit', () => {
  const part = segment(72, 52, 80, 52), P = { ...APPEL, type: F.TYPES_EPINGLE.gisement }, coeurs = [{ x: 52, y: 52 }, { x: 74, y: 52, provisoire: true }], corps = [...CORPS, ...part], ordres = [ordre({ o: 1, servie: 6, sans: 150, seuil: 8 })];
  const d = dire({ corps, coeurs, epingles: [P], ordres }); assert.equal(d.souris, `${SEULE} Ton Appel s'éteint dans 15 s.`); assert.equal(d.feuille[0], SEULE); conforme(SEULE);
  assert.equal(dire({ corps, coeurs, epingles: [P], ordres: [ordre({ o: 1, seuil: 8 })] }).souris, SEULE, 'dès qu\'elle y est, avant même que son compte coure');
  // la même, recousue : elle tient, et rien ne l'arrête
  assert.doesNotMatch(dire({ corps: [...corps, ...segment(67, 52, 71, 52)], coeurs, epingles: [P], ordres }).souris, /vit seule/);
});
test('208 : la page donne au panneau les causes que le ressenti a lues', () => {
  const v = lire(), r = creerRessenti(); r.trame(v);
  const L = modeleHud({ vue: v, etat: { feuille: { genre: 'epingle', numero: 3 } }, camera: cameraDe(v), disposition: disposition(1400, 966, { u1: true, j2: true }), notions: FEUILLE.notions, arrets: r.modele.arrets, causes: r.modele.causes }).feuille.pourquoi.map(net);
  assert.equal(L[0], RIEN);
});
test('208, contre le monde (Premier contact, graines 1 et 3) : aucun bras arrêté sans cause, et « aucune pointe n\'a assez de sucre » est vrai à chaque fois', async () => {
  let dits = 0, arretes = 0;
  for (const graine of [1, 3]) {
    const P = creerPartie(lireLieu('contact'), { graine, journal: await journalDePlan('attendre3', graine) }), m = mondeDe(P), lecteur = F.creerLecteur(), R = creerRessenti();
    while (m.tic < 950 && avancerPartie(P, 1) !== 0) {
      const t = prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer), O = m.organismes[1]; R.trame(v);
      if (v.tic % 5 === 0) for (const q of R.modele.services) {
        if (q.type === F.TYPE_MORSURE || R.modele.arrets.some(a => a.numero === q.numero) || (q.dans === null && q.etat !== 'attente')) continue;
        const c = R.modele.causes.find(a => a.numero === q.numero); arretes++; assert.ok(c, `graine ${graine}, tic ${v.tic}, épingle ${q.numero}`);
        if (c.cause !== 'sucre' || q.etat !== 'attente') continue; dits++;
        let r = 0; while (v.epingles[r * F.EP_LARGEUR + F.EP_NUMERO] !== q.numero) r++;
        // les pointes qui vont à cette épingle (transport.js) : une au moins, au-dessus de 0,25 de sucre, serait servie
        for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.front[i] === 1 && m.dirige[i] !== 0 && O.epingleDe[i + m.voisin[m.bdir[i]]] === r + 1) assert.ok(m.phi[i] <= 0.25, `graine ${graine}, tic ${v.tic}, épingle ${q.numero} : une pointe a ${m.phi[i].toFixed(2)} de sucre`);
      }
      rendreTrame(P, t.buffer);
    }
  }
  assert.ok(dits >= 40, `${dits} fois`); assert.ok(arretes > dits, `${arretes}`);
});
