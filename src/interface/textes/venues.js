// PLASMODE v2 — les phrases des venues d'une rivale (décision 258 b et c du J3, cahier § 0.140 ; lot T3-6) : elle vient à un flocon, elle le mange, ta colonie n'est plus reliée ; et le mot de l'Objectif.
// Les noms sont ceux de la règle commune (textes/gain.js, décisions 186 e et 249 c) : « du haut à gauche », pas « du nord ». Ton stock ne compte plus ce que gardent les cases d'une colonie coupée ; ses 60 P,
// eux, se jugent coupée ou non (objectifs-acte2.js) : la phrase ne parle que du stock.
import { insecable } from './typographie.js';
import { nomSouche, deSouche } from './acte1.js';
import { nomFlocon, estColonie, sansNom, flocon } from './gain.js';

const a = (nom, tienne) => (estColonie(nom) ? `${tienne ? 'à ta' : 'à la'} ${nomFlocon(nom)}` : sansNom(nom) ? `à ${flocon(nom, tienne)}` : tienne ? `à ton ${nomFlocon(nom)}` : `au ${nomFlocon(nom)}`);
const le = (nom, tienne) => (estColonie(nom) ? `${tienne ? 'ta' : 'la'} ${nomFlocon(nom)}` : sansNom(nom) ? flocon(nom, tienne) : `${tienne ? 'ton' : 'le'} ${nomFlocon(nom)}`);
/** « Carmin vient au flocon du bas. » ; `tienne` : tu y as des cellules. */
export const ligneVient = (souche, nom, tienne) => `${nomSouche(souche)} vient ${a(nom, tienne)}.`;
/** « Carmin mange ton flocon du haut. » */
export const ligneMange = (souche, nom, tienne) => `${nomSouche(souche)} mange ${le(nom, tienne)}.`;
/** Le mot de la carte, au flocon ou à la colonie de la ligne, et ce que la souris en dit : ce qu'elle fait, et quoi faire. `tienne` : ton corps y est déjà, un Appel s'y refuserait. */
export const motVenue = (souche, mange) => insecable(`${nomSouche(souche)} ${mange ? 'mange' : 'vient'} ici`);
export const phraseVenue = (souche, mange, tienne = false) => (mange ? `Des cellules ${deSouche(nomSouche(souche))} mangent ici. Coupe leur bras avec la Lame : elles ne nourrissent plus son cœur.` : `${nomSouche(souche)} s'approche d'ici. ${tienne ? 'Ton corps y est déjà : garde un Appel libre pour ta Lame.' : 'Un Appel posé là y mène ton corps.'}`);
/** Ta colonie n'est plus du corps que ton stock compte : coupée de lui, ou sans une cellule à toi (`morte`). */
export const lignePartie = (nom, morte) => (morte ? `Tu n'as plus de cellule sur ta ${nomFlocon(nom)} : ton stock ne la compte plus.` : `Ta ${nomFlocon(nom)} est coupée de ton corps : ton stock ne la compte plus.`);
/** Plusieurs au même tic. */
export const lignePlusieurs = n => `Tes ${n} colonies ne tiennent plus à ton corps : ton stock ne les compte plus.`;
/** Le mot de l'Objectif, à la place de sa condition, tant qu'une colonie est partie. */
export const motPartie = (nom, morte) => insecable(`${nomFlocon(nom).replace(/^./, c => c.toUpperCase())} ${morte ? 'perdue' : 'coupée'}`);
export const motPlusieurs = n => insecable(`${n} colonies parties`);
