// Lot A1 du J3 (cahier du J3, § 7.1, rang 7 bis ; § 2.1, reprise M4 et m2 ; preuves du lot, J3-111) : l'arène des lieux
// de l'acte II, tools/arene.mjs et tools/arene-ecran.mjs.
//   (1) le parseur lit --lieu dedale, --fermer deplacerCoeur et --critere 73c, et l'en-tête JSONL les rend ; --ablation
//       est l'alias de --fermer ; --critere se lit en chaîne (« 73c », « 36c » ; à e28af5e, par Number : NaN), une chaîne
//       de chiffres seuls reste le nombre d'un critère du jalon 1 ; une option inconnue, un lieu inconnu, une notion
//       inconnue, une valeur manquante sont refusés ; --fermer hors d'un lieu de l'acte II aussi ;
//   (2) un lieu de l'acte II pas encore livré (ses données absentes) est refusé proprement, code 2, sans pile ni ligne
//       écrite, avec le lot qui le livre ; les six lieux, par les deux outils ; une option inconnue, code 2 ;
//   (3) sous --fermer, chaque graine se joue en deux bras appariés, privé (la notion ôtée du lieu) puis muni, après la
//       ligne d'en-tête ; une notion que le lieu n'ouvre pas est refusée avant toute ligne ;
//   (4) --agreger saute la ligne d'en-tête et sépare les bras.
// La scène jouée en (3) est celle de l'objectif sortie que le lot L1 fournit (tests/aides/couloir-sortie.mjs), Le dédale
// n'étant pas chargeable (lot L2) : écart déclaré au rapport (docs/v2/j3/lot-a1.md).
// Mutations qui doivent faire échouer l'essai : --critere relu par Number ; l'alias --ablation ôté ; l'en-tête sans la
// notion fermée ; le refus d'un lieu pas encore livré ôté ; le bras muni non joué ; le bras privé qui ne ferme pas la
// notion ; --agreger qui compte l'en-tête.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lireOptions, entete, agreger } from '../tools/arene.mjs';
import { lireOptions as lireOptionsEcran, entete as enteteEcran } from '../tools/arene-ecran.mjs';
import { jouerTrancheActe2, fermerNotion, notionDeCommande, LOT_DU_LIEU, RefusArene } from '../tools/arene-acte2.mjs';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { lieuRivale } from './aides/contact-rivale.mjs';
import { CRITERES_J2 } from '../tools/arene-j2.mjs';
import { CRITERES_SUITE } from '../tools/arene-j2-suite.mjs';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const ECRAN = fileURLToPath(new URL('../tools/arene-ecran.mjs', import.meta.url));
const RACINE = fileURLToPath(new URL('..', import.meta.url));
const noeud = (outil, args) => spawnSync(process.execPath, [outil, ...args], { encoding: 'utf8', cwd: RACINE });

