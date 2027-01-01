// sand4.c - the gold dune terrain as ONE real 3D signed-distance surface, out of which Axiom bends recognisable
// sand sculptures (skyline, controller, people, clock, calendar, tower, lane, road...). Every sculpture is
// smooth-unioned with the dunes, rises out of the ground (no pop-in), keeps the dune lighting/texture, streams sand,
// and melts back into the ground. Usage:
//   sand4 <frame> <sandp.f32> <objs.f32> <NOBJ> <out_col.f32> <out_depth.f32> <out_mask.f32> <out_obj.f32> W H SPP
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z){ v3 r = {x,y,z}; return r; }
static inline v3 ad(v3 a, v3 b){ return V(a.x+b.x,a.y+b.y,a.z+b.z); }
static inline v3 sb(v3 a, v3 b){ return V(a.x-b.x,a.y-b.y,a.z-b.z); }
static inline v3 sc(v3 a, float s){ return V(a.x*s,a.y*s,a.z*s); }
static inline float dt(v3 a, v3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static inline float ln(v3 a){ return sqrtf(dt(a,a)); }
static inline v3 nz(v3 a){ float l = ln(a); return sc(a, 1.0f/(l>1e-12f?l:1e-12f)); }
static inline float clampf(float x,float a,float b){ return x<a?a:(x>b?b:x); }
static inline float mixf(float a,float b,float t){ return a+(b-a)*t; }
static inline float sstep(float a,float b,float x){ float t = clampf((x-a)/(b-a),0,1); return t*t*(3-2*t); }
static inline float maxf(float a,float b){ return a>b?a:b; }
static inline float minf(float a,float b){ return a<b?a:b; }
#define PI 3.14159265f

static const float FLOOR = -2.45f;
static float S[48];
static v3 RO, FW, RT, UP; static float TH, T;
// ---- pack world palette (set from $AXIOM_SANDCFG: groundRGB hazeRGB paleRGB, 0..255 scale) ----
static float SANDC[3] = {200, 132, 58};
static float HAZEC[3] = {30, 21, 17};
static float PALEC[3] = {255, 226, 170};
static void loadSandCfg(void){
  const char *path = getenv("AXIOM_SANDCFG");
  if (!path) return;
  FILE *f = fopen(path, "r"); if (!f) return;
  float v[9]; int n = 0; while (n < 9 && fscanf(f, "%f", &v[n]) == 1) n++;
  fclose(f);
  if (n >= 3){ SANDC[0]=v[0]; SANDC[1]=v[1]; SANDC[2]=v[2]; }
  if (n >= 6){ HAZEC[0]=v[3]; HAZEC[1]=v[4]; HAZEC[2]=v[5]; }
  if (n >= 9){ PALEC[0]=v[6]; PALEC[1]=v[7]; PALEC[2]=v[8]; }
}
static v3 CORE, RING, RGB, HA, HB; static float BEAMG, HG;

// ------------------------------------------------------------------ objects
enum { CITY=1, CONTROLLER, LIFTER, PAIR, CALENDAR, RUNNERS, CLOCK, LANE, TWO, SITTER, SINKER, RUNNER_BIG, SUN, TOWER, GRID30, RUNNERS_BACK, ROAD, SPEECH, TARGET, BOOK, HEART };
typedef struct {
  int type; v3 A; v3 X, Z; float Sc, t0, t1, seed, dir, halfT, mode, rdur, cdur;
  float bw, bh, bd, by;        // native bounding half-width, height, half-depth, base y
  float act;                   // how much it is being bent right now (rise / collapse), for the glow
  float rise, coll;            // global rise 0..1 (eased), collapse 0..1
} Obj;
static Obj OB[8]; static int NO = 0;

static float dune_h(float x, float z){
  float s1 = 0.42f*x + 0.30f*z + 0.9f*sinf(0.17f*z + 0.12f*x);
  float big = 0.34f*(sinf(s1) + 0.28f*sinf(2*s1 + 0.6f));
  float s2 = 0.85f*x - 0.32f*z + 1.3f + 0.5f*sinf(0.4f*z);
  float mid = 0.15f*(sinf(s2) + 0.25f*sinf(2*s2));
  float rip = 0.018f*sinf(8.5f*(0.75f*x + 0.66f*z) + 1.6f*sinf(0.8f*x + 0.3f*z));
  return big + mid + rip;
}
static inline float hash3(float x, float y, float z){ float h = sinf(x*127.1f + y*311.7f + z*74.7f)*43758.5453f; return h - floorf(h); }
static float vnoise(v3 p){
  float ix=floorf(p.x), iy=floorf(p.y), iz=floorf(p.z); float fx=p.x-ix, fy=p.y-iy, fz=p.z-iz;
  fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); fz=fz*fz*(3-2*fz);
  float a=hash3(ix,iy,iz), b=hash3(ix+1,iy,iz), c=hash3(ix,iy+1,iz), d=hash3(ix+1,iy+1,iz);
  float e=hash3(ix,iy,iz+1), f=hash3(ix+1,iy,iz+1), g=hash3(ix,iy+1,iz+1), h=hash3(ix+1,iy+1,iz+1);
  return mixf(mixf(mixf(a,b,fx),mixf(c,d,fx),fy), mixf(mixf(e,f,fx),mixf(g,h,fx),fy), fz)*2-1;
}
// snappy rise with a little overshoot (sand thrown up, settles)
static inline float eob(float x){ x = clampf(x,0,1); float c1 = 1.9f, c3 = c1+1; float y = x-1; return 1 + c3*y*y*y + c1*y*y; }
static inline float riseE(const Obj *o, float delay){ return eob((T - o->t0 - delay)/o->rdur); }
static inline float collE(const Obj *o, float delay){ float x = clampf((T - o->t1 - delay)/o->cdur, 0, 1); return x*x*(3-2*x); }

// ---- primitives (native units)
static inline float sdBox(v3 p, v3 b, float r){
  v3 q = V(fabsf(p.x)-b.x+r, fabsf(p.y)-b.y+r, fabsf(p.z)-b.z+r);
  float o = ln(V(maxf(q.x,0),maxf(q.y,0),maxf(q.z,0)));
  return o + minf(maxf(q.x,maxf(q.y,q.z)),0) - r;
}
static inline float sdCap(v3 p, v3 a, v3 b, float r){
  v3 pa = sb(p,a), ba = sb(b,a); float h = clampf(dt(pa,ba)/maxf(dt(ba,ba),1e-9f), 0, 1);
  return ln(sb(pa, sc(ba,h))) - r;
}
static inline float sdSph(v3 p, v3 c, float r){ return ln(sb(p,c)) - r; }
static inline float sdCylZ(v3 p, float r, float h){ float d1 = sqrtf(p.x*p.x+p.y*p.y) - r, d2 = fabsf(p.z) - h;
  return minf(maxf(d1,d2),0) + ln(V(maxf(d1,0),maxf(d2,0),0)); }
