// Sprint S1, lot S1-1a : les fumées des deux sondes du lot (docs/v2/s1/SPEC.md § 0.4 et § 4.9, S1-08 et S1-10), celles dont
// le rapport cite les chiffres. Une partie courte de chaque mode, en ligne de commande et par l'API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
function lancer(outil, ...args) {
  const r = spawnSync(process.execPath, [`tools/sondes/${outil}`, ...args], { cwd: racine, encoding: 'utf8', timeout: 170000 });
  return { code: r.status, lignes: r.stdout.trim().split('\n').filter(Boolean).map(l => JSON.parse(l)), erreur: r.stderr };
}

test('S1-08 : fumée de file-appels-s1.mjs — deux Appels à Éveil, graine 1, données du lieu, puis « avant » ; le résumé porte les médianes', () => {
  const base = ['--lieu', 'eveil', '--graines', '1-1', '--tic', '300', '--cibles', '68,52', '72,30', '--duree', '1500', '--json'];
  const s1 = lancer('file-appels-s1.mjs', ...base); assert.equal(s1.code, 0, s1.erreur);
  assert.equal(s1.lignes.length, 2);
  const [p, r] = s1.lignes;
  assert.deepEqual([p.lieu, p.graine, p.donnees, p.dabord, p.res.length], ['eveil', 1, 'lieu', false, 2]);
  assert.deepEqual([r.resume, r.parties, r.medianePremierB, r.bAvantA], [true, 1, p.res[1].premier, p.res[1].atteint !== null && (p.res[0].atteint === null || p.res[1].atteint < p.res[0].atteint) ? 1 : 0]);
  assert.ok(p.res[1].premier < 50, JSON.stringify(p));
  const avant = lancer('file-appels-s1.mjs', ...base, '--donnees', 'avant'); assert.equal(avant.code, 0, avant.erreur);
  assert.ok(avant.lignes[0].res[1].premier > 50, JSON.stringify(avant.lignes[0]));
  const dabord = lancer('file-appels-s1.mjs', ...base, '--dabord'); assert.equal(dabord.code, 0, dabord.erreur);
  assert.deepEqual([dabord.lignes[0].dabord, dabord.lignes[1].bAvantA], [true, 1], JSON.stringify(dabord.lignes));
  assert.equal(lancer('file-appels-s1.mjs', '--lieu', 'eveil').code, 2, 'sans cibles : refusé');
});

test('S1-08 : --usure n joue le même Appel sous un autre délai d\'usure (proposition mesurée du rapport S1-1a), refusé sous 0 tic', () => {
  const base = ['--lieu', 'eveil', '--graines', '1-1', '--tic', '300', '--cibles', '68,52', '72,30', '--duree', '1500', '--json'];
  const donnee = lancer('file-appels-s1.mjs', ...base), autre = lancer('file-appels-s1.mjs', ...base, '--usure', '450');
  assert.equal(autre.code, 0, autre.erreur);
  assert.deepEqual([donnee.lignes[0].usure, autre.lignes[0].usure], [300, 450]);
  // Refondu au lot S1-1f (décision 154 g : « d'abord » suspend l'usure des autres, A n'y est plus jamais usée) : la même partie sans
  // « d'abord », où B, la moins servie, est usée à 300 tics sans progrès ; sous 450, elle l'est plus tard ou jamais. Forme d'avant : `base`
  // avec '--dabord', et « d'abord sur B : A, privée de service, est usée à 300 tics sans progrès » lue sur res[0].usee.
  assert.ok(donnee.lignes[0].res[1].usee !== null, JSON.stringify(donnee.lignes[0]));
  assert.ok(autre.lignes[0].res[1].usee === null || autre.lignes[0].res[1].usee >= donnee.lignes[0].res[1].usee + 100, JSON.stringify(autre.lignes[0]));
  const dabord = lancer('file-appels-s1.mjs', ...base, '--dabord');
  assert.equal(dabord.lignes[0].res[0].usee, null, '« d\'abord » sur B : l\'usure de A attend');
  assert.equal(lancer('file-appels-s1.mjs', ...base, '--usure', '0').code, 2);
});

test('fumée : tools/sondes/j238-eveil.mjs — J2-38 à Éveil (relivraison, décision 62 d du J3) : une ligne par graine, à la forme que tools/verif-j3.mjs recompte', () => {
  const r = lancer('j238-eveil.mjs', '1', '2'); assert.equal(r.code, 0, r.erreur);
  assert.deepEqual(r.lignes.map(l => [l.critere, l.lieu, l.automate, l.variante, l.graine]), [1, 2].map(g => ['J2-38', 'eveil', 'scripte', 'scripte', g]));
  for (const l of r.lignes) { assert.equal(l.gagne, true); assert.ok(Number.isInteger(l.ticGagne) && Number.isInteger(l.empreinte), JSON.stringify(l)); }
  assert.equal(lancer('j238-eveil.mjs', '2', '1').code, 2, 'graines à l\'envers : refusé');
});

