// PLASMODE v2 — les mutations du lot T3-6 (docs/v2/s1/lot-t3-6.md), sur le modèle de mutations-t33.mjs : l'écran de la décision 258.
// V : le champ 62, où elle vient et ce que l'Objectif compte ; R : la rivale montrée ; S : les lignes, une à la fois, une fois par venue ; H : l'Objectif ; G : la carte ; N : les noms ; T : la rangée du gain au téléphone ; C : la croix d'une rupture ; E : l'outil de la borne de l'attente.
// Relevé : docs/v2/s1/releves/t36-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t36.mjs <copie> [--json] [--seules=V1,S2,…]
//         node tools/sondes/mutations-t36.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const VE = 'src/logique/venues.js', TR = 'src/logique/trame.js', VR = 'src/interface/venues-rivale.js', HU = 'src/interface/hud.js', SI = 'src/interface/signes.js', GA = 'src/interface/gain.js', TG = 'src/interface/textes/gain.js',
  TV = 'src/interface/textes/venues.js', PG = 'src/jeu/page.js', CO = 'src/interface/couture.js',
  champ = ['tests/venues-258.test.mjs'], ecran = ['tests/venues-ecran-258.test.mjs'], noms = ['tests/venues-ecran-258.test.mjs', 'tests/noms-flocon-t33.test.mjs'], rangee = ['tests/panneaux-249.test.mjs'], part = ['tests/couture-part-258.test.mjs'], GS = 'tools/sondes/gestes-t36.mjs', sonde = ['tests/sondes-t36.test.mjs'];
