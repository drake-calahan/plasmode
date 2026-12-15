// Lot P du J2 (§ 7.8, tâches 3 et 4) : la peau par souche et le budget du pilote, sur une partie du jeu habillée par la page
// d'essai (v2.html?partie=…, src/v2/partie-peau.js).
//   peau par souche (J2-61 b, C11 du J2) : ce que le pilote lit de chaque organisme (propriétaire, souche, période, phase du
//     champ 23) et ce qu'il en écrit (systoles, souches, stries), à trois instants ; une capture de la toile entière à chacun ;
//   budget du pilote (J2-63 b) : la part du pilote par tic (peau.tic, CPU), moyennée sur &duree= secondes de jeu (défaut 20),
//     sur la partie telle qu'elle tourne ; msPas (un pas de peau, carte graphique comprise) est donné à côté.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-souches.mjs -Page v2.html -Requete "partie=contact&mute&touch&dpr=2.6&toile=823x707" -Largeur 839 -Hauteur 802
//   … -Requete "partie=disque&cellules=2000&mute&touch&dpr=2.6&toile=823x707"   &instants=5,20,40   &nom=contact
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '5,20,40').split(',').map(Number);
  const duree = Number(q.get('duree') || 20), nom = q.get('nom') || q.get('partie') || 'essai';
  await ev('__v2.recommencer(false)');
  const out = { partie: q.get('partie'), etat: null, instants: {}, budget: null };
  for (const t of instants) {
    await aller(t, 3);
    out.instants[t] = await ev(`(() => { const M = __v2.monde, P = __v2.peau.P, r = x => Array.from(x, v => +v.toFixed(4));
      const vivants = [0, 0, 0, 0, 0]; for (let a = 0; a < M.n; a++) vivants[M.alive[M.list[a]]]++;
      return { tic: M.tick, vivants, souche: Array.from(M.souche || []), periode: Array.from(M.periode || []), phase: Array.from(M.phase || []),
        systoles: r(P.systoles), battements: r(P.battements), souches: r(P.souches), stries: r(P.stries), strie: r(P.strie) }; })()`);
    await ev(`__v2.capture("p-souches-${nom}-${t}")`);
  }
  out.etat = await resume();
  // budget : la partie tourne (logique et pilote à chaque tic), le compteur repart de zéro
  await ev('__v2.mesurer(1)');
  await ev(`__v2.avancer(${duree})`);
  out.budget = await ev('__v2.mesurer(60)');
  out.erreurs = await erreurs();
  return out;
};
