// Banc des directions des veines (cahier du J1, J1-20, lot C) : la partie de référence et son joueur, en mode banc, b = 0
// et 0,15, graines 1 à 3, 3 000 tics ; une capture de la peau par partie (shots/j1-20-b<b>-g<graine>.jpg) et la part
// « circuit » de la peau : parmi les pixels de fort gradient de luminance de la composition (__v2.capture, la peau seule),
// la part dont la direction du gradient est à moins de 7,5° d'un axe ou d'une diagonale (1/3 pour des directions
// quelconques). A4 et A8 viennent de tools/anisotropie.mjs (sous Node, mêmes parties).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\directions.mjs -Requete "mute&b=0" -Largeur 1280 -Hauteur 720
const attendre = ms => new Promise(r => setTimeout(r, ms));

export default async (a) => {
  const ici = new URL(await a.eval('location.href')), origine = ici.origin, b = ici.searchParams.get('b') || '0';
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const sortie = [];
  for (let g = 1; g <= 3; g++) {
    await a.send('Page.navigate', { url: `${origine}/index.html?mute&banc&source=reference&automate=joueur&graine=${g}&bruit=${b}&vitesse=0&sauver=0&auDela=1` });
    await attendre(2500);
    for (let k = 0; k < 40 && !(await a.eval('!!window.__v2')); k++) await attendre(250);
    await lire('window.__v2.avancer(300)');
    await attendre(2500);   // la peau s'installe sur l'état (pas de peau à 60 par seconde)
    await a.shot(`j1-20-b${b}-g${g}`);
    const r = await a.eval(`new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) L[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
        const mag = [], ang = [];
        for (let y = 1; y < h - 1; y++) for (let x0 = 1; x0 < w - 1; x0++) {
          const i = y * w + x0;
          const gx = (L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1]) - (L[i - w - 1] + 2 * L[i - 1] + L[i + w - 1]);
          const gy = (L[i + w - 1] + 2 * L[i + w] + L[i + w + 1]) - (L[i - w - 1] + 2 * L[i - w] + L[i - w + 1]);
          const m = Math.hypot(gx, gy);
          if (m > 0) { mag.push(m); ang.push(Math.atan2(gy, gx)); }
        }
        const tri = Float32Array.from(mag).sort(), seuil = tri[Math.floor(0.8 * tri.length)];
        let n = 0, k = 0;
        for (let j = 0; j < mag.length; j++) if (mag[j] >= seuil) {
          let t = ang[j] * 180 / Math.PI; t = ((t % 45) + 45) % 45;
          n++; if (Math.min(t, 45 - t) < 7.5) k++;
        }
        res(JSON.stringify({ circuit: k / n, pixels: n, image: [w, h] }));
      };
      img.src = window.__v2.capture();
    })`);
    const i = await lire('window.__v2.info()');
    sortie.push({ b: Number(b), graine: g, tic: i.tic, cellules: i.cellules, ...JSON.parse(r) });
  }
  return { j1_20: sortie, erreurs: await lire('window.__errs || []') };
};