static inline float sdCylX(v3 p, float r, float h){ return sdCylZ(V(p.z,p.y,p.x), r, h); }
static inline float sdCylY(v3 p, float r, float h){ return sdCylZ(V(p.x,p.z,p.y), r, h); }
static inline float sdTorusZ(v3 p, float R, float r){ float q = sqrtf(p.x*p.x+p.y*p.y) - R; return sqrtf(q*q + p.z*p.z) - r; }
static inline float sdTorusX(v3 p, float R, float r){ float q = sqrtf(p.z*p.z+p.y*p.y) - R; return sqrtf(q*q + p.x*p.x) - r; }
static inline float smn(float a, float b, float k){ float h = clampf(0.5f+0.5f*(b-a)/k,0,1); return mixf(b,a,h) - k*h*(1-h); }
static inline v3 rotY(v3 p, float a){ float c = cosf(a), s = sinf(a); return V(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
static inline v3 rotZ(v3 p, float a){ float c = cosf(a), s = sinf(a); return V(c*p.x - s*p.y, s*p.x + c*p.y, p.z); }
static inline v3 rotX(v3 p, float a){ float c = cosf(a), s = sinf(a); return V(p.x, c*p.y - s*p.z, s*p.y + c*p.z); }

// ---- a sand person, about 1.9 tall, standing at y=0.  pose: 0 run (+x), 1 stand, 2 wave, 3 arms up, 4 lift, 5 sit,
//      6 arm over (friend), 7 point right-up, 8 point left-up
static float person(v3 q, int pose, float ph, float rep){
  // cheap bound
  float bd = sdCap(q, V(0,0.35f,0), V(0,1.75f,0), 0.85f);
  if (bd > 0.25f) return bd + 0.1f;
  v3 hip, nek, hed; float d;
  if (pose == 0){
    float bob = 0.05f*fabsf(sinf(ph));
    hip = V(0, 0.98f + bob, 0); nek = V(0.17f, 1.50f + bob, 0); hed = V(0.25f, 1.71f + bob, 0);
    d = sdCap(q, hip, nek, 0.17f);
    d = smn(d, sdSph(q, hed, 0.17f), 0.07f);
    for (int s = -1; s <= 1; s += 2){
      float p = ph + (s > 0 ? 0 : PI);
      float a = 0.80f*sinf(p);
      v3 kn = ad(hip, V(0.47f*sinf(a), -0.47f*cosf(a), s*0.11f));
      float sa = a - (0.25f + 1.25f*maxf(0, sinf(p + 1.7f)));
      v3 ft = ad(kn, V(0.47f*sinf(sa), -0.47f*cosf(sa), 0));
      d = smn(d, sdCap(q, ad(hip, V(0,0,s*0.11f)), kn, 0.115f), 0.05f);
      d = smn(d, sdCap(q, kn, ft, 0.09f), 0.04f);
      float ua = -0.85f*sinf(p);
      v3 sh = ad(nek, V(-0.03f, -0.07f, s*0.21f));
      v3 el = ad(sh, V(0.30f*sinf(ua), -0.30f*cosf(ua), 0));
      float fa = ua + 1.45f;
      v3 hn = ad(el, V(0.27f*sinf(fa), -0.27f*cosf(fa), 0));
      d = smn(d, sdCap(q, sh, el, 0.085f), 0.05f);
      d = smn(d, sdCap(q, el, hn, 0.075f), 0.03f);
    }
    return d;
  }
  if (pose == 5){            // seated on a sand couch, holding a controller, head nodding to the game
    hip = V(0, 0.62f, -0.15f); nek = V(0, 1.12f, -0.27f); hed = V(0.02f*sinf(ph), 1.33f, -0.22f + 0.02f*sinf(ph*0.7f));
    d = sdCap(q, hip, nek, 0.18f);
    d = smn(d, sdSph(q, hed, 0.17f), 0.07f);
    for (int s = -1; s <= 1; s += 2){
      v3 h2 = V(s*0.12f, 0.62f, -0.12f), kn = V(s*0.14f, 0.66f, 0.32f), ft = V(s*0.15f, 0.06f, 0.40f);
      d = smn(d, sdCap(q, h2, kn, 0.12f), 0.05f); d = smn(d, sdCap(q, kn, ft, 0.095f), 0.04f);
      v3 sh = V(s*0.21f, 1.05f, -0.24f), el = V(s*0.26f, 0.80f, 0.02f), hn = V(s*0.10f, 0.86f + 0.02f*sinf(ph*2), 0.30f);
      d = smn(d, sdCap(q, sh, el, 0.085f), 0.05f); d = smn(d, sdCap(q, el, hn, 0.075f), 0.03f);
    }
    d = smn(d, sdBox(sb(q, V(0, 0.87f + 0.02f*sinf(ph*2), 0.34f)), V(0.20f, 0.06f, 0.10f), 0.05f), 0.04f);
    return d;
  }
  // standing poses face the camera (+z)
  float sway = 0.03f*sinf(ph);
  hip = V(sway, 1.0f, 0); nek = V(sway*1.4f, 1.52f, 0); hed = V(sway*1.6f, 1.73f, 0.01f);
  if (pose == 4){ hip.y -= 0.12f*rep; nek.y -= 0.12f*rep; hed.y -= 0.12f*rep; }
  d = sdCap(q, hip, nek, 0.18f);
  d = smn(d, sdSph(q, hed, 0.17f), 0.07f);
  float stance = (pose == 4) ? 0.30f : 0.15f;
  for (int s = -1; s <= 1; s += 2){
    v3 h2 = ad(hip, V(s*0.11f, 0, 0));
    v3 kn = V(s*(stance*0.85f + 0.02f), 0.50f - (pose == 4 ? 0.06f*rep : 0), 0.04f);
    v3 ft = V(s*stance, 0.06f, 0.02f);
    d = smn(d, sdCap(q, h2, kn, 0.12f), 0.05f); d = smn(d, sdCap(q, kn, ft, 0.095f), 0.04f);
    v3 sh = ad(nek, V(s*0.22f, -0.08f, 0));
    v3 el, hn;
    if (pose == 3){ el = ad(sh, V(s*0.16f, 0.28f, 0.02f)); hn = ad(el, V(s*0.05f + 0.06f*sinf(ph*3 + s), 0.30f, 0)); }
    else if (pose == 4){ el = ad(sh, V(s*0.30f, 0.05f + 0.20f*rep, 0.03f)); hn = V(s*0.48f, sh.y + 0.10f + 0.50f*rep, 0.04f); }
    else if (pose == 2 && s > 0){ el = ad(sh, V(0.22f, 0.20f, 0.02f)); hn = ad(el, V(0.06f + 0.14f*sinf(ph*4), 0.30f, 0)); }
    else if (pose == 6 && s > 0){ el = ad(sh, V(0.26f, -0.10f, 0.06f)); hn = ad(el, V(0.40f, 0.10f, -0.02f)); }
    else if (pose == 7 && s > 0){ el = ad(sh, V(0.26f, 0.12f, 0.08f)); hn = ad(el, V(0.28f, 0.16f, 0.06f)); }
    else if (pose == 8 && s < 0){ el = ad(sh, V(-0.26f, 0.12f, 0.08f)); hn = ad(el, V(-0.28f, 0.16f, 0.06f)); }
    else { el = ad(sh, V(s*0.06f, -0.29f, 0.02f + 0.04f*sinf(ph + s))); hn = ad(el, V(s*0.02f, -0.27f, 0.05f)); }
    d = smn(d, sdCap(q, sh, el, 0.085f), 0.05f); d = smn(d, sdCap(q, el, hn, 0.075f), 0.03f);
  }
  if (pose == 4){   // barbell overhead
    float hy = nek.y - 0.08f + 0.10f + 0.50f*rep;
    d = smn(d, sdCap(q, V(-1.05f, hy, 0.04f), V(1.05f, hy, 0.04f), 0.05f), 0.03f);
    for (int s = -1; s <= 1; s += 2){
      d = minf(d, sdCylX(sb(q, V(s*0.82f, hy, 0.04f)), 0.34f, 0.05f) - 0.02f);
      d = minf(d, sdCylX(sb(q, V(s*0.95f, hy, 0.04f)), 0.27f, 0.05f) - 0.02f);
    }
  }
  return d;
}

// rise/collapse transform of one element: returns the element-space point (lifted up out of the ground) and an extra
// distance term for the melt
static inline v3 elemQ(const Obj *o, v3 q, float delay, float h, float *melt){
  float r = riseE(o, delay); float c = collE(o, delay*0.6f);
  float off = (1 - r)*(h*1.08f + 0.3f) + c*c*(h*0.95f + 0.2f);
  if (melt) *melt = c*(0.10f + 0.20f*c) + (1 - minf(r,1))*0.08f;
  return V(q.x, q.y + off, q.z);
}

#define ELEM(expr_q_delay_h) /* placeholder */

static float obj_native(const Obj *o, v3 q){
  float d = 1e3f, m;
  float tau = T - o->t0;
  switch (o->type){
  case CITY: {
    static const float B[9][5] = { {-3.35f,0.45f,3.1f,0.45f,0}, {-2.40f,0.50f,4.5f,0.50f,0}, {-1.35f,0.42f,3.7f,0.42f,2},
      {-0.30f,0.56f,6.0f,0.56f,1}, {0.80f,0.45f,4.2f,0.45f,0}, {1.85f,0.52f,5.3f,0.52f,2}, {2.95f,0.42f,3.0f,0.42f,0},
      {-1.85f,0.62f,2.6f,0.55f,3}, {1.35f,0.66f,3.4f,0.55f,3} };
    for (int i = 0; i < 9; i++){
      float zc = B[i][4] == 3 ? -1.0f : 0.0f;
      v3 p = elemQ(o, q, 0.035f*i, B[i][2], &m);
      v3 lp = sb(p, V(B[i][0], B[i][2]*0.5f, zc));
      float e = sdBox(lp, V(B[i][1], B[i][2]*0.5f, B[i][3]), 0.05f);
      if (B[i][4] == 1){ e = minf(e, sdBox(sb(lp, V(0, B[i][2]*0.5f + 0.5f, 0)), V(0.28f, 0.5f, 0.28f), 0.04f));
                         e = minf(e, sdCap(lp, V(0, B[i][2]*0.5f, 0), V(0, B[i][2]*0.5f + 1.7f, 0), 0.05f)); }
      if (B[i][4] == 2) e = minf(e, sdBox(sb(lp, V(0, B[i][2]*0.5f + 0.35f, 0)), V(B[i][1]*0.6f, 0.35f, B[i][3]*0.6f), 0.04f));
      // carved windows: shallow grooves on the faces
      if (e < 0.08f && lp.y < B[i][2]*0.5f - 0.15f){
        float gy = fabsf((lp.y*2.6f) - floorf(lp.y*2.6f) - 0.5f), gx = fabsf((lp.x*3.0f) - floorf(lp.x*3.0f) - 0.5f);
        if (gy > 0.36f || gx > 0.40f) e += 0.025f;
      }
      d = minf(d, e + m);
    }
  } break;
  case CONTROLLER: {
    float sway = 0.18f*sinf(tau*2.2f), tilt = 0.10f*sinf(tau*1.7f + 0.5f);
    v3 p = elemQ(o, q, 0, 3.6f, &m);
    v3 lp = rotZ(rotY(sb(p, V(0, 2.55f, 0)), sway), tilt);
    float e = sdBox(lp, V(1.75f, 0.62f, 0.42f), 0.38f);
    for (int s = -1; s <= 1; s += 2){
      e = smn(e, sdCap(lp, V(s*1.35f, -0.1f, 0), V(s*1.85f, -1.25f, 0.05f), 0.55f), 0.35f);
      e = smn(e, sdBox(sb(lp, V(s*1.3f, 0.78f, -0.05f)), V(0.45f, 0.12f, 0.28f), 0.08f), 0.06f);   // shoulder buttons
      e = minf(e, sdSph(lp, V(s*0.55f, -0.30f, 0.42f), 0.27f));                                    // sticks
    }
    e = minf(e, sdBox(sb(lp, V(-1.25f, 0.18f, 0.44f)), V(0.38f, 0.11f, 0.08f), 0.03f));            // d-pad
    e = minf(e, sdBox(sb(lp, V(-1.25f, 0.18f, 0.44f)), V(0.11f, 0.38f, 0.08f), 0.03f));
    for (int k = 0; k < 4; k++){ float a = k*PI*0.5f; e = minf(e, sdSph(lp, V(1.25f + 0.30f*cosf(a), 0.18f + 0.30f*sinf(a), 0.40f), 0.15f)); }
    // the sand column it stands on, back to the dunes
    v3 cq = sb(p, V(0, 0, 0)); float col = sdCap(cq, V(0, -0.4f, 0), V(0.0f, 1.6f, 0), 0.38f + 0.25f*sstep(1.4f, -0.3f, cq.y));
    d = smn(e, col, 0.35f) + m;
  } break;
  case LIFTER: {
    v3 p = elemQ(o, q, 0, 2.6f, &m);
    float rep = 0.5f - 0.5f*cosf(tau*2*PI*1.3f);
    d = person(p, 4, tau*2.0f, rep) + m;
  } break;
  case PAIR: {
    v3 p = elemQ(o, q, 0, 2.0f, &m);
    d = person(sb(p, V(-0.58f, 0, 0)), 6, tau*2.0f, 0);
    float m2; v3 p2 = elemQ(o, q, 0.06f, 2.0f, &m2);
    d = minf(d + m, person(sb(p2, V(0.58f, 0, 0)), 2, tau*2.0f + 1.0f, 0) + m2);
  } break;
  case TWO: {
    v3 p = elemQ(o, q, 0, 2.0f, &m);
    d = person(sb(p, V(-0.85f, 0, 0)), 7, tau*1.6f, 0);
    float m2; v3 p2 = elemQ(o, q, 0.07f, 2.0f, &m2);
    d = minf(d + m, person(sb(p2, V(0.85f, 0, 0)), 8, tau*1.6f + 2.0f, 0) + m2);
  } break;
  case SINKER: {
    v3 p = elemQ(o, q, 0, 2.3f, &m);
    float sink = 1.15f*sstep(0.25f, 2.2f, tau);
    d = person(V(p.x, p.y + sink, p.z), 3, tau*1.4f, 0) + m;
  } break;
  case RUNNER_BIG: {
    v3 p = elemQ(o, q, 0, 2.0f, &m);
    if (o->dir < 0) p.x = -p.x;
    d = person(p, 0, tau*2*PI*1.7f, 0) + m;
  } break;
  case SITTER: {
    v3 p = elemQ(o, q, 0, 1.6f, &m);
    float e = person(p, 5, tau*3.0f, 0);
    float couch = sdBox(sb(p, V(0, 0.27f, -0.05f)), V(0.95f, 0.27f, 0.50f), 0.10f);
    couch = minf(couch, sdBox(sb(p, V(0, 0.78f, -0.47f)), V(0.95f, 0.42f, 0.13f), 0.10f));
    for (int s = -1; s <= 1; s += 2) couch = minf(couch, sdBox(sb(p, V(s*0.92f, 0.55f, -0.05f)), V(0.13f, 0.20f, 0.50f), 0.08f));
    d = minf(e, couch) + m;
  } break;
  case CALENDAR: {
    v3 p = elemQ(o, q, 0, 5.4f, &m);
    v3 lp = sb(p, V(0, 2.75f, 0));
    float e = sdBox(lp, V(2.1f, 2.25f, 0.22f), 0.10f);
    e = smn(e, sdBox(sb(lp, V(0, 2.05f, 0.04f)), V(2.18f, 0.42f, 0.30f), 0.10f), 0.05f);           // header band
    for (int k = 0; k < 2; k++) e = minf(e, sdTorusX(sb(lp, V(-1.0f + 2.0f*k, 2.62f, 0)), 0.50f, 0.15f)); // binder rings
    { // a big raised J A N across the page (the month he's gone until)
      v3 hq = sb(lp, V(0, -0.35f, 0.30f)); float lw = 0.17f, e2 = 1e3f, S2 = 2.4f;
      #define CP(ax,ay,bx,by) e2 = minf(e2, sdCap(hq, V((ax)*S2,(ay)*S2,0), V((bx)*S2,(by)*S2,0), lw))
      CP(-0.70f, 0.26f, -0.42f, 0.26f); CP(-0.53f, 0.26f, -0.53f, -0.14f); CP(-0.53f, -0.14f, -0.64f, -0.26f); CP(-0.64f, -0.26f, -0.76f, -0.14f);
      CP(-0.30f, -0.26f, -0.12f, 0.26f); CP(-0.12f, 0.26f, 0.06f, -0.26f); CP(-0.23f, -0.06f, -0.01f, -0.06f);
      CP(0.24f, -0.26f, 0.24f, 0.26f); CP(0.24f, 0.26f, 0.62f, -0.26f); CP(0.62f, -0.26f, 0.62f, 0.26f);
      #undef CP
      e = minf(e, e2);
    }
    // pages flipping off the front, one after another
    for (int k = 0; k < 3; k++){
      float tf = tau - 0.30f - 0.32f*k; if (tf < 0 || tf > 0.6f) continue;
      float a = sstep(0, 0.45f, tf)*2.6f;
      v3 pp = rotX(sb(lp, V(0, 1.62f, 0.30f)), a);
      e = minf(e, sdBox(sb(pp, V(0, -1.75f, 0)), V(2.0f, 1.75f, 0.035f), 0.02f) + 0.6f*sstep(0.35f, 0.6f, tf));
    }
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 0.8f, 0), 0.9f);
    d = smn(e, col, 0.4f) + m;
  } break;
  case CLOCK: {
    v3 p = elemQ(o, q, 0, 5.6f, &m);
    v3 lp = sb(p, V(0, 3.05f, 0));
    float e = sdCylZ(lp, 2.3f, 0.26f);
    e = smn(e, sdTorusZ(lp, 2.32f, 0.24f), 0.06f);
    for (int k = 0; k < 12; k++){
      float a = k*PI/6; v3 tq = rotZ(lp, -a);
      e = minf(e, sdBox(sb(tq, V(0, 1.85f, 0.30f)), V(k%3==0 ? 0.11f : 0.07f, k%3==0 ? 0.28f : 0.18f, 0.10f), 0.03f));
    }
    float am = -tau*2*PI/2.2f;                                       // minute hand sweeping
    float tk = floorf(tau*3.0f) + sstep(0, 0.12f, tau*3.0f - floorf(tau*3.0f)); float as = -tk*2*PI/12;   // second hand ticking
    v3 hq = rotZ(lp, -am); e = minf(e, sdBox(sb(hq, V(0, 0.80f, 0.38f)), V(0.10f, 0.85f, 0.07f), 0.04f));
    hq = rotZ(lp, -as);    e = minf(e, sdBox(sb(hq, V(0, 0.95f, 0.46f)), V(0.05f, 1.05f, 0.05f), 0.03f));
    hq = rotZ(lp, -am/12 - 1.2f); e = minf(e, sdBox(sb(hq, V(0, 0.55f, 0.36f)), V(0.13f, 0.60f, 0.07f), 0.04f));
    e = minf(e, sdSph(lp, V(0, 0, 0.42f), 0.20f));
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 0.9f, 0), 0.75f);
    d = smn(e, col, 0.4f) + m;
  } break;
  case SUN: {
    float up = eob((tau)/0.42f);
    float c = collE(o, 0);
    float cy = -2.6f + 6.6f*up - 6.0f*c*c;
    v3 lp = sb(q, V(0, cy, 0));
    float e = sdCylZ(lp, 2.0f, 0.32f) - 0.08f;
    float ra = tau*0.6f;
    for (int k = 0; k < 12; k++){
      v3 rq = rotZ(lp, -(k*PI/6 + ra));
      e = minf(e, sdBox(sb(rq, V(0, 2.75f + 0.12f*sinf(tau*5 + k), 0)), V(0.16f, 0.48f, 0.14f), 0.08f));
    }
    float col = sdCap(q, V(0, -0.5f, 0), V(0, maxf(cy - 1.5f, -0.4f), 0), 0.55f);
    d = smn(e, col, 0.45f) + c*0.3f;
  } break;
  case TOWER: {
    for (int i = 0; i < 8; i++){
      float h = 0.76f;
      float r = riseE(o, 0.065f*i); float c = collE(o, 0.04f*(7 - i));
      float yb = 0.38f + h*i;
      float off = (1 - r)*h*1.05f + c*c*(yb + 0.6f);
      float w = 1.05f - 0.06f*i;
      v3 lp = rotY(sb(q, V(0, yb - off, 0)), 0.22f*i + 0.15f*sinf(tau*1.5f + i));
      d = minf(d, sdBox(lp, V(w, 0.36f, w), 0.07f) + c*0.15f);
    }
  } break;
  case GRID30: {      // the only one moving: a row of frozen sand figures, one runner sprinting past in front
    for (int k = 0; k < 6; k++){
      float fx = (k - 2.5f)*1.35f;
      v3 lq = sb(q, V(fx, 0, -1.0f));
      if (fabsf(lq.x) > 1.0f) continue;
      float r = riseE(o, 0.03f*k), c = collE(o, 0.02f*k);
      float off = (1 - r)*2.2f + c*c*2.3f;
      d = minf(d, person(V(lq.x, lq.y + off, lq.z), 1, 0.0f, 0) + c*0.18f);
    }
    {
      float rx = -3.4f + 3.6f*(T - o->t0);
      v3 lq = sb(q, V(rx, 0, 0.6f));
      float r = riseE(o, 0.08f), c = collE(o, 0);
      float off = (1 - r)*2.2f + c*c*2.3f;
      d = minf(d, person(V(lq.x, lq.y + off, lq.z), 0, (T - o->t0)*2*PI*1.9f, 0) + c*0.18f);
    }
  } break;
  case RUNNERS: case RUNNERS_BACK: {
    float dir = o->dir; v3 qq = q; if (dir < 0) qq.x = -qq.x;
    float drift = 1.2f*tau;
    for (int k = 0; k < 12; k++){
      int row = k / 4, colk = k % 4;
      int gone = (k % 2 == 1);
      if (o->mode > 0.5f && gone) continue;                          // only the ones still running
      float fx = (colk - 1.5f)*2.4f + (row - 1)*0.8f + 0.25f*sinf(k*1.7f) + drift;
      float fz = (row - 1)*1.15f;
      v3 lq = sb(qq, V(fx, 0, fz));
      if (fabsf(lq.x) > 1.3f || fabsf(lq.z) > 1.0f) { float bb = maxf(fabsf(lq.x) - 1.0f, fabsf(lq.z) - 0.7f); d = minf(d, maxf(bb, 0.2f)); continue; }
      float del = o->type == RUNNERS_BACK ? 0.03f*(3 - colk) + 0.02f*row : 0.03f*colk + 0.025f*row + 0.02f*(k % 3);
      float r = riseE(o, del), c = collE(o, del*0.5f);
      float cg = 0;
      if (gone && o->halfT > 0){ float x = clampf((T - o->halfT - 0.03f*k)/0.32f, 0, 1); cg = x*x*(3-2*x); }
      float cc = maxf(c, cg);
      float slow = (gone && o->halfT > 0) ? (1 - sstep(o->halfT - 0.25f, o->halfT, T)) : 1;
      float ph = (tau*2*PI*1.9f)*mixf(0.35f, 1.0f, slow) + k*1.3f;
      float off = (1 - r)*2.2f + cc*cc*2.3f;
      d = minf(d, person(V(lq.x, lq.y + off, lq.z), 0, ph, 0) + cc*0.18f);
    }
  } break;

  case SPEECH: {      // a speech bubble with "..." on it (it cracks and pours away on "don't")
    v3 p = elemQ(o, q, 0, 5.2f, &m);
    v3 lp = rotY(sb(p, V(0, 3.45f, 0)), 0.12f*sinf(tau*1.6f));
    float e = sdBox(lp, V(1.55f, 0.75f, 0.12f), 0.95f);
    v3 tq = sb(lp, V(-1.05f, -1.55f, 0));
    e = smn(e, sdCap(tq, V(0.35f, 0.45f, 0), V(-0.45f, -0.75f, 0), 0.30f), 0.25f);
    for (int k = -1; k <= 1; k++) e = smn(e, sdSph(lp, V(k*0.95f, 0, 0.95f), 0.36f), 0.12f);
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 0.9f, 0), 0.60f);
    d = smn(e, col, 0.4f) + m;
  } break;
  case TARGET: {      // a bullseye with an arrow in the centre
    v3 p = elemQ(o, q, 0, 5.6f, &m);
    v3 lp = rotX(sb(p, V(0, 3.15f, 0)), -0.18f);
    float e = sdCylZ(lp, 2.45f, 0.16f);
    float rings = 1e3f;
    for (int k = 0; k < 3; k++) rings = minf(rings, sdTorusZ(sb(lp, V(0, 0, 0.18f)), 0.75f + 0.75f*k, 0.17f));
    e = minf(e, rings);
    e = minf(e, sdCylZ(sb(lp, V(0, 0, 0.22f)), 0.38f, 0.18f));
    float hit = sstep(0.25f, 0.55f, tau);                 // the arrow flies in and sticks
    v3 a0 = V(0.0f, 0.0f, 0.25f), dirv = V(0.42f, 0.30f, 1.0f);
    float L = 3.0f, back = (1 - hit)*6.0f;
    v3 s0 = ad(a0, sc(dirv, back/ln(dirv))), s1 = ad(a0, sc(dirv, (back + L)/ln(dirv)));
    e = minf(e, sdCap(lp, s0, s1, 0.09f));
    for (int k = -1; k <= 1; k += 2){ v3 f0 = ad(s1, V(k*0.28f, 0.10f, -0.15f)); e = minf(e, sdCap(lp, sb(s1, sc(dirv, 0.55f/ln(dirv))), f0, 0.07f)); }
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 0.8f, 0), 0.65f);
    d = smn(e, col, 0.4f) + m;
  } break;
  case BOOK: {        // an open book on a sand lectern, its pages fanning
    v3 p = elemQ(o, q, 0, 4.4f, &m);
    v3 lp = rotX(sb(p, V(0, 2.75f, 0)), -0.55f);
    float e = 1e3f;
    for (int s2 = -1; s2 <= 1; s2 += 2){
      v3 pq = rotY(lp, s2*0.22f);
      v3 c = sb(pq, V(s2*1.35f, 0, 0));
      c.z += 0.18f*(1 - (c.x*c.x)/1.8f);                      // pages bulge up from the spine
      float pg = sdBox(c, V(1.25f, 1.65f, 0.10f), 0.06f);
      if (pg < 0.06f){ float gy = fabsf(c.y*2.4f - floorf(c.y*2.4f) - 0.5f); if (gy > 0.38f && fabsf(c.y) < 1.3f && fabsf(c.x) < 0.95f) pg += 0.03f; }
      e = minf(e, pg);
    }
    float fl = fmodf(tau*1.6f, 1.0f); float fa = PI*sstep(0.0f, 0.8f, fl);   // one page turning over
    v3 tq = rotY(lp, -fa); tq = sb(tq, V(1.25f, 0, 0.12f)); e = minf(e, sdBox(tq, V(1.15f, 1.55f, 0.05f), 0.04f));
    e = minf(e, sdCap(lp, V(0, -1.65f, -0.05f), V(0, 1.65f, -0.05f), 0.16f));
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 1.7f, 0), 0.55f);
    d = smn(e, col, 0.35f) + m;
  } break;
  case HEART: {       // a beating heart
    v3 p = elemQ(o, q, 0, 5.0f, &m);
    float beat = 1 + 0.07f*powf(maxf(0, sinf(tau*2*PI*1.3f)), 8.0f);
    v3 lp = sc(rotY(sb(p, V(0, 0.55f, 0)), 0.15f*sinf(tau*1.3f)), 1.0f/(4.3f*beat));
    float px = fabsf(lp.x), py = lp.y, h2;
    if (py + px > 1.0f){ float dx = px - 0.25f, dy = py - 0.75f; h2 = sqrtf(dx*dx + dy*dy) - 0.353553f; }
    else { float ax = px, ay = py - 1.0f; float t2 = 0.5f*maxf(px + py, 0); float bx = px - t2, by2 = py - t2;
           h2 = sqrtf(minf(ax*ax + ay*ay, bx*bx + by2*by2)) * (px - py > 0 ? 1.0f : -1.0f); }
    float dz = fabsf(lp.z) - 0.07f;
    float e2 = sqrtf(maxf(h2, 0)*maxf(h2, 0) + maxf(dz, 0)*maxf(dz, 0)) + minf(maxf(h2, dz), 0);
    float e = (e2 - 0.035f)*4.3f*beat;
    float col = sdCap(p, V(0, -0.3f, 0), V(0, 0.6f, 0), 0.45f);
    d = smn(e, col, 0.3f) + m;
  } break;
  default: break;
  }
  return d;
}

