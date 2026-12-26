// PLASMODE v2 — l'arène des lieux de l'acte II (cahier du J3, § 2.1 et § 7.1, lot A1, rang 7 bis ; reprise M4, M5 et m2) :
// `tools/arene.mjs --lieu <lieu>` pour les six lieux de l'acte II, `--fermer <notion>` (alias `--ablation`) avec son bras
// muni apparié, `--critere` lu en chaîne (« 73c », « 36c »). Le parseur est celui de tools/arene.mjs (lireOptions) ; ce
// module joue les parties.
//
//   nice -n 19 node tools/arene.mjs --lieu <lieu> [--automate expert|novice|inerte] [--fermer <notion> | --ablation <notion>]
//        [--critere <chaîne>] [--graines a-b] [--duree t] [--sortie f.jsonl]
//
// Lieux : les six de l'acte II (campagne.js, LIEUX_ACTE_II). Un lieu dont les données (src/logique/lieux/<lieu>.json) ne
// sont pas encore là est refusé proprement, avec le lot qui les livre (LOT_DU_LIEU), sans rien écrire ni jouer : aucun ne
// l'est au lot A1. Un lieu chargeable n'est pas pour autant « livré » au sens du § 4.1 (J3-110) : l'arène joue aussi un
// lieu en cours de livraison (L2 joue J3-73 c avant que Le dédale soit livré) ; aucune batterie ne part sur un lieu non
// livré, ce que J3-110 vérifie avant la poussée, pas l'arène.
//
// Sortie JSONL : une ligne d'en-tête { entete } d'abord (outil, critère tel qu'écrit, lieu, automate, notion fermée, bras,
// graines, durée), puis une ligne par partie, puis { resume } (comptes, sans verdict : le seuil est celui du critère, que
// son lot juge). Sous --fermer, chaque graine est jouée deux fois, bras « prive » (la notion fermée) puis bras « muni »
// (toutes les notions du lieu), sur la même graine : les lignes vont par paires. « Privé » : la notion est ôtée des
// notions du lieu (décision 17 du J2 ; pour la Retenue, le cran reste Piller, le cran de départ : partie 3, J3-58) ; si une
// rivale du lieu s'en sert, elle est fermée au joueur seul, par son automate (comme creerExpertPrive de
// tools/arene-j2.mjs), et le Scripté est refusé.
//
// Automates : expert (horizon 10), novice (horizon 1), inerte. Les Scriptés des lieux de l'acte II viennent avec leurs
// lots (tâche 2 de L2 à L7). Sous --fermer sans --automate : le novice (J3-58, J3-73 c) ; sans --fermer : l'expert.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, soumettreAutomate,
} from '../src/jeu/partie.js';
import { prendrePiochePassable } from './automates/pioche-passable.mjs';
import { creerExpert, evaluerExpert, choisirExpert } from '../src/jeu/automates/expert.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { coeurDeDepart } from '../src/logique/coeur.js';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { lireRegistre, FICHIER_REGISTRE } from './verifier-recalages.mjs';

/** Le lot qui livre les données de chaque lieu de l'acte II (§ 7.1). */
export const LOT_DU_LIEU = Object.freeze({ dedale: 'L2', carmin: 'L3', fievre: 'L4', merdesel: 'L5', troiscoeurs: 'L6', etau: 'L7' });
/** Les automates de l'arène de l'acte II. */
export const AUTOMATES_ACTE2 = Object.freeze(['expert', 'novice', 'inerte']);
/** Les deux bras d'une ablation, dans l'ordre où ils se jouent. */
export const BRAS = Object.freeze(['prive', 'muni']);

/** Une erreur d'usage : tools/arene.mjs l'écrit sans pile et sort avec le code 2. */
export class RefusArene extends Error {}

const cheminLieu = nom => fileURLToPath(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url));

/** Le lieu `nom` de l'acte II a-t-il ses données ? (L'arène le joue alors : le relevé de son lot en a besoin.) */
export const lieuChargeable = nom => existsSync(cheminLieu(nom));

/**
 * Le lieu `nom` de l'acte II est-il livré ? Ses données sont chargeables ET le tableau « Livraisons » du registre des
 * recalages (docs/v2/j3/recalages.md, J3-84) porte sa ligne, que le lot de livraison écrit (partie 4 § 5 et § 8.3 : des
 * données posées par la tâche 1 d'un lot ne livrent pas le lieu). `texte` : le registre (lu au dépôt par défaut).
 * Choix du lot L2 (tâche 1), au directeur : `npm run verifier-ecran` (J3-100) lit ce prédicat et non plus lieuChargeable.
 */
