// Aide des essais des bras (décision 241 a du J3, lot T2b-15) : la ligne de `causes` (arret.js) d'un bras que cette cause retient depuis un pouls, avec le mot que la carte en écrit et de quoi le dire en entier.
const MOTS = { rivale: 'bloque', mur: 'bloque', plaie: 'bloque', usure: 'usure', dabord: 'dabord', sucre: 'sucre' };
export function retenu(numero, cause, { org = 2, rang = 2, fin = 0, reste = false, place = true, route = false, appel = true, ...o } = {}) {
  const l = { cause, fin, org, rang, reste, place, route }; return { numero, ...l, lent: cause === 'sucre' || cause === 'dabord', mot: MOTS[cause] ?? null, motif: { ...l, appel }, ...o };
}