// lane / road: long features along local -z from the near end, in object units (Sc = 1 world unit)
static float lane_d(const Obj *o, v3 q, float gy){
  float y = q.y;   // height above the local ground
  float d = 1e3f;
  float z = -q.z;  // distance into the frame from the near end
  if (z < -1.0f) return maxf(-1.0f - z, 0) + 0.5f;
  if (o->type == LANE){
    float r = riseE(o, maxf(z, 0)*0.006f); float c = collE(o, maxf(z, 0)*0.004f);
    float h = 1.25f*r*(1 - c);
    for (int s = -1; s <= 1; s += 2){
      float wx = fabsf(q.x - s*3.0f) - 0.38f;
      float e = maxf(wx, y - h); e = maxf(e, -1.0f - z);
      d = minf(d, e);
      float lx = fabsf(q.x - s*1.0f) - 0.07f;                 // lane lines
      d = minf(d, maxf(maxf(lx, y - 0.10f*r*(1 - c)), -1.0f - z));
    }
    return d*0.8f;
  } else {
    float r = riseE(o, maxf(z, 0)*0.0045f); float c = collE(o, maxf(z, 0)*0.003f);
    float xc = 1.6f*sinf(z*0.025f);
    float x = q.x - xc;
    float h = 0.30f*r*(1 - c);
    float e = maxf(fabsf(x) - 2.3f, y - h);
    float curb = maxf(fabsf(fabsf(x) - 2.15f) - 0.12f, y - h - 0.12f*r*(1 - c));
    e = minf(e, curb);
    {   // marker posts every 9 units along both sides
      float zz = z - 9.0f*floorf(z/9.0f + 0.5f);
      for (int sd = -1; sd <= 1; sd += 2){
        float px = fabsf(x - sd*3.1f) ; float ph2 = 1.3f*r*(1 - c);
        float pe = maxf(maxf(sqrtf(px*px + zz*zz) - 0.16f, y - ph2), -y - 0.5f);
        e = minf(e, pe);
      }
    }
    float dash = (z*0.22f - floorf(z*0.22f)) < 0.5f ? 1.0f : 0.0f;
    if (dash > 0.5f && fabsf(x) < 0.12f) e = maxf(e, -(y - h + 0.05f));
    e = maxf(e, -1.0f - z);
    return e*0.8f;
  }
}

