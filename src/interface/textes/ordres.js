// PLASMODE v2 — les mots de la barre d'ordres (tâche S1-2c1 ; décision 161 b, c, j du cahier du J3). Trois sortes de textes : la ligne d'aide
// (le geste attendu, puis le prix), la bulle de visée (ce que l'ordre ferait là où l'on vise) et la cause d'un jalon refusé. Même voix que
// textes/ressenti.js (l'instinct, « tu »), mêmes mots que la barre. « Prendre » et « Explorer » ne se choisissent pas : la cible décide, la
// bulle le dit. Données et fonctions pures ; aucun accès au navigateur.
import { insecable as I } from './typographie.js';
import { nomSouche } from './acte1.js';
import { CAUSES_RELIER } from '../lecteur-trame.js';

const JALONS_MAX = 4, PORTEE = 60;   // route.js : JALONS_MAX, PORTEE_JALON (un essai les compare)
const PASSAGE_MAX = 20, PRIX_PAS = 2;   // relier.js : RELIER_MAX ; coeur.js : PRIX_PAS_COEUR (de même)

/** Le nom de la barre pour un lecteur d'écran, et les deux boutons de la Route. */
export const NOM_BARRE = 'Ordres', ENVOYER = 'Envoyer', ANNULER = 'Annuler';

/** Les prix, après le geste attendu. */
export const PRIX_APPEL = '1\u00a0Appel';   // insécable : la ligne d'aide ne se coupe pas dans le prix
const prix = (texte, p = PRIX_APPEL) => I(`${texte} · ${p}`).replaceAll(' ·', '\u00a0·');   // une ligne ne commence pas par « · »

/**
 * (Décision 244) La ligne de la Lame : le geste, puis le prix chez toi et chez la rivale `souche`, celle que ta Lame éclaire (lumiere-lame.js) ; 0 : aucune, ou plusieurs. L'arrêt au bord de la lumière se
 * dit quand il arrive (textes/ressenti.js, REFUS_ECRAN). Formes d'avant : « Lame : trace un trait en travers d'une veine · gratuit chez toi, 1 Appel chez une rivale » ; et, une cellule d'elle éclairée,
 * « Trace dans la lumière : la Lame s'arrête à son bord » : quatre lecteurs sur quatre ne savaient pas ce qu'était cette lumière.
 */
const LAMES = [0, 1, 2, 3, 4].map(s => I(`Trace un trait en travers d'un bras. Le tien : gratuit. ${s > 1 ? nomSouche(s) : 'Une rivale'} : ${PRIX_APPEL}.`));   // (écrites d'avance : relues à chaque image)
export const aideLame = (souche = 0) => LAMES[souche] ?? LAMES[0];

