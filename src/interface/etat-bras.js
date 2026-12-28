// PLASMODE v2 — l'état d'un bras qui n'avance pas, celui que la carte écrit à son épingle (décision 241 a du J3, cahier § 0.123 ; lot T2b-15). Ce qui dure moins d'un pouls ne se dit pas ; au-delà, un seul mot,
// le premier vrai dans l'ordre d'ETATS_BRAS. arret.js dit à chaque tic lequel est vrai ; ici, lequel s'écrit, pour qu'un mot ait le temps d'être lu et ne clignote pas, sans jamais survivre un pouls à sa cause.
//   « il s'use » est vrai un pouls après chaque cellule morte à son bout, et « bloqué » après un pouls entier sans pas libre : ils portent déjà leur délai, et s'en vont dès qu'ils ne sont plus vrais.
//   « une autre d'abord » et « peu de sucre » se relaient d'un tic à l'autre : celui qui est écrit reste tant qu'il a été vrai il y a peu.
//   Entre un pas libre et un passage bloqué, un pouls : le mot d'avant reste, sans en commencer un.
// C'est une piste à part des arrêts dits (arret.js, `dits`), qui gardent leurs délais (190 a) : l'annonce du carnet et la phrase forte. Mesure : tools/sondes/bras-233.mjs.

/** Les états, du plus fort au plus faible : l'ordre de la table de 241 (a), après « coupé » et « s'éteint », que signes.js lit ailleurs. */
export const ETATS_BRAS = Object.freeze(['usure', 'bloque', 'dabord', 'sucre']);
const USURE = 0, BLOQUE = 1, DABORD = 2, SUCRE = 3;
/** Rien à dire (il avance, il est arrivé, il est coupé) ; et entre deux : sa voie s'est fermée il y a moins d'un pouls. */
export const RIEN = -1, ENTRE = -2;
/**
 * Tics. Un pouls : la limite de 241 (a), avant un mot et après sa cause. `ETAT_LU` : un mot écrit reste deux secondes, le temps d'être lu ; `ETAT_SUR` : un état plus fort prend sa place après deux secondes sans
 * interruption ; `ETAT_GARDE` : « une autre d'abord » et « peu de sucre » restent trois secondes après avoir été vrais pour la dernière fois.
 */
export const POULS = 60, ETAT_LU = 20, ETAT_SUR = 20, ETAT_GARDE = 30;
/** (241 a, la suite) Tics : près du mot d'un combat, « il s'use » se tait tant que le bras n'est pas arrêté depuis dix secondes ; le combat vient de s'ouvrir, et parle pour lui. Après, le joueur regarde son épingle : son mot s'y pose. */
export const COMBAT_PARLE = 100;
/** (241 a) Tics : un mot resté un pouls à l'écran est lu ; trois places, et plus de bras : il laisse la sienne à celui qui n'a pas encore parlé. */
export const MOT_LU = 60;
/** (247) Tics : le mot qui a laissé sa place revient pour la même cause après dix secondes, si une place est libre. */
export const RETOUR = 100;

/** Le suivi d'un bras : `etat` (un rang d'ETATS_BRAS, RIEN sans mot) depuis `t0` ; quand chacun a été vrai en dernier ; celui qui l'est, et depuis quand sans interruption. `apres` : le numéro de l'épingle qu'il nomme, vue passer d'abord au tic `vue`. `suite` : de cet arrêt, le dernier mot écrit était « une autre d'abord ». */
export const etatNeuf = () => ({ etat: RIEN, t0: 0, vus: new Int32Array(ETATS_BRAS.length), vrai: RIEN, depuis: 0, apres: -1, vue: 0, suite: false });
export function oublier(m) { m.etat = RIEN; m.vrai = RIEN; m.apres = -1; }

// tant de tics après avoir été vrai, le mot `k` tombe ; la voie fermée depuis moins d'un pouls, celui du sucre attend qu'elle s'ouvre ou qu'elle soit bloquée pour de bon
const garde = (k, entre) => (k === USURE || k === BLOQUE ? 1 : entre ? POULS : ETAT_GARDE);
/**
 * Un tic : `vrai`, le rang de l'état vrai, RIEN ou ENTRE ; `arrete` : un pouls a passé sans qu'il avance ; `apres` : le numéro de l'épingle qui passe d'abord, −1 sans elle ; `la(numero)` : cette épingle est-elle
 * encore posée ? Rend le nom de l'état à écrire, ou null.
 */
export function suivreEtat(m, tic, vrai, arrete, apres, la) {
  if (vrai !== m.vrai) { m.vrai = vrai; m.depuis = tic; }
  if (vrai >= 0) m.vus[vrai] = tic;
  if (!arrete || vrai === RIEN) { m.etat = RIEN; m.suite = false; return null; }
  if (m.etat === DABORD && apres < 0) m.etat = RIEN;   // (278 b) la logique ne le dit plus : la carte non plus, au tic même
  if (m.etat === DABORD) { if (apres === m.apres) m.vue = tic; else if (!la(m.apres)) m.etat = RIEN; else if (vrai === DABORD && tic - m.vue >= ETAT_GARDE) nommer(m, apres, tic); }
  if (m.etat >= 0 && tic - m.t0 < ETAT_LU && (m.etat !== USURE || vrai === USURE)) return ETATS_BRAS[m.etat];   // « il s'use » a déjà eu son pouls : écrit tard, il n'attend pas ses deux secondes
  if (m.etat >= 0 && vrai !== m.etat && tic - m.vus[m.etat] >= garde(m.etat, vrai === ENTRE)) m.etat = RIEN;
  // (T2b-18) l'autre épingle vient de finir, et le sucre arrive : « peu de sucre » attend qu'un pouls ait passé sans elle. Forme d'avant : aussitôt, et démenti une fois sur quatre
  if (m.etat === RIEN && m.suite && vrai === SUCRE && tic >= m.vus[DABORD] && tic - m.vus[DABORD] < POULS) return null;
  if (vrai >= 0 && (m.etat === RIEN || (vrai < m.etat && tic - m.depuis >= ETAT_SUR))) { m.etat = vrai; m.t0 = tic; m.suite = vrai === DABORD; if (vrai === DABORD) nommer(m, apres, tic); }
  return m.etat === RIEN ? null : ETATS_BRAS[m.etat];
}
function nommer(m, apres, tic) { m.apres = apres; m.vue = tic; }
/** L'état vrai d'un bras à ce tic : `use`, une cellule morte à son bout dans le dernier pouls ; `ferme`, aucun pas ne lui est libre, et depuis `sans` tics ; `libres`, combien de tics il a eu un pas libre depuis qu'il n'avance plus ; `apres` : une autre épingle passe d'abord. */
export const etatVrai = (use, ferme, sans, libres, apres) => (use ? USURE : ferme ? (sans >= POULS ? BLOQUE : ENTRE) : libres < ETAT_SUR ? ENTRE : apres ? DABORD : SUCRE);
