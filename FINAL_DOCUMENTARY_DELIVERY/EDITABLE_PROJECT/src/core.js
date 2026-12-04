/* =====================================================================
   CHATTOGRAM DOCUMENTARY — 2D/2.5D RENDER ENGINE (core)
   Pure 2D canvas.  No 3D, no WebGL.  Every frame is a deterministic
   function of time t (seconds), so any frame can be re-rendered alone.
   ===================================================================== */
'use strict';
const W = 1920, H = 1080;
const COL = {
  navy: '#101D2B', navy2: '#0B1520', gold: '#D0A45C', gold2: '#E8C27E', ivory: '#E9E1D2',
  green: '#315C49', green2: '#244536', green3: '#3F7058', terra: '#9B493B', ocean: '#174B68',
  ocean2: '#1E5F80', ink: '#3A2E22', parch: '#E3D3B0', parch2: '#CDB88F', purple: '#6E5A8C',
  red: '#B23A2E', mughal: '#4E7A3A'
};
const F = {
  serif: '"NotoSerifBengali"', hind: '"HindSiliguri"', inter: '"InterX"'
};

/* ---------------- math & easing ---------------- */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // ease in-out cubic
const eo = u => 1 - Math.pow(1 - u, 3);                                         // ease out cubic
const ei = u => u * u * u;
const sm = (t, a, b) => eio(seg(t, a, b));
const smo = (t, a, b) => eo(seg(t, a, b));
// fade in over [a,a+fi], hold, fade out over [b-fo,b]
const win = (t, a, b, fi = 0.5, fo = 0.5) => Math.min(smo(t, a, a + fi), 1 - sm(t, b - fo, b));
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); }
function fbm(x, o = 4) { let a = 0.5, s = 0, n = 0; for (let k = 0; k < o; k++) { s += a * vnoise(x); n += a; x *= 2.03; a *= 0.5; } return s / n; }
function rgba(hex, a) {
  const h = hex.replace('#', ''); const n = parseInt(h, 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
function mixHex(h1, h2, u) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(lerp(a >> 16 & 255, b >> 16 & 255, u)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, u)), bl = Math.round(lerp(a & 255, b & 255, u));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}
const BN = '০১২৩৪৫৬৭৮৯';
const bn = s => String(s).replace(/[0-9]/g, d => BN[+d]);

/* ---------------- timeline helpers ---------------- */
// P(scene, i): start (s) of the i-th script phrase of a scene;  PE: its end.
function phrase(s, i) { return TL.phrases.find(p => p.scene === s && p.i === i); }
const P = (s, i) => phrase(s, i).start;
const PE = (s, i) => phrase(s, i).end;
const SC = n => TL.scenes[n - 1];

/* ---------------- offscreen helpers ---------------- */
function mkCanvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let PAPER = null, GRAIN = null, VIGN = null;
function buildTextures() {
  // parchment texture (static)
  PAPER = mkCanvas(960, 540);
  const p = PAPER.getContext('2d');
  p.fillStyle = COL.parch; p.fillRect(0, 0, 960, 540);
  const id = p.getImageData(0, 0, 960, 540); const d = id.data;
  for (let y = 0; y < 540; y++) for (let x = 0; x < 960; x++) {
    const k = (y * 960 + x) * 4;
    const n = (fbm(x * 0.013 + y * 0.002, 4) - 0.5) * 34 + (fbm(y * 0.017 + 50 + x * 0.003, 3) - 0.5) * 20 + (hash(x * 7.1 + y * 13.3) - 0.5) * 10;
    d[k] += n; d[k + 1] += n * 0.92; d[k + 2] += n * 0.75;
  }
  p.putImageData(id, 0, 0);
  const g = p.createRadialGradient(480, 270, 150, 480, 270, 620);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,60,20,0.35)');
  p.fillStyle = g; p.fillRect(0, 0, 960, 540);
  // film grain (static, very light — keeps the encode clean)
  GRAIN = mkCanvas(512, 512);
  const gctx = GRAIN.getContext('2d'); const gi = gctx.createImageData(512, 512);
  for (let i = 0; i < gi.data.length; i += 4) { const v = 128 + (hash(i * 0.37) - 0.5) * 60; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255; }
  gctx.putImageData(gi, 0, 0);
  VIGN = mkCanvas(W, H);
  const v = VIGN.getContext('2d');
  const vg = v.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  v.fillStyle = vg; v.fillRect(0, 0, W, H);
}

/* =====================================================================
   MAP ENGINE — Web-Mercator, camera = {lon, lat, z (px per degree lon)}
   ===================================================================== */
