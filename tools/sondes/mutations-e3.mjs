// PLASMODE v2 — les mutations du lot E3 du J3 (décisions 97 d, 106 c, 120 f et 136 ; lot-e3.md), versées au dépôt par
// les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r9b.mjs.
// B1 à B6 : le bloc de campagne de l'acte II en version 2 (décision 97 d ; essais « E3 » de tests/campagne-acte2.test.mjs) ;
// P1, P2 : fusionFaite portée d'un lieu de l'acte II au suivant (décision 136) ; G1, G2 : les greffes au champ 23
// (décision 106 c ; tests/glyphes.test.mjs) ; S1 : la page relit un bloc de version 1 (tests/page-acte2.test.mjs) ;
// N1, N2 : vouer refuse une carte dont la notion est fermée (décision 120 f ; tests/organes.test.mjs).
//
// Usage : node tools/sondes/mutations-e3.mjs <copie> [--json] [--seules=B1,N1,…]
//         node tools/sondes/mutations-e3.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie, restreints à `--test-name-pattern` quand la mutation en donne un) ; le fichier est rendu à son
//   texte d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec d'un essai nommé,
//   tools/sondes/juger-mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) ;
//   code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CA = 'src/jeu/campagne.js', PA = 'src/jeu/partie.js', PG = 'src/jeu/page.js', TR = 'src/logique/trame.js';
const VU = 'src/interface/vue-ecran.js', VO = 'src/logique/organes/vouer.js', CM = 'src/logique/commandes.js';
const T_CAMP = ['tests/campagne-acte2.test.mjs'], T_GLY = ['tests/glyphes.test.mjs'], T_PAGE = ['tests/page-acte2.test.mjs'];
const T_ORG = ['tests/organes.test.mjs'];
// [id, nom, fichier, motif, remplacement, essais, motif de nom des essais (ou null : tous)]
const MUTATIONS = [
  ['B1', 'bloc : la version écrite reste 1 (les 7 octets neufs ignorés à la lecture)', CA,
    'const VERSION_BLOC_II = 2,', 'const VERSION_BLOC_II = 1,', T_CAMP, 'E3'],
  ['B2', 'bloc : les deux cases de greffe échangées à l\'écriture', CA,
    'vue.setUint8(v2 + 4, (g[0] & 15) | (g[1] & 15) << 4);', 'vue.setUint8(v2 + 4, (g[1] & 15) | (g[0] & 15) << 4);', T_CAMP, 'E3'],
  ['B3', 'bloc : fusionFaite non écrite (bit 7 de l\'octet d\'attente)', CA,
    ' | (p && p.fusionFaite ? FUSION_BIT : 0));', ');', T_CAMP, 'E3'],
  ['B4', 'bloc : la case d\'une greffe en attente non écrite (bit 4)', CA,
    '(xg > 0 && x.case === 1 ? CASE_BIT : 0)', '0', T_CAMP, 'E3'],
  ['B5', 'bloc de version 1 : l\'acquis non dérivé du génome (0)', CA,
    'if (c.rang > LIEUX_ACTE_I.length) { p.acquis = acquisDuPorte(0, p.genome, null, p.expressionEnAttente);', 'if (c.rang > LIEUX_ACTE_I.length) { p.acquis = 0;', T_CAMP, 'E3'],
  ['B6', 'bloc : les bits réservés 5-6 de l\'octet d\'attente acceptés', CA,
    ' || (at & 0x60) !== 0', '', T_CAMP, 'E3'],
  ['P1', 'fusionFaite portée non appliquée au lieu suivant', PA,
    'if (acteII && porte.fusionFaite === 1) monde.etatJ2.fusionFaite = 1;', '', T_CAMP, 'E3'],
  ['P2', 'fusionFaite rendue à 0 par porteePartie', PA,
    'fusionFaite: (m.etatJ2.fusionFaite | 0) !== 0 ? 1 : 0', 'fusionFaite: 0', T_CAMP, 'E3'],
  ['G1', 'champ 23 : les deux cases de greffe échangées', TR,
    '(gf[0] & 15) << 12 | (gf[1] & 15) << 16', '(gf[1] & 15) << 12 | (gf[0] & 15) << 16', T_GLY, 'E3'],
  ['G2', 'greffesPortees : la case 1 lue aux bits de la case 0', VU,
    'return [(v >> SO_GREFFES) & 15, (v >> (SO_GREFFES + 4)) & 15];', 'return [(v >> SO_GREFFES) & 15, (v >> SO_GREFFES) & 15];', T_GLY, 'E3'],
  ['S1', 'page : un bloc de l\'acte II de version 1 (72 octets) lu comme un bloc du J2', PG,
    ' || b.byteLength === TAILLE_BLOC_CAMPAGNE_II_V1;', ';', T_PAGE, 'E3'],
  ['N1', 'vouerSite : la notion de la carte non vérifiée', VO,
    "if (ouverte !== null && !ouverte(monde, carte)) return 'notion fermée';", '', T_ORG, 'E3'],
  ['N2', 'vouer : notionOuverte non passée à vouerSite', CM,
    'vouerSite(monde, org, c.site, c.carte, notionOuverte)', 'vouerSite(monde, org, c.site, c.carte)', T_ORG, 'E3'],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e3.mjs <copie> [--json] [--seules=B1,N1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e3 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais, filtre] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, filtre, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...(filtre ? [`--test-name-pattern=${filtre}`] : []), ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, filtre, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
