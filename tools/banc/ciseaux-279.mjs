// PLASMODE v2 — décision 279 (e) du cahier du J3 (§ 0.161), lot T2b-31 : une marque à toucher dans un délai (les ciseaux) change-t-elle de place quand une fiche s'ouvre, puis se ferme ? Sur la vraie page, à l'arrêt, aux quatre tailles.
//   node tools/conteneur.mjs tools/banc/ciseaux-279.mjs --largeur 1400 --hauteur 966 --images finies --attente 4000 --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=111&automate=scripte&vitesse=0&dpr=1"
//   environnement : LIEU, GRAINE, TICS (des instants où une coupe s'annonce), TAILLES, SORTIE (.jsonl)
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MARQUE = `(() => { const V = window.__v2, L = V.signes(1).filter(q => q.genre === 'coupeAzur'); if (L.length === 0) return null; const q = L[0], c = V.versEcran(q.wx + 0.5, q.wy + 0.5); return { x: Math.round(q.x), y: Math.round(q.y), l: Math.round(q.l), h: Math.round(q.h), cx: Math.round(c.x), cy: Math.round(c.y), wx: q.wx, wy: q.wy, part: Math.round(q.part * 100) / 100, texte: q.texte, tic: V.vue().tic }; })()`;
const CIBLES = `(async () => {
  const V = window.__v2, vue = V.vue(), T = await import('/src/interface/lecteur-trame.js'), L = [], voir = (quoi, x, y) => { const p = V.versEcran(x + 0.5, y + 0.5), e = document.elementFromPoint(p.x, p.y); if (p.x > 20 && p.y > 20 && p.x < innerWidth - 20 && p.y < innerHeight - 20 && e && e.tagName === 'CANVAS') L.push({ quoi, sx: p.x, sy: p.y }); };
  if (vue.coeurs[T.CO_X] >= 0) voir('cœur', vue.coeurs[T.CO_X], vue.coeurs[T.CO_Y]);
  let n = 0; for (let r = 0; r < T.GI_LIGNES && n < 2; r++) { const b = r * T.GI_LARGEUR; if (vue.gisements[b + T.GI_NUMERO] >= 0 && vue.gisements[b + T.GI_RESTE] > 0) { const k = L.length; voir('flocon', vue.gisements[b + T.GI_X], vue.gisements[b + T.GI_Y]); if (L.length > k) n++; } }
  return L; })()`;
const FICHE = `(() => [...document.querySelectorAll('.hud [data-role]')].filter(e => !e.hidden && e.getClientRects().length && /feuille|detail|fiche/.test(e.getAttribute('data-role'))).map(e => e.getAttribute('data-role')).slice(0, 4))()`;

export default async function (a) {
  const env = process.env, LIEU = env.LIEU || 'carmin', R = process.cwd(), TAILLES = (env.TAILLES || '823x707,844x390,390x844,1400x966').split(',').map(t => t.split('x').map(Number));
  const { seanceBanc } = await import(pathToFileURL(`${R}/tools/banc/seance-banc.mjs`).href), lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'].map(k => [k, JSON.parse(readFileSync(`${R}/src/logique/lieux/${k}.json`, 'utf8'))]));
  await a.eval(seanceBanc({ requete: await a.eval('location.search'), lieux, lieu: LIEU }).script); await a.sleep(5000);
  for (let k = 0; k < 400 && !(await a.eval('!!(window.__v2 && window.__v2.vue && window.__v2.vue())')); k++) await a.sleep(250);
  await a.eval(`(() => { for (const b of document.querySelectorAll('button')) if (/Jouer|Commencer/.test(b.textContent) && b.offsetParent) { b.click(); return 1; } return 0; })()`); await a.sleep(1500);
  const images = k => a.eval(`new Promise(r => { let n = ${k}; const f = () => (--n < 0 ? r(1) : requestAnimationFrame(f)); f(); })`);
  const touche = (type, x, y) => a.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] });
  const tape = async (x, y) => { await touche('touchStart', x, y); await a.sleep(30); await touche('touchEnd'); await a.sleep(500); await images(4); };
  const fuir = async () => { for (const type of ['keyDown', 'keyUp']) await a.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await a.sleep(500); await images(4); };
  await a.eval('window.__v2.automate(true)'); let vues = 0, la = 0;
  for (const tic of (env.TICS || '1242').split(',').map(Number)) {
    for (; la < tic; ) { const n = Math.min(20, tic - la); await a.eval(`Promise.resolve(window.__v2.avancer(${n / 10})).then(() => 1)`); la += n; }
    const m = await a.eval(MARQUE); if (m === null) { console.log(LIEU, tic, 'pas de ciseaux'); continue; } vues++;
    for (const [l, h] of TAILLES) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false }); await a.sleep(600); await images(6);
      for (const c of await a.eval(CIBLES)) {
        const m0 = await a.eval(MARQUE); await tape(c.sx, c.sy); const role = await a.eval(FICHE), m1 = await a.eval(MARQUE); await fuir(); const m2 = await a.eval(MARQUE);
        const o = { lieu: LIEU, graine: env.GRAINE ?? null, taille: `${l}x${h}`, tic: m.tic, quoi: c.quoi, role, m0, m1, m2 }; if (env.SORTIE) appendFileSync(env.SORTIE, JSON.stringify(o) + '\n');
        const d = (p, q) => (p === null || q === null ? 'sans' : Math.round(Math.hypot(p.x - q.x, p.y - q.y)));
        console.log(LIEU, m.tic, `${l}x${h}`, c.quoi, role.join('+') || 'pas de fiche', 'ouverte', d(m0, m1), 'fermée', d(m0, m2), 'cellule', m0 && m1 ? Math.round(Math.hypot(m0.cx - m1.cx, m0.cy - m1.cy)) : '-');
      }
    }
  }
  console.log('fini', LIEU, vues);
}
