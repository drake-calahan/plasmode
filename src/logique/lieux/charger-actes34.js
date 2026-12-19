// Les clés de lieu des actes III et IV (cahier du J4, § 4.2 ; lot L11, tâche 1a) : nutriments (1, 2 ou 3 ; 3 à partir de
// l'acte III seulement), nature et k d'un gisement (la calcite seule pour l'heure : un gisement de M, k = 2, sans odeur,
// qui n'existe qu'à trois nutriments), colonie { capacite, taux1000 } d'un gisement (lot C2 du J3 : des entiers positifs,
// un gisement de P, donc au moins deux nutriments), plafond du trésor ([s, p] à l'acte II, [s, p, m] aux actes III et IV,
// des entiers positifs ou nuls).
//
// Ce fichier reprend, pour les lieux qui en relèvent (relevesActes34), le bloc du lot C2 du J3 de verifierLieu (charger.js,
// qui le garde tel quel pour les autres) ; forme d'avant de ce bloc :
//   nutriments 1 ou 2 seulement (« lieu : nutriments N (1 ou 2) ») ; colonie à nutriments: 2 exactement ; plafond à deux
//   valeurs, à l'acte II seulement (« lieu : plafond du trésor donné à l'acte N (à l'acte II seulement) »).
// Les messages des cas déjà refusés avant ce lot gardent leur début (« lieu : nutriments », « lieu : colonie du
// gisement », « lieu : la colonie du gisement », « lieu : plafond »).

const entier = v => typeof v === 'number' && Number.isInteger(v);

// les natures qu'un lieu peut donner à un gisement à ce lot (l'ordinaire est l'absence de la clé ; carcasse et glucose
// attendent leurs lots)
const NATURES_LIEU = Object.freeze(['calcite']);

/**
 * Le lieu relève-t-il de verifierLieuActes34 ? Aux actes III et IV ; avant, seulement s'il donne une clé de gisement de ce
 * lot (`nature`, `k`), pour qu'elle y soit refusée. Sinon verifierLieu (charger.js) garde le bloc du lot C2 du J3 tel quel
 * (règle 8 du § 8 et § 4.2 du cahier du J4 : un appel d'une ligne quand acte ≥ 3 ; correction après contre-épreuve,
 * contre-l11-1a.md, D2).
 */
export function relevesActes34(d) {
  if ((d.acte ?? 0) >= 3) return true;
  return Array.isArray(d.gisements) && d.gisements.some(g => g !== null && typeof g === 'object' && (g.nature !== undefined || g.k !== undefined));
}

export function verifierLieuActes34(d) {
  const acte = d.acte ?? 0;
  const nutriments = d.nutriments ?? 1;
  if (d.nutriments !== undefined && !(d.nutriments === 1 || d.nutriments === 2 || d.nutriments === 3))
    throw new RangeError(`lieu : nutriments ${d.nutriments} (1, 2 ou 3)`);
  if (nutriments === 3 && !(acte >= 3)) throw new RangeError(`lieu : nutriments 3 à l'acte ${d.acte} (aux actes III et IV seulement)`);
  for (const g of d.gisements) {
    if (g.nature !== undefined) {
      if (!NATURES_LIEU.includes(g.nature))
        throw new RangeError(`lieu : nature du gisement ${g.numero} ${JSON.stringify(g.nature)} (${NATURES_LIEU.join(', ')} ; l'ordinaire n'a pas de nature)`);
      // la calcite : un gisement de M (k = 2), sans odeur, à trois nutriments, sans colonie
      if (nutriments !== 3 || g.k !== 2 || g.odorat !== 0 || g.colonie !== undefined)
        throw new RangeError(`lieu : la calcite du gisement ${g.numero} (k: 2, odorat: 0, sans colonie, nutriments: 3 attendus)`);
    } else if (g.k !== undefined && g.k !== 0) {
      throw new RangeError(`lieu : k du gisement ${g.numero} ${JSON.stringify(g.k)} sans nature (un gisement ordinaire est de S)`);
    }
    if (g.colonie === undefined) continue;
    const c = g.colonie;
    if (!c || typeof c !== 'object' || !(entier(c.capacite) && c.capacite >= 1) || !(entier(c.taux1000) && c.taux1000 >= 1))
      throw new RangeError(`lieu : colonie du gisement ${g.numero} ${JSON.stringify(c)} ({ capacite, taux1000 }, des entiers positifs)`);
    if (!(nutriments >= 2)) throw new RangeError(`lieu : la colonie du gisement ${g.numero} est un gisement de P (nutriments: 2 ou 3 attendu)`);
  }
  if (d.plafond !== undefined) {
    if (!(acte >= 2)) throw new RangeError(`lieu : plafond du trésor donné à l'acte ${d.acte} (aux actes II, III et IV seulement)`);
    const n = acte === 2 ? 2 : 3;
    if (!(Array.isArray(d.plafond) && d.plafond.length === n && d.plafond.every(v => entier(v) && v >= 0)))
      throw new RangeError(`lieu : plafond ${JSON.stringify(d.plafond)} à l'acte ${acte} (${n === 2 ? '[s, p]' : '[s, p, m]'}, des entiers positifs ou nuls)`);
  }
}
