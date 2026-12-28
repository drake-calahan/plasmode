// PLASMODE v2 — le pilotage du J3 (cahier du J3, lot K1 ; partie 5 § 7, § 8.1 et § 10.F).
//
//   node tools/verif-j3.mjs --batteries <plan.json|->     J3-110 : chaque lieu du plan est livré ; sinon code 1 et la
//                                                          tâche `plan` de batteries-j3.yml échoue (aucune tranche ne part)
//   node tools/verif-j3.mjs --matrice <plan.json>          la matrice des tranches de la poussée (une ligne JSON)
//   node tools/verif-j3.mjs --branche <base>               la branche de batteries n'ajoute à <base> (origin/j3 dans la
//                                                          tâche plan) que batteries/plan.json (partie 5 § 7.2) ; sinon code 1
//   node tools/verif-j3.mjs --verdict <lieu> [relevés…]    la livraison d'un lieu par son outil (tools/verif-<lieu>.mjs
//                                                          --verdict sur les relevés donnés, ou sur ceux du registre)
//   node tools/verif-j3.mjs --taches [--final] [--base b63cc08]   J3-111 : l'historique de j3 contre docs/v2/j3/taches.md (les violations de la table EXCEPTIONS_TACHES, décisions 69 f et 74 a, sont rendues à part, dans `excusees` ; les commits des branches de FUSIONS_EXTERIEURES, décision 143 a, ne sont pas lus)
//   node tools/verif-j3.mjs --registre [--cahier <cahier du J3>]  le registre des critères contre la liste du cahier
//   node tools/verif-j3.mjs --cahier <cahier du J3> --liste       la liste des critères du cahier (tests/donnees/…tsv)
//   node tools/verif-j3.mjs --criteres-md                  réécrit docs/v2/j3/criteres.md depuis docs/v2/j3/criteres.json
//
// Le plan des batteries (batteries/plan.json, seul fichier neuf d'une branche batteries/**) : { lot, poussee?, cases: [{
// critere, lieu, variante?, automate?, outil?, profil?, forme?, graines: [a, b], poussee? }] } ; chaque case nomme son lieu
// (partie 5 § 7.2 : « critère, lieu, automate, tranche de graines »), sans quoi elle échapperait à J3-110 ; une case vaut une
// tranche d'au plus 25 graines ; au plus 250 cases par poussée (Choix de la partie 5 § 7.2 ; la limite de GitHub Actions
// est de 256 tâches par matrice). Une seconde poussée sur la même branche (extension à 240 graines, D13) ajoute ses cases
// avec `poussee: 2` et passe `poussee` du plan à 2 : la matrice ne porte que les cases de la poussée en cours.
//
// Lieux livrés (J3-110, leçon a du J2). Un lieu de l'acte II est livré quand, sur la tête dont part la branche :
//   1. son critère de livraison (J3-64 à J3-69) est « passe » au registre des critères (docs/v2/j3/criteres.json), avec
//      ses relevés (docs/v2/j3/verif-<lieu>-<essai>.jsonl) présents et le commit du relevé dans l'historique de la tête ;
//   2. l'outil du lieu rend un verdict tenu sur ces relevés (`node tools/verif-<lieu>.mjs --verdict <relevés>`, code 0) ;
//   3. la mesure de contournement J3-71 est « passe » pour ce lieu (champ `lieux` de J3-71 au registre), et chaque notion
//      que J3-71 inscrit à ce lieu (champ `notions` : la Poussée à Carmin, le cran à Trois cœurs, décision 66 du J3) y est
//      « passe » : si J3-71 ne la montre pas nécessaire, le lot ne ferme pas ;
//   4. la tâche de livraison (<lot>-2 : « Scripté et parade jusqu'à J3-6x », partie 4 § 8.1) est rendue au registre des
//      tâches (docs/v2/j3/taches.md), et sa contre-épreuve est tenue par un autre agent ;
//   5. les données du lieu (src/logique/lieux/<lieu>.json) n'ont pas changé depuis le commit du relevé : un recalage
//      après la livraison rejoue J3-64 à J3-71 avant que les batteries reprennent (partie 4 § 8.3 ; le registre des
//      recalages, J3-84, est écrit au lot L1).
// Les quatre lieux de l'acte I sont livrés par le J2 (décision 93 du cahier du J2, J2-38 40 sur 40 au troisième contrôle
// final), tant que leurs données n'ont pas changé depuis la tête de départ de j3 (b63cc08) : une refonte de La lampe par la
// passe de conception (P0-2) les rouvre jusqu'à sa nouvelle mesure. Le retrait d'une clé de CLES_RETIREES (plafondActeI,
// décision 58 : aucune partie ne change) n'est pas un changement de leurs données. Décision 62 (d) du J3 : un lieu de l'acte
// I changé depuis b63cc08 est livré par sa relivraison, inscrite au registre docs/v2/j3/livraisons-acte1.json (J2-38 du
// Scripté, graines 1 à 10, 10 sur 10, au commit joué, relevés présents, données inchangées depuis ce commit).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { idCase, TRANCHE, OUTILS } from './tranche-ci.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
/** La tête de départ de j3 : la fusion du J2 dans v2 (décision 93 du J2, décision 1 du § 0.8). */
export const BASE_J3 = 'b63cc08';
/** Au plus 250 cases par poussée (partie 5 § 7.2). */
export const CASES_MAX = 250;
/** Les états d'un critère au registre. */
export const ETATS = Object.freeze(['a faire', 'en cours', 'passe', 'echoue', 'date', 'arrete']);