const D2R = Math.PI / 180;
const mY = lat => Math.log(Math.tan(Math.PI / 4 + lat * D2R / 2)) / D2R;
function proj(cam, lon, lat) {
  return [W / 2 + (lon - cam.lon) * cam.z, H / 2 - (mY(lat) - mY(cam.lat)) * cam.z];
}
function unproj(cam, x, y) {
  const lon = cam.lon + (x - W / 2) / cam.z;
  const my = mY(cam.lat) - (y - H / 2) / cam.z;
  const lat = (2 * Math.atan(Math.exp(my * D2R)) - Math.PI / 2) / D2R;
  return [lon, lat];
}
// interpolate cameras: geometric zoom, centre moves in a zoom-aware way
function camLerp(a, b, u) {
  const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), u));
  // weight centre motion so the target stays stable while zooming in
  const w = (a.z === b.z) ? u : (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z);
  return { lon: lerp(a.lon, b.lon, w), lat: lerp(a.lat, b.lat, w), z };
}
// keyframed camera: keys = [[time, cam], ...]; eased between keys
function camAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, c0] = keys[i], [t1, c1] = keys[i + 1];
    if (t <= t1) return camLerp(c0, c1, eio(seg(t, t0, t1)));
  }
  return keys[keys.length - 1][1];
}
function chooseLod(cam) {
  const [l0, b0] = unproj(cam, 0, H), [l1, b1] = unproj(cam, W, 0);
  const inside = bb => l0 >= bb[0] && b0 >= bb[1] && l1 <= bb[2] && b1 <= bb[3];
  if (inside(GEO.lods.local.bbox)) return 'local';
  if (inside(GEO.lods.region.bbox)) return 'region';
  return 'wide';
}
function pathRings(ctx, cam, rings) {
  for (const r of rings) {
    for (let i = 0; i < r.length; i++) {
      const [x, y] = proj(cam, r[i][0], r[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
}
function pathLine(ctx, cam, pts, prog = 1) {
  // prog in [0,1]: partial draw along cumulative length
  const P2 = pts.map(p => proj(cam, p[0], p[1]));
  let L = 0; const seglen = [];
  for (let i = 1; i < P2.length; i++) { const d = Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); seglen.push(d); L += d; }
  const target = L * prog; let acc = 0;
  ctx.moveTo(P2[0][0], P2[0][1]);
  let tip = P2[0];
  for (let i = 1; i < P2.length; i++) {
    if (acc + seglen[i - 1] >= target) {
      const u = (target - acc) / (seglen[i - 1] || 1);
      tip = [lerp(P2[i - 1][0], P2[i][0], u), lerp(P2[i - 1][1], P2[i][1], u)];
      ctx.lineTo(tip[0], tip[1]); return tip;
    }
    acc += seglen[i - 1]; ctx.lineTo(P2[i][0], P2[i][1]); tip = P2[i];
  }
  return tip;
}
// smooth a polyline (Catmull-Rom resample) — used for routes
function smoothPts(pts, n = 12) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const MAPSTYLE = {
  modern: { sea0: '#0E2233', sea1: '#174B68', land: '#22352E', land2: '#2B4438', hl: '#35594A', coast: '#D9CBB0', border: 'rgba(233,225,210,0.35)', river: '#5FA3C4', grat: 'rgba(233,225,210,0.07)', label: COL.ivory, shallow: 'rgba(95,163,196,0.20)' },
  night: { sea0: '#070F18', sea1: '#0E2638', land: '#141E1C', land2: '#182521', hl: '#1F302A', coast: '#8C9BA6', border: 'rgba(200,210,220,0.22)', river: '#3E7BA0', grat: 'rgba(200,210,220,0.05)', label: '#C9D3DC', shallow: 'rgba(62,123,160,0.16)' },
  parch: { sea0: '#8EA9AA', sea1: '#6F8F95', land: '#E2D2AC', land2: '#D8C49A', hl: '#E8D6A8', coast: '#4A3A28', border: 'rgba(74,58,40,0.45)', river: '#4F7F94', grat: 'rgba(74,58,40,0.12)', label: COL.ink, shallow: 'rgba(80,110,110,0.18)' },
  dusk: { sea0: '#1A1A2E', sea1: '#3B3050', land: '#26222A', land2: '#2E2830', hl: '#3A3036', coast: '#E7B07A', border: 'rgba(240,200,160,0.3)', river: '#8FA9C9', grat: 'rgba(240,200,160,0.06)', label: '#F3E3CF', shallow: 'rgba(231,176,122,0.12)' },
  day: { sea0: '#13405C', sea1: '#2A6F92', land: '#2E4A3C', land2: '#365645', hl: '#41664F', coast: '#EFE6D3', border: 'rgba(239,230,211,0.4)', river: '#7DC0DE', grat: 'rgba(239,230,211,0.07)', label: COL.ivory, shallow: 'rgba(125,192,222,0.22)' },
};

/* drawMap(ctx, cam, opts)
   opts: style, highlight:[iso...], hlColor, borders, rivers:true|names, riverProg:{name:prog},
         hills: 0..1 (CHT ridge layers), grat, coastGlow, landAlpha, lakes, karnaphuliGlow */
function drawMap(ctx, cam, o = {}) {
  const S = MAPSTYLE[o.style || 'modern'];
  const lod = chooseLod(cam);
  const data = GEO.lods[lod].countries;
  // sea
  const sg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  sg.addColorStop(0, S.sea0); sg.addColorStop(1, S.sea1);
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  if (o.style === 'parch' && PAPER) { ctx.globalAlpha = 0.22; ctx.drawImage(PAPER, 0, 0, W, H); ctx.globalAlpha = 1; }
  // graticule
  if (o.grat !== false) drawGraticule(ctx, cam, S);
  // shallow-water halo along coasts
  ctx.save();
  ctx.beginPath(); for (const c of data) pathRings(ctx, cam, c.rings);
  ctx.strokeStyle = S.shallow; ctx.lineJoin = 'round';
  const hz = clamp(cam.z / 40, 4, 26);
  ctx.lineWidth = hz * 2.2; ctx.stroke(); ctx.lineWidth = hz; ctx.stroke();
  // land
  ctx.fillStyle = S.land; ctx.globalAlpha = o.landAlpha ?? 1; ctx.fill('evenodd');
  ctx.restore();
  if (o.style === 'parch' && PAPER) {
    ctx.save(); ctx.beginPath(); for (const c of data) pathRings(ctx, cam, c.rings); ctx.clip();
    ctx.globalAlpha = 0.9; ctx.drawImage(PAPER, 0, 0, W, H); ctx.restore();
  }
  // highlighted countries
  if (o.highlight && o.highlight.length) {
    ctx.save(); ctx.beginPath();
    for (const c of data) if (o.highlight.includes(c.iso)) pathRings(ctx, cam, c.rings);
    ctx.fillStyle = o.hlColor || S.hl; ctx.globalAlpha = o.hlAlpha ?? 1; ctx.fill(); ctx.restore();
  }
  if (o.hills) drawRidges(ctx, cam, o.hills, o.style || 'modern', o.t || 0);
  if (o.lakes !== false) drawLakes(ctx, cam, S);
  // rivers
  if (o.rivers !== false) drawRivers(ctx, cam, S, o);
  // borders
  if (o.borders !== false) {
    ctx.save(); ctx.beginPath(); for (const c of data) pathRings(ctx, cam, c.rings);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = S.border; ctx.lineWidth = 1.2; ctx.globalAlpha = o.borderAlpha ?? 1; ctx.stroke(); ctx.restore();
  }
  // coastline (Natural Earth coastline layer, so land borders are not drawn as coast)
  ctx.save(); ctx.beginPath();
  for (const ln of GEO.lods[lod].coast) {
    ln.forEach((p, i) => { const [x, y] = proj(cam, p[0], p[1]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  }
  ctx.strokeStyle = S.coast; ctx.lineWidth = o.coastW || 1.6; ctx.globalAlpha = (o.coastAlpha ?? 0.9); ctx.lineJoin = 'round';
  if (o.coastProg !== undefined && o.coastProg < 1) ctx.setLineDash([o.coastProg * 9000 + 0.01, 100000]);
  ctx.stroke(); ctx.restore();
  return S;
}
function drawGraticule(ctx, cam, S) {
  const [l0, b0] = unproj(cam, 0, H), [l1, b1] = unproj(cam, W, 0);
  const span = l1 - l0;
  const step = span > 60 ? 10 : span > 20 ? 5 : span > 6 ? 1 : span > 2 ? 0.5 : 0.1;
  ctx.save(); ctx.strokeStyle = S.grat; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let lo = Math.ceil(l0 / step) * step; lo <= l1; lo += step) { const [x] = proj(cam, lo, 0); ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let la = Math.ceil(b0 / step) * step; la <= b1; la += step) { const [, y] = proj(cam, 0, la); ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke(); ctx.restore();
}
function drawLakes(ctx, cam, S) {
  ctx.save(); ctx.beginPath();
  for (const l of GEO.lakes) pathRings(ctx, cam, l.rings);
  ctx.fillStyle = S.river; ctx.globalAlpha = 0.75; ctx.fill(); ctx.restore();
}
const KARNA = () => GEO.rivers.filter(r => r.name.startsWith('Karnaphuli'));
let KARNA_PATH = null;
function karnaphuliPath() {
  if (KARNA_PATH) return KARNA_PATH;
  const up = GEO.rivers.find(r => r.name === 'Karnaphuli (upper, NE)').pts;
  const lo = GEO.rivers.find(r => r.name === 'Karnaphuli (lower, simplified)').pts;
  // NE line runs from Kaptai (east) downstream to the west
  const upper = up[0][0] > up[up.length - 1][0] ? up : up.slice().reverse();
  KARNA_PATH = upper.concat(lo.slice(1));
  return KARNA_PATH;
}
function drawRivers(ctx, cam, S, o) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const zf = clamp(cam.z / 120, 0.5, 3);
  for (const r of GEO.rivers) {
    if (r.name.startsWith('Karnaphuli')) continue;
    ctx.beginPath(); pathLine(ctx, cam, r.pts);
    ctx.strokeStyle = S.river; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(0.8, (3.2 - r.scalerank * 0.3) * zf * 0.6); ctx.stroke();
  }
  const kp = o.karnaProg ?? 1;
  if (kp > 0) {
    const pts = karnaphuliPath();
    const w = clamp(cam.z / 120, 1.2, 9);
    if (o.karnaGlow) {
      ctx.beginPath(); pathLine(ctx, cam, pts, kp);
      ctx.strokeStyle = rgba(COL.gold, 0.35 * o.karnaGlow); ctx.lineWidth = w * 5; ctx.globalAlpha = 1; ctx.stroke();
    }
    ctx.beginPath(); const tip = pathLine(ctx, cam, pts, kp);
    ctx.strokeStyle = o.karnaGlow ? mixHex(S.river.length === 7 ? S.river : '#5FA3C4', '#BFE3F2', 0.4) : S.river; ctx.globalAlpha = 0.95; ctx.lineWidth = w; ctx.stroke();
    if (kp < 1 && kp > 0) { ctx.beginPath(); ctx.arc(tip[0], tip[1], w * 1.6, 0, 7); ctx.fillStyle = '#D8F0FA'; ctx.fill(); }
  }
  ctx.restore();
}
/* Hill ridges: stylised NNW–SSE ridge lines (the true trend of the Sitakunda
   range and Chittagong Hill Tracts folds), clipped to land.  prog 0..1 lets
   the ridge layers rise in sequence (restrained 2.5D: a light/shadow pair
   and a small vertical lift — no 3D terrain). */
let RIDGES = null;
function ridgeSet() {
  if (RIDGES) return RIDGES;
  RIDGES = [];
  // Sitakunda range: north of the city, along the coast
  RIDGES.push({ L: 0, pts: [[91.60, 23.02], [91.66, 22.80], [91.71, 22.62], [91.76, 22.48], [91.80, 22.40]] });
  RIDGES.push({ L: 1, pts: [[91.68, 23.05], [91.74, 22.84], [91.79, 22.66], [91.84, 22.52]] });
  // Chittagong Hill Tracts folds (east of the Karnaphuli / Sangu plains):
  // irregular spacing and lengths so they read as terrain, not stripes
  let lon0 = 91.97;
  for (let k = 0; k < 9; k++) {
    lon0 += 0.07 + hash(k * 4.7) * 0.07;
    const top = 23.5 - hash(k * 2.3) * 0.5, bot = 21.2 + hash(k * 6.1) * 0.6;
    const n = 26, pts = [];
    for (let j = 0; j <= n; j++) {
      const lat = lerp(top, bot, j / n);
      const lon = lon0 + (lat - 22.3) * (-0.16) + (fbm(k * 9.1 + j * 0.35) - 0.5) * 0.07;
      pts.push([lon, lat]);
    }
    RIDGES.push({ L: 1 + (k % 3), pts });
  }
  return RIDGES;
}
function drawRidges(ctx, cam, prog, style, t) {
  const lod = chooseLod(cam);
  ctx.save();
  ctx.beginPath(); for (const c of GEO.lods[lod].countries) if (['BGD', 'IND', 'MMR'].includes(c.iso)) pathRings(ctx, cam, c.rings);
  ctx.clip();
  const pal = style === 'parch' ? { sh: 'rgba(60,70,40,0.35)', md: 'rgba(96,118,74,0.55)', hi: 'rgba(235,225,190,0.35)' }
    : style === 'night' ? { sh: 'rgba(0,0,0,0.35)', md: 'rgba(52,86,70,0.55)', hi: 'rgba(150,180,170,0.15)' }
      : style === 'dusk' ? { sh: 'rgba(0,0,0,0.35)', md: 'rgba(70,62,72,0.65)', hi: 'rgba(240,180,130,0.22)' }
        : { sh: 'rgba(5,15,10,0.40)', md: 'rgba(58,108,84,0.70)', hi: 'rgba(170,210,180,0.25)' };
  const w = clamp(cam.z * 0.008, 1.0, 7);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of ridgeSet()) {
    const lp = clamp(prog * 3.2 - r.L * 0.55, 0, 1);
    if (lp <= 0) continue;
    const lift = (1 - eo(lp)) * 18;
    ctx.globalAlpha = eo(lp);
    const P2 = smoothPts(r.pts, 4).map(p => proj(cam, p[0], p[1]));
    const line = (dx, dy) => { ctx.beginPath(); P2.forEach(([x, y], i) => i ? ctx.lineTo(x + dx, y + dy - lift) : ctx.moveTo(x + dx, y + dy - lift)); };
    // soft hill mass, shadow side, crest highlight
    line(w * 0.9, w * 0.6); ctx.strokeStyle = pal.sh; ctx.lineWidth = w * 3.2; ctx.globalAlpha = eo(lp) * 0.35; ctx.stroke();
    line(0, 0); ctx.strokeStyle = pal.md; ctx.lineWidth = w * 2.2; ctx.globalAlpha = eo(lp) * 0.45; ctx.stroke();
    line(0, 0); ctx.lineWidth = w * 0.9; ctx.globalAlpha = eo(lp) * 0.7; ctx.stroke();
    line(-w * 0.3, -w * 0.3); ctx.strokeStyle = pal.hi; ctx.lineWidth = Math.max(1, w * 0.3); ctx.globalAlpha = eo(lp) * 0.6; ctx.stroke();
  }
  ctx.restore();
}

/* ---- map overlays ---- */
function marker(ctx, cam, lon, lat, a = 1, o = {}) {
  if (a <= 0) return;
  const [x, y] = proj(cam, lon, lat);
  const c = o.color || COL.gold;
  ctx.save(); ctx.globalAlpha = a;
  const pulse = o.t !== undefined ? (o.t * 0.8) % 1 : 0.5;
  ctx.beginPath(); ctx.arc(x, y, (o.r || 9) + pulse * 26, 0, 7); ctx.strokeStyle = rgba(c, 0.55 * (1 - pulse)); ctx.lineWidth = 2; ctx.stroke();
  const g = ctx.createRadialGradient(x, y, 0, x, y, (o.r || 9) * 3.5); g.addColorStop(0, rgba(c, 0.5)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, (o.r || 9) * 3.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, o.r || 9, 0, 7); ctx.fillStyle = c; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = o.ring || COL.navy; ctx.stroke();
  ctx.restore();
  return [x, y];
}
// map label with optional English transliteration and leader offset
function mapLabel(ctx, cam, lon, lat, bnText, en, a = 1, o = {}) {
  if (a <= 0) return;
  const [x0, y0] = proj(cam, lon, lat);
  const dx = o.dx ?? 22, dy = o.dy ?? -16;
  const x = x0 + dx, y = y0 + dy;
  ctx.save(); ctx.globalAlpha = a;
  const size = o.size || 34;
  const col = o.color || COL.ivory;
  ctx.font = `${o.weight || 600} ${size}px ${o.font || F.hind}`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  if (o.halo !== false) { ctx.lineWidth = 6; ctx.strokeStyle = o.haloColor || 'rgba(8,16,24,0.65)'; ctx.lineJoin = 'round'; ctx.strokeText(bnText, x, y); }
  ctx.fillStyle = col; ctx.fillText(bnText, x, y + (1 - a) * 6);
  if (en) {
    ctx.font = `500 ${Math.round(size * 0.48)}px ${F.inter}`;
    ctx.letterSpacing = '2px';
    const dark = (o.color === COL.ink || (o.color || '').startsWith('#2') || (o.color || '').startsWith('#3') || (o.color || '').startsWith('#5'));
    ctx.fillStyle = dark ? 'rgba(58,46,34,0.8)' : rgba(o.enColor || '#E9E1D2', 0.75);
    if (o.halo !== false) { ctx.lineWidth = 4; ctx.strokeText(en.toUpperCase(), x, y + size * 0.62); }
    ctx.fillText(en.toUpperCase(), x, y + size * 0.62);
    ctx.letterSpacing = '0px';
  }
  if (o.leader) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x - 6, y - size * 0.3); ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
// animated route (lon/lat points), dashed or solid, with travelling head
function route(ctx, cam, pts, prog, o = {}) {
  if (prog <= 0) return null;
  const sp = o.smooth === false ? pts : smoothPts(pts, 16);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.glow !== false) { ctx.beginPath(); pathLine(ctx, cam, sp, prog); ctx.strokeStyle = rgba(o.color || COL.gold, 0.18); ctx.lineWidth = (o.w || 3) * 4; ctx.stroke(); }
  ctx.beginPath(); const tip = pathLine(ctx, cam, sp, prog);
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.strokeStyle = o.color || COL.gold; ctx.lineWidth = o.w || 3; ctx.globalAlpha = o.alpha ?? 1; ctx.stroke();
  ctx.setLineDash([]);
  if (o.head !== false && prog < 1) { ctx.beginPath(); ctx.arc(tip[0], tip[1], (o.w || 3) * 2, 0, 7); ctx.fillStyle = o.headColor || '#FFF4DC'; ctx.fill(); }
  if (o.arrow && prog > 0.97) {
    const n = sp.length; const a = proj(cam, ...sp[n - 2]), b = proj(cam, ...sp[n - 1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.beginPath(); ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - 18 * Math.cos(ang - 0.45), b[1] - 18 * Math.sin(ang - 0.45));
    ctx.lineTo(b[0] - 18 * Math.cos(ang + 0.45), b[1] - 18 * Math.sin(ang + 0.45)); ctx.closePath();
    ctx.fillStyle = o.color || COL.gold; ctx.fill();
  }
  ctx.restore();
  return tip;
}
// point along a smoothed route at fraction u (for moving icons)
function routePoint(cam, pts, u) {
  const sp = smoothPts(pts, 16).map(p => proj(cam, p[0], p[1]));
  let L = 0; const sl = [];
  for (let i = 1; i < sp.length; i++) { const d = Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]); sl.push(d); L += d; }
  let target = L * clamp(u), acc = 0;
  for (let i = 1; i < sp.length; i++) {
    if (acc + sl[i - 1] >= target) { const k = (target - acc) / (sl[i - 1] || 1); return { x: lerp(sp[i - 1][0], sp[i][0], k), y: lerp(sp[i - 1][1], sp[i][1], k), ang: Math.atan2(sp[i][1] - sp[i - 1][1], sp[i][0] - sp[i - 1][0]) }; }
    acc += sl[i - 1];
  }
  const n = sp.length; return { x: sp[n - 1][0], y: sp[n - 1][1], ang: 0 };
}
// soft influence zone (no hard border) — centre lon/lat, radii in degrees
function zone(ctx, cam, lon, lat, rx, ry, color, a, o = {}) {
  if (a <= 0) return;
  const [x, y] = proj(cam, lon, lat);
  const sx = rx * cam.z, sy = ry * cam.z;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(1, sy / sx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sx);
  g.addColorStop(0, rgba(color, 0.72)); g.addColorStop(0.6, rgba(color, 0.42)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sx, 0, 7); ctx.fill();
  if (o.hatch) {
    ctx.clip(); ctx.strokeStyle = rgba(color, 0.35); ctx.lineWidth = 2;
    for (let k = -sx; k < sx; k += 18) { ctx.beginPath(); ctx.moveTo(k, -sx); ctx.lineTo(k + sx, sx); ctx.stroke(); }
  }
  ctx.restore();
}
function northArrow(ctx, x, y, a = 1, dark = false) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.translate(x, y);
  const c = dark ? COL.ink : COL.ivory;
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(10, 8); ctx.lineTo(0, 2); ctx.lineTo(-10, 8); ctx.closePath();
  ctx.fillStyle = c; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -4, 22, 0, 7); ctx.strokeStyle = rgba(dark ? '#3A2E22' : '#E9E1D2', 0.45); ctx.lineWidth = 1.2; ctx.stroke();
  ctx.font = `600 20px ${F.hind}`; ctx.textAlign = 'center'; ctx.fillStyle = c; ctx.fillText('উ', 0, -40);
  ctx.restore();
}
function scaleBar(ctx, cam, x, y, a = 1, dark = false) {
  if (a <= 0) return;
  const kmPerPx = 111.32 * Math.cos(cam.lat * D2R) / cam.z;
  const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  let km = nice[0]; for (const n of nice) if (n / kmPerPx < 220) km = n;
  const px = km / kmPerPx;
  ctx.save(); ctx.globalAlpha = a * 0.85;
  const c = dark ? COL.ink : COL.ivory;
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 6); ctx.stroke();
  ctx.font = `500 20px ${F.hind}`; ctx.textAlign = 'left';
  ctx.fillText(`${bn(km)} কিমি`, x + px + 12, y + 2);
  ctx.restore();
}

