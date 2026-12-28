// PLASMODE v2 — les mots du gain (décision 194 a, b et c du J3, cahier § 0.76 ; lot T2b-3a) : ce que le panneau Économie écrit sous le gain et sur la ligne du Trésor, et la feuille
// qu'il ouvre. gain.js (l'interface) choisit quoi dire ; ici, seulement comment. Une rangée du panneau tient en 262 px à 823 × 707 : ses mots sont comptés. Aucun de ces mots
// n'est écrit sur la carte (194-3).
import { insecable as I } from './typographie.js';
import { deSouche, nomSouche } from './acte1.js';
import { BRAS_COUPE, conseilLibre } from './ressenti.js';

const N = '−', signe = n => (n > 0 ? `+ ${n}` : n < 0 ? `${N} ${-n}` : '± 0'), pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);

/** À partir de combien de S un coup vaut une phrase : la cause d'une chute du gain (décision 194 b, gain.js), une Morsure sur la carte de fin (195 b, fins.js). Écrit ici, une seule fois (198 e). */
export const SEUIL_DIT = 3;

// ---------------------------------------------------------------- le panneau

/** (194 a) Où en est le corps au dernier pouls, sous le gain. `cellules` : combien de plus ou de moins (0 : ne pas le dire). */
export const ETATS_GAIN = Object.freeze({ grandit: 1, garde: 2, epaissit: 3, tient: 4, maigrit: 5, puise: 6, retracte: 7 });
const ETATS = ['', 'Ton corps grandit', 'Ton corps garde du sucre', 'Ton corps épaissit', 'Ton corps tient', 'Ton corps maigrit', 'Ton corps puise dans son sucre', 'Ton bras se rétracte'];
export const etatGain = (etat, cellules = 0) => (etat > 0 ? I(`${ETATS[etat]}${cellules !== 0 ? ` : ${signe(cellules).replace(/\d+/, d => pluriel(Number(d), 'cellule'))}` : ''}`) : '');

/** (194 a) Ce que fait le Trésor : il monte, il baisse, il reste. (228 e) Il reste, et le gain est positif : le gain va au `corps`, qui grandit ou épaissit, ou le corps en garde le `sucre` ; l'écran écrit « + 3 S par
 * pouls » juste au-dessus. Forme d'avant : « rien n'y arrive », que treize lecteurs neufs disent incompréhensible. 0 : ne rien en dire. */
export const SENS_TRESOR = Object.freeze({ monte: 1, baisse: 2, reste: 3, corps: 4, sucre: 5 });
const OU_VA = [null, null, null, null, 'le gain va au corps', 'le corps garde le sucre'].map(t => (t === null ? null : I(t)));
/** (228 e) Où va le gain, seul : la ligne du téléphone, sous le Trésor ; null quand rien n'est à expliquer. */
export const ouVaLeGain = sens => OU_VA[sens] ?? null;
const SENS = [t => `Trésor ${t}`, t => `Trésor monte à ${t}`, t => `Trésor baisse à ${t}`, t => `Trésor reste à ${t}`, t => `Trésor ${t} : ${OU_VA[4]}`, t => `Trésor ${t} : ${OU_VA[5]}`];
/** (228 e) Ces mots-là prennent la place de la jauge. */
export const senSansJauge = sens => sens >= SENS_TRESOR.corps;
/** La ligne du Trésor : `nombre`, « 7 / 15 S » ; au portrait (`etroit`), sans où va le gain, qui a sa ligne dessous (ouVaLeGain). (249 c, 2) Le mot Trésor y est
 * aussi, sur deux lignes : trois lecteurs sur quatre ne savaient pas ce qui « monte à 0 / 15 S » ; et ce qui monte sans que son nombre le montre encore ne se dit pas. */
export const ligneTresor = (nombre, sens = 0, etroit = false) => I(SENS[(etroit && senSansJauge(sens)) || (sens === SENS_TRESOR.monte && nombre.startsWith('0 ')) ? 0 : sens](nombre));

/** (194 c) Le signe d'ouverture du panneau, et ce qu'en dit un lecteur d'écran. */
export const OUVRIR_GAIN = 'Détail ›', OUVRIR_GAIN_DIT = 'Ouvrir le détail de ton gain';

// ---------------------------------------------------------------- le nom d'un flocon

