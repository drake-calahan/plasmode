// Simulation GPU de PLASMODE : agents (physarum multi-espèces), pistes, champ nourricier, odeurs.
import { program, tex, fbo, target, double, FULL_VS, bindTex } from './gl.js';

// Taille du monde en unités. Une boîte fait 1720 x 720 ; le laboratoire, deux fois plus dans chaque sens.
// Les textures gardent leur taille : seul change ce qu'elles couvrent.
export const BASE_W = 1720, BASE_H = 720;
export let SIM_W = BASE_W, SIM_H = BASE_H;
export function setWorld(k = 1) { SIM_W = BASE_W * k; SIM_H = BASE_H * k; }
// v2 : le monde est la maille du corps logique (cellules × unités par cellule), pas une boîte de 1720 × 720
export function setWorldSize(w, h) { SIM_W = w; SIM_H = h; }
export const NUT_W = 430, NUT_H = 180;     // champ nourricier (÷4)
export const LOW_W = 215, LOW_H = 90;      // densité lue par le CPU (÷8)
export const MAX_SRC = 64, MAX_WILL = 12, MAX_LIGHT = 4, SPAWN_N = 256, MAX_TOX = 12;
export const FLOW_W = 860, FLOW_H = 360;     // courants tracés (÷2) : un quadrant de l'atlas par espèce

const AGENT_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uTrail, uNutr, uWall, uSpawn, uScent, uFlow, uZone;   // uZone : R = froid, G = chaud
uniform vec2 uSim;
uniform float uDt, uSpawnP, uTime, uCombat;
uniform vec4 uSat;     // densité de saturation par espèce
uniform vec3 uFlowP[4];   // obéissance, force, accélération des courants, par espèce
uniform float uFrameF;   // numéro d'image, modulo 16384 (en flottant : pas d'entier non signé, voir rnd)
uniform vec4 uTraitA[4]; // vitesse, distance capteur, angle capteur, virage
uniform vec4 uTraitB[4]; // attaque, robustesse, faim, répulsion des autres
uniform vec4 uTraitC[4]; // gain odeur, agitation, résistance sel/lumière, régénération
uniform vec4 uWill[${MAX_WILL}];  // x, y, force (signe = attire/repousse), rayon
uniform vec4 uWillB[${MAX_WILL}]; // espèce, accélération, rayon intérieur libre, fraction obéissante
uniform int uWillN;
uniform vec4 uLight[${MAX_LIGHT}];  // x, y, angle, demi-ouverture
uniform vec4 uLightB[${MAX_LIGHT}]; // portée, puissance, -, -
uniform int uLightN;
uniform vec4 uDoom;   // faim supplémentaire par espèce (colonie décapitée)
uniform vec4 uToxin[${MAX_TOX}]; // x, y, rayon, puissance (nuage toxique qui épargne l'espèce x de uToxinB)
uniform vec4 uToxinB[${MAX_TOX}];
uniform int uToxinN;
uniform vec2 uFront;   // front de vapeur : abscisse, puissance (tout ce qui est à gauche est stérilisé)
uniform vec4 uKind;    // nature de chaque espèce : 0 colonie, 1 phage (vit sur la piste des autres, convertit ce qu'il tue)
uniform vec2 uPhage;   // probabilité de conversion, durée de vie d'un agent phage
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;

// Tirage au sort, en flottants seulement. Sur Adreno (téléphones Snapdragon), les entiers non signés du shader rendent 0 ;
// en 1.3.1 un sel flottant s'y ajoutait, mais tiré d'un sinus d'un grand nombre, presque le même pour tous les agents.
// Tous tiraient alors les mêmes nombres : les naissances n'avaient lieu que de loin en loin et la matière s'éteignait.
// Ici, le générateur de Wichmann et Hill (trois petites suites congruentielles, produits exacts sous 2^24 en précision haute),
// amorcé par une permutation modulo 289 de la position de l'agent et par le numéro d'image (sans quoi la suite de chaque
// agent se répétait toutes les 289 images et certaines places mortes ne renaissaient jamais), sans entier ni sinus.
float md(float a, float b){ float v = a - b*floor(a/b); v += v < 0.0 ? b : 0.0; v -= v >= b ? b : 0.0; return v; }
float perm(float x){ return md((x*34.0 + 1.0)*x, 289.0); }
vec3 gS;
float rnd(){ gS = vec3(md(gS.x*171.0, 30269.0), md(gS.y*172.0, 30307.0), md(gS.z*170.0, 30323.0)); return fract(gS.x/30269.0 + gS.y/30307.0 + gS.z/30323.0); }
void seedRnd(){
  float k = floor(gl_FragCoord.x) + floor(gl_FragCoord.y)*1024.0;
  float a = perm(md(k, 289.0)), b = perm(md(floor(k/289.0) + a, 289.0)), c = perm(md(floor(k/83521.0) + b + uFrameF, 289.0)), d = perm(md(uFrameF*7.0 + c, 289.0));
  gS = vec3(1.0 + md(a*289.0 + b + uFrameF*997.0, 30268.0), 1.0 + md(b*289.0 + c + uFrameF*911.0, 30306.0), 1.0 + md(c*289.0 + d + uFrameF*577.0, 30322.0));
  rnd(); rnd();
}

float sense(vec2 p, int s, float repel, float scentGain){
  vec2 uv = p/uSim;
  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) return -60.0;
  vec4 w = textureLod(uWall, uv, 0.0);
  if(w.r>0.5) return -60.0;
  vec4 t = textureLod(uTrail, uv, 0.0);
  float own = t[s];
  float oth = t.r+t.g+t.b+t.a-own;
  float sat = uSat[s];
  float v = log(1.0+min(own,sat)) - 0.9*max(0.0, own-sat) - repel*log(1.0+oth);
  v += scentGain * textureLod(uScent, uv, 0.0)[s];
  v -= w.g*3.0;
  return v;
}