// world-space distance to one object (scaled), with a cheap bound
static float obj_d(const Obj *o, v3 p){
  v3 r = sb(p, o->A);
  v3 q = V(dt(r, o->X), r.y, dt(r, o->Z));
  if (o->type == LANE || o->type == ROAD){
    float gy = FLOOR + dune_h(p.x, p.z); return lane_d(o, V(q.x, p.y - gy, q.z), gy);
  }
  float s = o->Sc;
  q = sc(q, 1.0f/s);
  float bx = maxf(fabsf(q.x) - o->bw, 0), by = maxf(maxf(q.y - o->bh, o->by - q.y), 0), bz = maxf(fabsf(q.z) - o->bd, 0);
  float bd = sqrtf(bx*bx + by*by + bz*bz);
  if (bd > 0.5f) return (bd - 0.1f)*s;
  return obj_native(o, q)*s;
}

// ground height: dunes + the troughs the sculptures drain + ripples when they rise and fall + the sinker's whirlpool
static float ground_h(float x, float z){
  float h = FLOOR + dune_h(x, z);
  for (int i = 0; i < NO; i++){
    const Obj *o = &OB[i];
    float dx = x - o->A.x, dz = z - o->A.z;
    if (o->type == LANE || o->type == ROAD){
      float lx = dx*o->X.x + dz*o->X.z, lz = -(dx*o->Z.x + dz*o->Z.z);
      if (lz > -1.0f){ float w = o->type == LANE ? 3.0f : 2.3f; h -= 0.18f*o->rise*(1 - o->coll)*expf(-(fabsf(lx) - w - 1.0f)*(fabsf(lx) - w - 1.0f)/1.2f); }
      continue;
    }
    float s = o->Sc; float R0 = o->bw*s;
    float r = sqrtf(dx*dx + dz*dz);
    // sand drawn up into the sculpture: a soft trough around its footprint
    h -= 0.22f*s*o->rise*(1 - o->coll)*expf(-(r - R0*0.9f)*(r - R0*0.9f)/(0.6f*R0*R0 + 0.5f))*sstep(0.0f, 0.4f*R0, r);
    // swell rings when it rises and when it falls back
    float tr = T - o->t0, tc = T - o->t1;
    if (tr > 0 && tr < 1.6f){ float q = r - (R0*0.6f + 9.0f*tr); h += 0.16f*s*expf(-q*q/(0.5f*s + 0.4f))*sinf(2.2f*q/s)*expf(-tr*1.6f); }
    if (tc > 0 && tc < 1.6f){ float q = r - (R0*0.8f + 10.0f*tc); h += 0.22f*s*expf(-q*q/(0.5f*s + 0.4f))*sinf(2.2f*q/s + 1.0f)*expf(-tc*1.4f); }
    if (o->type == SINKER){
      float tau = T - o->t0; float g = sstep(0.0f, 0.5f, tau)*(1 - o->coll);
      float rr = r/s; float th = atan2f(dz, dx);
      h -= g*s*(0.55f*expf(-rr*rr/1.3f) + 0.06f*sinf(4*th - 5.0f*rr + 7.0f*tau)*expf(-rr*rr/4.0f));
    }
  }
  return h;
}

