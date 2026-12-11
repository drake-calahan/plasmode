// PLASMODE v2 — allocations du tic (consigne 10 b), mesurées et non cherchées au grep.
//
//   node --expose-gc tools/alloc.mjs [--scene gelose|reseau|partie|explo|disque|contact|duelMiroir] [--rayon 35] [--graine 1] [--chauffe 2000] [--tics 2000]
//                                    [--cellules 2000] [--K 1]   (scène disque seulement)
//   node --expose-gc tools/alloc.mjs --lieu detour|contact|lampe [--graine 1] [--chauffe 2000] [--tics 5000] [--profil 0]
//                                    (J2-43 b sur les lieux : la partie du Scripté, rejouée par son journal ; voir --lieu)
//                                    [--profil 0 : sans la mesure 3]
//                                    [--structures : avec la passe des structures ; par défaut le corps seul, comme les
//                                    consignes du corps ; la passe se mesure seule avec tools/alloc-structures.mjs]
//
// Scènes de tools/perf.mjs : « gelose » (disque de rayon R posé sur un gisement inépuisable ; au rayon 35, de 5 000 à
// 5 400 cellules entre les tics 2 000 et 4 000, avec des naissances au bord et des morts dans le tissu inutile) ou
// « réseau » (le disque nourri par 12 grains sur un anneau, qui se résorbe pendant que les pointes poussent), ou la
// partie de référence avec son joueur scripté (« partie », environ 1 000 cellules), ou sans joueur (« explo » : le
// corps explore seul, aucune commande), ou « disque » (J1-13a : la scène disque de partie.js, `cellules` cellules à K
// nutriments, menée par avancerPartie : passe des structures et écriture de la trame comprises, à chaque tic ; la trame
// est prise puis rendue comme le ferait la vue, et --structures est sans objet) ; « contact » et « duelMiroir » (cahier du
// jalon 2, J2-43 b) : les scènes du J2 de partie.js, menées de même par avancerPartie (structures, contacts, décisions des
// rivales de duelMiroir et trame compris ; aucune commande du joueur). duelMiroir s'y joue nourri (décision 66 du cahier
// du jalon 2 : la fenêtre de J2-43 b dans une partie où le monde vit ; sans commande, ses deux corps meurent de faim avant
// le tic 7 000) : 10 fois la quantité du cahier sous chaque goutte (option nourri de la scène).
// Après la chauffe, trois mesures de `tics` tics chacune :
//   1. la partie entière (avec le joueur scripté de « partie ») : nombre de ramassages du tas (PerformanceObserver
//      « gc »), croissance du tas et objets jeunes alloués (croissance de l'espace des objets jeunes, moins ce que coûte
//      la mesure). Pendant une boucle synchrone, seuls le tic et le joueur scripté peuvent allouer, donc déclencher un
//      ramassage. Les objets jeunes sont ceux qu'alloue le code JavaScript (nombres mis en boîte, tableaux, objets,
//      fermetures, chaînes) ; le code que compile le moteur va pour l'essentiel dans d'autres espaces.
//   2. le tic seul (le joueur scripté est mis en pause : ses propres objets ne comptent pas) : ramassages et objets
//      jeunes, le chiffre exact de ce qu'alloue le tic. Les seuls objets jeunes attendus sont les événements publiés,
//      la place que prend leur liste, et quelques centaines d'octets chaque fois que le moteur installe le code d'une
//      fonction qu'il vient d'optimiser (relevé tic par tic : chaque tic qui alloue sans publier suit l'installation
//      d'un code optimisé, que montre --trace-opt).
//   3. la partie entière, avec le profil d'échantillonnage du tas de V8 (module inspector, objets ramassés compris) :
//      octets alloués pendant le tic (hors du joueur scripté), par tic et par fonction. Le profil compte aussi le code
//      qu'optimise le moteur pendant la mesure (une fois par fonction devenue chaude : des grappes d'objets de tailles
//      diverses, jusqu'à quelques kilo-octets) au nom de la fonction qui tournait à ce moment-là, et l'échantillonnage
//      change un peu le moment où le moteur optimise : il dit où chercher une allocation, la mesure 2 dit s'il y en a.
// Cible : aucun ramassage, aucun objet jeune hors des événements (sur 5 000 tics : tests/tic.test.mjs).

