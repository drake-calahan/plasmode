// Piste C : le chapelet en détail (diagnostic). Profils lissés le long des 5 plus gros troncs, et un gros plan de chacun.
//   node tools/conteneur.mjs tools/banc/pisteC-perles.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300&phase=0.8" --largeur 839 --hauteur 802
//   avant : phases à traverser d'abord (pour retrouver l'état de pisteC-mesures, qui passe par C1 et C5 : avant=0.25,0,0.25,0.5,0.75)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), ph = Number(q.get('phase') || 0.8), zoom = Number(q.get('zoom') || 3);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); };
  for (const p of (q.get('avant') || '').split(',').filter(Boolean).map(Number)) await phase(p);
  await phase(ph);
  const ch = await ev('__v2.chapelet(5, true)');
  for (let k = 0; k < ch.troncs.length; k++) { const m = ch.troncs[k].milieu; if (!m) continue; await ev(`__v2.vue(${m[0]}, ${m[1]}, ${zoom})`); await ev(`__v2.capture("pisteC-perles-${t}-${k}")`); await ev('__v2.seule(true)'); await ev(`__v2.capture("pisteC-perles-${t}-${k}-seule")`); await ev('__v2.seule(false)'); }
  await ev('__v2.vue()');
  return { t, ch, erreurs: await erreurs() };
};
