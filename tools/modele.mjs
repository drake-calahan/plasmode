// docs/v2/modele.md dit-il ce que fait le code ? Une seule source de vérité pour les paramètres (src/logique/parametres.js,
// src/logique/regles.js) et pour l'ordre du tic (les étapes que pose installerRegles).
//   node tools/modele.mjs            vérifie le tableau des paramètres et l'ordre du tic de docs/v2/modele.md
//   node tools/modele.mjs --ecrire   réécrit le tableau des paramètres, entre ses deux repères
// tests/modele.test.mjs fait la même vérification dans npm test.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SCALAIRES, PAR_NUTRIMENT, REGLABLES } from '../src/logique/parametres.js';
import { REGLES, installerRegles } from '../src/logique/regles.js';
import { creerMonde } from '../src/logique/monde.js';

export const FICHIER = fileURLToPath(new URL('../docs/v2/modele.md', import.meta.url));
export const DEBUT = '<!-- parametres:debut -->', FIN = '<!-- parametres:fin -->';

/** Un nombre écrit à la française (virgule décimale). */
const nombre = v => String(v).replace('.', ',');

/** Ce que la commande regler accepte pour ce paramètre. */
function reglable(nom) {
  const r = REGLABLES[nom];
  if (!r) return 'non';
  const pas = r.pas === 1 ? ', entier' : r.pas > 0 ? `, pas ${r.pas === 1 / 8 ? '1/8' : nombre(r.pas)}` : '';
  return `${nombre(r.min)} à ${nombre(r.max)}${pas}${r.parNutriment ? ', par nutriment' : ''}`;
}

/** Le tableau des paramètres, tel que modele.md doit le contenir entre ses repères. */
export function tableauParametres() {
  const l = [DEBUT,
    '| Paramètre | Valeur | Unité | Effet | Réglable (`regler`) |', '|---|---|---|---|---|'];
  for (const [nom, [v, unite, effet]] of Object.entries(SCALAIRES)) l.push(`| \`${nom}\` | ${nombre(v)} | ${unite} | ${effet} | ${reglable(nom)} |`);
  l.push('', 'Par nutriment (un tableau de longueur K ; valeur du sucre, nutriment 0 ; valeur des autres nutriments) :', '',
    '| Paramètre | Sucre ; autres | Unité | Effet | Réglable (`regler`) |', '|---|---|---|---|---|');
  for (const [nom, [sucre, autre, unite, effet]] of Object.entries(PAR_NUTRIMENT)) l.push(`| \`${nom}\` | ${nombre(sucre)} ; ${nombre(autre)} | ${unite} | ${effet} | ${reglable(nom)} |`);
  l.push('', 'Options des règles (communes à tous les organismes, `installerRegles(monde, options)`, gardées dans `monde.etat.regles`) :', '',
    '| Option | Valeur |', '|---|---|');
  for (const [nom, v] of Object.entries(REGLES)) l.push(`| \`${nom}\` | ${nombre(v)} |`);
  l.push(FIN);
  return l.join('\n');
}

/**
 * Les étapes du tic que pose installerRegles, dans l'ordre : « nom » ou « nom (1/s) » ; l'étape des commandes (phase -1 :
 * elle ne joue que quand la file n'est pas vide, monde.js) est nommée seule.
 */
export function etapesDuTic() {
  const monde = installerRegles(creerMonde({ largeur: 8, hauteur: 8 }));
  return monde.etapes.map(e => e.periode === 1 || e.phase < 0 ? e.nom : `${e.nom} (${e.periode === 10 && e.phase === 9 ? '1/s' : `${e.periode}:${e.phase}`})`);
}

/** Les étapes que nomme la ligne « Ordre du tic » de modele.md (noms entre accents graves, « (1/s) » collé au nom). */
export function etapesDuDocument(texte) {
  const ligne = texte.split('\n').find(l => l.startsWith('Ordre du tic :'));
  if (!ligne) return null;
  return [...ligne.matchAll(/`([a-zA-Z]+)`( \(1\/s\))?/g)].map(m => m[1] + (m[2] ?? ''));
}

/** Ce qui ne va pas dans modele.md (liste vide si tout est à jour). */
export function fautes(texte = readFileSync(FICHIER, 'utf8')) {
  const f = [];
  const a = texte.indexOf(DEBUT), b = texte.indexOf(FIN);
  if (a < 0 || b < 0) f.push('repères du tableau des paramètres absents');
  else if (texte.slice(a, b + FIN.length) !== tableauParametres()) f.push('le tableau des paramètres n\'est plus à jour (node tools/modele.mjs --ecrire)');
  const doc = etapesDuDocument(texte), code = etapesDuTic();
  if (!doc) f.push('ligne « Ordre du tic : » absente');
  else if (doc.join(' → ') !== code.join(' → ')) f.push(`ordre du tic : le document dit ${doc.join(' → ')}, le code fait ${code.join(' → ')}`);
  return f;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--ecrire')) {
    const s = readFileSync(FICHIER, 'utf8'), a = s.indexOf(DEBUT), b = s.indexOf(FIN);
    if (a < 0 || b < 0) { console.error(`repères du tableau des paramètres absents de ${FICHIER}`); process.exit(1); }
    writeFileSync(FICHIER, s.slice(0, a) + tableauParametres() + s.slice(b + FIN.length));
    console.log(`tableau des paramètres réécrit dans ${FICHIER}`);
  }
  const f = fautes();
  if (f.length) { console.error('docs/v2/modele.md en désaccord avec le code :\n- ' + f.join('\n- ')); process.exit(1); }
  console.log(`docs/v2/modele.md : ${Object.keys(SCALAIRES).length} paramètres, ${Object.keys(PAR_NUTRIMENT).length} par nutriment, ${Object.keys(REGLES).length} options, ordre du tic : ${etapesDuTic().join(' → ')}`);
}
