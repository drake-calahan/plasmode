// PLASMODE v2 — J4-17, lieu lancé seul depuis l'état porté type (cahier du J4, § 2.2 et § 3.18 ; leçon e) ; lot L11,
// tâche 2 : la ligne du Noir.
//
// Volet 2 : la partie de `?lieu=noir` (lireAdresse puis la séance de page.js, qui crée la partie), celle de
// `tools/arene.mjs --lieu noir --graines 3-3` et celle de partieDuLieu au rang 10, porté forcé à etatPorteType(3), rendent
// la même empreinte (empreintePartie) au tic 0 et au tic 600.
// Volet 1 (c) : la campagne des actes III et IV ne s'ouvre qu'au rang 10 (l'acte II fini) : forcer le porté type avant
// refuse.
// Lecture de ce lot (au directeur, docs/v2/j4/lot-l11-2.md) : le lieu lancé seul de graine g est la partie du rang du lieu
// d'une campagne de graine g au porté type, soit creerPartie(lieu, { graine: graineDuLieu(g, rang), porte:
// etatPorteType(acte) }) ; sans cette lecture, les trois chemins ne peuvent pas rendre la même empreinte (partieDuLieu tire
// la graine du lieu de celle de la campagne).
// Les effets du porté type au tic 0 (§ 3.13.1 et § 3.18) : 4 jetons (3 de l'acte et Jeton), trésor apporté [60, 30, 0]
// (Provision, compté dans « apporté » : la matière ne bouge pas), habSel 0,5 sur les cellules du joueur (Souvenir du sel) ;
// sans l'héritage, son effet manque.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = new URL('../', import.meta.url);
const noir = () => JSON.parse(readFileSync(new URL('src/logique/lieux/noir.json', racine), 'utf8'));
const GRAINE = 3, TICS = 600;

test('J4-17 volet 2 : ?lieu=noir, tools/arene.mjs --lieu noir --graines 3-3 et partieDuLieu au rang 10 (porté type) : même empreinte aux tics 0 et 600', async () => {
  const { lireAdresse, creerSeance } = await import('../src/jeu/page.js');
  const { creerCampagne, partieDuLieu } = await import('../src/jeu/campagne.js');
  const { forcerPorteType } = await import('../src/jeu/campagne-actes34.js');
  const { empreintePartie, avancerPartie } = await import('../src/jeu/partie.js');
  // la page
  const a = lireAdresse(`?banc&lieu=noir&graine=${GRAINE}`);
  assert.equal(a.lieu, 'noir');
  const S = creerSeance({ lieux: { noir: noir() }, graine: a.graine, lieu: a.lieu, campagne: a.campagne });
  assert.equal(S.rang(), 10);
  const Pp = S.partie();
  // la campagne au rang 10, porté forcé
  const c = creerCampagne({ graine: GRAINE, lieux: { noir: noir() } });
  c.rang = 10; forcerPorteType(c, 3);
  const Pc = partieDuLieu(c);
  assert.ok(Pc !== null, 'la campagne joue Le noir au rang 10 quand ses données sont là');
  const e0 = empreintePartie(Pc);
  assert.equal(empreintePartie(Pp), e0, 'page et campagne au tic 0');
  avancerPartie(Pp, TICS, { auDela: true }); avancerPartie(Pc, TICS, { auDela: true });
  const e600 = empreintePartie(Pc);
  assert.equal(empreintePartie(Pp), e600, 'page et campagne au tic 600');
  assert.notEqual(e0, e600);
  // l'arène
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('tools/arene.mjs', racine)), '--lieu', 'noir', '--graines', `${GRAINE}-${GRAINE}`, '--duree', String(TICS)], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const lignes = r.stdout.split('\n').filter(t => t.trim()).map(t => JSON.parse(t));
  const p = lignes.find(l => l.graine === GRAINE && l.lieu === 'noir');
  assert.ok(p, r.stdout);
  assert.equal(p.empreinte0, e0, 'arène au tic 0');
  assert.equal(p.empreinte, e600, 'arène au tic 600');
});

test('J4-17 volet 1 (c) : le porté type ne se force qu\'une fois l\'acte II fini (rang ≥ 10) ; les listes des actes III et IV', async () => {
  const { creerCampagne, partieDuLieu } = await import('../src/jeu/campagne.js');
  const { forcerPorteType, LIEUX_ACTE_III, LIEUX_ACTE_IV, RANG_ACTE_III } = await import('../src/jeu/campagne-actes34.js');
  assert.deepEqual(LIEUX_ACTE_III, ['noir', 'leviathan', 'grandbac', 'couvercle']);
  assert.deepEqual(LIEUX_ACTE_IV, ['siphon', 'reserve', 'murs']);
  assert.equal(RANG_ACTE_III, 10);
  for (const rang of [0, 4, 9]) {
    const c = creerCampagne({ graine: 1 }); c.rang = rang;
    assert.throws(() => forcerPorteType(c, 3), RangeError, `rang ${rang}`);
    assert.equal(c.porte, null, 'rien de posé');
  }
  const c = creerCampagne({ graine: 1 }); c.rang = 10;
  assert.throws(() => forcerPorteType(c, 4), RangeError, 'l\'état type de l\'acte IV attend le rang 14');
  forcerPorteType(c, 3);
  assert.equal(c.porte.jetons, 4);
  // sans les données du Noir, la campagne finit au rang 10 comme avant (tests/campagne-acte2.test.mjs)
  assert.equal(partieDuLieu(c), null);
});