/** La ligne d'aide de chaque ordre armé, par son nom ; `jalons` : le nombre de jalons déjà posés. */
export const AIDES = Object.freeze({
  dabord: () => prix('D\'abord : touche une épingle · gratuit, ou une cible'),
  tenir: () => prix('Tenir : touche ton corps ou un flocon tenu'),
  route: jalons => (jalons === 0 ? prix('Route : touche le sol pour poser le jalon 1')
    : jalons === 1 ? prix('Jalon 1 posé : touche le sol pour le jalon 2')
      : jalons < JALONS_MAX ? prix(`Jalon ${jalons} posé : touche pour le jalon ${jalons + 1}, ou ${ENVOYER}`) : I(`Route complète : ${ENVOYER}`)),
  relier: jalons => prix(jalons === 0 ? 'Relier : touche un premier bras' : 'Premier bras marqué : touche le second'),
  // (décision 191 a) dans tous les lieux (coeur.js, pasGratuit). Forme d'avant (189 a) : là où un cœur affamé ne marche jamais de lui-même, « 2 S par pas » seul
  // (décision 230 a) forme d'avant : « Cœur : touche une cellule éclairée de ton corps »
  // (décision 230 c) `court` : là où il paie et court tant que son Trésor a de quoi (coeur.js, coeurCourt), faim ou non
  coeur: (_, court) => prix('Cœur : touche où l\'envoyer, même plus loin que ton corps', `${PRIX_PAS}\u00a0S par pas, ${court ? 'gratuit et lent sans Trésor' : 'gratuit s\'il a faim'}`),
  lame: () => aideLame(),
});
/** (Décision 245 c) Ce que dit l'appui long sur la case d'un ordre, sans l'armer : son geste et son prix. */
export const LIRE_APPEL = prix('Appel : touche un endroit, ton corps y pousse un bras');
export const lireOrdre = (nom, mot) => (nom === 'appel' ? LIRE_APPEL : nom === 'lame' ? I(`Lame : ${aideLame()[0].toLowerCase()}${aideLame().slice(1)}`) : AIDES[nom] !== undefined ? AIDES[nom](0) : mot);
/** (Décision 172 c, point 2) Sans Appel libre, la Lame ne coupe que chez toi : la ligne du bas le dit avant le trait, au survol, au clavier et quand on l'arme ; `nom` : celui de la
 * case pour un lecteur d'écran. Avant, le refus venait après le trait (« Aucun Appel libre », deux des quarante du joueur neuf) ; puis la case changeait de mot (« Lame chez toi ») :
 * un bouton qui change de nom fait douter du nom (208 b, 5, réponse du 26/12). Il garde ses tirets. */
export const LAME_SANS_APPEL = Object.freeze({ nom: 'Lame, 0 Appel libre', aide: I('Sans Appel libre, la Lame ne coupe que ton corps.'), compte: I('0 Appel') });
const ATTENTES = Array.from({ length: 100 }, (_, s) => Object.freeze({ nom: I(`Lame, prochain Appel dans ${s} s`), aide: I(`Sans Appel libre, la Lame ne coupe que ton corps. Prochain Appel dans ${s} s.`), compte: I(`${s} s`) }));
/** (Décision 249 c, 3) Ce que porte la case de la Lame sans Appel libre, à la place de son dessin, et ce qu'en dit la ligne du bas : dans combien de secondes un Appel se libère (`attente`), ou « 0 Appel » (− 1 :
 * tous sont à des épingles). Forme d'avant : ses tirets seuls ; quatre lecteurs sur quatre ne savaient ni pourquoi ni jusqu'à quand. */
export const lameSansAppel = attente => (attente >= 0 ? ATTENTES[Math.min(99, attente)] : LAME_SANS_APPEL);
/**
 * (161 b) La ligne au-dessus de la barre pour l'état du contrôle, les Appels `libres` et la rivale que la Lame `eclaire` (sa souche, 0 sans) : `{ texte, annuler }`, `annuler` si elle porte [Annuler] (la Route, qui a
 * plusieurs touchers à perdre ; les autres ordres se désarment par leur case) ; null au repos.
 */
export function aideOrdre(etat, libres = 1, eclaire = 0, attente = -1) {
  const nom = etat.lame === true ? 'lame' : etat.arme ?? null;
  if (nom === null || AIDES[nom] === undefined) return null;
  if (nom === 'lame' && !(libres > 0)) return { texte: lameSansAppel(attente).aide, annuler: false };
  if (nom === 'lame') return { texte: aideLame(eclaire), annuler: false };
  return { texte: AIDES[nom](etat.jalons ? etat.jalons.length : 0, etat.coeurCourt === true), annuler: nom === 'route' };
}

