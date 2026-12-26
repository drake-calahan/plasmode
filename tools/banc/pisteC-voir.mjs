// Piste C : regard rapide sur la peau (réglages, essais). Partie de référence (joueur scripté), la peau s'installe, puis la
// boîte entière et des gros plans à la phase voulue du pouls.
//   node tools/conteneur.mjs tools/banc/pisteC-voir.mjs --page v2.html --requete "mute&touch&dpr=2.6&instants=300,577&zooms=tronc,grain" --largeur 839 --hauteur 802
//   options de la requête : instants (s), zooms (tronc, grain, front, cordon), zoom (×, défaut 4), phase (défaut 0,25), pose (s, défaut 2),
//   regler (réglages du pilote en clé=valeur séparées par des virgules), nom (préfixe des captures, défaut pisteC),
//   seule (la matière seule sur fond noir : sans gélose, halo, grains, cible ni verre)
// Captures : shots/<nom>-<profil>-<agents>-<t>.jpg et -<t>-<zoom>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '300').split(',').map(Number);
  const zooms = (q.get('zooms') || '').split(',').filter(Boolean);
  const zoom = Number(q.get('zoom') || 4), ph = Number(q.get('phase') || 0.25), pose = Number(q.get('pose') || 2);
  const prefixe = q.get('nom') || 'pisteC';
  const reg = Object.fromEntries((q.get('regler') || '').split(',').filter(kv => kv.includes('=')).map(kv => [kv.split('=')[0], Number(kv.split('=')[1])]));
  await ev('__v2.recommencer(true)');
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const info = await ev('__v2.info()');
  const nom = `${prefixe}-${info.profil}-${info.agents}`;
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); };
  const out = { toile: info.toile, instants: {} };
  for (const t of instants) {
    await aller(t, pose);
    await phase(ph);
    await ev('__v2.vue()');
    if (q.has('seule')) await ev('__v2.seule(true)');
    await ev(`__v2.capture("${nom}-${t}")`);
    out.instants[t] = { ...(await resume()), phase: await ev('+__v2.peau.phase.toFixed(3)'), plafond: await ev('(({ actives, demande, echelle }) => ({ actives, demande, echelle }))(__v2.info())') };
    if (!zooms.length) { if (q.has('seule')) await ev('__v2.seule(false)'); continue; }
    const r = await ev('__v2.reperes()');
    for (const z of zooms) { const p = r[z]; if (!p) continue; await ev(`__v2.vue(${p[0]}, ${p[1]}, ${zoom})`); await ev(`__v2.capture("${nom}-${t}-${z}")`); }
    await ev('__v2.vue()');
    if (q.has('seule')) await ev('__v2.seule(false)');
  }
  out.erreurs = await erreurs();
  return out;
};