test('A1 (1) : le parseur de l\'arène lit --lieu dedale, --fermer deplacerCoeur, --critere 73c et les rend dans l\'en-tête JSONL ; --ablation est l\'alias de --fermer ; --critere en chaîne', () => {
  const o = lireOptions(['--lieu', 'dedale', '--automate', 'novice', '--fermer', 'deplacerCoeur', '--critere', '73c', '--graines', '1-20']);
  assert.equal(o.lieu, 'dedale');
  assert.equal(o.fermer, 'deplacerCoeur');
  assert.equal(o.critere, '73c', 'lu en chaîne, pas par Number (NaN)');
  const t = JSON.stringify(entete(o));
  assert.equal(t.includes('\n'), false, 'une ligne');
  assert.deepEqual(JSON.parse(t), { entete: { outil: 'arene', critere: '73c', lieu: 'dedale', automate: 'novice', fermer: 'deplacerCoeur', bras: ['prive', 'muni'], graines: [1, 20], duree: null } });
  // --ablation, alias ; sans --automate, le novice sous --fermer
  const a = lireOptions(['--lieu', 'carmin', '--ablation', 'retenue', '--critere', '58']);
  assert.equal(a.fermer, 'retenue');
  assert.deepEqual(entete(a).entete, { outil: 'arene', critere: '58', lieu: 'carmin', automate: 'novice', fermer: 'retenue', bras: ['prive', 'muni'], graines: [1, 1], duree: null });
  // sans --fermer : l'expert, un seul bras
  assert.deepEqual(entete(lireOptions(['--lieu', 'etau', '--critere', '36c'])).entete, { outil: 'arene', critere: '36c', lieu: 'etau', automate: 'expert', fermer: null, bras: ['muni'], graines: [1, 1], duree: null });
  // les critères du J1 et du J2 gardent leur lecture
  assert.equal(lireOptions(['--critere', '1']).critere, 1);
  assert.equal(lireOptions(['--critere', 'J2-32', '--lieu', 'detour', '--variante', 'expert']).critere, 'J2-32');
  assert.equal(lireOptions(['--critere', 'J2-27', '--lieu', 'reference', '--variante', 'sauvage']).lieu, 'reference');
  // refus
  for (const [argv, motif] of [
    [['--lieu', 'dedale', '--inconnue', '3'], /option inconnue --inconnue/],
    [['--lieu', 'atlantide'], /lieu « atlantide » inconnu/],
    [['--lieu', 'dedale', '--fermer', 'teleportation'], /notion inconnue/],
    [['--lieu', 'dedale', '--fermer'], /attend une valeur/],
    [['--critere', '73 c'], /illisible/],
    [['--lieu', 'detour', '--fermer', 'poussee'], /lieu de l'acte II/],
    [['--fermer', 'retenue'], /lieu de l'acte II/],
    [['--lieu', 'dedale', '--fermer', 'retenue', '--ablation', 'coupe'], /une seule notion/],
  ]) assert.throws(() => lireOptions(argv), e => e instanceof RefusArene && motif.test(e.message), argv.join(' '));
});

test('A1 (1) : le parseur de l\'automate à l\'écran lit les mêmes options et les rend dans son en-tête ; une option inconnue est refusée', () => {
  const o = lireOptionsEcran(['--lieu', 'dedale', '--ablation', 'deplacerCoeur', '--critere', '73c', '--graines', '1-5']);
  assert.deepEqual([o.lieu, o.fermer, o.critere], ['dedale', 'deplacerCoeur', '73c']);
  assert.deepEqual(enteteEcran(o).entete, { outil: 'arene-ecran', critere: '73c', lieu: 'dedale', automate: 'ecran', fermer: 'deplacerCoeur', bras: ['prive', 'muni'], graines: [1, 5], duree: null });
  assert.equal(lireOptionsEcran(['--critere', '36', '--lieu', 'contact']).critere, 36, 'J2-36 garde sa lecture');
  assert.equal(lireOptionsEcran(['--critere', '36c']).critere, '36c');
  assert.throws(() => lireOptionsEcran(['--bidule']), e => e instanceof RefusArene && /option inconnue --bidule/.test(e.message));
  assert.throws(() => lireOptionsEcran(['--lieu', 'contact', '--fermer', 'coupe']), RefusArene);
});

test('A1 (2) : un lieu de l\'acte II pas encore livré est refusé proprement (code 2, le lot qui le livre, aucune ligne ni fichier écrits), par l\'arène et par l\'automate à l\'écran ; une option inconnue, code 2', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'arene-a1-'));
  try {
    for (const lieu of LIEUX_ACTE_II) {
      if (existsSync(path.join(RACINE, 'src/logique/lieux', `${lieu}.json`))) continue;   // (un lieu livré plus tard)
      const sortie = path.join(dir, `${lieu}.jsonl`);
      const r = noeud(ARENE, ['--lieu', lieu, '--automate', 'novice', '--fermer', 'appel', '--critere', '73c', '--graines', '1-1', '--sortie', sortie]);
      assert.equal(r.status, 2, `${lieu} : ${r.stderr}`);
      assert.match(r.stderr, new RegExp(`« ${lieu} » n'est pas encore livré.*lot ${LOT_DU_LIEU[lieu]}`));
      assert.doesNotMatch(r.stderr, /\n\s+at /, 'sans pile');
      assert.equal(r.stdout, '', 'aucune ligne');
      assert.equal(existsSync(sortie), false, 'aucun fichier');
      const e = noeud(ECRAN, ['--lieu', lieu, '--critere', '36c', '--graines', '1-1']);
      assert.equal(e.status, 2, `${lieu} (écran) : ${e.stderr}`);
      assert.match(e.stderr, new RegExp(`« ${lieu} » n'est pas encore livré.*lot ${LOT_DU_LIEU[lieu]}`));
      assert.equal(e.stdout, '');
    }
    for (const outil of [ARENE, ECRAN]) {
      const r = noeud(outil, ['--lieu', 'dedale', '--option-inconnue']);
      assert.equal(r.status, 2, r.stderr);
      assert.match(r.stderr, /option inconnue --option-inconnue/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('A1 (3) : sous --fermer, chaque graine se joue en deux bras appariés après l\'en-tête, privé (la notion ôtée du lieu, aucune commande de la notion) puis muni ; une notion que le lieu n\'ouvre pas est refusée avant toute ligne', () => {
  const o = lireOptions(['--lieu', 'dedale', '--automate', 'novice', '--fermer', 'deplacerCoeur', '--critere', '73c', '--graines', '1-2', '--duree', '1200']);
  const ecrites = [];
  const l = jouerTrancheActe2(o, x => ecrites.push(JSON.parse(JSON.stringify(x))), { source: lieuCouloir() });
  assert.deepEqual(ecrites[0], entete(o), 'l\'en-tête d\'abord');
  assert.deepEqual(ecrites.slice(1).map(x => [x.graine, x.bras]), [[1, 'prive'], [1, 'muni'], [2, 'prive'], [2, 'muni']]);
  assert.equal(l.length, 4);
  for (const x of l) {
    assert.equal(x.critere, '73c'); assert.equal(x.lieu, 'dedale'); assert.equal(x.automate, 'novice'); assert.equal(x.fermer, 'deplacerCoeur');
    if (x.bras === 'prive') {
      assert.equal(x.notions.includes('deplacerCoeur'), false, 'la notion fermée dans le lieu');
      assert.equal(x.commandes.deplacerCoeur ?? 0, 0); assert.equal(x.pasCoeur, 0);
      assert.equal(x.gagne, false, `graine ${x.graine} : privé, le cœur ne sort pas`);
    } else {
      assert.ok(x.notions.includes('deplacerCoeur'), 'muni : toutes les notions du lieu');
      assert.ok((x.commandes.deplacerCoeur ?? 0) >= 1 && x.pasCoeur >= 1, `graine ${x.graine} : muni, ${JSON.stringify(x.commandes)}`);
    }
  }
  assert.throws(() => jouerTrancheActe2({ ...o, fermer: 'retenue' }, () => assert.fail('aucune ligne'), { source: lieuCouloir() }), e => e instanceof RefusArene && /n'ouvre pas cette notion/.test(e.message));
});

test('A1 (4) : --agreger saute la ligne d\'en-tête et sépare les bras', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'arene-a1-'));
  try {
    const f = path.join(dir, 't.jsonl');
    const o = lireOptions(['--lieu', 'dedale', '--fermer', 'deplacerCoeur', '--critere', '73c', '--graines', '1-2']);
    const base = { critere: '73c', lieu: 'dedale', automate: 'novice', fermer: 'deplacerCoeur' };
    const lignes = [entete(o), { ...base, bras: 'prive', graine: 1, gagne: false }, { ...base, bras: 'muni', graine: 1, gagne: true },
      { ...base, bras: 'prive', graine: 2, gagne: false }, { ...base, bras: 'muni', graine: 2, gagne: true }];
    writeFileSync(f, lignes.map(x => JSON.stringify(x)).join('\n') + '\n');
    const r = agreger([f]);
    assert.deepEqual(r.map(x => [x.partie, x.parties, x.victoires]), [['73c/dedale/novice/prive', 2, 0], ['73c/dedale/novice/muni', 2, 2]]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Contre-épreuve du lot A1 (docs/v2/j3/contre-a1.md, D1) : le parseur neuf de 7ebdc92 n'admettait pour --lieu que les
// lieux de la campagne et « reference » ; J2-03 (« duel ») et J2-53 (« campagne », docs/v2/j2/controle-final-2.md l. 134)
// ne se rejouaient plus par leur commande (code 2), alors qu'ils se jouaient à 25c29e9. Mutation qui doit faire échouer
// l'essai : la liste des places des critères du jalon 2 recopiée à la main (« reference » seule).
test('A1 (6) : --lieu admet chaque place des critères du jalon 2 (CRITERES_J2, CRITERES_SUITE : « duel » de J2-03, « campagne » de J2-53), et J2-03 et J2-53 se rejouent par leur commande', () => {
  let n = 0;
  for (const T of [CRITERES_J2, CRITERES_SUITE]) {
    for (const [critere, C] of Object.entries(T)) {
      for (const lieu of C.lieux) {
        for (const variante of C.variantes(lieu)) {
          const o = lireOptions(['--critere', critere, '--lieu', lieu, '--variante', variante, '--graines', '1-1']);
          assert.deepEqual([o.critere, o.lieu, o.variante], [critere, lieu, variante]);
          n++;
        }
      }
    }
  }
  assert.ok(n > 0);
  for (const [critere, lieu, variante] of [['J2-03', 'duel', 'permutee'], ['J2-53', 'campagne', 'symbiote']]) {
    const r = noeud(ARENE, ['--critere', critere, '--lieu', lieu, '--variante', variante, '--graines', '1-1', '--duree', '30']);
    assert.equal(r.status, 0, `${critere} --lieu ${lieu} : ${r.stderr}`);
    const { resume } = JSON.parse(r.stdout.trim().split('\n').at(-1));
    assert.deepEqual([resume.critere, resume.lieu, resume.variante, resume.parties], [critere, lieu, variante, 1]);
  }
  assert.throws(() => lireOptions(['--critere', 'J2-03', '--lieu', 'atlantide']), e => e instanceof RefusArene && /lieu « atlantide » inconnu/.test(e.message));
});

// Contre-épreuve du lot A1 (docs/v2/j3/contre-a1.md, D2) : l'ablation d'une notion dont une rivale du lieu se sert
// (Choix A1-6 : la notion reste au lieu et se ferme au joueur seul, par l'automate du bras privé) n'avait aucun essai ; les
// mutations C5 (l'expert fermé ne filtre plus les commandes de la notion) et C6 (la notion ôtée du lieu même quand une
// rivale s'en sert) survivaient. Scène : tests/aides/contact-rivale.mjs (Premier contact à l'acte II, la rivale Azur et le
// joueur ouvrant deplacerCoeur, objectif sortie). Mutations qui doivent faire échouer l'essai : C5 et C6.
test('A1 (7) : sous --fermer, une notion dont une rivale se sert reste au lieu et à la rivale, et se ferme au joueur seul : au bras privé, aucune commande de la notion ; au bras muni, le joueur s\'en sert', () => {
  const d = lieuRivale({ notion: 'deplacerCoeur' });
  const f = fermerNotion(d, 'deplacerCoeur');
  assert.equal(f.auJoueur, true, 'une rivale s\'en sert');
  assert.ok(f.source.notions.includes('deplacerCoeur'), 'la notion reste au lieu');
  assert.ok(f.source.rivales.length > 0 && f.source.rivales.every(r => r.notions.includes('deplacerCoeur')), 'la rivale la garde');
  for (const automate of ['novice', 'expert']) {
    const o = lireOptions(['--lieu', 'dedale', '--automate', automate, '--fermer', 'deplacerCoeur', '--critere', '73c', '--graines', '1-1', '--duree', '1500']);
    const l = jouerTrancheActe2(o, () => {}, { source: d });
    assert.deepEqual(l.map(x => x.bras), ['prive', 'muni']);
    const [prive, muni] = l;
    assert.ok(prive.notions.includes('deplacerCoeur'), `${automate} : la notion reste au lieu au bras privé`);
    assert.equal(prive.commandes.deplacerCoeur ?? 0, 0, `${automate} : le joueur privé n'en joue aucune (${JSON.stringify(prive.commandes)})`);
    assert.equal(prive.pasCoeur, 0, `${automate} : aucun pas commandé du cœur`);
    assert.ok((muni.commandes.deplacerCoeur ?? 0) >= 1 && muni.pasCoeur >= 1, `${automate} : muni, le joueur s'en sert (${JSON.stringify(muni.commandes)})`);
  }
});

// Contre-épreuve du lot A1 (D2, latent) : une notion fermée au joueur seul dont l'arène ne connaît aucune commande (troc,
// pacte, citerne, sphincter, relais, soin… : leurs commandes viennent avec leurs lots) aurait été jouée au bras privé comme
// au bras muni, sans refus ni trace. Elle est refusée (RefusArene), avant toute ligne ; ôtée du lieu quand aucune rivale ne
// s'en sert, elle reste admise (décision 17 du J2). Mutation qui doit faire échouer l'essai : le refus ôté.
// (Refondu au lot R6 du J3, décision 90 e : la notion troc a désormais ses commandes, traiter { acte: 'troc' } et accepter,
// que l'arène sait fermer au joueur seul ; l'exemple d'une notion sans commande connue devient pacte (lot R7). Forme
// d'avant : la même suite avec 'troc' partout où figure ici 'pacte' : « const d = lieuRivale({ notion: 'troc' }); »,
// « assert.throws(() => fermerNotion(d, 'troc'), e => … /troc/.test(e.message) … ) », « lireOptions([…, '--fermer',
// 'troc', …]) », « r.notions.filter(n => n !== 'troc') », « fermerNotion(s, 'troc') », « f.source.notions.includes('troc') ».)
// (Refondu au lot R7 du J3, décision 90 e : pacte et tribut ont désormais leurs commandes, traiter { acte: 'pacte' } et
// traiter { acte: 'tribut' } ; l'exemple d'une notion sans commande connue devient fusionner (lot R8). Forme d'avant : la
// même suite avec 'pacte' partout où figure ici 'fusionner' : « const d = lieuRivale({ notion: 'pacte' }); »,
// « assert.throws(() => fermerNotion(d, 'pacte'), e => … /pacte/.test(e.message) … ) », « lireOptions([…, '--fermer',
// 'pacte', …]) », « r.notions.filter(n => n !== 'pacte') », « fermerNotion(s, 'pacte') », « f.source.notions.includes('pacte') ».)
// (Refondu au lot R8 du J3, décision 90 e : fusionner a désormais sa commande, traiter { acte: 'fusionner' } ; l'exemple
// d'une notion sans commande connue devient relais (le Cœur relais, non livré : lot-e4b.md). Forme d'avant : la même suite
// avec 'fusionner' partout où figure ici 'relais' : « const d = lieuRivale({ notion: 'fusionner' }); »,
// « assert.throws(() => fermerNotion(d, 'fusionner'), e => … /fusionner/.test(e.message) … ) », « lireOptions([…,
// '--fermer', 'fusionner', …]) », « r.notions.filter(n => n !== 'fusionner') », « fermerNotion(s, 'fusionner') »,
// « f.source.notions.includes('fusionner') ».)
test('A1 (8) : --fermer d\'une notion dont une rivale se sert et dont l\'arène ne sait fermer aucune commande au joueur seul est refusé, avant toute ligne ; sans rivale qui s\'en sert, elle est ôtée du lieu', () => {
  const d = lieuRivale({ notion: 'relais' });
  assert.throws(() => fermerNotion(d, 'relais'), e => e instanceof RefusArene && /relais/.test(e.message) && /joueur seul/.test(e.message));
  const o = lireOptions(['--lieu', 'carmin', '--fermer', 'relais', '--critere', '58', '--graines', '1-1']);
  assert.throws(() => jouerTrancheActe2(o, () => assert.fail('aucune ligne'), { source: d }), e => e instanceof RefusArene && /joueur seul/.test(e.message));
  // aucune rivale ne s'en sert : la notion est ôtée du lieu, sans refus
  const s = structuredClone(d);
  for (const r of s.rivales) r.notions = r.notions.filter(n => n !== 'relais');
  const f = fermerNotion(s, 'relais');
  assert.equal(f.auJoueur, false);
  assert.equal(f.source.notions.includes('relais'), false);
  // les notions dont l'arène connaît les commandes ne sont pas refusées quand une rivale s'en sert
  // (lot E4, décision 90 e : les notions des commandes vouer, fermer et ouvrir, citerne et sphincter, s'ajoutent ; forme
  // d'avant : la même boucle sur ['appel', 'coupe', 'cran', 'garde', 'retenue', 'deplacerCoeur'])
  for (const n of ['appel', 'coupe', 'cran', 'garde', 'retenue', 'deplacerCoeur', 'citerne', 'sphincter']) assert.equal(fermerNotion(lieuRivale({ notion: n }), n).auJoueur, true, n);
  // (lot E4) la notion de chaque commande neuve : vouer porte celle de sa carte, fermer et ouvrir celle du Sphincter, un
  // Appel de soin la notion soin
  assert.equal(notionDeCommande({ type: 'vouer', org: 1, site: 0, carte: 'citerne' }), 'citerne');
  assert.equal(notionDeCommande({ type: 'vouer', org: 1, site: 0, carte: 'sphincter' }), 'sphincter');
  assert.equal(notionDeCommande({ type: 'fermer', org: 1, site: 0 }), 'sphincter');
  assert.equal(notionDeCommande({ type: 'ouvrir', org: 1, site: 0 }), 'sphincter');
  assert.equal(notionDeCommande({ type: 'appeler', org: 1, x: 0, y: 0, typeAppel: 'soin' }), 'soin');
  // (lot E4b, décision 90 e : la Bouche, vocation livrée ; vouer porte sa notion, que l'arène sait fermer au joueur seul.
  // Ajout : la forme d'avant n'avait pas ces deux lignes.)
  assert.equal(notionDeCommande({ type: 'vouer', org: 1, site: 0, carte: 'bouche' }), 'bouche');
  assert.equal(fermerNotion(lieuRivale({ notion: 'bouche' }), 'bouche').auJoueur, true, 'bouche');
  // (lot R6, décision 90 e : le Troc. traiter porte la notion troc pour l'acte troc, traiter sinon ; accepter porte troc ;
  // l'arène sait fermer troc au joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1, y: 10 }), 'troc');
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'devorer' }), 'traiter');
  assert.equal(notionDeCommande({ type: 'accepter', org: 1, rivale: 2 }), 'troc');
  assert.equal(fermerNotion(lieuRivale({ notion: 'troc' }), 'troc').auJoueur, true, 'troc');
  // (lot R7, décision 90 e : le Tribut et le Pacte. traiter porte la notion tribut pour l'acte tribut, pacte pour l'acte
  // pacte ; l'arène sait fermer l'une et l'autre au joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 20 }), 'tribut');
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'pacte' }), 'pacte');
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'epargner' }), 'traiter');
  for (const n of ['tribut', 'pacte']) assert.equal(fermerNotion(lieuRivale({ notion: n }), n).auJoueur, true, n);
  // (lot R8, décision 90 e : la Fusion. traiter porte la notion fusionner pour l'acte fusionner ; l'arène sait la fermer
  // au joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'traiter', org: 1, cible: 2, acte: 'fusionner' }), 'fusionner');
  assert.equal(fermerNotion(lieuRivale({ notion: 'fusionner' }), 'fusionner').auJoueur, true, 'fusionner');
  // (sprint S1, lot S1-1a, décision 90 e : « d'abord ». prioriser porte la notion priorite, que l'arène sait fermer au
  // joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'prioriser', org: 1, epingle: 1 }), 'priorite');
  assert.equal(fermerNotion(lieuRivale({ notion: 'priorite' }), 'priorite').auJoueur, true, 'priorite');
  // (sprint S1, lot S1-1b, décision 90 e : Tenir. appeler et remplacer portent la notion tenir avec l'ordre « tenir », la
  // leur sinon ; l'arène sait la fermer au joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  for (const c of [{ type: 'appeler', org: 1, x: 3, y: 3 }, { type: 'remplacer', org: 1, epingle: 1, x: 3, y: 3 }]) {
    assert.equal(notionDeCommande({ ...c, ordre: 'tenir' }), 'tenir', c.type);
    for (const ordre of [undefined, 'defaut']) assert.equal(notionDeCommande({ ...c, ordre }), 'appel', c.type);
  }
  assert.equal(fermerNotion(lieuRivale({ notion: 'tenir' }), 'tenir').auJoueur, true, 'tenir');
  // (sprint S1, tâche S1-2a1, décision 90 e : la Route. appeler porte la notion route avec l'ordre « route », appel avec
  // « prendre » et « explorer » ; l'arène sait la fermer au joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'appeler', org: 1, ordre: 'route', jalons: [[3, 3], [4, 4]] }), 'route');
  for (const ordre of ['prendre', 'explorer']) assert.equal(notionDeCommande({ type: 'appeler', org: 1, x: 3, y: 3, ordre }), 'appel', ordre);
  assert.equal(fermerNotion(lieuRivale({ notion: 'route' }), 'route').auJoueur, true, 'route');
  // (tâche S1-2a2, décisions 90 e et 158 d : Relier. appeler porte la notion relier avec l'ordre « relier » ; l'arène sait la fermer au
  // joueur seul. Ajout : la forme d'avant n'avait pas ces lignes.)
  assert.equal(notionDeCommande({ type: 'appeler', org: 1, ordre: 'relier', x: 3, y: 3, x2: 9, y2: 9 }), 'relier');
  assert.equal(fermerNotion(lieuRivale({ notion: 'relier' }), 'relier').auJoueur, true, 'relier');
  assert.equal(notionDeCommande({ type: 'inconnue' }), null);
});

