// PLASMODE v2 — la page de mesure, index.html?mesure (cahier du J1, § 3.9, lot C). Une donnée en plus, jamais une
// condition d'un jalon. Elle joue des parties fixes (graine 1, sans commande) avec peau et pilote :
//   - les disques de 2 000, 5 000 et 7 000 cellules, pour K = 1, 2 et 3, 600 tics chacun, un tic par image ;
//   - puis 15 minutes de charge soutenue sur le disque de 7 000 cellules, K = 1, à la cadence du jeu (10 tics par seconde).
// Elle rend un code court à copier (400 signes au plus) : par scène la moyenne, le p99 et le pire du tic (ms) ; le coût du
// pilote et de l'image ; les crans du régulateur ; textures flottantes relues ou non ; le tic de la 1re et de la 15e minute.
// &court=1 réduit la charge soutenue à 1 minute (essai de la page).
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from './partie.js';
import { creerLecteur } from '../interface/lecteur-trame.js';
import { creerAdaptateur } from '../peau/adaptateur.js';

const SCENES = [2000, 5000, 7000].flatMap(c => [1, 2, 3].map(K => ({ cellules: c, K })));
const image = () => new Promise(r => requestAnimationFrame(r));
const r1 = x => (x < 10 ? x.toFixed(2) : x.toFixed(1)).replace(/^0\./, '.');

function resume(t) {
  const s = [...t].sort((a, b) => a - b), n = s.length;
  return { moy: n ? t.reduce((a, b) => a + b, 0) / n : 0, p99: n ? s[Math.min(n - 1, Math.floor(0.99 * n))] : 0, pire: n ? s[n - 1] : 0 };
}

/** Lance la mesure dans la page. outils : { creerMoteur, boiteDe } de principal.js. */
export async function lancerMesure({ creerMoteur, boiteDe }) {
  const q = new URLSearchParams(location.search);
  const racine = document.getElementById('jeu');
  const texte = document.createElement('pre');
  texte.style.cssText = 'position:absolute;left:12px;top:8px;right:12px;margin:0;font:14px/18px system-ui,sans-serif;color:#ece5d0;white-space:pre-wrap;z-index:2;text-shadow:0 1px 2px #000';
  racine.appendChild(texte);
  const dire = t => { texte.textContent = t; };
  let toile = document.getElementById('c');
  const flottantes = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); return g && g.getExtension('EXT_color_buffer_float') ? 1 : 0; } catch { return 0; } })();
  const resultats = [];
  let pilotes = [], images = [];

  // une scène : une toile neuve (l'ancien contexte est rendu), la partie, la peau ; rend { partie, moteur, avancer() }
  function monter(cellules, K) {
    const neuve = document.createElement('canvas'); neuve.id = 'c'; neuve.style.cssText = toile.style.cssText;
    try { const g = toile.getContext('webgl2'); const e = g && g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch { /* rien */ }
    toile.replaceWith(neuve); toile = neuve;
    toile.width = Math.round(toile.clientWidth * Math.min(2, devicePixelRatio || 1)); toile.height = Math.round(toile.clientHeight * Math.min(2, devicePixelRatio || 1));
    const P = creerPartie({ scene: 'disque', cellules, K }, { graine: 1 }), lecteur = creerLecteur();
    avancerPartie(P, 1);
    let t = prendreTrame(P), vue = lecteur.lire(t.buffer);
    const boite = boiteDe(vue), M = creerMoteur({ canvas: toile, W: vue.W, H: vue.H, graine: 1, boite });
    M.ren.resize();
    M.ren.view[0] = boite.cx * 8; M.ren.view[1] = boite.cy * 8; M.ren.view[2] = 0.96 * Math.min(toile.width, toile.height) / (2 * boite.rayon * 8);
    const A = creerAdaptateur(vue.W, vue.H);
    M.peau.tic(A.remplir(vue), true);
    let temps = 0;
    return {
      P, M,
      tic() {
        const t0 = performance.now();
        avancerPartie(P, 1);
        const t1 = performance.now();
        const u = prendreTrame(P); rendreTrame(P, t.buffer); t = u; vue = lecteur.lire(t.buffer);
        const t2 = performance.now();
        M.peau.tic(A.remplir(vue));
        const t3 = performance.now();
        return { tic: t1 - t0, pilote: t3 - t2, n: vue.tic };
      },
      dessiner(dt) {
        const t0 = performance.now();
        M.pas(); temps += dt; M.dessiner(temps);
        return performance.now() - t0;
      },
    };
  }

  // &tics=n : un essai court du banc (600 par défaut, le protocole) ; &court=1 : une minute de charge soutenue au lieu de 15
  const TICS = Math.max(10, Number(q.get('tics') || 600));
  try {
    for (const s of SCENES) {
      dire(`Mesure : disque de ${s.cellules} cellules, K = ${s.K}…`);
      const sc = monter(s.cellules, s.K), tics = [];
      for (let i = 0; i < TICS; i++) {
        const r = sc.tic(); tics.push(r.tic); pilotes.push(r.pilote);
        images.push(sc.dessiner(1 / 60));
        await image();
      }
      resultats.push({ ...s, ...resume(tics) });
    }
    // la charge soutenue
    const minutes = q.get('court') === '1' ? 1 : 15;
    const sc = monter(7000, 1);
    let t0 = performance.now(), dernier = t0, du = 0, m1 = null, m15 = null;
    const fin = t0 + minutes * 60000;
    while (performance.now() < fin) {
      const now = await image(), dt = Math.min(0.25, (now - dernier) / 1000); dernier = now;
      du += dt * 10;
      let n = 0;
      while (du >= 1 && n < 2) { const r = sc.tic(); pilotes.push(r.pilote); du--; n++; }
      if (du > 2) du = 0;
      images.push(sc.dessiner(dt));
      const ecoule = (performance.now() - t0) / 60000;
      if (m1 === null && ecoule >= 1) m1 = sc.P.monde.tic;
      if (ecoule >= minutes) m15 = sc.P.monde.tic;
      if (pilotes.length > 20000) pilotes = pilotes.slice(-10000);
      if (images.length > 20000) images = images.slice(-10000);
      dire(`Mesure : charge soutenue, ${ecoule.toFixed(1)} / ${minutes} min, tic ${sc.P.monde.tic}`);
    }
    if (m15 === null) m15 = sc.P.monde.tic;
    const pil = resume(pilotes), img = resume(images);
    const code = 'PM1 ' + resultats.map(r => `${r.cellules / 1000}k${r.K}:${r1(r.moy)}/${r1(r.p99)}/${r1(r.pire)}`).join(' ')
      + ` pil:${r1(pil.moy)}/${r1(pil.p99)} img:${r1(img.moy)}/${r1(img.p99)} gov:1/2 flt:${flottantes} m1:${m1} m${minutes}:${m15}`;
    dire(`Code à copier (${code.length} signes) :\n\n${code.slice(0, 400)}`);
    window.__mesure = { code: code.slice(0, 400), resultats, pilote: pil, image: img };
  } catch (e) {
    dire(`La mesure s'est arrêtée : ${e && e.message}`);
    (window.__errs || []).push(String(e && e.stack || e));
  }
}
