// Peau, passe 5 : essais de réglages sur un même corps (le corps logique figé), mesurés par la mesure de dentelle du second
// contradicteur (tools/banc/dentelle-moi.mjs, __moi) et son détail par classe (tools/banc/dentelle-classes.mjs, parClasses),
// sur l'image finale saisie dans la page (sans perte), la carte des classes propagée à 1,5 cellule (la règle du verdict).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-essais.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&toile=823x707&liste=a&t=577&phase=0.25" -Largeur 839 -Hauteur 802
//   liste : le nom d'une liste de tools/banc/peau-essais.json (chaque essai : { nom, r } ; r passe à __v2.regler après __v2.defaut()) ;
//   t : la seconde de jeu ; phase : la phase du pouls de la mesure ; pose : secondes de peau avant la mesure (défaut 5)
// Chaque essai rend aussi C5 (hierarchie), C3 (couverture : tissu et veines, matière seule ; puis image entière hors grains et cible),
// C4 (part de matière hors du corps, pixels dorés sur le verre) et la part des agents hors des cellules vivantes.
// Captures : shots/essai-<liste>-<nom>.jpg
import { readFileSync } from 'node:fs';
import { outils } from './peau-outils.mjs';
import { parClasses } from './dentelle-classes.mjs';

const src = readFileSync(new URL('./dentelle-moi.mjs', import.meta.url), 'utf8');
const ANALYSE = src.slice(src.indexOf('const ANALYSE = `') + 'const ANALYSE = `'.length, src.indexOf('};`;', src.indexOf('const ANALYSE = `')) + 2);
const i0 = src.indexOf('const CLASSE = `') + 'const CLASSE = `'.length, CLASSE = src.slice(i0, src.indexOf('`;', i0));
const LISTES = JSON.parse(readFileSync(new URL('./peau-essais.json', import.meta.url), 'utf8'));

// la carte des classes (celle du contradicteur), propagée à 1,5 cellule dans la marge du masque
const CARTE = `(() => { const out = ${CLASSE}; const c = document.querySelector('canvas'), w = c.width, h = c.height, z = window.__v2.ren.view[2];
  const R = Math.round(1.5*8*z), dist = new Int16Array(w*h).fill(-1), file = new Int32Array(w*h); let t0 = 0, t1 = 0;
  for(let i = 0; i < w*h; i++) if(out[i] >= 0){ dist[i] = 0; file[t1++] = i; }
  while(t0 < t1){ const i = file[t0++], x = i % w, d = dist[i]; if(d >= R) continue;
    for(const j of [x > 0 ? i-1 : -1, x < w-1 ? i+1 : -1, i >= w ? i-w : -1, i < w*h-w ? i+w : -1]) if(j >= 0 && dist[j] < 0){ dist[j] = d+1; out[j] = out[i]; file[t1++] = j; } }
  return out; })()`;

const MESURE = nom => `(async () => {
  const c = document.querySelector('canvas'), orig = c.toBlob; let px = null;
  c.toBlob = function(cb, type, qual){ const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); px = g.getImageData(0, 0, t.width, t.height).data; return orig.call(c, cb, type, qual); };
  try { await __v2.capture(${JSON.stringify(nom)}); } finally { c.toBlob = orig; }
  const cl = ${CARTE}, cellPx = (8*__v2.ren.view[2])**2;
  const r = window.__moi(px, c.width, c.height, cl, cellPx, [4], [10]), m = r.mesures['4-10'];
  return { lumMoy: r.lumMoy, partClaire: r.partClaire, ep: r.epaisseurPx[1], part: m.part, pond: m.aireMedianePonderee, trous: m.trous, nCel: window.__nCel,
    classes: window.__parClasses(px, c.width, c.height, cl, cellPx, 4, 10) };
})()`;

export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const liste = q.get('liste') || 'a', t = Number(q.get('t') || 577), phase = Number(q.get('phase') || 0.25), pose = Number(q.get('pose') || 5);
  await a.eval(ANALYSE);
  await a.eval(`window.__parClasses = ${parClasses.toString()}; 1`);
  await ev('__v2.recommencer(true)');
  await aller(t, 0);
  const out = { liste, t, phase, info: await ev('(({ profil, agents, toile, piste, finesse }) => ({ profil, agents, toile, piste, finesse }))(__v2.info())'), tic: await ev('__v2.monde.tick'), essais: {} };
  for (const e of LISTES[liste]) {
    await ev('__v2.defaut()');
    await ev(`__v2.regler(${JSON.stringify(e.r || {})})`);
    await ev('__v2.sauter(0)');
    await ev(`__v2.figer(${pose})`);
    const n = await ev(`Math.round((((${phase} - __v2.peau.phase) % 1 + 1) % 1) * 360)`);
    if (n > 0) await ev(`__v2.figer(${n} / 60)`);
    await ev('__v2.vue()');
    const r = await ev(MESURE(`essai-${liste}-${e.nom}`));
    const ag = await ev('__v2.compter()'), hi = await ev('__v2.hierarchie(false)'), c1 = await ev('__v2.couverture(true)'), c2 = await ev('__v2.couverture(false)');
    r.vivants = ag.vivants; r.partHorsCorps = +(ag.horsCorps / Math.max(1, ag.vivants)).toFixed(3); r.C5 = hi.rapportVue;
    r.C3 = [c1.partTissu, c1.partVeines, c2.partTissuHg, c2.partVeinesHg]; r.C4 = [c1.partHors, c2.verre];
    r.phase = await ev('+__v2.peau.phase.toFixed(3)');
    const f = o => `lum ${o.lumMoy} clair ${o.partClaire} ep ${o.epMed} part ${o.part} pond ${o.pond}`;
    out.essais[e.nom] = { court: `tout ${f(r.classes.tout)} | tissu ${f(r.classes.tissu)} | troncs ${f(r.classes.troncs)} | agents ${r.vivants} hors ${r.partHorsCorps} C5 ${r.C5} C3 ${r.C3.join(' ')} C4 ${r.C4.join(' ')}`, ...r };
  }
  await ev('__v2.defaut()');
  out.erreurs = await erreurs();
  if (q.has('court')) return { info: out.info, tic: out.tic, essais: Object.fromEntries(Object.entries(out.essais).map(([k, v]) => [k, v.court])), erreurs: out.erreurs };
  return out;
};
