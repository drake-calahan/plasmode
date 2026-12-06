// Réglage de la peau contre les critères chiffrés, en un battement par jeu de réglages : partie de référence (joueur scripté)
// jusqu'à chaque instant ; pour chaque jeu de réglages (les réglages par défaut sont rétablis entre deux jeux, et la partie
// rejouée depuis le début : chaque jeu voit le même corps), la peau s'installe 4 s, puis, sur le battement qui suit :
//   C5 largeur vue tronc / capillaire (__v2.hierarchie, tous les capillaires et les isolés) aux phases 0, 0,25, 0,5, 0,75 ;
//   C6 chapelet le long des 5 plus gros troncs (__v2.chapelet) aux phases 0,75, 0,8, 0,85 ;
//   C3 cellules vivantes sans pixel doré (__v2.couverture, matière seule) au creux du pouls (phase 0,8).
//   node tools/conteneur.mjs tools/banc/peau-reglage.mjs --page v2.html --requete "mute&touch&dpr=2.6&instants=300,577&essais=litTissu=0.5;litTissu=0.4" --largeur 839 --hauteur 802
//   essais : jeux séparés par « ; », chacun en clé=valeur séparées par des virgules (clé pointée : tisse.aligne=0.2) ; un jeu
//   vide : les réglages par défaut. capture : 1 pour une vue entière par jeu (shots/<nom><jeu>-<t>.jpg). vue=seule : C5 mesuré sur
//   la matière seule (sans halo) au lieu de l'image affichée
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '300,577').split(',').map(Number), nom = q.get('nom') || 'reglage';
  const essais = (q.get('essais') || '').split(';');
  const lire = s => { const o = {}; for (const kv of s.split(',').filter(x => x.includes('='))) { const [k, v] = kv.split('='), [a1, b1] = k.split('.'); if (b1) (o[a1] = o[a1] || {})[b1] = Number(v); else o[a1] = Number(v); } return o; };
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = {};
  for (const t of instants) {
    out[t] = { essais: [] };
    for (let e = 0; e < essais.length; e++) {
      // chaque jeu repart du début : la logique rejoue la même partie, chaque jeu voit le même corps
      await ev('__v2.recommencer(true)');
      await ev('__v2.defaut()');
      const reg = lire(essais[e]);
      if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
      await aller(t, 4);
      if (!out[t].etat) out[t].etat = await resume();
      await ev('__v2.vue()');
      const r = { essai: essais[e] || 'defaut', C5: [], C6: [] };
      for (const p of [0, 0.25, 0.5, 0.75]) {
        await phase(p);
        const sl = q.get('vue') === 'seule';
        const hi = await ev(`__v2.hierarchie(false, ${sl})`), hs = await ev(`__v2.hierarchie(true, ${sl})`);
        r.C5.push([hi.phase, hi.rapportVue, hi.rapportVueC, hs.rapportVue, hs.rapportVueC, hi.tronc.largeurVue, hi.capillaire.largeurVue, hs.capillaire.largeurVue, hs.capillaire.n]);
        if (p === 0.25 && q.get('capture') === '1') await ev(`__v2.capture("${nom}${e}-${t}")`);
      }
      for (const p of [0.75, 0.8, 0.85]) {
        await phase(p);
        const ch = await ev('__v2.chapelet(5)');
        r.C6.push([ch.phase, ch.pire, ch.troncs.map(x => x.rapport)]);
        if (p === 0.8) { const c = await ev('__v2.couverture(true)'); r.C3creux = [c.vivantes, c.vides, c.partVides, c.hors]; }
      }
      r.C5min = { tous: Math.min(...r.C5.map(x => x[1])), tousC: Math.min(...r.C5.map(x => x[2])), isoles: Math.min(...r.C5.map(x => x[3])), isolesC: Math.min(...r.C5.map(x => x[4])) };
      r.C6pire = Math.max(...r.C6.map(x => x[1] || 0));
      out[t].essais.push(r);
    }
  }
  out.erreurs = await erreurs();
  return out;
};