static float objs_d(v3 p, int *which){
  float d = 1e3f; int w = -1;
  for (int i = 0; i < NO; i++){ float e = obj_d(&OB[i], p); if (e < d){ d = e; w = i; } }
  if (which) *which = w;
  return d;
}
static float smin(float a, float b, float k, float *wt){
  float h = clampf(0.5f + 0.5f*(b - a)/k, 0, 1);
  if (wt) *wt = 1 - h;
  return mixf(b, a, h) - k*h*(1 - h);
}
// full sand surface. wv = how much of this point belongs to a risen sculpture
static float sand_d(v3 p, float *wv, int *wo){
  float gh = ground_h(p.x, p.z);
  float dtr = (p.y - gh)*0.72f;
  if (NO == 0){ if (wv) *wv = 0; if (wo) *wo = -1; return dtr; }
  int w; float dob = objs_d(p, &w);
  if (dob > 40.f){ if (wv) *wv = 0; if (wo) *wo = -1; return dtr; }
  float k = (w >= 0 && OB[w].type != LANE && OB[w].type != ROAD) ? 0.18f + 0.10f*OB[w].Sc : 0.25f;
  float w8; float d = smin(dtr, dob, k, &w8);
  if (w8 > 0.001f && w >= 0){
    // living sand on the bent part: grains streaming down the surface + lumpy clusters, stronger while it moves
    const Obj *o = &OB[w];
    float mv = 0.4f + 0.6f*o->act;
    float streak = sinf(14.0f*(p.y + 2.2f*T) + 2.4f*sinf(1.7f*p.x + 1.1f*p.z) + 1.2f*sinf(3.1f*p.z + 0.8f*p.y));
    float lump = vnoise(V(p.x*3.0f, p.y*3.0f - 2.4f*T, p.z*3.0f));
    float sc_ = (o->type == LANE || o->type == ROAD) ? 1.0f : minf(o->Sc, 3.0f);
    d += w8*sc_*(0.010f*streak*mv + 0.022f*lump*mv);
  }
  if (wv) *wv = w8;
  if (wo) *wo = w;
  return d;
}
static v3 normal_at(v3 p, float e){
  v3 k1=V(1,-1,-1), k2=V(-1,-1,1), k3=V(-1,1,-1), k4=V(1,1,1);
  v3 n = ad(ad(sc(k1, sand_d(ad(p,sc(k1,e)),NULL,NULL)), sc(k2, sand_d(ad(p,sc(k2,e)),NULL,NULL))),
            ad(sc(k3, sand_d(ad(p,sc(k3,e)),NULL,NULL)), sc(k4, sand_d(ad(p,sc(k4,e)),NULL,NULL))));
  return nz(n);
}
static float shadow_obj(v3 p, v3 L){
  if (NO == 0) return 1;
  float res = 1, tt = 0.12f;
  for (int i=0;i<40 && tt<30.f;i++){
    float d = objs_d(ad(p, sc(L, tt)), NULL);
    res = minf(res, 6.0f*d/tt);
    if (res < 0.01f) return 0.0f;
    tt += clampf(d, 0.05f, 1.5f);
  }
  return clampf(res, 0, 1);
}
static float YTOP;

