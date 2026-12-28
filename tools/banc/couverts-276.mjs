// PLASMODE v2 — décision 276 (a) du cahier du J3 (§ 0.158), lot T2b-31 : ce qu'un panneau ou un bouton couvre, sur la vraie page, au départ d'un lieu et chaque fois que la vue se recadre seule.
// Chaque cœur, flocon, tache et site d'organe que la carte montre est un disque à l'écran ; 61 points y sont lus un à un : sous quoi sont-ils (le premier élément peint au-dessus de la carte) ? « Dessous » : son centre, ou la moitié de ses points.
//   node tools/conteneur.mjs tools/banc/couverts-276.mjs --largeur 823 --hauteur 707 --images finies --attente 4000 --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=113&automate=scripte&vitesse=0&dpr=1"
//   environnement : LIEU, GRAINE, TICS (1,100,600), TAILLES (823x707,844x390,390x844,1400x966), SORTIE (un fichier .jsonl), IMAGES (un dossier)
//   node tools/banc/couverts-276.mjs --resumer a.jsonl [b.jsonl …]
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const LIRE = `(async () => {
  const V = window.__v2, vue = V.vue(), T = await import('/src/interface/lecteur-trame.js'), E = await import('/src/interface/vue-ecran.js'), S = await import('/src/interface/selection.js'), W = vue.W, choses = [];
  const o0 = V.versEcran(0.5, 0.5), c = V.versEcran(1.5, 0.5).x - o0.x, mettre = (quoi, x, y, rayon) => { const p = V.versEcran(x + 0.5, y + 0.5); choses.push({ quoi, x, y, r: Math.max(6, Math.round(rayon * c)), sx: Math.round(p.x), sy: Math.round(p.y) }); };
  for (let k = 0; k < T.CO_LIGNES; k++) { const b = k * T.CO_LARGEUR, x = vue.coeurs[b + T.CO_X]; if (x >= 0) { const y = vue.coeurs[b + T.CO_Y]; mettre(vue.proprio[y * W + x] === 1 || k === 0 ? 'cœur' : 'cœur rival', x, y, S.RAYON_COEUR_GONFLE); } }
  for (let r = 0; r < T.GI_LIGNES; r++) { const b = r * T.GI_LARGEUR; if (vue.gisements[b + T.GI_NUMERO] >= 0 && vue.gisements[b + T.GI_RESTE] > 0) mettre('flocon', vue.gisements[b + T.GI_X], vue.gisements[b + T.GI_Y], T.rayonDe(vue.gisements[b + T.GI_TENU_RAYON])); }
  for (let r = 0; r < T.TA_LIGNES; r++) { const b = r * T.TA_LARGEUR; if (vue.taches[b + T.TA_NUMERO] >= 0 && vue.taches[b + T.TA_RAYON] > 0) mettre('tache', vue.taches[b + T.TA_CX], vue.taches[b + T.TA_CY], vue.taches[b + T.TA_RAYON]); }
  if (vue.sitesOrgane) for (let r = 0; r < T.SG_LIGNES; r++) { const q = E.siteDe(vue, r); if (q !== null) mettre('site', q.x, q.y, S.RAYON_SITE); }
  const nu = document.createElement('style'); nu.textContent = '.hud, .hud * { pointer-events: auto !important; }'; document.head.appendChild(nu);
  const peint = p => { const s = getComputedStyle(p); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0 || s.clipPath !== 'none') return false; if (s.backgroundColor !== 'transparent' && !/^rgba\\(.*, 0\\)$/.test(s.backgroundColor)) return true; if (s.backgroundImage !== 'none') return true; return [...p.childNodes].some(n => n.nodeType === 3 && n.data.trim() !== ''); };
  const quoi = (x, y) => { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 'hors écran'; for (const p of document.elementsFromPoint(x, y)) { if (p.tagName === 'CANVAS') return null; if (p.closest('.hud') && peint(p)) { const q = p.closest('[data-role], [data-nom]'); return q ? q.getAttribute('data-role') || q.getAttribute('data-nom') : p.className || p.tagName; } } return null; };
  const pts = [[0, 0]]; for (const [f, n] of [[0.3, 8], [0.55, 14], [0.78, 18], [0.96, 20]]) for (let k = 0; k < n; k++) pts.push([f * Math.cos(2 * Math.PI * (k + 0.5) / n), f * Math.sin(2 * Math.PI * (k + 0.5) / n)]);
  for (const o of choses) { const s = {}; let n = 0; pts.forEach(([a, b], i) => { const q = quoi(o.sx + a * o.r, o.sy + b * o.r); if (i === 0) o.centre = q; if (q !== null) { n++; s[q] = (s[q] ?? 0) + 1; } }); o.part = Math.round(100 * n / pts.length); o.sous = s; }
  nu.remove(); const boites = []; for (const e of document.querySelectorAll('.hud [data-role]')) { if (e.hidden || e.getClientRects().length === 0 || !peint(e)) continue; const r = e.getBoundingClientRect(); boites.push([e.getAttribute('data-role'), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]); }
  return { tic: vue.tic, cellule: Math.round(c * 1000) / 1000, l: innerWidth, h: innerHeight, choses, boites }; })()`;