/** Où est un flocon dans la boîte, dans l'ordre des huit directions de textes/ressenti.js : « flocon de droite », « flocon du haut à gauche ». (Décision 245 b) TOUT_AU_BORD de plus : le plus loin de deux du même côté. (T2b-2) Et le seul au milieu de la boîte : NOMS_FLOCON.milieu. */
export const TOUT_AU_BORD = 8;
const DE_LIEU = ['de droite', 'du bas à droite', 'du bas', 'du bas à gauche', 'de gauche', 'du haut à gauche', 'du haut', 'du haut à droite', 'tout à droite', 'tout en bas à droite', 'tout en bas', 'tout en bas à gauche', 'tout à gauche', 'tout en haut à gauche', 'tout en haut', 'tout en haut à droite', 'du milieu'];
export const NOMS_FLOCON = Object.freeze({ depart: -1, riche: -2, sous: -3, un: -4, unRiche: -5, milieu: 16 });
const UN = ['un flocon', 'un flocon riche'], UN_DE = ['un de tes flocons', 'un de tes flocons riches'];
/** Aucun nom ne va qu'à lui. */
export const sansNom = nom => nom <= NOMS_FLOCON.un;
/** Il se dit alors « un flocon », ou « un de tes flocons ». */
export const flocon = (nom, tien) => (tien ? UN_DE : UN)[NOMS_FLOCON.un - nom];
/** (Décision 258 b) Une colonie se nomme parmi les colonies du lieu, « colonie de gauche » : COLONIE et sa direction (de 0 à 15) ; COLONIE + COTES, sans direction. Forme d'avant : « flocon tout en haut à gauche ». */
export const COLONIE = 32, COTES = 16, estColonie = nom => nom >= COLONIE;
/** « flocon de départ » ; `nom` : un de NOMS_FLOCON (`un`, `unRiche` : aucun nom ne va qu'à lui), une direction de 0 à 15 (16 : au milieu), ou celui d'une colonie. */
export const nomFlocon = nom => (estColonie(nom) ? `colonie${nom < COLONIE + COTES ? ` ${DE_LIEU[nom - COLONIE]}` : ''}` : sansNom(nom) ? UN[NOMS_FLOCON.un - nom] : `flocon ${nom === NOMS_FLOCON.depart ? 'de départ' : nom === NOMS_FLOCON.riche ? 'riche' : nom === NOMS_FLOCON.sous ? 'sous ton cœur' : DE_LIEU[nom]}`);
const article = nom => (estColonie(nom) ? `la ${nomFlocon(nom)}` : sansNom(nom) ? UN_DE[NOMS_FLOCON.un - nom] : `${nom === NOMS_FLOCON.depart ? 'ton' : 'le'} ${nomFlocon(nom)}`);
const au = nom => (sansNom(nom) ? `à ${article(nom)}` : estColonie(nom) ? `à la ${nomFlocon(nom)}` : nom === NOMS_FLOCON.depart ? `à ton ${nomFlocon(nom)}` : `au ${nomFlocon(nom)}`);

/** Où cela se passe, vu du cœur : « vers le haut à gauche » ; `lieu` : une direction de 0 à 7, −1 : sans lieu (partout, ou l'écran ne le sait pas). */
const VERS = ['la droite', 'le bas à droite', 'le bas', 'le bas à gauche', 'la gauche', 'le haut à gauche', 'le haut', 'le haut à droite'];
export const versOu = lieu => (lieu >= 0 ? `vers ${VERS[lieu]}` : '');
const surtout = lieu => (lieu >= 0 ? `, surtout ${versOu(lieu)}` : ''), la = lieu => (lieu >= 0 ? `, ${versOu(lieu)}` : '');

// ---------------------------------------------------------------- la cause d'une chute, ou d'une hausse