static void shade(v3 ro, v3 rd, float *col, float *depth, float *cov, float *wav, float *oid){
  float tt = 0.2f, d = 0, wv = 0; int hit = 0; float tmax = 260.f; int wo = -1;
  for (int i=0;i<480;i++){
    v3 p = ad(ro, sc(rd, tt));
    if (rd.y > 0 && p.y > YTOP) break;
    d = sand_d(p, &wv, NULL);
    if (d < 0.0012f*tt + 0.0015f){ hit = 1; break; }
    tt += maxf(d*0.62f, 0.0015f*tt);
    if (tt > tmax) break;
  }
  const float *haze = HAZEC;
  if (!hit){
    if (rd.y < -0.002f){ col[0]=haze[0]; col[1]=haze[1]; col[2]=haze[2]; *depth = tmax; *cov = 1; *wav = 0; }
    else { col[0]=col[1]=col[2]=0; *depth = 1e4f; *cov = 0; *wav = 0; }
    *oid = 0; return;
  }
  v3 p = ad(ro, sc(rd, tt));
  sand_d(p, &wv, &wo);
  v3 n = normal_at(p, 0.0016f*tt + 0.002f);
  v3 L = nz(V(-0.78f, 0.48f, -0.40f));
  float diff = clampf(dt(n, L), 0, 1);
  float top = clampf(n.y, 0, 1);
  float sh = (NO > 0 && diff > 0.01f) ? shadow_obj(ad(p, sc(n, 0.05f)), L) : 1.0f;
  diff *= mixf(1.0f, sh, 0.85f);
  float rr2 = (p.x - CORE.x)*(p.x - CORE.x) + (p.z - CORE.z + 0.3f)*(p.z - CORE.z + 0.3f);
  float pool = expf(-rr2/7.0f)*BEAMG;
  float ring2 = (p.x - RING.x)*(p.x - RING.x) + (p.z - RING.z)*(p.z - RING.z);
  float hover = expf(-ring2/0.55f)*0.85f + expf(-ring2/2.5f)*0.25f;
  const float *sand = SANDC;
  // sculptures get a touch more fill from the sky so their shadow side still reads as a shape
  float k = 0.05f + 1.05f*powf(diff, 1.5f) + 0.10f*top*pool + 0.06f*top + 0.0f*wv*clampf(0.5f + 0.5f*n.z*0 + 0.5f*dt(n, sc(rd, -1)), 0, 1);
  // key fill from the camera side (upper right) on everything Axiom raises, so the sculpture's face reads as a shape
  if (wv > 0.002f){
    v3 Lf = nz(ad(ad(sc(FW, -1.0f), sc(UP, 0.9f)), sc(RT, 0.55f)));
    float fd = clampf(dt(n, Lf), 0, 1);
    k += 0.0f*fd;   /* 20 Nov: same sand colour, no sculpture-only fill */
  }
  float ao = 1;
  if (wv > 0.003f){
    float occ = 0, s = 1;
    for (int i=0;i<4;i++){ float h = 0.08f + 0.22f*i; float dd = sand_d(ad(p, sc(n, h)), NULL, NULL); occ += (h - dd)*s; s *= 0.7f; }
    ao = clampf(1.0f - 0.55f*occ, 0.35f, 1);
  }
  float c[3];
  for (int j=0;j<3;j++) c[j] = sand[j]*k*ao;
  float pg[3] = {PALEC[0]*0.95f, PALEC[1]*0.82f, PALEC[2]*0.55f};
  for (int j=0;j<3;j++) c[j] += pg[j]*0.16f*pool*top*top;
  float rgb[3] = {RGB.x, RGB.y, RGB.z};
  for (int j=0;j<3;j++) c[j] += rgb[j]*0.42f*hover*top;
  float teal[3] = {PALEC[0]*0.35f, PALEC[1]*0.85f, PALEC[2]*0.9f};
  for (int j=0;j<3;j++) c[j] += teal[j]*0.035f*clampf(-n.x, 0, 1);
  // Axiom's sand hands: two glowing point lights in the line colour that light what they bend
  for (int hnd = 0; hnd < 2; hnd++){
    v3 hp = hnd ? HB : HA; v3 lc = sb(hp, p); float ld = ln(lc); lc = sc(lc, 1.0f/maxf(ld, 1e-3f));
    float d2 = ld*ld; float s0 = 40.0f*HG/(d2 + 12.0f);
    float li = clampf(dt(n, lc), 0, 1)*s0;
    for (int j=0;j<3;j++) c[j] += rgb[j]*0.30f*li*0.35f;   /* hand light is a light, same on dune and sculpture */
  }
  // the sculpture he is bending right now glows faintly in the line colour along its edges
  float ndv = clampf(-dt(rd, n), 0, 1);
  float act = (wo >= 0) ? OB[wo].act : 0;
  float edge = powf(1 - ndv, 3.0f)*wv;
  for (int j=0;j<3;j++) c[j] += rgb[j]*0.30f*edge*(0.35f + 0.65f*act);
  float bl = clampf(dt(rd, L), 0, 1);
  float rim = powf(1 - ndv, 4.0f)*(0.25f + 0.75f*bl)*wv*sh;
  const float *pale = PALEC;
  for (int j=0;j<3;j++) c[j] += pale[j]*0.30f*rim;
  float hsh;
  if (wv > 0.5f) hsh = hash3(floorf(p.x*26), floorf(p.y*26), floorf(p.z*26))*2 - 1;
  else { float cx = floorf(p.x*26), cz = floorf(p.z*26); float q = sinf(cx*12.9898f + cz*78.233f)*43758.5453f; hsh = q - truncf(q); }
  float gl = (fabsf(hsh) > 0.9980f)*(0.5f + 0.5f*sinf(T*3.0f + hsh*40))*(0.3f + diff + pool);
  for (int j=0;j<3;j++) c[j] += pale[j]*gl*0.55f*expf(-tt/18);
  float fog = 1 - expf(-minf(tt, 400.f)/70.0f);   /* 20 Nov: same haze as the dunes */
  for (int j=0;j<3;j++) col[j] = c[j]*(1 - fog) + haze[j]*fog;
  *depth = tt; *cov = 1; *wav = wv; *oid = (wv > 0.5f && wo >= 0) ? (OB[wo].seed + 1.0f) : 0;
}

