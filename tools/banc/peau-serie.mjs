// Série de réglages de la peau : la partie de référence (joueur scripté) va à la seconde tt, puis, pour chaque réglage de la série,
// les réglages par défaut du pilote plus ce réglage, la peau s'installe `pose` secondes (puis, si `phase` est donnée, va jusqu'à
// cette phase du battement), et l'on mesure : les trous de la dentelle (la mesure de peau-dentelle.mjs, par classe), la couverture
// (C3 : cellules vivantes sans pixel doré ; C4 : matière à plus de 1,5 cellule du corps), la hiérarchie (C5 : rapport des largeurs
// vues, tronc sur capillaire) et, à une phase de creux, l'uniformité le long des troncs (C6). Captures : shots/serie-<nom>.jpg, la
// boîte entière ; -trous.jpg, matière et trous ; -tronc.jpg et -grain.jpg, deux gros plans (× 3).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-serie.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&toile=823x707&serie=a~densite=0.3;b~densite=0.2,agent.capteur=3" -Largeur 839 -Hauteur 802
// La série : des réglages séparés par « ; », chacun « nom~clé=valeur,clé=valeur » (clé pointée pour un réglage imbriqué :
// agent.capteur, masque.tronc ; un nom seul : les réglages par défaut). Options : tt (300), pose (3), phase, zoom (1), mesures
// (« trous,c3,c5,c6 » : celles à faire ; c6d : en plus, le profil lissé du pire tronc et un gros plan sur son milieu).
import { outils } from './peau-outils.mjs';
import { ANALYSE, IMAGE, mesurerV2 } from './peau-dentelle.mjs';

export function lireSerie(texte) {
  return (texte || 'defaut').split(';').filter(Boolean).map(item => {
    const [nom, reste] = item.includes('~') ? item.split('~') : [item, ''];
    const reglages = {};
    for (const kv of (reste || '').split(',').filter(x => x.includes('='))) {
      const [k, v] = kv.split('='), n = Number(v), val = isFinite(n) ? n : v;
      const ch = k.split('.');
      let o = reglages; for (let i = 0; i < ch.length - 1; i++) o = o[ch[i]] = o[ch[i]] || {};
      o[ch[ch.length - 1]] = val;
    }
    return { nom, reglages };
  });
}

export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await a.eval(ANALYSE); await a.eval(IMAGE);
  const q = new URLSearchParams(await a.eval('location.search'));
  const serie = lireSerie(q.get('serie')), tt = Number(q.get('tt') || 300), pose = Number(q.get('pose') || 3);
  const phase = q.has('phase') ? Number(q.get('phase')) : null, zoom = Number(q.get('zoom') ?? 1);
  const faire = new Set((q.get('mesures') || 'trous,c3,c5').split(','));
  await ev('__v2.recommencer(true)');
  await aller(tt, 1);
  const out = { tt, info: await ev('(({ profil, agents, toile, piste, finesse }) => ({ profil, agents, toile, piste, finesse }))(__v2.info())'), resultats: [] };
  for (const e of serie) {
    await ev('__v2.defaut()');
    if (Object.keys(e.reglages).length) await ev(`__v2.regler(${JSON.stringify(e.reglages)})`);
    await ev(`__v2.avancer(${pose})`);
    if (phase !== null) { const n = await ev(`Math.round((((${phase} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); }
    await ev('__v2.vue()');
    const nom = `serie-${e.nom}`, r = { nom: e.nom, reglages: e.reglages };
    if (faire.has('trous')) {
      const m = await mesurerV2(a, ev, nom);
      Object.assign(r, { tic: m.tic, phase: m.phase, total: m.total, tissu: m.tissu, troncs: m.troncs, veines: m.veines });
    } else { await ev(`__v2.capture("${nom}")`); r.tic = await ev('__v2.monde.tick'); r.phase = await ev('+__v2.peau.phase.toFixed(3)'); }
    if (faire.has('c3')) {
      // C3, le tissu (cellules vivantes que ne traverse aucune veine montrée) et les veines comptés à part
      const c = await ev('__v2.couverture(true)'), nt = await ev('(() => { const p = __v2.peau; let n = 0; for (let i = 0; i < p.vivant.length; i++) if (p.vivant[i] && p.corps[4 * i + 1] === 0) n++; return n; })()');
      const vt = c.listeVides.filter(v => v[3] === 0).length;
      r.c3 = { vides: c.vides, partVides: c.partVides, tissu: nt, videsTissu: vt, partTissu: +(1 - vt / Math.max(1, nt)).toFixed(4), veines: c.vivantes - nt, videsVeines: c.vides - vt, partVeines: +(1 - (c.vides - vt) / Math.max(1, c.vivantes - nt)).toFixed(4), partHors: c.partHors, horsMax: c.horsMax };
    }
    if (faire.has('c5')) { const h = await ev('__v2.hierarchie(false)'); r.c5 = { rapportVue: h.rapportVue, tronc: h.tronc.largeurVue, capillaire: h.capillaire.largeurVue, n: h.capillaire.n }; }
    if (faire.has('c6')) {
      const c = await ev('__v2.chapelet(5, true)'), vus = c.troncs.filter(t => t.rapport !== null);
      r.c6 = { pire: c.pire, troncs: c.troncs.map(t => t.rapport) };
      if (faire.has('c6d') && vus.length) {
        // le pire tronc : son profil lissé (un point sur quatre) et un gros plan sur son milieu (shots/serie-<nom>-c6.jpg)
        const t = vus.reduce((u, v) => v.rapport > u.rapport ? v : u);
        r.c6.detail = { cellules: t.cellules, carrefours: t.carrefours, px: t.px, moyenne: t.moyenne, lisse: t.lisse.filter((_, k) => k % 4 === 0) };
        await ev(`__v2.vue(${t.milieu[0]}, ${t.milieu[1]}, 3)`); await ev(`__v2.capture("${nom}-c6")`); await ev('__v2.vue()');
      }
    }
    r.agents = await ev('(({ estimes, actives, k }) => ({ estimes, actives, k }))(__v2.info())');
    if (zoom) {
      const p = await ev('__v2.reperes()');
      await ev(`__v2.vue(${p.tronc[0]}, ${p.tronc[1]}, 3)`); await ev(`__v2.capture("${nom}-tronc")`);
      await ev(`__v2.vue(${p.grain[0]}, ${p.grain[1]}, 3)`); await ev(`__v2.capture("${nom}-grain")`);
      await ev('__v2.vue()');
    }
    out.resultats.push(r);
  }
  out.erreurs = await erreurs();
  return out;
};
