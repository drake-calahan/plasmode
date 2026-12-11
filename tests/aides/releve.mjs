// Le relevé des lectures d'un automate (cahier du jalon 2, § 2.2 et § 7.7, tâche 4 : « aucune lecture de cellule non
// révélée à l'organisme joué : le monde est enveloppé d'un relevé »).
//
// enveloppe(monde, o) rend { monde, cachees } : `monde` est une vue du monde dont les champs par cellule qui disent ce que
// l'organisme o ne voit pas (proprio, m, sat, tissu, contactN, territoire, gisement, ne, et par nutriment phi, provision,
// reserve, richesse ; par arête D et entaillee) sont des mandataires qui notent chaque lecture par indice. Une lecture est
// permise quand la cellule est révélée à o (revele[o][i] = 1), quand c'est un mur (la carte est connue : Choix des
// estimateurs, lot R), ou, pour le champ gisement, quand la valeur lue est un gisement révélé à o (son sol est connu : sa
// place est publiée). Toute autre lecture est rangée dans `cachees` ({ champ, indice }). Les lectures se font sur le monde
// réel : la vue ne change rien. Les méthodes des tableaux (set, fill, subarray…) s'appliquent au tableau réel et ne
// sont pas relevées (aucun automate ne s'en sert pour lire une cellule).

const PAR_CELLULE = ['proprio', 'm', 'sat', 'tissu', 'contactN', 'territoire', 'ne'];
const PAR_NUTRIMENT = ['phi', 'provision', 'reserve', 'richesse'];
const PAR_ARETE = ['D', 'entaillee'];

export function enveloppe(monde, o) {
  const org = monde.organismes[o], revele = org.revele, mur = monde.mur, reveles = monde.etat.gisementsReveles, bit = 1 << (o - 1);
  const cachees = [];
  const permise = i => i >= 0 && i < monde.N && (revele[i] === 1 || mur[i] === 1);
  const mandataire = (t, champ, celluleDe, valeurPermise = null) => new Proxy(t, {
    get(cible, p) {
      if (typeof p === 'string' && p.length > 0 && p.charCodeAt(0) >= 48 && p.charCodeAt(0) <= 57) {
        const k = Number(p), v = cible[k];
        if (Number.isInteger(k)) {
          const i = celluleDe(k);
          if (!permise(i) && !(valeurPermise !== null && valeurPermise(v))) cachees.push({ champ, indice: i });
        }
        return v;
      }
      const v = Reflect.get(cible, p, cible);
      return typeof v === 'function' ? v.bind(cible) : v;
    },
  });
  const vues = new Map();
  for (const nom of PAR_CELLULE) if (monde[nom]) vues.set(nom, mandataire(monde[nom], nom, i => i));
  vues.set('gisement', mandataire(monde.gisement, 'gisement', i => i, g => g === 0 ? false : ((reveles[g] ?? 0) & bit) !== 0));
  for (const nom of PAR_NUTRIMENT) if (monde[nom]) vues.set(nom, monde[nom].map((t, k) => mandataire(t, `${nom}[${k}]`, i => i)));
  for (const nom of PAR_ARETE) if (monde[nom]) vues.set(nom, mandataire(monde[nom], nom, e => e >> 2));
  const vue = new Proxy(monde, {
    get(cible, p) { return vues.has(p) ? vues.get(p) : Reflect.get(cible, p, cible); },
  });
  return { monde: vue, cachees };
}