// Lot L2, tâche 1 (cahier du J3, partie 4 § 5 et § 8.3) : les données d'un lieu présentes ne le livrent pas. L'arène joue
// un lieu dès que ses données sont là (le relevé de son lot en a besoin) ; `npm run verifier-ecran` (J3-100) et ce qui
// attend un lieu livré lisent lieuLivre : ses données chargeables ET sa ligne au tableau « Livraisons » du registre des
// recalages (docs/v2/j3/recalages.md, J3-84), que le lot de livraison remplit. Mutations qui doivent faire échouer
// l'essai : lieuLivre réduit à lieuChargeable ; la ligne de livraison lue sans les données.
test('L2 (1) : lieuLivre — un lieu est livré quand ses données sont chargeables et que le registre des recalages porte sa livraison ; les données seules ne suffisent pas', async () => {
  const { lieuLivre, lieuChargeable } = await import('../tools/arene-acte2.mjs');
  assert.equal(typeof lieuLivre, 'function', 'lieuLivre exporté par tools/arene-acte2.mjs');
  const registre = livraisons => `# Registre\n\n## Livraisons\n\n| Lieu | Commit de livraison | Décision |\n|---|---|---|\n${livraisons}\n## Recalages\n\n| Lieu | Levier | Clé | Avant | Après | Essai | Graines | Verdict | Décision |\n|---|---|---|---|---|---|---|---|---|\n`;
  const charge = LIEUX_ACTE_II.find(n => lieuChargeable(n)), absent = LIEUX_ACTE_II.find(n => !lieuChargeable(n));
  assert.ok(absent, 'un lieu de l\'acte II au moins sans données');
  assert.equal(lieuLivre(absent, { texte: registre(`| ${absent} | abc1234 | décision 999 |\n`) }), false, 'une livraison sans données ne livre pas');
  if (charge) {
    assert.equal(lieuLivre(charge, { texte: registre('') }), false, `${charge} : des données sans livraison au registre ne livrent pas`);
    assert.equal(lieuLivre(charge, { texte: registre(`| ${charge} | abc1234 | décision 999 |\n`) }), true, `${charge} : données et livraison`);
  }
  // le registre du dépôt (par défaut) : livré si et seulement si chargeable et inscrit au tableau « Livraisons »
  const { lireRegistre } = await import('../tools/verifier-recalages.mjs');
  const { readFileSync } = await import('node:fs');
  const inscrits = lireRegistre(readFileSync(path.join(RACINE, 'docs/v2/j3/recalages.md'), 'utf8')).livraisons.map(l => l.lieu);
  for (const n of LIEUX_ACTE_II) assert.equal(lieuLivre(n), lieuChargeable(n) && inscrits.includes(n), n);
});
