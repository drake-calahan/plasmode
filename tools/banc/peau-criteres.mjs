// Peau, passe 4 : les critères mesurés sur l'image, à la définition donnée (partie de référence ; à chaque instant la peau repart
// de zéro sur le corps tel qu'il est et s'installe 4 s).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-criteres.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&instants=300&crit=C3,C5" -Largeur 839 -Hauteur 802
//   (au conteneur : node tools/conteneur.mjs tools/banc/peau-criteres.mjs --page v2.html --requete "…" --largeur 839 --hauteur 802)
// Options : instants (défaut 180,300,420,577), crit (défaut C1,C3,C5,C6 ; C3 vaut aussi pour C4), phasesC3 (défaut 0.25,0.8).
//   C1 directions du gradient de luminance de la matière seule (__v2.directionsImage) à la phase 0,25, à 300 s et après ;
//   C3 (redéfini le 6 décembre) une cellule vivante porte de la matière si un pixel doré la montre ou si elle est dans un trou de
//      la dentelle d'au plus 6 cellules (__v2.couverture) ; tissu et veines à part ; distance de chaque cellule vivante au pixel doré
//      le plus proche ; sur la matière seule et sur l'image entière (et sur l'image entière hors grains et cible, qui changent la
//      teinte que lit le test de l'or), aux phases phasesC3 ; et la part des agents hors du corps ;
//   C4 matière (luminance > 0,06, matière seule) à plus de 1,5 cellule du carré de toute cellule vivante ; pixels dorés sur le verre ;
//   C5 largeur vue des troncs et des capillaires (__v2.hierarchie(false) : tous les capillaires), phases 0, 0,25, 0,5, 0,75, à 300 et
//      577 s ; pour mémoire, les capillaires isolés (hierarchie(true)) ;
//   C6 (redéfini) chapelet le long des 5 plus gros troncs (__v2.chapelet : lissage sur la largeur affichée du tronc, au moins 2
//      cellules ; et la périodicité du profil brut) aux phases 0,75, 0,80, 0,85, à 300 s et après.
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '180,300,420,577').split(',').map(Number);
  const crit = (q.get('crit') || 'C1,C3,C5,C6').split(',');
  const phasesC3 = (q.get('phasesC3') || '0.25,0.8').split(',').map(Number);
  await ev('__v2.recommencer(true)');
  // &regler=tonGenou=0.6,tonPente=0.5 : réglages du pilote (clé=valeur séparées par des virgules), pour un essai (lot P du J2)
  const reg = {};
  for (const kv of (q.get('regler') || '').split(',').filter(x => x.includes('='))) {   // clés pointées : onde.eclat=1
    const [k, v] = kv.split('='), ch = k.split('.'); let o = reg;
    for (const c of ch.slice(0, -1)) o = o[c] = o[c] || {};
    o[ch[ch.length - 1]] = v.includes(":") ? v.split(":").map(Number) : Number(v);   // tonVeine=0.2:0.7 : une liste
  }
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const tissu = () => ev('(() => { const p = __v2.peau; let n = 0; for (let i = 0; i < p.vivant.length; i++) if (p.vivant[i] && p.corps[4 * i + 1] === 0) n++; return n; })()');
  const out = { info: await ev('(({ profil, agents, toile, piste, finesse }) => ({ profil, agents, toile, piste, finesse }))(__v2.info())'), instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    const r = { etat: await resume() };
    if (crit.includes('C3')) {
      r.C3 = [];
      for (const p of phasesC3) {
        const ph = await phase(p), c1 = await ev('__v2.couverture(true)'), c2 = await ev('__v2.couverture(false)'), ag = await ev('__v2.compter()');
        const res = c => ({ vides: c.vides, nonPortees: c.nonPortees, tissu: c.nonPorteesTissu, veines: c.nonPorteesVeines, partTissu: c.partTissu, partVeines: c.partVeines,
          partTissuHg: c.partTissuHg, partVeinesHg: c.partVeinesHg, distMax: c.distMax, loin: c.loin, loinTissu: c.loinTissu });
        r.C3.push({ phase: ph, vivantes: c1.vivantes, tissu: c1.tissu, veines: c1.veines, seule: res(c1), image: res(c2),
          exemples: c2.listeVides.slice(0, 8), exemplesSeule: c1.listeVides.slice(0, 8), loinExemples: c2.listeLoin.slice(0, 8),
          agents: { vivants: ag.vivants, horsCorps: ag.horsCorps, partHorsCorps: +(ag.horsCorps / Math.max(1, ag.vivants)).toFixed(4) },
          C4: { matiere: c1.matiere, hors: c1.hors, partHors: c1.partHors, horsMax: c1.horsMax, verre: c2.verre } });
      }
    }
    if (t >= 300 && crit.includes('C1')) { r.phaseC1 = await phase(0.25); r.C1 = await ev('__v2.directionsImage()'); }
    if ((t === 300 || t === 577) && crit.includes('C5')) {
      r.C5 = [];
      for (const p of [0, 0.25, 0.5, 0.75]) {
        await phase(p);
        const hi = await ev('__v2.hierarchie(false)'), hs = await ev('__v2.hierarchie(true)');
        r.C5.push({ phase: hi.phase, rapportVue: hi.rapportVue, troncVue: hi.tronc.largeurVue, capillaireVue: hi.capillaire.largeurVue, n: [hi.tronc.n, hi.capillaire.n],
          isoles: { rapportVue: hs.rapportVue, capillaireVue: hs.capillaire.largeurVue, n: hs.capillaire.n } });
      }
    }
    if (t >= 300 && crit.includes('C6')) {
      r.C6 = [];
      for (const p of [0.75, 0.8, 0.85]) { await phase(p); const ch = await ev('__v2.chapelet(5)'); r.C6.push({ phase: ch.phase, pire: ch.pire, periodiqueMax: ch.periodiqueMax, troncs: ch.troncs.map(e => [e.D, e.cellules, e.carrefours, e.largeur, e.part, e.rapport, e.rapport95, e.periodique, e.periode]) }); }
    }
    out.instants[t] = r;
  }
  out.erreurs = await erreurs();
  if (q.has('court')) {
    // résumé : le pire de chaque critère à chaque instant (C3 : image entière et matière seule ; agents hors du corps : le plus fort)
    const r = { info: out.info, erreurs: out.erreurs, instants: {} };
    for (const [t, v] of Object.entries(out.instants)) {
      const e = {};
      if (v.C3) { const mn = (k, c) => Math.min(...v.C3.map(x => x[k][c])), mx = (k, c) => Math.max(...v.C3.map(x => x[k][c]));
        e.C3 = { n: [Math.min(...v.C3.map(x => x.tissu)), Math.min(...v.C3.map(x => x.veines))],
          image: [mn('image', 'partTissu'), mn('image', 'partVeines'), mx('image', 'distMax')], imageHg: [mn('image', 'partTissuHg'), mn('image', 'partVeinesHg')],
          seule: [mn('seule', 'partTissu'), mn('seule', 'partVeines'), mx('seule', 'distMax')],
          horsCorps: Math.max(...v.C3.map(x => x.agents.partHorsCorps)), C4: [Math.max(...v.C3.map(x => x.C4.partHors)), Math.max(...v.C3.map(x => x.C4.verre))],
          vides: v.C3.map(x => [x.phase, x.image.tissu, x.image.veines, x.seule.tissu, x.seule.veines]),
          seuleEx: v.C3.flatMap(x => x.exemplesSeule.map(c => [x.phase, ...c])).slice(0, 6) }; }
      if (v.C1) e.C1 = v.C1.image.alignes;
      if (v.C5) e.C5 = v.C5.map(x => x.rapportVue);
      if (v.C6) e.C6 = v.C6.map(x => [x.phase, x.pire, x.periodiqueMax, x.troncs.filter(u => u[5] !== null).length]);
      r.instants[t] = e;
    }
    return r;
  }
  return out;
};
