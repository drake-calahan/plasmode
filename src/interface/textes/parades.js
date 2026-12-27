// PLASMODE v2 — ce que dit la feuille d'une épingle ou d'une annonce d'une rivale, sous « Pourquoi » (décision 164 d du cahier du J3, § 0.46 ; avant,
// rien) : ce que son geste fait, puis la parade du moment, celle que tes Appels libres permettent. Chaque phrase est une règle ou une mesure :
// - la coupe (tools/sondes/parades-164.mjs, Premier contact) prend 3 à 13 cellules ; ce qu'elle détache se recolle seul ; elle n'a lieu que si
//   un de ses bouts est à 2 cellules d'une cellule d'elle ou sur son territoire (rivale.js, « hors territoire ») ;
// - (lot T2b-1a) une Poussée fait son chemin et n'engraisse plus le corps : elle ne renforce rien au contact, et ne va pas vers un pont que tu tiens ; mesurée, elle
//   sauvait le pont 0 ou 1 fois sur dix, la Morsure aucune, le second chemin sept (docs/v2/j3/parade-raid.md) ;
// - (décision 215 d) la coupe que porte une cellule d'elle tombe si cette cellule est tranchée (parer.js en lit la réponse, `coupe`) ; sans cette cellule, la parade d'avant ;
// - une Morsure n'agit que là où deux corps se touchent (contact.js, demandeContact), la sienne comme la tienne.
import { GENRES_INTENTION, RAISONS } from '../lecteur-trame.js';

const G = GENRES_INTENTION, TOUCHE = 'Elle ne mord que là où son corps touche le tien.', PREND = 'Elle ne prend que quelques cellules, mais ce qui est au-delà se détache un moment.';
// [avec un Appel libre, sans aucun] ; une seule liste quand elle ne coûte rien
const PARADES = Object.freeze({
  [G.coupeEtrangere]: [[PREND, 'Pour la parer : tranche son bras près d\'ici. Si elle ne touche plus cet endroit, sa coupe n\'a pas lieu.'],
    [PREND, 'Aucun Appel libre pour trancher son bras : laisse-la faire, ton corps se referme seul.']],
  [G.morsure]: [[TOUCHE, 'Pour la parer : tranche le bras qui te touche.'], [TOUCHE, 'Pour la parer, il te faut un Appel libre : lève une épingle, puis tranche le bras qui te touche.']],
  [G.poussee]: [['Son corps va pousser plus vite vers cette épingle.', 'Là où vous vous touchez, une Morsure à toi renforce tes cellules.']],
  [G.raid]: [['Elle coupera ce pont. Un second chemin te garde la colonie.']],
  [G.sort]: [['Elle va décider du sort de ton cœur : écarte-la de lui avant la fin du compte.']],
  [G.retracter]: [['Elle reprend une de ses formes : la place sera libre.']],
  [G.cran]: [['Elle change d\'allure.']],
  [G.trocPropose]: [['Elle te propose un Troc : sa feuille le montre.']],
});
// (décision 246 ; avant, « Elle a faim et vient manger ici. », pendant que son cœur mangeait encore ailleurs)
const FAIM = Object.freeze(['Elle vient manger ici.', 'Prends-lui la place, ou tranche le bras qui y va.']), POUSSE = Object.freeze(['Son corps pousse vers cette épingle.']);

/** (Décisions 215 d et 219 f) Le geste d'une coupe annoncée (`raison` 0, parer.js), ou ce qui l'empêche : les mêmes mots sur la carte, aux ciseaux (`court` : à l'étroit), en bas et au refus. */
const GESTE = Object.freeze({ texte: 'Touche les ciseaux : ta Lame la pare', court: 'Ta Lame la pare' }), SANS_APPEL = Object.freeze({ texte: 'Aucun Appel libre pour parer', court: 'Aucun Appel libre' });
const LOIN = Object.freeze({ texte: 'Trop loin pour ta Lame', court: 'Trop loin' }), COEUR = Object.freeze({ texte: 'Son cœur arrête ta Lame', court: 'Trop près de son cœur' });
export const motParade = raison => (raison === 0 ? GESTE : raison === RAISONS.aucunJeton ? SANS_APPEL : raison === RAISONS.coeur ? COEUR : LOIN);
const feuilleParade = raison => (raison === 0 ? 'Pour la parer : touche les ciseaux, ta Lame tranche la cellule qui la porte. Elle ne recommence pas ici avant 18 s.' : `${motParade(raison).texte} : laisse-la faire, ton corps se referme seul.`);

/** Les lignes « Pourquoi » de l'épingle d'une rivale : son `genre` (GENRES_INTENTION), tes Appels `libres`, `faim` (elle vient manger là), `coupe` (la réponse de la parade à une coupe qui se tranche, sinon null). */
export function paradeAnnonce(genre, libres = 0, faim = false, coupe = null) {
  if (coupe !== null) return [PREND, feuilleParade(coupe)];
  const p = PARADES[genre];
  return p === undefined ? (faim ? FAIM : POUSSE) : p[libres > 0 || p.length === 1 ? 0 : 1];
}
