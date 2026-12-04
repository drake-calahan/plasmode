// Piste C : un front qui pousse s'allume (C7). On suit les cellules nées pendant une demi-seconde, au moment où le corps pousse
// le plus vite (t = 331 s), et l'on compare la luminance moyenne des pixels qui les montrent (matière seule) à une référence fixe :
// la même mesure sur un tissu mûr (biomasse > 0,5, sans veine ni grain, né plus de 10 s avant), prise une fois au départ.
//   node tools/conteneur.mjs tools/banc/pisteC-front.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   autre départ : &debut=358
// Captures : shots/pisteC-front-<âge en centièmes de seconde>.jpg, gros plan ×4 sur le front (âges moyens 0,25 à 1,5 s)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const debut = Number(q.get('debut') || 331);
  await ev('__v2.recommencer(true)');
  await aller(debut - 5, 5);
  const out = { etat: await resume() };
  const tic0 = await ev('__v2.monde.tick');
  const murs = await ev(`(() => { const M = __v2.monde, P = __v2.peau, l = []; for (let a = 0; a < M.n && l.length < 60; a += 2) { const i = M.list[a]; if (P.mAff[i] > 0.5 && P.dentelle[4 * i + 1] === 0 && P.corps[4 * i + 3] === 0 && P.ne[i] < ${tic0} - 100) l.push(i); } return l; })()`);
  out.murs = murs.length;
  out.reference = await ev(`__v2.lumiereCellules(${JSON.stringify(murs)})`);
  await ev('__v2.avancer(0.5)');
  const nees = await ev(`__v2.neesDepuis(${tic0})`);
  out.nees = nees.length;
  // centre du front (affiché) : le barycentre des cellules nées
  const c = await ev(`(() => { let x = 0, y = 0; for (const i of ${JSON.stringify(nees)}) { const p = __v2.reel((i % __v2.monde.W + 0.5) * 8, (Math.floor(i / __v2.monde.W) + 0.5) * 8); x += p[0]; y += p[1]; } return [x / ${Math.max(1, nees.length)}, y / ${Math.max(1, nees.length)}]; })()`);
  out.serie = [];
  let age = 0.25;                                  // âge moyen des cellules suivies (nées de 0 à 0,5 s avant)
  for (const cible of [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0]) {
    if (cible > age) { await ev(`__v2.avancer(${cible - age})`); age = cible; }
    const l = await ev(`__v2.lumiereCellules(${JSON.stringify(nees)})`);
    out.serie.push({ age, lum: l, rapport: +(l / Math.max(1e-4, out.reference)).toFixed(3) });
    if (cible <= 1.5) { await ev(`__v2.vue(${c[0]}, ${c[1]}, 4)`); await ev(`__v2.capture("pisteC-front-${Math.round(cible * 100)}")`); await ev('__v2.vue()'); }
  }
  out.allume80 = (out.serie.find(e => e.rapport >= 0.8) || { age: null }).age;
  out.erreurs = await erreurs();
  return out;
};