void main(){
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  seedRnd();

  if(B.x < -0.5){
    oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w);
    float r1 = rnd(), r2 = rnd();
    if(r2 < uSpawnP){
      vec4 e = texelFetch(uSpawn, ivec2(int(r1*${SPAWN_N}.0), 0), 0);
      if(e.z > -0.5){
        float a = rnd()*6.2831853, rr = sqrt(rnd())*e.w;
        oA = vec4(e.xy + vec2(cos(a),sin(a))*rr, rnd()*6.2831853, 1.0);
        oB = vec4(e.z, 3.0, 0.0, rnd());
      }
    }
    return;
  }

  int s = int(B.x+0.5);
  vec4 ta = uTraitA[s], tb = uTraitB[s], tc = uTraitC[s];
  vec2 p = A.xy; float h = A.z, e = A.w;
  vec4 zone = textureLod(uZone, A.xy/uSim, 0.0);
  float speed = ta.x * (0.85 + 0.3*B.w) * (1.0 - 0.55*zone.r + 0.35*zone.g);   // le froid engourdit, la chaleur excite
  bool steered = false;

  // courants tracés (par le joueur comme par les rivales) : la matière qui s'y trouve suit la direction dessinée
  {
    vec3 fp = uFlowP[s];
    vec2 fuv = (clamp(p/uSim, 0.003, 0.997) + vec2(float(s & 1), float(s >> 1))) * 0.5;
    vec4 fl = textureLod(uFlow, fuv, 0.0);
    if(fl.z > 0.04 && fract(B.w*3.713) < fp.x){
      speed *= 1.0 + (fp.z-1.0)*min(1.0, fl.z*1.5);
      if(rnd() < min(1.0, fl.z*1.4)*fp.y){
        float want = atan(fl.y, fl.x);
        float diff = mod(want - h + 3.14159265, 6.2831853) - 3.14159265;
        h += clamp(diff, -ta.w*1.6, ta.w*1.6);
        steered = true;
      }
    }
  }

  for(int i=0;i<uWillN;i++){
    if(int(uWillB[i].x+0.5) != s) continue;
    if(fract(B.w*7.137) > uWillB[i].w) continue;
    vec2 d = uWill[i].xy - p; float dl = length(d); float R = uWill[i].w;
    bool attract = uWill[i].z > 0.0;
    // l'appel porte un peu au-delà de son cercle, en s'affaiblissant
    float reach = attract ? R*2.5 : R;
    if(dl < reach){
      float f = dl < R ? 1.0 - dl/R : 0.0;
      float k = dl < R ? 0.45+0.55*f : 0.2*(1.0-(dl-R)/(1.5*R));
      float str = abs(uWill[i].z);
      speed *= mix(1.0, uWillB[i].y, smoothstep(0.0,0.3,f));
      if(attract && dl < uWillB[i].z) continue;
      if(rnd() < str*k){
        float want = attract ? atan(d.y,d.x) : atan(-d.y,-d.x);
        float diff = mod(want - h + 3.14159265, 6.2831853) - 3.14159265;
        h += clamp(diff, -ta.w*1.6, ta.w*1.6);
        steered = true;
      }
    }
  }

  if(!steered){
    float sd = ta.y, sa = ta.z;
    float F = sense(p + vec2(cos(h),sin(h))*sd, s, tb.w, tc.x);
    float L = sense(p + vec2(cos(h+sa),sin(h+sa))*sd, s, tb.w, tc.x);
    float R = sense(p + vec2(cos(h-sa),sin(h-sa))*sd, s, tb.w, tc.x);
    if(F>L && F>R){ }
    else if(F<L && F<R){ h += (rnd()-0.5)*2.0*ta.w; }
    else if(L>R){ h += ta.w; }
    else { h -= ta.w; }
    if(max(F,max(L,R)) < 0.03 && min(F,min(L,R)) > -1.0) h += (rnd()-0.5)*0.8;
  }
  h += (rnd()-0.5)*tc.y;

  vec2 np = p + vec2(cos(h),sin(h))*speed*uDt;
  vec2 uv = np/uSim;
  vec4 w = textureLod(uWall, uv, 0.0);
  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0||w.r>0.5){
    np = p; h = rnd()*6.2831853; uv = p/uSim; w = textureLod(uWall, uv, 0.0);
  }

  vec4 t = textureLod(uTrail, uv, 0.0);
  float enemy = 0.0, enemyPh = 0.0, oth = 0.0; int phS = -1;
  for(int o=0;o<4;o++){
    if(o==s) continue;
    float a = t[o]*uTraitB[o].x;
    enemy += a; oth += t[o];
    if(uKind[o] > 0.5){ enemyPh += a; phS = o; }
  }
  bool phage = uKind[s] > 0.5;
  float dmg = enemy*uCombat/tb.y;
  float dmgPh = enemyPh*uCombat/tb.y;
  float harm = w.g*0.9/tc.z;
  for(int i=0;i<uLightN;i++){
    vec2 d = np - uLight[i].xy; float dl = length(d);
    if(dl < uLightB[i].x){
      float a = atan(d.y,d.x);
      float diff = abs(mod(a - uLight[i].z + 3.14159265, 6.2831853) - 3.14159265);
      harm += uLightB[i].y * smoothstep(uLight[i].w, uLight[i].w*0.6, diff) / tc.z;
    }
  }
  if(uFront.y > 0.0) harm += uFront.y * smoothstep(uFront.x, uFront.x - 36.0, np.x);
  for(int i=0;i<uToxinN;i++){
    if(int(uToxinB[i].x+0.5)==s) continue;
    float dl = distance(np, uToxin[i].xy);
    dmg += uToxin[i].w * smoothstep(uToxin[i].z, uToxin[i].z*0.4, dl) / (phage ? tc.z : tb.y);   // la toxine ignore la cuirasse du phage
  }
  float nutr = textureLod(uNutr, uv, 0.0)[s];
  float hunger = (tb.z + uDoom[s]) * (1.0 + 1.3*zone.g - 0.5*zone.r);   // au chaud on brûle vite, au froid on tient longtemps
  // le phage ne se nourrit que de la matière des autres ; passé son temps, il s'éteint
  float feed = phage ? smoothstep(0.08, 0.7, oth) : smoothstep(0.015, 0.08, nutr);
  if(phage && B.z > uPhage.y) hunger += 1.5;
  e -= uDt*(dmg + harm + hunger);
  e += uDt*tc.w*feed;
  e = min(e, 1.0);
  float flag = 0.0;
  float sp = float(s);
  float age = B.z + uDt;
  if(e <= 0.0){
    if(!phage && phS >= 0 && dmgPh > 0.5*(dmg+harm) && rnd() < uPhage.x){
      // dévoré par le phage : la matière change de camp
      sp = float(phS); e = 1.0; flag = 3.0; age = 0.0;
    } else { sp = -1.0; flag = (dmg+harm > hunger) ? 1.0 : 2.0; }
  }
  oA = vec4(np, h, e);
  oB = vec4(sp, flag, age, B.w);
}`;

const POINT_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB;
uniform vec2 uSim;
uniform int uAW;
uniform vec4 uDep;
uniform float uFxK;
out vec4 vCol; out vec4 vFx;
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  vec2 clip = A.xy/uSim*2.0-1.0;
  vCol = vec4(0.0); vFx = vec4(0.0);
  if(B.x > -0.5){
    int s = int(B.x+0.5);
    vCol[s] = uDep[s];
    if(B.y > 2.5) vFx.b = 0.5;
    vFx.a = (1.0 - A.w) * 0.06;   // la faim laisse une trace
  } else if(B.y > 0.5){
    if(B.y < 1.5) vFx.r = 1.0; else vFx.g = 1.0;
  } else clip = vec2(-5.0);
  vFx *= uFxK;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const POINT_FS = `#version 300 es
precision highp float;
in vec4 vCol; in vec4 vFx;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){ o0 = vCol; o1 = vFx; }`;

const DENS_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB;
uniform vec2 uSim;
uniform int uAW;
out vec4 vCol;
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 A = texelFetch(uA,id,0), B = texelFetch(uB,id,0);
  vec2 clip = A.xy/uSim*2.0-1.0;
  vCol = vec4(0.0);
  if(B.x > -0.5) vCol[int(B.x+0.5)] = 1.0; else clip = vec2(-5.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const DENS_FS = `#version 300 es
precision highp float;
in vec4 vCol; out vec4 o;
void main(){ o = vCol; }`;

const DIFFUSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail, uFx, uWall;
uniform vec4 uDecay; uniform float uDiff; uniform vec2 uInv;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uTrail,p,0), s = vec4(0.0);
  vec4 fc = texelFetch(uFx,p,0), fs = vec4(0.0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    s += texelFetch(uTrail,p+ivec2(x,y),0);
    fs += texelFetch(uFx,p+ivec2(x,y),0);
  }
  float wall = texture(uWall, gl_FragCoord.xy*uInv).r;
  o0 = mix(c, s/9.0, uDiff) * uDecay * (1.0 - step(0.5,wall));
  o1 = mix(fc, fs/9.0, 0.55) * vec4(0.90, 0.955, 0.90, 0.93);
}`;

const NUTR_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uN, uTrail;
uniform vec2 uSim, uTexel; // texel de la piste
uniform int uTaps;
uniform vec4 uLoss;
uniform vec4 uSrc[${MAX_SRC}]; // x, y, rayon, espèce
uniform int uSrcN;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 m = vec4(0.0);
  m = max(m, texelFetch(uN,p+ivec2(1,0),0)); m = max(m, texelFetch(uN,p+ivec2(-1,0),0));
  m = max(m, texelFetch(uN,p+ivec2(0,1),0)); m = max(m, texelFetch(uN,p+ivec2(0,-1),0));
  vec4 d = vec4(0.0);
  d = max(d, texelFetch(uN,p+ivec2(1,1),0)); d = max(d, texelFetch(uN,p+ivec2(-1,1),0));
  d = max(d, texelFetch(uN,p+ivec2(1,-1),0)); d = max(d, texelFetch(uN,p+ivec2(-1,-1),0));
  vec4 n = max(m*uLoss, d*pow(uLoss, vec4(1.4142)));
  vec4 tr = vec4(0.0);
  float half_ = float(uTaps-1)*0.5;
  for(int j=0;j<uTaps;j++) for(int i=0;i<uTaps;i++)
    tr += texture(uTrail, vUv + uTexel*2.0*vec2(float(i)-half_, float(j)-half_));
  tr /= float(uTaps*uTaps);
  n *= smoothstep(vec4(0.02), vec4(0.22), tr);
  vec2 pos = vUv*uSim;
  for(int i=0;i<uSrcN;i++){
    float dd = distance(pos, uSrc[i].xy);
    if(dd < uSrc[i].z){ int s = int(uSrc[i].w+0.5); n[s] = 1.0; }
  }
  o = n;
}`;

// peinture d'un courant : un segment épais, direction et force écrites dans la texture
const STROKE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uSim;
uniform vec4 uSeg;     // x0, y0, x1, y1
uniform vec3 uPaint;   // largeur, force, mode (0 trace, 1 efface)
out vec4 o;
void main(){
  vec2 p = vUv*uSim, a = uSeg.xy, b = uSeg.zw, ab = b-a;
  float t = clamp(dot(p-a, ab)/max(dot(ab,ab), 1e-4), 0.0, 1.0);
  float d = distance(p, a+ab*t);
  if(d > uPaint.x) discard;
  if(uPaint.z > 0.5){ o = vec4(0.0); return; }
  vec2 dir = normalize(ab + vec2(1e-5, 0.0));
  o = vec4(dir, uPaint.y, 1.0);
}`;
const FADE_FS = `#version 300 es
precision highp float;
uniform vec4 uK; out vec4 o;
void main(){ o = uK; }`;

