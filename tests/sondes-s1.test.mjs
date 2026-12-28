// Sprint S1, lot S1-1a : les fumées des deux sondes du lot (docs/v2/s1/SPEC.md § 0.4 et § 4.9, S1-08 et S1-10), celles dont
// le rapport cite les chiffres. Une partie courte de chaque mode, en ligne de commande et par l'API.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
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
  // (refondu, décision 199 b : l'Appel en (72, 30) y va droit et l'atteint ; celui en (40, 30), derrière A, s'use. Forme d'avant : '68,52', '72,30')
  const base = ['--lieu', 'eveil', '--graines', '1-1', '--tic', '300', '--cibles', '68,52', '40,30', '--duree', '1500', '--json'];
  const donnee = lancer('file-appels-s1.mjs', ...base), autre = lancer('file-appels-s1.mjs', ...base, '--usure', '20');
  assert.equal(autre.code, 0, autre.erreur);
  // (refondu, décision 278 a, lot T2b-28 : B, qui attend son tour derrière A, ne s'use plus ; à 300 tics les deux arrivent, à 20 les deux s'éteignent. Forme d'avant : '--usure', '450', et B usée sous 300, plus tard ou jamais sous 450)
  assert.deepEqual([donnee.lignes[0].usure, autre.lignes[0].usure], [300, 20]);
  // Refondu au lot S1-1f (décision 154 g : « d'abord » suspend l'usure des autres, A n'y est plus jamais usée) : la même partie sans
  // « d'abord », où B, la moins servie, est usée à 300 tics sans progrès ; sous 450, elle l'est plus tard ou jamais. Forme d'avant : `base`
  // avec '--dabord', et « d'abord sur B : A, privée de service, est usée à 300 tics sans progrès » lue sur res[0].usee.
  assert.ok(donnee.lignes[0].res.every(r => r.usee === null && r.atteint !== null), JSON.stringify(donnee.lignes[0]));
  assert.ok(autre.lignes[0].res.every(r => r.usee !== null && r.atteint === null), JSON.stringify(autre.lignes[0]));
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
  // (refondu, lot T2b-1a, décisions 182 a et 191 a : il le fait de nouveau à la graine 1, plus à la 10. Forme d'avant : « '10-10' »)
  // (refondu, décision 199 b : l'Appel va droit, et il ne le fait plus à la graine 1 ; de 1 à 10, à la graine 6. Forme d'avant : « '1-1' »)
  const e = lancer('merci-contact-v1.mjs', '--graines', '6-6', '--joueurs', 'naif', '--json'); assert.equal(e.code, 0, e.erreur);
  const n = e.lignes[0];
  assert.deepEqual([n.merci, n.voie, n.siege], [true, 'siege', 'sansBreche'], JSON.stringify(n));
});