/** Ce qui a baissé (`famille`), et comment (`etat` : d'un flocon, ou de l'Entretien). `autre` : ce que l'écran ne sait pas nommer, qui n'a pas de phrase. */
export const FAMILLES = Object.freeze({ flocon: 0, sol: 1, pris: 2, combat: 3, coupeElle: 4, coupe: 5, maigre: 6, delie: 7, rendue: 8, scalpel: 9, coeur: 10, isolee: 11, entretien: 12, trop: 13, lampe: 14, gene: 15, sel: 16, coeurMort: 17, autre: 18 });
export const ETATS_FLOCON = Object.freeze({ vide: 0, coupe: 1, perdu: 2, epuise: 3, moins: 4, partage: 5, plein: 6 });
export const ETATS_ENTRETIEN = Object.freeze({ veines: 0, corps: 1, deux: 2 });
const FL = ['vide', 'coupé de toi', 'perdu', 'se vide', 'moins tenu', 'partagé', 'donne moins'], FL_ELLE = ['vide', 'coupée de toi', 'perdue', 'se vide', 'moins tenue', 'partagée', 'donne moins'];
const EN = ['Tes veines ont épaissi', 'Ton corps a grandi', 'Ton corps coûte plus'];
const souche = c => (c.souche > 0 ? nomSouche(c.souche) : 'une rivale'), deElle = c => (c.souche > 0 ? deSouche(nomSouche(c.souche)) : 'd\'une rivale');
const LIGNES = [
  c => `${majuscule(nomFlocon(c.nom))} ${(estColonie(c.nom) ? FL_ELLE : FL)[c.etat]}`, () => 'Moins de restes au sol', c => (c.souche > 0 ? `Moins pris à ${nomSouche(c.souche)}` : 'Moins pris aux rivales'),
  c => (c.souche === 0 ? 'Usé au contact' : `Usé contre ${c.reste ? `${BRAS_COUPE} ${deElle(c)}` : souche(c)}`), c => (c.souche > 0 ? `${nomSouche(c.souche)} t'a coupé` : 'Une rivale t\'a coupé'), () => 'Ta coupe',
  () => 'Des cellules maigrissent', () => 'Fragment coupé de toi', () => 'Bras rétracté', () => 'Le scalpel t\'a pris', () => 'Ton cœur s\'est déplacé', () => 'Cellules isolées mortes', c => EN[c.etat], () => 'Second cœur fondu',
  () => 'Brûlé par la lampe', () => 'Carte exprimée', () => 'Le sel brûle tes cellules', () => 'Un de tes cœurs est mort',
];
/**
 * La rangée sous le gain : ce qui pèse le plus dans sa chute, et sa part à lui, en S (« Flocon de départ vide : − 9 S ») ; ou, `c.hausse`, le flocon où un Appel du joueur l'a mené
 * (« Flocon riche te nourrit : + 8 S »). (249 c, 8) Un flocon vide dit quoi faire à la place de sa part, qui est au détail ; forme d'avant : « Flocon de départ vide : − 3 S ».
 */
export const ligneCause = c => I(c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && !c.hausse ? `${majuscule(nomFlocon(c.nom))} vide : ${estColonie(c.nom) ? 'vise un flocon' : 'vises-en un autre'}` : c.hausse ? `${majuscule(nomFlocon(c.nom))} te nourrit : +\u00a0${c.part}\u00a0S` : `${LIGNES[c.famille](c)} : ${N}\u00a0${c.part}\u00a0S`);   // (insécables : au téléphone, « − » finissait une ligne et « 72 S » commençait l'autre)

/** (251 c, 4) Ce que lit un lecteur d'écran sur cette rangée quand elle se touche (hud.js, controle.js) : elle mène à l'endroit. */
export const montrerOu = ligne => `${ligne}. Montrer où`;
/** (249 c, 8) La même rangée au téléphone, deux lignes : mesuré à 390, « Flocon de gauche vide : vises-en un autre » (quarante et un signes) en prend trois. Le geste reste, et le détail que la rangée ouvre dit lequel. */
export const causeAuTelephone = (ligne, c) => (c === null || c.famille !== FAMILLES.flocon ? ligne : c.etat === ETATS_FLOCON.vide && !c.hausse ? (ligne.length > 40 ? (estColonie(c.nom) ? COLONIE_VIDE : FLOCON_VIDE) : ligne) : ligne.length > DEUX_LIGNES ? sansSonNom(c) : ligne);
/** (T3-6) Une chute ou une hausse d'un flocon tient deux lignes jusqu'à ce nombre de signes, mesuré à 390 ; au-delà, elle perd son nom (« Flocon moins tenu : − 4 S »). Forme d'avant : trois lignes, sur les puces. */
const DEUX_LIGNES = 36, sansSonNom = c => { const elle = estColonie(c.nom), n = elle ? 'Colonie' : 'Flocon'; return I(c.hausse ? `${n} te nourrit : +\u00a0${c.part}\u00a0S` : `${n} ${(elle ? FL_ELLE : FL)[c.etat]} : ${N}\u00a0${c.part}\u00a0S`); };
const FLOCON_VIDE = I('Flocon vide : vises-en un autre'), COLONIE_VIDE = I('Colonie vide : vise un flocon');
/** La rangée se touche-t-elle ? Une usure a un endroit, et de quoi l'expliquer : ce qui use est là. */
export const seMontre = c => c !== null && c.famille === FAMILLES.combat;

