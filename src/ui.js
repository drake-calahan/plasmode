// Interface : écrans (titre, boîtes, briefing, pause, résultat, options) et HUD.
import { PALETTES } from './game.js';
import { MUTATIONS } from './mutations.js';
import { LEVELS, ACTS } from './levels.js';

export const ORGANS = {
  epine: { key: '1', name: 'Épine', text: 'Un nuage corrosif autour du nœud. Deux fois plus long à prendre.' },
  sporange: { key: '2', name: 'Sporange', text: 'Bombarde de spores le nœud ennemi le plus proche.' },
  ganglion: { key: '3', name: 'Ganglion', text: 'Retient le courant tracé depuis lui et le rejoue sans fin.' },
  oeil: { key: '4', name: 'Œil', text: 'Éclaire le noir alentour et dévoile les courants que tracent les rivales.' },
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'];
const fmtTime = t => { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const fmtMass = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',') + ' k' : String(Math.round(n));
// étoiles : trois sous le temps d'or, deux jusqu'à 1,6 fois ce temps, une pour toute victoire
export const stars = (level, t) => !t ? 0 : !level.par ? 1 : t <= level.par ? 3 : t <= level.par * 1.6 ? 2 : 1;
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// au doigt, les conseils parlent de doigts et de pastilles, pas de souris ni de touches
const DOIGT = [
  [/Maintiens le clic gauche sur ta matière, puis (glisse|tire un trait) vers un nœud( sans lâcher)?\./g, 'Pose le doigt sur ta matière et glisse vers un nœud sans le lever.'],
  [/Maintiens le clic gauche/g, 'Garde le doigt posé'], [/Tiens le clic gauche sur/g, 'Garde le doigt sur'], [/Clic gauche sur ta matière, puis glisse/g, 'Pose le doigt sur ta matière, puis glisse'],
  [/Déplace la souris sans lâcher/g, 'Glisse sans lever le doigt'], [/La molette change la taille de ton appel et la largeur de tes courants\./g, 'Deux doigts : écarte pour zoomer, glisse pour déplacer la vue.'],
  [/Ctrl \+ molette pour (t’approcher|zoomer)( ; la vue glisse quand la souris touche un bord)?/g, 'Deux doigts pour zoomer et déplacer la vue'], [/La vue glisse quand la souris touche un bord\./g, 'Deux doigts déplacent la vue.'],
  [/au clic droit/g, 'avec Repousser'], [/Clic droit : /g, 'Pastille Repousser : '], [/Maj \+ clic : appel total/g, 'Pastille Appel total'],
  [/Espace : le Sursaut/g, 'Pastille Sursaut'], [/Espace pour courir/g, 'Sursaut pour courir'], [/E : la Toxine/g, 'Pastille Toxine'], [/E : Toxine, là où pointe ton curseur/g, 'Pastille Toxine, là où ton doigt s’est posé'],
  [/A : (le )?Bourgeon/g, 'Pastille Bourgeon'], [/Touche ([1-4]) sur un nœud( proche de l'ennemi)? : (un|une|l’|l')\s?/g, 'Touche un de tes nœuds, puis choisis dans la bulle : '], [/presse 1 : une Épine/g, 'choisis l’Épine dans la bulle : elle'],
  [/Pose le curseur sur un de tes nœuds et/g, 'Touche un de tes nœuds et'], [/Nouvel organe, touche 4 : l’Œil/g, 'Nouvel organe : l’Œil'],
  [/Z Q S D ou les flèches : tu marches/g, 'Le pouce gauche tient le manche : tu marches'], [/Z Q S D : (tu marches|il marche)/g, 'Le manche, à gauche : $1'],
  [/Tab pour changer de corps, F pour en laisser un posté, G pour rappeler la meute/g, 'Les pastilles changent de corps, en postent un, ou rappellent la meute'], [/Tab : passer de l’un à l’autre\. F : en laisser un posté ici, il garde ton réseau vivant autour de lui\. G : rappeler la meute\./g, 'Les pastilles : changer de corps, en poster un (il garde ton réseau vivant autour de lui), rappeler la meute.'],
  [/R : une goutte de phéromone/g, 'Pastille Phéromone : une goutte'], [/La phéromone \(R\)/g, 'La phéromone'], [/F laisse un corps posté/g, 'Poster laisse un corps'],
];
export const tactile = t => { if (typeof document === 'undefined' || !document.body.classList.contains('touch') || !t) return t; for (const [re, by] of DOIGT) t = t.replace(re, by); return t; };

export class UI {
  constructor(root, act, sound) {
    this.root = root; this.act = act; this.sound = sound;
    root.innerHTML = `<div id="hud">
        <div class="alert"></div>
        <div class="aside"></div>
        <div class="goalh">Objectif<b></b><div class="gp"><div class="gpb"><div></div></div><span></span></div></div>
        <div class="top"><div class="bal"></div><div class="lvl"></div><div class="leg"></div></div>
        <div class="mass">Matière<b>0</b></div>
        <div class="hostp"></div>
        <div class="hint"></div>
        <div class="abil"></div>
        <div class="toasts"></div>
      </div>
      <div class="screen" id="scr"></div>`;
    this.hud = root.querySelector('#hud');
    this.scr = root.querySelector('#scr');
    this.toasts = root.querySelector('.toasts');
    this.hintEl = root.querySelector('.hint');
    this.scr.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      this.sound('click'); this.act(b.dataset.act, b.dataset.arg);
    });
    this.scr.addEventListener('mouseover', e => { const b = e.target.closest('[data-act]'); if (b && b !== this.lastHover) { this.lastHover = b; this.sound('hover'); } });
    this.scr.addEventListener('input', e => { const b = e.target.closest('[data-opt]'); if (b) this.act('opt', b.dataset.opt + '=' + b.value); });
    this.current = null;
  }

  show(name, html, cls = 'veil') {
    this.current = name;
    this.scr.className = 'screen ' + cls;
    this.scr.innerHTML = html;
    requestAnimationFrame(() => this.scr.classList.add('on'));
  }
  hide() { this.current = null; this.scr.classList.remove('on'); }

  title(save) {
    const started = save.unlocked > 0 || Object.keys(save.done).length > 0;
    const finished = save.done.ville;
    this.show('title', `<div class="title" style="text-align:center">
        <h1>PLASMODE</h1>
        <div class="tag">Tu n'es pas un être. Tu es l'instinct d'une chose qui pousse.</div>
        <div class="menu">
          ${started ? `<button class="btn primary" data-act="continue">Continuer la culture</button>` : `<button class="btn primary" data-act="new">Ensemencer</button>`}
          ${started ? `<button class="btn" data-act="levels">Les boîtes</button>` : ''}
          <button class="btn" data-act="free" ${save.unlocked >= 4 || finished ? '' : 'disabled'}>${save.run ? 'Reprendre la culture sans fin · boîte ' + save.run.depth : 'Culture sans fin'}${save.unlocked >= 4 || finished ? '' : ' · verrouillée'}</button>
          ${started ? `<button class="btn" data-act="carnet">Le carnet</button>` : ''}
          <button class="btn" data-act="help">Comment jouer</button>
          <button class="btn" data-act="watch">Contempler</button>
          <button class="btn" data-act="options">Réglages</button>
          ${started ? `<button class="btn small" data-act="reset" style="margin-top:14px">Recommencer une souche vierge</button>` : ''}
          <button class="btn small" data-act="quit">Quitter</button>
        </div>
      </div>
      <div class="foot">Clic gauche attire et trace · Clic droit repousse · Molette ajuste · F11 plein écran</div>`);
  }

  levels(save) {
    const cell = (l, i) => {
      const done = save.done[l.id], locked = i > save.unlocked, next = i === save.unlocked && !done;
      const best = save.best[l.id];
      return `<button class="dishc ${done ? 'done' : ''} ${locked ? 'locked' : ''} ${next ? 'next' : ''}" data-act="play" data-arg="${i}">
        <div class="ring">${ROMAN[i]}</div><div class="nm">${esc(locked ? '· · ·' : l.name)}</div><div class="bt">${best ? `<i class="st">${starStr(stars(l, best))}</i> ${fmtTime(best)}` : ''}</div></button>`;
    };
    const acts = ACTS.map((a, ai) => {
      const first = LEVELS.findIndex(l => l.act === ai), open = first <= save.unlocked;
      return `<div class="act ${open ? '' : 'shut'}"><div class="acth"><b>${a.epilogue ? 'Épilogue' : 'Acte ' + ROMAN[ai]}</b><span>${esc(open ? a.name : '· · ·')}</span><i>${esc(open ? a.sub : '')}</i></div>
        <div class="dishes">${LEVELS.map((l, i) => l.act === ai ? cell(l, i) : '').join('')}</div></div>`;
    }).join('');
    this.show('levels', `<div class="panel" style="max-width:min(150vh,94vw)"><div class="kicker">La culture</div><h2>Les boîtes</h2>
      <div class="acts">${acts}</div>${this.genome(save.picks)}
      <div class="row" style="margin-top:2.4vh"><button class="btn" data-act="title">Retour</button></div></div>`, 'veil deep');
  }

  genome(picks) {
    const have = MUTATIONS.filter(m => picks[m.id]);
    if (!have.length) return '';
    return `<div class="genome">Génome :${have.map(m => `<i>${m.glyph} ${esc(m.name)}${picks[m.id] > 1 ? ' ×' + picks[m.id] : ''}</i>`).join('')}</div>`;
  }

  brief(level, idx, run) {
    const kick = level.run ? 'Culture sans fin · profondeur ' + run.depth : level.free ? 'Culture libre' : (level.act !== undefined ? (ACTS[level.act].epilogue ? 'Épilogue · ' : 'Acte ' + ROMAN[level.act] + ' · ') : '') + ((level.act || 0) >= 3 ? 'Lieu ' : 'Boîte ') + ROMAN[idx];
    const note = level.note ? `<div class="note${level.penche ? ' penche' : ''}"><b>${esc(level.day || '')}</b>${esc(level.note)}</div>` : '';
    const opens = level.act !== undefined && LEVELS.findIndex(l => l.act === level.act) === idx;
    const actCard = opens ? `<div class="actcard"><i>${ACTS[level.act].epilogue ? 'Épilogue' : 'Acte ' + ROMAN[level.act]}</i><b>${esc(ACTS[level.act].name)}</b></div>` : '';
    this.show('brief', `<div class="panel">${actCard}${note}<div class="kicker">${kick}</div><h2>${esc(level.name)}</h2>
      <div class="sub">${esc(level.sub || '')}</div>
      ${level.brief ? `<div class="brief">${esc(tactile(level.brief))}</div>` : ''}
      <div><div class="goal">${esc(level.goalText || '')}</div></div>
      <div class="row"><button class="btn primary" data-act="go">Germer</button>${level.run ? `<button class="btn small" data-act="endrun">Abandonner cette culture</button>` : ''}<button class="btn" data-act="title">Retour</button></div>${level.run ? this.genome(run.picks) : ''}</div>`, 'veil deep');
  }

  pause(level) {
    this.show('pause', `<div class="panel"><div class="kicker">Culture suspendue</div><h2>Pause</h2>
      <div class="sub">${esc(level.goalText || '')}</div>
      <div class="menu"><button class="btn primary" data-act="resume">Reprendre</button>
      <button class="btn" data-act="retry">Recommencer la boîte</button>
      <button class="btn" data-act="help">Comment jouer</button>
      <button class="btn" data-act="options">Réglages</button>
      <button class="btn" data-act="title">Abandonner</button></div></div>`, 'veil deep');
  }

  options(opts, from) {
    const seg = (k, vals) => `<div class="seg">${vals.map(([v, n]) => `<button class="${String(opts[k]) === String(v) ? 'on' : ''}" data-act="opt" data-arg="${k}=${v}">${n}</button>`).join('')}</div>`;
    this.show('options', `<div class="panel"><div class="kicker">Réglages</div><h2>Réglages</h2>
      <div class="opts">
        <label>Volume général</label><input type="range" min="0" max="1" step="0.01" value="${opts.vol}" data-opt="vol">
        <label>Musique</label><input type="range" min="0" max="1" step="0.01" value="${opts.music}" data-opt="music">
        <label>Rivales</label>${seg('diff', [[0, 'Douces'], [1, 'Normales'], [2, 'Féroces']])}
        <label>Profil graphique</label>${seg('profile', [[0, 'Auto'], [1, 'Fluide'], [2, 'Éblouissant']])}
        <label>Finesse de la matière</label>${seg('quality', [[0, 'Légère'], [1, 'Fine'], [2, 'Extrême']])}
        <label>Halo lumineux</label>${seg('bloom', [[0, 'Sobre'], [1, 'Normal'], [2, 'Intense']])}
        <label>Secousses d'écran</label>${seg('shake', [[0, 'Non'], [1, 'Oui']])}
        <label>Images par seconde</label>${seg('fps', [[0, 'Masquées'], [1, 'Affichées']])}
      </div>
      <div class="keys"><kbd>Clic gauche</kbd>attirer, et tracer un courant en glissant &nbsp; <kbd>Clic droit</kbd>repousser, effacer &nbsp; <kbd>Molette</kbd>taille de l'appel &nbsp; <kbd>Ctrl + molette</kbd>zoom<br>
      <kbd>Maj</kbd>appel total &nbsp; <kbd>Espace</kbd>Sursaut &nbsp; <kbd>E</kbd>Toxine &nbsp; <kbd>A</kbd>Bourgeon &nbsp; <kbd>1 2 3 4</kbd>organes &nbsp; <kbd>C</kbd>capture &nbsp; <kbd>H</kbd>interface &nbsp; <kbd>Échap</kbd>pause &nbsp; <kbd>F11</kbd>plein écran</div>
      <div class="row" style="margin-top:26px"><button class="btn primary" data-act="${from}">Retour</button></div>
      <div class="foot">Fluide privilégie la cadence (téléphone), Éblouissant garde tous les effets (ordinateur). Le jeu allège aussi le dessin tout seul quand la machine peine. Le nombre de cellules suit au prochain lieu.</div></div>`, 'veil deep');
  }

  // culture sans fin : choix de la souche
  strains(STRAINS, save) {
    const cards = Object.entries(STRAINS).map(([k, st]) => {
      const open = !st.need || save.done[st.need];
      return `<button class="card ${open ? '' : 'lockedc'}" ${open ? `data-act="strain" data-arg="${k}"` : ''}><div class="gl">${k === 'p7' ? '◉' : k === 'fouet' ? '≋' : '◍'}</div><div class="nm">${esc(st.name)}</div>
        <div class="tx">${esc(open ? st.text : 'Souche inconnue. Il te faut d’abord la dévorer dans la culture.')}</div></button>`;
    }).join('');
    this.show('strains', `<div class="panel" style="max-width:min(140vh,92vw)"><div class="kicker">Culture sans fin</div><h2>Choisis ta souche</h2>
      <div class="sub">Des boîtes tirées au hasard, de plus en plus hostiles. Une mutation après chacune. Une seule vie.${save.bestRun ? ' Record : ' + save.bestRun + ' boîtes.' : ''}</div>
      <div class="cards">${cards}</div>
      <div class="row"><button class="btn" data-act="title">Retour</button></div></div>`, 'veil deep');
  }

  // le carnet du laborantin : toutes les pages déjà lues
  // page de carnet qui ouvre un acte : elle se tourne avant le premier lieu
  interlude(level) {
    const a = ACTS[level.act], pg = a.page;
    this.show('interlude', `<div class="panel"><div class="actcard"><i>${ACTS[level.act].epilogue ? 'Épilogue' : 'Acte ' + ROMAN[level.act]}</i><b>${esc(a.name)}</b></div>
      <div class="note inter${pg.penche ? ' penche' : ''}"><b>${esc(pg.day)}</b>${esc(pg.text)}</div>
      <div class="row" style="margin-top:4vh"><button class="btn primary" data-act="page">Tourner la page</button><button class="btn" data-act="title">Retour</button></div></div>`, 'veil deep');
  }
  carnet(save) {
    // le carnet se relit dans l'ordre : la page qui ouvre chaque acte, puis celles de ses lieux
    const out = [];
    LEVELS.forEach((l, i) => {
      if (i > save.unlocked) return;
      if (l.act !== undefined && LEVELS.findIndex(x => x.act === l.act) === i && ACTS[l.act].page) { const pg = ACTS[l.act].page; out.push(`<div class="note page${pg.penche ? ' penche' : ''}"><b>${esc(pg.day)}</b>${esc(pg.text)}</div>`); }
      if (l.note) out.push(`<div class="note page${l.penche ? ' penche' : ''}"><b>${esc(l.day || '')}</b>${esc(l.note)}</div>`);
    });
    const pages = out.join('');
    const last = save.done.ville ? `<div class="note page penche"><b>Jour 25</b>${esc(this.fin(save).page)}</div><div class="rapport page">RAPPORT D’INTERVENTION · 25 novembre<br>Laboratoire vide, porte fermée à clé de l’extérieur. Un carnet sur le bureau, pages collées entre elles. Prélèvements négatifs. Un second carnet, plus ancien, initiales R. D., versé au dossier.<br>L’agent rédacteur signale une démangeaison au pouce. Sans suite.</div>` : '';
    this.show('carnet', `<div class="panel" style="max-width:min(120vh,92vw)"><div class="kicker">Boîte 7</div><h2>Le carnet</h2>
      <div class="carnet">${pages}${last}</div>
      <div class="row" style="margin-top:2.5vh"><button class="btn primary" data-act="title">Retour</button></div></div>`, 'veil deep');
  }

  help(from) {
    const li = (k, t) => `<div class="hl"><b>${k}</b><span>${t}</span></div>`;
    this.show('help', `<div class="panel" style="max-width:min(150vh,92vw)"><div class="kicker">Comment jouer</div><h2>L’instinct</h2>
      <div class="helpg">
        ${li('Appeler', 'Maintiens le clic gauche : la matière proche afflue vers le curseur.')}
        ${li('Tracer', 'Glisse la souris sans lâcher : tu dessines un courant. La matière le suit encore quelques secondes. Un nouveau geste efface le précédent.')}
        ${li('Nourrir', 'Un nœud relié au cœur par une veine devient une source : ta masse grandit. La matière coupée du réseau meurt de faim.')}
        ${li('Trancher', 'Une veine coupée éteint tout ce qui est derrière. Vise les veines ennemies plutôt que leur masse.')}
        ${li('Dévorer', 'Au contact, la matière la plus dense l’emporte. Concentre-toi pour percer, étale-toi pour grandir.')}
        ${li('Repousser', 'Clic droit : la matière fuit le curseur et les courants s’effacent. Contre la lampe, le sel, l’antibiotique, et pour couper la route au phage.')}
        ${li('Spécialiser', 'Le curseur sur un de tes nœuds, puis 1, 2, 3 ou 4 : Épine, Sporange, Ganglion, Œil. Un organe prend un peu plus de la moitié (55 %) de ce que rapporte son nœud.')}
        ${li('Assiéger', 'Un cœur tient tant que ses nœuds sont reliés : tranche le corps avant la tête. Cerné, il cesse de se régénérer.')}
        ${li('Se méfier', 'Le phage dévore de proche en proche ce qui est relié. L’amibe dissout ce qu’elle touche, mais éclate si on la gave d’un coup.')}
        ${li('Changer d’échelle', 'Au laboratoire, tout est plus loin. Ctrl + molette pour zoomer, la vue glisse aux bords. Le froid ralentit et conserve, le chaud accélère et affame. Le laborantin va vers tes nœuds les plus riches et ta matière la plus épaisse.')}
        ${li('Habiter', 'Dans les galeries, engloutis une fourmi : elle devient ton hôte, et ton cœur marche avec elle. Z Q S D ou les flèches pour marcher, Tab pour changer de corps, F pour laisser un corps posté (il garde le réseau vivant autour de lui), G pour rappeler la meute, R pour poser une goutte de phéromone : les ouvrières accourent, les soldats quittent leur poste. Les fourmis traversent la poussière qui te tue.')}
        ${li('Au doigt', 'Sur tablette ou téléphone : un doigt appelle et trace, deux doigts zooment et déplacent la vue. Les pastilles du bas se touchent : Repousser et Appel total s’arment, les autres se déclenchent là où ton doigt s’est posé en dernier. Touche un de tes nœuds, puis un organe dans la bulle. Dans un hôte, le pouce gauche tient le manche.')}
        ${li('Muter', 'Chaque boîte gagnée offre une mutation, gardée pour toute la culture. Trois étoiles en offrent une de plus au choix.')}
      </div>
      <div class="row" style="margin-top:3vh"><button class="btn primary" data-act="${from}">Retour</button></div></div>`, 'veil deep');
  }

  result(win, st, cards, save, level, hasNext) {
    const n3 = win && !level.free ? stars(level, st.time) : 0;
    // après l’acte V, ce n’est plus tout à fait lui qui note : le « nous » à l’acte VI, puis plus de mots du tout
    const margin = level.free ? '' : win ? (level.act === 5 ? ['', 'Nous avons mis du temps.', 'Nous apprenons. Chaque fois un peu plus vite.', 'Nous allons vite, maintenant. Nous n’avons plus peur.'] : level.act === 6 ? ['', '(Un trait jaune, hésitant, en travers de la page.)', '(Deux traits jaunes, côte à côte.)', '(Trois traits jaunes, tirés d’un seul geste.)'] : ['', 'Elle a mis du temps. Mais elle y est arrivée.', 'Elle apprend. Chaque boîte un peu plus vite.', 'Trop rapide. Ce n’est pas normal. Ce n’est pas normal du tout.'])[n3]
      : (st.why === 'fail' ? ((level.failText && level.failText.margin) || 'Bac stérile à l’ouverture. Enfin.') : level.act === 4 ? (st.why === 'host' ? 'Plus rien ne bouge le long de la plinthe. J’ai dû rêver.' : 'Plus de fourmis ce matin. Aucune.') : level.act === 5 ? 'Javel, garrot, antibiotiques. Le point jaune a pâli. Je crois.' : level.act === 6 ? '(La page est restée blanche.)' : level.act === 2 ? 'Le bac est propre. J’y ai presque cru.' : level.act === 3 ? 'Plus de jaune sous l’évier. J’ai repassé la javel, par précaution.' : 'Boîte 7 inerte ce matin. Dommage. Je réensemence.');
    const marginHtml = margin ? `<div class="note small"><b>En marge du carnet</b>${esc(margin)}</div>` : '';
    if (level.run) {
      const stats2 = `<div class="stats"><div class="stat"><b>${fmtTime(st.time)}</b><span>Durée</span></div><div class="stat"><b>${fmtMass(st.peak)}</b><span>Matière maximale</span></div><div class="stat"><b>${win ? st.depth : st.reached}</b><span>${win ? 'Boîte franchie' : 'Boîtes franchies'}</span></div></div>`;
      if (!win) { this.show('result', `<div class="panel"><div class="kicker" style="color:#ff6a7a">Fin de la culture</div><h2 style="color:#ffd0d6;text-shadow:0 0 30px rgba(255,60,90,.6)">Dévoré</h2>
          <div class="sub">${st.runRecord ? 'Aucune de tes cultures n’était allée aussi loin.' : 'La culture s’arrête ici. Record : ' + (save.bestRun || 0) + ' boîtes.'}</div>${stats2}
          <div class="row" style="margin-top:3vh"><button class="btn primary" data-act="free">Nouvelle culture</button><button class="btn" data-act="title">Retour au titre</button></div></div>`, 'veil deep'); return; }
      const pick2 = cards && cards.length ? `<div class="kicker" style="margin-top:3vh">Choisis une mutation</div><div class="cards">${cards.map(m => { const n = (save.run && save.run.picks[m.id]) || 0; return `<button class="card" data-act="mutate" data-arg="${m.id}"><div class="gl">${m.glyph}</div><div class="nm">${esc(m.name)}</div><div class="tx">${esc(m.text)}</div><div class="lv">${n ? 'Niveau ' + n + ' → ' + (n + 1) : 'Nouvelle'}</div></button>`; }).join('')}</div>`
        : `<div class="row" style="margin-top:3.4vh"><button class="btn primary" data-act="free">Boîte suivante</button><button class="btn" data-act="title">Retour au titre</button></div>`;
      this.show('result', `<div class="panel" style="max-width:min(150vh,94vw)"><div class="kicker">Culture sans fin</div><h2>Boîte ${st.depth} franchie</h2><div class="sub">Plus profond. Plus hostile.</div>${stats2}${pick2}</div>`, 'veil deep');
      return;
    }
    const stats = `<div class="stats"><div class="stat"><b>${fmtTime(st.time)}</b><span>Durée</span></div>
      <div class="stat"><b>${fmtMass(st.peak)}</b><span>Matière maximale</span></div>
      <div class="stat"><b>${st.nodes}</b><span>Nœuds tenus</span></div>${st.bodies !== undefined ? `<div class="stat"><b>${st.bodies}</b><span>Corps</span></div>` : ''}${win && !level.free ? `<div class="stat"><b class="stb">${starStr(stars(level, st.time))}</b><span>${level.par ? 'Temps d’or ' + fmtTime(level.par) : 'Victoire'}${st.record ? ' · record' : ''}</span></div>` : ''}</div>`;
    if (!win) {
      this.show('result', `<div class="panel"><div class="kicker" style="color:#ff6a7a">${st.why === 'fail' ? ((level.failText && level.failText.kicker) || 'La vapeur est montée') : st.why === 'host' ? 'Le cœur gisait à terre' : 'Le cœur est tombé'}</div><h2 style="color:#ffd0d6;text-shadow:0 0 30px rgba(255,60,90,.6)">${st.why === 'fail' ? ((level.failText && level.failText.title) || 'Stérilisé') : st.why === 'host' ? 'Déchiré' : 'Dévoré'}</h2>
        <div class="sub">${st.why === 'fail' ? ((level.failText && level.failText.sub) || 'Il ne reste rien dans le bac. Presque rien.') : st.why === 'host' ? 'Sans corps, tu n’es qu’une tache sur la terre.' : 'La gélose se souvient de toi. Elle ne te regrette pas.'}</div>${stats}${marginHtml}
        <div class="row" style="margin-top:30px"><button class="btn primary" data-act="retry">Germer à nouveau</button><button class="btn" data-act="title">Retour au titre</button></div></div>`, 'veil deep');
      return;
    }
    const pick = cards && cards.length ? `<div class="kicker" style="margin-top:30px">Choisis une mutation</div><div class="cards">${cards.map(m => {
      const n = save.picks[m.id] || 0;
      return `<button class="card" data-act="mutate" data-arg="${m.id}"><div class="gl">${m.glyph}</div><div class="nm">${esc(m.name)}</div><div class="tx">${esc(m.text)}</div><div class="lv">${n ? 'Niveau ' + n + ' → ' + (n + 1) : 'Nouvelle'}</div></button>`;
    }).join('')}</div>` : `<div class="row" style="margin-top:34px">${hasNext ? `<button class="btn primary" data-act="next">${(level.act || 0) >= 3 ? 'Lieu suivant' : 'Boîte suivante'}</button>` : ''}
        ${level.free ? `<button class="btn primary" data-act="free">Nouvelle souche</button>` : ''}<button class="btn" data-act="retry">Rejouer</button><button class="btn" data-act="title">Retour au titre</button></div>`;
    this.show('result', `<div class="panel" style="max-width:min(150vh,94vw)"><div class="kicker">${esc(level.name)}</div><h2>${esc(level.winTitle || ((level.act || 0) >= 3 ? 'Le lieu est à toi' : 'La boîte est à toi'))}</h2>
      <div class="sub">${esc(level.winText || 'Il ne reste qu’une couleur sur la gélose.')}</div>${stats}${marginHtml}${pick}</div>`, 'veil deep');
  }

  fin(save) {
    // trois fins, selon ce que la souche a le plus fait : dévorer, se souvenir, s'amputer
    const t = save.trace || { devore: 0, memo: 0, tranche: 0 }, sc = { absorbe: t.devore * 1.0, complice: t.memo * 2.5 + 0.5, seule: t.tranche / 30 };
    const fin = Object.keys(sc).sort((x, y) => sc[y] - sc[x])[0];
    const F = {
      absorbe: { fait: 'dévorer', page: '(Plus d’écriture. Une empreinte de main, jaune, au milieu de la page.)', titre: 'Croissance absolue',
        texte: 'Tu as tout dévoré, et lui avec. Il ne reste personne pour regarder par ses yeux : seulement une faim qui marche.\nLe jour se lève sur une ville qui ne sait pas encore. Les rames partent à l’heure. Dans les wagons, tout le monde regarde dans la même direction.\nTu ne sais pas ce qu’est un pays. Tu sais seulement que c’est grand, que c’est tiède par endroits, et que rien n’y pousse encore.\nRien n’y pousse encore.' },
      complice: { fait: 'se souvenir', page: 'Je me souviens de tout. Elle aussi. Nous avons décidé ensemble de ne plus rien écrire ici.', titre: 'Symbiose',
        texte: 'Tu te souviens de chaque chemin, et tu te souviens de lui. Il est encore là, quelque part entre tes veines, lucide, d’accord. Il te montre les rues ; tu lui épargnes la peur.\nLe jour se lève. Il tient la porte du métro à une inconnue, et lui sourit, et lui serre la main.\nVous ne savez pas ce qu’est un pays. Vous savez seulement que c’est grand, et que vous avez le temps.' },
      seule: { fait: 'trancher dans sa propre matière', page: '(La page est propre. Entre deux feuillets, une veine sèche, coupée net, qui s’effrite sous le doigt.)', titre: 'Mue',
        texte: 'Tu as toujours su lâcher ce qui te ronge. Au matin, tu le lâches aussi : il se réveille sur un banc, la main vide, sans rien se rappeler des deux derniers jours.\nToi, tu es déjà plus bas, dans le noir humide, sans corps à porter, sans carnet à tenir.\nTu ne sais pas ce qu’est un pays. Tu sais seulement que ça descend, et que rien n’y pousse encore.' },
    }[fin];
    return F;
  }
  ending(save) {
    const F = this.fin(save);
    this.show('ending', `<div class="panel"><div class="note penche"><b>Jour 25</b>${esc(F.page)}</div>
      <div class="kicker">Fin de la culture</div><h2>${esc(F.titre)}</h2>
      <div class="sub">Ce que ta souche a le plus fait : ${esc(F.fait)}.</div>
      <div class="brief" style="margin-top:3vh">${esc(F.texte)}</div>
      <div class="rapport">RAPPORT D’INTERVENTION · 25 novembre<br>Laboratoire vide, porte fermée à clé de l’extérieur. Un carnet sur le bureau, pages collées entre elles. Prélèvements négatifs. Un second carnet, plus ancien, initiales R. D., versé au dossier.<br>L’agent rédacteur signale une démangeaison au pouce. Sans suite.</div>
      ${this.genome(save.picks)}
      <div class="row" style="margin-top:3vh"><button class="btn primary" data-act="free">Culture sans fin</button><button class="btn" data-act="carnet">Le carnet</button><button class="btn" data-act="title">Retour au titre</button></div></div>`, 'veil deep');
  }

  // ---- HUD ----
  hudOn(level, idx, unlock) {
    this.hud.classList.add('on');
    this.hud.querySelector('.goalh b').textContent = level.goalText || '';
    this.hud.querySelector('.lvl').innerHTML = `${level.free ? 'Culture libre' : idx >= 0 ? ((level.act || 0) >= 3 ? 'Lieu ' : 'Boîte ') + ROMAN[idx] : 'Essai'} · <b>${esc(level.name)}</b> · <span class="tm">0:00</span>`;
    const ab = [], T = document.body.classList.contains('touch');   // au doigt, les pastilles se touchent : leurs libellés le disent
    if (unlock.includes('attract')) ab.push(['attract', T ? 'Un doigt' : 'Clic gauche', 'Attirer · tracer']);
    if (unlock.includes('repel')) ab.push(['repel', T ? 'Armer' : 'Clic droit', 'Repousser']);
    if (unlock.includes('attract')) ab.push(['all', T ? 'Armer' : 'Maj', 'Appel total']);
    if (unlock.includes('surge')) ab.push(['surge', T ? 'Toucher' : 'Espace', 'Sursaut']);
    if (unlock.includes('toxin')) ab.push(['toxin', T ? 'Toucher' : 'E', 'Toxine']);
    const hostPlay = level.host && !level.host.passive;
    if (unlock.includes('bud') && !hostPlay) ab.push(['bud', T ? 'Toucher' : 'A', 'Bourgeon']);
    if (hostPlay) { if (T) { ab.push(['tab', 'Toucher', 'Changer de corps']); ab.push(['order', 'Toucher', 'Poster · rappeler']); if (!level.host.noLure) ab.push(['lure', 'Toucher', 'Phéromone']); ab.push(['map', 'Armer', 'Vue d’ensemble']); }
      else { ab.push(['walk', 'Z Q S D', 'Marcher']); ab.push(['tab', 'Tab', 'Changer de corps']); ab.push(['order', 'F · G', 'Poster · rappeler']); if (!level.host.noLure) ab.push(['lure', 'R', 'Phéromone']); ab.push(['map', 'V', 'Vue d’ensemble']); } }
    if (T && !hostPlay && document.body.classList.contains('remplit')) ab.push(['view', 'Toucher', 'Toute la boîte']);
    if (T) ab.push(['pause', 'Toucher', 'Pause']);
    document.body.classList.toggle('hote2', T && ab.length > 6);   // deux rangées de pastilles : le conseil monte d'autant
    const abHtml = a => `<div class="ab" data-ab="${a[0]}"><div class="k">${a[1]}</div><div class="n">${a[2]}</div><div class="cd" style="width:0"></div></div>`;
    // au doigt : ce qui s'arme sous le pouce gauche, ce qui agit sous le pouce droit
    const LEFT = ['attract', 'repel', 'all', 'walk'];
    this.hud.querySelector('.abil').innerHTML = T ? `<div class="grp">${ab.filter(a => LEFT.includes(a[0])).map(abHtml).join('')}</div><div class="grp">${ab.filter(a => !LEFT.includes(a[0])).map(abHtml).join('')}</div>` : ab.map(abHtml).join('');
    this.abEls = {}; this.hud.querySelectorAll('.ab').forEach(e => this.abEls[e.dataset.ab] = e);
    this.tm = this.hud.querySelector('.tm'); this.massEl = this.hud.querySelector('.mass b'); this.bal = this.hud.querySelector('.bal'); this.alertEl = this.hud.querySelector('.alert');
    this.bal.innerHTML = '';
    this.leg = this.hud.querySelector('.leg');
    this.gp = this.hud.querySelector('.gp'); this.gpBar = this.hud.querySelector('.gpb div'); this.gpTxt = this.hud.querySelector('.gp span'); this.gp.style.display = 'none';
    this.hostEl = this.hud.querySelector('.hostp'); this.hostEl.classList.remove('on'); this.hostKey = '';
    this.toasts.innerHTML = ''; this.hintEl.classList.remove('on'); this.hud.querySelector('.aside').classList.remove('on');
  }
  hudOff() { this.hud.classList.remove('on'); }

  hudUpdate(game, input) {
    const sp = game.species.filter(s => s.active);
    let tot = 0; for (const s of sp) tot += s.count;
    const cssOf = s => game.pal(s.s).css;
    if (this.bal.children.length !== sp.length) this.bal.innerHTML = sp.map(s => `<div style="color:${cssOf(s)};width:0"></div>`).join('');
    sp.forEach((s, i) => { this.bal.children[i].style.width = (tot > 0 ? s.count / tot * 100 : 0).toFixed(1) + '%'; });
    this.tm.textContent = fmtTime(game.time);
    if (sp.length > 1) {
      const names = [0, 1, 2, 3].map(k => game.nameOf(k));
      this.leg.innerHTML = sp.map(s => s.phage ? (s.count > 300 ? `<span style="color:${cssOf(s)}">● Phage <b>${Math.round(s.count / 1000)} k</b></span>` : '') : `<span style="color:${cssOf(s)};opacity:${s.alive ? 1 : 0.3}">● ${names[s.s]} <b>${s.alive ? (s.nodeCount || 0) : '✕'}</b></span>`).join('');
    } else this.leg.innerHTML = '';
    this.massEl.textContent = fmtMass(game.species[0].count);
    const t = game.species[0].traits;
    const set = (k, on, cd, max) => {
      const e = this.abEls[k]; if (!e) return;
      e.classList.toggle('active', !!on);
      if (max) { e.classList.toggle('wait', cd > 0); e.classList.toggle('ready', cd <= 0); e.querySelector('.cd').style.width = (cd > 0 ? (1 - cd / max) * 100 : 0) + '%'; }
    };
    set('attract', input.mode > 0 && !input.all); set('repel', input.mode < 0); set('all', input.all && input.mode > 0);
    set('surge', game.species[0].surge > 0, game.cd.surge, t.surgeCd || 20);
    set('toxin', game.toxins.some(x => x.s === 0), game.cd.toxin, t.toxinCd || 26);
    set('bud', game.buds.length > 0, game.cd.bud, t.budCd || 34);
    // hôte piloté : son nom, sa vie, les corps de la meute
    const H = game.hosts;
    if (H.on && H.had) {
      const c = H.ctrl, b = H.bodies(), css = game.pal(0).css;
      const names = { ant: 'Ouvrière', soldier: 'Soldat', queen: 'Reine', man: 'Lui', person: 'Passant', agent: 'Agent' };
      const hp = c ? Math.max(0, Math.min(1, c.hp / c.maxHp)) : Math.max(0, H.heartHp / 100);
      const np = H.posted();
      const key = (c ? c.kind : '-') + b.length + ':' + np + ':' + b.indexOf(c) + Math.round(hp * 40);
      if (key !== this.hostKey) {
        this.hostKey = key;
        this.hostEl.innerHTML = `<div class="hk">Hôte</div><div class="hn" style="color:${css}">${c ? names[c.kind] : 'Cœur à terre'}</div><div class="hb"><div style="width:${(hp * 100).toFixed(0)}%;background:${hp < 0.35 ? '#ff5a6a' : css}"></div></div>
          <div class="hc">${b.map(x => `<i class="${x === c ? 'me' : ''} ${x.kind} ${x.hold ? 'held' : ''}" style="${x.hold ? 'border-color' : 'background'}:${css}"></i>`).join('')}</div><div class="ho">${np ? np + (np > 1 ? ' corps postés' : ' corps posté') : ''}</div>`;
      }
      this.hostEl.classList.add('on');
      this.abEls.walk && this.abEls.walk.classList.toggle('active', !!c && (H.move[0] !== 0 || H.move[1] !== 0));
      this.abEls.order && this.abEls.order.classList.toggle('active', np > 0);
      set('lure', !!H.lure, H.lureCd, H.lureMax);
    } else if (this.hostEl) this.hostEl.classList.remove('on');
    if (game.level.progress) { const pr = game.level.progress(game); this.gp.style.display = 'block'; this.gpBar.style.width = Math.min(100, pr.k * 100).toFixed(1) + '%'; this.gpTxt.textContent = pr.text; }
    this.alertEl.style.boxShadow = `inset 0 0 ${120 + 120 * game.danger}px rgba(255,40,60,${(0.42 * game.danger).toFixed(3)})`;
  }

  // bulle des organes au survol d'un de ses nœuds
  organTip(node, pos, unlock) {
    if (!this.tipEl) { this.tipEl = document.createElement('div'); this.tipEl.className = 'otip'; this.hud.appendChild(this.tipEl); }
    const key = node ? node.x + ':' + node.y + ':' + node.organ + ':' + (node.growing > 0) : '';
    if (!node) { if (this.tipKey !== '') { this.tipEl.classList.remove('on'); this.tipKey = ''; } return; }
    this.tipEl.style.left = pos[0] + 'px'; this.tipEl.style.top = pos[1] + 'px';
    if (key === this.tipKey) return;
    this.tipKey = key;
    const rows = Object.entries(ORGANS).filter(([k]) => unlock.includes(k)).map(([k, o]) => `<div data-organ="${k}" class="${node.organ === k ? 'cur' : ''}"><kbd>${o.key}</kbd><b>${o.name}</b><span>${o.text}</span></div>`).join('');
    this.tipEl.innerHTML = `<i>${node.organ ? (node.growing > 0 ? ORGANS[node.organ].name + ' en croissance…' : ORGANS[node.organ].name) : 'Nœud nourricier'}</i>${rows}${node.organ ? '<div data-organ="x"><kbd>X</kbd><b>Résorber</b><span>Le nœud redevient nourricier.</span></div>' : ''}<em>Un organe prend un peu plus de la moitié (55 %) de ce que rapporte son nœud.</em>`;
    this.tipEl.classList.add('on');
  }

  // noms des lieux sur le plan du laboratoire : posés dans le monde, ils suivent la caméra
  labels(list, toScreen) {
    if (!this.labEl) { this.labEl = document.createElement('div'); this.labEl.className = 'labels'; this.hud.insertBefore(this.labEl, this.hud.firstChild); }
    if (this.labList !== list) { this.labList = list; this.labEl.innerHTML = (list || []).map(l => `<span>${esc(l.text)}</span>`).join(''); }
    if (!list) return;
    const kids = this.labEl.children;
    for (let i = 0; i < list.length; i++) { const p = toScreen(list[i].x, list[i].y); kids[i].style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -50%)`; }
  }

  // aparté du laborantin, écrit à la main dans un coin de l'écran
  // k (0..1) : à quel point la main qui écrit n'est plus tout à fait la sienne ; l'écriture penche, bégaie, s'effiloche
  aside(text, dur = 7500, k = 0) {
    const e = this.hud.querySelector('.aside');
    clearTimeout(this.asideT);
    if (k > 0.3) {
      let out = '', seed = text.length * 7 + 3; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (const ch of text) { out += ch; if (/[a-zéèêàùç]/i.test(ch) && rnd() < (k - 0.3) * 0.22) out += ch; if (ch === ' ' && rnd() < (k - 0.5) * 0.3) out += ' '; }
      text = k > 0.85 ? out.toLowerCase().replace(/[.,]/g, '') : out;
    }
    e.style.fontStyle = k > 0.3 ? 'italic' : ''; e.style.letterSpacing = k > 0.3 ? (k * 0.08).toFixed(3) + 'em' : ''; e.style.color = k > 0.3 ? `rgb(${Math.round(217 + 30 * k)}, ${Math.round(210 - 10 * k)}, ${Math.round(189 - 90 * k)})` : '';
    e.textContent = text; e.classList.add('on');
    this.asideT = setTimeout(() => e.classList.remove('on'), dur);
  }

  hint(text, dur = 7000) {
    text = tactile(text);
    clearTimeout(this.hintT);
    this.hintEl.textContent = text; this.hintEl.classList.add('on');
    this.hintT = setTimeout(() => this.hintEl.classList.remove('on'), dur);
  }
  toast(x, y, text, color) {
    // le même message au même endroit (des veines qui cèdent l'une après l'autre) ne s'empile pas : il se ravive et se compte
    const now = performance.now();
    this.recent = (this.recent || []).filter(r => r.e.isConnected && now - r.t < 2400);
    const same = this.recent.find(r => r.text === text && Math.hypot(r.x - x, r.y - y) < 160);
    if (same) {
      same.n++; same.t = now; same.e.textContent = `${text} ×${same.n}`;
      same.e.style.animation = 'none'; void same.e.offsetWidth; same.e.style.animation = '';
      clearTimeout(same.k); same.k = setTimeout(() => same.e.remove(), 2700);
      return;
    }
    // deux messages différents trop proches : le second se pose au-dessus
    for (const r of this.recent) if (Math.abs(r.x - x) < 170 && Math.abs(r.y - y) < 26) y = r.y - 28;
    const e = document.createElement('div'); e.className = 'toast'; e.textContent = text;
    e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.color = color;
    this.toasts.appendChild(e);
    const rec = { e, text, x, y, t: now, n: 1, k: setTimeout(() => e.remove(), 2700) }; this.recent.push(rec);
  }
  banner(text, color) {
    const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; e.style.color = color;
    this.toasts.appendChild(e); setTimeout(() => e.remove(), 3500);
  }
}