/** (Décision 194 f) [D'abord] ôte aux autres bras plus des trois quarts de leurs pointes : la bulle qui le propose le dit, et la feuille de l'épingle aussi. `n` : combien. */
export const bulleDabord = (verbe, n) => I(`${verbe} d'abord : ${n > 1 ? 'les autres bras ralentiront' : 'l\'autre bras ralentira'}`);
export const dabordRalentit = n => I(`[D'abord] ralentit ${n > 1 ? 'les autres bras' : 'l\'autre bras'}.`);
/** (161 j) La bulle de visée : ce que l'ordre ferait à la cible sous la souris, le doigt ou la croix. */
export const BULLES = Object.freeze({
  prendre: 'Prendre ce flocon', explorer: 'Explorer jusqu\'ici', tropLoin: 'Trop loin', limite: 'À la limite de ta portée', feuille: 'Ouvrir sa feuille',
  tenirBras: 'Tenir ce bras', tenirFlocon: 'Tenir ce flocon', tenirRien: 'Rien à tenir ici',
  mordreIci: 'Mordre ici', mordreRien: 'Rien à mordre ici', dejaMordue: 'Ta Morsure est déjà ici',   // (décision 211-4) la nouvelle place d'une Morsure que [Remplacer] déplace
  servir: 'Servir d\'abord', plusServir: I('Déjà servie d\'abord : ne plus l\'être'), prendreDabord: 'Prendre ce flocon d\'abord', explorerDabord: 'Explorer ici d\'abord', dabordRien: 'Rien à servir ici', dabordSeul: I('Un seul Appel : tout y va déjà'), dabordPlein: I('Passage ouvert et plein : rien n\'y pousse'),   // (186 f) un Relier
 
  envoyer: 'Envoyer la Route', complete: 'Route complète', courte: I('Encore un jalon : vise plus loin'),
  // (S1-2c3) Relier, puis le déplacement du cœur
  premierBras: 'Premier bras', relierRien: 'Rien à relier ici', coeurIci: 'Ton cœur ici', coeurConseil: 'Ton cœur ici · gratuit', coeurRien: I('Ton cœur ne va pas ici'),
});
const A_LA_PLACE = Object.freeze({ dabord: 'touche une épingle ou un flocon', tenir: 'touche ton corps ou un flocon tenu', relier: 'touche un de tes bras', coeur: 'touche une cellule éclairée' });
/** (166 b) La bulle d'un ordre armé qui ne sert jamais une rivale : c'est elle, et ce que l'ordre prend ; en une ligne. `souche` : la sienne. */
export const bulleRivale = (ordre, souche) => I(`C'est ${nomSouche(souche)} : ${A_LA_PLACE[ordre]}`);
/** La bulle d'un jalon accepté : son rang et la longueur de son étape, murs contournés. */
export const bulleJalon = (rang, longueur) => { const n = Math.max(1, Math.round(longueur)); return `Jalon ${rang} · ${n} cellule${n > 1 ? 's' : ''}`; };
const CAUSES_COURTES = Object.freeze({ portee: 'trop loin', mur: 'un mur', maille: 'hors du lieu' });
/** La bulle d'un jalon refusé : son rang et sa cause (CAUSES_JALON de route.js). */
export const bulleJalonRefuse = (rang, cause) => I(`Jalon ${rang} : ${CAUSES_COURTES[cause] ?? 'refusé'}`);
/** La ligne d'un jalon refusé : la cause, et quoi faire. */
export function texteJalon(rang, cause) {
  if (cause === 'portee') return I(`Jalon ${rang} trop loin : à ${PORTEE} cellules au plus ${rang > 1 ? `du jalon ${rang - 1}` : 'de ton corps'}. Vise plus près.`);
  return I(cause === 'mur' ? `Jalon ${rang} dans un mur : vise le sol.` : `Jalon ${rang} hors du lieu : vise le sol.`);
}
/** (161 h, 168 e) Les propositions de l'écran : le problème, puis l'ordre, par ligne de la table de propositions.js. Mot pour mot ceux des décisions. */
export const TEXTES_PROPOSITIONS = Object.freeze({
  mordre: I('Ton corps la touche : mords maintenant'), relier: prix('Le scalpel va couper ce bras : relie-le à l\'autre'),
  route: I('La Route est un Appel qui passe par où tu veux'), lever: I('Ce bras tient : lève l\'épingle'), lame: prix('Coupe ici : son cœur ne mangera plus'), arrete: I('Ton cœur s\'arrête ici'), attend: prix('Ton cœur attend ton corps : appelle-le ici'),   // (décision 209-3 : ce qui prend un Appel le dit, ici et à Relier ; et quand le rendre)
});
const cellules = n => `${n}\u00a0cellule${n > 1 ? 's' : ''}`;
/** (158 d, 161 b) La bulle d'un Relier accepté : les cellules libres que ton corps poussera. */
export const bulleRelier = n => I(`Relier · ${cellules(n)}`);
/** (Décision 258) La cause que la croix ajoute à celles de Relier (couture.js) : il n'y a là que des bras d'une même part coupée. */
export const MEME_PART = 6;
const CAUSES = CAUSES_RELIER, SANS_PASSAGE = Object.freeze({
  [CAUSES.bras]: I('Choisis deux bras différents'), [CAUSES.mur]: I('Un mur : aucun passage entre ces deux bras'), [CAUSES.pres]: I('Ces deux bras sont déjà reliés de près'), [CAUSES.detache]: I('Ces deux bras ne tiennent plus à ton cœur'),
  [MEME_PART]: I('Ces deux bras sont de la même part coupée : les relier ne la rejoint pas à ton cœur'),
});
/** (158 d) La cause d'un Relier refusé (CAUSES_RELIER), en bulle et, avec son point, en ligne ; `n` : les cellules d'un passage trop long. */
export const texteRelierRefuse = (cause, n = 0) => (cause === CAUSES.loin ? I(`Trop loin : ${cellules(n)}, ${PASSAGE_MAX} au plus`) : SANS_PASSAGE[cause] ?? SANS_PASSAGE[CAUSES.mur]);
/** (T2b-1b, 4) La feuille d'une croix « Rompu ici » : ce que [Relier] y fera, `n` cellules libres, et son prix. */
export const feuilleCouture = n => ({ vu: [I(`Relier : ${cellules(n)} à pousser, ${PRIX_APPEL}`)], pourquoi: [I('Tes deux bras poussent l\'un vers l\'autre ; sur une plaie fraîche, ils attendent.'), I('Le passage tient tant que cet Appel y reste.')] });
/** (Décision 249 b) Sans Appel libre, [Relier] prend celui d'une épingle posée sur la part qu'il recoud (recoudre.js) : la bulle, et la feuille de la croix ; `rang` : son numéro sur la carte. */
export const bulleReprise = rang => I(`Relier : l'Appel ${rang} recoud ce bras`);
export const feuilleReprise = (n, rang) => ({ vu: [`${bulleReprise(rang)}.`], pourquoi: [I(`${n > 1 ? `Tes deux bras poussent ces ${cellules(n)}` : 'Tes deux bras poussent cette cellule'} ; sur une plaie fraîche, ils attendent.`), I(`L'Appel ${rang} quitte sa cible : le passage tient tant qu'il y reste.`)] });
/** (249 b) Tous tes Appels tiennent des Morsures, `n` : Relier n'en prend aucune ; quoi lever. */
const NOMBRES = Object.freeze(['', '', 'deux', 'trois', 'quatre', 'cinq', 'six']);
export const appelsMordent = n => I(n > 1 ? `Tes ${NOMBRES[n]} Appels mordent : lève une Morsure` : 'Ton seul Appel mord : lève ta Morsure');
/** (T2b-1b, 5) La feuille d'un bras qui ne mène à rien (branche.js), `n` cellules ; sa ligne vient aussi en tête de la feuille d'une forme qu'il porte. (T2b-20) « pas à ton Trésor » : le joueur y cherchait les 32 S
 * promis, et le Trésor restait à 0. */