const RECOUDRE = 'Pose un Appel dessus : ton corps le recoud.';
const FEUILLE_FLOCON = [
  c => [`${majuscule(article(c.nom))} est vide`, 'Pose un Appel sur un autre flocon.'],
  c => [`${majuscule(article(c.nom))} est coupé${estColonie(c.nom) ? 'e' : ''} de ton cœur`, `Tes cellules y sont, mais rien ne te revient. ${RECOUDRE}`],
  c => [`Tu ne tiens plus ${article(c.nom)}`, 'Un Appel posé dessus y ramène ton corps.'],
  c => [`${majuscule(article(c.nom))} se vide`, 'Une partie de tes cellules n\'y trouve plus de sucre.'],
  c => [`Tu as moins de cellules sur ${article(c.nom)}`, 'Un Appel posé dessus y ramène ton corps.'],
  c => [`Une rivale mange aussi ${au(c.nom)}`, 'Ce qu\'elle y prend, tu ne l\'as pas.'],
  c => [`${majuscule(article(c.nom))} te donne # S de moins`, 'Tes cellules y sont pleines : elles boivent moins. Ce sucre reste au flocon.'],
];
const FEUILLE_ENTRETIEN = [() => ['Tes veines ont épaissi', 'Une veine épaisse coûte plus à ton corps.'], () => ['Ton corps a grandi', 'Chaque cellule de plus coûte un peu de sucre.'], () => ['Ton corps coûte plus, cellules et veines', '']];
const FEUILLE = [
  c => FEUILLE_FLOCON[c.etat](c), () => ['Les restes au sol te donnent # S de moins', ''], c => [`Tu prends # S de moins ${c.souche > 0 ? `à ${nomSouche(c.souche)}` : 'aux rivales'}`, ''],
  c => [`Tes cellules s'usent ${c.souche === 0 ? 'au contact d\'une rivale' : `contre ${c.reste ? `${BRAS_COUPE} ${deElle(c)}` : souche(c)}`}${la(c.lieu)}`, ''],
  c => [`Une coupe ${deElle(c)} t'a pris des cellules${la(c.lieu)}`, ''], c => [`Ta coupe a laissé des cellules au sol${la(c.lieu)}`, ''],
  c => [`Des cellules maigrissent${surtout(c.lieu)}`, 'Mal nourries, elles brûlent leur matière.'], c => [`Un fragment coupé de ton cœur se vide${la(c.lieu)}`, RECOUDRE],
  () => ['Ton bras rétracté se vide', 'Il te rend une part de sa matière et brûle le reste.'], c => [`Le scalpel t'a pris des cellules${la(c.lieu)}`, ''], () => ['Ton cœur s\'est déplacé', 'Chaque pas prend 2 S à son Trésor.'],
  () => ['Des cellules isolées sont mortes', 'Leur matière est tombée au sol.'], c => FEUILLE_ENTRETIEN[c.etat](c), () => ['Ton second cœur a fondu', 'Son Trésor n\'avait plus de place dans le premier : le reste a brûlé.'],
  c => [`Tes cellules ont brûlé sous la lampe${la(c.lieu)}`, 'Tout ce qui pousse sous elle brûle, sauf les cœurs.'], () => ['Ta carte est exprimée', 'Son prix est pris à ton Trésor.'], () => ['Le sel brûle tes cellules', ''],
  () => ['Un de tes cœurs est mort', 'Son Trésor est tombé au sol.'],
];
/** La même, en tête de la feuille : la phrase entière (`#` : la part, quand elle est dans la phrase), puis ce qu'elle veut dire ou quoi faire ('' : rien à ajouter). */
export function phraseCause(c, libres = 1, poses = 0) {
  if (c.hausse) return [I(`${majuscule(article(c.nom))} te nourrit : ${c.part} S de plus`), 'Ton Appel t\'y a mené.'];
  const [quoi, suite] = FEUILLE[c.famille](c);
  return [I(quoi.includes('#') ? quoi.replace('#', c.part) : `${quoi} : ${c.part} S de moins`), I(conseilLibre(suite, libres, poses))];   // (199 d) sans Appel libre, la suite dit d'où il viendra
}

