// Décision 155 (c) du J3 (défaut D2 du joueur neuf de S1-1, docs/v2/s1/neuf-s1-1.md) : à l'acte I, le cœur du joueur ne marche
// plus seul là où la mesure le permet. `coeurFixe` est une donnée de lieu, comme celles du sprint S1 (docs/v2/s1/SPEC.md § 0.4 :
// « absentes : la règle d'avant ») ; seul le joueur la suit ; une partie sauvée avant elle garde la règle sous laquelle elle a
// été jouée. La mesure qui l'adopte lieu par lieu : tools/sondes/coeur-fixe-s1.mjs, relevés de docs/v2/s1/releves/.
// Mutations qui doivent faire échouer un essai : la règle lue sans la donnée ; lue aussi pour une rivale ; sansS1 garde la donnée ;
// la donnée fixe aussi le relais d'un cœur mort.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { coeurFixe } from '../src/logique/coeur.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { creerLecteur, EC_EFFET, EC_ETAT, EC_GENRE, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerCarnet } from '../src/interface/carnet.js';
import { disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { scene } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const avec = (nom, v) => { const { coeurFixe, ...d } = lire(nom); return v === undefined ? d : { ...d, coeurFixe: v }; };

/** Joue `nom` avec son Scripté sur la donnée `v` : les pas de faim de chaque organisme, et les faims lues dans la trame. */
function jouer(nom, v, duree, graine = 1) {
  const P = creerPartie(avec(nom, v), { graine }), A = creerScripteLieu(nom), lecteur = creerLecteur(), pas = { 1: 0, 2: 0 }, faims = [];
  for (let t = 0; t < duree; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'coeurDeplace' && e.cause === 'faim') pas[e.org]++;
    if (t % 60 === 59) {
      const T = prendreTrame(P), E = lecteur.lire(T.buffer).echeances;
      for (let r = 0; r < EC_LIGNES; r++) if (E[r * EC_LARGEUR + EC_GENRE] === GENRES_ECHEANCE.faim) faims.push([E[r * EC_LARGEUR + EC_ETAT], E[r * EC_LARGEUR + EC_EFFET]]);
      rendreTrame(P, T.buffer);
    }
    A.apres(P, ev);
  }
  return { P, pas, faims };
}

test('155 c : coeurFixe est une donnée de lieu, 0 ou 1 ; absente, l\'état du lieu ne la porte pas (la règle d\'avant) ; sansS1 l\'ôte ; toute autre valeur est refusée en la nommant', () => {
  for (const nom of ['eveil', 'detour', 'contact', 'lampe']) {
    assert.equal('coeurFixe' in chargerLieu(avec(nom), { graine: 1 }).etatJ2.lieu, false, nom);
    assert.equal(chargerLieu(avec(nom, 1), { graine: 1 }).etatJ2.lieu.coeurFixe, 1, nom);
    assert.equal('coeurFixe' in sansS1(avec(nom, 1)), false, nom);
  }
  for (const v of [0, 1]) assert.equal(verifierLieu(avec('contact', v)), true, String(v));
  for (const v of [2, -1, 0.5, true, '1', null]) assert.throws(() => verifierLieu(avec('contact', v)), /coeurFixe/, String(v));
});

test('155 c : sous coeurFixe 1, le cœur du joueur affamé ne fait aucun pas (Premier contact, Scripté, graine 1) ; sans la donnée, il marche ; Azur garde sa règle ; 0 vaut absente au bit près', () => {
  const sans = jouer('contact', undefined, 2400), fixe = jouer('contact', 1, 2400), zero = jouer('contact', 0, 2400);
  assert.ok(sans.pas[1] > 0, `sans la donnée : ${sans.pas[1]} pas`);
  assert.equal(fixe.pas[1], 0);
  assert.equal(zero.pas[1], sans.pas[1]); assert.equal(zero.pas[2], sans.pas[2]);
  assert.equal(mondeDe(zero.P).organismes[1].n, mondeDe(sans.P).organismes[1].n);
  // une rivale suit la règle d'avant : la donnée ne la touche pas (le cœur d'Azur, seul au monde, ne dépend que d'elle)
  const A = chargerLieu(avec('contact', 1), { graine: 1 }), org = A.organismes[2];
  assert.equal(A.etatJ2.lieu.coeurFixe, 1); assert.equal(org.id, 2);
  assert.deepEqual([coeurFixe(A, A.organismes[1]), coeurFixe(A, org)], [true, false], 'le joueur seul');
});