test('S1-10 : fumée de usure-s1.mjs — à l\'écran et en Scripté, à Éveil et au Dédale (données S1 forcées), 900 tics ; une ligne par partie puis un résumé par lieu', async () => {
  const e = lancer('usure-s1.mjs', '--lieux', 'eveil', '--graines', '1-1', '--duree', '900', '--json'); assert.equal(e.code, 0, e.erreur);
  const [p, r] = e.lignes;
  assert.deepEqual([p.lieu, p.graine, p.joueur, p.donnees], ['eveil', 1, 'ecran', 'lieu']);
  assert.ok(p.tics >= 890 && p.epingles >= 1 && p.sansProgres30 >= 0 && p.sansProgres30 <= p.tics, JSON.stringify(p));
  assert.deepEqual([r.resume, r.lieu, r.parties, r.epingles, r.usees], [true, 'eveil', 1, p.epingles, p.usees]);
  assert.equal(r.part, p.sansProgres30 / p.tics);
  const s = lancer('usure-s1.mjs', '--lieux', 'dedale', '--graines', '1-1', '--joueur', 'scripte', '--donnees', 's1', '--duree', '900', '--json'); assert.equal(s.code, 0, s.erreur);
  assert.deepEqual([s.lignes[0].lieu, s.lignes[0].joueur, s.lignes[0].donnees], ['dedale', 'scripte', 's1']);
  assert.ok(s.lignes[0].epingles >= 1 && Number.isInteger(s.lignes[0].useesGeo) && Number.isInteger(s.lignes[0].useesVol), JSON.stringify(s.lignes[0]));
  // la sonde voit les mêmes usures que la règle : une épingle dans un enclos, retirée à 300 tics
  const { releveurUsure, donneesDe } = await import('../tools/sondes/usure-s1.mjs');
  const { creerPartie, avancerPartie, mondeDe, evenements } = await import('../src/jeu/partie.js');
  const { appelerEpingle } = await import('../src/logique/intention.js');
  for (const donnees of ['s1', 'avant']) {
    const l = donneesDe('eveil', donnees); l.murs.anneaux = [{ cx: 40, cy: 20, rayonInterieur: 2, rayonExterieur: 4, breches: [] }];
    const P = creerPartie(l, { graine: 1 }), rel = releveurUsure();
    for (let t = 0; t < 500; t++) { if (t === 80) appelerEpingle(mondeDe(P), mondeDe(P).organismes[1], 40, 20, 2); avancerPartie(P, 1); rel.suivre(P, evenements(P)); }
    const b = rel.bilan();
    assert.deepEqual([b.epingles, b.useesGeo, b.usees], [1, 1, donnees === 's1' ? 1 : 0], `${donnees} ${JSON.stringify(b)}`);
    if (donnees === 's1') assert.ok(b.sansProgres30 <= 10, JSON.stringify(b)); else assert.ok(b.sansProgres30 >= 100, JSON.stringify(b));
  }
});

test('S1-10 : usure-s1.mjs --usure n joue le lieu sous un autre délai d\'usure (à l\'écran et en Scripté), refusé sous 0 tic', () => {
  const base = ['--lieux', 'detour', '--graines', '1-1', '--duree', '900', '--json'];
  for (const joueur of ['ecran', 'scripte']) {
    const a = lancer('usure-s1.mjs', ...base, '--joueur', joueur), b = lancer('usure-s1.mjs', ...base, '--joueur', joueur, '--usure', '600');
    assert.equal(b.code, 0, b.erreur);
    assert.deepEqual([a.lignes[0].usure, b.lignes[0].usure], [300, 600], joueur);
    assert.ok(b.lignes[0].usees <= a.lignes[0].usees, JSON.stringify([a.lignes[0], b.lignes[0]]));
  }
  assert.equal(lancer('usure-s1.mjs', ...base, '--usure', '0').code, 2);
});

test('S1-10 : usure-s1.mjs --causes dit combien d\'épingles sans progrès visent une cellule déjà au corps sans rien tenir du gisement, et combien attendaient une Poussée (contre-s1-1a.md, m4)', async () => {
  const base = ['--lieux', 'eveil', '--graines', '1-1', '--duree', '400', '--json'];
  const sans = lancer('usure-s1.mjs', ...base), avec = lancer('usure-s1.mjs', ...base, '--causes'); assert.equal(avec.code, 0, avec.erreur);
  const CLES = ['auCorps', 'useesAuCorps', 'retenues', 'retenuesAuCorps', 'retenuesPoussee'];
  for (const k of [0, 1]) {
    assert.ok(CLES.every(c => !(c in sans.lignes[k])), 'sans l\'option, la ligne d\'avant');
    assert.ok(CLES.every(c => Number.isInteger(avec.lignes[k][c])), JSON.stringify(avec.lignes[k]));
    assert.deepEqual(Object.fromEntries(Object.entries(avec.lignes[k]).filter(([c]) => !CLES.includes(c))), sans.lignes[k]);
  }
  // un Appel Prendre dont la cible est au corps, mais dont le flocon n'est pas relié au cœur : 0 cellule tenue, il s'use à 300 tics ;
  // une Poussée vers lui arrête son compteur : il reste posé au-delà de 300 tics
  const { releveurUsure } = await import('../tools/sondes/usure-s1.mjs');
  const { petiteScene, poser, coeurEn } = await import('./aides/s1.mjs');
  const { poserGisement } = await import('../src/logique/sol.js');
  const { releverTenues } = await import('../src/logique/tenue.js');
  const I = await import('../src/logique/intention.js');
  for (const poussee of [false, true]) {
    const { monde: M, org } = petiteScene({}), rel = releveurUsure({ causes: true });
    poserGisement(M, { x: 40, y: 14, rayon: 2, k: 0, quantite: 40 });
    poser(M, org, [[10, 14], [11, 14], [40, 14], [41, 14]]); coeurEn(M, org, 10, 14);
    I.installerService(M, { service: 'relatif', usure: 300 }); I.appelerEpingle(M, org, 40, 14, 1);
    if (poussee) { const p = M.etatJ2.poussees[0]; p.org = 1; p.coeur = 0; p.epingle = 1; p.fin = 200; }
    for (let k = 0; k < 33; k++) {
      const e0 = M.evenements.length;
      M.tic = 10 * k; releverTenues(M); M.tic += 9; I.verifierIntentions(M); M.tic += 1;
      rel.suivre({ monde: M }, M.evenements.slice(e0));
    }
    const b = rel.bilan();
    // (sans Poussée, retirée à la 30e seconde : 29 relevés posés ; avec, elle est encore là à la 33e)
    assert.deepEqual([b.usees, b.useesAuCorps, b.auCorps], poussee ? [0, 0, 330] : [1, 1, 290], `${poussee} ${JSON.stringify(b)}`);
    assert.deepEqual([b.retenues, b.retenuesAuCorps, b.retenuesPoussee], poussee ? [1, 1, 1] : [0, 0, 0], `${poussee} ${JSON.stringify(b)}`);
  }
});

