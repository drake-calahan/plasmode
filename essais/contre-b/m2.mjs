// m2 de contre-s1-2a2.md : un ordre donné à un cœur affamé, trésor vide, à Premier contact ; les cellules données au tic 321. usage : node m2.mjs <dépôt> <sortie>
import { appendFileSync } from 'node:fs';
const [, , R, sortie] = process.argv, P$ = await import(`${R}/src/jeu/partie.js`), { lireLieu } = await import(`${R}/tests/aides/s1.mjs`);
const CIBLES = [null, [26, 56], [26, 54], [26, 60], [26, 60], [26, 54]];
for (let g = 1; g <= 5; g++) {
  const l = { graine: g };
  for (const ordre of [false, true]) {
    const P = P$.creerPartie(lireLieu('contact'), { graine: g }), M = P$.mondeDe(P), org = M.organismes[1]; let pas = 0;
    for (const [x, y] of [[48, 61], [70, 75], [64, 42]]) P$.soumettreJoueur(P, { type: 'appeler', x, y, typeAppel: 'etendue' });
    for (let t = 1; t <= 3000; t++) {
      if (ordre && M.tic === 321) { const [x, y] = CIBLES[g]; l.auCorps = M.proprio[y * M.L + x] === 1; l.tresor = +org.etat.coeurs[0].tresor[0].toFixed(2); P$.soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x, y }); }
      P$.avancerPartie(P, 1);
      for (const e of P$.evenements(P)) { if (e.type === 'coeurDeplace' && e.org === 1) pas++; if (e.type === 'refus' && e.org === 1 && M.tic > 320 && M.tic < 325) l.refus = e.raison; }
    }
    l[ordre ? 'avec' : 'sans'] = pas; l[ordre ? 'faimAvec' : 'faimSans'] = org.etat.coeurs[0]?.faim ?? null;
  }
  appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l));
}
