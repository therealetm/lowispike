// Procedural SDF raymarcher for the premium mascot preview.
// Usage: render <frame> <fps> <out_beauty.f32> <out_emission.f32> [W H spp]
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z){ v3 r = {x,y,z}; return r; }
static inline v3 ad(v3 a, v3 b){ return V(a.x+b.x,a.y+b.y,a.z+b.z); }
static inline v3 sb(v3 a, v3 b){ return V(a.x-b.x,a.y-b.y,a.z-b.z); }
static inline v3 sc(v3 a, float s){ return V(a.x*s,a.y*s,a.z*s); }
static inline v3 ml(v3 a, v3 b){ return V(a.x*b.x,a.y*b.y,a.z*b.z); }
static inline float dt(v3 a, v3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static inline float ln(v3 a){ return sqrtf(dt(a,a)); }
static inline v3 nz(v3 a){ float l = ln(a); return sc(a, 1.0f/(l>1e-12f?l:1e-12f)); }
static inline v3 cr(v3 a, v3 b){ return V(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x); }
static inline float clampf(float x,float a,float b){ return x<a?a:(x>b?b:x); }
static inline float mixf(float a,float b,float t){ return a+(b-a)*t; }
static inline float sstep(float a,float b,float x){ float t = clampf((x-a)/(b-a),0,1); return t*t*(3-2*t); }
static inline float maxf(float a,float b){ return a>b?a:b; }
static inline float minf(float a,float b){ return a<b?a:b; }
static inline v3 refl(v3 i, v3 n){ return sb(i, sc(n, 2.0f*dt(i,n))); }

typedef struct { float m[9]; } m3;
static m3 mmul(m3 A, m3 B){ m3 C; for(int r=0;r<3;r++) for(int c=0;c<3;c++){ C.m[r*3+c]=A.m[r*3]*B.m[c]+A.m[r*3+1]*B.m[3+c]+A.m[r*3+2]*B.m[6+c]; } return C; }
static m3 mT(m3 A){ m3 B; for(int r=0;r<3;r++) for(int c=0;c<3;c++) B.m[r*3+c]=A.m[c*3+r]; return B; }
static inline v3 mv(const m3 *A, v3 v){ return V(A->m[0]*v.x+A->m[1]*v.y+A->m[2]*v.z, A->m[3]*v.x+A->m[4]*v.y+A->m[5]*v.z, A->m[6]*v.x+A->m[7]*v.y+A->m[8]*v.z); }
static m3 Rx(float a){ float c=cosf(a), s=sinf(a); m3 R={{1,0,0, 0,c,-s, 0,s,c}}; return R; }
static m3 Ry(float a){ float c=cosf(a), s=sinf(a); m3 R={{c,0,s, 0,1,0, -s,0,c}}; return R; }
static m3 Rz(float a){ float c=cosf(a), s=sinf(a); m3 R={{c,-s,0, s,c,0, 0,0,1}}; return R; }

// ---------------- animation state ----------------
static float T;
static v3 P0;              // character world position
static m3 Mw, Minv;        // local->world, world->local
static m3 MHinv;           // body-local -> head-local (about neck)
static float bodyOff, crestOff, ringOff, ringSpin;
static float eyeOpen, eyePow, lookX, lookY, squint, mouthOpen, power, seamReveal, corePulse;
static m3 Fc, Fl, Fr;      // fin rotations (head-local -> fin-local)
static const v3 headC = {0.0f, 0.32f, 0.0f};
static const v3 neck  = {0.0f, -0.30f, 0.0f};
static const float FLOORY = -1.85f;
static v3 VIO = {0.80f, 0.47f, 0.11f};
static v3 WHT = {0.92f, 0.90f, 0.88f};
static m3 MH;

static float keyI(const float *k, int n, float t){
  if (t <= k[0]) return k[1];
  for (int i=0;i<n-1;i++){
    float t0=k[2*i], t1=k[2*i+2];
    if (t < t1){ float a=(t-t0)/(t1-t0); a = 0.5f-0.5f*cosf(3.14159265f*a); return mixf(k[2*i+1], k[2*i+3], a); }
  }
  return k[2*n-1];
}
static float blinkAt(float t, float tb){
  float x = t - tb;
  if (x < 0 || x > 0.24f) return 0;
  if (x < 0.065f) return sstep(0,0.065f,x);
  if (x < 0.09f) return 1;
  return 1.0f - sstep(0.09f, 0.24f, x);
}


static v3 lerp3(v3 a, v3 b, float t){ return V(mixf(a.x,b.x,t), mixf(a.y,b.y,t), mixf(a.z,b.z,t)); }
static v3 stateColor(float t){
  const v3 G = {0.80f,0.47f,0.11f}, P = {0.50f,0.27f,1.0f}, Gr = {0.14f,0.66f,0.28f};
  v3 c = G;
  c = lerp3(c, P, sstep(4.95f,5.12f,t));
  c = lerp3(c, Gr, sstep(6.85f,6.98f,t));
  c = lerp3(c, G, sstep(7.75f,7.98f,t));
  return c;
}
static float nod(float t, float t0){ float x=(t-t0)/0.32f; if(x<0||x>1) return 0; return sinf(3.14159265f*x); }

static float PR[44];
// ---- pack figure configuration (set from $AXIOM_FIGCFG: shape crest mainRGB coreRGB size, colours linear) ----
static float FIG_SHAPE = 0;              // 0 round, 1 tall, 2 drop, 3 bean
static float FIG_CREST = 4;              // 0 none, 1 leaf, 2 flame, 3 horns, 4 fin
static v3 FIG_MAIN = {0.011f, 0.010f, 0.014f};
static v3 FIG_CORE = {0.80f, 0.47f, 0.11f};
static float FIG_SIZE = 1.0f;
static void loadFigCfg(void){
  const char *path = getenv("AXIOM_FIGCFG");
  if (!path) return;
  FILE *f = fopen(path, "r"); if (!f) return;
  float v[9]; int n = 0; while (n < 9 && fscanf(f, "%f", &v[n]) == 1) n++;
  fclose(f);
  if (n >= 2){ FIG_SHAPE = v[0]; FIG_CREST = v[1]; }
  if (n >= 5){ FIG_MAIN = V(v[2], v[3], v[4]); }
  if (n >= 8){ FIG_CORE = V(v[5], v[6], v[7]); }
  if (n >= 9 && v[8] > 0.2f && v[8] < 3.0f){ FIG_SIZE = v[8]; }
}
static float anger, surpr;
static float SQ=1.0f, SQX=1.0f; static int MASK=63; static m3 Rcr, RcrT; static float ringPow=1.0f; static int FLOOROFF=0;
static const v3 CRP = {0.0f, 0.98f, -0.05f};
static const float SQPIV = -0.60f;
static void setAnim(float t){
  T = t;
  P0 = V(PR[15], PR[16], 0);
  bodyOff = PR[17]; crestOff = PR[18]; ringOff = PR[19]; ringSpin = PR[20];
  VIO = V(PR[1],PR[2],PR[3]);
  float mc = maxf(VIO.x, maxf(VIO.y, VIO.z));
  WHT = ad(sc(V(0.95f,0.93f,0.90f),0.8f), sc(VIO, 0.2f/mc));
  Mw = mmul(Ry(PR[4]), mmul(Rx(PR[21]), Rz(PR[22])));
  Minv = mT(Mw);
  MH = mmul(Ry(PR[5]), mmul(Rx(PR[6]), Rz(PR[7])));
  MHinv = mT(MH);
  lookX = PR[8]; lookY = PR[9];
  eyeOpen = PR[10]; squint = PR[11]; mouthOpen = PR[12];
  corePulse = PR[13]; power = PR[14]; anger = PR[40]; surpr = PR[42]; eyePow = PR[34]; seamReveal = PR[33];
  float spread = PR[25];
  Fc = Rx(0.12f);
  Fl = mmul(Rz(-0.50f + spread), Rx(0.18f));
  Fr = mmul(Rz( 0.50f - spread), Rx(0.18f));
  SQ = PR[26] > 0.5f ? PR[26] : 1.0f; SQX = 1.0f/sqrtf(SQ);
  MASK = (int)(PR[27]+0.5f); if (MASK == 0) MASK = 63;
  Rcr = mmul(Ry(PR[36]), mmul(Rx(PR[23]), Rz(PR[24]))); RcrT = mT(Rcr);
  ringPow = PR[35];
  FLOOROFF = PR[32] > 0.5f;
}
static inline v3 toLocal(v3 p){
  v3 l = mv(&Minv, sb(p, P0));
  l = V(l.x/SQX, SQPIV + (l.y - SQPIV)/SQ, l.z/SQX);
  if (FIG_SIZE != 1.0f) l = sc(l, 1.0f/FIG_SIZE);
  if (FIG_SHAPE == 1){ l.y /= 1.16f; l.x *= 1.05f; l.z *= 1.05f; }              // tall
  else if (FIG_SHAPE == 2){ float f = 1.0f - 0.30f*sstep(-0.2f, 1.5f, l.y); l.x *= f; l.z *= f; }  // drop: taper up
  else if (FIG_SHAPE == 3){ float yy = l.y + 0.4f; l.z -= 0.09f*yy*yy; }        // bean: gentle forward bend
  return l;
}
static inline v3 fromLocal(v3 l){
  v3 q = V(l.x*SQX, SQPIV + (l.y - SQPIV)*SQ, l.z*SQX);
  return ad(P0, mv(&Mw, q));
}
static inline v3 crestP(v3 ph){
  v3 pc = V(ph.x, ph.y - crestOff, ph.z);
  return ad(mv(&Rcr, sb(pc, CRP)), CRP);
}
static v3 headToWorld(v3 ph){ v3 l = ad(mv(&MH, sb(ph, neck)), neck); return fromLocal(l); }
static v3 bodyToWorld(v3 l){ return fromLocal(l); }
static v3 crestToWorld(v3 pc){ v3 ph = ad(mv(&RcrT, sb(pc, CRP)), CRP); ph.y += crestOff; return headToWorld(ph); }

// ---------------- SDF primitives ----------------
static inline float sdEll(v3 p, v3 r){
  float k0 = ln(V(p.x/r.x, p.y/r.y, p.z/r.z));
  float k1 = ln(V(p.x/(r.x*r.x), p.y/(r.y*r.y), p.z/(r.z*r.z)));
  if (k1 < 1e-9f) return -minf(r.x, minf(r.y, r.z));
  return k0*(k0-1.0f)/k1;
}
static inline float sdRoundCone(v3 p, float r1, float r2, float h){
  float b = (r1-r2)/h, a = sqrtf(1.0f-b*b);
  float qx = sqrtf(p.x*p.x+p.z*p.z), qy = p.y;
  float k = -b*qx + a*qy;
  if (k < 0) return sqrtf(qx*qx+qy*qy) - r1;
  if (k > a*h) return sqrtf(qx*qx+(qy-h)*(qy-h)) - r2;
  return qx*a + qy*b - r1;
}
static inline float sdTorus(v3 p, float R, float r){
  float q = sqrtf(p.x*p.x+p.z*p.z) - R; return sqrtf(q*q+p.y*p.y) - r;
}
static float visorMask(v3 q, float *bez){
  float fx = q.x/0.54f, fy = (q.y+0.03f)/0.34f;
  float fx2=fx*fx, fy2=fy*fy;
  float fm = sqrtf(sqrtf(fx2*fx2 + fy2*fy2));
  float front = sstep(0.10f, 0.30f, q.z/0.70f);
  if (bez){ float e=(fm-1.05f)/0.03f; *bez = expf(-e*e)*front; }
  return (1.0f - sstep(0.95f, 1.0f, fm))*front;
}
static float sdHead(v3 q){
  float d = sdEll(q, V(0.80f,0.64f,0.70f));
  if (d < 0.06f){ float bz; float m = visorMask(q,&bz); d += 0.022f*m - 0.006f*bz; }
  return d;
}
static float sdPod(v3 p){
  v3 q = V(p.x, -(p.y+0.80f), p.z);
  float d = sdRoundCone(q, 0.36f, 0.10f, 0.42f);
  if (d < 0.04f){ float band = 1.0f - sstep(0.008f, 0.017f, fabsf(p.y+0.735f)); d += 0.010f*band; }
  return d;
}
static float sdFin(v3 f, float rx, float ry, float rz){
  float tp = sstep(-ry, ry*0.92f, f.y);
  float sx = rx*mixf(1.0f, 0.10f, tp*tp*0.4f+tp*0.6f);
  float sz = rz*mixf(1.0f, 0.45f, tp);
  return sdEll(f, V(sx, ry, sz));
}
static inline v3 finC(v3 pc){ return mv(&Fc, sb(pc, V(0.0f, 1.285f, -0.03f))); }
static inline v3 finL(v3 pc){ return mv(&Fl, sb(pc, V(-0.335f, 1.165f, -0.09f))); }
static inline v3 finR(v3 pc){ return mv(&Fr, sb(pc, V( 0.335f, 1.165f, -0.09f))); }
static float sdCrest(v3 pc){
  if (FIG_CREST == 0) return 1e9f;                                            // none
  if (FIG_CREST == 1) return sdFin(finC(pc), 0.20f, 0.30f, 0.030f);           // leaf: one wide flat blade
  if (FIG_CREST == 2){ v3 f = finC(pc); f.x += 0.045f*sinf(f.y*10.0f); return sdFin(f, 0.10f, 0.32f, 0.045f); }  // flame
  if (FIG_CREST == 3){ float d = sdFin(finL(pc), 0.075f, 0.26f, 0.038f);      // horns: two side blades
    return minf(d, sdFin(finR(pc), 0.075f, 0.26f, 0.038f)); }
  float d = sdFin(finC(pc), 0.115f, 0.27f, 0.05f);                            // fin: the original three blades
  d = minf(d, sdFin(finL(pc), 0.085f, 0.20f, 0.04f));
  d = minf(d, sdFin(finR(pc), 0.085f, 0.20f, 0.04f));
  return d;
}

// ids: 1 obsidian head, 2 pod, 3 crest, 4 ring A, 5 ring B, 6 core
static float mapD(v3 p, int *id){
  v3 l = toLocal(p);
  v3 pb = V(l.x, l.y - bodyOff, l.z);
  v3 ph = ad(mv(&MHinv, sb(l, neck)), neck);
  v3 qh = sb(ph, headC);
  v3 pc = crestP(ph);
  v3 pr = V(l.x, l.y - ringOff, l.z);
  float d, best = 1e9f; int bid = 1;
  if (MASK & 1){ best = sdHead(qh); bid = 1; }
  if (MASK & 2){ d = sdPod(pb); if (d < best){ best=d; bid=2; } }
  if (MASK & 4){ d = sdCrest(pc); if (d < best){ best=d; bid=3; } }
  if (MASK & 8){ d = sdTorus(sb(pr, V(0,-1.50f,0)), 0.28f, 0.022f); if (d < best){ best=d; bid=4; } }
  if (MASK & 16){ d = sdTorus(sb(pr, V(0,-1.60f,0)), 0.41f, 0.009f); if (d < best){ best=d; bid=5; } }
  if (MASK & 32){ d = ln(sb(V(l.x, l.y - bodyOff*0.5f, l.z), V(0,-0.385f,0))) - 0.05f; if (d < best){ best=d; bid=6; } }
  if (id) *id = bid;
  return best*minf(SQ, SQX);
}
// emitter-only map for glossy reflections of the rings and the core
static float mapEmit(v3 p, int *id){
  v3 l = toLocal(p);
  v3 pr = V(l.x, l.y - ringOff, l.z);
  float best = 1e9f; int bid=4; float d;
  if (MASK & 8){ best = sdTorus(sb(pr, V(0,-1.50f,0)), 0.28f, 0.022f); bid=4; }
  if (MASK & 16){ d = sdTorus(sb(pr, V(0,-1.60f,0)), 0.41f, 0.009f); if (d < best){ best=d; bid=5; } }
  if (MASK & 32){ d = ln(sb(V(l.x, l.y - bodyOff*0.5f, l.z), V(0,-0.385f,0))) - 0.05f; if (d < best){ best=d; bid=6; } }
  if (id) *id = bid; return best*minf(SQ, SQX);
}

static v3 normalAt(v3 p){
  const float e = 0.0007f;
  v3 k1=V(1,-1,-1), k2=V(-1,-1,1), k3=V(-1,1,-1), k4=V(1,1,1);
  v3 n = ad(ad(sc(k1, mapD(ad(p,sc(k1,e)),NULL)), sc(k2, mapD(ad(p,sc(k2,e)),NULL))),
            ad(sc(k3, mapD(ad(p,sc(k3,e)),NULL)), sc(k4, mapD(ad(p,sc(k4,e)),NULL))));
  return nz(n);
}
static float calcAO(v3 p, v3 n){
  float occ=0, s=1;
  for(int i=0;i<5;i++){ float h=0.01f+0.06f*i; float d=mapD(ad(p,sc(n,h)),NULL); occ += (h-d)*s; s*=0.85f; }
  return clampf(1.0f-2.2f*occ, 0, 1);
}

// bounding box of the character in world space
static int boxHit(v3 ro, v3 rd, float *t0, float *t1){
  v3 c = ad(P0, V(0,-0.1f,0)); v3 h = V(1.05f, 1.85f, 1.05f);
  float tn=-1e9f, tf=1e9f; float o[3]={ro.x-c.x,ro.y-c.y,ro.z-c.z}, d[3]={rd.x,rd.y,rd.z}, hh[3]={h.x,h.y,h.z};
  for(int i=0;i<3;i++){
    if (fabsf(d[i])<1e-8f){ if (fabsf(o[i])>hh[i]) return 0; continue; }
    float a=(-hh[i]-o[i])/d[i], b=(hh[i]-o[i])/d[i]; if(a>b){float tmp=a;a=b;b=tmp;}
    if(a>tn)tn=a; if(b<tf)tf=b;
  }
  if (tf < maxf(tn,0)) return 0;
  *t0 = maxf(tn, 0.001f); *t1 = tf; return 1;
}
static float march(v3 ro, v3 rd, int *id){
  float t0, t1; if (!boxHit(ro, rd, &t0, &t1)) return -1;
  float t = t0;
  for (int i=0;i<220;i++){
    v3 p = ad(ro, sc(rd,t)); float d = mapD(p, NULL);
    if (d < 0.00025f*t + 0.0001f){ mapD(p, id); return t; }
    t += d*0.75f; if (t > t1) break;
  }
  return -1;
}
static float marchEmit(v3 ro, v3 rd, int *id){
  float t0, t1; if (!boxHit(ro, rd, &t0, &t1)) return -1;
  float t = maxf(t0, 0.01f);
  for (int i=0;i<70;i++){
    v3 p = ad(ro, sc(rd,t)); float d = mapEmit(p, NULL);
    if (d < 0.002f){ mapEmit(p, id); return t; }
    t += d*0.9f; if (t > t1) break;
  }
  return -1;
}

// ---------------- studio environment ----------------
static v3 softbox(v3 d, v3 c, v3 up, float hw, float hh, float rough, v3 col){
  float w = dt(d,c); if (w <= 0.05f) return V(0,0,0);
  v3 tx = nz(cr(up,c)); v3 ty = cr(c,tx);
  float u = dt(d,tx)/w, v = dt(d,ty)/w;
  float s = 0.028f + rough*0.45f;
  float hw2 = hw + rough*0.30f, hh2 = hh + rough*0.30f;
  float m = (1.0f-sstep(hw2-s, hw2+s, fabsf(u)))*(1.0f-sstep(hh2-s, hh2+s, fabsf(v)));
  return sc(col, m*(hw*hh)/(hw2*hh2));
}
static v3 env(v3 d, float rough){
  v3 c = V(0,0,0);
  c = ad(c, softbox(d, nz(V(-0.55f,0.72f,0.55f)), V(0,1,0), 0.42f, 0.28f, rough, V(3.3f,3.15f,3.0f)));
  c = ad(c, softbox(d, nz(V(0.93f,0.18f,-0.33f)), V(0,1,0), 0.05f, 0.95f, rough, V(2.4f,2.3f,2.8f)));
  c = ad(c, softbox(d, nz(V(-0.92f,0.22f,-0.36f)), V(0,1,0), 0.045f, 0.85f, rough, ad(sc(VIO,1.9f),V(0.15f,0.15f,0.15f))));
  c = ad(c, softbox(d, nz(V(0.0f,1.0f,0.08f)), V(0,0,-1), 0.55f, 0.55f, rough, V(0.30f,0.30f,0.36f)));
  float g = 0.5f+0.5f*d.y; c = ad(c, sc(V(0.005f,0.005f,0.008f), g));
  return c;
}
static inline float fres(float ndv, float f0){ float x=1.0f-ndv; float x2=x*x; return f0+(1.0f-f0)*x2*x2*x; }

// emission colour of the emitter ids at a point (used for direct view and reflections)
static v3 emitterColor(int id, v3 p){
  v3 l = toLocal(p);
  if (id == 4){
    float a = atan2f(l.z, l.x);
    float arc = 0.5f+0.5f*cosf(a - ringSpin);
    float k = ringPow*power*(2.6f + 1.6f*arc*arc*arc);
    return ad(sc(VIO, k), sc(WHT, 0.6f*k*arc*arc));
  }
  if (id == 5){ float a = atan2f(l.z, l.x); float arc = 0.5f+0.5f*cosf(a + ringSpin*0.7f); return sc(VIO, ringPow*power*(0.7f+0.9f*arc)); }
  if (id == 6){ float k = power*corePulse; return ad(sc(FIG_CORE, 2.4f*k), sc(WHT, 1.6f*k)); }
  return V(0,0,0);
}

static inline float sdRBox2(float x, float y, float bx, float by, float r){
  float qx = fabsf(x)-bx+r, qy = fabsf(y)-by+r;
  float ox = maxf(qx,0), oy = maxf(qy,0);
  return sqrtf(ox*ox+oy*oy) + minf(maxf(qx,qy),0) - r;
}

// face graphics in head-local 2D coordinates; returns coverage, halo via pointer
static float faceEmission(v3 q, float aa, float *halo){
  float cov = 0, hl = 0;
  for (int s=-1; s<=1; s+=2){
    float cx = s*0.205f + lookX, cy = 0.055f + lookY;
    float w = 0.064f*(1.0f + 0.22f*surpr), h = (0.006f + 0.096f*eyeOpen)*(1.0f + 0.30f*surpr);
    float r = minf(w, h);
    float x = q.x - cx, y = q.y - cy;
    float d = sdRBox2(x, y, w, h, r);
    if (anger > 0.001f){
      float inner = clampf(-s*x/w, -1, 1)*0.5f + 0.5f;
      float top = h - anger*1.25f*h*(0.25f + 0.75f*inner);
      d = maxf(d, y - top);
      // slanted brow bar above the eye, low on the inside
      float bx = clampf(x, -w*1.15f, w*1.15f);
      float by = h + 0.040f - anger*0.050f*(0.5f - 0.5f*s*bx/w*1.0f) ;
      float db = sqrtf((x-bx)*(x-bx) + (y-by)*(y-by)) - 0.011f;
      cov = maxf(cov, anger*(1.0f - sstep(-aa, aa, db)));
      hl += anger*expf(-maxf(db,0)*22.0f);
    }
    if (surpr > 0.001f){
      float bx = clampf(x, -w*0.9f, w*0.9f);
      float by = h + 0.050f + 0.030f*surpr - 2.2f*bx*bx;
      float db = sqrtf((x-bx)*(x-bx) + (y-by)*(y-by)) - 0.009f;
      cov = maxf(cov, surpr*(1.0f - sstep(-aa, aa, db)));
    }
    if (squint > 0.001f){
      float xn = clampf(x/w, -1, 1);
      float lower = -h + squint*1.55f*h*(1.0f - 0.85f*xn*xn);
      d = maxf(d, lower - y);
    }
    cov = maxf(cov, 1.0f - sstep(-aa, aa, d));
    hl += expf(-maxf(d,0)*22.0f);
  }
  // mouth
  float mx = q.x - lookX*0.6f, my = q.y - (-0.170f + lookY*0.6f);
  float sm = 1.0f + 1.2f*squint;
  float ax = clampf(mx, -0.055f, 0.055f);
  float curv = 2.6f*sm*(1.0f - 2.1f*anger); float arcY = -0.010f*sm + 0.018f*anger + curv*ax*ax;
  float dArc = sqrtf((mx-ax)*(mx-ax) + (my-arcY)*(my-arcY)) - 0.0065f;
  float o = mouthOpen;
  float bw = 0.072f - 0.018f*o, bh = 0.008f + 0.046f*o;
  float dOpen = sdRBox2(mx, my + 0.4f*bh*0.0f, bw, bh, minf(bw,bh)*0.95f);
  float blend = sstep(0.03f, 0.14f, o);
  float dM = mixf(dArc, dOpen, blend);
  cov = maxf(cov, 1.0f - sstep(-aa, aa, dM));
  hl += 0.6f*expf(-maxf(dM,0)*22.0f);
  *halo = hl;
  return cov;
}

static void shadeObj(v3 p, v3 rd, int id, float aa, v3 *colOut, v3 *emiOut){
  v3 n = normalAt(p);
  v3 vv = sc(rd, -1);
  float ndv = clampf(dt(n, vv), 0, 1);
  v3 R = refl(rd, n);
  v3 col = V(0,0,0), emi = V(0,0,0);
  v3 l = toLocal(p);
  v3 ph = ad(mv(&MHinv, sb(l, neck)), neck);
  v3 qh = sb(ph, headC);
  float ao = calcAO(p, n);

  if (id >= 4){
    emi = emitterColor(id, p);
    col = ad(emi, sc(env(R, 0.1f), fres(ndv, 0.04f)));
    *colOut = col; *emiOut = emi; return;
  }

  int visor = 0; float vmask = 0;
  if (id == 1){ vmask = visorMask(qh, NULL); visor = vmask > 0.5f; }

  v3 base; float f0m = 0.045f, r1 = 0.035f, r2 = 0.32f, w2 = 0.30f; int metal = 0; v3 f0c = V(0,0,0);
  if (id == 3){ metal = 1; f0c = V(0.28f, 0.27f, 0.32f); base = sc(FIG_MAIN, 0.9f); r1 = 0.20f; r2 = 0.45f; w2 = 0.35f; }
  else if (visor){ base = V(0.002f,0.002f,0.003f); f0m = 0.05f; r1 = 0.012f; r2 = 0.10f; w2 = 0.15f; }
  else { base = FIG_MAIN; }

  // diffuse: key + fill
  v3 Lk = nz(V(-0.55f,0.72f,0.55f));
  float dk = maxf(dt(n,Lk),0);
  v3 diff = ml(base, ad(sc(V(3.0f,2.9f,2.8f), dk), V(0.25f,0.25f,0.3f)));
  col = ad(col, sc(diff, ao));

  // specular from studio environment, two lobes
  v3 spec;
  if (metal){
    float fx = fres(ndv, 0.0f);
    v3 F = ad(f0c, sc(sb(V(1,1,1), f0c), fx));
    spec = ml(F, ad(sc(env(R, r1), 1.0f-w2), sc(env(R, r2), w2)));
  } else {
    float F = fres(ndv, f0m);
    spec = sc(ad(sc(env(R, r1), 1.0f-w2), sc(env(R, r2), w2)), F);
  }
  col = ad(col, sc(spec, 0.35f+0.65f*ao));

  // glossy reflections of the glowing rings and core
  {
    int eid; float te = marchEmit(ad(p, sc(n, 0.004f)), R, &eid);
    if (te > 0){
      v3 ep = ad(p, sc(R, te));
      float F = metal ? 0.45f : fres(ndv, f0m);
      float rough = metal ? 0.5f : (visor ? 0.9f : 0.75f);
      col = ad(col, sc(emitterColor(eid, ep), F*rough));
    }
  }
  // soft violet bounce from the ring below
  {
    v3 rc = ad(P0, mv(&Mw, V(0, ringOff-1.50f, 0)));
    v3 Ld = sb(rc, p); float dd = ln(Ld); Ld = sc(Ld, 1.0f/dd);
    float wrap = maxf((dt(n, Ld)+0.25f)/1.25f, 0);
    col = ad(col, sc(VIO, ringPow*power*0.045f*wrap/(1.0f+2.5f*dd*dd)*ao));
    v3 cc = ad(P0, mv(&Mw, V(0, -0.385f+bodyOff*0.5f, 0)));
    v3 Lc = sb(cc, p); float dc = ln(Lc); Lc = sc(Lc, 1.0f/dc);
    float wc = maxf(dt(n, Lc), 0);
    col = ad(col, sc(FIG_CORE, power*corePulse*0.035f*wc/(dc*dc*40.0f+0.4f)));
  }

  // emissive details
  if (visor){
    float halo; float cov = faceEmission(qh, aa, &halo);
    v3 e = ad(sc(VIO, 3.4f*cov), sc(WHT, 2.4f*cov));
    e = ad(e, sc(VIO, 0.05f*halo));
    e = sc(e, eyePow);
    // faint inner gradient of the glass
    float g = 0.5f+0.5f*(qh.y/0.34f);
    e = ad(e, sc(VIO, 0.012f*power*(0.6f+0.4f*g)));
    emi = ad(emi, e);
  }
  if (id == 2){
    v3 pb = V(l.x, l.y - bodyOff, l.z);
    float band = 1.0f - sstep(0.004f, 0.009f, fabsf(pb.y+0.735f));
    float a0 = fabsf(atan2f(pb.x, pb.z));
    float rev = 1.0f - sstep(3.14159f*seamReveal - 0.05f, 3.14159f*seamReveal + 0.05f, a0);
    float pulse = 0.75f + 0.25f*sinf(atan2f(pb.x,pb.z)*2.0f - T*2.2f);
    emi = ad(emi, sc(ad(sc(VIO, 2.6f), sc(WHT, 0.6f)), band*rev*pulse*power));
  }
  if (id == 3){
    v3 pc = crestP(ph);
    v3 f = finC(pc);
    if (fabsf(f.y) < 0.3f){
      float line = 1.0f - sstep(0.0035f, 0.0075f, fabsf(f.x));
      float fade = sstep(-0.27f, -0.15f, f.y)*(1.0f - sstep(0.18f, 0.27f, f.y));
      float sweep = 0.6f + 0.4f*sinf(f.y*12.0f - T*3.0f);
      emi = ad(emi, sc(ad(sc(VIO, 2.4f), sc(WHT, 0.5f)), line*fade*sweep*power));
    }
  }
  col = ad(col, emi);
  *colOut = col; *emiOut = emi;
}

static float hash(unsigned int x){ x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return (x & 0xffffff)/16777216.0f; }

static void shadeFloor(v3 p, v3 rd, unsigned int seed, v3 *colOut, v3 *emiOut){
  float rx = p.x - P0.x, rz = p.z - P0.z; float r2 = rx*rx+rz*rz;
  float ringY = P0.y + ringOff - 1.50f; float h = ringY - FLOORY;
  float pool = ringPow*power*0.30f*h/powf(r2 + h*h, 1.5f);
  float pool2 = power*corePulse*0.05f*(P0.y-0.385f-FLOORY)/powf(r2 + (P0.y-0.385f-FLOORY)*(P0.y-0.385f-FLOORY), 1.5f);
  v3 col = ad(sc(VIO, 0.05f*pool), sc(FIG_CORE, 0.05f*pool2));
  col = ad(col, V(0.003f,0.003f,0.004f));
  // glossy reflection of the character
  v3 n = V((hash(seed)-0.5f)*0.03f, 1.0f, (hash(seed*7u+3u)-0.5f)*0.03f); n = nz(n);
  v3 R = refl(rd, n);
  float ndv = clampf(-dt(rd, n), 0, 1);
  float F = fres(ndv, 0.04f);
  int id; float t = march(ad(p, sc(n, 0.002f)), R, &id);
  v3 emi = V(0,0,0);
  if (t > 0){
    v3 hp = ad(p, sc(R, t)); v3 c, e;
    shadeObj(hp, R, id, 0.006f, &c, &e);
    float k = F*0.9f*expf(-t*0.55f);
    col = ad(col, sc(c, k)); emi = sc(e, k);
  }
  float fade = expf(-r2/(1.7f*1.7f));
  *colOut = sc(col, fade); *emiOut = sc(emi, fade);
}

static void camera(float t, v3 *ro, v3 *fw, v3 *rt, v3 *up){
  v3 ta = V(PR[28], PR[29], PR[39]);
  float dist = PR[30] > 0.05f ? PR[30] : 1.0f;
  float orb = PR[37]; float ch = PR[38];
  *ro = ad(ta, sc(V(9.3f*sinf(orb), ch, 9.3f*cosf(orb)), dist));
  *fw = nz(sb(ta, *ro)); *rt = nz(cr(*fw, V(0,1,0))); *up = cr(*rt, *fw);
}
int main(int argc, char **argv){
  loadFigCfg();
  if (argc < 4){ fprintf(stderr, "usage\n"); return 1; }
  int frame = atoi(argv[1]);
  { FILE *pf = fopen(argv[2], "rb"); fseek(pf, (long)frame*44*sizeof(float), SEEK_SET); fread(PR, sizeof(float), 44, pf); fclose(pf); }
  float t = PR[0];
  setAnim(t);
  v3 ro, fw, rt, up; camera(t, &ro, &fw, &rt, &up);
  float fov = (PR[31] > 1.0f ? PR[31] : 30.0f)*3.14159265f/180.0f; float th = tanf(fov*0.5f);
  if (strcmp(argv[3], "meta") == 0){
    v3 crown = crestToWorld(V(0.0f, 1.40f, -0.03f));
    v3 core = bodyToWorld(V(0, -0.385f + bodyOff*0.5f, 0));
    v3 hc = headToWorld(headC);
    v3 visor = headToWorld(ad(headC, V(0, 0.03f, 0.70f)));
    v3 hf = sb(headToWorld(ad(headC, V(0,0,1))), hc);
    v3 hr = sb(headToWorld(ad(headC, V(1,0,0))), hc);
    v3 hu = sb(headToWorld(ad(headC, V(0,1,0))), hc);
    v3 pod = bodyToWorld(V(0, -0.95f + bodyOff, 0));
    v3 ring = bodyToWorld(V(0, ringOff - 1.50f, 0));
    float v[] = {t, ro.x,ro.y,ro.z, fw.x,fw.y,fw.z, rt.x,rt.y,rt.z, up.x,up.y,up.z, th,
      crown.x,crown.y,crown.z, core.x,core.y,core.z, hc.x,hc.y,hc.z, visor.x,visor.y,visor.z,
      hf.x,hf.y,hf.z, hr.x,hr.y,hr.z, hu.x,hu.y,hu.z, VIO.x,VIO.y,VIO.z, pod.x,pod.y,pod.z, ring.x,ring.y,ring.z, mouthOpen, eyeOpen};
    int n = sizeof(v)/sizeof(v[0]);
    for (int i=0;i<n;i++) printf("%.6f%c", v[i], i==n-1?'\n':' ');
    return 0;
  }
  int W = 1080, H = 1350, SPP = 8;
  if (argc >= 9){ W = atoi(argv[6]); H = atoi(argv[7]); SPP = atoi(argv[8]); }
  float camZ = ln(sb(ro, P0));
  float *bufC = calloc((size_t)W*H*3, sizeof(float));
  float *bufE = calloc((size_t)W*H*3, sizeof(float));
  float *bufA = calloc((size_t)W*H, sizeof(float));
  float aa = 2.0f*camZ*th/H*1.2f;
  float offs[16][2];
  for (int k=0;k<16;k++){ offs[k][0] = fmodf(0.5f + 0.7548777f*(k+1), 1.0f); offs[k][1] = fmodf(0.5f + 0.5698403f*(k+1), 1.0f); }
  #pragma omp parallel for schedule(dynamic,2)
  for (int y=0; y<H; y++){
    for (int x=0; x<W; x++){
      v3 acc = V(0,0,0), accE = V(0,0,0); float accA = 0;
      for (int s=0; s<SPP; s++){
        float ox = SPP==1 ? 0.5f : offs[s][0], oy = SPP==1 ? 0.5f : offs[s][1];
        float u = ((x+ox)/W*2.0f-1.0f)*th*((float)W/H);
        float v = (1.0f-(y+oy)/H*2.0f)*th;
        v3 rd = nz(ad(fw, ad(sc(rt,u), sc(up,v))));
        int id; float tt = march(ro, rd, &id);
        v3 c = V(0,0,0), e = V(0,0,0);
        if (tt > 0){ shadeObj(ad(ro, sc(rd,tt)), rd, id, aa, &c, &e); accA += 1.0f; }
        else if (rd.y < 0 && !FLOOROFF){
          float tf = (FLOORY - ro.y)/rd.y;
          v3 fp = ad(ro, sc(rd, tf));
          unsigned int seed = (unsigned)(y*W+x)*16u + s;
          shadeFloor(fp, rd, seed, &c, &e);
        }
        acc = ad(acc, c); accE = ad(accE, e);
      }
      size_t i = ((size_t)y*W+x)*3;
      bufC[i]=acc.x/SPP; bufC[i+1]=acc.y/SPP; bufC[i+2]=acc.z/SPP;
      bufE[i]=accE.x/SPP; bufE[i+1]=accE.y/SPP; bufE[i+2]=accE.z/SPP;
      bufA[(size_t)y*W+x] = accA/SPP;
    }
  }
  FILE *f = fopen(argv[3], "wb"); fwrite(bufC, sizeof(float), (size_t)W*H*3, f); fclose(f);
  f = fopen(argv[4], "wb"); fwrite(bufE, sizeof(float), (size_t)W*H*3, f); fclose(f);
  f = fopen(argv[5], "wb"); fwrite(bufA, sizeof(float), (size_t)W*H, f); fclose(f);
  return 0;
}