test('fumée : tools/sondes/mutations-s1a.mjs (lot S1-1a) porte les mutations de la paire A nommées au § 4.3, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1a.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  // (corrections après contre-épreuve, contre-s1-1a.md : D4, A4 à A6, P4, U6, U7 et T4 ajoutées ; forme d'avant : les 18 autres)
  assert.deepEqual(l.map(m => m.id), ['D1', 'D2', 'D3', 'D4', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'P1', 'P2', 'P3', 'P4', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'J1', 'T1', 'T2', 'T3', 'T4']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1a.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-s1a.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-s1a.mjs', racine, '--verifier', '--seules=Q9']).status, 2);
});

test('fumée : tools/sondes/mutations-s1b.mjs (lot S1-1b) porte les mutations des paires B et T nommées au § 4.3, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1b.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), ['B1', 'B2', 'B3', 'B4', 'R1', 'R2', 'R3', 'O1', 'O2', 'O3', 'O4', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'E1', 'E2', 'M1', 'M2', 'M3', 'M4', 'M5']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1b.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-s1b.mjs', racine, '--verifier', '--seules=Q9']).status, 2);
});

// Lot S1-1b : le joueur `inerte` de merci-contact-v1.mjs (S1-11 : aucune merci sans jouer) et la voie du siège sans brèche.
test('S1-11 : merci-contact-v1.mjs joue aussi un joueur inerte (aucune commande) ; une merci du siège sans brèche se dit « siege »', () => {
  const r = lancer('merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'inerte', '--json'); assert.equal(r.code, 0, r.erreur);
  const [p, s] = r.lignes;
  assert.deepEqual([p.joueur, p.graine, p.merci, p.soumises], ['inerte', 1, false, {}], JSON.stringify(p));
  assert.equal(p.issue.etat, 'perdu');
  assert.deepEqual([s.joueur, s.parties, s.mercis, s.gagnees], ['inerte', 1, 0, 0]);
  // (refondu à la décision 162 : le naïf ne met plus Azur à merci à la graine 1 ; puis à la décision 177, ni à la 2 ; il le fait à la
  // graine 10. Formes d'avant : « '1-1' », « '2-2' »)
  const e = lancer('merci-contact-v1.mjs', '--graines', '10-10', '--joueurs', 'naif', '--json'); assert.equal(e.code, 0, e.erreur);
  const n = e.lignes[0];
  assert.deepEqual([n.merci, n.voie, n.siege], [true, 'siege', 'sansBreche'], JSON.stringify(n));
});

// Lot S1-1b : la mesure de la riposte (S1-15) et du siège se fait en surchargeant les données du lieu, sans les changer.
test('S1-16 (b) : merci-contact-v1.mjs joue le naïf avec Tenir (naifTenir) — une épingle Tenir au moins posée par ses gestes ; le naïf sans Tenir n\'en pose aucune', () => {
  const r = lancer('merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'naif,naifTenir', '--json'); assert.equal(r.code, 0, r.erreur);
  const L = r.lignes.filter(l => !l.resume);
  assert.deepEqual(L.map(l => l.joueur), ['naif', 'naifTenir']);
  assert.equal(L[0].tenirPosees, 0); assert.ok(L[1].tenirPosees >= 1, JSON.stringify(L[1])); assert.equal(L[1].manques, 0);
  for (const l of L) for (const c of ['perdues', 'perduesSiege', 'perduesGisement', 'prisesSiege', 'appelsRiposte']) assert.ok(Number.isInteger(l[c]), c);
});

test('S1-15 : merci-contact-v1.mjs --riposte10 et --siege surchargent les données de Premier contact et relèvent les cellules perdues par gisement ; valeurs hors bornes refusées', () => {
  const base = ['merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'naif', '--json'];
  const r = lancer(...base, '--riposte10', '20', '--siege', 'breche'); assert.equal(r.code, 0, r.erreur);
  const p = r.lignes[0];
  assert.deepEqual([p.siege, p.riposte10], ['breche', 20], JSON.stringify(p));
  assert.ok(Number.isInteger(p.appelsRiposte) && Number.isInteger(p.prises) && Number.isInteger(p.prisesSiege) && p.prisesSiege <= p.prises, JSON.stringify(p));
  assert.ok(p.perdues >= p.perduesSiege && p.perduesSiege >= p.perduesGisement && p.perduesGisement >= 0 && p.perdues >= p.prises, JSON.stringify(p));
  assert.deepEqual([r.lignes[1].medianePerdues, r.lignes[1].medianePerduesSiege, r.lignes[1].medianePerduesGisement, r.lignes[1].medianePrises], [p.perdues, p.perduesSiege, p.perduesGisement, p.prises]);
  assert.notEqual(lancer(...base, '--riposte10', '5').code, 0);
  assert.notEqual(lancer(...base, '--siege', 'jamais').code, 0);
});

// (corrections après la contre-épreuve de S1-1f, m4 : la comparaison « sans usure de Morsure » du rapport ne se rejouait pas)
test('S1-1f : merci-contact-v1.mjs --usureMorsure surcharge la donnée de Premier contact (un nombre de tics, ou « sans ») et la dit sur sa ligne ; une valeur hors bornes est refusée', () => {
  const base = ['merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'inerte', '--json'];
  for (const [o, v] of [[[], 300], [['--usureMorsure', '600'], 600], [['--usureMorsure', 'sans'], null]]) {
    const r = lancer(...base, ...o); assert.equal(r.code, 0, r.erreur); assert.equal(r.lignes[0].usureMorsure, v, JSON.stringify(o));
  }
  assert.notEqual(lancer(...base, '--usureMorsure', '70').code, 0);
});

// Lot S1-1c : les ruptures d'une partie et leur `delie` (§ 2.16), et les Poussées sous `tresorMinJoueur` (§ 2.15, § 6.2).
test('S1-03 : fumée de ruptures-s1c.mjs — au Détour, graine 2, 2 400 tics, chaque `delie` a sa rupture, dans les dix tics d\'avant, et sa cause ; lieu ou graines invalides refusés', () => {
  const r = lancer('ruptures-s1c.mjs', '--lieux', 'detour', '--graines', '2-2', '--duree', '2400'); assert.equal(r.code, 0, r.erreur);
  const [p, s] = r.lignes;
  assert.deepEqual([p.lieu, p.graine, s.resume, s.parties], ['detour', 2, true, 1]);
  assert.ok(p.ruptures >= 1 && p.delies >= 1, JSON.stringify(p));
  assert.deepEqual([p.apparies, p.sansRupture], [p.delies, 0], JSON.stringify(p));
  assert.equal(Object.values(p.causes).reduce((a, b) => a + b, 0), p.ruptures);
  assert.equal(lancer('ruptures-s1c.mjs', '--graines', '2-1').code, 2);
  // Premier contact, graine 14 : une cellule d'Azur née au coin d'un pas en diagonale sépare un morceau, sans aucune mort (graine 5
  // avant la décision 155 f, qui change le cours des parties : l'épingle posée sur la part déliée la fait recoudre ; graine 14 depuis la
  // décision 162, qui change celles de Premier contact, au tic 1 107 ; 7 entre les deux)
  const f = lancer('ruptures-s1c.mjs', '--lieux', 'contact', '--graines', '14-14', '--duree', '1500', '--fermetures'); assert.equal(f.code, 0, f.erreur);
  assert.ok(f.lignes[0].fermetures.length >= 1 && f.lignes[0].fermetures.every(l => l.length === 3 && l[1] > 0), JSON.stringify(f.lignes[0]));
});

test('§ 2.15 : fumée de poussees-s1c.mjs — le journal gelé du Détour, graine 1, a deux Poussées du joueur, aucune sous 5 S, toutes deux sous un seuil de 1 000 ; en Scripté, une ligne par partie ; sans mode, refusé', () => {
  const j = lancer('poussees-s1c.mjs', '--journaux', '--fichier', 'j2-detour-g1.json'); assert.equal(j.code, 0, j.erreur);
  assert.deepEqual(j.lignes, [{ fichier: 'j2-detour-g1.json', lieu: 'detour', graine: 1, poussees: 2, sousSeuil: [] }]);
  const h = lancer('poussees-s1c.mjs', '--journaux', '--fichier', 'j2-detour-g1.json', '--seuil', '1000'); assert.equal(h.lignes[0].sousSeuil.length, 2);
  const s = lancer('poussees-s1c.mjs', '--scriptes', '--lieux', 'detour', '--graines', '1-1'); assert.equal(s.code, 0, s.erreur);
  assert.deepEqual([s.lignes.length, s.lignes[0].lieu, s.lignes[0].refusees], [1, 'detour', 0], JSON.stringify(s.lignes));
  assert.equal(lancer('poussees-s1c.mjs').code, 2);
});

test('fumée : tools/sondes/mutations-s1c.mjs (lot S1-1c) porte les mutations de la paire C nommées au § 4.3, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1c.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), ['P1', 'P2', 'P3', 'P4', 'P5', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'F1', 'F2', 'F3', 'F4', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1c.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-s1c.mjs', racine, '--verifier', '--seules=Q9']).status, 2);
});

