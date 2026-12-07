// Piste C : un front qui pousse s'allume (C7). On suit les cellules nées pendant une demi-seconde, au moment où le corps pousse
// le plus vite (t = 331 s), et l'on compare la luminance moyenne des pixels qui les montrent (matière seule) à une référence fixe :
// la même mesure sur un tissu mûr (biomasse > 0,5, sans veine ni grain, né plus de 10 s avant), prise une fois au départ.
//   node tools/conteneur.mjs tools/banc/pisteC-front.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   autre départ : &debut=358 ; réglages du pilote : &regler=sursaut=1.2 (clé=valeur séparées par des virgules)
// Captures : shots/pisteC-front-<âge en centièmes de seconde>.jpg, gros plan ×4 sur le front (âges moyens 0,25 à 1,5 s)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const debut = Number(q.get('debut') || 331);
  const reg = {};
  for (const kv of (q.get('regler') || '').split(',').filter(x => x.includes('='))) { const [k, v] = kv.split('='); reg[k] = Number(v); }
  await ev('__v2.recommencer(true)');
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  await aller(debut - 5, 5);
  const out = { etat: await resume(), regler: reg };
  const tic0 = await ev('__v2.monde.tick');
  const murs = await ev(`(() => { const M = __v2.monde, P = __v2.peau, l = []; for (let a = 0; a < M.n && l.length < 60; a += 2) { const i = M.list[a]; if (P.mAff[i] > 0.5 && P.dentelle[4 * i + 1] === 0 && P.corps[4 * i + 3] === 0 && P.ne[i] < ${tic0} - 100) l.push(i); } return l; })()`);
  out.murs = murs.length;
  out.reference = await ev(`__v2.lumiereCellules(${JSON.stringify(murs)})`);
  await ev('__v2.avancer(0.5)');
  const nees = await ev(`__v2.neesDepuis(${tic0})`);
  out.nees = nees.length;
  // centre du gros plan (affiché) : la pointe la plus fournie (la cellule née qui a le plus de sœurs à moins de 4 cellules, et le
  // barycentre de ce groupe) ; le barycentre de toutes tomberait dans le vide entre deux pointes
  const c = await ev(`(() => { const W = __v2.monde.W, l = ${JSON.stringify(nees)}, xy = i => [i % W, Math.floor(i / W)];
    let best = l[0], bn = -1; for (const i of l) { const [x, y] = xy(i); const n = l.filter(j => { const [u, v] = xy(j); return Math.max(Math.abs(u - x), Math.abs(v - y)) <= 4; }).length; if (n > bn) { bn = n; best = i; } }
    const [bx, by] = xy(best), g = l.filter(j => { const [u, v] = xy(j); return Math.max(Math.abs(u - bx), Math.abs(v - by)) <= 4; });
    let x = 0, y = 0; for (const i of g) { const p = __v2.reel((i % W + 0.5) * 8, (Math.floor(i / W) + 0.5) * 8); x += p[0]; y += p[1]; } return [x / g.length, y / g.length, g.length]; })()`);
  out.groupe = c[2];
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
