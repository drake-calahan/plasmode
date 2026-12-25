// La portée de la Lame d'une trame fabriquée (champ 53, décision 172 c) : écrite d'une carte, sans la règle, pour que tests/aides/
// fabrique-trame.mjs pose un champ juste quand l'essai n'en donne pas, et pour comparer celui de la règle (src/logique/coupe.js) à un second
// calcul. C'est l'ancienne lecture de l'écran (src/interface/offre.js, pointChezToi, décision 157 g), que le champ remplace : dans le territoire
// du joueur, ou à 2 cellules d'une des siennes, les murs et les cellules d'une autre fermant le passage et leur coin la diagonale.
const MUR = 255, JOUEUR = 1, DROITS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** `territoire(i)` ; `seul` : la règle lit tout le trait (champ 49, BP_SEUL > 0), sinon ses deux bouts seulement. Rend N octets (PL_*). */
export function porteeLameDe({ W, H, proprio, territoire, seul }) {
  const s = new Uint8Array(W * H), en = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? proprio[j * W + i] : MUR), passe = q => q === 0 || q === JOUEUR;
  const pres = (cx, cy) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (i === 0 && j === 0) continue;
      const q = en(cx + i, cy + j);
      if (i !== 0 && j !== 0) { if (q === JOUEUR && passe(en(cx + i, cy)) && passe(en(cx, cy + j))) return true; continue; }
      if (q === JOUEUR) return true;
      if (q === 0 && DROITS.some(([a, b]) => en(cx + i + a, cy + j + b) === JOUEUR)) return true;
    }
    return false;
  };
  for (let i = 0; i < s.length; i++) {
    const x = i % W, y = (i - x) / W, chez = territoire(i) === JOUEUR || proprio[i] === JOUEUR;
    s[i] = chez || pres(x, y) ? (seul && (chez || proprio[i] !== MUR) ? 3 : 2) : 0;
  }
  return s;
}