test('fumée : tools/sondes/empreintes-s1c.mjs (lot S1-1c) rend les empreintes d\'un lieu tous les 600 tics, --sans ôte une donnée du lieu, usage refusé', () => {
  const noeud = args => spawnSync(process.execPath, ['tools/sondes/empreintes-s1c.mjs', ...args], { cwd: racine, encoding: 'utf8' });
  const lire = r => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim()); };
  const P = [racine, '--lieux', 'eveil', '--graines', '1-1', '--duree', '600'], a = lire(noeud(P)), b = lire(noeud([...P, '--sans', 'tresorMinJoueur']));
  assert.deepEqual([a.lieu, a.graine, a.empreintes.length], ['eveil', 1, 1]);
  assert.notEqual(a.empreintes[0], b.empreintes[0], 'la donnée est dans l\'empreinte');
  for (const u of [[], [racine, '--autre', '1'], [racine, '--lieux']]) assert.equal(noeud(u).status, 2);
});

test('fumée : tools/banc/gestes-s1.mjs (lot S1-1d) — le verdict de S1-01 et de S1-02 : un geste sans retour à l\'image qui suit, un des cinq sans effet, moins de 40 gestes ; usage refusé', async () => {
  const { verdict, SEUILS, CINQ, LIEUX_GESTES } = await import('../tools/banc/gestes-s1.mjs');
  assert.deepEqual([SEUILS.gestes, SEUILS.sansRetour, SEUILS.sansEffet, SEUILS.effetTics], [40, 0, 0.05, 100], 'les seuils du cahier');
  const bon = k => ({ nom: `g${k}`, famille: CINQ[k] ?? null, retour: 0, effet: 0 }), l = Array.from({ length: 40 }, (_, k) => bon(k));
  assert.deepEqual([verdict(l).s101, verdict(l).s102, verdict(l).joues], [true, true, 40]);
  assert.deepEqual([verdict(l.slice(1)).s101, verdict(l.slice(1)).s102], [false, false], '39 gestes');
  const tard = l.map((g, k) => (k === 30 ? { ...g, retour: 1 } : g)), v = verdict(tard);
  assert.deepEqual([v.s101, v.s102, v.sansRetour], [false, true, ['g30']]);
  const deux = l.map((g, k) => (k === 30 || k === 31 ? { ...g, effet: null } : g)); assert.equal(verdict(deux).s102, true, '2 sur 40 : 5 %');
  const un = l.map((g, k) => (k === 0 ? { ...g, effet: null } : g)); assert.equal(verdict(un).s102, false, 'la Morsure sans effet');
  assert.equal(verdict([...l, { nom: 'x', manque: true }]).manques.length, 1, 'un geste non joué est nommé, et non compté');
  assert.deepEqual([...LIEUX_GESTES], ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']);
  assert.equal(spawnSync(process.execPath, ['tools/banc/gestes-s1.mjs', '--lieux', 'nulle'], { cwd: racine, encoding: 'utf8', timeout: 60000 }).status, 2);
});

test('fumée : tools/banc/fenetre-s1.mjs (lot S1-1d) — fautesFenetre : la puce « P − 1 » à x 1396 pour 1400 est hors de la fenêtre, un bouton contre le bord y est ; deux panneaux qui se coupent se disent', async () => {
  const { fautesFenetre, TAILLES } = await import('../tools/banc/fenetre-s1.mjs');
  assert.deepEqual(TAILLES.map(t => [...t]), [[1400, 966], [823, 707], [369, 905]]);
  const b = (nom, x, l) => ({ nom, x, y: 10, l, h: 48 }), r = (role, x) => ({ role, x, y: 0, l: 100, h: 50 });
  const f = fautesFenetre({ boutons: [b('P − 1', 1396, 48), b('coin', 1352, 48)], places: [r('economie', 0), r('carnet', 60), r('menace', 300)], largeur: 1400, hauteur: 966 });
  assert.deepEqual([f.boutons, f.hors.map(x => x.nom), f.chevauchements], [2, ['P − 1'], [['economie', 'carnet', 40, 50]]]);
  // (contre-s1-1d.md, D1) le texte d'un cran, plus haut que lui, en sort ; un texte dedans, ou non mesuré, non
  const cran = (nom, haut, bas) => ({ ...b(nom, 0, 48), texte: { haut, bas } });
  assert.deepEqual(fautesFenetre({ boutons: [cran('déborde', 5, 63), cran('tient', 9.5, 58.5), b('sans', 0, 48)], places: [], largeur: 1400, hauteur: 966 }).debords.map(x => x.nom), ['déborde']);
});

test('fumée : tools/sondes/mutations-s1d.mjs (lot S1-1d) porte les mutations de la paire D nommées au § 4.3 (une bulle qui laisse passer le clic, le décompte du scalpel avant l\'annonce), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1d.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), ['B1', ...suite('G', 13), ...suite('X', 9), 'M1', 'M2', ...suite('P', 4), ...suite('E', 11), ...suite('C', 26)]);   // (C : contre-s1-1d.md ; sans elles jusqu'à 0c413c4)
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1d.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-s1d.mjs', racine, '--verifier', '--seules=Q9']).status, 2);
});