/** Les lieux que les batteries peuvent jouer, et ce qui prouve leur livraison. */
export const LIEUX_J3 = Object.freeze({
  eveil: { acte: 1, livraison: 'décision 93 du J2' },
  detour: { acte: 1, livraison: 'décision 93 du J2' },
  contact: { acte: 1, livraison: 'décision 93 du J2', outil: 'tools/verif-contact.mjs' },
  lampe: { acte: 1, livraison: 'décision 93 du J2', outil: 'tools/verif-lampe.mjs' },
  carmin: { acte: 2, lot: 'L3', critere: 'J3-64', outil: 'tools/verif-carmin.mjs' },
  merdesel: { acte: 2, lot: 'L5', critere: 'J3-65', outil: 'tools/verif-merdesel.mjs' },
  fievre: { acte: 2, lot: 'L4', critere: 'J3-66', outil: 'tools/verif-fievre.mjs' },
  troiscoeurs: { acte: 2, lot: 'L6', critere: 'J3-67', outil: 'tools/verif-troiscoeurs.mjs' },
  dedale: { acte: 2, lot: 'L2', critere: 'J3-68', outil: 'tools/verif-dedale.mjs' },
  etau: { acte: 2, lot: 'L7', critere: 'J3-69', outil: 'tools/verif-etau.mjs' },
});

// ------------------------------------------------------------------------------------------- le plan (J3-110)

/** Lit et valide le plan des batteries ; lève une erreur en français sur la première faute. */
export function lirePlan(texte) {
  const p = JSON.parse(texte);
  if (!p || typeof p.lot !== 'string' || !p.lot) throw new Error('plan : il faut un lot (« lot »)');
  if (!Array.isArray(p.cases) || !p.cases.length) throw new Error('plan : aucune case');
  const poussee = p.poussee ?? 1, vues = new Set();
  for (const c of p.cases) {
    if (typeof c.critere !== 'string' || !/^J[123]-[0-9]{1,3}[a-z]?$/.test(c.critere)) throw new Error(`plan : critère ${JSON.stringify(c.critere)} (attendu J1-n, J2-n ou J3-n)`);
    if (c.lieu === undefined || c.lieu === null || c.lieu === '') throw new Error(`plan : case ${c.critere} sans lieu : chaque case nomme son lieu (partie 5 § 7.2), que J3-110 vérifie`);
    if (!LIEUX_J3[c.lieu]) throw new Error(`plan : lieu inconnu ${c.lieu} (${Object.keys(LIEUX_J3).join(', ')})`);
    if (c.outil !== undefined && !OUTILS[c.outil]) throw new Error(`plan : outil ${c.outil} inconnu`);
    const g = c.graines;
    if (!Array.isArray(g) || g.length !== 2 || !Number.isInteger(g[0]) || !Number.isInteger(g[1]) || g[0] < 1 || g[1] < g[0]) throw new Error(`plan : graines ${JSON.stringify(g)} de ${c.critere}`);
    if (g[1] - g[0] + 1 > TRANCHE) throw new Error(`plan : ${c.critere} ${g[0]}-${g[1]} : une case vaut au plus ${TRANCHE} graines`);
    const id = idCase(c);
    if (vues.has(id)) throw new Error(`plan : la case ${id} est deux fois au plan`);
    vues.add(id);
  }
  const n = p.cases.filter(c => (c.poussee ?? 1) === poussee).length;
  if (n > CASES_MAX) throw new Error(`plan : ${n} cases dans la poussée ${poussee}, au plus ${CASES_MAX} cases par poussée`);
  if (!n) throw new Error(`plan : aucune case dans la poussée ${poussee}`);
  return { ...p, poussee };
}

/** La matrice de la poussée en cours : les cases dont `poussee` (1 par défaut) est celle du plan, avec leur identifiant. */
export function matrice(plan) {
  return plan.cases.filter(c => (c.poussee ?? 1) === plan.poussee).map(c => ({ id: idCase(c), ...c }));
}

const tenue = v => /^tenu\b/.test((v ?? '').trim());

/** La tâche de livraison d'un lieu de l'acte II (<lot>-2) et sa contre-épreuve : la liste des manques. */
function manquesTache(lot, taches) {
  const code = `${lot}-2`, raisons = [];
  const t = taches.find(x => x.genre === 'tâche' && x.lot === lot && x.codes.includes(code));
  if (!t) return [`tâche de livraison ${code} absente du registre des tâches`];
  if (!/^rendue\b/.test(t.verdict)) raisons.push(`tâche ${code} non rendue (${t.verdict})`);
  const c = taches.find(x => x.genre === 'contre-épreuve' && x.lot === lot && x.codes.includes(code) && tenue(x.verdict) && x.agent !== t.agent);
  if (!c) raisons.push(`contre-épreuve de ${code} absente, non tenue ou du même agent`);
  return raisons;
}

/** Le registre des relivraisons des lieux de l'acte I (décision 62 d du J3) : docs/v2/j3/livraisons-acte1.json, {} s'il manque. */
export const FICHIER_LIVRAISONS = 'docs/v2/j3/livraisons-acte1.json';
export function lireLivraisons() {
  const u = new URL(`../${FICHIER_LIVRAISONS}`, import.meta.url);
  return existsSync(u) ? JSON.parse(readFileSync(u, 'utf8')) : {};
}

