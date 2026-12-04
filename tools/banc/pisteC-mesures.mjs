// Piste C : les critères mesurés sur l'image (la matière est dessinée par la composition, plus par la piste des agents).
//   node tools/conteneur.mjs tools/banc/pisteC-mesures.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   options de la requête : instants (défaut 180,300,420,577), regler (réglages du pilote en clé=valeur séparées par des virgules)
// Partie de référence (joueur scripté) ; à chaque instant la peau repart de zéro et s'installe 4 s, puis :
//   C1 directions du gradient (__v2.directionsImage) à la phase 0,25 du pouls, à 300, 420 et 577 s ;
//   C3, C4 cellules vivantes sans pixel doré, matière à plus de 1,5 cellule du corps (matière seule), pixels dorés sur le verre
//          (image complète) (__v2.couverture) à la phase 0,25 ;
//   C5 largeur vue des troncs et des capillaires (__v2.hierarchie) aux phases 0, 0,25, 0,5, 0,75, à 300 et 577 s ; tous les
//      capillaires de la mesure de la passe 2, et seulement ceux qui ne sont pas couchés dans le tube d'une veine plus forte ;
//   C6 chapelet le long des 5 plus gros troncs (__v2.chapelet : lissé sur une cellule, carrefours exclus, max/min) aux phases
//      0,75, 0,80, 0,85, à 300, 420 et 577 s ; par tronc [D, cellules, carrefours, part gardée, max/min, 95e/5e centile].
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '180,300,420,577').split(',').map(Number);
  const crit = (q.get('crit') || 'C1,C3,C5,C6').split(',');      // C3 vaut aussi pour C4
  const reg = Object.fromEntries((q.get('regler') || '').split(',').filter(kv => kv.includes('=')).map(kv => [kv.split('=')[0], Number(kv.split('=')[1])]));
  await ev('__v2.recommencer(true)');
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = { info: await ev('__v2.info()'), instants: {} };
  delete out.info.erreurs;
  for (const t of instants) {
    await aller(t, 4);
    const r = { etat: await resume() };
    r.phase = await phase(0.25);
    await ev('__v2.vue()');
    if (crit.includes('C3')) {
    const c1 = await ev('__v2.couverture(true)'), c2 = await ev('__v2.couverture(false)');
    r.C3 = { vivantes: c1.vivantes, videsSeule: c1.vides, partVidesSeule: c1.partVides, videsImage: c2.vides, partVidesImage: c2.partVides, exemples: c1.listeVides.slice(0, 12) };
    r.C4 = { matiere: c1.matiere, hors: c1.hors, partHors: c1.partHors, horsMax: c1.horsMax, verre: c2.verre };
    }
    if (t >= 300 && crit.includes('C1')) r.C1 = await ev('__v2.directionsImage()');
    if ((t === 300 || t === 577) && crit.includes('C5')) {
      r.C5 = [];
      for (const p of [0, 0.25, 0.5, 0.75]) {
        await phase(p);
        const hi = await ev('__v2.hierarchie()'), hs = await ev('__v2.hierarchie(true)');
        r.C5.push({ phase: hi.phase, rapportVue: hi.rapportVue, troncVue: hi.tronc.largeurVue, capillaireVue: hi.capillaire.largeurVue, rapportVu: hi.rapportVu, n: [hi.tronc.n, hi.capillaire.n],
          rapportVueC: hi.rapportVueC, troncVueC: hi.tronc.largeurVueC, capillaireVueC: hi.capillaire.largeurVueC,
          isoles: { rapportVue: hs.rapportVue, rapportVueC: hs.rapportVueC, capillaireVue: hs.capillaire.largeurVue, capillaireVueC: hs.capillaire.largeurVueC, n: hs.capillaire.n } });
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
