// Peau : la hiérarchie tronc / capillaire à quatre phases du pouls, et la matière là où est le corps, rien qu'au corps (2a).
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-hierarchie.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802        (512 × 512 = 262 144 agents)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6" -Largeur 839 -Hauteur 802      (512 × 256 = 131 072 agents)
// Partie de référence (joueur scripté). À 180 s : la matière seulement. À 300 et 577 s : la peau s'installe 4 s, puis à chaque quart
// de battement (phase 0, 0,25, 0,5, 0,75 ; 0,25 est le plus fort de la systole) : __v2.hierarchie (profil en travers de la piste
// des 24 plus grosses veines montrées et de 24 capillaires : pic, largeur à mi-hauteur en unités de monde ; luminance de l'image
// sur leur axe) ; et __v2.matiere (part du tissu sans matière, part de la piste posée hors du corps).
// Essais de réglages : &essais=defaut|rhoFine=0.15,tubeK=1.3 (jeux séparés par |) : à 577 s seulement, chaque jeu 3 s après l'avoir
// posé, aux phases 0,25 et 0,75 ; capture shots/peau-hierarchie-<profil>-<agents>-essai<n>.jpg à la phase 0,25.
// Captures : shots/peau-hierarchie-<profil>-<agents>-577-<phase × 100>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await ev('__v2.recommencer(true)');
  const info = await ev('__v2.info()'), nom = `peau-hierarchie-${info.profil}-${info.agents}`;
  const out = { instants: {} };
  const qe = new URLSearchParams(await a.eval('location.search')).get('essais');
  const phase = async ph => { const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); };
  if (qe) {
    const essais = qe.split('|').map(j => Object.fromEntries(j.split(',').filter(kv => kv.includes('=')).map(kv => [kv.split('=')[0], Number(kv.split('=')[1])])));
    await aller(577, 1);
    out.essais = [];
    for (const [n, e] of essais.entries()) {
      await ev('__v2.defaut()'); await ev(`__v2.regler(${JSON.stringify(e)})`); await ev('__v2.avancer(3)');
      const o = { reglages: e, matiere: await ev('__v2.matiere()'), phases: [] };
      for (const ph of [0.25, 0.75]) { await phase(ph); o.phases.push(await ev('__v2.hierarchie()')); if (ph === 0.25) await ev(`__v2.capture("${nom}-essai${n}")`); }
      out.essais.push(o);
    }
    await ev('__v2.defaut()');
    out.erreurs = await erreurs();
    return out;
  }
  for (const t of [180, 300, 577]) {
    await aller(t, 4);
    const o = out.instants[t] = { etat: await resume(), matiere: await ev('__v2.matiere()') };
    if (t === 180) continue;
    o.phases = [];
    for (const ph of [0, 0.25, 0.5, 0.75]) {
      const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`);
      if (n > 0) await ev(`__v2.avancer(${n} / 60)`);
      o.phases.push(await ev('__v2.hierarchie()'));
      if (t === 577) await ev(`__v2.capture("${nom}-577-${Math.round(ph * 100)}")`);
    }
  }
  out.erreurs = await erreurs();
  return out;
};