static void setup_obj(Obj *o, const float *r){
  o->type = (int)r[0]; o->A = V(r[1], r[2], r[3]); o->X = V(r[4], 0, r[5]); o->Z = V(-r[5], 0, r[4]);
  o->Sc = r[6]; o->t0 = r[7]; o->t1 = r[8]; o->seed = r[9]; o->dir = r[10]; o->halfT = r[11]; o->mode = r[12];
  o->rdur = r[13]; o->cdur = r[14];
  float bw = 3, bh = 3, bd = 1.5f, by = -0.3f;
  switch (o->type){
    case CITY: bw = 4.0f; bh = 8.0f; bd = 1.8f; break;
    case CONTROLLER: bw = 2.9f; bh = 3.6f; bd = 1.2f; break;
    case LIFTER: bw = 1.5f; bh = 2.9f; bd = 0.8f; break;
    case PAIR: case TWO: bw = 1.7f; bh = 2.2f; bd = 0.8f; break;
    case SINKER: bw = 0.9f; bh = 2.5f; bd = 0.7f; by = -1.6f; break;
    case RUNNER_BIG: bw = 1.1f; bh = 2.1f; bd = 0.7f; break;
    case SITTER: bw = 1.2f; bh = 1.7f; bd = 1.0f; break;
    case CALENDAR: bw = 2.6f; bh = 5.6f; bd = 2.3f; break;
    case CLOCK: bw = 2.9f; bh = 5.8f; bd = 0.9f; break;
    case SUN: bw = 3.8f; bh = 7.8f; bd = 0.8f; by = -5.5f; break;
    case TOWER: bw = 1.6f; bh = 6.6f; bd = 1.6f; break;
    case GRID30: bw = 4.6f; bh = 2.1f; bd = 1.8f; break;
    case RUNNERS: case RUNNERS_BACK: bw = 7.5f; bh = 2.1f; bd = 2.4f; break;
    case SPEECH: bw = 2.9f; bh = 5.2f; bd = 1.3f; break;
    case TARGET: bw = 2.9f; bh = 5.8f; bd = 2.6f; break;
    case BOOK: bw = 3.0f; bh = 4.6f; bd = 1.8f; break;
    case HEART: bw = 2.4f; bh = 5.2f; bd = 0.9f; break;
  }
  o->bw = bw; o->bh = bh; o->bd = bd; o->by = by - 0.5f;
  float tr = (T - o->t0)/o->rdur, tc = (T - o->t1)/o->cdur;
  o->rise = clampf(tr, 0, 1); o->coll = clampf(tc, 0, 1);
  float a1 = (tr > -0.2f && tr < 1.6f) ? 1.0f - clampf((tr - 1.0f)/0.6f, 0, 1) : 0;
  float a2 = (tc > -0.1f && tc < 1.2f) ? 1.0f : 0;
  o->act = maxf(a1, a2);
  if (o->halfT > 0 && fabsf(T - o->halfT) < 0.5f) o->act = 1;
}