test('155 c : l\'échéance de la faim (champ 48) garde son décompte k sur 3 et ne date aucune marche (EC_EFFET −1) sous coeurFixe ; sans la donnée, elle la date', () => {
  const sans = jouer('contact', undefined, 1800).faims, fixe = jouer('contact', 1, 1800).faims;
  assert.ok(sans.length > 0 && fixe.length > 0, `${sans.length} et ${fixe.length} faims`);
  assert.ok(sans.every(f => f[1] > 0));
  assert.ok(fixe.every(f => f[1] === -1), JSON.stringify(fixe.slice(0, 4)));
  assert.ok(fixe.some(f => f[0] === 3));
});

test('155 c : sous coeurFixe, coeurAffame se publie encore, une fois par épisode, au pouls où la faim atteint 3, avec la cible −1 (aucune marche) ; sans la donnée, au premier pas, avec sa cible', () => {
  for (const [v, cible] of [[undefined, c => c >= 0], [1, c => c === -1]]) {
    const P = creerPartie(avec('detour', v), { graine: 1 }), A = creerScripteLieu('detour'), dits = [];
    let avant = 0, episodes = 0;
    for (let t = 0; t < 3000; t++) {
      avancerPartie(P, 1);
      const ev = evenements(P), f = mondeDe(P).organismes[1].etat.coeurs[0].faim;
      if (avant < 3 && f >= 3) episodes++;
      avant = f;
      for (const e of ev) if (e.type === 'coeurAffame' && e.org === 1) { dits.push(e); if (v === 1) assert.equal(f, 3); }
      A.apres(P, ev);
    }
    assert.ok(dits.length > 0 && dits.every(e => cible(e.cible)), JSON.stringify(dits));
    if (v === 1) assert.equal(dits.length, episodes);
  }
});

// ---------------------------------------------------------------- ce que l'écran dit de la faim, dans les deux cas

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], TIC = 300;
const COEUR = { x: 52, y: 52, tresor: [3, 0, 0], plafond: [60, 0, 0] };
const lireVue = (faim, effet, o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, tic: TIC, bilan: { S: { surplus: 17 } }, ...o,
  coeurs: [{ ...COEUR, faim, ...(o.coeur ?? {}) }], ...(faim > 0 ? { s1: { echeances: [[4, 240, effet, 52, 52, Math.min(faim, 3)]] } } : {}) }));
const feuille = (v, options = null) => { const f = feuilleDe(v, { genre: 'coeur', rang: 0, puces: [] }, options); return [f.vu.join(' '), f.pourquoi.join(' ')]; };
const REMEDE = /sucre n.arrive pas jusqu.à ton cœur.*Appel vers un flocon proche de lui/;

test('155 c, sans marche : la feuille du cœur affamé dit la cause et le remède, et le surplus du pouls dit qu\'il reste loin de lui ; ni « affamé » ni « Surplus du pouls » seuls', () => {
  for (const options of [null, { notions: ['appel'] }]) {
    const [vu, dit] = feuille(lireVue(3, -1), options);
    assert.match(vu, /Cœur affamé/); assert.match(dit, REMEDE);
    assert.match(dit, /17 S/); assert.doesNotMatch(dit, /Surplus du pouls : \+/); assert.doesNotMatch(dit, /march/);
  }
  // un corps qui ne gagne rien : le surplus, et ce qu'il veut dire pour lui
  assert.match(feuille(lireVue(3, -1, { bilan: { S: { surplus: -3 } } }))[1], /− 3 S.*rien/);
  // un cœur nourri, ou repu : la ligne d'avant
  assert.equal(feuille(lireVue(0, 0))[1], 'Surplus du pouls : + 17 S');
  assert.equal(feuille(lireVue(3, -1, { coeur: { repu: 1 } }))[1], 'Surplus du pouls : + 17 S');
  // la feuille gardée d'une image à l'autre (modeleHud) suit : la faim vient, puis s'en va
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const etat = { feuille: { genre: 'coeur', rang: 0, puces: [] } }; let m;
  const image = v => (m = modeleHud({ vue: v, etat, camera, disposition: disposition(823, 707) }, m)).feuille.pourquoi.join(' ');
  assert.equal(image(lireVue(0, 0)), 'Surplus du pouls : + 17 S');
  assert.match(image(lireVue(3, -1, { tic: 360 })), REMEDE);
  assert.equal(image(lireVue(0, 0, { tic: 420 })), 'Surplus du pouls : + 17 S');
});