test('J4-17 : les effets du porté type au tic 0 du Noir (jetons 4, trésor apporté [60, 30, 0], habSel 0,5), la matière inchangée', async () => {
  const { creerPartie, mondeDe } = await import('../src/jeu/partie.js');
  const { etatPorteType } = await import('../src/jeu/porte-type.js');
  const { matiere } = await import('../src/logique/monde.js');
  // le lieu sans son départ pré-simulé : l'état au tic 0, avant tout tic
  const sansDepart = () => { const d = noir(); delete d.departSimule; return d; };
  const type = etatPorteType(3);
  const m0 = mondeDe(creerPartie(sansDepart(), { graine: 1 })), m = mondeDe(creerPartie(sansDepart(), { graine: 1, porte: type }));
  const o0 = m0.organismes[1], o = m.organismes[1];
  assert.equal(o0.etat.jetons.length, 3, 'sans porté : les 3 jetons de l\'acte');
  assert.equal(o.etat.jetons.length, 4, 'Jeton : un de plus');
  assert.deepEqual(Array.from(o0.etat.coeurs[0].tresor), [0, 0, 0]);
  assert.deepEqual(Array.from(o.etat.coeurs[0].tresor), [60, 30, 0], 'Provision : la moitié du trésor de fin de l\'acte II');
  assert.deepEqual(Array.from(o.etatJ2.apporte), [60, 30, 0], 'compté dans « apporté »');
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(matiere(m, k) - matiere(m0, k)) < 1e-9, `matière ${k} inchangée`);
  const habs = new Set(); for (let a = 0; a < o.n; a++) habs.add(m.hab[o.liste[a]]);
  assert.deepEqual([...habs], [0.5], 'Souvenir du sel : habSel 0,5 sur chaque cellule du joueur');
  const habs0 = new Set(); for (let a = 0; a < o0.n; a++) habs0.add(m0.hab[o0.liste[a]]);
  assert.deepEqual([...habs0], [0]);
  // chaque héritage absent : son effet manque
  const sans = h => mondeDe(creerPartie(sansDepart(), { graine: 1, porte: { ...type, heritages: type.heritages.filter(x => x !== h) } })).organismes[1];
  assert.equal(sans('jeton').etat.jetons.length, 3);
  assert.deepEqual(Array.from(sans('provision').etat.coeurs[0].tresor), [0, 0, 0]);
  const mSel = mondeDe(creerPartie(sansDepart(), { graine: 1, porte: { ...type, heritages: ['provision', 'jeton'] } }));
  assert.equal(mSel.hab[mSel.organismes[1].liste[0]], 0, 'sans Souvenir du sel, habSel ← 0');
  // un trésor apporté au-delà du plafond du lieu : la voie du Lobe gras et des Pertes attend le lot H4 ; refusé ici
  assert.throws(() => creerPartie(sansDepart(), { graine: 1, porte: { ...type, tresor: [300, 0, 0] } }), e => e instanceof RangeError && /plafond/.test(e.message));
});

// (corrections après la contre-épreuve de L11-2, m1 : la mutation X5, condition des premiers rangs ôtée, survivait)
test('J4-17 : Provision au premier lieu de l\'acte seulement (§ 3.13.1) ; Jeton à chaque lieu (données fabriquées : Le noir aux rangs 11 et 13)', async () => {
  const { creerPartie, mondeDe } = await import('../src/jeu/partie.js');
  const { etatPorteType } = await import('../src/jeu/porte-type.js');
  const { matiere } = await import('../src/logique/monde.js');
  const type = etatPorteType(3);
  for (const rang of [11, 13]) {
    const d = noir(); delete d.departSimule; d.rang = rang;
    const d0 = noir(); delete d0.departSimule; d0.rang = rang;
    const m = mondeDe(creerPartie(d, { graine: 1, porte: type })), m0 = mondeDe(creerPartie(d0, { graine: 1 }));
    const o = m.organismes[1];
    assert.deepEqual(Array.from(o.etat.coeurs[0].tresor), [0, 0, 0], `rang ${rang} : pas de Provision hors du premier lieu de l'acte`);
    assert.deepEqual(Array.from(o.etatJ2.apporte), [0, 0, 0], `rang ${rang} : rien d'apporté`);
    assert.deepEqual(Array.from(m.apporte), Array.from(m0.apporte), `rang ${rang} : monde.apporte inchangé`);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(matiere(m, k) - matiere(m0, k)) < 1e-9, `rang ${rang} : matière ${k} inchangée`);
    assert.equal(o.etat.jetons.length, 4, `rang ${rang} : Jeton vaut à chaque lieu de l'acte`);
  }
});

