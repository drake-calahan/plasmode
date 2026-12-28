// Un document factice, pour essayer sous Node ce qu'une page fait de son DOM (le bandeau et les feuilles de hud.js) :
// des éléments qui gardent leurs enfants, leur texte, leur style, leurs attributs et leurs écouteurs, et rien d'autre.
// Pas de mise en page : la taille d'un texte se lit dans la feuille de style, la place d'un élément dans son style.

class Element {
  constructor(tag, document) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = document;
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.attributs = new Map();
    this.ecouteurs = new Map();
    this.className = '';
    this.hidden = false;
    this.tabIndex = 0;
    this.ecritures = 0;     // nombre d'écritures du texte : un test vérifie qu'un texte inchangé n'est pas réécrit
    this.texte = '';
    this.contexte = null;
  }
  get textContent() { return this.texte + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { for (const c of this.children) c.parentNode = null; this.children = []; this.texte = String(v); this.ecritures++; }
  appendChild(e) { if (e.parentNode) e.parentNode.removeChild(e); this.children.push(e); e.parentNode = this; return e; }
  removeChild(e) { const k = this.children.indexOf(e); if (k >= 0) this.children.splice(k, 1); e.parentNode = null; return e; }
  replaceChildren(...l) { for (const c of this.children) c.parentNode = null; this.children = []; this.texte = ''; for (const e of l) this.appendChild(e); }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  get firstChild() { return this.children[0] ?? null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; const k = p.children.indexOf(this); return p.children[k + 1] ?? null; }
  insertBefore(e, ref) {
    if (ref === null || ref === undefined) return this.appendChild(e);
    if (e.parentNode) e.parentNode.removeChild(e);
    const k = this.children.indexOf(ref); this.children.splice(k < 0 ? this.children.length : k, 0, e); e.parentNode = this; return e;
  }
  /** Le premier descendant qui porte l'attribut d'un sélecteur « [nom=valeur] » (le seul sélecteur que les modules emploient). */
  querySelector(selecteur) {
    const m = /^\[([\w-]+)=["']?([^"'\]]+)["']?\]$/.exec(selecteur);
    if (!m) throw new Error(`document factice : sélecteur ${selecteur}`);
    const cherche = e => { for (const c of e.children) { if (c.getAttribute && c.getAttribute(m[1]) === m[2]) return c; const r = c.children ? cherche(c) : null; if (r) return r; } return null; };
    return cherche(this);
  }
  setAttribute(n, v) { this.attributs.set(n, String(v)); }
  getAttribute(n) { return this.attributs.has(n) ? this.attributs.get(n) : null; }
  removeAttribute(n) { this.attributs.delete(n); }
  addEventListener(type, f) { if (!this.ecouteurs.has(type)) this.ecouteurs.set(type, []); this.ecouteurs.get(type).push(f); }
  removeEventListener(type, f) { const l = this.ecouteurs.get(type); if (l) { const k = l.indexOf(f); if (k >= 0) l.splice(k, 1); } }
  blur() {}
  // une toile : un contexte 2D qui note ses appels
  getContext(genre) {
    if (this.tagName !== 'CANVAS' || genre !== '2d') return null;
    if (!this.contexte) {
      const appels = [];
      this.contexte = new Proxy({ appels, canvas: this }, {
        get(cible, nom) {
          if (nom in cible) return cible[nom];
          return (...args) => { appels.push([nom, ...args]); };
        },
        set(cible, nom, v) { cible[nom] = v; appels.push(['=' + String(nom), v]); return true; },
      });
    }
    return this.contexte;
  }
  /** Pour les tests : déclenche les écouteurs de `type` avec un événement fait de `ev`. */
  declencher(type, ev = {}) {
    const e = { type, target: this, currentTarget: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...ev };
    for (const f of [...(this.ecouteurs.get(type) ?? [])]) f(e);
    return e;
  }
}

// Un nœud de texte : son texte (data), compté comme une écriture quand il change ; sans attribut ni enfant.
class Texte {
  constructor(data, document) {
    this.nodeType = 3; this.ownerDocument = document; this.parentNode = null; this.children = []; this.hidden = false;
    this.className = ''; this.ecritures = 0; this.texte = ''; this.valeur = String(data);
  }
  get data() { return this.valeur; }
  set data(v) { this.valeur = String(v); this.ecritures++; }
  get textContent() { return this.valeur; }
  set textContent(v) { this.data = v; }
  getAttribute() { return null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
}

/** Un document factice : `createElement(tag)`, `createTextNode(texte)`, et `body`. */
export function creerDocument() {
  const document = { createElement: tag => new Element(tag, document), createTextNode: t => new Texte(t, document) };
  document.body = new Element('body', document);
  return document;
}

/** Les descendants de `racine` (elle comprise) pour lesquels `predicat(e)` est vrai, dans l'ordre du document. */
export function chercher(racine, predicat) {
  const l = [];
  const voir = e => { if (predicat(e)) l.push(e); for (const c of e.children) voir(c); };
  voir(racine);
  return l;
}

/** Le premier descendant dont l'attribut data-role vaut `role` (null sinon). */
export const role = (racine, r) => chercher(racine, e => e.getAttribute('data-role') === r)[0] ?? null;

/** Vrai si l'élément et tous ses parents jusqu'à la racine sont visibles (hidden faux). */
export function visible(e) {
  for (let x = e; x; x = x.parentNode) if (x.hidden) return false;
  return true;
}