test('155 c, avec marche : la feuille dit la cause, le délai en pouls et la destination avant le premier pas, puis qu\'il y va', () => {
  assert.match(feuille(lireVue(1, TIC + 119))[1], /sucre n.arrive pas jusqu.à ton cœur.*Dans 2 pouls, il marchera vers ce qui te nourrit/);
  assert.match(feuille(lireVue(2, TIC + 59))[1], /Dans 1 pouls, il marchera vers ce qui te nourrit/);
  assert.match(feuille(lireVue(4, TIC))[1], /Il marche vers ce qui te nourrit/);
});

test('155 c, h : au cœur, l\'étiquette dit la cause — sans marche, « Le sucre n\'arrive pas à ton cœur » dès 3 pouls, sans flèche ; avec, le départ en pouls avant le premier pas ; « affamé » seul, jamais', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const dire = v => { const r = creerRessenti(); r.trame(v); const f = scene(v, { lentille: 0 }, camera).fleche; return [r.modele.coeurs.map(c => c.texte), f && [f.texte, f.trait]]; };
  const FLOCONS = { gisements: [{ numero: 1, x: 68, y: 52, reste: 200, resteInitial: 299, debit: 10 }] };
  assert.deepEqual(dire(lireVue(3, -1, FLOCONS)), [[], ['Le sucre n’arrive pas à ton cœur', false]]);
  assert.deepEqual(dire(lireVue(2, -1, FLOCONS)), [[], null], 'deux pouls sans sucre n\'y changent rien : rien à dire');
  assert.deepEqual(dire(lireVue(1, TIC + 119, FLOCONS)), [['Le sucre n’arrive pas : il part dans 2 pouls'], null]);
  assert.deepEqual(dire(lireVue(3, TIC, FLOCONS)), [[], ['Cœur affamé → flocon', true]]);
});

test('155 c : l\'annonce au carnet — sans marche, la cause et le remède au troisième pouls ; avec, la cause, le délai et la destination un pouls avant le premier pas ; une fois par minute au plus ; rien pour un cœur repu', () => {
  const suite = (...vues) => { const r = creerRessenti(), l = []; for (const v of vues) { r.trame(v); l.push(...r.annonces().map(a => a.texte)); } return l; };
  const fixe = suite(lireVue(1, -1, { tic: 300 }), lireVue(2, -1, { tic: 360 }), lireVue(3, -1, { tic: 420 }), lireVue(4, -1, { tic: 480 }), lireVue(0, 0, { tic: 540 }), lireVue(3, -1, { tic: 780 }));
  assert.equal(fixe.length, 1, JSON.stringify(fixe)); assert.match(fixe[0], REMEDE);
  assert.equal(suite(lireVue(3, -1, { tic: 420 }), lireVue(0, 0, { tic: 480 }), lireVue(3, -1, { tic: 1020 })).length, 2, 'une minute plus tard, elle se redit');
  const marche = suite(lireVue(1, 419, { tic: 300 }), lireVue(2, 419, { tic: 360 }), lireVue(3, 420, { tic: 420 }));
  assert.equal(marche.length, 1, JSON.stringify(marche)); assert.match(marche[0], /sucre n.arrive pas jusqu.à ton cœur.*Dans 1 pouls, il marchera vers ce qui te nourrit/);
  assert.deepEqual(suite(lireVue(3, -1, { coeur: { repu: 1 } })), []);
  // Éveil : « Le centre se met en marche » ne se dit que s'il marche
  const e = creerCarnet(); e.commencer(0);
  e.trame(lireVue(3, -1, { evenements: [{ type: 'coeurAffame', a1: 0, a2: -1, a3: 1 }] }), 1);
  assert.ok(!(e.historique ? e.historique() : [e.ligne()]).some(l => l && l.cle === 'coeurAffame'));
});

test('155 c : la règle écrite, lue sur la mesure (docs/v2/s1/releves/155-coeur-fixe.jsonl) : le cœur reste en place à l\'Éveil, au Détour et à La lampe ; Premier contact, où le Scripté y perd la graine 3, garde la règle d\'avant', () => {
  // (première écriture, avant la reprise de l'épingle sur la part déliée, 155 f : posée aux quatre lieux)
  const releve = readFileSync(new URL('../docs/v2/s1/releves/155-coeur-fixe.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const verdicts = Object.fromEntries(releve.filter(l => l.verdict).map(l => [l.lieu, l.adoptee]));
  assert.deepEqual(verdicts, { eveil: true, detour: true, contact: false, lampe: true });
  for (const nom of ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']) assert.equal(lire(nom).coeurFixe === 1, verdicts[nom] === true, nom);
});
