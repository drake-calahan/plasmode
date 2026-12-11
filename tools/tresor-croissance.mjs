// PLASMODE v2 — la part du trésor et de la Poussée dans la croissance (cahier du jalon 2, § 0.8, décision 37 ; § 0.9,
// décision 46 : « le trésor finance l'évolution, la Poussée finance la croissance »). Outil de mesure, sans temps.
//
//   node tools/tresor-croissance.mjs [--graines 1-10] [--cas eveil,reference,poussee]
//
// Pour chaque partie, sur le joueur (organisme 1) :
// - construit : la matière S mise dans les cellules neuves et les chantiers (cumul.construit) ;
// - poussee : le S que les Poussées ont tiré du trésor (somme des quantités des événements poussee) ; c'est le seul
//   chemin du trésor vers le corps (§ 3.10.4 : versé au stock de la cellule du cœur) ;
// - expression : le S brûlé du trésor par les expressions (nombre d'événements expression × prix de l'acte) ;
// - depense : le S brûlé par depenser (cumul.depense) ; tropPlein : le S brûlé au-delà du plafond (cumul.tropPlein) ;
// - partTresor = poussee / construit (la part de la croissance payée par le trésor) ;
// - plafond : la part des tics où le trésor S du cœur de départ est à son plafond (plafondCoeur, décision 46 comprise :
//   au prix de la carte tant qu'une expression attend), à 1e-9 près.
// Cas :
// - eveil : le lieu Éveil, le scripté d'Éveil, 2 400 tics (acte I, plafond 15 S) ;
// - reference : la place de référence (scenes.js, notions appel et visée), le joueur du prototype, posée à l'acte I
//   (plafond 15 S, comme la scène reference de partie.js), 6 000 tics ;
// - poussee : Éveil, notion poussee ouverte, et le scripté d'Éveil qui demande en plus une Poussée sur sa première épingle à
//   chaque fin de pouls (variante de mesure, hors verdict : aucun automate du cahier ne pousse encore ; le joueur du
//   prototype de la place de référence ne pose pas d'épingle, une Poussée y est toujours refusée).
// La lampe n'est pas sur cette branche (lot L) : elle n'est pas mesurée ici.

import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { prixExpression } from '../src/logique/evolution/expression.js';
import { creerPartie, avancerPartie, mondeDe, evenements, soumettreJoueur } from '../src/jeu/partie.js';
import { creerAutomate } from './automates/automates.mjs';
import { lireLieu } from './arene.mjs';

/** Le suivi d'un organisme : à appeler après chaque tic avec les événements neufs du tic. */
function suivi(monde, org) {
  const r = { tics: 0, auPlafond: 0, poussee: 0, poussees: 0, expressions: 0, refusPoussee: 0 };
  return {
    r,
    tic(evs, a0) {
      for (let a = a0; a < evs.length; a++) {
        const e = evs[a];
        if (e.org !== org.id) continue;
        if (e.type === 'poussee') { r.poussee += e.quantite; r.poussees++; }
        else if (e.type === 'expression') r.expressions++;
        else if (e.type === 'refus' && e.commande === 'pousser') r.refusPoussee++;
      }
      r.tics++;
      const H = org.etat.coeurs[0];
      if (H !== undefined) { const p = plafondCoeur(monde, org, 0, 0); if (Number.isFinite(p) && H.tresor[0] >= p - 1e-9) r.auPlafond++; }
    },
    fin() {
      const c = org.etat.cumul, prix = prixExpression(monde.etat.acte | 0);
      const construit = c.construit[0], expression = r.expressions * (prix.k === 0 ? prix.quantite : 0);
      return {
        construit, poussee: r.poussee, poussees: r.poussees, refusPoussee: r.refusPoussee, expression, expressions: r.expressions,
        depense: c.depense[0], tropPlein: c.tropPlein[0], partTresor: construit > 0 ? r.poussee / construit : 0,
        plafond: r.tics ? r.auPlafond / r.tics : 0, cellules: org.n, tresor: org.etat.coeurs[0] ? org.etat.coeurs[0].tresor[0] : null,
      };
    },
  };
}

export function casEveil(graine, { pousser = false, tics = 2400 } = {}) {
  const lieu = lireLieu('eveil');
  if (pousser) lieu.notions = [...lieu.notions, 'poussee'];
  const P = creerPartie(lieu, { graine }), monde = mondeDe(P), org = monde.organismes[1], A = creerAutomate('eveil'), s = suivi(monde, org);
  A.avant(P);
  for (let t = 0; t < tics; t++) {
    if (pousser && monde.tic % 60 === 59 && org.etat.intentions.length > 0) soumettreJoueur(P, { type: 'pousser', epingle: org.etat.intentions[0].n });
    const a0 = monde.evenements.length;
    avancerPartie(P, 1, { auDela: true });
    s.tic(monde.evenements, Math.min(a0, monde.evenements.length));
    A.apres(P, evenements(P));
  }
  return s.fin();
}

export function casReference(graine, { tics = 6000 } = {}) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: 0.15, notions: ['appel', 'visee'] }), j = creerJoueurPrototype(monde, org), s = suivi(monde, org);
  monde.etat.acte = 1;
  for (let t = 0; t < tics; t++) {
    j.tic();
    const a0 = monde.evenements.length;
    avancer(monde);
    s.tic(monde.evenements, a0);
    monde.evenements.length = 0;
  }
  return s.fin();
}

if (process.argv[1] && process.argv[1].endsWith('tresor-croissance.mjs')) {
  const args = process.argv.slice(2);
  let graines = [1, 10], cas = ['eveil', 'reference', 'poussee'];
  for (let a = 0; a < args.length; a++) {
    if (args[a] === '--graines') graines = args[++a].split('-').map(Number);
    else if (args[a] === '--cas') cas = args[++a].split(',');
    else throw new Error(`tresor-croissance : option inconnue ${args[a]}`);
  }
  const [g0, g1] = graines.length === 1 ? [graines[0], graines[0]] : graines;
  for (const c of cas) {
    const l = [];
    for (let g = g0; g <= g1; g++) {
      const r = c === 'reference' ? casReference(g) : casEveil(g, { pousser: c === 'poussee' });
      l.push(r);
      console.log(JSON.stringify({ cas: c, graine: g, ...r }));
    }
    const moy = k => l.reduce((a, x) => a + x[k], 0) / l.length, min = k => Math.min(...l.map(x => x[k])), max = k => Math.max(...l.map(x => x[k]));
    console.log(JSON.stringify({ cas: c, graines: `${g0}-${g1}`, resume: true,
      partTresor: { moyenne: moy('partTresor'), min: min('partTresor'), max: max('partTresor') },
      plafond: { moyenne: moy('plafond'), min: min('plafond'), max: max('plafond') },
      construit: { moyenne: moy('construit'), min: min('construit'), max: max('construit') },
      poussee: moy('poussee'), expression: moy('expression'), depense: moy('depense'), tropPlein: moy('tropPlein'), refusPoussee: moy('refusPoussee') }));
  }
}