// Lot S1-1b : la mesure de la riposte (S1-15) et du siège se fait en surchargeant les données du lieu, sans les changer.
test('S1-16 (b) : merci-contact-v1.mjs joue le naïf avec Tenir (naifTenir) — une épingle Tenir au moins posée par ses gestes ; le naïf sans Tenir n\'en pose aucune', () => {
  // (refondu, lot T2b-9, décision 215 d : les parties changent. Forme d'avant : graine 1 ; une structure y passe maintenant sous le doigt du naïf au tic 3539, et une Morsure y manque, ce qui arrivait
  // déjà avant le lot aux graines 8, 13 et 23)
  const r = lancer('merci-contact-v1.mjs', '--graines', '2-2', '--joueurs', 'naif,naifTenir', '--json'); assert.equal(r.code, 0, r.erreur);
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
test('S1-03 : fumée de ruptures-s1c.mjs — au Détour, graine 6, 6 000 tics, chaque `delie` a sa rupture, dans les dix tics d\'avant, et sa cause ; lieu ou graines invalides refusés', () => {
  // (refondu à la tâche S1-2c3 : la graine 2 avant ; depuis la décision 161 k son corps ne se rompt plus dans ces 2 400 tics)
  // (refondu, lot T2b-1a, décision 182 a : les Poussées du Scripté font leur chemin, et aucune graine de 1 à 9 n'a plus de part déliée en 2 400 tics ; sur 6 000, la graine 2 a trois ruptures
  // et trois parts déliées. Forme d'avant : graine 3, 2 400 tics)
  // (refondu, décision 199 b : les Appels vont droit, la partie de la graine 2 n'a plus de rupture ; celle de la graine 6 en a trois. Forme d'avant : '2-2', et 2)
  const r = lancer('ruptures-s1c.mjs', '--lieux', 'detour', '--graines', '6-6', '--duree', '6000'); assert.equal(r.code, 0, r.erreur);
  const [p, s] = r.lignes;
  assert.deepEqual([p.lieu, p.graine, s.resume, s.parties], ['detour', 6, true, 1]);
  assert.ok(p.ruptures >= 1 && p.delies >= 1, JSON.stringify(p));
  assert.deepEqual([p.apparies, p.sansRupture], [p.delies, 0], JSON.stringify(p));
  assert.equal(Object.values(p.causes).reduce((a, b) => a + b, 0), p.ruptures);
  assert.equal(lancer('ruptures-s1c.mjs', '--graines', '2-1').code, 2);
  // Premier contact, graine 5 : une cellule d'Azur née au coin d'un pas en diagonale sépare un morceau, sans aucune mort (graine 5
  // avant la décision 155 f, qui change le cours des parties : l'épingle posée sur la part déliée la fait recoudre ; graine 14 depuis la
  // décision 162, qui change celles de Premier contact, au tic 1 107 ; 7 entre les deux ; graine 9 depuis la décision 161 k, au tic 1 475 ;
  // graine 2 depuis la conduite d'Azur de 171, réunie ici, au tic 1 238 ; graine 5 depuis la décision 199 b, l'Appel va droit, quatorze cellules au tic 1 161)
  const f = lancer('ruptures-s1c.mjs', '--lieux', 'contact', '--graines', '5-5', '--duree', '1500', '--fermetures'); assert.equal(f.code, 0, f.erreur);
  assert.ok(f.lignes[0].fermetures.length >= 1 && f.lignes[0].fermetures.every(l => l.length === 3 && l[1] > 0), JSON.stringify(f.lignes[0]));
});

test('§ 2.15 : fumée de poussees-s1c.mjs — le journal gelé du Détour, graine 3, a une Poussée du joueur, partie d\'un trésor de 15 S, sous un seuil de 1 000 et non de 5 ; en Scripté, une ligne par partie ; sans mode, refusé', () => {
  // (refondu, lot T2b-1a, décision 182 a et b : les journaux du J2 sont refaits, et celui de la graine 1 n'a plus de Poussée, son bras étant déjà à l'épingle ; la sonde lit le trésor au
  // départ, l'événement portant maintenant le prix du chemin. Forme d'avant : j2-detour-g1.json, deux Poussées, aucune sous 5 S, toutes deux sous 1 000)
  const j = lancer('poussees-s1c.mjs', '--journaux', '--fichier', 'j2-detour-g3.json'); assert.equal(j.code, 0, j.erreur);
  assert.deepEqual(j.lignes, [{ fichier: 'j2-detour-g3.json', lieu: 'detour', graine: 3, poussees: 1, sousSeuil: [] }]);
  const h = lancer('poussees-s1c.mjs', '--journaux', '--fichier', 'j2-detour-g3.json', '--seuil', '1000'); assert.deepEqual(h.lignes[0].sousSeuil.map(x => x[1]), [15]);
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
  // (lot T2b-4, décision 206 d : la bulle est en bas) B2 est sortie avec son code ; forme d'avant : suite('B', 8) entière
  assert.deepEqual(l.map(m => m.id), [...suite('A', 7), ...suite('B', 8).filter(i => i !== 'B2'), ...suite('C', 8), ...suite('D', 3), ...suite('E', 9), ...suite('F', 7), ...suite('G', 4), 'N1', 'Z1', 'Z12', 'S1']);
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
  // (lot T2b-4, décision 206 d : la bulle est en bas) N2, N6 et T4 sont sorties avec leur code ; forme d'avant : N1 à N6 et T1 à T10 entières
  assert.deepEqual(l.map(m => m.id), [...Array.from({ length: 13 }, (_, k) => `P${k + 1}`), 'O2a', 'O2b', 'O5a', 'O5b', 'N1', 'N3', 'N4', 'N5', 'Z7', 'Z27', 'Z8', 'Z9', 'Z15', ...Array.from({ length: 10 }, (_, k) => `T${k + 1}`).filter(i => i !== 'T4'), 'L4', 'L5', 'L6', 'L9', 'L13', 'L14', 'L15', 'X2', 'X2s', 'X2r', 'M3']);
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
    'B1', 'B2', 'B3', 'B4', 'B5', 'P1', 'P2', 'P3', 'P4', 'K1', 'K2', 'K3', 'K4', 'K5', 'N1', 'N2', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S10', 'S7', 'S8', 'S9']);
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

test('fumée : tools/sondes/mutations-s2e.mjs (tâche S1-2e, « les causes », décision 172 c) porte les six points — la prévision (P), la Lame (L), à qui ce qui s\'use (U), le gain (G), les restes (R), la flèche du cœur (C) — ce que les captures ont montré (V), les mots de la décision 181 (D), les décisions 183 (F), 184 (E), 185 (H) et 187 (K), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  // (refondu, décision 187 : la série K, seize sabotages de S1-2g ; forme d'avant : la liste s'arrêtait à H6)
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2e.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...rangs('P', 12), ...rangs('L', 16), ...rangs('U', 10), ...rangs('G', 12), ...rangs('R', 11), ...rangs('C', 9), ...rangs('V', 7), ...rangs('D', 10), ...rangs('E', 23), ...rangs('F', 33), ...rangs('H', 6), ...rangs('K', 16)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2e.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mot-coeur-183.mjs (décision 183 d) — graine 22, de 0:59 à 1:23, « Plus rien à manger ici » serait faux cinq pouls sur cinq (le flocon de départ, sous le cœur, garde 125 à 170 unités) ; « Peu de sucre arrive ici » y est vrai', async () => {
  const { compterMot, PARTIES } = await import('../tools/sondes/mot-coeur-183.mjs');
  assert.deepEqual(PARTIES, [['d', 13], ['d', 14], ['e', 21], ['e', 22]]);
  const s = compterMot('e', 22, { fin: 860 }), c = s.cas.filter(([t]) => t >= 590);
  assert.deepEqual([s.peu, c.map(([t]) => t)], [s.dits, [599, 659, 719, 779, 839]]); assert.ok(c.every(([, q]) => q >= 120 && q <= 175), JSON.stringify(s.cas));
});

test('fumée : tools/sondes/arret-183.mjs (décision 183) juge un Appel arrêté, par la règle et à vol d\'oiseau, et ce que l\'écran en dit au même tic', async () => {
  const { CAUSES, jugerPartie, journalDePlan, trancheFermee } = await import('../tools/sondes/arret-183.mjs');
  // (refondu, décision 190 b : « l'épingle 2 passe d'abord », septième cause ; forme d'avant : `['coupe', 'plaie', 'rivale', 'mur', 'usure', 'sucre']`)
  assert.deepEqual(CAUSES, ['coupe', 'plaie', 'rivale', 'mur', 'usure', 'dabord', 'sucre']);
  // (190 a) une tranche dont la cause est « sucre » se compte sur vingt secondes, les autres sur dix ; forme d'avant : dix pour toutes
  assert.deepEqual([[99, 'plaie'], [100, 'plaie'], [100, 'sucre'], [199, 'sucre'], [200, 'sucre'], [101, 'dabord']].map(a => trancheFermee(...a)), [false, true, false, false, true, true]);
  // graine 13 du quatrième joueur neuf, de 0:00 à 4:20 : son Appel de 3:12, arrêté par une plaie
  // (refondu, décision 186 i : Azur y rend ses ordres du jour ; forme d'avant : `jugerPartie(13, neuf, 2600)`, Azur décidant encore)
  const d = JSON.parse(readFileSync(`${racine}tests/donnees/neuf-d-contact-13.json`, 'utf8')), neuf = d.ordres.map(([tic, commande]) => ({ tic, commande })), R = jugerPartie(13, neuf, 2600, d.azur);
  const plaies = R.tranches.filter(x => x.n === 15 && x.juge === 'plaie');
  assert.ok(plaies.length >= 2 && plaies.every(x => x.ecran === 'plaie' && x.t > 2200 && x.t < 2600), JSON.stringify(R.tranches));
  // (refondu, décision 187 a : un mot cède après deux secondes de lecture si la vraie cause demande autre chose ; forme d'avant : `R.courts.length === 0`, un pouls plein)
  assert.ok(R.courts.every(([, , t]) => t >= 20), JSON.stringify(R.courts)); assert.ok(R.montres >= 5 && R.neufs.plaie[0] >= 1 && R.neufs.plaie[1] === 0, JSON.stringify(R.neufs));
  assert.equal(typeof journalDePlan, 'function');
});

test('fumée : tools/sondes/etat-identique.mjs (décision 185) — deux mondes du même journal sont pareils à l\'octet, trame écrite ; un octet changé se voit', async () => {
  const { charger, comparerPartie, ecartMondes } = await import('../tools/sondes/etat-identique.mjs'), A = await charger(racine);
  const r = comparerPartie(A, A, 21, [], 40); assert.deepEqual([r.tics, r.ecart], [40, null]);
  const [a, b] = [0, 1].map(() => { const P = A.creerPartie(A.lireLieu('contact'), { graine: 21 }); A.avancerPartie(P, 5); return A.mondeDe(P); });
  assert.equal(ecartMondes(a, b), null); b.cicatrice[700] = 3; assert.equal(ecartMondes(a, b), 'monde.cicatrice'); b.cicatrice[700] = 0;
  b.etat.gisementsReveles[1] ^= 1; assert.equal(ecartMondes(a, b), 'monde.etat');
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

test('S1-20 : fumée de route-s1.mjs --fourche — Le détour, graine 1, sans Route et avec la Route de l\'est : la première remplace l\'Appel du tic 0 vers la tache riche ; le jugement suit la règle écrite (plus de 5 % d\'écart des moyennes, aucune option la meilleure dans plus de 70 % des graines)', async () => {
  const e = lancer('route-s1.mjs', '--fourche', '--lieu', 'detour', '--graines', '1-1', '--options', 'sans,est', '--duree', '300', '--json'); assert.equal(e.code, 0, e.erreur);
  const [sans, est, r] = e.lignes;
  assert.deepEqual([sans.option, est.option, sans.lieu, est.graine], ['sans', 'est', 'detour', 1]);
  assert.equal(sans.route, null); assert.deepEqual([est.route.pose, est.route.jalons.slice(0, 2), est.route.refus], [0, [[80, 38], [68, 64]], 0], JSON.stringify(est.route));
  // (corrigé avec le code : la cible de l'Appel remplacé est le centre de la tache riche, floue, non le centre de F3, (57, 72))
  const [fx, fy] = est.route.jalons[2]; assert.ok(Math.hypot(fx - 57, fy - 72) <= 6, `${fx}, ${fy}`);
  assert.equal(r.resume, true);
  const { jugerFourche } = await import('../tools/sondes/route-s1.mjs');
  const l = (option, graine, score) => ({ lieu: 'lampe', option, graine, score, biomasse: 100 }), lot = f => [...Array(20)].flatMap((_, g) => [l('sans', g + 1, 1), l('route', g + 1, f(g))]);
  // la moyenne monte de 10 % et la Route l'emporte dans 12 graines sur 20 ; dans 15 sur 20, elle domine ; à 4 %, elle ne compte pas
  assert.deepEqual([lot(g => (g < 12 ? 1.25 : 0.9)), lot(g => (g < 15 ? 1.25 : 0.9)), lot(g => (g < 12 ? 1.1 : 0.95))].map(x => jugerFourche(x).tient), [true, false, false]);
  const j = jugerFourche(lot(g => (g < 12 ? 1.25 : 0.9))); assert.deepEqual([j.meilleure.route, j.meilleure.sans, j.graines], [12, 8, 20]);
  assert.throws(() => jugerFourche(lot(() => 1).slice(1)), /graine 1/);
  assert.equal(lancer('route-s1.mjs', '--fourche', '--lieu', 'eveil').code, 2);
});

test('S1-20 et D2 de contre-s1-2a1.md : route-s1.mjs --agreger juge « l\'ordre contre son absence », chaque Route seule contre « sans », et non toutes les options réunies — La lampe, trois options, 20 graines : la réunion tiendrait (part 65 %), aucune des deux paires ne tient ; le tic où le flocon du but est tenu se publie de même, sans verdict', async () => {
  const releve = 'docs/v2/s1/releves/s2a1-fourche-lampe.jsonl', e = lancer('route-s1.mjs', '--agreger', releve, '--json'), r = e.lignes[0];
  assert.equal(e.code, 1, 'La lampe ne tient pas'); assert.deepEqual([r.lieu, r.tient, r.part], ['lampe', false, 0.65]);
  assert.deepEqual([r.paires.est, r.paires.tour].map(p => [p.ecart, p.meilleure, p.part, p.tient]), [[0.1162, { sans: 17, route: 3 }, 0.85, false], [0.1062, { sans: 16, route: 4 }, 0.8, false]]);
  // le tic du but au Détour (la métrique proposée au § 7 du rapport) : jamais tenu vaut la fin du lieu
  const d = lancer('route-s1.mjs', '--agreger', 'docs/v2/s1/releves/s2a1-fourche-detour.jsonl', '--json').lignes[0];
  assert.deepEqual([d.paires.est.cible, d.paires.ouest.cible].map(c => [c.meilleure, c.part]), [[{ sans: 2, route: 18 }, 0.9], [{ sans: 3, route: 17 }, 0.85]]);
  assert.ok(d.paires.est.cible.ecart > 0.2 && d.paires.ouest.cible.ecart > 0.2, JSON.stringify(d.paires));
  // deux Routes qui tiennent chacune ; l'une des deux perd ; sans l'option « sans », il n'y a rien à comparer
  const { jugerFourche } = await import('../tools/sondes/route-s1.mjs');
  const lot = (...f) => [...Array(20)].flatMap((_, g) => [{ lieu: 'lampe', option: 'sans', graine: g + 1, score: 1, biomasse: 100 }, ...f.map((h, k) => ({ lieu: 'lampe', option: `r${k}`, graine: g + 1, score: h(g), biomasse: 100 }))]);
  const bonne = g => (g < 12 ? 1.25 : 0.9), autre = g => (g < 8 ? 0.9 : 1.25), mauvaise = g => (g < 17 ? 0.8 : 1.3);
  assert.deepEqual([lot(bonne, autre), lot(bonne, mauvaise), lot(bonne, autre).filter(l => l.option !== 'sans')].map(l => jugerFourche(l).tient), [true, false, false]);
});

test('S1-17 : fumée de route-s1.mjs --refus — des Routes au sort, un jalon refusé est dit avec son rang et sa raison par la commande et par l\'aperçu, n sur n', () => {
  const e = lancer('route-s1.mjs', '--refus', '40', '--lieu', 'dedale', '--graines', '1-1', '--json'); assert.equal(e.code, 0, e.erreur);
  const r = e.lignes.at(-1); assert.equal(r.routes, 40); assert.deepEqual([r.accords, r.nommes], [40, r.refusees]);
  assert.ok(r.refusees >= 5 && r.horsDePortee >= 1, JSON.stringify(r));
});

test('S1-2a1 : fumée de route-s1.mjs --couloir — deux bras au Détour, une Route qui finit près du second : la part des cellules nées loin de son chemin, sous un couloir de rayon 6 et sans couloir', () => {
  // (refondu, décision 199 b : hors de son chemin, une case d'une Route coûte deux fois plus, et le couloir n'a presque plus rien à retenir : aucune des deux ne s'égare. Ce qu'il retenait se
  // lit sous la règle d'avant. Forme d'avant : la seule paire, a.loin < b.loin)
  for (const options of [[], ['--sans-droit']]) {
    const e = lancer('route-s1.mjs', '--couloir', '6,sans', '--lieu', 'detour', '--graines', '1-1', '--json', ...options); assert.equal(e.code, 0, e.erreur);
    const [a, b] = e.lignes; assert.deepEqual([a.rayon, b.rayon], [6, null]);
    assert.ok(a.jalons.length >= 3 && a.fin !== null, JSON.stringify(a));
    assert.ok(a.nees > 0 && (options.length === 0 ? a.loin <= 0.03 && b.loin <= 0.03 : a.loin < b.loin), JSON.stringify([a, b]));
  }
});

test('fumée : tools/sondes/mutations-s2a1.mjs (tâche S1-2a1) porte les mutations de la Route et du champ ordre (§ 2.6, § 2.8), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2a1.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.ok(l.length >= 20, `${l.length} mutations`); assert.equal(new Set(l.map(m => m.id)).size, l.length);
  for (const id of ['R1', 'R2', 'R3', 'R4', 'O1', 'T1', 'A1', 'L1']) assert.ok(l.some(m => m.id === id), id);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2a1.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('S1-2a1 : fumée de route-s1.mjs --cout — l\'aperçu, le jugement des jalons et le champ d\'un jalon, en millisecondes, à côté du champ d\'un Appel ; la partie n\'en est pas changée', () => {
  const e = lancer('route-s1.mjs', '--cout', '20', '--lieu', 'detour', '--graines', '1-1', '--json'); assert.equal(e.code, 0, e.erreur);
  const [r] = e.lignes; assert.deepEqual([r.cout, r.lieu, r.graine, r.fois, r.jalons, r.intacte], [true, 'detour', 1, 20, 3, true], JSON.stringify(r));
  for (const n of ['apercu', 'jugement', 'champRoute', 'champAppel']) assert.ok(r[n].mediane > 0 && r[n].p95 >= r[n].mediane, `${n} : ${JSON.stringify(r[n])}`);
  assert.ok(r.cellules >= 50);   // (corrigé avec le code : 100 était deviné ; la scène en compte 75 au tic 900)
});

test('S1-20 : la fourche de route-s1.mjs à La lampe joue aussi « tour », une Route autour du disque annoncé (docs/v2/s1/SPEC.md § 1) : aucune cellule de son chemin n\'entre dans le disque (rayon 4 autour de F3)', async () => {
  const { OPTIONS } = await import('../tools/sondes/route-s1.mjs'), { apercuRoute } = await import('../src/interface/route.js'), { creerLecteur } = await import('../src/interface/lecteur-trame.js');
  const { creerPartie, avancerPartie, prendreTrame } = await import('../src/jeu/partie.js'), lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/lampe.json', import.meta.url), 'utf8'));
  const f = lieu.gisements[lieu.observateur.lampe.gisement], tour = OPTIONS.lampe.tour; assert.ok(Array.isArray(tour), 'l\'option existe');
  const P = creerPartie(lieu, { graine: 1 }); avancerPartie(P, 1800);
  const vue = creerLecteur().lire(prendreTrame(P).buffer), a = apercuRoute(vue, tour); assert.equal(a.refus, null, JSON.stringify(a.refus)); assert.equal(a.complete, true);
  const pres = Math.min(...a.chemin.map(i => Math.hypot(i % vue.W - f.x, Math.floor(i / vue.W) - f.y))); assert.ok(pres > lieu.observateur.lampe.rayon, `le chemin passe à ${pres.toFixed(1)} cellules du centre`);
});

test('fumée : tools/sondes/campagne-s1.mjs — la campagne 4 du Scripté jusqu\'à Éveil, à l\'état porté : une ligne par lieu, l\'issue, le tic et les tics des Lames ; une fin écrite change la fin du dernier lieu ; usage refusé', () => {
  const r = lancer('campagne-s1.mjs', '--graine', '4', '--jusqua', 'eveil'); assert.equal(r.code, 0, r.erreur);
  assert.equal(r.lignes.length, 1);
  const [l] = r.lignes;
  assert.deepEqual([l.campagne, l.lieu, l.etat, l.cause], [4, 'eveil', 'gagne', 'objectif']);
  assert.ok(Number.isInteger(l.tic) && Array.isArray(l.lames) && l.commandes.appeler >= 1, JSON.stringify(l));
  const f = lancer('campagne-s1.mjs', '--graine', '4', '--jusqua', 'eveil', '--fin', '300'); assert.equal(f.code, 0, f.erreur);
  assert.deepEqual([f.lignes[0].etat, f.lignes[0].tic <= 300], ['perdu', true], JSON.stringify(f.lignes[0]));
  for (const mauvais of [['--graine', '0', '--jusqua', 'eveil'], ['--graine', '4', '--jusqua', 'dedale'], ['--graine', '4', '--jusqua', 'eveil', '--fin', 'x']]) {
    assert.equal(lancer('campagne-s1.mjs', ...mauvais).code, 2, mauvais.join(' '));
  }
});

test('S1-2a2 (décision 158 d) : fumée de relier-s1.mjs --longueurs — les passages libres offerts par un lieu, sans rien changer aux règles : le plus court entre deux bras, murs et corps contournés ; le résumé dit la part que la borne de 20 cellules laisse ouverte', async () => {
  const { passageLibre, passages, resumerLongueurs, BORNE } = await import('../tools/sondes/relier-s1.mjs'), { petiteScene, poser, coeurEn } = await import('./aides/s1.mjs');
  assert.equal(BORNE, 20);
  // un tronc de (10, 5) à (10, 20) et deux bras vers l'est : du bout de l'un au bout de l'autre, 14 cellules libres (6 à 19)
  const ligne = (n, f) => Array.from({ length: n }, (_, k) => f(k)), bras = y => ligne(20, k => [11 + k, y]);
  for (const mur of [false, true]) {
    const { monde: M, org } = petiteScene({ murs: mur ? ligne(58, k => [1 + k, 12]).filter(([x]) => x !== 10) : [] });
    poser(M, org, [...ligne(16, k => [10, 5 + k]), ...bras(5), ...bras(20)]); coeurEn(M, org, 10, 12);
    const i = (x, y) => y * M.L + x, r = passageLibre(M, [i(30, 5)], [i(30, 20)]);
    // (le mur va des bords de la maille au tronc : aucun passage ; corrigé avec le code : il laissait d'abord l'ouest du tronc ouvert)
    if (mur) { assert.equal(r, null); continue; }
    assert.equal(r.n, 14); assert.deepEqual([r.chemin[0], r.chemin.at(-1)], [i(30, 5), i(30, 20)]);
    assert.ok(r.chemin.slice(1, -1).every(c => M.proprio[c] === 0 && M.mur[c] === 0));
    // une cellule défendue sur la ligne droite : le passage la contourne, sans être plus court
    const interdit = new Uint8Array(M.N); interdit[i(30, 12)] = 1;
    const s = passageLibre(M, [i(30, 5)], [i(30, 20)], interdit); assert.ok(s.n >= 14 && !s.chemin.includes(i(30, 12)), JSON.stringify(s));
  }
  // « déjà reliés de près » (158 d ; 164 f : une fois le passage, au lieu de deux) : autour du milieu d'un bras droit, le corps fait plus court que
  // le passage ; entre les deux bras, tout détour par le tronc est plus long que le passage
  {
    const { monde: M, org } = petiteScene({}), i = (x, y) => y * M.L + x; poser(M, org, [...ligne(16, k => [10, 5 + k]), ...bras(5), ...bras(20)]); coeurEn(M, org, 10, 12);
    const zone = new Uint8Array(M.N); for (let x = 18; x <= 24; x++) for (let y = 2; y <= 8; y++) zone[i(x, y)] = 1;
    const droit = passages(M, org, ligne(7, k => i(11 + k, 5)), ligne(6, k => i(25 + k, 5)), zone); assert.ok(droit.detour <= 1 && droit.permis === null, JSON.stringify(droit));
    const deux = passages(M, org, ligne(20, k => i(11 + k, 5)), ligne(20, k => i(11 + k, 20))); assert.deepEqual([deux.n, deux.permis], [14, 14], JSON.stringify(deux));
    // (164 f) « n'est pas plus long » : au facteur juste, encore « de près » ; une auge de quatre cellules, 19 par le corps pour 15 de passage
    const { monde: Q, org: o } = petiteScene({}), j = (x, y) => y * Q.L + x; poser(Q, o, [[10, 10], [11, 11], [12, 11], [13, 10]]); coeurEn(Q, o, 11, 11);
    const juste = passages(Q, o, [j(10, 10)], [j(13, 10)]); assert.deepEqual([juste.n, juste.detour, juste.permis], [2, 1.27, 2], JSON.stringify(juste));
    const egal = passages(Q, o, [j(10, 10)], [j(13, 10)], null, 19 / 15); assert.equal(egal.permis, null, JSON.stringify(egal));
  }
  const l = [4, 8, 12, 30, null].map(n => ({ longueurs: true, lieu: 'detour', nature: 'joindre', n, permis: n === 4 ? 9 : null })), [r] = resumerLongueurs(l);
  assert.deepEqual(r.permis, { cas: 1, mediane: 9, ouverts: 0.25, deuxTiers: null });
  assert.deepEqual([r.lieu, r.nature, r.cas, r.sansPassage, r.mediane, r.ouverts, r.deuxTiers], ['detour', 'joindre', 4, 1, 10, 0.75, 12]);
  const e = lancer('relier-s1.mjs', '--longueurs', '--lieux', 'detour', '--graines', '1-1', '--duree', '1900'); assert.equal(e.code, 0, e.erreur);
  const cas = e.lignes.filter(x => !x.resume); assert.ok(cas.length >= 2 && cas.every(c => c.longueurs === true && c.lieu === 'detour' && c.graine === 1 && ['coupe', 'doubler', 'joindre'].includes(c.nature) && (c.n === null || c.n >= 1)), JSON.stringify(cas));
  assert.ok(e.lignes.some(x => x.resume === true && x.cas + x.sansPassage === cas.filter(c => c.nature === x.nature).length), JSON.stringify(e.lignes));
  assert.equal(lancer('relier-s1.mjs', '--longueurs', '--lieux', 'carmin').code, 2);
  assert.equal(lancer('relier-s1.mjs').code, 2);
});

test('S1-2a2 (décision 158 d) : fumée de relier-s1.mjs --tenue — une boucle est fermée quand ses deux bouts se tiennent par le passage et par le reste du corps ; le résumé rend la part encore fermée, celle des passages encore ouverts, que la règle juge (164 f), par variante et par seuil du refus « déjà reliés de près »', async () => {
  const { boucleDe, ancienBras, resumerTenue, VARIANTES, TENUE, REGLE, FACTEUR_DETOUR } = await import('../tools/sondes/relier-s1.mjs'), { petiteScene, poser, coeurEn } = await import('./aides/s1.mjs');
  assert.deepEqual([TENUE, VARIANTES.length, REGLE, { ...VARIANTES[REGLE] }, FACTEUR_DETOUR], [900, 5, 2, {}, 1], 'la variante 2, à 1 fois : le jeu lui-même');
  const ligne = (n, f) => Array.from({ length: n }, (_, k) => f(k)), tronc = ligne(16, k => [10, 5 + k]), bras = y => ligne(15, k => [11 + k, y]), passage = ligne(16, k => [25, 5 + k]);
  for (const [nom, cellules, attendu] of [['fermée', [...tronc, ...bras(5), ...bras(20), ...passage.slice(1, -1)], { passage: true, corps: true }],
    ['ouverte par le passage', [...tronc, ...bras(5), ...bras(20), ...passage.slice(1, 6)], { passage: false, corps: true }],
    ['ouverte par le corps', [...tronc.slice(0, 4), ...tronc.slice(9), ...bras(5), ...bras(20), ...passage.slice(1, -1)], { passage: true, corps: false }]]) {
    const { monde: M, org } = petiteScene({}), i = (x, y) => y * M.L + x, chemin = passage.map(([x, y]) => i(x, y));
    poser(M, org, cellules); coeurEn(M, org, 10, 5);
    assert.deepEqual(boucleDe(M, org, chemin), attendu, nom);
    const vieux = ancienBras(M, org, chemin);
    if (attendu.corps) assert.ok(vieux.includes(i(10, 12)) && !vieux.includes(i(25, 12)), 'l\'ancien bras passe par le tronc'); else assert.deepEqual(vieux, []);
  }
  const l = (fermee, plus = {}) => ({ tenue: true, lieu: 'detour', variante: 0, issue: 'relie', delai: 40, mesuree: true, fermee, passage: true, apres: fermee, ...(fermee ? {} : { ouverte: 300 }), ...plus });
  const R = resumerTenue([l(true), l(true), l(true), l(true), l(false), { ...l(false), issue: 'usee', mesuree: undefined }, l(false, { detourMin: 0 })]);
  const r = R.find(x => x.lieu === 'detour' && x.detourMin === undefined), s = R.find(x => x.lieu === 'detour' && x.detourMin === 0);
  assert.deepEqual([r.poses, r.jonctions, r.mesurees, r.fermees, r.part, r.vie, r.usees, r.tient], [6, 5, 5, 4, 0.8, TENUE, 1, true]);
  // (refondu, décision 164 f : « on juge le passage, pas la boucle » ; forme d'avant : `tient` sur les boucles, et cette ligne, l'ancien bras mort et le
  // passage ouvert, valait [1, 0, 0, false])
  assert.deepEqual([s.poses, s.fermees, s.part, s.passages, s.tient], [1, 0, 0, 1, true], 'un autre seuil, une autre ligne');
  const passe = ouverts => resumerTenue(Array.from({ length: 10 }, (_, k) => l(true, { passage: k < ouverts })))[0]; assert.deepEqual([passe(8), passe(7)].map(x => [x.passages, x.tient]), [[0.8, true], [0.7, false]]);
  const e = lancer('relier-s1.mjs', '--tenue', '--lieux', 'contact', '--graines', '1-1', '--duree', '1500', '--detour', '0'); assert.equal(e.code, 0, e.erreur);
  const poses = e.lignes.filter(x => x.tenue); assert.ok(poses.length >= 1 && poses.every(x => x.lieu === 'contact' && x.detourMin === 0 && x.n >= 0 && ['relie', 'usee', 'tombe', 'leve', 'fin'].includes(x.issue)), JSON.stringify(e.lignes));
  assert.equal(e.lignes.find(x => x.resume && x.lieu === 'tous').poses, poses.length);
  for (const mauvais of [['--variante', '5'], ['--detour', '-1']]) assert.equal(lancer('relier-s1.mjs', '--tenue', ...mauvais).code, 2, mauvais.join(' '));
});

// (refondu, décision 164 f, tâche S1-2a3 : la règle garde elle-même l'ordre à la jonction ; forme d'avant : la sonde le reprenait, « garderOrdre(M, org,
// 1, passage…) », et l'essai vérifiait que le jeu le comptait. Même chose à voir : la cellule morte d'un passage tenu attire dès le tic suivant)
test('S1-2a2, contre-épreuve m1 : relier-s1.mjs, variantes 2 et 4 — l\'ordre tenu après la jonction est un Relier pour le jeu aussi : une cellule du passage qui meurt attire de nouveau dès le tic suivant ; variantes 0, 1 et 3 — la sonde le rend comme la règle nue le faisait : épingle ôtée, jeton libre sans verrou, les autres épingles gardées', async () => {
  const { lacherOrdre, VARIANTES } = await import('../tools/sondes/relier-s1.mjs'), { petiteScene, poser, oter, coeurEn } = await import('./aides/s1.mjs'), { soumettre } = await import('../src/logique/monde.js'), { verifierIntentions } = await import('../src/logique/intention.js');
  assert.deepEqual(VARIANTES.map(v => v.nue === true), [true, true, false, true, false]);
  const { monde: M, org } = petiteScene({ L: 90 }), ligne = (n, f) => Array.from({ length: n }, (_, k) => f(k)), i = (x, y) => y * M.L + x, passage = ligne(16, k => [25, 5 + k]), jouer = nom => M.etapes.find(e => e.nom === nom).fonction(M);
  poser(M, org, [...ligne(16, k => [10, 5 + k]), ...ligne(15, k => [11 + k, 5]), ...ligne(15, k => [11 + k, 20])]); coeurEn(M, org, 10, 5); for (let c = 0; c < M.N; c++) org.revele[c] = 1;
  soumettre(M, { type: 'appeler', org: 1, ordre: 'relier', x: 25, y: 5, x2: 25, y2: 20 }); soumettre(M, { type: 'appeler', org: 1, x: 60, y: 12 }); jouer('commandes');
  poser(M, org, passage.slice(1, -1)); M.tic = 9; verifierIntentions(M); M.tic = 10;
  assert.deepEqual(org.etat.intentions.map(e => [e.n, e.type, e.tenu]), [[1, 7, 1], [2, 2, undefined]]);
  oter(M, org, [[25, 12]]); jouer('jetons'); assert.equal(org.attrait[i(25, 12)], org.P.porteeIntention);
  lacherOrdre(M, org, org.etat.intentions[0]);
  assert.deepEqual([org.etat.intentions.map(e => e.n), org.etat.jetons.map(j => [j.etat, j.fin])], [[2], [[0, -1], [1, -1]]]); assert.notEqual(org.attrait[i(25, 12)], org.P.porteeIntention);
});

test('S1-2a2 (décision 158 d) : fumée de relier-s1.mjs --utilite — au Détour, le temps où le flocon riche est coupé du cœur après un prélèvement, avec et sans Relier, graines appariées ; le jugement suit la règle écrite : un quart de moins, une dépense qui monte, une victoire perdue au plus (164 f)', async () => {
  const { resumerUtilite, BRAS } = await import('../tools/sondes/relier-s1.mjs');
  // (refondu, décision 164 f : la règle est à 1 fois le passage ; forme d'avant : « regle: 2, demi: 1.5, egal: 1 »)
  assert.deepEqual({ ...BRAS }, { sans: null, regle: 1, demi: 1.5, double: 2, souple: 0 });
  const l = (graine, bras, coupe, depense, gagnee = true) => ({ utilite: true, graine, bras, variante: 0, parade: true, gagnee, coupe, depense, poses: bras === 'sans' ? 0 : 1, jonctions: bras === 'sans' ? 0 : 1 });
  const juger = (coupe, depense, gagnee) => resumerUtilite([1, 2, 3].flatMap(g => [l(g, 'sans', 400, 1000), l(g, 'regle', coupe, depense, gagnee)]))[0];
  const bon = juger(300, 1010); assert.deepEqual([bon.graines, bon.coupe, bon.baisse, bon.depense, bon.monte, bon.perdues, bon.tient], [3, [400, 300], 0.25, [1000, 1010], 3, [], true]);
  assert.equal(juger(301, 1010).tient, false, 'moins d\'un quart'); assert.equal(juger(300, 1000).tient, false, 'la dépense ne monte pas');
  assert.deepEqual([juger(0, 2000, false).tient, juger(0, 2000, false).perdues], [false, [1, 2, 3]], 'trois victoires perdues');
  // (164 f : une au plus ; aucune sous 158 d)
  const perdre = n => resumerUtilite([1, 2, 3].flatMap(g => [l(g, 'sans', 400, 1000), l(g, 'regle', 0, 2000, g > n)]))[0]; assert.deepEqual([perdre(1).tient, perdre(2).tient], [true, false]);
  // (la première annonce du scalpel tombe au tic 1 799 : jusque-là, rien à relier ; à la graine 3, elle vise le bras du flocon riche)
  const e = lancer('relier-s1.mjs', '--utilite', '--bras', 'sans,souple', '--sans-parade', '--graines', '3-3', '--duree', '2000'); assert.equal(e.code, 0, e.erreur);
  const [a, b] = e.lignes.filter(x => x.utilite); assert.deepEqual([a.bras, a.poses, b.bras, b.parade], ['sans', 0, 'souple', false]);
  assert.ok(b.poses >= 1 && a.prelevements.length === 0, JSON.stringify(e.lignes));
  assert.equal(lancer('relier-s1.mjs', '--utilite', '--bras', 'autre').code, 2);
});

test('S1-2a2 (décision 158 d) : relier-s1.mjs --longueurs, serre — une coupe ne fait tomber que ses cellules : le passage qui longe le bras de près compte, la cicatrice n\'interdisant que de naître', async () => {
  const { casDeLInstant, resumerLongueurs, floconsTenus } = await import('../tools/sondes/relier-s1.mjs'), { creerPartie, avancerPartie, mondeDe } = await import('../src/jeu/partie.js'), { lireLieu } = await import('./aides/s1.mjs');
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  for (let t = 0; t < 60; t++) avancerPartie(P, 1);
  assert.ok(Array.isArray(casDeLInstant(M, org, true)) && Array.isArray(floconsTenus(M, org)));
  const r = resumerLongueurs([{ longueurs: true, lieu: 'detour', nature: 'coupe', n: 9, permis: null, serre: { n: 3, permis: 4 } }, { longueurs: true, lieu: 'detour', nature: 'coupe', n: 9, permis: null, serre: { n: 3, permis: null } }])[0];
  assert.deepEqual(r.serre, { cas: 2, mediane: 3, permis: 1, ouverts: 0.5 });
  const e = lancer('relier-s1.mjs', '--longueurs', '--lieux', 'detour', '--graines', '1-1', '--duree', '1900'); assert.equal(e.code, 0, e.erreur);
  const S = e.lignes.filter(x => x.serre && !x.resume); assert.ok(S.length >= 1 && S.every(x => x.serre.n <= x.n), JSON.stringify(e.lignes));
});

test('S1-2a2 (décisions 158 e et 159 c) : fumée de coeur-presse-s1.mjs — un cœur pressé par Azur, laissé, déplacé au prix de la règle, déplacé sans compter : part des sièges levés en 6 s ; la fuite s\'éloigne d\'Azur sans dépasser les pas payés', async () => {
  const { fuite, resumer, DELAI } = await import('../tools/sondes/coeur-presse-s1.mjs'), { creerPartie, avancerPartie, mondeDe, soumettreJoueur } = await import('../src/jeu/partie.js'), { lireLieu } = await import('./aides/s1.mjs');
  assert.equal(DELAI, 60);
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), c = M.organismes[1].etat.coeurs[0].cellule;
  soumettreJoueur(P, { type: 'appeler', x: 43, y: 56, typeAppel: 'etendue' });
  for (let t = 0; t < 120; t++) avancerPartie(P, 1);
  const loin = (x, y) => { let m = Infinity; const o = M.organismes[2]; for (let a = 0; a < o.n; a++) m = Math.min(m, Math.hypot(x - o.liste[a] % M.L, y - Math.floor(o.liste[a] / M.L))); return m; };
  const f = fuite(M, 0, 2); assert.ok(f !== null && f.pas >= 1 && f.pas <= 2 && loin(f.x, f.y) > loin(c % M.L, Math.floor(c / M.L)), JSON.stringify(f));
  assert.equal(fuite(M, 0, 0), null, 'rien de payé : aucun pas');
  const l = (copie, degage, pas, perdu = null) => ({ joueur: 'assaut', graine: 1, moment: 'siege', copie, pas, degage, perdu });
  const r = resumer([l('rien', false, 0, 61), l('deplacer', false, 0, 61), l('riche', true, 5), l('rien', true, 0), l('deplacer', true, 2), l('riche', true, 6)]);
  assert.deepEqual(r.map(x => [x.copie, x.instants, x.payables, x.degages, x.part, x.perdus]), [['rien', 2, 0, 1, 0.5, 1], ['deplacer', 2, 1, 1, 0.5, 1], ['riche', 2, 2, 2, 1, 0]]);
  // (décision 197 a et b : la partie de la graine 1 change, Azur n'y presse plus son cœur avant 1 300 ; la graine 6 en a. Forme d'avant : graine 1)
  const e = lancer('coeur-presse-s1.mjs', '--graines', '6-6', '--joueurs', 'assaut', '--expose', '--duree', '1300'); assert.equal(e.code, 0, e.erreur);
  // (décision 164 g, tâche S1-2a3 : la faim à l'instant, et si le pas ordonné est gratuit ; le résumé compte à part les cœurs affamés)
  const af = { ...l('deplacer', true, 1), gratuit: true }, q = resumer([af, { ...af, degage: false }, l('deplacer', true, 2)])[0]; assert.deepEqual([q.affames, q.degagesAffames, q.partAffames], [2, 1, 0.5]);
  assert.equal(resumer([l('rien', true, 0)])[0].partAffames, null);
  assert.ok(e.lignes.filter(x => !x.resume).every(x => Number.isInteger(x.faim) && x.gratuit === (x.faim >= 3)), JSON.stringify(e.lignes));   // (Premier contact : la marche de faim est ouverte)
  const L = e.lignes.filter(x => !x.resume); assert.ok(L.length >= 3 && L.length % 3 === 0 && L.every(x => x.expose === true && ['siege', 'annonce'].includes(x.moment) && typeof x.degage === 'boolean'), JSON.stringify(e.lignes));
  // (décision 165 e, corrections de S1-2a3 : affamé et pressé, le pas gratuit va d'un par seconde ; au rythme de la marche, SUITE n'en porte que deux)
  const g = L.filter(x => x.copie === 'deplacer' && x.gratuit && x.pas >= 3); assert.ok(g.length >= 1 && g.some(x => x.faits >= 3), JSON.stringify(L));
  assert.equal(lancer('coeur-presse-s1.mjs', '--joueurs', 'autre').code, 2);
});

test('S1-2a3 (décision 164 g) : fumée de coeur-affame-s1.mjs — à Premier contact, le cœur affamé fait au moins autant de pas avec un ordre que sans ; l\'ordre donné sans trésor, un pas par pouls (graine 1, 700 tics)', () => {
  const e = lancer('coeur-affame-s1.mjs', '--graines', '1-1', '--duree', '700'); assert.equal(e.code, 0, e.erreur);
  const [s, o, r, t] = e.lignes; assert.equal(e.lignes.length, 4);
  assert.deepEqual([s.ordonner, s.ordre, s.commande, o.ordonner, o.ordre.faim >= 3], [false, null, 0, true, true], JSON.stringify([s, o]));
  assert.ok(o.commande >= 3 && o.arrive !== null && o.arrive - o.ordre.tic >= 60 * (o.commande - 1), `un pas par pouls : ${JSON.stringify(o)}`);
  assert.deepEqual([r.sans, r.avec, r.tient, t.tient], [s.pas, o.pas, o.pas >= s.pas, r.tient]); assert.equal(t.tient, true, JSON.stringify(e.lignes));
  assert.equal(lancer('coeur-affame-s1.mjs', '--duree', '0').code, 2);
});

test('fumée : tools/sondes/mutations-s2a2.mjs (tâche S1-2a2) porte les mutations de Relier et de Déplacer le cœur à l\'acte I (décision 158 d et e), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2a2.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.ok(l.length >= 40, `${l.length} mutations`); assert.equal(new Set(l.map(m => m.id)).size, l.length);
  for (const id of ['G1', 'P1', 'P3', 'T1', 'S1', 'S3', 'O1', 'C1', 'A1', 'D1', 'L2']) assert.ok(l.some(m => m.id === id), id);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2a2.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : tools/sondes/mutations-s2a3.mjs (tâche S1-2a3) porte les mutations du passage tenu et du pas gratuit (décision 164 f et g), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2a3.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.ok(l.length >= 25, `${l.length} mutations`); assert.equal(new Set(l.map(m => m.id)).size, l.length);
  for (const id of ['T1', 'T3', 'B1', 'R1', 'R2', 'D1', 'C1', 'G1', 'G2', 'G7', 'V1', 'L1']) assert.ok(l.some(m => m.id === id), id);
  // (corrections après contre-épreuve : le cœur pressé, 165 e ; les gardes sans essai, sous leurs noms de contre-s1-2a3.md et contre-s1-2a2-b.md ; la copie, 165 g)
  for (const id of ['P1', 'P2', 'P3', 'V3', 'Z5', 'Z6', 'Z7', 'Z8', 'Z10', 'Z11', 'Y1', 'Y4', 'Y6', 'Y7', 'Y10', 'N1']) assert.ok(l.some(m => m.id === id), id);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2a3.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('S1-2a2 : fumée de desopt.mjs --relier t — le premier Relier d\'une partie, posé au tic 3 000 de l\'exploration graine 8, ne désoptimise l\'étape des jetons qu\'une fois au plus, au tic de la pose, et rien du tic ensuite', () => {
  const r = spawnSync(process.execPath, ['tools/desopt.mjs', '--scene', 'explo', '--graine', '8', '--tics', '3600', '--apres', '2900', '--relier', '3000'], { cwd: racine, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const pose = r.stdout.match(/Relier posé au tic 3000, (\d+) cellules, joint au tic (\d+)/); assert.ok(pose !== null && Number(pose[1]) >= 4 && Number(pose[2]) > 3000, r.stdout);
  const L = [...r.stdout.matchAll(/vers le tic (\d+) : (\S+) \(/g)].map(m => [Number(m[1]), m[2]]);
  // (`tracer` et `jugerRelier` : la commande elle-même, au tic de la pose, et la recherche de deux bras par la sonde)
  assert.ok(L.every(([t]) => t === 3000), r.stdout); assert.ok(L.filter(([, f]) => f === 'etapeJetons').length <= 1, r.stdout);
});

test('S1-2a2 (décision 158 e) : coeur-fixe-s1.mjs dit combien d\'ordres de cœur chaque joueur donne — à Premier contact, graine 1, 1 500 tics : le cœur en place, le Scripté en donne un ; sous la marche de faim, aucun, le cœur marche déjà seul', async () => {
  const { mesurer, resumer } = await import('../tools/sondes/coeur-fixe-s1.mjs'), L = ['marche', 'fixe'].map(regle => mesurer('contact', 1, { regle, duree: 1500 }));
  assert.deepEqual(L.map(l => [l.regle, l.ordresCoeur]), [['marche', 0], ['fixe', 1]]);
  assert.ok(L[0].pasFaim > 0, 'il marche seul'); assert.equal(L[1].pasFaim, 0);
  assert.equal(resumer(L, 'contact', 'scripte', 'fixe').ordresCoeur, 1);
  assert.equal(mesurer('eveil', 1, { joueur: 'ecran', duree: 120 }).ordresCoeur, 0);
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
test('163-2 sous la barre de 161 : viser-163.mjs rend au doigt du joueur neuf le lieu qu\'il montrait, là où la page le montre maintenant — la barre prend le bas de l\'écran, la carte y est plus haute et plus petite', async () => {
  const { RATES, memeLieu } = await import('../tools/sondes/viser-163.mjs'), { disposition } = await import('../src/interface/hud.js');
  const { creerCamera, redimensionner, poserBoite, versEcran, versMonde } = await import('../src/interface/camera.js');
  // la vue du joueur neuf est celle des essais (tests/donnees/viser-163.json) : 1400 × 966, aucune marge
  const donnees = JSON.parse(readFileSync(new URL('./donnees/viser-163.json', import.meta.url), 'utf8'));
  assert.deepEqual(RATES.map(r => r.vue), donnees.map(d => [d.camera.cx, d.camera.cy, d.camera.echelle]));
  assert.deepEqual(disposition(1400, 966, { u1: true, j2: true }).marges, { haut: 0, bas: 0, gauche: 0, droite: 0 });
  const vueDe = (marges, boite) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, 1400, 966, marges); poserBoite(c, boite); return c; };
  const lue = c => ({ cx: c.cx, cy: c.cy, echelle: c.echelle, marges: c.marges, largeur: 1400, hauteur: 966 });   // window.__v2.camera()
  const avant = vueDe({}, { cx: 54, cy: 58, rayon: 40 }), memes = [avant.cx, avant.cy, avant.echelle];
  for (const [marges, boite] of [[{}, { cx: 54, cy: 58, rayon: 40 }], [{ bas: 72 }, { cx: 54, cy: 58, rayon: 40 }], [{ bas: 126, gauche: 58 }, { cx: 60, cy: 52, rayon: 30 }]]) {
    const c = vueDe(marges, boite);
    for (const p of [[930, 455], [700, 483], [1052, 345]]) {
      const m = versMonde(avant, ...p), q = versEcran(c, m.x, m.y), r = memeLieu(p, memes, lue(c));
      assert.ok(Math.hypot(r[0] - q.x, r[1] - q.y) < 1e-6, JSON.stringify({ marges, p, r, q }));
    }
  }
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

test('T2b-1b, 2 (décision 192 c) : pourquoi la Route de La lampe perd, relu sur 20 graines — par F2, à l\'est, le corps s\'étire et se coupe ; par le garde-manger, droit devant, ou une fois la lampe éteinte, elle gagne toujours', () => {
  const L = readFileSync(new URL('../docs/v2/s1/releves/t2b1b-lampe.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), de = o => L.filter(l => l.option === o);
  const gagne = o => { assert.equal(new Set(de(o).map(l => l.graine)).size, 20, o); return de(o).filter(l => l.issue === 'gagne').length; };
  assert.deepEqual(['sans', 'est', 'tour', 'libre', 'attend', 'ouest', 'fil'].map(o => [o, gagne(o)]), [['sans', 20], ['est', 16], ['tour', 15], ['libre', 18], ['attend', 20], ['ouest', 20], ['fil', 20]]);
  // chaque défaite a un bras coupé qui s'est fait un second cœur ; où la Route gagne toujours, aucun
  assert.ok(L.filter(l => l.issue !== 'gagne').every(l => l.but.coupe !== null)); assert.ok(['sans', 'attend', 'ouest', 'fil'].every(o => de(o).every(l => l.but.coupe === null && l.but.touche !== null)));
  // la même Route, au même tic, au même but : seul son premier jalon change
  assert.deepEqual(['est', 'ouest', 'fil'].map(o => new Set(de(o).map(l => l.route.pose)).size), [1, 1, 1]);
});

test('T2b-1b, 2 : fumée des variantes de La lampe — route-s1.mjs les joue par leur nom, hors du verdict ; elles ont le champ but', () => {
  const e = lancer('route-s1.mjs', '--fourche', '--lieu', 'lampe', '--graines', '1-1', '--options', 'fil,attend', '--duree', '300', '--json'); assert.equal(e.code, 0, e.erreur);
  assert.deepEqual(e.lignes.filter(l => l.graine).map(l => [l.option, l.but]), [['fil', { touche: null, tenus: 0, coupe: null }], ['attend', { touche: null, tenus: 0, coupe: null }]]);
});

test('T2b-1b, les bornes de 191 (d), relues dans le relevé : les nombres du rapport, contre 17d5ec11 ; l\'écran manque la sienne aux graines 1 à 20, d\'une partie, comme la base et aux mêmes graines', () => {
  const L = readFileSync(new URL('../docs/v2/s1/releves/t2b1b-bornes.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), de = (plan, a = 1, b = 200) => L.filter(l => l.plan === plan && l.graine >= a && l.graine <= b);
  const deux = (...q) => ['base', 'etat'].map(k => de(...q).filter(l => l[k] === 'gagne').length);
  assert.deepEqual(['vivres', 'trancher', 'assaut', 'attendre3', 'attendre'].map(q => [q, new Set(de(q).map(l => l.graine)).size, ...deux(q)]), [['vivres', 200, 167, 168], ['trancher', 200, 113, 116], ['assaut', 200, 127, 124], ['attendre3', 200, 35, 35], ['attendre', 200, 3, 3]]);
  assert.deepEqual([deux('ecran'), deux('ecran', 1, 20), deux('j2-38')], [[74, 74], [18, 18], [10, 10]]);
  assert.deepEqual(['base', 'etat'].map(k => de('ecran', 1, 20).filter(l => l[k] !== 'gagne').map(l => l.graine)), [[2, 16], [2, 16]]);
});

test('T2b-1b, la seconde réunion : les bornes de 191 (d) relues dans leur relevé, contre claude/t2b-3 à 49fa833c — toutes tenues, l\'écran à 19 sur 20', () => {
  const L = readFileSync(new URL('../docs/v2/s1/releves/t2b1b-reunion-bornes.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), de = (plan, a = 1, b = 200) => L.filter(l => l.plan === plan && l.graine >= a && l.graine <= b);
  const deux = (...q) => ['base', 'etat'].map(k => de(...q).filter(l => l[k] === 'gagne').length);
  assert.deepEqual(['vivres', 'trancher', 'assaut', 'attendre3', 'attendre'].map(q => [q, new Set(de(q).map(l => l.graine)).size, ...deux(q)]), [['vivres', 200, 167, 168], ['trancher', 200, 112, 115], ['assaut', 200, 124, 123], ['attendre3', 200, 38, 38], ['attendre', 200, 3, 3]]);
  assert.deepEqual([deux('ecran'), deux('ecran', 1, 20), deux('j2-38')], [[75, 75], [19, 19], [10, 10]]);
});
