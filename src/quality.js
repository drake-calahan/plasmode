// Profils de qualité : « Éblouissant » pour un ordinateur, « Fluide » pour un téléphone, et le régulateur
// qui suit la cadence en jeu et retire de la charge, cran par cran, quand la machine peine.
//
// Réglage du joueur (save.opts.profile) : 0 = selon l'appareil, 1 = Fluide, 2 = Éblouissant.

export const PROFILES = {
  // ordinateur : tout ce qui rend le jeu éblouissant ; le régulateur ne touche qu'à la résolution, puis à la finesse
  pc: {
    key: 'pc', name: 'Éblouissant',
    agents: [[1024, 1024, 1], [2048, 1024, 1.5], [2048, 1024, 2]],   // [agents en largeur, en hauteur, finesse de la piste] par finesse
    maxPx: 5.6e6, dprCap: 2,       // plafond de pixels dessinés et de densité d'écran
    resMin: 0.6,                   // la résolution ne descend jamais sous 60 % du plafond
    bloomMips: 6, lite: false,     // halo complet, shaders complets (relief, ombres, grain, aberration)
    fxFloor: 2,                    // le régulateur ne retire jamais le halo
    maxSteps: 3,                   // pas de simulation rattrapés par image
    waves: 64,                     // ondes de choc simultanées
    slow: 1 / 44, fast: 1 / 57,    // durée moyenne d'image au-delà de laquelle on allège, en deçà de laquelle on rend
  },
  // téléphone : la fluidité d'abord ; moins d'agents, moins de pixels, shaders allégés, halo réduit
  mobile: {
    key: 'mobile', name: 'Fluide',
    agents: [[512, 256, 0.5], [512, 512, 0.75], [1024, 512, 1]],
    maxPx: 0.95e6, dprCap: 1.5,
    resMin: 0.5,
    bloomMips: 4, lite: true,
    fxFloor: 0,                    // en dernier recours, le halo s'éteint
    maxSteps: 2,                   // au-dessous de 30 images/s le temps ralentit plutôt que de s'effondrer
    waves: 14,
    slow: 1 / 48, fast: 1 / 58,
  },
};

export function pickProfile(opt, touch) {
  return opt === 2 ? PROFILES.pc : opt === 1 ? PROFILES.mobile : touch ? PROFILES.mobile : PROFILES.pc;
}

// Régulateur : toutes les ~2 s de jeu, compare la durée moyenne d'image aux seuils du profil.
// Trop lent : la résolution baisse de 18 % jusqu'au plancher, puis (profil Fluide) le halo se réduit puis s'éteint,
// puis la finesse de la matière baisse d'un cran (au prochain lieu, il faut recréer la simulation).
// Large marge pendant trois fenêtres : on essaie de remonter d'un cran ; si la fenêtre suivante est lente, on revient
// et ce cran devient le plafond.
// Si deux baisses de résolution de suite n'ont rien fait gagner, ce n'est pas le dessin qui coûte : on rend la
// résolution d'avant et on n'y touche plus (inutile de flouter l'image pour rien).
export class Governor {
  constructor(prof, hooks) {
    this.prof = prof; this.hooks = hooks;
    this.resK = 1; this.fx = 2; this.ceil = 1; this.fxCeil = 2; this.tried = null;
    this.n = 0; this.sum = 0; this.good = 0; this.finesseAsked = false; this.hist = []; this.resLocked = false;
  }
  setProfile(prof) { this.prof = prof; this.resK = 1; this.ceil = 1; this.fx = 2; this.fxCeil = 2; this.tried = null; this.good = 0; this.n = 0; this.sum = 0; this.hist = []; this.resLocked = false; }
  sample(rdt) {
    if (rdt > 0.09) return;              // un accroc (onglet caché, chargement) ne dit rien de la cadence
    this.n++; this.sum += rdt;
    if (this.n < 120) return;
    const avg = this.sum / this.n, P = this.prof; this.n = 0; this.sum = 0;
    const tried = this.tried; this.tried = null;
    if (avg > P.slow) {
      this.good = 0;
      // la montée qu'on vient d'essayer était de trop : on revient en arrière et ce cran devient le plafond
      if (tried) { if (tried.fx !== this.fx) { this.fxCeil = this.fx = tried.fx; this.hooks.fx(this.fx); } else { this.ceil = this.resK = tried.res; this.hooks.res(this.resK); } return; }
      const h = this.hist, last = h[h.length - 1];
      if (last && last.done === this.resK && avg > last.avg * 0.95) last.useless = true;
      if (h.length >= 2 && last.useless && h[h.length - 2].useless) {
        this.resLocked = true; this.ceil = this.resK = h[h.length - 2].res; this.hist = []; this.hooks.res(this.resK); return;
      }
      if (!this.resLocked && this.resK > P.resMin + 1e-3) { const from = this.resK; this.resK = Math.max(P.resMin, this.resK * 0.82); h.push({ res: from, avg, done: this.resK }); this.hooks.res(this.resK); }
      else if (this.fx > P.fxFloor) { this.fx--; this.hooks.fx(this.fx); }
      else if (avg > P.slow * 1.25 && !this.finesseAsked) { this.finesseAsked = true; this.hooks.finesse(); }
    } else if (avg < P.fast) {
      if (++this.good < 3) return;
      this.good = 0;
      this.tried = { res: this.resK, fx: this.fx };
      if (this.fx < this.fxCeil) { this.fx++; this.hooks.fx(this.fx); }
      else if (this.resK < this.ceil - 1e-3) { this.resK = Math.min(this.ceil, this.resK * 1.1); this.hooks.res(this.resK); }
      else this.tried = null;
    } else this.good = 0;
  }
}