// vision : ce que la matière du joueur éclaire (R, s'étend puis retombe) et ce qu'elle a déjà exploré (G, reste)
const VISION_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uV, uTrail;
uniform vec2 uSim, uTexel;
uniform vec4 uSrc[${MAX_SRC}];
uniform int uSrcN;
uniform vec3 uEye[6];
uniform int uEyeN;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uV, p, 0);
  float m = max(max(texelFetch(uV,p+ivec2(1,0),0).r, texelFetch(uV,p+ivec2(-1,0),0).r), max(texelFetch(uV,p+ivec2(0,1),0).r, texelFetch(uV,p+ivec2(0,-1),0).r));
  float d = max(max(texelFetch(uV,p+ivec2(1,1),0).r, texelFetch(uV,p+ivec2(-1,1),0).r), max(texelFetch(uV,p+ivec2(1,-1),0).r, texelFetch(uV,p+ivec2(-1,-1),0).r));
  float tr = 0.25*(texture(uTrail, vUv+uTexel*vec2(-2.0,-2.0)).r + texture(uTrail, vUv+uTexel*vec2(2.0,-2.0)).r + texture(uTrail, vUv+uTexel*vec2(-2.0,2.0)).r + texture(uTrail, vUv+uTexel*vec2(2.0,2.0)).r);
  float src = smoothstep(0.02, 0.2, tr);
  vec2 pos = vUv*uSim;
  for(int i=0;i<uSrcN;i++){ if(int(uSrc[i].w+0.5)==0 && distance(pos, uSrc[i].xy) < uSrc[i].z*2.2) src = 1.0; }
  for(int i=0;i<uEyeN;i++){ if(distance(pos, uEye[i].xy) < uEye[i].z*0.55) src = 1.0; }
  float v = max(src, max(m*0.945, d*0.925));
  v = max(v, c.r*0.985);
  o = vec4(v, max(c.g, v), 0.0, 1.0);
}`;

const SCENT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uSim;
uniform vec4 uNode[${MAX_SRC}]; // x, y, valeur, propriétaire (-1 neutre)
uniform int uNodeN;
uniform float uRange;
out vec4 o;
void main(){
  vec2 pos = vUv*uSim;
  vec4 v = vec4(0.0);
  for(int i=0;i<uNodeN;i++){
    float d = distance(pos, uNode[i].xy);
    float f = uNode[i].z * exp(-d/uRange);
    int ow = int(floor(uNode[i].w+0.5));
    for(int s=0;s<4;s++){ if(s!=ow) v[s] += f; }
  }
  o = v;
}`;