import { Session } from 'node:inspector/promises';
import { PerformanceObserver } from 'node:perf_hooks';
import v8 from 'node:v8';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { sceneGelose } from './perf.mjs';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe, evenements, etatPartie, choisirCarte, journal, empreintePartie } from '../src/jeu/partie.js';
import { creerScripteLieu, lireLieu } from './automates/scriptes.mjs';

const pause = ms => new Promise(r => setTimeout(r, ms));

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
/** Octets occupés dans l'espace des objets jeunes. */
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;

/**
 * Ramassages du tas, croissance du tas et croissance de l'espace des objets jeunes pendant `tics` appels de `pas` (après
 * un ramassage complet si --expose-gc). La sonde (jeunes) alloue elle-même son résultat : elle est d'abord appelée
 * quelques milliers de fois, pour que ce qu'elle alloue ne change plus, et ce qu'alloue un appel est retiré de la
 * croissance mesurée (une seconde sonde juste après la première : j2 − j1). `nouveaux` n'a de sens que sans ramassage.
 */
export async function compterRamassages(pas, tics) {
  for (let a = 0; a < 3000; a++) jeunes();
  if (globalThis.gc) globalThis.gc();
  await pause(20);
  let ramassages = 0;
  const obs = new PerformanceObserver(liste => { ramassages += liste.getEntries().length; });
  obs.observe({ entryTypes: ['gc'] });
  await pause(20);
  ramassages = 0;
  const h0 = process.memoryUsage().heapUsed, j0 = jeunes();
  for (let t = 0; t < tics; t++) pas();
  const j1 = jeunes(), j2 = jeunes(), h1 = process.memoryUsage().heapUsed;
  await pause(50);   // laisse arriver les entrées « gc » en attente
  obs.disconnect();
  return { ramassages, tas: h1 - h0, nouveaux: j1 - j0 - (j2 - j1) };
}

/**
 * Octets alloués pendant `tics` appels de `pas` (profil d'échantillonnage de V8) : pendant le tic (sous `pas`, hors du
 * joueur scripté `joueur`), par tout src/logique/ et par tout le processus ; le tic, par fonction.
 */