export const ligneBrasMort = n => I(`Ce bras ne mène à rien : ${cellules(n)}`);
export const feuilleBranche = n => ({ vu: [ligneBrasMort(n)], pourquoi: [I('Au bout, ni flocon à manger, ni Appel, ni cœur. Rétracté, il rend une part de sa matière à ton corps, pas à ton Trésor. Laissé, il s\'amincit seul, le plus souvent.')] });
/** (T2b-11) La feuille d'une épingle en route, que la carte montre en pointillés : ce qu'elle attend ; `flocon` : elle va à un flocon ; `levee` : tu l'as levée, elle doit encore se poser. */
export const feuilleAttendue = ({ etat, levee = false, flocon = false }) => ({
  vu: [I(flocon ? 'Un Appel part déjà vers ce flocon.' : 'Cette épingle n\'est pas encore posée.')],
  pourquoi: [I(levee ? 'Tu l\'as levée : elle s\'en va dès qu\'elle se pose.' : etat === 'part' ? 'Elle se pose dès que le temps avance.' : 'Elle attend qu\'un Appel se libère.')],
});
/**
 * (T2b-1b, 5) Ce que dit l'aperçu de [Rétracter] : les cellules qui partent, et le S que ton corps en reprend ; (T3-2) `cote` : la forme touchée va des deux côtés de ton cœur, un seul se rend.
 * Forme d'avant : « Rétracter · Pertes : 3 S de plus », puis « 22 cellules rendent 18 S en 18 s » ; ces 3 S sont la chair qui brûle au premier pouls de la fonte, déjà ôtée des 18.
 * (Décision 254 c, 4, lot T3-5) Où va ce S : dans ton corps, qui le boit ; ton Trésor n'en voit presque rien en 18 s (docs/v2/s1/lot-t3-5.md, § 4). Forme d'avant : « 26 cellules te rendent 11 S en 18 s ».
 */
