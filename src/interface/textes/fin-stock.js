// PLASMODE v2 — les phrases de la dernière minute d'un objectif de stock, et de la feuille d'une colonie sous [Piller] (décision 267 d du J3, cahier § 0.149 ; lot T3-6). Une colonie se dit en P entiers vers le
// bas, ce qui manque vers le haut : 59,9 P ne se lit pas « 60 P », qui serait assez, et un quart de P manque encore.
import { duree } from './eveil.js';

const P = n => `${n}\u00a0P`;   // (vu à l'écran : « il te manque 6 » en fin de ligne, « P. » à la suivante)
const besoin = (nom, bas, seuil) => `ta ${nom} a ${P(bas)}, il lui en faut plus de ${seuil}`;
/**
 * La ligne de l'Objectif ; `reste` : les tics jusqu'à 0:00 ; `manque` : les P du stock (0 : il y est) ; `nom` et `bas` : la colonie trop basse (−1 : aucune) ; `presser` : [Piller] n'est pas pressé partout, et la plus
 * basse est assez haute pour qu'il ne fasse rien perdre. '' quand rien ne manque.
 */
export function ligneFin({ reste, manque, nom, bas, presser, seuil = 60 }) {
  if (manque <= 0 && bas < 0) return '';
  const quand = `Encore ${duree(reste)} : `, stock = `il te manque ${P(manque)}`;
  return bas >= 0 ? `${quand}${manque > 0 ? `${stock}, et ` : ''}${besoin(nom, bas, seuil)}.` : `${quand}${stock}.${presser ? ' Presse [Piller].' : ''}`;
}
/** (267 b) La cause d'une partie perdue à 0:00, sur la carte de fin : laquelle des deux manquait, et de combien, de ces mêmes nombres ; '' si rien ne manquait. */
export const causeFin = ({ manque, sous, basse }, seuil = 60) => {
  const stock = `il te manquait ${P(manque)}`, colonie = `ta ${basse.nom} avait ${P(basse.p)}, il lui en fallait plus de ${seuil}`;
  return manque > 0 && sous ? `À 0:00, ${stock}, et ${colonie}.` : manque > 0 ? `À 0:00, ${stock}.` : sous ? `À 0:00, ${colonie}.` : '';
};
/** La ligne de la feuille d'une colonie sous [Piller], la première, sur une seule ligne au téléphone ; `dans` : les secondes avant 60 P (−1 : trop loin, ou elle ne baisse pas). */
export const ligneBasse = ({ nom, p, sous, dans, seuil = 60 }) => (sous ? `Ta ${nom} : ${P(p)}, il en faut plus de ${seuil}.` : dans >= 0 ? `Ta ${nom} : ${P(p)}, sous ${P(seuil)} dans ${dans}\u00a0s.` : `La plus basse : ta ${nom}, ${P(p)}.`);
