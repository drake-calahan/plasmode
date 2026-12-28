// Décision 194 (f) du J3 (cahier, § 0.76), les restes promis :
//   1. [Confirmer] d'Épargner ou de Dévorer relance le temps que la page avait arrêté elle-même à la merci. Vu sur la vraie page (1400 × 966, graine 1, tic 2731) :
//      après [Confirmer], la feuille se fermait, la plaque disait encore « Choisis Dévorer ou Épargner avant la fin. », et rien ne bougeait ; il ne restait plus
//      rien à décider. Le temps arrêté par le joueur, lui, le reste.
//   2. La plaque « Azur va dévorer ton cœur dans 0:05 » à la reprise d'une partie : l'annonce est passée, son épingle est au champ 24. Une rivale qui épargne ne menace
//      pas : la trame dit laquelle des deux (la cible de l'épingle, négative pour Épargner).
//   3. « en sauve 3 à toi » (181 d) : l'aperçu ôte ce qui mourrait sans l'acte (172 c) ; il dit maintenant ce que l'acte garde en vie.
//   4. [D'abord] prévient que les autres bras ralentiront (tools/sondes/dabord-194.mjs : 311 fois sur 313 quand l'autre épingle recevait 20 pointes ou plus).
// Mutations : tools/sondes/mutations-t2b3b.mjs.
import './aides/contact-avant-266.mjs';   // (décision 266 : les parties qu'il rejoue ont été vues sur le lieu d'avant, sans [Hâter], le Trésor à 0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { disposition, modeleHud, texteFantome } from '../src/interface/hud.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, copierDans, creerJumelle, instantanePartie, restaurerPartie } from '../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, resultatFantome, annulerFantome, FANTOME } from '../src/jeu/fantome.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { banc, EPINGLE, SECONDE, NU } from './aides/ordres-s2c1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { finir } from './aides/duel.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };

// ---------------------------------------------------------------- 1. Confirmer relance le temps

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = segment(70, 60, 82, 60).map(([x, y]) => [x, y, 2]);
function aMerci({ vitesse = 1 } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 60, cy: 55, rayon: 30 });
  const soumis = [], reglages = [], lecteur = creerLecteur(), ctl = creerControle({ camera, notions: ['appel', 'coupe', 'morsure', 'traiter'], soumettre: c => soumis.push(c), regler: v => reglages.push(v), lancerFantome: () => {}, annulerFantome: () => {}, confirmerFantome: () => {} });
  const trame = (tic, evenements = [], merci = true) => ctl.trame(lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, tic, evenements, jetons: { libres: 1 }, j2: { ...codeAzur(CORPS.length, AZUR.length), mercisCicatrices: merci ? [[2, 0, 480, 1]] : [[F.VIDE, 0, 0, 0]] } })));
  trame(299, [], false); if (vitesse > 1) ctl.bouton('vitesse');
  reglages.length = 0; trame(300, [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }]);
  assert.deepEqual([ctl.etat().feuille?.genre, ctl.etat().pause, reglages], ['traiter', true, [0]], 'la page arrête le temps à la merci');
  return { ctl, soumis, reglages, trame, camera };
}
const choisir = (b, acte) => { assert.ok(b.ctl.bouton('traiter', acte) || b.ctl.bouton(acte), acte); assert.equal(b.ctl.etat().fantome?.acte, acte); };