test('fumée : tools/sondes/mutations-s1f.mjs (lot S1-1f, décision 154) porte les mutations de « le corps n\'obéit qu\'au joueur », dont Z1 et Z12 du contrôle de la paire D, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1f.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  // (jusqu'aux corrections de la contre-épreuve : A à 6, E à 7, F à 5, G à 2, sans B ; à 3015e19, B à 3)
  assert.deepEqual(l.map(m => m.id), [...suite('A', 7), ...suite('B', 8), ...suite('C', 8), ...suite('D', 3), ...suite('E', 9), ...suite('F', 7), ...suite('G', 4), 'N1', 'Z1', 'Z12', 'S1']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1f.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/banc/t1-captures.mjs (lot S1-1e, « Montrer au client ») porte une scène par sujet du § 4.3, et ne force la riposte que pour le bras tenu : aucun lieu livré ne la porte', async () => {
  const { SCENES, RIPOSTE_FORCEE, lieuxDeScene } = await import('../tools/banc/t1-captures.mjs'), { chargerLieu } = await import('../src/logique/lieux/charger.js');
  assert.deepEqual({ ...SCENES }, { epingles: 'eveil', use: 'detour', scalpel: 'detour', tenu: 'contact', gisement: 'carmin', merci: 'contact', fin: null });
  const lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'].map(n => [n, JSON.parse(readFileSync(new URL(`../src/logique/lieux/${n}.json`, import.meta.url), 'utf8'))]));
  for (const [n, l] of Object.entries(lieux)) assert.equal(l.riposte10, undefined, n);
  for (const s of Object.keys(SCENES)) assert.equal(lieuxDeScene(lieux, s).contact.riposte10, s === 'tenu' ? RIPOSTE_FORCEE : undefined, s);
  assert.equal(lieux.contact.riposte10, undefined, 'la donnée du lieu reste intacte');
  chargerLieu(lieuxDeScene(lieux, 'tenu').contact, { graine: 1 });
});

