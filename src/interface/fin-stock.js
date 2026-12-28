// PLASMODE v2 — la dernière minute d'un objectif de stock, à l'écran (décision 267 d du J3, cahier § 0.149 ; lot T3-6). « La moisson » se gagnait à 0:00 par un [Piller] pressé entre 0:11 et 0:06, et rien ne le
// disait. Dès que le lieu ouvre sa dernière minute (`ouvre`, la donnée du lieu), l'Objectif dit ce qui manque et de combien, et le toucher ouvre la feuille d'une colonie ; sous [Piller], cette feuille dit la
// colonie la plus basse, et quand elle passera sous le seuil.
import { OBJECTIFS, OA_TYPE, OA_PROGRES, OA_SEUIL, OA_FIN, GI_LARGEUR, GI_NUMERO, RE_LARGEUR, RE_LIGNES, RE_CRAN, RE_COLONIE } from './lecteur-trame.js';
import { ligneFin, ligneBasse } from './textes/fin-stock.js';

/**
 * L'heure du passage se dit dans ses DITE dernières secondes seulement : au débit des trois dernières, elle est juste à 2 s près 98 fois sur 100 sous 8 s, 77 de 8 à 12, une sur trois au-delà (400 parties, graines
 * 4801 à 4900). HAUTE : [Piller] n'est conseillé que si la plus basse a ce P ; en dessous, aucune partie ne l'a mesuré.
 */
export const DITE = 8, HAUTE = 75;
const FENETRE = 30, PILLER = 2, COLONIES = 4, NOMBRE = 8;

/**
 * Le suivi d'une partie ; `ob` : l'objectif de stock du lieu (ecranDuLieu, page.js), ou null ; `nom(vue, numero)` : celui d'une colonie (gain.js). `trame(vue)`, à chaque trame lue. `modele` :
 *   suit       ce lieu a une dernière minute ; ouvert : elle court ; manque : les P du stock, vers le haut, gardés à 0:00 pour la carte de fin ; texte : la ligne de l'Objectif, '' si rien ne manque ;
 *   ouvrir     le numéro de la colonie dont la toucher ouvre la feuille (−1 : aucune) ;
 *   basse      { numero, p, nom } la plus basse ; sous : au seuil ou dessous ; dans : les secondes avant qu'elle y passe (−1 : ne se dit pas) ; feuille : la ligne de la feuille, '' sans [Piller].
 */
