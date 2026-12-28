// La dentelle en résumé court : la mesure du second contradicteur (tools/banc/dentelle-moi.mjs, __moi, telle quelle) sur l'image
// finale saisie sans perte dans la page, et son détail par classe (tools/banc/dentelle-classes.mjs, parClasses) sur la carte des
// classes du contradicteur propagée à 1,5 cellule dans la marge du masque (la règle du verdict). La v1 passe par dentelle-moi.mjs
// lui-même (sa branche v1 : boîte « niveau », intro passée, « durees » secondes de jeu) et n'a pas de classes.
//   v2 : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\dentelle-court.mjs -Page v2.html
//          -Requete "mute&touch&dpr=2.6&toile=823x707&tirage=0" -Largeur 839 -Hauteur 802      (options : instants, phases)
//   v1 : … -Page index.html -Requete "mute&touch&dpr=2.6&durees=5,7" -Largeur 839 -Hauteur 802
// Chaque mesure : [luminance moyenne de l'or, part des pixels dorés très clairs (> 0,75), épaisseur médiane des parois (px), part des
// trous (amin 4 px, plafond 10 cellules), taille médiane pondérée des trous (px)] ; p32 et sansPlafond : [part, taille médiane
// pondérée, nombre] des trous sous un plafond de 32 cellules et sans plafond (une boucle du réseau y compte comme un trou).
// Captures : shots/court-v2-<profil>-<agents>-<t>-<phase × 100>-<tirage>.jpg ; v1 : shots/moi-v1-<prof>-n<niveau>-<durée>.jpg
import { readFileSync } from 'node:fs';
import { outils } from './peau-outils.mjs';
import { parClasses } from './dentelle-classes.mjs';
import moi from './dentelle-moi.mjs';

const src = readFileSync(new URL('./dentelle-moi.mjs', import.meta.url), 'utf8');
const ANALYSE = src.slice(src.indexOf('const ANALYSE = `') + 'const ANALYSE = `'.length, src.indexOf('};`;', src.indexOf('const ANALYSE = `')) + 2);
const i0 = src.indexOf('const CLASSE = `') + 'const CLASSE = `'.length, CLASSE = src.slice(i0, src.indexOf('`;', i0));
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
  const r = window.__moi(px, c.width, c.height, cl, cellPx, [4], [10, 32, 0]), m = r.mesures['4-10'], k = window.__parClasses(px, c.width, c.height, cl, cellPx, 4, 10);
  const f = o => [o.lumMoy, o.partClaire, o.epMed, o.part, o.pond], g = x => [x.part, x.aireMedianePonderee, x.trous];
  return { tout: [r.lumMoy, r.partClaire, r.epaisseurPx[1], m.part, m.aireMedianePonderee], trous: m.trous, p32: g(r.mesures['4-32']), sansPlafond: g(r.mesures['4-inf']),
    tissu: f(k.tissu), veines: f(k.veines), troncs: f(k.troncs), franc: f(k.franc) };
})()`;

export default async (a) => {
  for (let i = 0; i < 40 && !(await a.eval('!!(window.__v2 || window.__g)')); i++) await a.sleep(250);
  if (!(await a.eval('!!window.__v2'))) {
    const out = await moi(a), etats = {};
    const g = x => [x.part, x.aireMedianePonderee, x.trous];
    for (const [d, e] of Object.entries(out.etats || {})) { const m = e.mesures['4-10']; etats[d] = { tout: [e.lumMoy, e.partClaire, e.epaisseurPx[1], m.part, m.aireMedianePonderee], trous: m.trous,
      p32: g(e.mesures['4-32']), sansPlafond: g(e.mesures['4-inf']), plusGrands: e.plusGrands.slice(0, 6) }; }
    return { page: 'v1', toile: out.toile, cellPx: out.cellPx, etats, erreurs: out.erreurs };
  }
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await a.eval(ANALYSE);
  await a.eval(`window.__parClasses = ${parClasses.toString()}; 1`);
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '300,577').split(',').map(Number), phases = (q.get('phases') || '0.25,0.8').split(',').map(Number), tirage = q.get('tirage') || '0';
  await ev('__v2.recommencer(true)');
  // &regler=tonGenou=0.6,tonPente=0.5 : réglages du pilote (clé=valeur séparées par des virgules), pour un essai (lot P du J2)
  const reg = {};
  for (const kv of (q.get('regler') || '').split(',').filter(x => x.includes('='))) {   // clés pointées : onde.eclat=1
    const [k, v] = kv.split('='), ch = k.split('.'); let o = reg;
    for (const c of ch.slice(0, -1)) o = o[c] = o[c] || {};
    o[ch[ch.length - 1]] = v.includes(":") ? v.split(":").map(Number) : Number(v);   // tonVeine=0.2:0.7 : une liste
  }
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const info = await ev('(({ profil, agents, toile, piste }) => ({ profil, agents, toile, piste }))(__v2.info())');
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = { page: 'v2', info, tirage, etats: {} };
  for (const t of instants) {
    await aller(t, 4);
    for (const p of phases) {
      const ph = await phase(p);
      await ev('__v2.vue()');
      out.etats[`${t}-${p}`] = { tic: await ev('__v2.monde.tick'), phase: ph, ...(await ev(MESURE(`court-v2-${info.profil}-${info.agents}-${t}-${Math.round(p * 100)}-${tirage}`))) };
    }
  }
  out.erreurs = await erreurs();
  return out;
};