test('fumée : tools/conteneur.mjs --images finies (lot S1-1e) : une image n\'est demandée qu\'une fois la précédente dessinée ; une autre valeur, à l\'option ou à la variable IMAGES, est refusée avant d\'ouvrir le navigateur (code 2)', async () => {
  const lancer = (args, IMAGES) => spawnSync(process.execPath, ['tools/conteneur.mjs', 'aucun.mjs', ...args], { cwd: racine, encoding: 'utf8', timeout: 60000, env: { ...process.env, IMAGES } });
  for (const r of [lancer(['--images', 'rapides'], ''), lancer([], 'rapides')]) assert.deepEqual([r.status, r.stderr.trim()], [2, 'images : libres ou finies']);
  // le script posé dans la page, joué ici sur une toile fabriquée : l'ordre des appels
  const source = /const IMAGES_FINIES = `([\s\S]*?)`;/.exec(readFileSync(new URL('../tools/conteneur.mjs', import.meta.url), 'utf8'))[1], fil = [], minuteurs = [];
  class HTMLCanvasElement { getContext() { return { getParameter: () => null, bindFramebuffer() {}, readPixels() { fil.push('dessinée'); } }; } }
  const window = {}; new Function('window', 'HTMLCanvasElement', 'setTimeout', 'performance', 'reportError', source)(window, HTMLCanvasElement, f => minuteurs.push(f), { now: () => 5 }, e => { throw e; });
  new HTMLCanvasElement().getContext('webgl2');
  let n = 0; const image = t => { fil.push(`image ${++n}`); assert.equal(t, 5); if (n < 3) window.requestAnimationFrame(image); };
  window.requestAnimationFrame(image); window.cancelAnimationFrame(window.requestAnimationFrame(() => fil.push('annulée')));
  while (minuteurs.length) { assert.equal(minuteurs.length, 1, 'une seule image en attente'); minuteurs.shift()(); }
  assert.deepEqual(fil, ['image 1', 'dessinée', 'image 2', 'dessinée', 'image 3', 'dessinée']);
});