// (corrections après la contre-épreuve de L11-2, m2 : la mutation X7, « < JETONS_PLAFOND » devenu « <= », survivait)
test('J4-17 : Jeton plafonné à 6 jetons (§ 3.13.1) : à 5 jetons de lieu il en donne un, à 6 il n\'ajoute rien', async () => {
  const { chargerLieu } = await import('../src/logique/lieux/charger.js');
  const { appliquerPorteActes34, JETONS_PLAFOND } = await import('../src/logique/lieux/charger-actes34.js');
  const { nouveauJeton } = await import('../src/logique/intention.js');
  assert.equal(JETONS_PLAFOND, 6);
  for (const [avant, apres] of [[5, 6], [6, 6]]) {
    const d = noir(); delete d.departSimule;
    const m = chargerLieu(d, { graine: 1, jouerDepart: false }), J = m.organismes[1].etat.jetons;
    assert.equal(J.length, 3, 'les 3 jetons de l\'acte');
    while (J.length < avant) J.push(nouveauJeton());
    appliquerPorteActes34(m, { heritages: ['jeton'] });
    assert.equal(J.length, apres, `${avant} jetons de lieu, Jeton : ${apres}`);
  }
});

// (corrections après la contre-épreuve de L11-2, D1 : règle 8 du § 8, page.js est un fichier chaud de l'acte II ; il ne
// garde que des renvois d'une ligne vers campagne-actes34.js : l'adresse (adresseActes34), le nom du rang (nomDuRang) et
// la partie de la séance (partieDeSeance), éprouvés ici ; le chemin complet de la page reste le volet 2 ci-dessus)
test('J4-17 : les renvois de page.js vers campagne-actes34.js (adresseActes34, nomDuRang, partieDeSeance)', async () => {
  const { lireAdresse } = await import('../src/jeu/page.js');
  const { LIEUX_CAMPAGNE } = await import('../src/jeu/campagne.js');
  const { adresseActes34, nomDuRang, partieDeSeance, partieSeuleActes34 } = await import('../src/jeu/campagne-actes34.js');
  const { creerPartie, empreintePartie } = await import('../src/jeu/partie.js');
  // l'adresse : celle de lireAdresse, lieu compris ; les autres refus de l'adresse tiennent ; un autre lieu : null
  assert.deepEqual(adresseActes34(new URLSearchParams('?banc&lieu=noir&graine=3'), lireAdresse),
    { banc: true, mesure: false, lieu: 'noir', campagne: false, automate: 'inerte', fantome: 'complet', graine: 3 });
  assert.deepEqual(lireAdresse('?lieu=noir'), { banc: false, mesure: false, lieu: 'noir', campagne: true, automate: 'inerte', fantome: 'complet', graine: 1 });
  assert.throws(() => lireAdresse('?banc&lieu=noir&automate=zzz'), RangeError);
  assert.throws(() => lireAdresse('?banc&lieu=noir&graine=0'), RangeError);
  assert.throws(() => lireAdresse('?banc&lieu=leviathan'), RangeError, 'un lieu de l\'acte III sans données n\'est pas admis');
  assert.equal(adresseActes34(new URLSearchParams('?banc&lieu=eveil'), lireAdresse), null);
  assert.equal(adresseActes34(new URLSearchParams('?banc'), lireAdresse), null);
  // le nom du rang : LIEUX_CAMPAGNE jusqu'au rang 9, puis les actes III et IV
  for (let r = 0; r < LIEUX_CAMPAGNE.length; r++) assert.equal(nomDuRang(r), LIEUX_CAMPAGNE[r]);
  assert.equal(nomDuRang(10), 'noir'); assert.equal(nomDuRang(13), 'couvercle'); assert.equal(nomDuRang(14), 'siphon'); assert.equal(nomDuRang(16), 'murs');
  assert.equal(nomDuRang(17), undefined);
  // la partie de la séance : un lieu des actes III et IV joué seul part du porté type ; sinon creerPartie, comme avant
  const P = partieDeSeance(noir(), { graine: GRAINE, journal: [] }, true, null);
  assert.equal(empreintePartie(P), empreintePartie(partieSeuleActes34(noir(), { graine: GRAINE })));
  const Q = partieDeSeance(noir(), { graine: GRAINE, journal: [] }, false, null);
  assert.equal(empreintePartie(Q), empreintePartie(creerPartie(noir(), { graine: GRAINE, journal: [] })));
  assert.notEqual(empreintePartie(P), empreintePartie(Q), 'le porté type change la partie');
  const eveil = JSON.parse(readFileSync(new URL('src/logique/lieux/eveil.json', racine), 'utf8'));
  assert.equal(empreintePartie(partieDeSeance(eveil, { graine: 2, journal: [] }, true, null)), empreintePartie(creerPartie(eveil, { graine: 2, journal: [] })), 'un lieu de l\'acte I joué seul : sans porté, comme avant');
});