// ---------------------------------------------------------------- la feuille

/** (194 a) Où va un gain positif : ce que le corps garde, ce que le Trésor prend (`deux` : ceux des deux cœurs). */
export function partageGain(gain, tresor, deux = false) {
  if (gain === 1) return I(tresor <= 0 ? 'Le S gagné reste dans ton corps.' : `Le S gagné va à ${deux ? 'tes deux Trésors' : 'ton Trésor'}.`);   // (203 b) forme d'avant : « Tes 1 S gagnés »
  if (tresor <= 0) return I(`Tes ${gain} S gagnés restent dans ton corps.`);
  if (tresor >= gain) return I(`Tes ${gain} S gagnés vont à ${deux ? 'tes deux Trésors' : 'ton Trésor'}.`);
  return I(`Sur ${gain} S gagnés, ${deux ? 'tes deux Trésors en prennent' : 'ton Trésor en prend'} ${tresor}, ton corps garde le reste.`);
}
/** (194 a) Pourquoi le Trésor ne se remplit pas : le puits du cœur ne prend que d'un cœur assez sucré. */
export const TRESOR_SEC = I('Rien n\'arrive à ton Trésor : ton corps boit le sucre avant ton cœur.');
/** (198 c) Il baisse parce que ta Poussée se paie, 0,75 S la cellule (182 a) : ta dépense, pas une perte ; son prix ne change pas le gain. */
export const TRESOR_POUSSEE = I('Ton Trésor a payé ta Poussée.');

/** Une ligne de l'addition : le terme, puis ce qui le compose, le plus gros d'abord : « Revenu + 28 S : flocon riche 14, flocon de départ 12, restes au sol 2 ». */
export const ligneTerme = (terme, valeur, parts) => I(`${terme} ${signe(valeur)} S${parts.length > 0 ? ` : ${parts.map(([quoi, x]) => `${quoi} ${x}`).join(', ')}` : ''}`);
/** Une perte, à sa ligne : laquelle, combien, où. */
export const lignePerte = (quoi, x, lieu = -1) => I(`· ${quoi} : ${x} S${lieu >= 0 ? `, ${versOu(lieu)}` : ''}`);
export const NOMS_REVENU = Object.freeze({ sol: 'restes au sol' });
export const NOMS_ENTRETIEN = Object.freeze({ tissu: 'cellules', veines: 'veines', pompe: 'pompe du cœur', combat: 'combat' });
export const NOMS_PERTES = Object.freeze({
  maigre: 'cellules qui maigrissent', delie: 'fragment coupé de ton cœur', rendue: 'bras rétracté', coeur: 'pas de ton cœur', scalpel: 'scalpel', coupe: 'ta coupe',
  isolee: 'cellules isolées mortes', trop: 'second cœur fondu', usure: 'usure au contact', lampe: 'lampe', gene: 'carte exprimée', coeurMort: 'Trésor d\'un cœur mort', autre: 'autres pertes',
});
/** (Décision 244) Forme d'avant : « coupe d'Azur », qui se lisait dans les deux sens ; à côté, « pris par Azur ». */
export const perteCoupe = s => `coupé par ${s > 0 ? nomSouche(s) : 'une rivale'}`;
export const NOMS_ECHANGES = Object.freeze({ pris: 'pris aux rivales', cede: 'pris par elles' });
/** (Décision 249 c, 4) Le quatrième terme du panneau, à l'acte I : ce que la rivale t'a pris, ou ce que tu lui as pris, en tout ; '' : rien. `souche` : la seule du lieu, 0 sinon. Forme d'avant : « Échanges − 2 ». */
export const termeEchanges = (x, souche) => (x === 0 ? '' : I(`${majuscule(x > 0 ? echangesAvec(souche).pris : echangesAvec(souche).cede)} ${signe(x)}`));
export const echangesAvec = s => (s > 0 ? { pris: `pris à ${nomSouche(s)}`, cede: `pris par ${nomSouche(s)}` } : NOMS_ECHANGES);