export function lieuLivre(nom, { texte = null } = {}) {
  if (!lieuChargeable(nom)) return false;
  let t = texte;
  if (t === null) {
    const f = fileURLToPath(new URL(`../${FICHIER_REGISTRE}`, import.meta.url));
    if (!existsSync(f)) return false;
    t = readFileSync(f, 'utf8');
  }
  return lireRegistre(t).livraisons.some(l => l.lieu === nom);
}

/**
 * Les données du lieu `nom` de l'acte II (copie neuve) ; RefusArene pour un lieu inconnu, ou pas encore livré (ses
 * données absentes), avec le lot qui les apporte.
 */
export function lireLieuActe2(nom) {
  if (!LIEUX_ACTE_II.includes(nom)) throw new RefusArene(`arène : lieu « ${nom} » hors de l'acte II (${LIEUX_ACTE_II.join(', ')})`);
  if (!lieuChargeable(nom)) throw new RefusArene(`arène : le lieu « ${nom} » n'est pas encore livré : ses données (src/logique/lieux/${nom}.json) viennent du lot ${LOT_DU_LIEU[nom]}`);
  return JSON.parse(readFileSync(cheminLieu(nom), 'utf8'));
}

/** L'automate par défaut : le novice sous --fermer, l'expert sinon. */
export const automateDe = o => o.automate ?? (o.fermer ? 'novice' : 'expert');

/** La ligne d'en-tête JSONL de l'arène de l'acte II pour les options lues `o` (lireOptions de tools/arene.mjs). */
export function enteteActe2(o, outil = 'arene') {
  return {
    entete: {
      outil, critere: o.critereTexte ?? null, lieu: o.lieu ?? null, automate: automateDe(o), fermer: o.fermer ?? null,
      bras: o.fermer ? BRAS.slice() : ['muni'], graines: o.graines ?? [1, 1], duree: o.duree ?? null,
    },
  };
}

// La notion qui porte chaque commande, pour fermer une notion au joueur seul (une rivale du lieu s'en sert) : celle que
// vérifie l'exécuteur de la commande dans src/logique/commandes.js (fermee(monde, c, notion)) ; un Appel de type « soin »
// ou « route » porte la notion du même nom, un réglage la notion de son paramètre (REGLAGES). Contre-épreuve du lot A1
// (docs/v2/j3/contre-a1.md, D2) : à 7ebdc92, la table allait de la notion aux commandes et oubliait rappeler, exprimer,
// soin et route ; et une notion sans commande connue (troc, pacte, citerne, sphincter, relais…) ne filtrait rien, le bras
// privé jouant comme le muni. Une telle notion est désormais refusée (fermerNotion) ; ses commandes s'ajoutent ici avec
// son lot.
const NOTION_DE_COMMANDE = Object.freeze({
  // (sprint S1, § 2.6 ; lot S1-1b) avec l'ordre « tenir », appeler et remplacer portent la notion tenir ; (§ 2.8, tâche S1-2a1) avec
  // « route », appeler porte la notion route ; (158 d, tâche S1-2a2) avec « relier », la notion relier
  appeler: c => (c.ordre === 'tenir' || c.ordre === 'route' || c.ordre === 'relier' ? c.ordre : c.typeAppel === 'soin' || c.typeAppel === 'route' ? c.typeAppel : 'appel'),
  remplacer: c => (c.ordre === 'tenir' ? 'tenir' : 'appel'), rappeler: () => 'appel',
  couper: () => 'coupe', regler: c => c.parametre, deplacerCoeur: () => 'deplacerCoeur', rendre: () => 'rendre', pousser: () => 'poussee',
  mordre: () => 'morsure', exprimer: () => 'exprimer', retenue: () => 'retenue',
  // lot R6 (décision 90 e) : traiter porte la notion troc pour l'acte troc (le Troc), traiter sinon ; accepter porte troc
  // (lot R7 : les actes tribut et pacte, ACTES_DE_NOTION, portent leur notion, lue par notionDeCommande avant celle-ci)
  traiter: c => (c.acte === 'troc' ? 'troc' : 'traiter'), accepter: () => 'troc',
  // lot E4 (décision 90 e) : vouer porte la notion de sa carte (une vocation : citerne, sphincter…), fermer et ouvrir celle
  // du Sphincter
  vouer: c => (typeof c.carte === 'string' ? c.carte : null), fermer: () => 'sphincter', ouvrir: () => 'sphincter',
  // sprint S1 (docs/v2/s1/SPEC.md § 2.2 ; lot S1-1a) : l'épingle « d'abord »
  prioriser: () => 'priorite',
});
// (lot R7, décision 90 e) les actes de traiter qui portent leur propre notion : le Tribut (une aide) et le Pacte ; (lot R8)
// la Fusion (une aide)
const ACTES_DE_NOTION = Object.freeze(['tribut', 'pacte', 'fusionner']);
/** La notion que porte la commande `c` (NOTION_DE_COMMANDE), null pour une commande que l'arène ne connaît pas. */
export function notionDeCommande(c) {
  if (c !== null && c.type === 'traiter' && ACTES_DE_NOTION.includes(c.acte)) return c.acte;
  return c !== null && Object.hasOwn(NOTION_DE_COMMANDE, c.type) ? NOTION_DE_COMMANDE[c.type](c) : null;
}
/** Les notions que l'arène sait fermer au joueur seul : celles d'une commande (NOTION_DE_COMMANDE) et les réglages. */
export const NOTIONS_FERMABLES_AU_JOUEUR = Object.freeze([...new Set(['appel', 'soin', 'route', 'coupe', ...Object.keys(REGLAGES), 'deplacerCoeur',
  'rendre', 'poussee', 'morsure', 'traiter', 'exprimer', 'retenue', 'citerne', 'sphincter', 'bouche', 'troc', 'tribut', 'pacte', 'fusionner', 'priorite', 'tenir', 'relier'])]);