int main(int argc, char **argv){
  loadSandCfg();
  if (argc < 12){ fprintf(stderr, "usage\n"); return 1; }
  int frame = atoi(argv[1]); int NOBJ = atoi(argv[4]);
  int W = atoi(argv[9]), H = atoi(argv[10]), SPP = atoi(argv[11]);
  FILE *f = fopen(argv[2], "rb"); fseek(f, (long)frame*48*sizeof(float), SEEK_SET); if (fread(S, sizeof(float), 48, f) != 48) return 2; fclose(f);
  RO = V(S[0],S[1],S[2]); FW = V(S[3],S[4],S[5]); RT = V(S[6],S[7],S[8]); UP = V(S[9],S[10],S[11]); TH = S[12]; T = S[13];
  CORE = V(S[14],S[15],S[16]); BEAMG = S[17]; RGB = V(S[18],S[19],S[20]); RING = V(S[21],S[22],S[23]);
  HA = V(S[24],S[25],S[26]); HB = V(S[27],S[28],S[29]); HG = S[30];
  float *ob = malloc(sizeof(float)*20*(NOBJ > 0 ? NOBJ : 1));
  if (NOBJ > 0){ f = fopen(argv[3], "rb"); fseek(f, (long)frame*20*NOBJ*sizeof(float), SEEK_SET); if (fread(ob, sizeof(float), 20*NOBJ, f) != (size_t)(20*NOBJ)) return 3; fclose(f); }
  YTOP = FLOOR + 1.6f;
  for (int i = 0; i < NOBJ && NO < 8; i++){
    const float *r = ob + 20*i;
    if (T < r[7] - 0.05f || T > r[8] + r[14] + 0.15f) continue;
    setup_obj(&OB[NO], r);
    float top = OB[NO].A.y + (OB[NO].type == LANE || OB[NO].type == ROAD ? 2.0f : (OB[NO].bh + 1.0f)*OB[NO].Sc);
    if (top > YTOP) YTOP = top;
    NO++;
  }
  float *bc = calloc((size_t)W*H*3, sizeof(float)), *bd = calloc((size_t)W*H, sizeof(float));
  float *bm = calloc((size_t)W*H, sizeof(float)), *bw = calloc((size_t)W*H, sizeof(float));
  float offs[16][2];
  for (int k=0;k<16;k++){ offs[k][0] = fmodf(0.5f + 0.7548777f*(k+1), 1.0f); offs[k][1] = fmodf(0.5f + 0.5698403f*(k+1), 1.0f); }
  #pragma omp parallel for schedule(dynamic,2)
  for (int y=0;y<H;y++){
    for (int x=0;x<W;x++){
      float ac[3] = {0,0,0}, am = 0, aw = 0, dmin = 1e4f, oi = 0;
      for (int s=0;s<SPP;s++){
        float ox = SPP==1 ? 0.5f : offs[s][0], oy = SPP==1 ? 0.5f : offs[s][1];
        float u = ((x+ox)/W*2.0f - 1.0f)*TH*((float)W/H);
        float v = (1.0f - (y+oy)/H*2.0f)*TH;
        v3 d = ad(FW, ad(sc(RT,u), sc(UP,v)));
        float dl = ln(d); v3 rd = sc(d, 1.0f/dl);
        float c[3], dep, cov, wv, id;
        shade(RO, rd, c, &dep, &cov, &wv, &id);
        ac[0]+=c[0]; ac[1]+=c[1]; ac[2]+=c[2]; am += cov; aw += wv; if (dep < dmin) dmin = dep; if (id > oi) oi = id;
      }
      size_t i = (size_t)y*W + x;
      bc[3*i]=ac[0]/SPP; bc[3*i+1]=ac[1]/SPP; bc[3*i+2]=ac[2]/SPP; bm[i]=am/SPP; bd[i]=dmin; bw[i]=aw/SPP + oi*0; 
      if (oi > 0) bw[i] = aw/SPP + 10.0f*oi;     // encode the object index in the tens
    }
  }
  f = fopen(argv[5], "wb"); fwrite(bc, sizeof(float), (size_t)W*H*3, f); fclose(f);
  f = fopen(argv[6], "wb"); fwrite(bd, sizeof(float), (size_t)W*H, f); fclose(f);
  f = fopen(argv[7], "wb"); fwrite(bm, sizeof(float), (size_t)W*H, f); fclose(f);
  f = fopen(argv[8], "wb"); fwrite(bw, sizeof(float), (size_t)W*H, f); fclose(f);
  return 0;
}