/* =====================================================================
   TYPOGRAPHY & EDITORIAL COMPONENTS
   ===================================================================== */
function txt(ctx, s, x, y, o = {}) {
  ctx.save();
  ctx.globalAlpha = (o.alpha ?? 1);
  ctx.font = `${o.weight || 500} ${o.size || 36}px ${o.font || F.hind}`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  if (o.ls) ctx.letterSpacing = o.ls + 'px';
  if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = o.shadow; ctx.shadowOffsetY = 2; }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeColor || 'rgba(8,16,24,0.7)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = o.color || COL.ivory; ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}
function measure(ctx, s, size, weight = 500, font = F.hind) { ctx.save(); ctx.font = `${weight} ${size}px ${font}`; const w = ctx.measureText(s).width; ctx.restore(); return w; }
// text revealed by a moving mask (left→right)
function revealText(ctx, s, x, y, u, o = {}) {
  if (u <= 0) return;
  const w = measure(ctx, s, o.size || 36, o.weight || 500, o.font || F.hind);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 20, y - (o.size || 36) * 1.6, (w + 40) * eo(u), (o.size || 36) * 2.4); ctx.clip();
  txt(ctx, s, x, y, o); ctx.restore();
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* Chapter card — consistent grid for all 10 chapters (top-left) */
function chapterCard(ctx, n, title, t, t0, t1) {
  const a = win(t, t0, t1, 0.8, 0.9);
  if (a <= 0) return;
  const u = smo(t, t0, t0 + 1.2);
  ctx.save(); ctx.globalAlpha = a;
  const x = 120, y = 150;
  // panel
  const tw = measure(ctx, title, 58, 600, F.serif);
  const g = ctx.createLinearGradient(x - 50, 0, x + tw + 160, 0);
  g.addColorStop(0, 'rgba(10,18,28,0.72)'); g.addColorStop(0.75, 'rgba(10,18,28,0.45)'); g.addColorStop(1, 'rgba(10,18,28,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 50, y - 70, tw + 210, 150);
  txt(ctx, `অধ্যায় ${bn(String(n).padStart(2, '0'))}`, x, y - 22, { size: 26, weight: 600, color: COL.gold, ls: 3 });
  ctx.fillStyle = COL.gold; ctx.fillRect(x, y - 6, (tw + 20) * u, 2);
  revealText(ctx, title, x, y + 56, smo(t, t0 + 0.3, t0 + 1.4), { size: 58, weight: 600, font: F.serif, color: COL.ivory });
  ctx.restore();
}
/* Date / info card.  pos: 'tr' top-right, 'tl', 'mr' mid-right, 'ml'.
   date (big), lines[] (body), tag (status pill: e.g. লোককথা / সূত্রভেদে ভিন্ন) */
function infoCard(ctx, t, t0, t1, o) {
  const a = win(t, t0, t1, 0.6, 0.6);
  if (a <= 0) return;
  const u = smo(t, t0, t0 + 0.8);
  const pad = 30, wMax = o.w || 640;
  const dateSize = o.dateSize || 54;
  const bodySize = o.bodySize || 30;
  ctx.save();
  // layout
  const lines = [];
  ctx.font = `500 ${bodySize}px ${F.hind}`;
  for (const para of (o.lines || [])) {
    const words = para.split(' '); let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > wMax - 2 * pad && cur) { lines.push(cur); cur = w; } else cur = test; }
    if (cur) lines.push(cur);
  }
  const hDate = o.date ? dateSize * 1.25 : 0;
  const hBody = lines.length * bodySize * 1.45;
  const hTag = o.tag ? 52 : 0;
  const h = pad * 1.6 + hDate + hBody + hTag;
  let x = o.x, y = o.y;
  if (x === undefined) { x = (o.pos || 'tr').includes('r') ? W - 110 - wMax : 110; }
  if (y === undefined) { y = (o.pos || 'tr')[0] === 't' ? 110 : (o.pos || 'tr')[0] === 'm' ? H / 2 - h / 2 - 60 : 600 - h; }
  ctx.globalAlpha = a;
  ctx.translate((1 - u) * ((o.pos || 'tr').includes('r') ? 40 : -40), 0);
  rrect(ctx, x, y, wMax, h, 6); ctx.fillStyle = o.bg || 'rgba(10,18,28,0.78)'; ctx.fill();
  ctx.fillStyle = o.accent || COL.gold; ctx.fillRect(x, y, 5, h);
  let cy = y + pad * 0.8;
  if (o.date) { txt(ctx, o.date, x + pad, cy + dateSize * 0.95, { size: dateSize, weight: 600, font: F.serif, color: o.accent || COL.gold }); cy += hDate; }
  for (const l of lines) { txt(ctx, l, x + pad, cy + bodySize * 1.05, { size: bodySize, weight: 500, color: o.color || COL.ivory }); cy += bodySize * 1.45; }
  if (o.tag) {
    cy += 8;
    const tw = measure(ctx, o.tag, 22, 600);
    rrect(ctx, x + pad, cy, tw + 30, 36, 18); ctx.strokeStyle = o.tagColor || COL.terra; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = rgba(o.tagColor || COL.terra, 0.22); ctx.fill();
    txt(ctx, o.tag, x + pad + 15, cy + 26, { size: 22, weight: 600, color: '#F1D9CF' });
  }
  ctx.restore();
}
/* small source / fact note (top-right corner pill) */
function factNote(ctx, t, t0, t1, s, o = {}) {
  const a = win(t, t0, t1, 0.5, 0.5);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a * 0.95;
  const size = o.size || 22;
  const maxW = o.maxW || 760;
  ctx.font = `500 ${size}px ${F.hind}`;
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tt; }
  lines.push(cur);
  const wq = Math.max(...lines.map(l => ctx.measureText(l).width));
  const label = o.label || 'তথ্য-নোট';
  const lw = measure(ctx, label, size, 700);
  const bw = wq + 40, bh = lines.length * size * 1.45 + size * 1.6 + 18;
  const x = o.x ?? (W - 90 - bw), y = o.y ?? 70;
  rrect(ctx, x, y, bw, bh, 8); ctx.fillStyle = 'rgba(12,20,30,0.82)'; ctx.fill();
  ctx.strokeStyle = rgba(o.color || COL.gold, 0.6); ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, label, x + 20, y + size * 1.35, { size, weight: 700, color: o.color || COL.gold });
  lines.forEach((l, i) => txt(ctx, l, x + 20, y + size * 1.35 + (i + 1) * size * 1.45, { size, weight: 500, color: '#DCD3C2' }));
  ctx.restore();
}
/* lower third: person / place identification */
function lowerThird(ctx, t, t0, t1, name, role, o = {}) {
  const a = win(t, t0, t1, 0.6, 0.6);
  if (a <= 0) return;
  const u = smo(t, t0, t0 + 0.9);
  const x = o.x || 120, y = o.y || 700;
  ctx.save(); ctx.globalAlpha = a;
  const nw = measure(ctx, name, 44, 600, F.serif), rw = measure(ctx, role, 27, 500);
  const bw = Math.max(nw, rw) + 70;
  const g = ctx.createLinearGradient(x - 30, 0, x + bw + 60, 0);
  g.addColorStop(0, 'rgba(10,18,28,0.82)'); g.addColorStop(0.8, 'rgba(10,18,28,0.6)'); g.addColorStop(1, 'rgba(10,18,28,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 30, y - 62, (bw + 90) * u, 126);
  ctx.fillStyle = COL.gold; ctx.fillRect(x - 30, y - 62, 5, 126 * u);
  revealText(ctx, name, x, y - 6, smo(t, t0 + 0.15, t0 + 1.0), { size: 44, weight: 600, font: F.serif, color: COL.ivory });
  revealText(ctx, role, x, y + 38, smo(t, t0 + 0.35, t0 + 1.2), { size: 27, weight: 500, color: '#CFC4AE' });
  ctx.restore();
}
/* legend box for map colours */
function legend(ctx, t, t0, t1, items, o = {}) {
  const a = win(t, t0, t1, 0.6, 0.6);
  if (a <= 0) return;
  const x = o.x ?? 110, y = o.y ?? 620;
  const rowH = 46, bw = o.w || 460;
  const bh = items.length * rowH + 66;
  ctx.save(); ctx.globalAlpha = a;
  rrect(ctx, x, y, bw, bh, 6); ctx.fillStyle = 'rgba(10,18,28,0.78)'; ctx.fill();
  txt(ctx, o.title || 'মানচিত্র-সংকেত', x + 24, y + 40, { size: 24, weight: 700, color: COL.gold });
  items.forEach((it, i) => {
    const yy = y + 70 + i * rowH;
    const ia = it.t !== undefined ? smo(t, it.t, it.t + 0.6) : 1;
    ctx.globalAlpha = a * (0.25 + 0.75 * ia);
    if (it.dash) { ctx.beginPath(); ctx.setLineDash(it.dash); ctx.moveTo(x + 24, yy + 10); ctx.lineTo(x + 64, yy + 10); ctx.strokeStyle = it.color; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]); }
    else { rrect(ctx, x + 24, yy, 40, 22, 4); ctx.fillStyle = rgba(it.color, 0.75); ctx.fill(); }
    txt(ctx, it.label, x + 80, yy + 20, { size: 25, weight: 500, color: COL.ivory });
  });
  ctx.restore();
}
/* subtitles — Hind Siliguri Medium, max two lines, bottom safe area */
function drawSubtitles(ctx, t) {
  const c = TL.cues.find(c => t >= c.start && t < c.end);
  if (!c) return;
  const a = Math.min(smo(t, c.start, c.start + 0.18), 1 - sm(t, c.end - 0.15, c.end));
  const size = 46, lh = 64;
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `500 ${size}px ${F.hind}`;
  const lines = c.lines;
  const wMax = Math.max(...lines.map(l => ctx.measureText(l).width));
  const by = H - 78 - lines.length * lh;
  rrect(ctx, W / 2 - wMax / 2 - 30, by - 6, wMax + 60, lines.length * lh + 22, 10);
  ctx.fillStyle = 'rgba(6,12,18,0.62)'; ctx.fill();
  lines.forEach((l, i) => txt(ctx, l, W / 2, by + 48 + i * lh, { size, weight: 500, align: 'center', color: '#F6F1E7' }));
  ctx.restore();
}
/* label tag (small pill near an illustration) */
function tagPill(ctx, s, x, y, a = 1, o = {}) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const size = o.size || 22;
  const w = measure(ctx, s, size, 600) + 28;
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  rrect(ctx, x0, y - size - 8, w, size + 18, (size + 18) / 2);
  ctx.fillStyle = o.bg || 'rgba(10,18,28,0.72)'; ctx.fill();
  ctx.strokeStyle = rgba(o.color || COL.gold, 0.7); ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, s, x0 + 14, y + 1, { size, weight: 600, color: o.textColor || '#EADFC8' });
  ctx.restore();
}