test('194 (f) 1 : [Confirmer] d\'Épargner ou de Dévorer relance le temps que la page avait arrêté à la merci, à la vitesse d\'avant', () => {
  for (const acte of ['epargner', 'devorer']) {
    const b = aMerci(); choisir(b, acte); assert.equal(b.ctl.etat().pause, true, 'l\'aperçu attend, le temps aussi');
    assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis, [{ type: 'traiter', cible: 2, acte }]);
    assert.deepEqual([b.ctl.etat().pause, b.reglages], [false, [0, 1]], acte);
  }
});
test('194 (f) 1 : le temps que le joueur a arrêté ou relancé lui-même reste comme il l\'a mis ; annuler l\'aperçu ne relance rien', () => {
  // il touche ▶, puis Pause, puis choisit : c'est sa pause
  const b = aMerci(); b.ctl.bouton('pause'); assert.equal(b.ctl.etat().pause, false); b.ctl.bouton('pause'); b.trame(301); choisir(b, 'epargner'); b.reglages.length = 0;
  assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual([b.ctl.etat().pause, b.reglages], [true, []]);
  // il a relancé le temps, l'aperçu s'ouvre et se confirme pendant qu'il court : rien ne l'arrête
  const c = aMerci(); c.ctl.bouton('pause'); c.trame(301); choisir(c, 'epargner'); c.reglages.length = 0; assert.ok(c.ctl.bouton('confirmer')); assert.deepEqual([c.ctl.etat().pause, c.reglages], [false, []]);
  // un autre ordre, confirmé pendant que le choix attend, ne le relance pas
  const e = aMerci(), p = (phase, x, y, t) => { const q = versEcran(e.camera, x + 0.5, y + 0.5); e.ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); };
  e.ctl.bouton('fermer'); p('bas', 64, 52, 1000); p('bouge', 70, 58, 1040); p('bouge', 74, 60, 1080); p('haut', 74, 60, 1120); assert.equal(e.ctl.etat().fantome?.type, 'mordre'); assert.ok(e.ctl.bouton('confirmer')); assert.deepEqual([e.soumis.at(-1).type, e.ctl.etat().pause], ['mordre', true]);
  const d = aMerci(); choisir(d, 'epargner'); d.ctl.bouton('annulerFantome') || d.ctl.bouton('annuler'); assert.deepEqual([d.ctl.etat().pause, d.reglages], [true, [0]], 'un aperçu fermé laisse le choix ouvert, temps arrêté');
});

// ---------------------------------------------------------------- 2. la Menace à la reprise

// (refait à la réunion de T2b, décisions 191 a et 195 e ; forme d'avant : s1-2f-coeur-merci-g10.json, l'annonce au tic 3 893, que T2b-1a remplace ; puis au lot T3-1, décision 230 b ; puis au lot T2b-2, décision 253 a, le nouveau lieu)
const MERCI = lire('./donnees/t2b2-coeur-merci-g12.json'), CONTACT = lire('../src/logique/lieux/contact.json');
const derniereTrame = P => { const l = creerLecteur(); let v = null; for (let q = prendreTrame(P); q; q = prendreTrame(P)) { v = l.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); } return v; };
const plaque = (vue, r) => { const c = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true }), d = disposition(1400, 966, { j2: true, u1: true }); redimensionner(c, 1400, 966, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
  return modeleHud({ vue, etat: {}, camera: c, disposition: d, notions: ['coupe', 'deplacerCoeur', 'morsure'], sorts: r.modele.sorts }).menace; };

