// Peau, passe 4 : les critères mesurés sur l'image, à la définition donnée (partie de référence ; à chaque instant la peau repart
// de zéro sur le corps tel qu'il est et s'installe 4 s).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-criteres.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&instants=300&crit=C3,C5" -Largeur 839 -Hauteur 802
//   (au conteneur : node tools/conteneur.mjs tools/banc/peau-criteres.mjs --page v2.html --requete "…" --largeur 839 --hauteur 802)
// Options : instants (défaut 180,300,420,577), crit (défaut C1,C3,C5,C6 ; C3 vaut aussi pour C4), phasesC3 (défaut 0.25,0.8).
//   C1 directions du gradient de luminance de la matière seule (__v2.directionsImage) à la phase 0,25, à 300 s et après ;
//   C3 cellules vivantes sans aucun pixel doré, le tissu (aucune veine montrée ne le traverse) et les veines comptés à part, sur la
//      matière seule et sur l'image entière, aux phases phasesC3 (0,8 : le creux du pouls) ;
//   C4 matière (luminance > 0,06, matière seule) à plus de 1,5 cellule du carré de toute cellule vivante ; pixels dorés sur le verre ;
//   C5 largeur vue des troncs et des capillaires (__v2.hierarchie(false) : tous les capillaires), phases 0, 0,25, 0,5, 0,75, à 300 et
//      577 s ; pour mémoire, les capillaires isolés (hierarchie(true)) ;
//   C6 chapelet le long des 5 plus gros troncs (__v2.chapelet) aux phases 0,75, 0,80, 0,85, à 300 s et après.
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '180,300,420,577').split(',').map(Number);
  const crit = (q.get('crit') || 'C1,C3,C5,C6').split(',');
  const phasesC3 = (q.get('phasesC3') || '0.25,0.8').split(',').map(Number);
  await ev('__v2.recommencer(true)');
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const tissu = () => ev('(() => { const p = __v2.peau; let n = 0; for (let i = 0; i < p.vivant.length; i++) if (p.vivant[i] && p.corps[4 * i + 1] === 0) n++; return n; })()');
  const out = { info: await ev('(({ profil, agents, toile, piste, finesse }) => ({ profil, agents, toile, piste, finesse }))(__v2.info())'), instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    const r = { etat: await resume() };
    if (crit.includes('C3')) {
      r.C3 = [];
      for (const p of phasesC3) {
        const ph = await phase(p), nt = await tissu(), c1 = await ev('__v2.couverture(true)'), c2 = await ev('__v2.couverture(false)');
        const parClasse = c => { const vt = c.listeVides.filter(v => v[3] === 0).length; return { vides: c.vides, tissu: vt, veines: c.vides - vt }; };
        const s = parClasse(c1), im = parClasse(c2);
        r.C3.push({ phase: ph, vivantes: c1.vivantes, tissu: nt, veines: c1.vivantes - nt,
          seule: { ...s, partTissu: +(1 - s.tissu / Math.max(1, nt)).toFixed(4), partVeines: +(1 - s.veines / Math.max(1, c1.vivantes - nt)).toFixed(4) },
          image: { ...im, partTissu: +(1 - im.tissu / Math.max(1, nt)).toFixed(4), partVeines: +(1 - im.veines / Math.max(1, c1.vivantes - nt)).toFixed(4) },
          exemples: c1.listeVides.slice(0, 8),
          // les cellules sans or sur l'image entière : x, y, biomasse affichée, sommet (0 : tissu), distance au grain le plus proche
          // (cellules), âge (tics logiques depuis la naissance ; 10 tics = 1 s ; au-delà de 100 000 : née avant que la peau reparte),
          // satisfaction de la logique (sous 0,12 l'affichage la montre affamée, grise comme la v1)
          exemplesImage: await ev(`(() => { const g = __v2.scenario.grains, M = __v2.monde, P = __v2.peau; return ${JSON.stringify(c2.listeVides.slice(0, 8))}.map(([x, y, m, s]) => { const i = y * M.W + x; return [x, y, m, s, +Math.min(...g.map(([gx, gy]) => Math.hypot(x - gx, y - gy))).toFixed(1), M.tick - P.ne[i], M.sat ? +M.sat[i].toFixed(3) : null]; }); })()`),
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
      for (const p of [0.75, 0.8, 0.85]) { await phase(p); const ch = await ev('__v2.chapelet(5)'); r.C6.push({ phase: ch.phase, pire: ch.pire, troncs: ch.troncs.map(e => [e.D, e.cellules, e.carrefours, e.part, e.rapport, e.rapport95]) }); }
    }
    out.instants[t] = r;
  }
  out.erreurs = await erreurs();
  return out;
};