export async function echantillonner(pas, tics, intervalle = 64) {
  const session = new Session(); session.connect();
  await session.post('HeapProfiler.startSampling', { samplingInterval: intervalle, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  for (let t = 0; t < tics; t++) pas();
  const { profile } = await session.post('HeapProfiler.stopSampling');
  session.disconnect();
  // le tic : tout ce qu'appelle la fonction `pas`, sauf le joueur scripté (fonction `joueur`, ou sa méthode `tic` quand
  // `joueur` est incorporée à `pas` par l'optimiseur) ; avancer() peut aussi être incorporée et manquer à la pile
  const parFonction = new Map(); let tic = 0, logique = 0, total = 0;
  (function parcourir(noeud, dansTic) {
    const f = noeud.callFrame, taille = noeud.selfSize, ici = f.url.includes('/src/logique/');
    const joueur = f.functionName === 'joueur' || (f.functionName === 'tic' && f.url.endsWith('/scenes.js'));
    const sous = joueur ? false : dansTic || f.functionName === 'pas';
    total += taille;
    if (ici) logique += taille;
    if (sous) {
      tic += taille;
      const cle = `${f.functionName || '(anonyme)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`;
      parFonction.set(cle, (parFonction.get(cle) || 0) + taille);
    }
    for (const enfant of noeud.children) parcourir(enfant, sous);
  })(profile.head, false);
  return { tic, logique, total, parFonction: [...parFonction].sort((a, b) => b[1] - a[1]) };
}

if (process.argv[1] && process.argv[1].endsWith('alloc.mjs')) {
  const args = process.argv.slice(2), o = { scene: 'gelose', lieu: null, rayon: 35, graine: 1, chauffe: 2000, tics: 2000, profil: 1, structures: false, cellules: 2000, K: 1 };
  for (let a = 0; a < args.length; a++) {
    const v = args[a], cle = v.replace(/^--/, '');
    if (cle === 'structures') { o.structures = true; continue; }
    if (!(cle in o)) throw new Error(`alloc : option inconnue ${v}`);
    o[cle] = cle === 'scene' || cle === 'lieu' ? args[++a] : Number(args[++a]);
  }
  if (o.lieu !== null) o.scene = 'lieu';
  if (o.lieu === null && !['gelose', 'reseau', 'partie', 'explo', 'disque', 'contact', 'duelMiroir'].includes(o.scene)) throw new Error(`alloc : scène inconnue ${o.scene}`);
  const reference = o.scene === 'partie' || o.scene === 'explo', disque = o.scene === 'disque' || o.scene === 'contact' || o.scene === 'duelMiroir' || o.lieu !== null;
  const regles = o.structures ? {} : { structures: false };
  let monde, org, P = null;
  // la source de la partie (décision 66 : duelMiroir nourri)
  // --lieu (J2-43 b sur les lieux, lot L) : la partie du Scripté du lieu est d'abord jouée pour tirer son journal (la pioche
  // de fin de lieu fermée par la carte 0, comme l'arène des batteries au-delà de l'issue), puis rejouée par partie.js
  // (creerPartie(…, { journal })) : aucun objet du Scripté dans les mesures ; le rejeu est vérifié sur l'empreinte du monde
  // au dernier tic de la fenêtre du tic seul.
  let journalLieu = [], empreinteLieu = null;
  if (o.lieu !== null) {
    const P0 = creerPartie(lireLieu(o.lieu), { graine: o.graine }), A = creerScripteLieu(o.lieu);
    const total = o.chauffe + 2 * o.tics + (o.profil ? o.tics : 0);
    A.avant(P0);
    for (let t = 0; t < total; t++) {
      if (avancerPartie(P0, 1, { auDela: true }) === 0 && !etatPartie(P0).pioche) break;
      A.apres(P0);
      if (etatPartie(P0).pioche) choisirCarte(P0, { carte: 0 });
      if (t + 1 === o.chauffe + o.tics) empreinteLieu = empreintePartie(P0);
    }
    journalLieu = journal(P0);
  }
  const source = () => o.lieu !== null ? lireLieu(o.lieu) : o.scene === 'disque' ? { scene: 'disque', cellules: o.cellules, K: o.K } : o.scene === 'duelMiroir' ? { scene: 'duelMiroir', nourri: true } : { scene: o.scene };
  if (disque) {
    P = creerPartie(source(), { graine: o.graine, journal: journalLieu });
    monde = mondeDe(P); org = monde.organismes[1];
  } else ({ monde, org } = reference ? sceneReference({ graine: o.graine, regles }) : sceneGelose(o.rayon, o.scene, {}, regles));
  const j = o.scene === 'partie' ? creerJoueurPrototype(monde, org) : { tic() {} };
  function joueur() { j.tic(); }
  // la vue prend la trame écrite et la rend : sans cela, partie.js n'aurait bientôt plus de tampon libre où écrire
  // (les options d'avancerPartie faites une fois : un littéral par appel est alloué par l'outil, pas par le tic, dès que
  // l'optimiseur n'incorpore pas avancerPartie à cette fonction, une exécution sur trois environ, ≈ 32 octets par tic)
  const AU_DELA = { auDela: true };
  function avancerDisque() { avancerPartie(P, 1, AU_DELA); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); }
  const avancerUn = disque ? avancerDisque : () => avancer(monde);
  for (let t = 0; t < o.chauffe; t++) { joueur(); avancerUn(); }
  let nMin = org.n, nMax = org.n;
  function tic() { avancerUn(); if (org.n < nMin) nMin = org.n; if (org.n > nMax) nMax = org.n; }
  function pas() { joueur(); tic(); }
  // naissances et morts de tous les organismes du monde (une scène à deux organismes vit aussi par l'autre)
  const compte = () => {
    let nees = 0, mortes = 0;
    for (const x of monde.organismes) if (x) { nees += x.etat.nees; mortes += x.etat.mortes; }
    return { nees, mortes, ev: monde.evenements.length, cmd: monde.journal.length, tic: monde.tic };
  };
  // événements des structures publiés depuis le rang a de la liste (la liste n'est pas vidée pendant les mesures)
  const structures = a => { let n = 0; for (let k = a; k < monde.evenements.length; k++) if (monde.evenements[k].type === 'structure') n++; return n; };
  // scène disque : partie.js vide la liste des événements déjà écrits dans les trames, ils ne se comptent pas à sa longueur
  const ecart = (a, b) => `${b.nees - a.nees} naissances, ${b.mortes - a.mortes} morts, ${disque ? 'événements non comptés (liste raccourcie par partie.js)' : (b.ev - a.ev) + ' événements'}, ${b.cmd - a.cmd} commandes`;
  // scènes menées par partie.js (disque, contact, duelMiroir ; J2-43 b, « sur 5 000 tics après 2 000 de chauffe ») : le
  // tic seul se mesure d'abord, sur les `tics` tics qui suivent la chauffe, puis la partie entière ; mesuré après la partie
  // entière, il portait sur les tics 7 000 à 12 000, où le monde de duelMiroir est mort (contre-épreuve du lot corps,
  // défaut 13). Les autres scènes gardent l'ordre de tests/tic.test.mjs (partie entière, puis tic seul).
  let r, s, cR0, cR1, cS0, cS1;
  if (disque) {
    cS0 = compte(); s = await compterRamassages(tic, o.tics); cS1 = cR0 = compte(); r = await compterRamassages(pas, o.tics); cR1 = compte();
  } else {
    cR0 = compte(); r = await compterRamassages(pas, o.tics); cR1 = cS0 = compte(); s = await compterRamassages(tic, o.tics); cS1 = compte();
  }
  const c2 = compte(), e = o.profil ? await echantillonner(pas, o.tics) : null, c3 = compte();
  // partie.js vide la liste des événements : le compte du tic seul vient d'un rejeu de la même partie (même source, même
  // graine, aucune commande : mêmes tics), dont evenements() rend chaque tic ce qu'il a publié ; fait après les mesures,
  // il n'y alloue rien. Seuil de J2-43 (b) : 16 384 octets, plus 100 par événement du corps et 1 024 par événement des
  // structures (cahier § 7.2 ; jugé sur 5 000 tics après 2 000 de chauffe).
  let rejeu = null;
  if (disque) {
    const Q = creerPartie(source(), { graine: o.graine, journal: journalLieu }), mQ = mondeDe(Q);
    evenements(Q);
    const unTic = () => { avancerPartie(Q, 1, AU_DELA); const b = prendreTrame(Q); if (b !== null) rendreTrame(Q, b.buffer); return evenements(Q); };
    for (let t = 0; t < o.chauffe; t++) unTic();
    rejeu = { corps: 0, structures: 0, tranches: [] };
    // la vie de la fenêtre (décision 66) : naissances et morts de tous les organismes par tranche de 1 000 tics, et les
    // cellules de chaque organisme à la fin de la fenêtre
    const vie = () => { let nees = 0, mortes = 0; for (const x of mQ.organismes) if (x) { nees += x.etat.nees; mortes += x.etat.mortes; } return [nees, mortes]; };
    let v0 = vie(), t0 = mQ.tic;
    for (let t = 0; t < o.tics; t++) {
      for (const ev of unTic()) { if (ev.type === 'structure') rejeu.structures++; else rejeu.corps++; }
      if ((t + 1) % 1000 === 0 || t + 1 === o.tics) { const v1 = vie(); rejeu.tranches.push(`${t0}–${mQ.tic} : ${v1[0] - v0[0]} naissances, ${v1[1] - v0[1]} morts`); v0 = v1; t0 = mQ.tic; }
    }
    if (o.lieu !== null) rejeu.fidele = empreintePartie(Q) === empreinteLieu;
    rejeu.fin = mQ.tic; rejeu.cellules = mQ.organismes.filter(x => x).map(x => x.n);
    rejeu.seuil = 16384 + 100 * rejeu.corps + 1024 * rejeu.structures;
  }
  const sansGc = globalThis.gc ? '' : ' (sans --expose-gc : un ramassage commencé pendant la chauffe peut finir dans la mesure)';
  if (o.lieu !== null) console.log(`lieu ${o.lieu} (Scripté) : journal du Scripté : ${journalLieu.length} commandes ; rejeu ${rejeu.fidele ? 'fidèle' : 'infidèle'} (empreinte au tic ${rejeu.fin} : ${empreinteLieu})`);
  console.log(`${o.lieu !== null ? 'lieu ' + o.lieu + ' (journal du Scripté rejoué)' : 'scène ' + o.scene}${o.scene === 'duelMiroir' ? ' nourri' : ''}${disque ? `${o.scene === 'disque' ? ` de ${o.cellules} cellules à K = ${o.K}` : ''} (graine ${o.graine}, partie.js : structures et trame comprises)` : reference ? ' (graine ' + o.graine + ')' : ' de rayon ' + o.rayon} ; après ${o.chauffe} tics de chauffe, ${o.tics} tics par mesure : de ${nMin} à ${nMax} cellules ; ` +
    `mesure 1 : ${ecart(cR0, cR1)} ; mesure 2 : ${ecart(cS0, cS1)}${e ? ' ; mesure 3 : ' + ecart(c2, c3) : ''}`);
  console.log(`1. la partie entière${o.scene === 'partie' ? ' (joueur scripté compris)' : ''} : ramassages du tas : ${r.ramassages} ; tas : ${r.tas >= 0 ? '+' : ''}${r.tas} octets${sansGc} ; ` +
    `objets jeunes : ${r.nouveaux} octets`);
  console.log(`2. le tic seul (tics ${cS0.tic} à ${cS1.tic} ; ${cS1.nees - cS0.nees} naissances, ${cS1.mortes - cS0.mortes} morts, tous organismes)${o.scene === 'partie' ? ' (joueur scripté en pause)' : ''} : ramassages : ${s.ramassages} ; objets jeunes alloués par le tic : ${s.nouveaux} octets, ${disque ? 'événements publiés compris' : `pour ${cS1.ev - cS0.ev} événements publiés, dont ${structures(cS0.ev) - structures(cS1.ev)} des structures`} ; soit ${(s.nouveaux / o.tics).toFixed(1)} octets par tic`);
  if (rejeu) {
    const juge = o.chauffe === 2000 && o.tics === 5000;
    console.log(`   événements du tic seul (rejeu) : ${rejeu.corps} du corps, ${rejeu.structures} des structures ; seuil (J2-43 b) : ${rejeu.seuil} octets ; ` +
      (juge ? `${s.nouveaux <= rejeu.seuil && s.ramassages === 0 ? 'tenu' : 'manqué'} (${s.nouveaux} octets, ${s.ramassages} ramassage)` : 'non jugé (le cahier le juge à --chauffe 2000 --tics 5000)'));
    console.log(`   vie de la fenêtre (rejeu) : ${rejeu.tranches.join(' ; ')} ; cellules au tic ${rejeu.fin} : ${rejeu.cellules.join(', ')}`);
  }
  if (!e) process.exit(0);
  console.log(`3. profil (joueur scripté compris, code optimisé compris) : alloué pendant le tic : ${(e.tic / o.tics).toFixed(1)} octets par tic (${e.tic} octets échantillonnés) ; par tout src/logique/ (joueur scripté compris) : ${(e.logique / o.tics).toFixed(1)} ; par tout le processus, profil compris : ${(e.total / o.tics).toFixed(1)}`);
  for (const [cle, taille] of e.parFonction.slice(0, 8)) console.log(`  ${(taille / o.tics).toFixed(1).padStart(8)} o/tic  ${cle}`);
}