test('194 (f) 2 : une partie reprise où ton cœur est à la merci d\'Azur dit la Menace dès sa première trame, comme la partie qui continue', () => {
  const P = creerPartie(CONTACT, { graine: MERCI.graine, journal: MERCI.journal }), r = creerRessenti();
  avancerPartie(P, MERCI.ticMerci + 2, { auDela: true }); derniereTrame(P); for (let t = 0; t < 8; t++) { avancerPartie(P, 1); r.trame(derniereTrame(P)); }
  const Q = restaurerPartie(CONTACT, structuredClone(instantanePartie(P))); avancerPartie(P, 1); const v = derniereTrame(P); r.trame(v);
  avancerPartie(Q, 1); const w = derniereTrame(Q), neuf = creerRessenti(); neuf.trame(w); assert.equal(w.tic, v.tic);
  const suivie = plaque(v, r), reprise = plaque(w, neuf);
  assert.match(net(suivie?.titre), /^Azur va dévorer ton cœur dans 0:0\d$/, 'le témoin'); assert.deepEqual(reprise, suivie);
});
// Azur annonce un sort sur ton cœur (52, 52), effet au tic 360 ; `cible` : à qui est le cœur, négatif si elle l'épargne
const sort = (tic, o = {}) => { const { x = 52, y = 52, cible = 1, org = 2, evenements = [] } = o; return creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, tic, evenements, coeurs: [{ x: 52, y: 52 }], j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[org, F.GENRES_INTENTION.sort, x, y, cible, 360]] } })); };
test('194 (f) 2 : à la première trame, seul un sort qui dévore un cœur à toi menace ; ensuite, c\'est l\'annonce qui parle, une fois', () => {
  const premier = o => { const r = creerRessenti(); r.trame(sort(330, o)); return r.modele.sorts.map(s => [s.org, s.x, s.y, s.tEffet]); };
  assert.deepEqual(premier(), [[2, 52, 52, 360]]); assert.deepEqual(premier({ cible: -1 }), [], 'elle l\'épargne'); assert.deepEqual(premier({ x: 70, y: 60, cible: 3 }), [], 'le cœur d\'une autre');
  assert.deepEqual(premier({ evenements: [{ type: 'sortAnnonce', a1: 2, a2: F.ACTES_SORT.devorer, a3: 360 }] }), [[2, 52, 52, 360]], 'annoncé à cette trame même : une seule fois');
  // une partie qui continue ne relit pas l'épingle : la merci levée ôte la plaque, et l'épingle encore là un tic ne la ramène pas
  const r = creerRessenti(); r.trame(sort(329, { cible: -1 })); r.trame(sort(330)); assert.deepEqual(r.modele.sorts, []);
  // une partie recommencée, puis une autre reprise dans la même page : la première trame de chacune compte
  const s = creerRessenti(); s.trame(sort(350)); s.trame(sort(340)); assert.equal(s.modele.sorts.length, 1);
});
test('194 (f) 2 : la trame dit si le sort annoncé épargne : la cible de son épingle est négative', async () => {
  const { creerMonde } = await import('../src/logique/monde.js'), { installerRegles } = await import('../src/logique/regles.js'), { creerCorps, naitre } = await import('../src/logique/corps.js'), { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const m = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['morsure'] }); installerRegles(m, { structures: false }); m.etat.acte = 1;
  const j = creerCorps(m, { nom: 'joueur', joueur: true }), a = creerCorps(m, { nom: 'azur' }); a.etatJ2.souche = 2; a.etatJ2.rivale = true; naitre(m, j, 11 * m.L + 13, 1); naitre(m, a, 11 * m.L + 12, 1); j.revele.fill(1);
  const l = a.etatJ2.telegraphes[0]; l.genre = F.GENRES_INTENTION.sort; l.x = 13; l.y = 11; l.tEffet = m.tic + 60;
  const cible = (acte, q) => { l.acte = acte; l.cible = q; const t = new ArrayBuffer(F.tailleTrame(m.L, m.H)); ecrireTrame(creerEcrivain(m, [t]), 0); const v = creerLecteur().lire(t); assert.equal(v.intentionsAutres[F.IA_GENRE], F.GENRES_INTENTION.sort); return v.intentionsAutres[F.IA_CIBLE]; };
  assert.equal(cible(F.ACTES_SORT.devorer, 1), 1); assert.equal(cible(F.ACTES_SORT.epargner, 1), -1);
  l.genre = F.GENRES_INTENTION.morsure; l.acte = F.ACTES_SORT.epargner; l.cible = 1; const t = new ArrayBuffer(F.tailleTrame(m.L, m.H)); ecrireTrame(creerEcrivain(m, [t]), 0); assert.equal(creerLecteur().lire(t).intentionsAutres[F.IA_CIBLE], 1, 'une Morsure garde sa cible');
});