const RV = 'src/logique/rivales/rivale.js', RC = 'src/logique/rivales/carmin.js', ES = 'src/logique/rivales/estimateurs.js', CH = 'src/logique/lieux/charger.js', LC = 'src/logique/lieux/carmin.json', LA = 'src/logique/lieux/contact.json',
  LS = 'tools/moteurs/lieux-s1.js', TA = 'src/interface/textes/acte2.js', TF = 'src/interface/textes/fins.js', ST = 'tools/sondes/carmin-t34.mjs', livre = ['tests/carmin-263.test.mjs'], sonde263 = ['tests/sondes-t36.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // V : le champ 62
  ['V1', 'elle vient dès qu\'elle est près, même immobile', VE, '>= (colonie ? VENUE.gagneColonie : VENUE.gagne) ?', '>= -99 ?', champ],
  ['V2', 'ses cellules coupées de son cœur viennent aussi', VE, 'if (tDelie[i] >= 0) continue;\n    const x', 'const x', champ],
  ['V3', 'un flocon vide se dit encore', VE, 'if (!(G[g].reste > 0)) continue;', '', champ],
  ['V4', 'tout flocon est de ton côté', VE, 'auPlusPres(org, G[g], L) <= auPlusPres(az, G[g], L) ? 1 : 0', '1', champ],
  ['V5', 'une colonie coupée compte encore', VE, 'compte[g] > 0 ? ETATS_COLONIE.reliee : ETATS_COLONIE.coupee', 'ETATS_COLONIE.reliee', champ],
  ['V6', 'arrivée au bord et arrêtée, elle n\'est plus dite', VE, 'if (d <= VENUE.bord * VENUE.bord) return ETATS_VENUE.bord;', '', champ],
  ['V7', 'une colonie se juge d\'aussi loin qu\'un flocon', VE, 'const loin = colonie ? VENUE.loinColonie : VENUE.loin;', 'const loin = VENUE.loin;', champ],
  // R : la rivale montrée
  ['R1', 'la seule rivale que nomme l\'objectif', TR, 'if (visee !== null || monde.etatJ2 === undefined) return visee;', 'return visee;', champ],
  // S : les lignes
  ['S1', 'la même venue se redit aussitôt', VR, 'tic - (mange ? repas : dits)[g] < SILENCE_VENUE', 'false', ecran],
  ['S2', 'arrêtée au bord, elle vient encore toutes les minutes', VR, 'if (tic - la[g] > PATIENCE_VENUE) arrive[g] = 1;', 'arrive[g] = 1;', ecran],
  ['S3', 'un ralentissement fait taire la ligne', VR, 'PATIENCE_VENUE = 30', 'PATIENCE_VENUE = 1', ecran],
  ['S4', 'la carte dit « vient » tant qu\'elle est au bord', VR, ' || tic - dits[i.numero] >= DUREE_VIENT', '', ecran],
  ['S5', 'ce qu\'elle fait chez elle se dit', VR, ' || (!tien && V[b + VN_COTE] !== 1)', '', ecran],
  ['S6', 'de deux, celle qui vient avant celle qui mange', VR, '(mange ? 8 : V[b', '(mange ? 0.5 : V[b', ecran],
  ['S7', 'de deux, le tien ne passe plus avant', VR, ' + (tien ? 4 : 0)', '', ecran],
  ['S8', 'l\'autre ligne couvre celle d\'une colonie partie', VR, '{ libre = tic + LIGNE; lignes.push(partie); }', 'lignes.push(partie);', ecran],
  ['S9', 'une colonie partie attend son tour', VR, 'presse: true, tient: () => parties', 'tient: () => parties', ecran],
  ['S10', 'la ligne reste quand la colonie est revenue', VR, 'tient: () => parties.every((o, k) => o.partie && o.fois === fois[k])', 'tient: () => true', ecran],
  ['S11', 'repartie dans les six secondes, elle se tait', VR, ' && o.fois === fois[k]', '', ecran],
  ['S12', 'une colonie que tu n\'as jamais eue est partie', VR, 'if (o.comptee) { o.comptee = false;', 'if (!o.partie) { o.comptee = false;', ecran],
  ['S13', 'hors d\'un objectif de stock, elle parle', VR, ' || !sousStock(vue)', '', ecran],
  ['S14', 'une partie reprise redit ce qui dure', VR, 'suivre(vue, neuf);', 'suivre(vue, false);', ecran],
  ['S15', 'là où ton corps est, la carte propose un Appel', VR, 'modele.ici.tienne = V[mieux + VN_TIENS] >= TENU_MIN;', 'modele.ici.tienne = false;', ecran],
  ['S16', 'une case à toi, et la carte n\'en propose plus', VR, 'modele.ici.tienne = V[mieux + VN_TIENS] >= TENU_MIN;', 'modele.ici.tienne = V[mieux + VN_TIENS] >= 1;', ecran],
  ['S17', 'une ou deux cases mortes disent « coupée »', VR, 'o.morte = e === ETATS_COLONIE.sans;', 'o.morte = false;', ecran],
  // H : l'Objectif
  ['H1', 'il baisse sans dire laquelle est partie', HU, 'if (n > 0) p.condition = n > 1 ? motPlusieurs(n) : motPartie(partie.nom, partie.morte);', '', ecran],
  ['H2', 'sa pastille ne se grise pas', HU, 'grises |= 1 << k; ', '', ecran],
  ['H3', 'la pastille grisée d\'un lieu passe au suivant', HU, 'p.pastilles.total = ob.nombre; sansGrises(p.pastilles);', 'p.pastilles.total = ob.nombre;', ecran],
  // G : la carte
  ['G1', 'le mot n\'est pas sur la carte', SI, 'if (quoi === 1) venue();', '', ecran],
  ['G2', 'le même mot partout, qu\'elle vienne ou qu\'elle mange', SI, 'motVenue(i.souche, i.mange)', 'motVenue(i.souche, true)', ecran],
  ['G3', 'la souris propose toujours un Appel', SI, 'phraseVenue(i.souche, i.mange, i.tienne)', 'phraseVenue(i.souche, i.mange)', ecran],
  // N : les noms
  ['N1', 'une colonie se nomme parmi les flocons', GA, 'b.colonie !== true) return', 'b !== null) return', noms],
  ['N2', 'la page ne sait plus laquelle est une colonie', PG, '...(g.colonie ? { colonie: true } : {}), ', '', noms],
  ['N3', 'une colonie « coupé de toi »', TG, '(estColonie(c.nom) ? FL_ELLE : FL)[c.etat]', 'FL[c.etat]', noms],
  ['N5', 'une colonie vide se remplace par une autre', TG, '${estColonie(c.nom) ? \'vise un flocon\' : \'vises-en un autre\'}', 'vises-en un autre', ecran],
  ['N6', '« la colonie est coupé »', TG, 'est coupé${estColonie(c.nom) ? \'e\' : \'\'} de ton cœur', 'est coupé de ton cœur', ecran],
  ['N4', '« ton » et « le » se confondent', TV, '`${tienne ? \'ton\' : \'le\'} ${nomFlocon(nom)}`', '`le ${nomFlocon(nom)}`', ecran],
  // C : la croix d'une rupture
  ['T1', 'au téléphone, un nom long déborde encore', TG, 'ligne.length > DEUX_LIGNES ? sansSonNom(c)', 'ligne.length > 99 ? sansSonNom(c)', rangee],
  ['T2', 'une colonie y perd son genre', TG, "n = elle ? 'Colonie' : 'Flocon'", "n = 'Flocon'", rangee],
  ['T3', 'une hausse y devient une chute', TG, 'I(c.hausse ? `${n} te nourrit', 'I(false ? `${n} te nourrit', rangee],
  ['C1', 'elle joint deux bras de la même part coupée', CO, 'if (part && bras[h].tient === bras[k].tient)', 'if (false)', part],
  ['C2', 'le bras de l\'autre côté, quatrième, n\'est pas essayé', CO, 'if (autre >= BRAS_MAX) bras[BRAS_MAX - 1] = bras[autre]; ', '', part],
  ['C3', 'elle refuse sans dire pourquoi', CO, 'refus: r.refus ?? REFUS_PART', 'refus: r.refus', part],
  // E : l'outil de la borne de l'attente (256 b 3)
  ['E1', 'le journal entier perd les ordres dont l\'épingle naît un pouls plus tard', GS, 'if (sans >= 0 && c.epingle !== undefined', 'if (c.epingle !== undefined', sonde],
  ['E2', 'la pioche de fin de lieu arrête le rejeu', GS, '{ choisirCarte(P, { carte: c.carte }); continue; }', 'continue;', sonde],
  ['E3', 'une partie perdue faute de stock se lit à 0 P', GS, " || e.cause === 'stockInsuffisant'", '', sonde],
  ['E4', 'une reprise ne retrouve pas les épingles nées après elle', GS, 'if (q !== null) noms.set(q[0], e.n);', '', sonde],
  // (J, décisions 263 et 264 : le lieu livré)
  ['J1', 'elle pose son dernier Appel libre', RV, 'monde.etatJ2.lieu.appelDeCoupe === 1 ||', 'false ||', livre],
  ['J2', 'elle en garde deux', RV, 'const garde = jetonsDisponibles(org) < 2 &&', 'const garde = jetonsDisponibles(org) < 3 &&', livre],
  ['J3', 'le chargeur ne pose pas la donnée', CH, '  if (d.appelDeCoupe === 1) L.appelDeCoupe = 1;\n', '', livre],
  ['J4', 'à 0, la donnée vaut 1', CH, 'if (d.appelDeCoupe === 1) L.appelDeCoupe = 1;', 'if (d.appelDeCoupe !== undefined) L.appelDeCoupe = 1;', livre],
  ['J5', 'la donnée ne se vérifie pas', CH, 'for (const c of [\'coupeAnnoncee\', \'appelDeCoupe\'])', 'for (const c of [\'coupeAnnoncee\'])', livre],
  ['J6', 'les ciseaux ne se vérifient pas', CH, 'for (const c of [\'coupeAnnoncee\', \'appelDeCoupe\'])', 'for (const c of [\'appelDeCoupe\'])', livre],
  ['J7', 'le prix d\'une coupe ne se vérifie pas', CH, 'if (d.prixCoupe !== undefined && !(', 'if (false && !(', livre],
  ['J8', 'sa Curiosité ne se vérifie pas', CH, 'if (r.curiositeDepart !== undefined && !REGLAGES.curiosite.includes(r.curiositeDepart))', 'if (false)', livre],
  ['J9', 'sa Curiosité est celle du joueur', CH, 'poserCuriosite(org, r.curiositeDepart ?? curiosite);', 'poserCuriosite(org, curiosite);', livre],
  ['J10', 'le prix du lieu n\'est pas lu', ES, 'c.prix = monde.etatJ2.lieu.prixCoupe ?? D.prixCoupe;', 'c.prix = D.prixCoupe;', livre],
  ['J11', 'la coupe du raid ne s\'annonce pas', RC, 'if (annoncer !== null) annoncer(', 'if (false) annoncer(', livre],
  ['J12', 'le raid coupe encore à la Morsure', RC, 'if (annoncer === null) couperRaid(monde, r, R, T, pacte);', 'couperRaid(monde, r, R, T, pacte);', livre],
  ['J13', 'le raid coupe encore une fois après', RC, 'if (annoncer === null) couperRaid(monde, r, R, T, sousPacte(monde, r));', 'couperRaid(monde, r, R, T, sousPacte(monde, r));', livre],
  ['J14', 'aucune cellule ne porte sa coupe', RV, 'acte === 0 && parable(monde)) porter(', 'acte === 0 && conduite(monde)) porter(', livre],
  ['J15', 'la Lame ne fait pas tomber ses ciseaux', RV, '  if (!parable(monde)) return;', '  if (!conduite(monde)) return;', livre],
  ['J16', 'l\'Appel de sa coupe annoncée n\'est pas compté', RV, ': parable(monde) ? jetonsDisponibles(org) > 0 :', ': reglee ? jetonsDisponibles(org) > 0 :', livre],
  ['J17', 'La moisson oublie l\'Appel gardé', LC, '"appelDeCoupe": 1', '"appelDeCoupe": 0', livre],
  ['J18', 'Premier contact ne dit plus rien de l\'Appel gardé', LA, '"appelDeCoupe": 0, ', '', livre],
  ['J19', 'Premier contact prend la règle', LA, '"appelDeCoupe": 0', '"appelDeCoupe": 1', livre],
  ['J20', 'une coupe lui coûte 15', LC, '"prixCoupe": 0', '"prixCoupe": 15', livre],
  ['J21', 'le flocon d\'en haut à droite revient à sa place', LC, '"x": 76, "y": 35,', '"x": 80, "y": 30,', livre],
  ['J22', 'elle a quatre Appels', LC, '"jetons": 3, "humeur"', '"jetons": 4, "humeur"', livre],
  ['J23', 'le joueur en a trois', LC, '"jetonsJoueur": 4', '"jetonsJoueur": 3', livre],
  ['J24', 'le lieu d\'avant garde le flocon déplacé', LS, 'g.x = 80; g.y = 30;', '', livre],
  ['J25', 'le lieu d\'avant garde ses quatre Appels de joueur', LS, 'for (const c of [\'ordres\', \'jetonsJoueur\',', 'for (const c of [\'ordres\',', livre],
  ['J26', 'le carnet dit encore 100 P', TA, 'À 0:00, il te faut 90 P en stock', 'À 0:00, il te faut 100 P en stock', livre],
  ['J27', 'la carte de fin dit encore 100 P', TF, 'STOCK_CARMIN = 90', 'STOCK_CARMIN = 100', livre],
  ['J28', 'le carnet ne dit plus [Piller]', TA, ', et [Piller] dans les 30 dernières secondes.\'', '.\'', livre],
  ['J29', 'la sonde lit le lieu d\'avant pour le lieu livré', ST, 'livre: d => { Object.assign(d, lieuCarminLivre()); }', 'livre: () => {}', sonde263],
  ['J30', 'le joueur simulé n\'a plus son cœur au lieu livré', ST, ' || lieu.aides.includes(\'deplacerCoeur\')', '', sonde263],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-t36.mjs <copie> [--json] [--seules=V1,S2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t36 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
