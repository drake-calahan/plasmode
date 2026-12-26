// PLASMODE v2 — la sonde de la scène de la sortie du lot A1 du J3 (cahier du J3, § 7.1, rang 7 bis), versée au dépôt selon
// les décisions 78 (f) et 86 (j) parce que le rapport docs/v2/j3/lot-a1.md en cite les chiffres. Le dédale n'étant pas
// chargeable avant le lot L2, la scène est celle que le lot L1 fournit pour l'objectif sortie (tests/aides/couloir-sortie.mjs :
// la maille d'Éveil, une salle et un couloir de murs, la zone de rayon 20 autour de (52, 52)). Pour chaque graine,
// l'expert (horizon 10) puis le novice (horizon 1), chacun en deux bras appariés, privé (deplacerCoeur ôté du lieu) puis
// muni, par jouerPartieActe2 de tools/arene-acte2.mjs (le même chemin que `tools/arene.mjs --lieu … --fermer
// deplacerCoeur`). Une ligne par partie (graine, automate, bras, gagne, ticGagne, issue, avancement, commandes,
// pasCoeur, coeurDepart, notions), puis une ligne { resume } : par automate et bras, parties, victoires, tics de victoire,
// parties avec au moins un deplacerCoeur. Aucun verdict.
//
// Usage : node tools/sondes/couloir-a1.mjs [--graines a-b] [--duree t] [--json]   (défaut : graines 1-5, durée 1 500)
import { jouerPartieActe2 } from '../arene-acte2.mjs';
import { lieuCouloir } from '../../tests/aides/couloir-sortie.mjs';

const args = process.argv.slice(2), o = { graines: [1, 5], duree: 1500, json: false };
const usage = () => { console.error('usage : node tools/sondes/couloir-a1.mjs [--graines a-b] [--duree t] [--json]'); process.exit(2); };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--json') o.json = true;
  else if (v === '--graines' && /^\d+(-\d+)?$/.test(args[a + 1] ?? '')) { const [g0, g1] = args[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
  else if (v === '--duree' && /^\d+$/.test(args[a + 1] ?? '')) o.duree = Number(args[++a]);
  else usage();
}

const resume = {};
for (let g = o.graines[0]; g <= o.graines[1]; g++) {
  for (const automate of ['expert', 'novice']) {
    for (const bras of ['prive', 'muni']) {
      const l = jouerPartieActe2({ source: lieuCouloir(), graine: g, automate, fermer: 'deplacerCoeur', bras, duree: o.duree });
      const x = { graine: g, automate, bras, gagne: l.gagne, ticGagne: l.ticGagne, issue: l.issue, avancement: l.avancement, commandes: l.commandes, pasCoeur: l.pasCoeur, coeurDepart: l.coeurDepart, notions: l.notions };
      const r = resume[`${automate}/${bras}`] ??= { parties: 0, victoires: 0, ticsGagne: [], avecDeplacer: 0 };
      r.parties++; if (l.gagne) { r.victoires++; r.ticsGagne.push(l.ticGagne); }
      if ((l.commandes.deplacerCoeur ?? 0) > 0) r.avecDeplacer++;
      console.log(o.json ? JSON.stringify(x) : `graine ${g} ${automate} ${bras} : ${l.gagne ? `gagnée au tic ${l.ticGagne}` : `${l.issue.etat} (avancement ${(l.avancement ?? 0).toFixed(3)})`} ; deplacerCoeur ${l.commandes.deplacerCoeur ?? 0}, pas ${l.pasCoeur}, cœur en ${JSON.stringify(l.coeurDepart)}`);
    }
  }
}
console.log(o.json ? JSON.stringify({ resume }) : `résumé : ${JSON.stringify(resume)}`);