const interdite = (notion, c) => notionDeCommande(c) === notion;

// l'expert (horizon H) qui ne joue aucune commande de la notion fermée (une rivale du lieu s'en sert)
function creerExpertFerme(H, notion) {
  const ex = { nom: 'expert', derniereDecision: null, avant() {} };
  ex.apres = P => {
    const monde = mondeDe(P), tic = monde.tic;
    if (tic === 0 || tic % 60 !== 0) return;
    if (ex.derniereDecision !== null && ex.derniereDecision.tic === tic) return;
    const e = etatPartie(P);
    if (e.etat !== 'enCours' || e.pioche) return;
    const liste = evaluerExpert(monde, 1, { horizon: H }).filter(c => !interdite(notion, c.commande));
    const c = liste[choisirExpert(liste)];
    const commande = c.sansJeton !== undefined ? { type: 'rappeler', org: 1, epingle: c.sansJeton } : c.commande;
    ex.derniereDecision = { tic, commande };
    if (commande !== null) soumettreAutomate(P, 1, commande);
  };
  return ex;
}

/**
 * Ferme la notion `notion` dans les données `source` (copie) : rend { source, auJoueur } ; auJoueur vrai quand une rivale
 * s'en sert (la notion reste au lieu, fermée au joueur par son automate). RefusArene si le lieu ne l'ouvre pas, ou si
 * une rivale s'en sert et que l'arène ne sait pas la fermer au joueur seul (NOTIONS_FERMABLES_AU_JOUEUR).
 */
export function fermerNotion(source, notion) {
  const d = structuredClone(source);
  if (!(d.notions ?? []).includes(notion)) throw new RefusArene(`arène : --fermer ${notion} : le lieu « ${d.nom} » n'ouvre pas cette notion (${(d.notions ?? []).join(', ')})`);
  const auJoueur = (d.rivales ?? []).some(r => (r.notions ?? []).includes(notion));
  if (auJoueur && !NOTIONS_FERMABLES_AU_JOUEUR.includes(notion)) throw new RefusArene(`arène : --fermer ${notion} : une rivale du lieu « ${d.nom} » s'en sert, et l'arène ne sait la fermer au joueur seul (aucune commande connue de cette notion ; ses commandes viennent avec son lot, NOTION_DE_COMMANDE de tools/arene-acte2.mjs)`);
  if (!auJoueur) d.notions = d.notions.filter(n => n !== notion);
  // (sprint S1, § 2.6 : la donnée `ordres` du lieu suit ses notions)
  if (!auJoueur && Array.isArray(d.ordres)) d.ordres = d.ordres.filter(n => n !== notion);
  return { source: d, auJoueur };
}

/**
 * Joue une partie de l'acte II : `source` (données du lieu), `graine`, `automate` (AUTOMATES_ACTE2), `fermer` (notion ou
 * null) et `bras` ('prive' : la notion fermée ; 'muni'), `duree` (tics ; la fin du lieu + 10 par défaut). S'arrête à
 * l'issue ou à la durée. Rend la ligne de la partie.
 */