export default async function (a) {
  const env = process.env, LIEU = env.LIEU || 'carmin', R = process.cwd(), TICS = (env.TICS || '1,100,600').split(',').map(Number), TAILLES = (env.TAILLES || '823x707,844x390,390x844,1400x966').split(',').map(t => t.split('x').map(Number));
  const { seanceBanc } = await import(pathToFileURL(`${R}/tools/banc/seance-banc.mjs`).href), lieux = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'].map(k => [k, JSON.parse(readFileSync(`${R}/src/logique/lieux/${k}.json`, 'utf8'))]));
  await a.eval(seanceBanc({ requete: await a.eval('location.search'), lieux, lieu: LIEU }).script); await a.sleep(5000);
  for (let k = 0; k < 400 && !(await a.eval('!!(window.__v2 && window.__v2.vue && window.__v2.vue())')); k++) await a.sleep(250);
  await a.eval(`(() => { for (const b of document.querySelectorAll('button')) if (/Jouer|Commencer/.test(b.textContent) && b.offsetParent) { b.click(); return 1; } return 0; })()`); await a.sleep(1500);
  const images = k => a.eval(`new Promise(r => { let n = ${k}; const f = () => (--n < 0 ? r(1) : requestAnimationFrame(f)); f(); })`); let la = 0;
  if (env.IMAGES) mkdirSync(env.IMAGES, { recursive: true }); await a.eval('window.__v2.automate(true)');
  for (const tic of TICS) {
    for (; la < tic; ) { const n = Math.min(20, tic - la); await a.eval(`Promise.resolve(window.__v2.avancer(${n / 10})).then(() => 1)`); la += n; }
    for (const [l, h] of TAILLES) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false }); await a.sleep(600); await images(6);
      const o = { lieu: LIEU, graine: env.GRAINE ?? null, taille: `${l}x${h}`, ...(await a.eval(LIRE)) }; if (env.SORTIE) appendFileSync(env.SORTIE, JSON.stringify(o) + '\n'); else console.log(JSON.stringify(o));
      if (env.IMAGES) writeFileSync(`${env.IMAGES}/${LIEU}-${env.GRAINE}-${tic}-${l}x${h}.png`, Buffer.from((await a.send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
      console.log(LIEU, tic, `${l}x${h}`, o.choses.length, 'choses,', o.choses.filter(q => q.centre !== null || q.part >= 50).map(q => `${q.quoi} (${q.x}, ${q.y}) ${q.part} % ${Object.keys(q.sous).join('+')}`).join(' ; ') || 'rien');
    }
  }
}