export class Sim {
  constructor(gl, agentsW = 1024, agentsH = 1024, R = 1) {
    this.gl = gl;
    this.R0 = R; this.TW = Math.round(BASE_W * R); this.TH = Math.round(BASE_H * R);
    this.AW = agentsW; this.AH = agentsH; this.N = agentsW * agentsH;
    const F = gl.FLOAT, HF = gl.HALF_FLOAT, NEAR = gl.NEAREST, LIN = gl.LINEAR;
    this.agents = double(gl, agentsW, agentsH, gl.RGBA32F, gl.RGBA, F, NEAR, 2);
    this.trail = double(gl, this.TW, this.TH, gl.RGBA16F, gl.RGBA, HF, LIN, 2); // [piste, fx]
    this.nutr = double(gl, NUT_W, NUT_H, gl.RGBA16F, gl.RGBA, HF, LIN, 1);
    this.scent = target(gl, NUT_W, NUT_H, gl.RGBA16F, gl.RGBA, HF, LIN, 1);
    // la densité s'accumule par mélange additif : en 32 bits cela demande EXT_float_blend, absent de bien des téléphones ; sinon 16 bits suffisent
    const blendF = !!gl.getExtension('EXT_float_blend');
    this.dens = target(gl, LOW_W, LOW_H, blendF ? gl.RGBA32F : gl.RGBA16F, gl.RGBA, blendF ? F : HF, NEAR, 1);
    this.vision = double(gl, NUT_W, NUT_H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN, 1);
    this.flow = target(gl, FLOW_W * 2, FLOW_H * 2, gl.RGBA16F, gl.RGBA, HF, LIN, 1);   // atlas 2x2 : espèce s dans le quadrant (s&1, s>>1)
    this.wall = tex(gl, BASE_W, BASE_H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN);
    this.zone = tex(gl, 4, 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, LIN, new Uint8Array(64));
    this.spawnTex = tex(gl, SPAWN_N, 1, gl.RGBA32F, gl.RGBA, F, NEAR);
    this.spawnData = new Float32Array(SPAWN_N * 4);

    this.pAgent = program(gl, FULL_VS, AGENT_FS, 'agent');
    this.pPoint = program(gl, POINT_VS, POINT_FS, 'point');
    this.pDens = program(gl, DENS_VS, DENS_FS, 'dens');
    this.pDiff = program(gl, FULL_VS, DIFFUSE_FS, 'diffuse');
    this.pNutr = program(gl, FULL_VS, NUTR_FS, 'nutr');
    this.pScent = program(gl, FULL_VS, SCENT_FS, 'scent');
    this.pStroke = program(gl, FULL_VS, STROKE_FS, 'stroke');
    this.pVision = program(gl, FULL_VS, VISION_FS, 'vision');
    this.pFade = program(gl, FULL_VS, FADE_FS, 'fade');
    this.vao = gl.createVertexArray();

    this.frame = 0;
    this.density = new Float32Array(LOW_W * LOW_H * 4);
    this.densityFresh = false;
    this.pbo = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, this.density.byteLength, gl.STREAM_READ);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sync = null;
    this.clear();
  }

  // finesse effective : texels de piste par unité de monde (dépend de la taille du monde en cours)
  get R() { return this.TW / SIM_W; }

  clear() {
    const gl = this.gl;
    const a = new Float32Array(this.N * 4), b = new Float32Array(this.N * 4);
    for (let i = 0; i < this.N; i++) { b[i * 4] = -1; b[i * 4 + 3] = Math.random(); }
    for (const t of [this.agents.a, this.agents.b]) {
      gl.bindTexture(gl.TEXTURE_2D, t.t[0]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, a);
      gl.bindTexture(gl.TEXTURE_2D, t.t[1]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, b);
    }
    gl.clearColor(0, 0, 0, 0);
    for (const f of [this.trail.a.f, this.trail.b.f, this.nutr.a.f, this.nutr.b.f, this.scent.f, this.dens.f, this.flow.f, this.vision.a.f, this.vision.b.f]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.density.fill(0);
    if (this.sync) { gl.deleteSync(this.sync); this.sync = null; }
  }

  // zones de température : un canvas (rouge = froid, vert = chaud) ou null pour aucune
  setZones(canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.zone);
    if (canvas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(64));
  }

  setWalls(canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.wall);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  // P : { dt, time, traitA/B/C (Float32Array 16), wills, willsB, willN, lights..., doom, toxin..., spawnP,
  //       src (Float32Array), srcN, nodes, nodeN, loss[4], decay[4], dep[4], diff, scentRange, nutrIters }
  step(P) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.frame++;

    // table des naissances
    gl.bindTexture(gl.TEXTURE_2D, this.spawnTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SPAWN_N, 1, gl.RGBA, gl.FLOAT, this.spawnData);

    // odeurs
    let pr = this.pScent;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scent.f);
    gl.viewport(0, 0, NUT_W, NUT_H);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform4fv(pr.u.uNode, P.nodes);
    gl.uniform1i(pr.u.uNodeN, P.nodeN);
    gl.uniform1f(pr.u.uRange, P.scentRange);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // champ nourricier
    pr = this.pNutr;
    gl.useProgram(pr.p);
    gl.viewport(0, 0, NUT_W, NUT_H);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform2f(pr.u.uTexel, 1 / this.TW, 1 / this.TH);
    gl.uniform1i(pr.u.uTaps, Math.max(2, Math.round(this.TW / NUT_W / 2)));
    gl.uniform4fv(pr.u.uLoss, P.loss);
    gl.uniform4fv(pr.u.uSrc, P.src);
    gl.uniform1i(pr.u.uSrcN, P.srcN);
    bindTex(gl, 1, this.trail.a.t[0], pr.u.uTrail);
    for (let i = 0; i < P.nutrIters; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.nutr.b.f);
      bindTex(gl, 0, this.nutr.a.t[0], pr.u.uN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.nutr.swap();
    }

    // vision du joueur (utile dans les boîtes obscures)
    if (P.dark) {
      pr = this.pVision;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.vision.b.f);
      gl.viewport(0, 0, NUT_W, NUT_H);
      bindTex(gl, 0, this.vision.a.t[0], pr.u.uV);
      bindTex(gl, 1, this.trail.a.t[0], pr.u.uTrail);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      gl.uniform2f(pr.u.uTexel, 1 / this.TW, 1 / this.TH);
      gl.uniform4fv(pr.u.uSrc, P.src);
      gl.uniform1i(pr.u.uSrcN, P.srcN);
      gl.uniform3fv(pr.u.uEye, P.eyes);
      gl.uniform1i(pr.u.uEyeN, P.eyeN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.vision.swap();
    }

    // courants : évaporation en place (mélange multiplicatif), effacements par espèce, puis nouveaux traits
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.flow.f);
    gl.viewport(0, 0, FLOW_W * 2, FLOW_H * 2);
    pr = this.pFade;
    gl.useProgram(pr.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.uniform4f(pr.u.uK, 1, 1, P.flowDecay, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    if (P.wipes.length) {
      gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
      for (const q of P.wipes) { gl.scissor((q & 1) * FLOW_W, (q >> 1) * FLOW_H, FLOW_W, FLOW_H); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.disable(gl.SCISSOR_TEST);
      P.wipes.length = 0;
    }
    if (P.strokes.length) {
      pr = this.pStroke;
      gl.useProgram(pr.p);
      gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
      for (const k of P.strokes) {
        const q = k[7] | 0;
        gl.viewport((q & 1) * FLOW_W, (q >> 1) * FLOW_H, FLOW_W, FLOW_H);
        gl.uniform4f(pr.u.uSeg, k[0], k[1], k[2], k[3]);
        gl.uniform3f(pr.u.uPaint, k[4], k[5], k[6]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      P.strokes.length = 0;
    }

    // agents
    pr = this.pAgent;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.agents.b.f);
    gl.viewport(0, 0, this.AW, this.AH);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    bindTex(gl, 2, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 3, this.nutr.a.t[0], pr.u.uNutr);
    bindTex(gl, 4, this.wall, pr.u.uWall);
    bindTex(gl, 5, this.spawnTex, pr.u.uSpawn);
    bindTex(gl, 6, this.scent.t[0], pr.u.uScent);
    bindTex(gl, 7, this.flow.t[0], pr.u.uFlow);
    bindTex(gl, 8, this.zone, pr.u.uZone);
    gl.uniform3fv(pr.u.uFlowP, P.flowP);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1f(pr.u.uDt, P.dt);
    gl.uniform1f(pr.u.uTime, P.time);
    gl.uniform1f(pr.u.uSpawnP, P.spawnP);
    gl.uniform4fv(pr.u.uSat, P.sat);
    gl.uniform1f(pr.u.uCombat, P.combat);
    gl.uniform1f(pr.u.uFrameF, this.frame % 16384);
    gl.uniform4fv(pr.u.uTraitA, P.traitA);
    gl.uniform4fv(pr.u.uTraitB, P.traitB);
    gl.uniform4fv(pr.u.uTraitC, P.traitC);
    gl.uniform4fv(pr.u.uWill, P.wills);
    gl.uniform4fv(pr.u.uWillB, P.willsB);
    gl.uniform1i(pr.u.uWillN, P.willN);
    gl.uniform4fv(pr.u.uLight, P.lights);
    gl.uniform4fv(pr.u.uLightB, P.lightsB);
    gl.uniform1i(pr.u.uLightN, P.lightN);
    gl.uniform4fv(pr.u.uToxin, P.toxins);
    gl.uniform4fv(pr.u.uToxinB, P.toxinsB);
    gl.uniform1i(pr.u.uToxinN, P.toxinN);
    gl.uniform4fv(pr.u.uDoom, P.doom);
    gl.uniform4fv(pr.u.uKind, P.kind);
    gl.uniform2f(pr.u.uFront, P.front[0], P.front[1]);
    gl.uniform2f(pr.u.uPhage, P.phageConv, P.phageLife);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.agents.swap();

    // dépôt
    pr = this.pPoint;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.a.f);
    gl.viewport(0, 0, this.TW, this.TH);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1i(pr.u.uAW, this.AW);
    gl.uniform4fv(pr.u.uDep, P.dep);
    gl.uniform1f(pr.u.uFxK, this.R * this.R * 1048576 / this.N);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.disable(gl.BLEND);

    // diffusion / évaporation
    pr = this.pDiff;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.b.f);
    bindTex(gl, 0, this.trail.a.t[0], pr.u.uTrail);
    bindTex(gl, 1, this.trail.a.t[1], pr.u.uFx);
    bindTex(gl, 2, this.wall, pr.u.uWall);
    gl.uniform4fv(pr.u.uDecay, P.decay);
    gl.uniform2f(pr.u.uInv, 1 / this.TW, 1 / this.TH);
    gl.uniform1f(pr.u.uDiff, P.diff);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.trail.swap();

    this._readback();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  _readback() {
    const gl = this.gl;
    if (this.sync) {
      const st = gl.clientWaitSync(this.sync, 0, 0);
      if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED) {
        gl.deleteSync(this.sync); this.sync = null;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.density);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        this.densityFresh = true;
      }
      return;
    }
    if (this.frame % 5 !== 0) return;
    const pr = this.pDens;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dens.f);
    gl.viewport(0, 0, LOW_W, LOW_H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
    bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
    gl.uniform2f(pr.u.uSim, SIM_W, SIM_H);
    gl.uniform1i(pr.u.uAW, this.AW);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.readPixels(0, 0, LOW_W, LOW_H, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
}

// ======================================================================================================================
// v2 — LA PEAU : la matière visible est la traînée d'agents Physarum libres, ceux de la v1 (trois capteurs, rotation vers la
// piste la plus forte, fuite au-delà de la saturation, dépôt, diffusion, évaporation). Le corps logique (src/v2/reseau.js) ne
// leur sert qu'à trois choses, que le pilote (src/v2/peau.js) décrit dans de petites textures à la résolution de la maille :
//   le masque   aucun agent ni dépôt hors des cellules vivantes (union de disques autour des cellules et de bandes entre deux
//               cellules vivantes voisines, diagonales comprises, un peu plus larges le long des grosses veines) ; les agents
//               naissent dans le corps, et seulement là ;
//   l'attrait   un faible biais vers l'axe des veines, qui croît avec D (une colline basse, invisible, que flairent les capteurs) ;
//               avec un poids de naissance qui croît de même : les troncs sont des faisceaux denses, les capillaires des réseaux
//               fins, le tissu une dentelle sans direction ;
//   le flux     il module la vitesse des agents (plus vite vers l'aval, au rythme du pouls) et leur dépôt (une onde part de
//               l'amont à chaque battement et avive le dépôt sur son passage).
// Une passe « champ », une fois par tic logique, tire du corps ces trois choses dans le plan affiché (4 texels par cellule) ; un pas
// de peau fait trois passes (agents, dépôt, diffusion), comme la v1. La composition (src/render.js) montre la piste telle quelle,
// avec la courbe de tons de la v1. Rien de ce que calcule la carte graphique ne retourne à la logique.
//
// Les ondes (Peau.P.ondes) : l'affichage courbe la maille par quatre vagues transverses tirées à la graine. Un point affiché q
// montre le point logique logique(q) = q + ecart(q) ; ecran(p) en est l'inverse (Newton, trois pas). Le champ, la piste et les
// agents sont dans le plan affiché ; seul le champ lit le corps, en logique(q). Le pilote fait exactement les mêmes calculs
// (versLogique, versEcran) pour l'interface. Demande uOndes.
export const ONDES_GLSL = `
uniform vec4 uOndes[4];          // nombre d'onde (x, y, par unité de monde), phase, amplitude (unités de monde) ; déplacement transverse
vec2 ecart(vec2 q){
  vec2 d = vec2(0.0);
  for(int j = 0; j < 4; j++){
    vec4 o = uOndes[j];
    if(o.w == 0.0) continue;
    d += o.w*vec2(-o.y, o.x)*inversesqrt(dot(o.xy, o.xy))*sin(dot(o.xy, q) + o.z);
  }
  return d;
}
vec2 logique(vec2 q){ return q + ecart(q); }
// la jacobienne de logique() en q : une direction affichée u montre la direction logique J u
mat2 jacLogique(vec2 q){
  mat2 J = mat2(1.0);
  for(int j = 0; j < 4; j++){
    vec4 o = uOndes[j];
    if(o.w == 0.0) continue;
    vec2 e = o.w*vec2(-o.y, o.x)*inversesqrt(dot(o.xy, o.xy));
    J += outerProduct(e*cos(dot(o.xy, q) + o.z), o.xy);
  }
  return J;
}
vec2 ecran(vec2 p){
  vec2 q = p - ecart(p);
  for(int it = 0; it < 3; it++){
    vec2 d = vec2(0.0); mat2 J = mat2(1.0);
    for(int j = 0; j < 4; j++){
      vec4 o = uOndes[j];
      if(o.w == 0.0) continue;
      vec2 e = o.w*vec2(-o.y, o.x)*inversesqrt(dot(o.xy, o.xy));
      float ph = dot(o.xy, q) + o.z;
      d += e*sin(ph);
      J += outerProduct(e*cos(ph), o.xy);
    }
    q -= inverse(J)*(q + d - p);
  }
  return q;
}
`;

// La passe « champ » : pour chaque texel du plan affiché (4 par cellule), le point logique p qu'il montre, puis, à partir des
// cellules d'un carré de 4 × 4 autour de p : la distance signée au masque (disques des cellules vivantes, bandes entre voisines
// vivantes), l'attrait de la veine la plus attirante à portée (profil (1 − u²)², hauteur selon son niveau), le poids de naissance,
// la jeunesse ; le flux net (direction affichée, intensité) et la distance de l'onde du pouls, pondérés par la présence des cellules.
const PEAU_CHAMP_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform sampler2D uCorps, uAretes, uFlux, uDentelle, uOnde;
uniform vec2 uSim, uMaille;
uniform float uCell;
uniform vec4 uMasque;    // rayon d'une cellule, demi-largeur d'un lien, élargissement d'un tronc franc (cellules), douceur du bord (cellules)
uniform vec4 uAttrait;   // hauteur de la veine la plus fine, demi-largeur du profil (cellules), -, plateau (0 : une cloche)
uniform vec4 uPoids;     // poids de naissance : tissu, veine la plus fine, tronc franc, -
uniform vec2 uElargi;    // l'élargissement d'une veine selon son niveau : nul sous x, plein au-dessus de y (en douceur) ; y ≤ x : le niveau
layout(location=0) out vec4 o0;   // R masque · G attrait · B poids de naissance · A jeunesse
layout(location=1) out vec4 o1;   // RG flux net affiché (direction × intensité, 0..1) · B distance de l'onde (unités) · A intensité du flux
${ONDES_GLSL}
float gSd, gAtt, gPr, gNiv;
// le rayon du masque (cellules) est borné : rien ne déborde de plus de RMAX − 0,5 = 1,45 cellule du carré d'une cellule vivante (C4)
const float RMAX = 1.95;
float elargi(float niv){ return niv <= 0.0 ? 0.0 : uElargi.y > uElargi.x ? smoothstep(uElargi.x, uElargi.y, niv) : niv; }
void attire(float d, float niv){
  float hw = uAttrait.y + uMasque.z*elargi(niv), u = d/hw;
  if(u >= 1.0) return;
  // une cloche (1 − u²)², qui rassemble les agents sur l'axe ; ou une bande plate à bords raides (plateau > 0), où ils restent
  // sans converger : la veine devient un faisceau de brins, pas un fil ; ou (plateau < 0) deux rails à u = −plateau de part et
  // d'autre de l'axe : une veine large devient une échelle (deux brins et des barreaux), une veine étroite un seul brin
  float pr = uAttrait.w > 0.0 ? 1.0 - smoothstep(uAttrait.w, 1.0, u)
           : uAttrait.w < 0.0 ? 1.0 - smoothstep(0.0, 0.4, abs(u + uAttrait.w)) : (1.0 - u*u)*(1.0 - u*u);
  float h = uAttrait.x + (1.0 - uAttrait.x)*niv;
  if(pr*h > gAtt){ gAtt = pr*h; gPr = pr; gNiv = niv; }
}
void lien(vec2 g, vec2 a, vec2 b, float pa, float pb, float code){
  if(pa < 0.02 || pb < 0.02) return;
  vec2 ba = b - a, ga = g - a;
  float d = length(ga - ba*clamp(dot(ga, ba)/dot(ba, ba), 0.0, 1.0));
  float A = floor(code), niv = A > 0.5 ? (A - 1.0)/254.0 : -1.0;
  gSd = min(gSd, d - min(uMasque.y*min(pa, pb) + elargi(niv)*uMasque.z, RMAX));
  if(niv >= 0.0) attire(d, niv);
}
void main(){
  vec2 q = vUv*uSim, p = logique(q);
  vec2 g = p/uCell - 0.5;
  ivec2 c0 = ivec2(floor(g)), mx = ivec2(uMaille) - 1;
  // presque tout le plan est hors du corps : quatre lectures bilinéaires de la présence couvrent le carré de 4 × 4 cellules
  vec2 iu = 1.0/uMaille;
  float tot = texture(uDentelle, (vec2(c0) + vec2(0.0, 0.0))*iu).r + texture(uDentelle, (vec2(c0) + vec2(2.0, 0.0))*iu).r
            + texture(uDentelle, (vec2(c0) + vec2(0.0, 2.0))*iu).r + texture(uDentelle, (vec2(c0) + vec2(2.0, 2.0))*iu).r;
  if(tot < 0.004){ o0 = vec4(0.0); o1 = vec4(0.0); return; }
  float P[25];
  for(int y = 0; y < 5; y++) for(int x = 0; x < 5; x++){
    ivec2 c = c0 + ivec2(x - 1, y - 1);
    P[y*5 + x] = (c.x < 0 || c.y < 0 || c.x > mx.x || c.y > mx.y) ? 0.0 : texelFetch(uDentelle, c, 0).r;
  }
  gSd = 9.0; gAtt = 0.0; gPr = 0.0; gNiv = 0.0;
  for(int y = 0; y < 4; y++) for(int x = 0; x < 4; x++){
    float pc = P[y*5 + x];
    if(pc < 0.02) continue;
    ivec2 c = c0 + ivec2(x - 1, y - 1);
    vec2 a = vec2(c);
    float S = texelFetch(uCorps, c, 0).g*255.0, niv = S > 0.5 ? (S - 1.0)/254.0 : -1.0;
    float dn = length(g - a);
    gSd = min(gSd, dn - min(uMasque.x*pc + elargi(niv)*uMasque.z, RMAX));
    if(niv >= 0.0) attire(dn, niv);
    vec4 e = texelFetch(uAretes, c, 0);
    lien(g, a, a + vec2(1.0, 0.0), pc, P[y*5 + x + 1], e.r);
    lien(g, a, a + vec2(0.0, 1.0), pc, P[(y + 1)*5 + x], e.g);
    lien(g, a, a + vec2(1.0, 1.0), pc, P[(y + 1)*5 + x + 1], e.b);
    if(x > 0) lien(g, a, a + vec2(-1.0, 1.0), pc, P[(y + 1)*5 + x - 1], e.a);      // (depuis la colonne de gauche, trop loin pour compter)
  }
  float m = smoothstep(uMasque.w, -uMasque.w, gSd);
  // poids de naissance : le tissu, et au-dessus le profil de la veine la plus attirante
  float vw = uPoids.y + (uPoids.z - uPoids.y)*gNiv;
  float w = m*(uPoids.x + max(0.0, vw - uPoids.x)*gPr);
  // les quatre cellules autour de p, pondérées par la présence (une cellule morte ne tire pas l'onde ni le flux vers zéro)
  vec2 f = g - vec2(c0);
  float w00 = (1.0 - f.x)*(1.0 - f.y)*P[6], w10 = f.x*(1.0 - f.y)*P[7], w01 = (1.0 - f.x)*f.y*P[11], w11 = f.x*f.y*P[12];
  float ws = w00 + w10 + w01 + w11;
  vec4 fl = vec4(0.0); float od = 0.0;
  if(ws > 1e-4){
    ivec2 c10 = min(c0 + ivec2(1, 0), mx), c01 = min(c0 + ivec2(0, 1), mx), c11 = min(c0 + ivec2(1, 1), mx), cc = max(c0, ivec2(0));
    fl = (w00*texelFetch(uFlux, cc, 0) + w10*texelFetch(uFlux, c10, 0) + w01*texelFetch(uFlux, c01, 0) + w11*texelFetch(uFlux, c11, 0))/ws;
    od = (w00*texelFetch(uOnde, cc, 0).r + w10*texelFetch(uOnde, c10, 0).r + w01*texelFetch(uOnde, c01, 0).r + w11*texelFetch(uOnde, c11, 0).r)/ws;
  }
  vec2 fd = (fl.rg*255.0 - 128.0)/63.5;
  float fk = length(fd);
  vec2 dir = fk > 1e-3 ? fd/fk : vec2(0.0);
  // une direction logique v s'affiche selon J⁻¹ v (J : jacobienne de logique)
  vec2 da = inverse(jacLogique(q))*dir; float la = length(da); if(la > 1e-4) da /= la;
  o0 = vec4(m, gAtt*m, w, fl.a*m);
  o1 = vec4(da*fl.b, od, fl.b);
}`;

// Les agents. État : A = x, y (plan affiché, unités de monde), cap, -; B = état (−1 place libre, 0 en vie), drapeaux (4 né sur une
// cellule jeune), âge, tempérament (fixe, tiré à la création : il varie la vitesse et la durée de vie de chaque place).
const PEAU_AGENT_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uTrail, uChamp0, uChamp1;
uniform vec2 uSim;               // taille du monde (unités)
uniform float uDt, uFrameF;
uniform float uLignes;           // lignes de places actives : au-delà, une place est libérée (la fenêtre rétrécit)
uniform vec4 uBoite;             // boîte englobante du corps affiché : x, y, largeur, hauteur
uniform vec4 uNaitre;            // probabilité de naissance, -, sursaut au front, -
uniform vec4 uPouls;             // battement du courant (−1..1), -, -, systole
uniform vec4 uAgent;             // vitesse, distance du capteur, angle du capteur, virage
uniform vec4 uAgent2;            // agitation, saturation, durée de vie (s), ce que lit un capteur hors du masque
uniform vec4 uAttrait;           // -, -, poids de l'attrait dans ce que flaire un agent, -
uniform vec4 uCourant;           // biais de cap vers l'aval, élan vers l'aval, -, -
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
// Tirage au sort en flottants seulement (voir AGENT_FS : pas d'entier non signé sur certaines puces de téléphone). Le pas de 4096 évite
// que deux agents d'une même ligne partagent leur suite quand la texture fait 2048 de large.
float md(float a, float b){ float v = a - b*floor(a/b); v += v < 0.0 ? b : 0.0; v -= v >= b ? b : 0.0; return v; }
float perm(float x){ return md((x*34.0 + 1.0)*x, 289.0); }
vec3 gS;
float rnd(){ gS = vec3(md(gS.x*171.0, 30269.0), md(gS.y*172.0, 30307.0), md(gS.z*170.0, 30323.0)); return fract(gS.x/30269.0 + gS.y/30307.0 + gS.z/30323.0); }
void seedRnd(){
  float k = floor(gl_FragCoord.x) + floor(gl_FragCoord.y)*4096.0;
  float a = perm(md(k, 289.0)), b = perm(md(floor(k/289.0) + a, 289.0)), c = perm(md(floor(k/83521.0) + b + uFrameF, 289.0)), d = perm(md(uFrameF*7.0 + c, 289.0));
  gS = vec3(1.0 + md(a*289.0 + b + uFrameF*997.0, 30268.0), 1.0 + md(b*289.0 + c + uFrameF*911.0, 30306.0), 1.0 + md(c*289.0 + d + uFrameF*577.0, 30322.0));
  rnd(); rnd();
}
// ce que flaire un capteur : sa piste, comme en v1 (au-delà de la saturation il la fuit : des mailles, pas des boudins), et un peu
// l'attrait des veines ; hors du masque, uAgent2.w (un mur qu'on fuit de loin s'il est très négatif ; 0 : un vide qu'on longe)
float sense(vec2 p){
  vec2 uv = p/uSim;
  vec4 c = textureLod(uChamp0, uv, 0.0);
  if(c.r < 0.5) return uAgent2.w;
  float own = textureLod(uTrail, uv, 0.0).r, sat = uAgent2.y;
  return log(1.0 + min(own, sat)) - 0.9*max(0.0, own - sat) + uAttrait.z*c.g;
}
void main(){
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 A = texelFetch(uA, id, 0), B = texelFetch(uB, id, 0);
  if(gl_FragCoord.y >= uLignes){ oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w); return; }
  seedRnd();

  if(B.x < -0.5){
    // place libre : un point tiré dans la boîte du corps ; on y naît selon le poids de naissance du point (nul hors du masque) et sa
    // jeunesse. On tire d'abord, on lit ensuite : la plupart des places libres renoncent sans rien lire
    oA = A; oB = vec4(-1.0, 0.0, 0.0, B.w);
    float u = rnd(), k = uNaitre.x;
    if(u >= k*(1.0 + uNaitre.z)) return;
    vec2 p = uBoite.xy + vec2(rnd(), rnd())*uBoite.zw;
    vec4 c = textureLod(uChamp0, p/uSim, 0.0);
    if(c.r >= 0.5 && u < k*c.b*(1.0 + uNaitre.z*c.a)){
      oA = vec4(p, rnd()*6.2831853, 1.0);
      oB = vec4(0.0, c.a > 0.3 ? 4.0 : 0.0, 0.0, B.w);
    }
    return;
  }

  vec2 p = A.xy; float h = A.z;
  float flag = mod(floor(B.y + 0.001), 8.0) >= 4.0 ? 4.0 : 0.0;
  // physarum, comme la v1 : trois capteurs, on tourne vers le plus fort
  float sd = uAgent.y, sa = uAgent.z, tw = uAgent.w;
  float F = sense(p + vec2(cos(h), sin(h))*sd);
  float L = sense(p + vec2(cos(h + sa), sin(h + sa))*sd);
  float R = sense(p + vec2(cos(h - sa), sin(h - sa))*sd);
  if(F > L && F > R){ }
  else if(F < L && F < R){ h += (rnd() - 0.5)*2.0*tw; }
  else if(L > R){ h += tw; }
  else { h -= tw; }
  if(max(F, max(L, R)) < 0.03 && min(F, min(L, R)) > -1.0) h += (rnd() - 0.5)*0.8;
  h += (rnd() - 0.5)*uAgent2.x;
  // le flux net, au rythme du pouls : un léger biais de cap vers l'aval, et l'élan (plus vite vers l'aval, moins vite vers l'amont)
  float speed = uAgent.x*(0.85 + 0.3*fract(B.w*13.7));
  vec4 c1 = textureLod(uChamp1, p/uSim, 0.0);
  float fk = length(c1.rg);
  if(fk > 0.02){
    float kq = min(1.0, fk*1.5), fa = atan(c1.g, c1.r);
    float dh = mod(fa - h + 3.14159265, 6.2831853) - 3.14159265;
    h += clamp(dh, -tw, tw)*uCourant.x*max(uPouls.x, 0.0)*kq;
    speed *= max(0.2, 1.0 + uCourant.y*kq*uPouls.x*cos(fa - h));
  }
  vec2 np = p + vec2(cos(h), sin(h))*speed*uDt;
  // le bord du masque, comme un mur de la v1 : on reste sur place et on repart dans une direction tirée au sort
  if(textureLod(uChamp0, np/uSim, 0.0).r < 0.5){ np = p; h = rnd()*6.2831853; }
  float age = B.z + uDt, sp = 0.0;
  // hors du masque (le corps s'est retiré de sous l'agent), passé son temps : la place se libère, sans rien déposer
  if(textureLod(uChamp0, np/uSim, 0.0).r < 0.5 || age > uAgent2.z*(0.6 + 0.8*fract(B.w*17.31))){ sp = -1.0; flag = 0.0; }
  oA = vec4(np, h, 1.0);
  oB = vec4(sp, flag, age, B.w);
}`;

// dépôt : un point par agent en vie, avivé par l'onde du pouls là où elle passe
const PEAU_POINT_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uChamp1;
uniform vec2 uSim;
uniform int uAW;
uniform vec4 uDep;        // dépôt d'un agent, surcroît au plein débit (le flux net de la cellule), surcroît d'un agent né sur une cellule
                          // jeune (il décroît avec son âge), durée de ce surcroît (s)
uniform vec4 uPulsation;  // l'onde du pouls : nombre d'onde, phase (ω t), netteté, amplitude
uniform vec4 uPulsK;      // surcroît de dépôt sur l'onde, -, -, -
out float vDep;
void main(){
  ivec2 id = ivec2(gl_VertexID % uAW, gl_VertexID / uAW);
  vec4 B = texelFetch(uB, id, 0);
  vDep = 0.0;
  gl_PointSize = 1.0;
  if(B.x < -0.5){ gl_Position = vec4(-5.0, -5.0, 0.0, 1.0); return; }     // place libre : rien à déposer
  vec4 A = texelFetch(uA, id, 0);
  vec4 c1 = textureLod(uChamp1, A.xy/uSim, 0.0);
  float pu = uPulsation.w > 0.0 ? pow(0.5 + 0.5*sin(c1.b*uPulsation.x - uPulsation.y), uPulsation.z)*uPulsation.w*c1.a : 0.0;
  // un agent né sur une cellule jeune (drapeau 4) dépose davantage le temps de sa jeunesse : la pointe qui pousse s'allume (C7)
  float jeune = mod(floor(B.y + 0.001), 8.0) >= 4.0 ? max(0.0, 1.0 - B.z/max(uDep.w, 1e-3)) : 0.0;
  vDep = uDep.x*(1.0 + uDep.y*c1.a)*(1.0 + uPulsK.x*pu)*(1.0 + uDep.z*jeune);
  gl_Position = vec4(A.xy/uSim*2.0 - 1.0, 0.0, 1.0);
}`;
const PEAU_POINT_FS = `#version 300 es
precision highp float;
in float vDep;
out vec4 o;
void main(){ o = vec4(vDep, 0.0, 0.0, 0.0); }`;

// diffusion et évaporation (celles de la v1). R : la piste ; G : le masque (pour les outils de banc) ; B : la proximité du corps,
// 1 dans le masque et décroissant d'uProche par texel au-dehors (une dilatation qui avance d'un texel par pas, en octogone : les
// voisins en diagonale comptent √2), nulle à la portée du halo ; la composition la passe au halo, qui s'arrête là (C4). Hors du
// masque, la piste garde uHors par pas (0 : rien ne reste hors du corps)
const PEAU_DIFFUSE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail, uChamp0;
uniform float uDecay, uDiff, uHors, uProche; uniform vec2 uInv;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  float c = texelFetch(uTrail, p, 0).r, s = 0.0, b = 0.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec4 t = texelFetch(uTrail, p + ivec2(x, y), 0);
    s += t.r;
    b = max(b, t.b - uProche*(x != 0 && y != 0 ? 1.4142 : x != 0 || y != 0 ? 1.0 : 0.0));
  }
  float m = textureLod(uChamp0, gl_FragCoord.xy*uInv, 0.0).r, dans = smoothstep(0.35, 0.65, m);
  o = vec4(mix(c, s/9.0, uDiff)*uDecay*mix(uHors, 1.0, dans), m, clamp(max(dans, b), 0.0, 1.0), 0.0);
}`;

export class SimPeau {
  // maille : { W, H, cell, finesse } (cellules, unités de monde par cellule, texels de piste par unité de monde). Avec finesse,
  // la piste a round(W·cell·finesse) × round(H·cell·finesse) texels ; sans elle, autant de texels qu'en v1 pour la même finesse R
  // (round(1720 R) × round(720 R)), répartis selon les proportions de la maille.
  constructor(gl, agentsW, agentsH, R, maille) {
    this.gl = gl;
    this.W = maille.W; this.H = maille.H; this.cell = maille.cell || 8;
    this.MW = this.W * this.cell; this.MH = this.H * this.cell;
    const budget = Math.round(BASE_W * R) * Math.round(BASE_H * R), aspect = this.MW / this.MH;
    this.R0 = R;
    if (maille.finesse > 0) { this.TW = Math.max(16, Math.round(this.MW * maille.finesse)); this.TH = Math.max(16, Math.round(this.MH * maille.finesse)); }
    else { this.TW = Math.round(Math.sqrt(budget * aspect)); this.TH = Math.round(this.TW / aspect); }
    this.finesse = this.TW / this.MW;         // texels de piste par unité de monde
    this.AW = agentsW; this.AH = agentsH; this.N = agentsW * agentsH;
    const F = gl.FLOAT, HF = gl.HALF_FLOAT, NEAR = gl.NEAREST, LIN = gl.LINEAR, UB = gl.UNSIGNED_BYTE;
    this.agents = double(gl, agentsW, agentsH, gl.RGBA32F, gl.RGBA, F, NEAR, 2);
    this.trail = double(gl, this.TW, this.TH, gl.RGBA16F, gl.RGBA, HF, LIN, 1);   // R la piste, G le masque
    // les textures du pilote, à la résolution de la maille
    this.corps = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);
    this.aretes = tex(gl, this.W, this.H, gl.RGBA32F, gl.RGBA, F, NEAR);
    this.flux = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);
    this.dentelle = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, LIN);    // présence, amplitude de veine, niveau, présence du tissu
    this.onde = tex(gl, this.W, this.H, gl.R32F, gl.RED, F, NEAR);          // distance de l'onde du pouls (unités)
    this.forme = tex(gl, this.W, this.H, gl.RGBA8, gl.RGBA, UB, NEAR);      // peau par souche : organisme (R) et souche (G) de chaque cellule
    // (lot P1 du J3, décision 122 a) les murs intérieurs (src/peau/murs.js, masqueMurs : 255 sur un mur, 0 ailleurs), filtrés :
    // le bord d'un mur passe à mi-chemin entre deux cellules ; la composition de la peau y pose la roche de la v1
    this.murs = tex(gl, this.W, this.H, gl.R8, gl.RED, UB, LIN);
    this.Ppeau = null;                        // les nombres du pas du pilote (peau.P) : la composition y lit la peau par souche
    // le champ, dans le plan affiché, à LK texels par cellule (deux cibles : voir PEAU_CHAMP_FS), refait à chaque tic
    this.LK = 4; this.LW = this.W * this.LK; this.LH = this.H * this.LK;
    this.champ = target(gl, this.LW, this.LH, gl.RGBA16F, gl.RGBA, HF, LIN, 2);
    this.version = -1;
    this.pChamp = program(gl, FULL_VS, PEAU_CHAMP_FS, 'peau-champ');
    this.pAgent = program(gl, FULL_VS, PEAU_AGENT_FS, 'peau-agent');
    this.pPoint = program(gl, PEAU_POINT_VS, PEAU_POINT_FS, 'peau-point');
    this.pDiff = program(gl, FULL_VS, PEAU_DIFFUSE_FS, 'peau-diffuse');
    this.vao = gl.createVertexArray();
    this.frame = 0;
    this.lignes = agentsH;      // lignes de places traitées à chaque pas (la fenêtre suit la population voulue par le pilote)
    this.retrecir = 0;          // pas restant pendant lesquels les lignes qui sortent de la fenêtre sont libérées (deux : les deux textures)
    this.pleine = false;        // banc : fenêtre active pleine imposée (le pire cas du coût)
    this.clear();
  }

  clear() {
    const gl = this.gl;
    const a = new Float32Array(this.N * 4), b = new Float32Array(this.N * 4);
    // tempéraments : une suite fixe (deux lancements donnent la même peau au grain près du tirage de la carte)
    let s = 0x2545F491;
    for (let i = 0; i < this.N; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; b[i * 4] = -1; b[i * 4 + 3] = ((s >>> 0) % 16777216) / 16777216; }
    for (const t of [this.agents.a, this.agents.b]) {
      gl.bindTexture(gl.TEXTURE_2D, t.t[0]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, a);
      gl.bindTexture(gl.TEXTURE_2D, t.t[1]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, b);
    }
    gl.clearColor(0, 0, 0, 0);
    for (const f of [this.trail.a.f, this.trail.b.f, this.champ.f]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.version = -1;
  }

  // (lot P1 du J3, décision 122 a) les murs intérieurs de la maille (masqueMurs : W × H octets), envoyés au chargement d'un lieu
  // et à chaque reprise (principal.js), jamais par tic : les murs ne changent pas en cours de partie. Une ligne de W octets
  // n'est pas toujours alignée sur 4 : l'alignement passe à 1 le temps de l'envoi
  setMurs(masque) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.murs);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RED, gl.UNSIGNED_BYTE, masque);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  // envoie les textures du pilote si elles ont changé (une fois par tic logique : 4 × W × H texels, plus l'onde), puis refait le champ
  televerser(peau) {
    if (peau.version === this.version) return false;
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, this.corps);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.corps);
    gl.bindTexture(gl.TEXTURE_2D, this.aretes);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.FLOAT, peau.aretes);
    gl.bindTexture(gl.TEXTURE_2D, this.flux);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.flux);
    gl.bindTexture(gl.TEXTURE_2D, this.dentelle);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.dentelle);
    gl.bindTexture(gl.TEXTURE_2D, this.onde);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RED, gl.FLOAT, peau.onde);
    if (peau.forme) { gl.bindTexture(gl.TEXTURE_2D, this.forme); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, peau.forme); }
    this.Ppeau = peau.P;
    this.version = peau.version;
    this.faireChamp(peau.P);
    return true;
  }

  // la passe du champ (une fois par tic) : le masque, l'attrait, les naissances, le flux et l'onde, dans le plan affiché
  faireChamp(P) {
    const gl = this.gl, pr = this.pChamp;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.champ.f);
    gl.viewport(0, 0, this.LW, this.LH);
    bindTex(gl, 0, this.corps, pr.u.uCorps);
    bindTex(gl, 1, this.aretes, pr.u.uAretes);
    bindTex(gl, 2, this.flux, pr.u.uFlux);
    bindTex(gl, 3, this.dentelle, pr.u.uDentelle);
    bindTex(gl, 4, this.onde, pr.u.uOnde);
    gl.uniform2f(pr.u.uSim, this.MW, this.MH);
    gl.uniform2f(pr.u.uMaille, this.W, this.H);
    gl.uniform1f(pr.u.uCell, this.cell);
    gl.uniform4fv(pr.u.uOndes, P.ondes);
    gl.uniform4f(pr.u.uMasque, P.masque[0], P.masque[1], P.masque[2], 0.6 / this.cell);    // bord du masque adouci sur ±0,6 unité
    gl.uniform4fv(pr.u.uAttrait, P.attrait);
    gl.uniform4fv(pr.u.uPoids, P.poids);
    gl.uniform2f(pr.u.uElargi, P.elargi ? P.elargi[0] : 0, P.elargi ? P.elargi[1] : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  faireLit(P) { this.faireChamp(P); }     // (l'ancien nom, pour les outils de banc)

  // un pas de peau ; P : les nombres du pilote (Peau.P). passes : 1 agents, 2 dépôt, 4 diffusion (7 en jeu ; le reste pour le banc)
  step(P, passes = 7) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.frame++;
    let pr;

    // la fenêtre de places actives : elle s'élargit aussitôt ; quand elle rétrécit, les lignes qui en sortent sont d'abord
    // libérées pendant deux pas (une fois dans chaque texture), puis ne sont plus traitées du tout
    const voulu = this.pleine ? this.AH : Math.max(1, Math.min(this.AH, Math.ceil((P.actifs || this.N) / this.AW)));
    if (voulu >= this.lignes) { this.lignes = voulu; this.retrecir = 0; }
    else if (this.retrecir === 0) { this.retrecir = 2; this.cible = voulu; }
    const vues = this.lignes, limite = this.retrecir > 0 ? this.cible : this.lignes;
    if (this.retrecir > 0 && (passes & 1) && --this.retrecir === 0) this.lignes = this.cible;

    // agents
    if (passes & 1) {
      pr = this.pAgent;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.agents.b.f);
      gl.viewport(0, 0, this.AW, vues);
      gl.uniform1f(pr.u.uLignes, limite);
      bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
      bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
      bindTex(gl, 2, this.trail.a.t[0], pr.u.uTrail);
      bindTex(gl, 3, this.champ.t[0], pr.u.uChamp0);
      bindTex(gl, 4, this.champ.t[1], pr.u.uChamp1);
      gl.uniform2f(pr.u.uSim, this.MW, this.MH);
      gl.uniform1f(pr.u.uDt, P.dt);
      gl.uniform1f(pr.u.uFrameF, this.frame % 16384);
      gl.uniform4fv(pr.u.uBoite, P.boite);
      gl.uniform4fv(pr.u.uNaitre, P.naitre);
      gl.uniform4fv(pr.u.uPouls, P.pouls);
      gl.uniform4fv(pr.u.uAgent, P.agent);
      gl.uniform4fv(pr.u.uAgent2, P.agent2);
      gl.uniform4fv(pr.u.uAttrait, P.attrait);
      gl.uniform4fv(pr.u.uCourant, P.courant);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.agents.swap();
    }

    // dépôt
    if (passes & 2) {
      pr = this.pPoint;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.a.f);
      gl.viewport(0, 0, this.TW, this.TH);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      bindTex(gl, 0, this.agents.a.t[0], pr.u.uA);
      bindTex(gl, 1, this.agents.a.t[1], pr.u.uB);
      bindTex(gl, 2, this.champ.t[1], pr.u.uChamp1);
      gl.uniform2f(pr.u.uSim, this.MW, this.MH);
      gl.uniform1i(pr.u.uAW, this.AW);
      gl.uniform4fv(pr.u.uDep, P.dep);
      gl.uniform4fv(pr.u.uPulsation, P.pulsation);
      gl.uniform4fv(pr.u.uPulsK, P.pulsK);
      gl.drawArrays(gl.POINTS, 0, vues * this.AW);
      gl.disable(gl.BLEND);
    }

    // diffusion / évaporation
    if (passes & 4) {
      pr = this.pDiff;
      gl.useProgram(pr.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.trail.b.f);
      gl.viewport(0, 0, this.TW, this.TH);
      bindTex(gl, 0, this.trail.a.t[0], pr.u.uTrail);
      bindTex(gl, 1, this.champ.t[0], pr.u.uChamp0);
      gl.uniform1f(pr.u.uDecay, P.decay[0]);
      gl.uniform2f(pr.u.uInv, 1 / this.TW, 1 / this.TH);
      gl.uniform1f(pr.u.uDiff, P.diff);
      gl.uniform1f(pr.u.uHors, P.hors);
      // la portée du halo hors du masque (cellules) : la proximité y tombe à 0 ; 0 ou moins : le halo ne sort pas du masque
      gl.uniform1f(pr.u.uProche, P.halo > 0 ? 1 / (P.halo * this.cell * this.finesse) : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.trail.swap();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // avant de composer une image : rien (la composition lit la piste telle quelle)
  preparerImage() {}

  // ---- outils de banc (diagnostic seulement : rien de ceci n'est lu par la logique ni par le pilote) ----
  // état de tous les agents : { A: x, y, cap, - ; B: état (−1 libre, 0 en vie), drapeau, âge, tempérament }
  lireAgents() {
    const gl = this.gl, A = new Float32Array(this.N * 4), B = new Float32Array(this.N * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.agents.a.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, A);
    gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0, 0, this.AW, this.AH, gl.RGBA, gl.FLOAT, B);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    return { A, B };
  }
  // la piste autour d'un point du monde affiché : moyenne par texel de chaque canal (R piste, G masque) sur un carré de demi-côté r (unités)
  sonder(x, y, r) {
    const gl = this.gl, f = this.finesse;
    const x0 = Math.max(0, Math.floor((x - r) * f)), y0 = Math.max(0, Math.floor((y - r) * f));
    const w = Math.max(1, Math.min(this.TW - x0, Math.ceil(2 * r * f))), h = Math.max(1, Math.min(this.TH - y0, Math.ceil(2 * r * f)));
    const px = new Float32Array(w * h * 4), s = [0, 0, 0, 0];
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.trail.a.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.FLOAT, px);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    for (let i = 0; i < px.length; i += 4) { s[0] += px[i]; s[1] += px[i + 1]; }
    return [s[0] / (w * h), s[1] / (w * h)];
  }
}