// (Décisions 254 b 3 et 257 b) `cote` (retrait.js) : de quel côté de ton cœur, toujours ; un retrait qui emporte tout le dit en premier. Forme d'avant : « Rétracter : 26 cellules te rendent 11 S en 18 s », et
// « , de ce côté de ton cœur » quand un seul côté d'une forme partait
const COTES = Object.freeze({ '': '', droite: ' à droite de ton cœur', gauche: ' à gauche de ton cœur', haut: ' au-dessus de ton cœur', bas: ' au-dessous de ton cœur', deux: ' des deux côtés de ton cœur', tout: '' });
export const TOUT_TON_CORPS = 'Tout ton corps, sauf le cœur';
export const effetRetracter = (n, s, cote = '') => I(`${cote === 'tout' ? TOUT_TON_CORPS : 'Rétracter'} : ${cellules(n)}${COTES[cote]}, ${Math.round(s)} S revien${Math.round(s) > 1 ? 'nent' : 't'} dans ton corps en 18 s`);
const tesAppels = l => (l.length === 1 ? `ton Appel ${l[0]}` : `tes Appels ${l.slice(0, -1).join(', ')} et ${l.at(-1)}`);
/** (257 b) L'Appel qui renverrait ce bras au même endroit, posé encore ; `l` : son numéro sur la carte, ou les leurs. */
export const renverra = l => I(`${tesAppels(l).replace('t', 'T')} le ${l.length > 1 ? 'renverront : lève-les' : 'renverra : lève-le'} aussi.`);
/** (257 a) La feuille d'un bras vivant, de l'endroit touché à son bout : `n` cellules ; `mange`, `appels` : ce qu'il nourrit, et les Appels où il mène ; `tout` : il ne resterait que ton cœur. */
export const feuilleBras = ({ n, mange = false, appels = [], tout = false }) => ({
  vu: [I(`${tout ? TOUT_TON_CORPS : 'Ton bras, d\'ici au bout'} : ${cellules(n)}`)],
  pourquoi: [I(`${mange && appels.length > 0 ? `Il mange à un flocon et mène à ${tesAppels(appels)}. ` : mange ? 'Il mange à un flocon. ' : appels.length > 0 ? `Il mène à ${tesAppels(appels)}. ` : ''}Rétracté, il rend une part de sa matière à ton corps, pas à ton Trésor.`)],
});
/** (257 c) Pourquoi l'endroit touché ne se rétracte pas (retrait.js, `refus`), et ce qui le ferait. */
export const REFUS_BRAS = Object.freeze({
  boucle: { vu: [I('Ton corps fait une boucle ici')], pourquoi: [I('Un bras se rétracte par son bout, et une boucle n\'en a pas : elle tient à ton corps des deux côtés. Touche plus loin un bras qui a un bout.')] },
  moignon: { vu: [I('Ce bout de bras est trop court')], pourquoi: [I('Un bras se rétracte dès qu\'il a 5 cellules.')] },
  coeur: { vu: [I('Ton cœur est juste là')], pourquoi: [I('Ce qui le touche ne se rétracte pas. Pour rétracter un bras, touche-le plus loin de lui.')] },
  deja: { vu: [I('Ce bras se rétracte déjà')], pourquoi: [I('Il fond par le bout, et rend une part de sa matière à ton corps.')] },
});
/** (T3-2) Sous elle, quand le bras rendu mange : ce qui change ensuite. Le Revenu, pas le gain : un pouls après la fonte, l'un baisse 123 fois sur 125, l'autre 115 (docs/v2/s1/lot-t3-2.md). */
export const BRAS_NOURRIT = I('Ce bras te nourrit : ton Revenu baissera.');
/** (T3-3) À sa place dès que l'aperçu le sait (fantome.js, suivreRendu) : ce que le gain d'un pouls perd après la fonte, et pourquoi si ce bras mangeait. */
export const apresRendu = (n, mange) => I(`Ensuite : ${n} S de moins par pouls${mange ? ', ce bras mangeait' : ''}.`);
/** (T3-2) La feuille d'une forme où est ton cœur : touchée loin de lui, ce que [Rétracter] en rend ; touchée contre lui, où toucher. */
export const UN_COTE = I('Ton cœur est sur ce bras : [Rétracter] ne rend que le côté touché.'), SUR_TON_COEUR = I('Ton cœur est là. Pour rendre un côté de ce bras, touche-le plus loin de lui.');
/** (T2b-1b, 4) L'Appel d'une croix que Relier ne sait pas recoudre : la cause ; `part` : l'Appel est parti (sinon l'écran demande lequel remplacer). `cause` null : un seul bras. */
export const texteCoutureRefusee = (cause, n = 0, part = true) => I(cause === null ? `Un seul bras ici : rien à relier.${part ? ' Ton Appel y va.' : ''}` : `${texteRelierRefuse(cause, n)}.${part ? ' Ton Appel y va seul.' : ''}`);
/** (158 d, 164 f) Ce qu'un Relier posé a fait : `faites` cellules sur `n` ; `ouvert` : le passage s'est ouvert, les cellules libres repoussent. */
export const etapeRelier = (faites, n, ouvert) => I(!ouvert ? `${cellules(faites)} sur ${n}` : faites >= n ? 'passage ouvert' : `passage ouvert · ${cellules(n - faites)} repousse${n - faites > 1 ? 'nt' : ''}`);
/** (164 f) Le passage ouvert, dit une fois : il tient avec son Appel. Une phrase, sans son point. */
export const PASSAGE_OUVERT = I('Passage ouvert : il tient tant que cet Appel y reste');
/** (158 d, 164 f) La feuille d'un Relier posé : `{ etape, tient }` (textes/eveil.js, feuilleEpingle). */
export const feuilleRelier = (faites, n, ouvert) => ({ etape: I(`Relier : ${etapeRelier(faites, n, ouvert)}`), tient: ouvert ? `${PASSAGE_OUVERT}.` : TIENDRA });
const TIENDRA = I('Ton corps pousse des deux bras ; ouvert, le passage tiendra tant que cet Appel y reste.');
/** (165) La chute d'un Relier : son mot sur la carte, et sa cause au carnet, avec l'Appel qu'elle rend. */
export const PASSAGE_PERDU = I('Passage perdu ici');
const CHUTES = Object.freeze({ [CAUSES.bras]: 'un de ses deux bras est mort', [CAUSES.mur]: 'plus aucun chemin libre entre tes deux bras', [CAUSES.loin]: `il faudrait plus de ${PASSAGE_MAX} cellules pour le refaire` });
export const texteChuteRelier = cause => I(`Passage perdu : ${CHUTES[cause] ?? CHUTES[CAUSES.mur]}. Ton Appel est libre.`);
/** (158 c) La première ligne de la feuille d'une Route posée : le jalon que ton corps gagne. */
export const etapeRoute = (courant, nombre) => I(`Route : jalon ${courant} sur ${nombre}`);
/** Tous les textes de ce module (essais du lexique et des insécables). */
export function tousLesTextesDOrdre() {
  const t = [NOM_BARRE, ENVOYER, ANNULER, aideLame(2), AIDES.coeur(0, true), ...Object.values(BULLES), ...Object.values(LAME_SANS_APPEL)];
  for (const [nom, f] of Object.entries(AIDES)) for (let n = 0; n <= (nom === 'route' ? JALONS_MAX : nom === 'relier' ? 1 : 0); n++) t.push(f(n));
  for (const c of Object.keys(CAUSES_COURTES)) for (let r = 1; r <= JALONS_MAX; r++) t.push(texteJalon(r, c), bulleJalonRefuse(r, c));
  for (const o of Object.keys(A_LA_PLACE)) for (let s = 2; s <= 4; s++) t.push(bulleRivale(o, s));
  for (const c of Object.values(CAUSES)) t.push(texteRelierRefuse(c, 27), texteChuteRelier(c));
  t.push(LIRE_APPEL, lireOrdre('lame', 'Lame'));
  t.push(bulleRelier(1), bulleRelier(14), etapeRelier(0, 14, false), etapeRelier(8, 14, false), etapeRelier(14, 14, true), etapeRelier(13, 14, true), etapeRelier(12, 14, true), PASSAGE_OUVERT, PASSAGE_PERDU, TIENDRA);
  for (const n of [1, 2]) t.push(...['Servir', 'Prendre', 'Explorer'].map(v => bulleDabord(v, n)), dabordRalentit(n));
  t.push(bulleJalon(1, 1), bulleJalon(2, 31.4), etapeRoute(1, 2));
  for (const n of [1, 5]) { const f = feuilleCouture(n), r = feuilleReprise(n, 3); t.push(...f.vu, ...f.pourquoi, ...r.vu, ...r.pourquoi); }
  t.push(bulleReprise(1)); for (let n = 1; n <= 6; n++) t.push(appelsMordent(n), `${appelsMordent(n)}.`);
  for (const n of [5, 29]) { const f = feuilleBranche(n); t.push(...f.vu, ...f.pourquoi, ...Object.keys(COTES).map(c => effetRetracter(n, n / 2, c))); }
  for (const appels of [[], [2], [1, 2], [1, 2, 4]]) { for (const mange of [true, false]) for (const tout of [true, false]) { const f = feuilleBras({ n: 22, mange, appels, tout }); t.push(...f.vu, ...f.pourquoi); } if (appels.length > 0) t.push(renverra(appels)); }
  for (const f of Object.values(REFUS_BRAS)) t.push(...f.vu, ...f.pourquoi);
  t.push(BRAS_NOURRIT, apresRendu(7, true), apresRendu(3, false));
  t.push(UN_COTE, SUR_TON_COEUR);
  for (const etat of ['part', 'attend']) for (const levee of [true, false]) { const f = feuilleAttendue({ etat, levee, flocon: levee }); t.push(...f.vu, ...f.pourquoi); }
  for (const c of [null, ...Object.values(CAUSES), MEME_PART]) for (const part of [true, false]) t.push(texteCoutureRefusee(c, 27, part));
  return t;
}
