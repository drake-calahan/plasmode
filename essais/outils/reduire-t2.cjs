// Les lignes de tools/verif-lampe.mjs réduites aux champs du verdict (verdictLampe) et des mesures de la tâche T2 :
// les interventions de la lampe perdent leurs cellules (leur nombre reste), J2-15 garde son coût et ses termes.
const L = require('fs').readFileSync(0, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
for (const l of L) {
  const j = l.j215;
  console.log(JSON.stringify({
    lieu: l.lieu, variante: l.variante, graine: l.graine, donnees: l.donnees, tics: l.tics, issue: l.issue, ticGagne: l.ticGagne,
    avancement: l.avancement, score: l.score, biomasse: l.biomasse, cellulesFin: l.cellulesFin, curiositeFin: l.curiositeFin,
    f6: l.f6, ticEtape4: l.ticEtape4, lampe: { annonces: l.lampe.annonces, interventions: l.lampe.interventions.length },
    j215: j ? { tEffet: j.tEffet, fenetre: j.fenetre, surcout: j.surcout, revenuPerdu: j.revenuPerdu, revenuSans: j.revenuSans, cout: j.cout } : null,
    exploratrices: l.exploratrices, empreinteFin: l.empreinteFin, matiere: l.matiere, temps: l.secondes,
  }));
}