export function creerFinStock(ob, nom) {
  const modele = { suit: ob?.ouvre !== undefined, ouvert: false, manque: 0, texte: '', ouvrir: -1, basse: { numero: -1, p: 0, nom: '' }, sous: false, dans: -1, feuille: '' };
  // les P de chaque colonie vue, à dix tics d'écart au moins : par numéro, une ronde de NOMBRE lectures
  const quand = new Int32Array(COLONIES * NOMBRE).fill(-1), combien = new Float64Array(COLONIES * NOMBRE), numeros = new Int32Array(COLONIES).fill(-1), tete = new Int32Array(COLONIES);
  let tic = -1, cle = '', juge = -1;   // juge : le progrès du dernier jugement lu
  function vider() { quand.fill(-1); numeros.fill(-1); tete.fill(0); tic = -1; juge = -1; muet(); }
  function muet() { cle = ''; modele.ouvert = false; modele.manque = 0; modele.texte = ''; modele.ouvrir = -1; modele.basse.numero = -1; modele.sous = false; modele.dans = -1; modele.feuille = ''; }

  // garde cette lecture, et rend le débit (P par tic, positif si elle baisse) depuis la plus jeune qui a FENETRE tics ou plus ; 0 sans elle
  function debit(numero, p) {
    let c = numeros.indexOf(numero); if (c < 0) { c = numeros.indexOf(-1); if (c < 0) return 0; numeros[c] = numero; }
    const b = c * NOMBRE; let v = 0, age = Infinity;
    for (let k = 0; k < NOMBRE; k++) { const t = quand[b + k]; if (t < 0) continue; const a = tic - t; if (a >= FENETRE && a < age) { age = a; v = (combien[b + k] - p) / a; } }
    const der = quand[b + tete[c]]; if (der < 0 || tic - der >= 10) { tete[c] = (tete[c] + 1) % NOMBRE; quand[b + tete[c]] = tic; combien[b + tete[c]] = p; }
    return v;
  }

  function trame(vue) {
    if (ob === null || ob === undefined || ob.ouvre === undefined || vue.objectifActe === undefined || (vue.objectifActe[OA_TYPE] | 0) !== OBJECTIFS.stock) { if (modele.ouvert || modele.feuille !== '') muet(); return; }
    if (vue.tic < tic) vider(); if (vue.tic === tic) return; tic = vue.tic;
    const R = vue.retenue, G = vue.gisements, OA = vue.objectifActe, seuil = ob.colonies; let bas = -1, p = Infinity, v = 0, haut = -1, q = -Infinity, pille = false, reste = false;
    for (let r = 0; r < RE_LIGNES; r++) {
      const n = R[r * RE_LARGEUR + RE_COLONIE], g = G[r * GI_LARGEUR + GI_NUMERO]; if (!(n >= 0) || g < 0) continue;
      const d = debit(g, n), sien = R[r * RE_LARGEUR + RE_CRAN] === PILLER; if (sien) pille = true; else { reste = true; if (n > q) { q = n; haut = g; } }
      if (n < p) { p = n; bas = g; v = d; }
    }
    const M = modele; if (bas < 0) { muet(); return; }
    const progres = OA[OA_PROGRES], gagne = progres >= 1000;
    M.basse.numero = bas; M.basse.p = Math.floor(p); M.basse.nom = nom(vue, bas); M.sous = !gagne && p <= seuil; const s = v > 0 ? (p - seuil) / v / 10 : Infinity; M.dans = !M.sous && s < DITE ? Math.floor(s) : -1;
    M.feuille = pille ? ligneBasse({ nom: M.basse.nom, p: M.basse.p, sous: M.sous, dans: M.dans, seuil }) : '';
    M.ouvert = tic >= ob.ouvre && tic < OA[OA_FIN]; if (tic < ob.ouvre) { M.manque = 0; M.texte = ''; M.ouvrir = -1; return; }
    // (le stock de cette seconde : le champ 44 porte le progrès, moitié stock, moitié colonie la plus basse ; le champ 49, celui du dernier pouls, a jusqu'à 15 P de retard sous [Piller])
    // (il est écrit au jugement, une fois par seconde : entre deux, la colonie a bougé, pas lui)
    if (tic % 10 === 0 || progres !== juge) {
      const but = OA[OA_SEUIL], manque = Math.ceil(but - 2 * but * (progres / 1000 - 0.5 * Math.min(1, p / seuil)) - 0.1); juge = progres;
      // (à 999 millièmes, son plafond : le stock y est si une colonie manque ; si aucune ne manque, le lieu serait gagné, il lui en manque moins d'un)
      M.manque = gagne || (M.sous && progres >= 999) ? 0 : Math.max(M.sous ? 0 : 1, manque);
    }
    if (!M.ouvert) { M.texte = ''; M.ouvrir = -1; return; }   // (0:00 : ce qui manquait reste, pour la carte)
    M.ouvrir = M.sous || haut < 0 ? bas : haut;
    const suite = `${Math.floor((OA[OA_FIN] - tic) / 10)} ${M.manque} ${M.sous ? M.basse.p : -1} ${bas} ${reste && p >= HAUTE}`; if (suite === cle) return; cle = suite;   // (une ligne neuve par seconde au plus)
    M.texte = ligneFin({ reste: OA[OA_FIN] - tic, manque: M.manque, nom: M.basse.nom, bas: M.sous ? M.basse.p : -1, presser: reste && p >= HAUTE, seuil });
  }
  return { trame, modele };
}