export function jouerPartieActe2({ source, graine, automate = 'expert', fermer = null, bras = 'muni', duree = null, critere = null, lieu = null }) {
  if (!AUTOMATES_ACTE2.includes(automate)) throw new RefusArene(`arène : automate « ${automate} » à l'acte II (${AUTOMATES_ACTE2.join(', ')})`);
  if (!BRAS.includes(bras)) throw new RefusArene(`arène : bras « ${bras} » (${BRAS.join(', ')})`);
  const t0 = performance.now(), H = automate === 'novice' ? 1 : 10;
  let d = source, auJoueur = false;
  if (fermer !== null && bras === 'prive') ({ source: d, auJoueur } = fermerNotion(source, fermer));
  const P = creerPartie(structuredClone(d), { graine });
  const A = automate === 'inerte' ? null : auJoueur ? creerExpertFerme(H, fermer) : creerExpert(1, { horizon: H });
  const fin = duree ?? (d.fin ?? 0) + 10, commandes = {};
  let ticGagne = null, pasCoeur = 0, derniere = null;
  evenements(P);
  for (let t = 0; t < fin; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) {
      if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
      if (e.type === 'coeurDeplace' && e.org === 1 && e.cause === 'commande') pasCoeur++;
    }
    if (A !== null) {
      A.apres(P, ev);
      const dd = A.derniereDecision;
      if (dd !== null && dd !== derniere) { derniere = dd; if (dd.commande !== null) commandes[dd.commande.type] = (commandes[dd.commande.type] ?? 0) + 1; }
    }
    // (J3-43, lot E3b : une pioche passable de l'acte II, la carte 0 ; automates/pioche-passable.mjs)
    if (prendrePiochePassable(P)) commandes.pioche = (commandes.pioche ?? 0) + 1;
    if (etatPartie(P).etat !== 'enCours') break;
  }
  const monde = mondeDe(P), issue = etatPartie(P), org = monde.organismes[1], Hc = org ? coeurDeDepart(org) : null, L = monde.L;
  const g = goal(monde, 1), gagne = issue.etat === 'gagne' || ticGagne !== null, fl = d.fin ?? fin;
  return {
    critere, lieu: lieu ?? d.nom, automate, fermer, bras, graine, duree: fin,
    issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null }, gagne, ticGagne, avancement: g.avancement,
    score: gagne && ticGagne !== null ? 1 + (fl - ticGagne) / fl : Math.min(g.avancement ?? 0, 0.999),
    notions: (monde.notions ?? []).slice(), commandes, pasCoeur,
    coeurDepart: Hc === null || Hc.cellule < 0 ? null : [Hc.cellule % L, (Hc.cellule / L) | 0],
    cellules: org ? org.n : 0, empreinte: empreintePartie(P), temps: (performance.now() - t0) / 1000,
  };
}

/** Le résumé d'une tranche : par bras, les parties et les victoires (aucun verdict : le seuil est celui du critère). */
export function resumeActe2(o, lignes) {
  const r = { critere: o.critereTexte ?? null, lieu: o.lieu ?? null, automate: automateDe(o), fermer: o.fermer ?? null, parties: lignes.length };
  for (const b of BRAS) {
    const l = lignes.filter(x => x.bras === b);
    if (l.length) r[b] = { parties: l.length, victoires: l.filter(x => x.gagne).length };
  }
  return r;
}

/**
 * Joue la tranche de graines des options `o` sur le lieu `o.lieu` (ou sur `source`, des données fabriquées par un essai) :
 * l'en-tête, puis une ligne par partie (deux par graine sous --fermer, privé puis muni), écrites par `ecrire` ; rend les
 * lignes des parties.
 */
export function jouerTrancheActe2(o, ecrire, { source = null } = {}) {
  const d = source ?? lireLieuActe2(o.lieu), automate = automateDe(o);
  if (o.fermer) fermerNotion(d, o.fermer);   // (refus avant toute ligne : une notion que le lieu n'ouvre pas)
  ecrire(enteteActe2(o));
  const [g0, g1] = o.graines ?? [1, 1], lignes = [];
  for (let g = g0; g <= g1; g++) {
    for (const bras of o.fermer ? BRAS : ['muni']) {
      const l = jouerPartieActe2({ source: d, graine: g, automate, fermer: o.fermer ?? null, bras, duree: o.duree ?? null, critere: o.critereTexte ?? null, lieu: o.lieu ?? d.nom });
      lignes.push(l); ecrire(l);
    }
  }
  return lignes;
}
