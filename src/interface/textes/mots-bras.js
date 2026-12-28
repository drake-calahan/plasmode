// PLASMODE v2 — les mots d'un bras qui n'avance pas (décision 241 a du J3, cahier § 0.123 ; lot T2b-15) : à son épingle, un seul, court ; à la souris, à la ligne du bas et dans la feuille, sa phrase entière ; et dans la
// feuille, le geste. Le mot de la carte et la phrase viennent de la même ligne (arret.js, `causes`) : ils ne se contredisent pas. Lequel s'écrit, etat-bras.js le dit ; sa place, signes.js.
import { nomSouche } from './acte1.js';
import { insecable } from './typographie.js';
import { phraseArret, PHRASE_LENT } from './ressenti.js';

/** Aucun pas ne lui est libre : Azur, une plaie ou un mur ; la souris dit lequel. Et le sucre qui manque : (249 a, 1) forme d'avant, « Peu de sucre », dont on ne savait pas s'il parlait du bras ou de l'endroit ; ton cœur le garde. */
export const MOT_BLOQUE = insecable('Bras bloqué'), MOT_SUCRE = insecable('Bras affamé');
const USES = new Map(), RANGS = new Map(), AUTRE_APPEL = insecable('Un autre Appel d\'abord'), AUTRE_EPINGLE = insecable('Une autre épingle d\'abord');
const garde = (M, cle, faire) => { let t = M.get(cle); if (t === undefined) M.set(cle, t = insecable(faire())); return t; };
/** Il meurt au contact de cette rivale autant qu'il pousse. */
export const motUse = souche => garde(USES, souche, () => `S'use contre ${souche > 0 ? nomSouche(souche) : 'une rivale'}`);
/** Une autre épingle prend le sucre : son numéro, celui de sa tête et des feuilles à cet instant, 0 quand les têtes n'en portent pas (245 d) ; `appel` : c'est un Appel, sinon une Route ou un Relier. */
export const motDabord = (rang, appel = true) => (rang > 0 ? garde(RANGS, appel ? rang : -rang, () => `${appel ? 'L\'Appel' : 'L\'épingle'} ${rang} d'abord`) : appel ? AUTRE_APPEL : AUTRE_EPINGLE);
/** Le mot de la carte pour cette ligne de `causes` ; `souche` : celle de la rivale de son motif ; `numeros` : les têtes montrent le leur. */
export const motDuBras = (fond, souche, numeros = true) => (fond.mot === 'usure' ? motUse(souche) : fond.mot === 'bloque' ? MOT_BLOQUE : fond.mot === 'dabord' ? motDabord(numeros ? fond.motif.rang : 0, fond.motif.appel !== false) : MOT_SUCRE);

const ETAT_DE = Object.freeze({ rivale: 'bloque', mur: 'bloque', plaie: 'bloque', usure: 'usure', dabord: 'dabord', sucre: 'sucre' });
/**
 * Ce que la phrase dit d'un bras : son arrêt déjà dit (`arret`, une ligne de `dits`), s'il parle du mot de la carte ; sinon le motif de ce mot (`fond`, sa ligne de `causes`). Sans mot, l'arrêt, ou null. Les arrêts gardent leurs
 * délais (187 a, 190 a) : sans cela, la carte écrirait « S'use contre Azur » et la souris dirait encore « Azur lui barre le passage ».
 */
export const ligneDuBras = (arret, fond) => (fond === null || (fond.mot ?? null) === null ? arret : arret !== null && ETAT_DE[arret.cause] === fond.mot && (fond.mot !== 'dabord' || arret.rang === fond.motif.rang) ? arret : fond.motif);
/** (237 a) « Il attend du sucre » est démenti par une cellule qui vient ; avant ses délais, la phrase dit seulement qu'il pousse lentement. */
export const estDouce = (ligne, fond) => fond !== null && ligne === fond.motif && (fond.mot === 'sucre' || fond.mot === 'dabord');
export const phraseDouce = (fond, numeros = true) => (fond.mot === 'dabord' ? `${numeros ? `L'épingle ${fond.motif.rang}` : 'Une autre épingle'} passe d'abord : ce bras pousse lentement.` : PHRASE_LENT);
/**
 * Dans la feuille, quoi faire quand une autre épingle prend le sucre ; `bouton` : [D'abord] est là, et se presse. Une cause sans remède n'aide pas (237 a). Dans cet ordre : sur 46 de ces bras, joués à l'identique, lever l'autre en
 * a servi 29, [D'abord] 16, et aucun des deux n'a nui (tools/sondes/remedes-237.mjs).
 */
export const gesteDabord = bouton => (bouton ? 'Lève l\'autre, ou donne [D\'abord] à celle-ci.' : 'Lève-la, ou attends qu\'elle arrive.');
/** Le sucre manque, et aucune ne le prend à elle seule ; `autres` : d'autres épingles tirent ton corps ailleurs (toutes levées, 41 de ces bras sur 61 repartent). */
export const gesteSucre = autres => (autres ? 'Garde moins d\'Appels à la fois.' : 'Prends d\'abord un flocon plus près.');
/** La phrase du mot dans la feuille, et le geste ; `court` : son temps court, l'attente n'a plus de délai ; `autres` : d'autres épingles sont posées. D'une autre épingle d'abord, le même geste avant et après : le conseil ne change pas sous les yeux. */
export function phraseFeuille(ligne, fond, { bouton = false, court = false, autres = false, tic = 0, souche = 0 } = {}) {
  const douce = !court && estDouce(ligne, fond);
  if (ligne.cause === 'dabord') return `${douce ? phraseDouce(fond) : `L'épingle ${ligne.rang} passe d'abord.`} ${gesteDabord(bouton)}`;
  return douce ? `${phraseDouce(fond)} ${gesteSucre(autres)}` : phraseArret(ligne, tic, souche);
}