test('194 (f) 2 : sur la carte, le mot de l\'épingle suit : « va épargner » quand elle épargne, et rien de « ton cœur » pour le cœur d\'une autre', async () => {
  const { motEpingleRivale } = await import('../src/interface/annonces.js'), dit = (cible, vue = sort(330)) => { const t = net(motEpingleRivale(vue, { genre: F.GENRES_INTENTION.sort, decompte: 41, cible }, F.SOUCHE_AZUR)); conforme(t); return t; };
  assert.deepEqual([1, -1, 3, -3].map(c => dit(c)), ['Azur dévore ton cœur dans 5 s', 'Azur va épargner ton cœur dans 5 s', 'Sort d\'Azur dans 5 s', 'Sort d\'Azur dans 5 s']);
});

// ---------------------------------------------------------------- 3. « en sauve 3 »

test('194 (f) 3, 181 (d) : l\'aperçu d\'une coupe dit les cellules qu\'elle garde en vie : celles qui meurent au pouls sans elle, et pas avec elle ; à toi et à Azur', () => {
  const total = [0, 0]; let phrases = 0;
  for (const graine of [21, 22]) {
    let A = null, B = null; const lecteur = creerLecteur();
    rejouerNeuf(graine, { joueur: 'e', fin: graine === 21 ? 3932 : 2922, avant(c, m, P) {
      if (c.type !== 'couper') return;
      A ??= creerJumelle(P); B ??= creerJumelle(P);
      // un pouls joué par la règle avec la coupe, et sans elle ; les rivales n'y décident rien de neuf, comme dans l'aperçu
      const jouer = (J, x) => { copierDans(J, P); for (const e of J.monde.etapes) if (e.nom === 'rivales') { e.periode = 1 << 30; e.phase = -1; } if (x !== null) soumettre(J.monde, { ...x, org: 1 }); for (let t = 0; t < FANTOME.tics; t++) { avancer(J.monde); J.monde.evenements.length = 0; } return J.monde; };
      const avant = Uint8Array.from(m.proprio), avec = jouer(A, c), sans = jouer(B, null), revele = m.organismes[1].revele, sauve = [0, 0, 0];
      for (let i = 0; i < m.N; i++) if ((avant[i] === 1 || (avant[i] === 2 && revele[i] === 1)) && sans.proprio[i] !== avant[i] && avec.proprio[i] === avant[i] && avec.tDelie[i] < 0) sauve[avant[i]]++;   // (une cellule que la coupe délie ne vit qu'en attendant)
      const G = lancerFantome(P, c, { mode: 'complet' }); finir(G); const S = resultatFantome(G).sauvees, n = o => S.filter(i => avant[i] === o).length;
      for (const o of [1, 2]) { assert.ok(Math.abs(n(o) - sauve[o]) <= 1, `graine ${graine}, tic ${m.tic} : ${n(o)} sauvées à ${o}, ${sauve[o]} dans la règle`); total[o - 1] += n(o); }
      ecrireFantome(P, G); const t = prendreTrame(P), v = lecteur.lire(t.buffer), dit = net(texteFantome(v, c)); conforme(dit);
      const marquees = []; for (let i = 0; i < v.N; i++) if ((v.fantome[i] & F.FANTOME_SAUVEE) !== 0) marquees.push(i); assert.deepEqual(marquees, S, 'le bit 11 du champ 22');
      for (const [o, nom] of [[1, 'toi'], [2, 'Azur']]) { const k = new RegExp(`sauve(?: \\d+ à toi,)? (\\d+)(?: cellules?)? à ${nom}`).exec(dit)?.[1] ?? '0'; assert.equal(Number(k), n(o), `« ${dit} »`); if (n(o) > 0) phrases++; }
      rendreTrame(P, t.buffer); annulerFantome(G);
    } });
  }
  assert.ok(total[0] >= 1 && phrases >= 2, `${total} cellules sauvées par ses treize coupes, ${phrases} phrases`);
});
test('194 (f) 3 : les mots, seuls ou après ceux qui meurent ; rien sauvé, rien de dit', async () => {
  const { consequencesFantome } = await import('../src/interface/textes/ressenti.js'), dit = (morts, sauves) => { const t = consequencesFantome({ morts, sauves }); conforme(t); return t; };
  assert.equal(dit([{ n: 2, nom: null }, { n: 1, nom: 'Azur' }], [{ n: 3, nom: null }]), 'meurent : 2 à toi · 1 à Azur · en sauve 3 à toi');
  assert.equal(dit([], [{ n: 3, nom: null }]), 'sauve 3 cellules à toi'); assert.equal(dit([], [{ n: 1, nom: null }]), 'sauve 1 cellule à toi');
  assert.equal(dit([{ n: 2, nom: null }], [{ n: 3, nom: null }, { n: 1, nom: 'Azur' }]), 'meurent : 2 à toi · en sauve 3 à toi, 1 à Azur');
  assert.equal(dit([{ n: 2, nom: null }], []), 'meurent : 2 à toi');
});
test('194 (f) 3 : une Morsure qui ne prend rien n\'en compte aucune, comme ses morts (173 a) ; celle qui prend les dit', () => {
  const ici = [...CORPS, [81, 61]], dit = prise => {
    const v = creerLecteur().lire(trameEveil({ corps: ici, etrangers: AZUR, tic: 300, jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], j2: { ...codeAzur(ici.length, AZUR.length), pause: [1, 2, 1000, F.COMMANDES.mordre], additionFantome: [23, -8, -1, -2, 12, 5, 0, 0] }, j3: { apercuActe: [F.COMMANDES.mordre, 2, Math.round(1000 * prise), 0, 0, 150, 0, 0] } }));
    for (const [x, y] of [[66, 52], [65, 52]]) v.fantome[y * v.W + x] |= F.FANTOME_SAUVEE;
    return net(texteFantome(v, { type: 'mordre', cible: 2, x: 82, y: 60 }));
  };
  assert.match(dit(2), /en sauve 2 à toi/); assert.match(dit(0), /^Elle tient ici/); assert.doesNotMatch(dit(0), /sauve/);
});