test('fumée : tools/sondes/mutations-s1e.mjs (lot S1-1e) porte les mutations des politiques, de la ligne d\'état, de la bulle du Délié et les survivantes des deux contre-épreuves (L4 à L6, L9, L13 à L15, X2, M3 ; Z7 à Z27 et T1 à T10, finitions de T1), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s1e.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), [...Array.from({ length: 13 }, (_, k) => `P${k + 1}`), 'O2a', 'O2b', 'O5a', 'O5b', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'Z7', 'Z27', 'Z8', 'Z9', 'Z15', ...Array.from({ length: 10 }, (_, k) => `T${k + 1}`), 'L4', 'L5', 'L6', 'L9', 'L13', 'L14', 'L15', 'X2', 'X2s', 'X2r', 'M3']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s1e.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-155.mjs (corrections de S1-1 après le joueur neuf, décision 155) porte au moins une mutation par défaut, D1 à D9, H et N, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-155.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual([...new Set(l.map(m => m.id.replace(/[a-z]$/, '')))], ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'H1', 'N1']); assert.equal(l.length, 33);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-155.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-157.mjs (la visée là où c\'est dessiné, décision 157) porte la visée (V), le toucher déjà appelé (T), le recousage (R), la faim (F) et la Lame (L), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-157.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), ['V1', 'V2', 'V3', 'V4', 'T1', 'T2', 'T3', 'T4', 'T5', 'R1', 'R2', 'R3', 'R4', 'F1', 'F2', 'F3', 'F4', 'F5', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10',
    'B1', 'B2', 'B3', 'B4', 'B5', 'P1', 'P2', 'P3', 'P4', 'K1', 'K2', 'K3', 'K4', 'K5', 'N1', 'N2', 'N3', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S10', 'S7', 'S8', 'S9']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-157.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-159.mjs (la parade d\'un Dévorer annoncé et la carte de défaite de Premier contact, décision 159) porte la règle (C), l\'alerte (E) et la carte (B), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-159.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-159.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-160.mjs (un ordre donné n\'est jamais perdu, décision 160) porte les jetons en route (J), la Lame (L), la feuille de [Lever] (F), l\'Appel qui attend (P), la barre (G), [Confirmer] (B), la carte d\'un flocon (I) et celle de la victoire (V), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-160.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(l.map(m => m.id), ['J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7', 'J8', 'J9', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'F1', 'P1', 'P2', 'P3', 'P4', 'G1', 'B1', 'B2', 'I1', 'I2', 'I3', 'I4', 'I5', 'V1', 'V2', 'V3']);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-160.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-162.mjs (Azur dangereuse, plusieurs façons de la battre, décision 162) porte la conduite (A), le siège (S), la trame (T), l\'écran (E) et les joueurs d\'essai (J), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-162.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...rangs('A', 8), ...rangs('S', 2), ...rangs('T', 4), ...rangs('E', 14), ...rangs('J', 11)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-162.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-171.mjs (Azur voit venir, décision 171) porte la hâte (A), l\'Appel gardé (C), l\'approche du Scripté (D), les cœurs (E, F) d\'abord chez elle (G) et pas d\'Appel sans effet (H), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-171.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...rangs('A', 17), ...rangs('C', 5), ...rangs('D', 8), ...rangs('E', 8), ...rangs('F', 6), ...rangs('G', 11), ...rangs('H', 2)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-171.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/promesses-rivales.mjs (décision 162 a et f) — chaque Morsure, Poussée ou coupe annoncée par une rivale est faite, refusée avec sa raison, tombée ou finie ; le résumé les compte par genre', async () => {
  const { mesurerPromesses, resumer } = await import('../tools/sondes/promesses-rivales.mjs');
  const l = mesurerPromesses(1, { joueur: 'inerte', duree: 300 });
  assert.deepEqual([l.graine, l.joueur, l.lieu, l.issue.tic <= 300], [1, 'inerte', 'contact', true]); assert.ok(Array.isArray(l.annonces));
  const faux = [{ joueur: 'naif', issue: { etat: 'gagne' }, annonces: [{ genre: 'coupe', sort: 'faite' }, { genre: 'coupe', sort: 'hors territoire' }, { genre: 'morsure', sort: 'faite' }] }, { joueur: 'naif', issue: { etat: 'perdu' }, annonces: [{ genre: 'coupe', sort: 'faite' }] }];
  assert.deepEqual(resumer('naif', [...faux, l]), { resume: true, joueur: 'naif', parties: 2, gagnees: 1, coupe: { faite: 2, 'hors territoire': 1 }, morsure: { faite: 1 } });
  assert.throws(() => mesurerPromesses(1, { joueur: 'triche' }), /joueur/);
});

test('fumée : tools/banc/epingles-s1f.mjs (lot S1-1f, 154 d) vise un flocon et deux places du sol libres de mur à Premier contact, aux trois tailles, au repos, en attente et posées', async () => {
  const { TAILLES, INSTANTS, cibles } = await import('../tools/banc/epingles-s1f.mjs'), { mondeDe, creerPartie } = await import('../src/jeu/partie.js');
  assert.deepEqual([TAILLES.map(t => [...t]), [...INSTANTS]], [[[1400, 966], [823, 707], [369, 905]], ['repos', 'attente', 'poses']]);
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/contact.json', import.meta.url), 'utf8')), M = mondeDe(creerPartie(lieu, { graine: 1 })), c = cibles(lieu);
  assert.equal(c.length, 3); assert.ok(lieu.gisements.some(g => g.x === c[0][0] && g.y === c[0][1]), 'la première est un flocon');
  for (const [x, y] of c) assert.deepEqual([M.mur[y * M.L + x], M.proprio[y * M.L + x] === 1], [0, false], `${x}, ${y}`);
});

test('155 c : fumée de coeur-fixe-s1.mjs — les deux règles aux deux joueurs, 600 tics d\'Éveil ; le jugement suit la règle écrite', async () => {
  const e = lancer('coeur-fixe-s1.mjs', '--lieux', 'eveil', '--graines', '1-1', '--duree', '600', '--json'); assert.equal(e.code, 0, e.erreur);
  const parties = e.lignes.filter(l => !l.resume && !l.verdict), fixe = parties.filter(l => l.regle === 'fixe');
  assert.deepEqual(parties.map(l => [l.joueur, l.regle]), [['scripte', 'marche'], ['scripte', 'fixe'], ['ecran', 'marche'], ['ecran', 'fixe']]);
  assert.ok(fixe.every(l => l.pasFaim === 0), 'en place, aucun pas'); assert.ok(e.lignes.at(-1).verdict);
  const { juger } = await import('../tools/sondes/coeur-fixe-s1.mjs');
  const l = (joueur, regle, graine, ticGagne) => ({ lieu: 'detour', joueur, regle, graine, gagnee: ticGagne !== null, ticGagne });
  const de = (a, b) => juger([l('scripte', 'marche', 1, 1000), l('scripte', 'fixe', 1, a), l('ecran', 'marche', 1, 1000), l('ecran', 'fixe', 1, b)], 'detour').adoptee;
  assert.deepEqual([de(1150, 1150), de(1151, 1000), de(1000, 1151), de(null, 1000)], [true, false, false, false], '15 % au plus, aucune victoire du Scripté perdue');
  assert.equal(lancer('coeur-fixe-s1.mjs', '--lieux', 'carmin').code, 2);
});