/** Les lignes JSON d'un relevé (chemin relatif à la racine du dépôt). */
export function lireReleve(f) {
  return readFileSync(new URL(f, `file://${RACINE}`), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
}

/**
 * J2-38 recompté sur les lignes des relevés d'une relivraison (contre-t2.md, m3) : lignes du critère J2-38 et du lieu,
 * graines 1 à 10 une fois chacune (les autres graines sont ignorées) ; une partie tient si elle est gagnée, du tic 5 600
 * au tic 6 290 au Détour (décision 226 a ; 6 290 à la décision 87 c du J2), avant 6 000 à Premier contact et à La lampe (la règle de J2-38 de tools/arene-j2.mjs),
 * gagnée à Éveil (seuil « gagnée » du registre). Rend { graines (vrai si 1 à 10 y sont une fois chacune), tenues }.
 */
export function recompterJ238(lieu, lignes) {
  const L = lignes.filter(l => l.critere === 'J2-38' && l.lieu === lieu && Number.isInteger(l.graine) && l.graine >= 1 && l.graine <= 10);
  const vues = new Set(L.map(l => l.graine));
  const ok = l => l.gagne === true && (lieu === 'detour' ? l.ticGagne >= 5600 && l.ticGagne <= 6290 : lieu === 'eveil' ? true : l.ticGagne < 6000);
  return { graines: L.length === 10 && vues.size === 10, tenues: L.filter(ok).length };
}

/**
 * Décision 62 (d) du J3 : un lieu de l'acte I dont les données ont changé depuis BASE_J3 est livré par sa relivraison
 * (registre `livraisons` : { decision, commit, releves, j238: { parties, tenues } }) — relevés présents, commit ancêtre de la
 * tête, données inchangées depuis ce commit, J2-38 (Scripté, graines 1 à 10) gagné 10 sur 10 au registre et recompté
 * 10 sur 10 sur les lignes des relevés (`lire`, contre-t2.md m3). Rend la liste des manques.
 * Limite (contre-t2.md, m3) : seul un changement des données du lieu rouvre sa livraison, comme l'écrit la décision 62 (d)
 * (« tant que leurs données ne changent pas ») ; un changement du code joué depuis le commit relivré (8eb2ab0 sur
 * regle.js après ffd8625) n'est pas vu par cet outil.
 */
function manquesActeI(lieu, { livraisons, existe, ancetre, lieuChange, lire }) {
  if (!lieuChange(lieu, BASE_J3)) return [];
  const R = livraisons[lieu];
  if (!R) return [`les données de ${lieu} ont changé depuis ${BASE_J3} (livraison du J2 rouverte)`];
  const raisons = [], releves = R.releves ?? [];
  if (!(R.j238 && R.j238.parties === 10 && R.j238.tenues === 10)) raisons.push(`relivraison de ${lieu} : J2-38 ${R.j238?.tenues ?? '—'} sur ${R.j238?.parties ?? '—'} (il faut 10 sur 10)`);
  const absents = releves.filter(f => !existe(f));
  if (!releves.length || absents.length) raisons.push(`relevé de la relivraison de ${lieu} absent : ${absents.join(', ') || '(aucun)'}`);
  else {
    const r = recompterJ238(lieu, releves.flatMap(f => lire(f)));
    if (!r.graines) raisons.push(`relevés de la relivraison de ${lieu} : il faut les graines 1 à 10 une fois chacune pour J2-38`);
    else if (r.tenues !== 10) raisons.push(`relivraison de ${lieu} : J2-38 recompté sur les relevés : ${r.tenues} sur 10 (il faut 10 sur 10)`);
  }
  if (!R.commit || !ancetre(R.commit)) raisons.push(`commit de la relivraison de ${lieu} (${R.commit ?? '—'}) hors de la tête de j3`);
  else if (lieuChange(lieu, R.commit)) raisons.push(`les données de ${lieu} ont changé depuis la relivraison (${R.commit})`);
  return raisons;
}

/**
 * J3-110 : chaque lieu du plan est-il livré ? deps : registre (criteres.json lu), taches (lireTaches), existe(f),
 * ancetre(commit) (le commit est dans l'historique de la tête), lieuChange(lieu, depuis) (les données du lieu ont changé
 * depuis ce commit), executer(lieu, relevés) → { code, sortie } (l'outil du lieu, --verdict), livraisons (le registre des
 * relivraisons de l'acte I, lireLivraisons() par défaut), lire(f) → lignes d'un relevé (lireReleve par défaut). Rend
 * { ok, lieux, refus }.
 */
export function verifierPlan(plan, deps) {
  const { registre, taches = [], existe = f => existsSync(new URL(f, `file://${RACINE}`)), ancetre = estAncetre, lieuChange = lieuAChange, executer = verdictLieu, lire = lireReleve } = deps;
  const livraisons = deps.livraisons ?? lireLivraisons();
  const de = id => registre.criteres.find(c => c.id === id);
  const lieux = [...new Set(matrice(plan).map(c => c.lieu).filter(Boolean))], refus = [];
  for (const lieu of lieux) {
    const L = LIEUX_J3[lieu], raisons = [];
    if (L.acte === 1) {
      raisons.push(...manquesActeI(lieu, { livraisons, existe, ancetre, lieuChange, lire }));
    } else {
      const c = de(L.critere), releves = c?.releves ?? [];
      if (!c || c.etat !== 'passe' || !releves.length) raisons.push(`pas de relevé ${L.critere} passé au registre des critères`);
      else {
        const absents = releves.filter(f => !existe(f));
        if (absents.length) raisons.push(`relevé ${L.critere} absent : ${absents.join(', ')}`);
        if (!c.commit || !ancetre(c.commit)) raisons.push(`commit du relevé ${L.critere} (${c.commit ?? '—'}) hors de la tête de j3`);
        else if (lieuChange(lieu, c.commit)) raisons.push(`les données de ${lieu} ont changé depuis le relevé ${L.critere} (${c.commit})`);
        if (!absents.length) { const v = executer(lieu, releves); if (v.code !== 0) raisons.push(`verdict de ${L.outil} manqué sur ${releves.join(', ')}`); }
      }
      const c71 = de('J3-71')?.lieux?.[lieu];
      if (!c71 || c71.etat !== 'passe') raisons.push(`mesure de contournement J3-71 non passée pour ${lieu}`);
      // décision 66 du J3 : la nécessité d'une notion reportée de l'acte I (Poussée à Carmin, cran à Trois cœurs)
      for (const [n, x] of Object.entries(c71?.notions ?? {})) if (x?.etat !== 'passe') raisons.push(`nécessité de ${n} non passée pour ${lieu} sous J3-71 (décision ${x?.decision ?? '—'}, ${x?.etat ?? 'sans état'})`);
      raisons.push(...manquesTache(L.lot, taches));
    }
    if (raisons.length) refus.push({ lieu, raisons });
  }
  return { ok: refus.length === 0, lieux, refus };
}

/** Le seul fichier neuf d'une branche de batteries (partie 5 § 7.2 : « et rien d'autre de neuf »). */
export const PLAN_BATTERIES = 'batteries/plan.json';

/**
 * La branche de batteries contre j3 : `fichiers` est la liste des fichiers que la branche change depuis sa base
 * (`git diff --name-only --no-renames <base>...HEAD`, ajouts, changements et retraits). Elle doit être exactement
 * batteries/plan.json : le code joué en CI est alors celui d'une tête de j3. Rend { ok, fichiers, refus }.
 */
export function verifierBranche(fichiers) {
  const refus = [], autres = fichiers.filter(f => f !== PLAN_BATTERIES);
  if (!fichiers.includes(PLAN_BATTERIES)) refus.push(`${PLAN_BATTERIES} absent des fichiers neufs de la branche`);
  if (autres.length) refus.push(`la branche change d'autres fichiers que ${PLAN_BATTERIES} : ${autres.join(', ')}`);
  return { ok: refus.length === 0, fichiers: [...fichiers], refus };
}

/** Les fichiers que HEAD change depuis sa base commune avec `base` ; lève une erreur si git échoue (base inconnue). */
export function fichiersDepuis(base, depot = RACINE) {
  const r = git(['diff', '--name-only', '--no-renames', `${base}...HEAD`], depot);
  if (r.status !== 0) throw new Error(`git diff ${base}...HEAD : ${r.stderr.trim()}`);
  return r.stdout.split('\n').map(x => x.trim()).filter(Boolean);
}

// ------------------------------------------------------------------------------------- --verdict d'un lieu

/** L'outil d'un lieu sur ses relevés : `node tools/verif-<lieu>.mjs --verdict <relevés>` ; rend { code, sortie }. */
export function verdictLieu(lieu, releves) {
  const outil = LIEUX_J3[lieu]?.outil;
  if (!outil) return { code: 2, sortie: `aucun outil de vérification pour ${lieu}` };
  if (!existsSync(new URL(outil, `file://${RACINE}`))) return { code: 2, sortie: `${outil} n'existe pas encore (lot ${LIEUX_J3[lieu].lot})` };
  const r = spawnSync(process.execPath, [outil, '--verdict', ...releves], { cwd: RACINE, encoding: 'utf8' });
  return { code: r.status ?? 1, sortie: (r.stdout + r.stderr).trim() };
}

// --------------------------------------------------------------------------------------- git (tête de j3)

// `maxBuffer` : le journal lu depuis b63cc08 a passé un mébioctet, la borne par défaut de Node (réunion de T2b-20 et T3-5)
const git = (args, depot = RACINE) => spawnSync('git', args, { cwd: depot, encoding: 'utf8', maxBuffer: 1 << 28 });
export const estAncetre = commit => git(['merge-base', '--is-ancestor', commit, 'HEAD']).status === 0;
/**
 * Les clés que des décisions retirent des données des lieux sans changer aucune partie : leur retrait n'est pas un
 * changement des données du lieu (la livraison tient). plafondActeI : décision 58 du J3 (J2-38 40 sur 40 aux mêmes tics,
 * empreinte sans la clé égale partout, tools/plafond-empreintes.mjs).
 */
export const CLES_RETIREES = Object.freeze({ plafondActeI: 'décision 58 du J3' });
/** Les données d'un lieu ont-elles changé entre les deux textes JSON ? Le retrait d'une clé de CLES_RETIREES n'en est pas un. */
export function donneesLieuChangent(avant, apres) {
  const a = JSON.parse(avant), b = JSON.parse(apres);
  for (const cle of Object.keys(CLES_RETIREES)) if (a && typeof a === 'object' && cle in a && !(cle in b)) delete a[cle];
  return JSON.stringify(a) !== JSON.stringify(b);
}
export const lieuAChange = (lieu, depuis) => {
  const chemin = `src/logique/lieux/${lieu}.json`;
  if (git(['diff', '--quiet', depuis, 'HEAD', '--', chemin]).status === 0) return false;
  const avant = git(['show', `${depuis}:${chemin}`]), apres = git(['show', `HEAD:${chemin}`]);
  if (avant.status !== 0 || apres.status !== 0) return true;
  return donneesLieuChangent(avant.stdout, apres.stdout);
};

/** Les commits de base..tete, du plus ancien au plus récent : { hash, sujet, parents, fichiers }. */
export function lireCommits({ base = BASE_J3, tete = 'HEAD', depot = RACINE } = {}) {
  const r = git(['log', '--reverse', '--format=@@%H%x09%P%x09%s', '--name-only', `${base}..${tete}`], depot);
  if (r.status !== 0) throw new Error(`git log ${base}..${tete} : ${r.stderr}`);
  const commits = [];
  for (const l of r.stdout.split('\n')) {
    if (l.startsWith('@@')) { const [h, p, s] = l.slice(2).split('\t'); commits.push({ hash: h, parents: p.split(' ').filter(Boolean).length, sujet: s, fichiers: [] }); }
    else if (l.trim() && commits.length) commits.at(-1).fichiers.push(l.trim());
  }
  return commits;
}

// ------------------------------------------------------------------------ le registre des tâches (J3-111)

const HASH = /\b[0-9a-f]{7,40}\b/;
// (décision 165 h) « S1-2a2, corrections (décision 70 f) » : la suite « corrections… » dit de quoi parle la ligne, ce n'est pas un code
const CORRECTIONS = /,\s*corrections\b.*$/;
/**
 * Les lignes du registre des tâches (docs/v2/j3/taches.md) : genre, lot, codes, corrections (la ligne parle des corrections de la tâche que
 * disent ses codes), tâche, agent, commits, verdict.
 */
export function lireTaches(texte) {
  const lignes = [];
  for (const l of texte.split('\n')) {
    if (!/^\| (tâche|contre-épreuve) \|/.test(l)) continue;
    const c = l.split('|').slice(1, -1).map(x => x.trim());
    const [genre, lot, tache, agent, premier, dernier, mutations, verdict, rapport] = c;
    const nom = tache.split(' : ')[0], codes = nom.replace(CORRECTIONS, '').split(/,\s*/).map(x => x.trim()).filter(Boolean);
    lignes.push({ genre, lot, tache, codes, corrections: CORRECTIONS.test(nom), agent, premier: HASH.exec(premier)?.[0] ?? null, dernier: HASH.exec(dernier)?.[0] ?? null, mutations, verdict, rapport });
  }
  return lignes;
}

/**
 * Les exceptions de J3-111 (décision 69 f du J3) : (commit, règle, raison, décision). Y sont la violation permanente
 * 09a7fe2 de P0 (deux outils de diagnostic commis sans essai, avant la décision 62 a ; décision 69 f) et la contre-épreuve
 * tardive de T2, 7ece9fa, inscrite après 3b74829, le premier commit de C1 (décision 74 a), et f68eda0 de L2-5, la sonde
 * divergence-l25.mjs avant son essai de fumée c93b5ba (décision 123 c) ; la fusion de j3-murs 738d478 et la contre-épreuve de R7
 * df0687b qu'elle fait lire tardive (décision 129 a) ; les refontes d'essais venues après leur code, 8e19753 (après 7f04bdc) et
 * 5faa212 (après a01f265), sous « essai refondu après le code » (décision 139 f), et 4ab3d8f (après ba0753b1), au même titre
 * (décision 165 d) ; la fusion 37d0de0 de S1-2a3, poussée avec trois marqueurs de conflit au registre (décision 168 g) ; les
 * fusions des réunions 163 et 164 et de la barre d'ordres, lots menés en parallèle (décision 166 h). Une exception n'excuse que
 * ce commit sous cette règle ; tout autre manquement reste relevé.
 */
export const EXCEPTIONS_TACHES = Object.freeze([
  Object.freeze({ commit: '09a7fe2', regle: 'essais avant le code', raison: 'P0 : tools/repro-r2.mjs et tools/plafond-empreintes.mjs commis sans essai, avant la décision 62 (a) ; violation permanente de l\'historique', decision: '69 (f)' }),
  Object.freeze({ commit: '7ece9fa', regle: 'contre-épreuve tardive', raison: 'T2 : seconde contre-épreuve inscrite après 3b74829, le premier commit de C1 ; ordonnancement du directeur (décision 70 (f)), pas une faute de C1', decision: '74 (a)' }),
  Object.freeze({ commit: 'f68eda0', regle: 'essais avant le code', raison: 'L2-5 : la sonde tools/sondes/divergence-l25.mjs commise avant son essai de fumée, venu avec c93b5ba', decision: '123 (c)' }),
  Object.freeze({ commit: '738d478', regle: 'fusion', raison: 'fusion de j3-murs (lot P1, mené sur sa branche en parallèle de la suite 15, décision 124) dans j3 par le directeur', decision: '129 (a)' }),
  Object.freeze({ commit: 'df0687b', regle: 'contre-épreuve tardive', raison: 'R7 : sa contre-épreuve se lit après le premier commit de P1 dans l\'historique fusionné (P1 mené en parallèle) ; ordonnancement du directeur', decision: '129 (a)' }),
  // (décision 139 f) la règle « essai refondu après le code » n'est pas relevée par verifierTaches (une refonte ne se lit pas
  // dans l'historique) : ces trois entrées sont la trace écrite des exceptions accordées
  Object.freeze({ commit: '8e19753', regle: 'essai refondu après le code', raison: 'R9 : tests/trame-format.test.mjs et tests/trame-j2.test.mjs refondus (codes 40, 41, genre 10) après le code 7f04bdc qui les a rompus ; déclaré (lot-r9.md, écart 6), m4 de contre-r9.md', decision: '139 (f)' }),
  Object.freeze({ commit: '5faa212', regle: 'essai refondu après le code', raison: 'R9b : la scène de tous les champs de tests/etat.test.mjs étendue de travail.contactTenue et travail.contactPression après le code a01f265 qui l\'a rompue ; déclaré (lot-r9b.md, écart 6), n5 de contre-r9b.md', decision: '139 (f)' }),
  Object.freeze({ commit: '4ab3d8f', regle: 'essai refondu après le code', raison: 'S1-1, viser juste (décision 163, lot A) : l\'essai I7 des graines 3 et 7 (tests/automate-ecran-lieux-j2.test.mjs) refondu après le code ba0753b1 qui l\'a rompu ; déclaré au registre, n3 de contre-163a.md', decision: '165 (d)' }),
  Object.freeze({ commit: '7dc0f8d', regle: 'essai refondu après le code', raison: 'S1-1, réunion 163, corrections : 160 (j) et 159 (b) (tests/fin-contact-s1.test.mjs) refondus après le code a33b3ad2 (165 b) qui les a rompus, plus exigeants ; déclaré au registre, contre-164-b.md', decision: '170 (e)' }),
  Object.freeze({ commit: 'be2281b', regle: 'fusion', raison: 'fusion d\'ui-u1 (lots U1a à U1e de la passe d\'interface, menés sur leur branche depuis v2, décisions 125 à 128 et 138) dans j3 par le directeur', decision: '129 (b)' }),
  Object.freeze({ commit: '37d0de0', regle: 'fusion', raison: 'S1-2a3 : fusion de la seconde contre-épreuve de S1-2a2 dans j3, poussée avec trois marqueurs de conflit dans docs/v2/j3/taches.md, ôtés au commit suivant, 0084620', decision: '168 (g)' }),
  // (décision 166 h) les réunions des lots menés en parallèle, excusées comme en 129 (a) ; rien d'autre
  Object.freeze({ commit: '2680727', regle: 'fusion', raison: 'réunion 163 et 164 : les deux lots de la décision 163 (viser juste, la vraie cause) dans claude/ordre-juste, menés en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'ee3eadd', regle: 'fusion', raison: 'réunion 163 et 164 : la contre-épreuve du lot A, menés en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'e49aa8a', regle: 'fusion', raison: 'réunion 163 et 164 : la contre-épreuve du lot B et ses corrections, menés en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'cf4d710', regle: 'fusion', raison: 'réunion 163 et 164 : les corrections du lot B après sa contre-épreuve, menés en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'd3d6cd0', regle: 'fusion', raison: 'réunion 163 et 164 : claude/alloc-duel (décision 168 h), menés en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '7483cf8', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de j3 (Relier et Déplacer le cœur, S1-2a2), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '481ef9f', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/viser-juste (163, lot A), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '1155836', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/cause-juste (163, lot B), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'a23bc7c', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (163, 164 a à e), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'cb871ad', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de j3 (S1-2a3), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'ad54555', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/alloc-duel (168 h), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '25cda14', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (165 a à d, 168 a et b), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '73389c9', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (documents des corrections après contre-épreuve), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'a9d0172', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (décision 170 : glisser, coin fermé, carte de fin), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: 'd4074a2', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (décision 170 h : « Presque »), menée en parallèle', decision: '166 (h)' }),
  Object.freeze({ commit: '4be4aef', regle: 'fusion', raison: 'barre d\'ordres (S1-2c1, S1-2c2) : fusion de claude/ordre-juste (l\'oubli de 170 e, essai et registre), menée en parallèle', decision: '166 (h)' }),
]);

/**
 * (décision 143 a du J3) Les branches fusionnées dans j3 et menées hors de son registre des tâches : leurs commits
 * (fusion^1..fusion^2) ne sont pas lus par J3-111 ; leurs essais, contre-épreuves et relectures sont tenus ailleurs (ui-u1 :
 * docs/v2/j3/ui-u1/). La fusion elle-même reste lue (et excusée par EXCEPTIONS_TACHES).
 */
export const FUSIONS_EXTERIEURES = Object.freeze([
  Object.freeze({ commit: 'be2281b', branche: 'ui-u1', raison: 'passe d\'interface U1a à U1e, essais, contre-épreuves et relectures neuves dans docs/v2/j3/ui-u1/ ; v2 l\'a reçue en avance rapide (4cd3134)', decision: '143 (a)' }),
]);

/** Les commits (de lireCommits) sans ceux des branches de `fusions` (fusion^1..fusion^2) ; une fusion absente n'ôte rien. */
export function sansBranchesExterieures(commits, { fusions = FUSIONS_EXTERIEURES, depot = RACINE } = {}) {
  const otes = new Set();
  for (const f of fusions) {
    const m = commits.find(c => c.hash.startsWith(f.commit) && c.parents > 1);
    if (!m) continue;
    const r = git(['rev-list', `${m.hash}^1..${m.hash}^2`], depot);
    if (r.status !== 0) throw new Error(`git rev-list ${f.commit} : ${r.stderr}`);
    for (const h of r.stdout.split('\n')) if (h) otes.add(h);
  }
  return commits.filter(c => !otes.has(c.hash));
}

// un commit de code touche un fichier hors de docs/ ; ses essais sont sous tests/ ; le reste (src/, tools/, .github/,
// essais/, fichiers de la racine) est son code
const estCode = c => c.fichiers.some(f => !f.startsWith('docs/'));
const estEssai = c => c.fichiers.length > 0 && c.fichiers.every(f => f.startsWith('tests/') || f.startsWith('docs/')) && c.fichiers.some(f => f.startsWith('tests/'));
const toucheCode = c => c.fichiers.some(f => !f.startsWith('docs/') && !f.startsWith('tests/'));

/**
 * J3-111 sur l'historique (commits de lireCommits) et le registre (lignes de lireTaches) :
 *   - chaque commit de code est dans l'intervalle [premier, dernier] d'une tâche ;
 *   - dans une tâche, un commit qui n'ajoute que des essais précède le premier commit qui touche son code ;
 *   - chaque tâche a sa contre-épreuve (même lot, codes de la tâche, agent autre, verdict « tenu »), inscrite (commit de
 *     la contre-épreuve) après le dernier commit de la tâche et avant le premier commit de la tâche suivante qui a des
 *     commits ; la dernière contre-épreuve d'une tâche, celle de ses corrections comprise, dit son verdict, et ses corrections
 *     ne sont pas la tâche suivante (décision 165 h) ;
 *   - aucun commit de fusion.
 * Une tâche sans contre-épreuve et sans tâche suivante (ou sans commit sur j3 : essais sur une branche essais/**) est en
 * attente ; au contrôle final (`final`), une attente est un manquement. Une violation inscrite dans la table
 * d'exceptions (`exceptions`, EXCEPTIONS_TACHES par défaut : même commit, même règle) est excusée et rendue à part.
 * Rend { ok, violations, attentes, excusees }.
 */
export function verifierTaches(taches, commits, { final = false, exceptions = EXCEPTIONS_TACHES } = {}) {
  const violations = [], attentes = [];
  const pos = h => (h ? commits.findIndex(c => c.hash.startsWith(h)) : -1);
  for (const c of commits) if (c.parents > 1) violations.push({ regle: 'fusion', commit: c.hash.slice(0, 7), detail: c.sujet });
  const T = taches.filter(t => t.genre === 'tâche').map(t => ({ ...t, p0: pos(t.premier), p1: pos(t.dernier ?? t.premier) }));
  for (const t of T) {
    if ((t.premier && t.p0 < 0) || (t.dernier && t.p1 < 0)) violations.push({ regle: 'commit absent', tache: t.codes.join(', '), detail: `${t.premier} … ${t.dernier} hors de l'historique` });
    else if (t.p0 >= 0 && t.p1 < t.p0) violations.push({ regle: 'commit absent', tache: t.codes.join(', '), detail: 'dernier commit avant le premier' });
  }
  const valides = T.filter(t => t.p0 >= 0 && t.p1 >= t.p0);
  commits.forEach((c, i) => {
    if (estCode(c) && !valides.some(t => t.p0 <= i && i <= t.p1)) violations.push({ regle: 'commit hors tâche', commit: c.hash.slice(0, 7), detail: c.sujet });
  });
  for (const t of valides) {
    const cs = commits.slice(t.p0, t.p1 + 1), k = cs.findIndex(toucheCode);
    if (k >= 0 && !cs.slice(0, k).some(estEssai)) violations.push({ regle: 'essais avant le code', tache: t.codes.join(', '), commit: cs[k].hash.slice(0, 7), detail: 'le code précède ses essais (aucun commit d\'essais seul avant lui)' });
  }
  T.forEach((t, k) => {
    const duMeme = x => x.lot === t.lot && x.codes.length > 0 && x.codes.every(c => t.codes.includes(c));
    const suivante = T.slice(k + 1).find(u => u.p0 >= 0 && !(u.corrections && duMeme(u)));
    const contres = taches.filter(x => x.genre === 'contre-épreuve' && duMeme(x)), derniere = contres.filter(x => x.agent !== t.agent).at(-1);
    const bonne = derniere && tenue(derniere.verdict) ? derniere : undefined;
    const nom = t.codes.join(', ') + (t.corrections ? ', corrections' : '');
    if (!bonne) {
      const defaut = contres.length ? `contre-épreuve ${contres.map(x => `« ${x.verdict} » par ${x.agent}`).join(', ')}` : 'aucune contre-épreuve inscrite';
      if (t.p0 >= 0 && suivante) violations.push({ regle: 'contre-épreuve', tache: nom, detail: defaut });
      else attentes.push({ tache: nom, detail: t.p0 < 0 ? `${defaut} (tâche sans commit sur j3)` : defaut });
      return;
    }
    const pc = pos(bonne.premier);
    if (pc < 0) { (t.p0 >= 0 && suivante ? violations : attentes).push({ regle: 'contre-épreuve', tache: nom, detail: 'contre-épreuve sans commit dans l\'historique' }); return; }
    if (t.p1 >= 0 && pc <= t.p1) violations.push({ regle: 'contre-épreuve prématurée', tache: nom, detail: `contre-épreuve ${commits[pc].hash.slice(0, 7)} avant le dernier commit de ${nom} (${commits[t.p1].hash.slice(0, 7)})` });
    // (décision 74 a du J3) la violation porte le commit de la contre-épreuve, que la table d'exceptions lit
    if (suivante && pc > suivante.p0) violations.push({ regle: 'contre-épreuve tardive', tache: nom, commit: commits[pc].hash.slice(0, 7), detail: `contre-épreuve ${commits[pc].hash.slice(0, 7)} après le premier commit de ${suivante.codes.join(', ')} (${commits[suivante.p0].hash.slice(0, 7)})` });
  });
  // (décision 69 f du J3) les violations inscrites dans la table d'exceptions sont excusées, et dites telles
  const excusees = [], relevees = [];
  for (const v of violations) {
    const e = v.commit && exceptions.find(x => x.commit === v.commit && x.regle === v.regle);
    if (e) excusees.push({ ...v, raison: e.raison, decision: e.decision }); else relevees.push(v);
  }
  const ok = relevees.length === 0 && (!final || attentes.length === 0);
  return { ok, violations: relevees, attentes, excusees };
}

// ------------------------------------------------------------------------ le registre des critères

const ID = /^J3-\d{2,3}$/;
/** Les critères du cahier : titres « **J3-nn Titre** » en début de ligne. */
export function criteresDuCahier(texte) {
  const sortie = [];
  for (const l of texte.split('\n')) { const m = /^\*\*(J3-\d+) ([^*]+)\*\*/.exec(l); if (m) sortie.push({ id: m[1], titre: m[2].trim() }); }
  return sortie;
}

/**
 * Le registre (criteres.json) contre la liste du cahier : manquants (au cahier, pas au registre), titres différents,
 * incomplets (titre, partie, lots, commande ou état manquant ou hors liste), doublons, hors cahier (au registre seulement).
 */
export function verifierRegistre(registre, { cahier }) {
  const C = registre.criteres ?? [], vus = new Map(), doublons = [], incomplets = [];
  for (const c of C) {
    if (vus.has(c.id)) doublons.push(c.id); else vus.set(c.id, c);
    const vide = x => typeof x !== 'string' || !x.trim();
    if (!ID.test(c.id ?? '') || vide(c.titre) || !Number.isInteger(c.partie) || vide(c.lots) || vide(c.commande) || !ETATS.includes(c.etat)) incomplets.push(c.id);
  }
  const ids = new Set(cahier.map(x => x.id));
  const manquants = cahier.filter(x => !vus.has(x.id)).map(x => x.id);
  const titres = cahier.filter(x => vus.has(x.id) && vus.get(x.id).titre !== x.titre).map(x => x.id);
  const horsCahier = [...vus.keys()].filter(id => !ids.has(id));
  return { ok: !manquants.length && !titres.length && !incomplets.length && !doublons.length && !horsCahier.length, manquants, titres, incomplets, doublons, horsCahier };
}

const cellule = x => String(x ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
/** La table lisible du registre (docs/v2/j3/criteres.md). */
export function registreMd(registre) {
  const t = [
    '# Registre des critères du jalon 3',
    '',
    'Table rendue de `docs/v2/j3/criteres.json` par `node tools/verif-j3.mjs --criteres-md` (lot K1) ; ne pas la modifier à',
    'la main : on change le JSON, puis on rend la table. Un essai de `npm test` (tests/criteres-j3.test.mjs) refuse un',
    'critère du cahier absent du registre et une table qui ne suit pas le JSON. États : ' + ETATS.map(e => `« ${e} »`).join(', ') + '.',
    'Les colonnes valeur, intervalle, charge, run et commit se remplissent au verdict de chaque critère (J3-114).',
    '',
    '| Critère | Titre | Partie | Lot | Commande | État | Valeur | Intervalle | Charge | Run | Commit |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const c of registre.criteres) {
    let etat = c.etat;
    if (c.lieux) etat += ' (' + Object.entries(c.lieux).map(([l, x]) => `${l} : ${x.etat}` + (x.notions ? ' [' + Object.entries(x.notions).map(([n, y]) => `${n} : ${y.etat}`).join(', ') + ']' : '')).join(', ') + ')';
    t.push(`| ${c.id} | ${cellule(c.titre)} | ${c.partie} | ${cellule(c.lots)} | ${cellule(c.commande)} | ${cellule(etat)} | ${cellule(c.valeur)} | ${cellule(c.intervalle)} | ${cellule(c.charge)} | ${cellule(c.run)} | ${cellule(c.commit)} |`);
  }
  return t.join('\n') + '\n';
}

// ----------------------------------------------------------------------------------- ligne de commande

const lireF = f => (f === '-' ? readFileSync(0, 'utf8') : readFileSync(f, 'utf8'));
const lireRegistre = () => JSON.parse(readFileSync(new URL('../docs/v2/j3/criteres.json', import.meta.url), 'utf8'));
const lireRegistreTaches = () => lireTaches(readFileSync(new URL('../docs/v2/j3/taches.md', import.meta.url), 'utf8'));

function principal() {
  const a = process.argv.slice(2), val = (n, d = null) => { const k = a.indexOf(n); return k >= 0 ? a[k + 1] : d; };
  if (a.includes('--batteries')) {
    let plan;
    try { plan = lirePlan(lireF(val('--batteries'))); } catch (e) { console.error(e.message); process.exitCode = 1; return; }
    const r = verifierPlan(plan, { registre: lireRegistre(), taches: lireRegistreTaches() });
    console.log(JSON.stringify({ lot: plan.lot, poussee: plan.poussee, cases: matrice(plan).length, lieux: r.lieux, ok: r.ok, refus: r.refus }));
    for (const x of r.refus) console.error(`lieu non livré : ${x.lieu} : ${x.raisons.join(' ; ')}`);
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--branche')) {
    const base = val('--branche');
    let r;
    try { r = { base, ...verifierBranche(fichiersDepuis(base)) }; } catch (e) { r = { base, ok: false, fichiers: [], refus: [e.message] }; }
    console.log(JSON.stringify(r));
    for (const x of r.refus) console.error(`branche refusée : ${x}`);
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--matrice')) {
    console.log(JSON.stringify(matrice(lirePlan(lireF(val('--matrice'))))));
  } else if (a.includes('--verdict')) {
    const k = a.indexOf('--verdict'), lieu = a[k + 1];
    let releves = a.slice(k + 2).filter(x => !x.startsWith('--'));
    if (!releves.length && LIEUX_J3[lieu]?.critere) releves = lireRegistre().criteres.find(c => c.id === LIEUX_J3[lieu].critere)?.releves ?? [];
    if (!releves.length) { console.error(`--verdict ${lieu} : aucun relevé donné ni inscrit au registre`); process.exitCode = 1; return; }
    const v = verdictLieu(lieu, releves);
    console.log(v.sortie);
    process.exitCode = v.code === 0 ? 0 : 1;
  } else if (a.includes('--taches')) {
    const r = verifierTaches(lireRegistreTaches(), sansBranchesExterieures(lireCommits({ base: val('--base', BASE_J3) })), { final: a.includes('--final') });
    console.log(JSON.stringify(r, null, 1));
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--liste')) {
    for (const c of criteresDuCahier(readFileSync(val('--cahier'), 'utf8'))) console.log(`${c.id}\t${c.titre}`);
  } else if (a.includes('--registre')) {
    const cahier = val('--cahier') ? criteresDuCahier(readFileSync(val('--cahier'), 'utf8'))
      : readFileSync(new URL('../tests/donnees/criteres-cahier-j3.tsv', import.meta.url), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [id, titre] = l.split('\t'); return { id, titre }; });
    const r = verifierRegistre(lireRegistre(), { cahier });
    const parEtat = {};
    for (const c of lireRegistre().criteres) parEtat[c.etat] = (parEtat[c.etat] ?? 0) + 1;
    console.log(JSON.stringify({ ...r, criteres: cahier.length, parEtat }));
    process.exitCode = r.ok ? 0 : 1;
  } else if (a.includes('--criteres-md')) {
    writeFileSync(new URL('../docs/v2/j3/criteres.md', import.meta.url), registreMd(lireRegistre()));
  } else {
    console.error('verif-j3 : --batteries, --matrice, --verdict, --taches, --registre, --liste ou --criteres-md');
    process.exitCode = 2;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal();