// ---------------------------------------------------------------- 4. [D'abord] ralentit les autres

const servies = (...l) => ({ s1: { ordres: l.map(s => [1, 0, s]) } });
const TROIS = [{ numero: 3, x: EPINGLE[0], y: EPINGLE[1], t0: 100 }, { numero: 9, x: SECONDE[0], y: SECONDE[1], t0: 200 }, { numero: 11, x: 84, y: 40, t0: 210 }];
const visee = (monde, ou) => { const b = banc({ monde: { jetons: { libres: 1 }, ...monde } }); b.ordre('dabord'); b.survol(ou); return net(b.etat().visee?.mot); };
test('194 (f) 4 : la bulle de [D\'abord] prévient que l\'autre bras ralentira, quand un autre pousse ; sinon elle ne dit que l\'ordre', () => {
  // (refaits à la troisième réunion, décision 199 b : l'épingle qu'on sert d'abord doit en prendre elle aussi vingt, l'essai suivant ; forme d'avant : servies(0, 20) et servies(100, 19) à la SECONDE prévenaient)
  const cas = [
    [servies(100, 80), EPINGLE, 'Servir d\'abord : l\'autre bras ralentira'], [servies(100, 19), EPINGLE, 'Servir d\'abord'], [servies(20, 20), EPINGLE, 'Servir d\'abord : l\'autre bras ralentira'], [servies(100, 0), EPINGLE, 'Servir d\'abord'],
    [servies(100, 20), SECONDE, 'Servir d\'abord : l\'autre bras ralentira'], [{ epingles: TROIS, ...servies(90, 90, 90) }, EPINGLE, 'Servir d\'abord : les autres bras ralentiront'], [{ epingles: TROIS, ...servies(90, 90, 3) }, EPINGLE, 'Servir d\'abord : l\'autre bras ralentira'],
    [servies(100, 19), NU, 'Explorer d\'abord : l\'autre bras ralentira'], [servies(100, 80), NU, 'Explorer d\'abord : les autres bras ralentiront'], [servies(3, 3), NU, 'Explorer ici d\'abord'],
    [servies(-1, -1), EPINGLE, 'Servir d\'abord'],
  ];
  for (const [monde, ou, mot] of cas) { assert.equal(visee(monde, ou), mot, JSON.stringify([monde.s1.ordres, ou])); conforme(mot); }
  // une Morsure n'attire pas ton corps : elle ne compte pas parmi les bras
  assert.equal(visee({ s1: { ordres: [[1, 0, 100], [5, 0, 60]] } }, EPINGLE), 'Servir d\'abord');
  // celle qui passe déjà d'abord : la bulle dit qu'elle ne le fera plus, et rien ne ralentira
  assert.equal(visee({ s1: { ordres: [[1, 1, 100], [1, 0, 60]] } }, EPINGLE), 'Déjà servie d\'abord : ne plus l\'être');
});
test('194 (f) 4, la troisième réunion : un Appel qui prend moins de vingt pointes n\'en ôte pas à coup sûr quand il passe d\'abord — la bulle et la feuille ne préviennent plus ; posé depuis moins d\'un pouls, si', () => {
  // depuis que l'Appel va droit (199 b), un bras arrivé prend peu : mis d'abord, une fois sur trois les autres gardaient leur rythme (82 pointes sans lui, 81 avec ; vivres, graine 19, au tic 600), et la bulle disait qu'ils ralentiraient
  const depuis = age => TROIS.slice(0, 2).map((e, k) => (k === 0 ? { ...e, t0: 301 - age } : e));
  for (const s of [0, 3, 19]) {
    assert.equal(visee({ epingles: depuis(200), ...servies(s, 100) }, EPINGLE), 'Servir d\'abord', `${s}`);
    assert.equal(visee({ epingles: depuis(59), ...servies(s, 100) }, EPINGLE), 'Servir d\'abord : l\'autre bras ralentira', `${s}, tout neuf : aucun pouls ne l'a encore servi`);
  }
  assert.equal(visee({ epingles: depuis(200), ...servies(20, 100) }, EPINGLE), 'Servir d\'abord : l\'autre bras ralentira'); assert.equal(visee({ epingles: depuis(60), ...servies(3, 100) }, EPINGLE), 'Servir d\'abord');
});
test('194 (f) 4 : la feuille d\'une épingle le dit aussi, là où elle offre [D\'abord]', () => {
  const pourquoi = (monde, ou = EPINGLE) => { const b = banc({ monde: { jetons: { libres: 1 }, ...monde } }); b.clic(ou); assert.equal(b.etat().feuille?.genre, 'epingle');
    const f = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, { j2: true, u1: true }), notions: ['appel', 'priorite', 'tenir'] }).feuille; f.pourquoi.forEach(conforme); return f.pourquoi.map(net).filter(t => /ralentit/.test(t)); };
  assert.deepEqual(pourquoi(servies(100, 80)), ['[D\'abord] ralentit l\'autre bras.']); assert.deepEqual(pourquoi({ epingles: TROIS, ...servies(90, 90, 90) }), ['[D\'abord] ralentit les autres bras.']);
  assert.deepEqual(pourquoi(servies(3, 100)), [], 'il prend trop peu pour en ôter à coup sûr'); assert.deepEqual(pourquoi(servies(100, 3)), []); assert.deepEqual(pourquoi({ s1: { ordres: [[1, 1, 100], [1, 0, 60]] } }), [], 'elle passe déjà d\'abord');
});