test('155 f : fumée de arrivees-155.mjs — les ordres du joueur neuf au Détour : chaque épingle atteinte l\'est par une cellule de son corps relié', () => {
  const e = lancer('arrivees-155.mjs', '--joueur', 'neuf', '--detail'); assert.equal(e.code, 0, e.erreur);
  const [r, ...detail] = e.lignes;
  assert.equal(r.joueur, 'neuf'); assert.equal(detail.length, r.atteintes); assert.ok(r.etendues >= 10);
  assert.equal(r.occupees, r.etendues); assert.equal(r.reliees, r.etendues);
  assert.equal(detail.filter(d => d.trou !== null).length, r.trous);
  assert.equal(lancer('arrivees-155.mjs', '--joueur', 'neuf', '--lieux', 'eveil').code, 2);
});

test('155 e : fumée de etiquettes-155.mjs — Premier contact, les ordres du joueur neuf, 600 tics : une image par seconde', async () => {
  const { mesurerEtiquettes } = await import('../tools/sondes/etiquettes-155.mjs'), r = mesurerEtiquettes(11, { joueur: 'neuf', duree: 600 });
  assert.equal(r.images, 60); assert.equal(r.detail.length, 60); assert.equal(r.azur, 60); assert.deepEqual(Object.keys(r.azurSur), ['epingle', 'flocon', 'combat']);
  assert.equal(lancer('etiquettes-155.mjs', '--joueur', 'autre').code, 2);
});

test('163 a : fumée de viser-163.mjs — sept ordres ratés, trois scènes, un tirage reproductible, ce qui passe avant Azur et ce qu\'un geste a fait ; hors de la page, la sonde se refuse', async () => {
  const V = await import('../tools/sondes/viser-163.mjs');
  assert.deepEqual(V.RATES.map(r => [r.graine, r.tic, r.de === undefined]), [[13, 1286, false], [13, 1296, false], [13, 1563, false], [14, 2393, false], [14, 2463, false], [14, 2465, true], [14, 2602, false]]);
  // l'ordre raté n'est pas dans ce qu'on rejoue avant lui : c'est le geste qui doit le donner
  for (const r of V.RATES) assert.ok(V.ordresAvant(r.graine, r.tic).every(([t, c]) => t <= r.tic && !(t > r.tic - 1 && c.type === 'appeler' && c.x === r.alors[0] && c.y === r.alors[1])), r.nom);
  assert.deepEqual(V.SCENES.map(s => s.nom), ['fil mince', 'masse épaisse', 'front au contact']);
  assert.deepEqual([V.quantile([1, 2, 3, 4], 0.5), V.quantile([1, 2, 3, 4], 1), V.quantile([], 0.5)], [3, 4, null]);
  const a = V.tirage(163), b = V.tirage(163), l = Array.from({ length: 100 }, a); assert.deepEqual(l, Array.from({ length: 100 }, b));
  assert.ok(l.every(v => v >= 0 && v < 1) && new Set(l).size === 100);
  const q = (ep, jo, az, fl = false) => V.avantElle({ ep, jo, az, fl }, 3);
  assert.deepEqual([q(3, 9, 1), q(4, 9, 1), q(9, 0.5, 1), q(9, 1, 1), q(9, 9, 1, true)], ['epingle', null, 'joueur', null, 'flocon']);
  const e = (avant, apres) => V.effet({ n: 0, ...avant }, { n: 0, ...apres });
  assert.deepEqual([e({}, { question: 'mordre' }), e({}, { feuille: 'rivale' }), e({}, { n: 1, dernier: 'appeler' }), e({}, { question: 'appel' }), e({}, { feuille: 'gisement' }), e({}, {})],
    ['morsure', 'azur', 'appel', 'appel demandé', 'feuille gisement', 'rien']);
  assert.equal(lancer('viser-163.mjs').code, 2);
});

test('163 a : fumée de morsure-loin-163.mjs — le premier ordre raté, rejoué 2 tics : la Morsure vise une cellule d\'Azur et prend son jeton, à plus de 10 cellules du corps', async () => {
  const { rejouer } = await import('../tools/sondes/morsure-loin-163.mjs'), { RATES } = await import('../tools/sondes/viser-163.mjs');
  const r = rejouer(RATES[0], 2); assert.deepEqual([r.cible, r.posee, typeof r.pareilles], [[72, 56], true, 'boolean']); assert.ok(r.pres > 10 && r.touche > 0, JSON.stringify(r));
  assert.equal(lancer('morsure-loin-163.mjs', '--duree', 'x').code, 2);
});

test('fumée : tools/sondes/mutations-163a.mjs (viser juste, décision 163, lot A) porte la rivale visée où on la voit (A), le flocon couvert (B), les étiquettes (C), le trait de Lame (D), « D\'abord » et le prix de la Poussée (E), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-163a.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...rangs('A', 12), ...rangs('B', 4), ...rangs('C', 9), ...rangs('D', 2), ...rangs('E', 4)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-163a.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('163-3 : fumée de journaux-163.mjs — l\'automate à l\'écran joue 900 tics d\'Éveil ; les mots de la carte montrés au contrôle ne changent pas son journal ; un lieu à rivale est refusé', async () => {
  const { jouer } = await import('../tools/sondes/journaux-163.mjs'), a = jouer('eveil', 1, { duree: 900 }), b = jouer('eveil', 1, { duree: 900, etiquettes: true });
  assert.ok(a.ordres > 0, JSON.stringify(a)); assert.ok(b.mots > 0, JSON.stringify(b)); assert.equal(a.journal.length, 64);
  assert.deepEqual([b.ordres, b.journal, b.empreinte], [a.ordres, a.journal, a.empreinte]);
  assert.equal(lancer('journaux-163.mjs', '--lieux', 'contact').code, 2);
});
