/* =====================================================================
   ILLUSTRATION LIBRARY — original 2D vector artwork drawn in code.
   All illustrations are labelled in the film as illustrative (প্রতীকী),
   never as archival imagery.
   Convention: side-view objects face right; (x,y) = waterline/base centre.
   ===================================================================== */
'use strict';

/* ---------------- environment ---------------- */
const SKY = {
  night: ['#050B14', '#0B1A2B', '#14283B'],
  predawn: ['#0B1626', '#1D3550', '#4A5E78'],
  dawn: ['#22304A', '#7A6A7E', '#E3A982'],
  day: ['#4D7FA3', '#8FB5CC', '#D8E4E6'],
  afternoon: ['#5E86A0', '#A9C0C6', '#E9DCC0'],
  sunset: ['#2B2340', '#9C4E4A', '#F0A35E'],
  dusk: ['#141B2E', '#3B3352', '#B86A55'],
  storm: ['#151D26', '#2B3742', '#4C5A63'],
};
function sky(ctx, pal, a = 1, y1 = H) {
  const p = typeof pal === 'string' ? SKY[pal] : pal;
  const g = ctx.createLinearGradient(0, 0, 0, y1);
  g.addColorStop(0, p[0]); g.addColorStop(0.55, p[1]); g.addColorStop(1, p[2]);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1); ctx.restore();
}
function skyMix(ctx, pa, pb, u, y1 = H) {
  const A = SKY[pa], B = SKY[pb];
  sky(ctx, A.map((c, i) => mixHex(c, B[i], clamp(u))), 1, y1);
}
function stars(ctx, a, t, n = 160, ymax = 620) {
  if (a <= 0) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = hash(i * 3.1) * W, y = hash(i * 7.7) * ymax;
    const tw = 0.6 + 0.4 * Math.sin(t * (0.8 + hash(i) * 2) + i);
    ctx.globalAlpha = a * tw * (0.3 + 0.7 * hash(i * 1.3));
    ctx.fillStyle = '#F4EEDC'; ctx.fillRect(x, y, 1.6 + hash(i * 5) * 1.6, 1.6 + hash(i * 5) * 1.6);
  }
  ctx.restore();
}
function sunDisc(ctx, x, y, r, col = '#F6C27A', a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 6);
  g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(0.25, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}
/* hill silhouette layer; ox = parallax offset (px) */
function hillLayer(ctx, seed, baseY, amp, color, ox = 0, o = {}) {
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
  ctx.beginPath(); ctx.moveTo(-10, H + 10);
  const sc = o.scale || 0.0022;
  for (let x = -10; x <= W + 10; x += 8) {
    const n = fbm((x + ox) * sc + seed * 17.3, 5);
    let y = baseY - n * amp;
    if (o.peak) y -= o.peak.h * Math.exp(-Math.pow((x - o.peak.x) / o.peak.w, 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 10, H + 10); ctx.closePath();
  if (o.grad) { const g = ctx.createLinearGradient(0, baseY - amp, 0, H); g.addColorStop(0, color); g.addColorStop(1, o.grad); ctx.fillStyle = g; }
  else ctx.fillStyle = color;
  ctx.fill();
  if (o.mist) {
    const g = ctx.createLinearGradient(0, baseY - amp * 0.3, 0, baseY + 60);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, o.mist);
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}
function hillY(seed, baseY, amp, x, ox = 0, o = {}) {
  let y = baseY - fbm((x + ox) * (o.scale || 0.0022) + seed * 17.3, 5) * amp;
  if (o.peak) y -= o.peak.h * Math.exp(-Math.pow((x - o.peak.x) / o.peak.w, 2));
  return y;
}
/* side-view sea with layered waves. y0 = horizon line */
function seaSide(ctx, y0, t, o = {}) {
  const c0 = o.c0 || '#1C4A66', c1 = o.c1 || '#0B2236';
  const storm = o.storm || 0;
  const g = ctx.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, H - y0);
  // horizon glow / reflection
  if (o.glow) {
    const rg = ctx.createRadialGradient(o.glow.x, y0, 0, o.glow.x, y0, 520);
    rg.addColorStop(0, rgba(o.glow.c, 0.45)); rg.addColorStop(1, rgba(o.glow.c, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, y0, W, 520);
    ctx.save(); ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) {
      const yy = y0 + 6 + i * i * 0.9; const ww = 30 + (1 - i / 26) * 140 * (0.7 + 0.3 * Math.sin(t * 2 + i));
      ctx.fillStyle = rgba(o.glow.c, 0.55 * (1 - i / 26)); ctx.fillRect(o.glow.x - ww / 2 + Math.sin(t * 1.3 + i) * 12, yy, ww, 2.5);
    }
    ctx.restore();
  }
  // wave rows (perspective: closer rows bigger, faster)
  const rows = o.rows || 14;
  for (let r = 0; r < rows; r++) {
    const k = r / (rows - 1);
    const yy = y0 + Math.pow(k, 1.8) * (H - y0) + 4;
    const amp = (2 + k * 14) * (1 + storm * 1.6);
    const len = 60 + k * 260;
    const spd = (0.3 + k * 0.9) * (1 + storm);
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 10) {
      const yv = yy + Math.sin(x / len * 6.283 + t * spd * 2 + r * 1.7) * amp * 0.5 + Math.sin(x / (len * 0.47) - t * spd * 1.3 + r) * amp * 0.25;
      if (x === -20) ctx.moveTo(x, yv); else ctx.lineTo(x, yv);
    }
    ctx.strokeStyle = rgba(o.foam || '#BFD8E4', (0.06 + k * 0.16) * (1 + storm * 0.6));
    ctx.lineWidth = 1 + k * 2.2; ctx.stroke();
  }
}
/* waterline bob for floating objects */
const bob = (t, s = 1, ph = 0) => ({ dy: Math.sin(t * 1.4 + ph) * 4 * s, rot: Math.sin(t * 1.1 + ph + 1) * 0.018 });

/* ---------------- ships ---------------- */
function arabDhow(ctx, x, y, s, t, o = {}) {
  const b = bob(t, s, o.ph || 0);
  ctx.save(); ctx.translate(x, y + b.dy); ctx.rotate(b.rot); ctx.scale(s, s);
  const dark = o.silhouette;
  // hull: long, raked stem, transom-less double-ended (sewn-plank dhow)
  ctx.beginPath();
  ctx.moveTo(-210, -40); ctx.quadraticCurveTo(-150, 18, -40, 22); ctx.lineTo(120, 20);
  ctx.quadraticCurveTo(190, 10, 250, -62); ctx.lineTo(236, -64); ctx.quadraticCurveTo(170, -30, 100, -30);
  ctx.lineTo(-120, -30); ctx.quadraticCurveTo(-180, -32, -198, -50); ctx.closePath();
  ctx.fillStyle = dark ? '#0E1620' : '#6B4A2E'; ctx.fill();
  if (!dark) {
    ctx.strokeStyle = 'rgba(30,18,8,0.55)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-190 + k * 6, -36 + k * 12); ctx.quadraticCurveTo(-40, -18 + k * 12, 210 - k * 18, -48 + k * 15); ctx.stroke(); }
    // sewn-plank stitch dots
    ctx.fillStyle = 'rgba(230,210,170,0.35)';
    for (let k = -170; k < 200; k += 14) ctx.fillRect(k, -12 + Math.sin(k) * 1.5, 2, 2);
    ctx.fillStyle = '#4A321E'; ctx.fillRect(-150, -36, 300, 7);
  }
  // rudder
  ctx.beginPath(); ctx.moveTo(-200, -30); ctx.lineTo(-222, 12); ctx.lineTo(-206, 14); ctx.lineTo(-190, -26); ctx.fillStyle = dark ? '#0E1620' : '#3E2A18'; ctx.fill();
  // cargo bales
  if (!dark) {
    const bales = [[-90, -52, '#B89B6A'], [-60, -50, '#A6855A'], [-30, -54, '#C2A675'], [40, -50, '#9C7C52'], [70, -52, '#B4956A']];
    for (const [bx, by, c] of bales) { rrect(ctx, bx, by, 28, 20, 5); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    // crew silhouettes
    ctx.fillStyle = '#2A1E14';
    for (const cx of [-150, 10, 130]) { ctx.beginPath(); ctx.arc(cx, -66, 6, 0, 7); ctx.fill(); ctx.fillRect(cx - 5, -60, 10, 26); }
  }
  // mast (raked forward) + yard + lateen sail
  ctx.strokeStyle = dark ? '#0E1620' : '#3B2A1A'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10, -30); ctx.lineTo(40, -300); ctx.stroke();
  const fill = o.sailColor || (dark ? '#141E2A' : '#E8DCC0');
  ctx.beginPath();
  const billow = Math.sin(t * 0.9 + (o.ph || 0)) * 6;
  ctx.moveTo(-150, -70);              // tack of yard (low aft)
  ctx.lineTo(205, -330);              // peak of yard (high fore)
  ctx.quadraticCurveTo(150 + billow, -150, 120, -48);  // leech
  ctx.quadraticCurveTo(0, -60 + billow * 0.5, -150, -70);
  ctx.closePath();
  const sg = ctx.createLinearGradient(-150, -300, 200, -60);
  sg.addColorStop(0, dark ? fill : '#F2E8D2'); sg.addColorStop(1, dark ? fill : '#CDBE9E');
  ctx.fillStyle = sg; ctx.fill();
  if (!dark) { ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1.5; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-150 + k * 50, -70 - k * 36); ctx.lineTo(-40 + k * 30, -64); ctx.stroke(); } }
  ctx.strokeStyle = dark ? '#0E1620' : '#3B2A1A'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-160, -64); ctx.lineTo(215, -336); ctx.stroke();
  // rigging
  ctx.strokeStyle = dark ? 'rgba(14,22,32,0.8)' : 'rgba(40,28,16,0.7)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(40, -300); ctx.lineTo(240, -62); ctx.moveTo(40, -300); ctx.lineTo(-190, -42); ctx.moveTo(120, -48); ctx.lineTo(160, -32); ctx.stroke();
  ctx.restore();
}
/* Portuguese carrack (16th c.): high castles, square sails, Order of Christ cross */
function carrack(ctx, x, y, s, t, o = {}) {
  const b = bob(t, s, o.ph || 0);
  ctx.save(); ctx.translate(x, y + b.dy); ctx.rotate(b.rot); ctx.scale(s, s);
  const dark = o.silhouette;
  const hullC = dark ? '#0E1620' : '#5A3B22';
  // hull with sheer, tall stern castle (left) and forecastle (right)
  ctx.beginPath();
  ctx.moveTo(-250, -150); ctx.lineTo(-170, -150); ctx.lineTo(-160, -95); ctx.lineTo(120, -85);
  ctx.lineTo(150, -120); ctx.lineTo(230, -118); ctx.lineTo(250, -90); ctx.lineTo(300, -96);
  ctx.quadraticCurveTo(240, 10, 120, 24); ctx.lineTo(-170, 24); ctx.quadraticCurveTo(-240, 10, -250, -150);
  ctx.closePath(); ctx.fillStyle = hullC; ctx.fill();
  if (!dark) {
    ctx.strokeStyle = 'rgba(25,15,6,0.55)'; ctx.lineWidth = 2;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-236, -110 + k * 24); ctx.quadraticCurveTo(0, -70 + k * 22, 270, -80 + k * 20); ctx.stroke(); }
    ctx.fillStyle = '#C9A66B'; ctx.fillRect(-240, -150, 70, 6); ctx.fillRect(150, -122, 80, 5);
    ctx.fillStyle = '#2B1A0E'; for (let k = -120; k < 100; k += 44) { ctx.fillRect(k, -62, 14, 12); }
  }
  // masts
  const masts = [[-140, -150, 330], [20, -85, 470], [175, -118, 380]];
  ctx.strokeStyle = dark ? '#0E1620' : '#3B2A1A'; ctx.lineWidth = 8;
  for (const [mx, my, mh] of masts) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my - mh); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(280, -100); ctx.lineTo(380, -200); ctx.stroke(); // bowsprit
  const sailC = dark ? '#162231' : '#EFE4CC';
  const bill = Math.sin(t * 0.8 + (o.ph || 0)) * 5;
  function square(mx, top, w, h, cross) {
    ctx.beginPath();
    ctx.moveTo(mx - w / 2, top); ctx.lineTo(mx + w / 2, top);
    ctx.quadraticCurveTo(mx + w / 2 + 14 + bill, top + h / 2, mx + w / 2 - 6, top + h);
    ctx.lineTo(mx - w / 2 + 6, top + h);
    ctx.quadraticCurveTo(mx - w / 2 + 14 + bill, top + h / 2, mx - w / 2, top);
    ctx.fillStyle = sailC; ctx.fill();
    if (!dark) { ctx.strokeStyle = 'rgba(120,100,70,0.4)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    if (cross && !dark) {
      // Order of Christ cross: red cross pattée with white inner cross
      const cx = mx + 6, cy = top + h * 0.52, r = Math.min(w, h) * 0.32;
      ctx.fillStyle = '#B5252B';
      ctx.beginPath();
      for (let q = 0; q < 4; q++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(q * Math.PI / 2);
        ctx.moveTo(-r * 0.18, 0); ctx.lineTo(-r * 0.42, -r); ctx.lineTo(r * 0.42, -r); ctx.lineTo(r * 0.18, 0);
        ctx.restore();
      }
      ctx.fill();
      ctx.fillStyle = '#F4EEE2'; ctx.fillRect(cx - r * 0.06, cy - r * 0.8, r * 0.12, r * 1.6); ctx.fillRect(cx - r * 0.8, cy - r * 0.06, r * 1.6, r * 0.12);
    }
    ctx.strokeStyle = dark ? '#0E1620' : '#3B2A1A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx - w / 2 - 10, top); ctx.lineTo(mx + w / 2 + 10, top); ctx.stroke();
  }
  square(20, -520, 250, 190, true);
  square(20, -300, 290, 180, true);
  square(175, -470, 180, 140, false);
  square(175, -300, 210, 150, true);
  // mizzen lateen
  ctx.beginPath(); ctx.moveTo(-230, -190); ctx.lineTo(-60, -470); ctx.quadraticCurveTo(-90 + bill, -300, -140, -170); ctx.closePath(); ctx.fillStyle = sailC; ctx.fill();
  // rigging
  ctx.strokeStyle = dark ? 'rgba(14,22,32,0.7)' : 'rgba(40,28,16,0.6)'; ctx.lineWidth = 1.3; ctx.beginPath();
  for (const [mx, my, mh] of masts) { ctx.moveTo(mx, my - mh); ctx.lineTo(mx - 90, my + 30); ctx.moveTo(mx, my - mh); ctx.lineTo(mx + 90, my + 30); }
  ctx.moveTo(20, -555); ctx.lineTo(380, -200); ctx.stroke();
  // plain pennant
  ctx.fillStyle = dark ? '#0E1620' : '#E9E1D2'; ctx.beginPath(); ctx.moveTo(20, -555); ctx.quadraticCurveTo(70, -560 + Math.sin(t * 3) * 6, 120, -548); ctx.lineTo(20, -540); ctx.fill();
  ctx.restore();
}
/* late-19th-century steamship */
function steamship(ctx, x, y, s, t, o = {}) {
  const b = bob(t, s * 0.5, o.ph || 0);
  ctx.save(); ctx.translate(x, y + b.dy); ctx.rotate(b.rot * 0.5); ctx.scale(s, s);
  const dark = o.silhouette;
  // smoke
  if (!dark && o.smoke !== false) {
    for (let i = 0; i < 14; i++) {
      const age = ((t * 0.35 + i / 14) % 1);
      const px = 10 - age * 420 - Math.sin(i) * 20, py = -330 - age * 180;
      ctx.beginPath(); ctx.arc(px, py, 20 + age * 70, 0, 7); ctx.fillStyle = `rgba(70,70,72,${0.35 * (1 - age)})`; ctx.fill();
    }
  }
  ctx.beginPath(); ctx.moveTo(-330, -70); ctx.lineTo(320, -74); ctx.lineTo(350, -100); ctx.lineTo(330, 22); ctx.lineTo(-300, 22); ctx.quadraticCurveTo(-345, -10, -330, -70); ctx.closePath();
  ctx.fillStyle = dark ? '#0E1620' : '#1D1F24'; ctx.fill();
  if (!dark) { ctx.fillStyle = '#8E2C25'; ctx.fillRect(-308, 6, 636, 16); ctx.fillStyle = '#E9E1D2'; ctx.fillRect(-320, -70, 650, 4); for (let k = -260; k < 280; k += 34) { ctx.beginPath(); ctx.arc(k, -42, 5, 0, 7); ctx.fillStyle = '#C9B98F'; ctx.fill(); } }
  // deckhouse
  ctx.fillStyle = dark ? '#0E1620' : '#E8E1D0'; ctx.fillRect(-120, -120, 220, 50); ctx.fillRect(-60, -160, 110, 40);
  if (!dark) { ctx.fillStyle = '#2B3440'; for (let k = -110; k < 90; k += 26) ctx.fillRect(k, -108, 14, 14); }
  // funnel
  ctx.fillStyle = dark ? '#0E1620' : '#C9A15E'; ctx.fillRect(-10, -320, 52, 160);
  ctx.fillStyle = dark ? '#0E1620' : '#141414'; ctx.fillRect(-10, -320, 52, 34);
  // masts
  ctx.strokeStyle = dark ? '#0E1620' : '#3A3A3A'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-220, -70); ctx.lineTo(-215, -380); ctx.moveTo(220, -74); ctx.lineTo(215, -360); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-215, -380); ctx.lineTo(215, -360); ctx.moveTo(-215, -380); ctx.lineTo(-330, -70); ctx.moveTo(215, -360); ctx.lineTo(345, -96); ctx.stroke();
  ctx.restore();
}
function containerShip(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 0.8) * 2 * s); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-520, -90); ctx.lineTo(480, -90); ctx.quadraticCurveTo(560, -88, 560, -40); ctx.lineTo(520, 24); ctx.lineTo(-500, 24); ctx.lineTo(-530, -40); ctx.closePath();
  ctx.fillStyle = '#1E2E44'; ctx.fill(); ctx.fillStyle = '#9C2F2A'; ctx.fillRect(-505, 4, 1020, 20);
  ctx.fillStyle = '#E9E1D2'; ctx.font = `700 26px ${F.inter}`;
  const cols = ['#B5462F', '#2F6E8E', '#D0A45C', '#3F7058', '#7A4F8C', '#C27A3A', '#5C6E7A', '#8E3A3A'];
  const rows = o.rows ?? 5;
  for (let c = 0; c < 30; c++) {
    const hgt = Math.round(rows - (Math.abs(c - 14) > 12 ? 2 : 0) - (hash(c * 3.3) > 0.8 ? 1 : 0));
    for (let r = 0; r < hgt; r++) {
      const reveal = o.stack !== undefined ? clamp(o.stack * 160 - (c * 5 + r)) : 1;
      if (reveal <= 0) continue;
      ctx.globalAlpha = reveal;
      ctx.fillStyle = cols[Math.floor(hash(c * 7.1 + r * 3.7) * cols.length)];
      ctx.fillRect(-420 + c * 28, -90 - (r + 1) * 30 - (1 - reveal) * 40, 26, 28);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-420 + c * 28, -90 - (r + 1) * 30 - (1 - reveal) * 40 + 22, 26, 6);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#EDE8DC'; ctx.fillRect(-500, -260, 70, 170); ctx.fillRect(-520, -270, 110, 18);
  ctx.fillStyle = '#2B3440'; for (let k = 0; k < 3; k++) ctx.fillRect(-492, -240 + k * 40, 54, 12);
  ctx.fillStyle = '#B5462F'; ctx.fillRect(-470, -300, 30, 32);
  ctx.restore();
}
function countryBoat(ctx, x, y, s, t, o = {}) {
  const b = bob(t, s, o.ph || 0);
  ctx.save(); ctx.translate(x, y + b.dy); ctx.rotate(b.rot * 2); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-90, -24); ctx.quadraticCurveTo(-40, 14, 40, 12); ctx.quadraticCurveTo(80, 6, 100, -26); ctx.lineTo(-90, -24);
  ctx.fillStyle = o.color || '#0D141C'; ctx.fill();
  ctx.strokeStyle = o.color || '#0D141C'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(4, -170); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -168); ctx.quadraticCurveTo(70 + Math.sin(t * 2 + (o.ph || 0)) * 8, -110, 6, -34); ctx.closePath();
  ctx.fillStyle = o.sail || '#1A1414'; ctx.fill();
  ctx.restore();
}

/* ---------------- port & land structures ---------------- */
function woodenJetty(ctx, x0, x1, y, s = 1) {
  ctx.save();
  ctx.fillStyle = '#4A3420'; ctx.fillRect(x0, y - 16 * s, x1 - x0, 12 * s);
  for (let x = x0 + 10; x < x1; x += 46 * s) { ctx.fillRect(x, y - 16 * s, 8 * s, 70 * s); }
  ctx.restore();
}
function thatchHut(ctx, x, y, s = 1, c = '#5B4430') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#6E5638'; ctx.fillRect(-60, -70, 120, 70);
  ctx.beginPath(); ctx.moveTo(-82, -66); ctx.quadraticCurveTo(0, -150, 82, -66); ctx.quadraticCurveTo(0, -80, -82, -66); ctx.fillStyle = c; ctx.fill();
  ctx.fillStyle = '#2A1E14'; ctx.fillRect(-14, -48, 28, 48);
  ctx.restore();
}
function cargoBales(ctx, x, y, n, s = 1) {
  for (let i = 0; i < n; i++) {
    const bx = x + (i % 4) * 34 * s, by = y - Math.floor(i / 4) * 24 * s;
    rrect(ctx, bx, by - 22 * s, 30 * s, 22 * s, 5 * s); ctx.fillStyle = ['#B89B6A', '#A6855A', '#C2A675', '#9C7C52'][i % 4]; ctx.fill();
    ctx.strokeStyle = 'rgba(50,35,20,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
}
function stupa(ctx, x, y, s = 1, col = '#1B2A2A') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.fillRect(-70, -20, 140, 20); ctx.fillRect(-55, -40, 110, 20);
  ctx.beginPath(); ctx.arc(0, -40, 52, Math.PI, 0); ctx.fill();
  ctx.fillRect(-16, -110, 32, 20); ctx.fillRect(-4, -150, 8, 44);
  for (let k = 0; k < 4; k++) ctx.fillRect(-12 + k * 2, -130 - k * 8, 24 - k * 4, 4);
  ctx.restore();
}
/* Sultanate-era brick mosque silhouette (curved cornice, small domes) */
function sultanateMosque(ctx, x, y, s = 1, col = '#2A2220') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-150, -90); ctx.quadraticCurveTo(0, -112, 150, -90); ctx.lineTo(150, 0); ctx.closePath(); ctx.fill();
  for (const dx of [-90, 0, 90]) { ctx.beginPath(); ctx.arc(dx, -100, 34, Math.PI, 0); ctx.fill(); ctx.fillRect(dx - 2, -150, 4, 18); }
  for (const dx of [-160, 160]) { ctx.fillRect(dx - 10, -110, 20, 110); ctx.beginPath(); ctx.arc(dx, -110, 12, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (const dx of [-90, 0, 90]) { ctx.beginPath(); ctx.moveTo(dx - 22, 0); ctx.lineTo(dx - 22, -46); ctx.quadraticCurveTo(dx, -74, dx + 22, -46); ctx.lineTo(dx + 22, 0); ctx.fill(); }
  ctx.restore();
}
/* Mughal-era fort gateway (illustrative, after the Andarkilla tradition) */
function mughalFort(ctx, x, y, s = 1, col = '#3A2A24', hi = '#8C5A44') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.fillRect(-380, -120, 760, 120);
  for (let k = -380; k < 380; k += 30) { ctx.beginPath(); ctx.moveTo(k, -120); ctx.lineTo(k + 15, -120); ctx.quadraticCurveTo(k + 15, -138, k + 7.5, -142); ctx.quadraticCurveTo(k, -138, k, -120); ctx.fill(); }
  ctx.fillRect(-110, -240, 220, 240);
  ctx.beginPath(); ctx.arc(0, -240, 70, Math.PI, 0); ctx.fill();
  ctx.fillRect(-3, -340, 6, 40);
  for (const dx of [-110, 110]) { ctx.fillRect(dx - 26, -290, 52, 290); ctx.beginPath(); ctx.arc(dx, -290, 30, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = hi; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-50, -120); ctx.quadraticCurveTo(0, -190, 50, -120); ctx.lineTo(50, 0); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-36, -110); ctx.quadraticCurveTo(0, -165, 36, -110); ctx.lineTo(36, 0); ctx.fill();
  ctx.restore();
}
function colonialWarehouse(ctx, x, y, s = 1, col = '#7A5A44') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.fillRect(-160, -110, 320, 110);
  ctx.beginPath(); ctx.moveTo(-175, -108); ctx.lineTo(0, -170); ctx.lineTo(175, -108); ctx.closePath(); ctx.fillStyle = '#5A4434'; ctx.fill();
  ctx.fillStyle = '#2E2219'; for (let k = -130; k < 140; k += 52) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, -60); ctx.arc(k + 16, -60, 16, Math.PI, 0); ctx.lineTo(k + 32, 0); ctx.fill(); }
  ctx.restore();
}
function ironJetty(ctx, x0, x1, y) {
  ctx.save(); ctx.fillStyle = '#2E3238'; ctx.fillRect(x0, y - 20, x1 - x0, 14);
  ctx.strokeStyle = '#2E3238'; ctx.lineWidth = 4;
  for (let x = x0 + 12; x < x1; x += 60) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 80); ctx.moveTo(x, y - 6); ctx.lineTo(x + 60, y + 60); ctx.stroke(); }
  ctx.restore();
}
/* period steam crane (19th c.) */
function steamCrane(ctx, x, y, s = 1, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#3B3F45'; ctx.fillRect(-40, -60, 80, 60); ctx.fillRect(-12, -100, 18, 40);
  ctx.save(); ctx.translate(20, -50); ctx.rotate(-0.9 + ang);
  ctx.strokeStyle = '#3B3F45'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(260, 0); ctx.stroke();
  ctx.lineWidth = 2; for (let k = 0; k < 260; k += 26) { ctx.beginPath(); ctx.moveTo(k, -10); ctx.lineTo(k + 26, 10); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
/* modern ship-to-shore gantry crane */
function stsCrane(ctx, x, y, s = 1, col = '#C0442F', boom = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-70, -340); ctx.moveTo(90, 0); ctx.lineTo(70, -340); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-80, -120); ctx.lineTo(80, -120); ctx.moveTo(-80, -230); ctx.lineTo(80, -230); ctx.moveTo(-78, -120); ctx.lineTo(78, -230); ctx.stroke();
  ctx.fillRect(-220, -350, 220 + 430 * boom, 20);
  ctx.fillRect(-60, -420, 18, 80); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-50, -420); ctx.lineTo(-220, -350); ctx.moveTo(-50, -420); ctx.lineTo(-50 + 400 * boom, -350); ctx.stroke();
  ctx.fillStyle = '#E8E1D2'; ctx.fillRect(40 + 200 * boom, -345, 46, 30);
  ctx.restore();
}
function containerStack(ctx, x, y, cols, rows, prog = 1) {
  const pal = ['#B5462F', '#2F6E8E', '#D0A45C', '#3F7058', '#7A4F8C', '#C27A3A', '#5C6E7A'];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const k = clamp(prog * (cols * rows + 6) - (c * rows + r) * 1.0, 0, 1);
    if (k <= 0) continue;
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = pal[Math.floor(hash(c * 5.3 + r * 9.1 + x) * pal.length)];
    const yy = y - (r + 1) * 36 - (1 - eo(k)) * 60;
    ctx.fillRect(x + c * 74, yy, 72, 34);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
    for (let q = 6; q < 72; q += 8) { ctx.beginPath(); ctx.moveTo(x + c * 74 + q, yy + 3); ctx.lineTo(x + c * 74 + q, yy + 31); ctx.stroke(); }
    ctx.restore();
  }
}
/* 19th-century steam locomotive + wagons (meter-gauge era, illustrative) */
function train(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const wagons = o.wagons || [];
  // wagons (behind, to the left)
  wagons.forEach((label, i) => {
    const wx = -330 - i * 230;
    ctx.fillStyle = i % 2 ? '#6A4A34' : '#5A3E2C'; ctx.fillRect(wx - 100, -110, 200, 80);
    ctx.fillStyle = '#3A2A1E'; ctx.fillRect(wx - 104, -116, 208, 10);
    for (const dx of [-60, 60]) { ctx.beginPath(); ctx.arc(wx + dx, -22, 22, 0, 7); ctx.fillStyle = '#1E1E1E'; ctx.fill(); }
    if (label) txt(ctx, label, wx, -58, { size: 34, weight: 700, align: 'center', color: '#EBD9B4' });
    ctx.fillStyle = '#1E1E1E'; ctx.fillRect(wx + 100, -50, 30, 8);
  });
  // tender
  ctx.fillStyle = '#26282C'; ctx.fillRect(-200, -120, 150, 90);
  ctx.beginPath(); ctx.arc(-160, -22, 22, 0, 7); ctx.arc(-90, -22, 22, 0, 7); ctx.fillStyle = '#18191B'; ctx.fill();
  // loco
  ctx.fillStyle = '#2C2F35'; ctx.fillRect(-40, -150, 90, 120); // cab
  ctx.fillStyle = '#1C1E22'; ctx.fillRect(-50, -162, 110, 14);
  ctx.fillStyle = '#C9A15E'; ctx.fillRect(-26, -132, 30, 30);
  ctx.fillStyle = '#33373E'; ctx.beginPath(); ctx.moveTo(50, -126); ctx.lineTo(250, -126); ctx.arc(250, -92, 34, -Math.PI / 2, Math.PI / 2); ctx.lineTo(50, -58); ctx.fill();
  ctx.fillStyle = '#1C1E22'; ctx.fillRect(200, -200, 30, 76); ctx.fillRect(194, -206, 42, 12);
  ctx.beginPath(); ctx.arc(130, -128, 18, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8E2C25'; ctx.fillRect(40, -58, 260, 14);
  ctx.beginPath(); ctx.moveTo(290, -44); ctx.lineTo(340, -10); ctx.lineTo(290, -10); ctx.fillStyle = '#5A5E64'; ctx.fill();
  const rot = t * 6;
  for (const [dx, r] of [[0, 34], [90, 34], [180, 34], [260, 20]]) {
    ctx.beginPath(); ctx.arc(dx, -30, r, 0, 7); ctx.fillStyle = '#18191B'; ctx.fill();
    ctx.strokeStyle = '#6A6E74'; ctx.lineWidth = 2; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3; ctx.moveTo(dx, -30); ctx.lineTo(dx + Math.cos(a) * r * 0.85, -30 + Math.sin(a) * r * 0.85); }
    ctx.stroke();
  }
  ctx.strokeStyle = '#8A8E94'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0 + Math.cos(rot) * 20, -30 + Math.sin(rot) * 20); ctx.lineTo(180 + Math.cos(rot) * 20, -30 + Math.sin(rot) * 20); ctx.stroke();
  // steam
  for (let i = 0; i < 12; i++) {
    const age = ((t * 0.6 + i / 12) % 1);
    ctx.beginPath(); ctx.arc(215 - age * 380, -215 - age * 120 - Math.sin(i * 2) * 10, 16 + age * 60, 0, 7);
    ctx.fillStyle = `rgba(225,225,222,${0.45 * (1 - age)})`; ctx.fill();
  }
  ctx.restore();
}
function rails(ctx, y, x0 = 0, x1 = W, ox = 0) {
  ctx.save(); ctx.fillStyle = '#3A2E26';
  for (let x = x0 - ((ox % 40) + 40) % 40; x < x1; x += 40) ctx.fillRect(x, y - 4, 24, 12);
  ctx.fillStyle = '#7C7F84'; ctx.fillRect(x0, y - 10, x1 - x0, 5); ctx.restore();
}
function teaBushes(ctx, y0, ox, col = '#2F5A3C') {
  ctx.save();
  for (let r = 0; r < 5; r++) {
    const yy = y0 + r * 26;
    for (let x = -60; x < W + 60; x += 42) {
      const xx = x - ((ox * (0.6 + r * 0.1)) % 42);
      ctx.beginPath(); ctx.ellipse(xx, yy, 26, 12 + r, 0, 0, 7); ctx.fillStyle = mixHex(col, '#1C3A26', r / 6); ctx.fill();
    }
  }
  ctx.restore();
}
/* clay oil lamp (prodip / chati) with flame */
function clayLamp(ctx, x, y, s, t, lit = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (lit > 0) {
    const fl = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.04;
    const g = ctx.createRadialGradient(36, -58, 4, 36, -58, 240 * lit);
    g.addColorStop(0, `rgba(255,200,110,${0.55 * lit})`); g.addColorStop(0.4, `rgba(240,150,60,${0.18 * lit})`); g.addColorStop(1, 'rgba(240,150,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(36, -58, 240 * lit, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(36, -32); ctx.scale(lit * fl, lit * (1 + Math.sin(t * 7) * 0.06));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-14, -14, -8, -40, 2, -62); ctx.bezierCurveTo(10, -38, 16, -14, 0, 0);
    const fg = ctx.createLinearGradient(0, -62, 0, 0); fg.addColorStop(0, '#FFF6D8'); fg.addColorStop(0.5, '#FFC85A'); fg.addColorStop(1, '#E06A24');
    ctx.fillStyle = fg; ctx.fill(); ctx.restore();
  }
  // lamp body
  ctx.beginPath(); ctx.moveTo(-60, -30); ctx.quadraticCurveTo(-58, 8, 0, 10); ctx.quadraticCurveTo(50, 8, 58, -22); ctx.lineTo(44, -34); ctx.quadraticCurveTo(0, -20, -60, -30);
  const bg = ctx.createLinearGradient(0, -34, 0, 10); bg.addColorStop(0, '#A9633A'); bg.addColorStop(1, '#5E3119');
  ctx.fillStyle = bg; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-8, -30, 50, 8, -0.05, 0, 7); ctx.fillStyle = '#3B1E0F'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, -34); ctx.lineTo(54, -36); ctx.lineTo(44, -26); ctx.fillStyle = '#7A4325'; ctx.fill();
  ctx.restore();
}
function radioMast(ctx, x, y, s, a = 1, col = '#1A2430') {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(0, -520); ctx.lineTo(60, 0); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.beginPath();
  for (let k = 0; k < 14; k++) { const y0 = -k * 37, w0 = 60 * (1 - k / 14), y1 = -(k + 1) * 37, w1 = 60 * (1 - (k + 1) / 14); ctx.moveTo(-w0, y0); ctx.lineTo(w1, y1); ctx.moveTo(w0, y0); ctx.lineTo(-w1, y1); ctx.moveTo(-w1, y1); ctx.lineTo(w1, y1); }
  ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -500); ctx.lineTo(-260, 0); ctx.moveTo(0, -500); ctx.lineTo(260, 0); ctx.stroke();
  ctx.fillStyle = '#C23A2E'; ctx.beginPath(); ctx.arc(0, -526, 7, 0, 7); ctx.fill();
  // transmitter hut
  ctx.fillStyle = col; ctx.fillRect(-150, -70, 110, 70);
  ctx.restore();
}
function telegraphPoles(ctx, y, ox, snap = 0, col = '#1A1F26') {
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col;
  const sp = 360;
  const xs = []; for (let x = -sp - ((ox % sp) + sp) % sp; x < W + sp; x += sp) xs.push(x);
  for (const x of xs) { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 300); ctx.stroke(); ctx.fillRect(x - 50, y - 290, 100, 8); }
  ctx.lineWidth = 2;
  for (let i = 0; i < xs.length - 1; i++) {
    for (const w of [-40, -14, 14, 40]) {
      const xa = xs[i] + w, xb = xs[i + 1] + w, ya = y - 290;
      const broken = snap > 0 && xs[i] < W / 2 && xs[i + 1] > W / 2 && Math.abs(w) < 20;
      if (broken) {
        const mid = (xa + xb) / 2;
        ctx.beginPath(); ctx.moveTo(xa, ya); ctx.quadraticCurveTo(lerp(mid - 40, xa + 20, snap), ya + 40 + snap * 200, lerp(mid - 10, xa + 30, snap), ya + 20 + snap * 260); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xb, ya); ctx.quadraticCurveTo(lerp(mid + 40, xb - 20, snap), ya + 40 + snap * 200, lerp(mid + 10, xb - 30, snap), ya + 20 + snap * 260); ctx.stroke();
      } else { ctx.beginPath(); ctx.moveTo(xa, ya); ctx.quadraticCurveTo((xa + xb) / 2, ya + 34, xb, ya); ctx.stroke(); }
    }
  }
  ctx.restore();
}
/* colonial club building — line drawing (illustrative only) */
function clubBuilding(ctx, x, y, s, prog = 1, col = '#E9E1D2') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  const L = [];
  L.push([[-420, 0], [420, 0]]);
  L.push([[-380, 0], [-380, -200], [380, -200], [380, 0]]);
  L.push([[-430, -200], [0, -330], [430, -200], [-430, -200]]);
  for (let k = -340; k <= 340; k += 85) L.push([[k, 0], [k, -200]]);
  L.push([[-380, -150], [380, -150]]);
  L.push([[-60, 0], [-60, -120], [60, -120], [60, 0]]);
  for (let k = -300; k <= 300; k += 170) if (Math.abs(k) > 60) L.push([[k - 30, -40], [k - 30, -120], [k + 30, -120], [k + 30, -40], [k - 30, -40]]);
  L.push([[-500, 0], [-500, -60], [-440, -60]]); L.push([[500, 0], [500, -60], [440, -60]]);
  const n = L.length;
  L.forEach((ln, i) => {
    const p = clamp(prog * n - i, 0, 1); if (p <= 0) return;
    ctx.beginPath(); ctx.moveTo(...ln[0]);
    let tot = 0; for (let k = 1; k < ln.length; k++) tot += Math.hypot(ln[k][0] - ln[k - 1][0], ln[k][1] - ln[k - 1][1]);
    let acc = 0; for (let k = 1; k < ln.length; k++) {
      const d = Math.hypot(ln[k][0] - ln[k - 1][0], ln[k][1] - ln[k - 1][1]);
      if (acc + d > tot * p) { const u = (tot * p - acc) / d; ctx.lineTo(lerp(ln[k - 1][0], ln[k][0], u), lerp(ln[k - 1][1], ln[k][1], u)); break; }
      ctx.lineTo(...ln[k]); acc += d;
    }
    ctx.stroke();
  });
  ctx.restore();
}
function candle(ctx, x, y, s, t, a = 1, ph = 0) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, -130, 4, 0, -130, 170);
  g.addColorStop(0, 'rgba(255,196,110,0.45)'); g.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -130, 170, 0, 7); ctx.fill();
  const bg = ctx.createLinearGradient(-22, 0, 22, 0); bg.addColorStop(0, '#CFC3A8'); bg.addColorStop(0.5, '#F2EBDD'); bg.addColorStop(1, '#BFB298');
  ctx.fillStyle = bg; ctx.fillRect(-22, -110, 44, 110);
  ctx.strokeStyle = '#2A2A2A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, -120); ctx.stroke();
  const fl = 1 + Math.sin(t * 9 + ph) * 0.06;
  ctx.save(); ctx.translate(Math.sin(t * 3 + ph) * 1.5, -118); ctx.scale(fl, fl);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-10, -10, -6, -30, 0, -44); ctx.bezierCurveTo(6, -30, 10, -10, 0, 0);
  const fg = ctx.createLinearGradient(0, -44, 0, 0); fg.addColorStop(0, '#FFF7DE'); fg.addColorStop(0.6, '#FFC861'); fg.addColorStop(1, '#E3742A');
  ctx.fillStyle = fg; ctx.fill(); ctx.restore();
  ctx.restore();
}
/* rows of headstones on a lawn (2D perspective rows) */
function cemetery(ctx, t, camY = 0) {
  const hz = 470 + camY;
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#41603F'); g.addColorStop(1, '#2C4A2F');
  ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz);
  // trees
  for (let i = 0; i < 9; i++) { const x = 80 + i * 230 + hash(i) * 60, r = 60 + hash(i * 3) * 40; ctx.beginPath(); ctx.arc(x, hz - r * 0.6, r, 0, 7); ctx.fillStyle = mixHex('#24402A', '#2F5236', hash(i * 9)); ctx.fill(); }
  for (let row = 0; row < 9; row++) {
    const k = row / 8, y = hz + 20 + Math.pow(k, 1.6) * (H - hz - 40);
    const sc = 0.25 + k * 1.1, gap = 70 + k * 210;
    const off = (row % 2) * gap * 0.5;
    for (let x = -gap + off; x < W + gap; x += gap) {
      const w = 34 * sc, h = 58 * sc;
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + 2, w * 0.8, 6 * sc, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + w / 2); ctx.arc(x, y - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); ctx.closePath();
      ctx.fillStyle = '#E8E4DA'; ctx.fill(); ctx.fillStyle = 'rgba(120,120,110,0.35)'; ctx.fillRect(x - w * 0.25, y - h * 0.6, w * 0.5, 3 * sc);
    }
  }
}
function aircraft(ctx, x, y, s, ang, col = 'rgba(12,16,22,0.9)') {
  // top-down generic WWII twin-engine silhouette (no markings)
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 9, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(-5, -95); ctx.lineTo(-22, -95); ctx.lineTo(-12, -6); ctx.lineTo(-12, 6); ctx.lineTo(-22, 95); ctx.lineTo(-5, 95); ctx.lineTo(10, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-55, -4); ctx.lineTo(-66, -32); ctx.lineTo(-74, -32); ctx.lineTo(-70, 0); ctx.lineTo(-74, 32); ctx.lineTo(-66, 32); ctx.lineTo(-55, 4); ctx.fill();
  for (const sy of [-45, 45]) { ctx.beginPath(); ctx.ellipse(8, sy, 22, 6, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
/* Bangladesh flag as used in 1971: green field, red disc with golden map */
let BD_OUTLINE = null;
function bdOutline() {
  if (BD_OUTLINE) return BD_OUTLINE;
  const c = GEO.lods.region.countries.find(c => c.iso === 'BGD');
  // largest ring
  BD_OUTLINE = c.rings.slice().sort((a, b) => b.length - a.length)[0];
  return BD_OUTLINE;
}
function flag1971(ctx, x, y, w, t, a = 1, raise = 1) {
  if (a <= 0) return;
  const h = w * 0.6;
  ctx.save(); ctx.globalAlpha = a;
  // pole
  ctx.fillStyle = '#D9D2C4'; ctx.fillRect(x - 8, y - h * 0.2 - 10, 8, h * 2.4);
  const top = lerp(y + h * 1.4, y, eo(raise));
  // draw flag into offscreen then slice-wave
  const off = mkCanvas(Math.ceil(w), Math.ceil(h)); const o = off.getContext('2d');
  o.fillStyle = '#006A4E'; o.fillRect(0, 0, w, h);
  const cx = w * 0.45, cy = h / 2, r = h * 0.4;   // disc offset towards the hoist
  o.beginPath(); o.arc(cx, cy, r, 0, 7); o.fillStyle = '#F42A41'; o.fill();
  // golden map of Bangladesh inside the disc (1971 design)
  const ring = bdOutline();
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  for (const [lo, la] of ring) { const yy = -mY(la); minx = Math.min(minx, lo); maxx = Math.max(maxx, lo); miny = Math.min(miny, yy); maxy = Math.max(maxy, yy); }
  const sc = (r * 1.25) / Math.max(maxx - minx, maxy - miny);
  o.beginPath(); ring.forEach(([lo, la], i) => { const px = cx + (lo - (minx + maxx) / 2) * sc, py = cy + (-mY(la) - (miny + maxy) / 2) * sc; if (i) o.lineTo(px, py); else o.moveTo(px, py); });
  o.closePath(); o.fillStyle = '#F2C230'; o.fill();
  const N = 48;
  for (let i = 0; i < N; i++) {
    const sx = i * w / N;
    const amp = (i / N) * 16;
    const dy = Math.sin(t * 4 - i * 0.35) * amp;
    const shade = 0.88 + 0.12 * Math.cos(t * 4 - i * 0.35);
    ctx.globalAlpha = a;
    ctx.drawImage(off, sx, 0, w / N + 1, h, x + sx, top + dy, w / N + 1, h);
    ctx.globalAlpha = a * (1 - shade) * 1.6; ctx.fillStyle = '#000'; ctx.fillRect(x + sx, top + dy, w / N + 1, h);
  }
  ctx.restore();
}
/* document with wax seal (illustrative; text lines abstract, not a real deed) */
function sealedDocument(ctx, x, y, s, prog, sealU, label) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#E6D6B0'; ctx.fillRect(-300, -380, 600, 760); ctx.restore();
  if (PAPER) { ctx.globalAlpha = 0.7; ctx.drawImage(PAPER, -300, -380, 600, 760); ctx.globalAlpha = 1; }
  ctx.strokeStyle = 'rgba(70,50,30,0.55)'; ctx.lineWidth = 3;
  const n = 15;
  for (let i = 0; i < n; i++) {
    const p = clamp(prog * n - i); if (p <= 0) break;
    const y0 = -300 + i * 40; const len = (i % 5 === 4 ? 300 : 480) * p;
    ctx.beginPath();
    for (let x0 = -240; x0 < -240 + len; x0 += 6) { const yy = y0 + Math.sin(x0 * 0.21 + i) * 3 + Math.sin(x0 * 0.05) * 2; if (x0 === -240) ctx.moveTo(x0, yy); else ctx.lineTo(x0, yy); }
    ctx.stroke();
  }
  if (sealU > 0) {
    const sc = lerp(2.2, 1, eo(sealU)); const a = clamp(sealU * 3);
    ctx.save(); ctx.translate(150, 260); ctx.scale(sc, sc); ctx.globalAlpha = a;
    ctx.beginPath(); for (let k = 0; k < 24; k++) { const r = 70 + (k % 2 ? 6 : -4) + hash(k) * 5; const an = k / 24 * Math.PI * 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fillStyle = '#8E1F1A'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.strokeStyle = 'rgba(40,0,0,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    txt(ctx, label, 0, 14, { size: 40, weight: 700, font: F.serif, align: 'center', color: '#E7B9A6' });
    ctx.restore();
  }
  ctx.restore();
}
/* large cooking pot (mezban) with steam */
function mezbanPot(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // fire
  for (let i = 0; i < 9; i++) {
    const fx = -120 + i * 30, fh = 40 + Math.sin(t * 9 + i * 2) * 14 + hash(i) * 20;
    ctx.beginPath(); ctx.moveTo(fx - 16, 40); ctx.quadraticCurveTo(fx, 40 - fh * 1.4, fx + 16, 40); ctx.fillStyle = i % 2 ? '#F2A33A' : '#E0612B'; ctx.fill();
  }
  ctx.fillStyle = '#2A2420'; ctx.fillRect(-170, 40, 340, 30);
  // pot (dekchi)
  ctx.beginPath(); ctx.moveTo(-200, -170); ctx.lineTo(200, -170); ctx.quadraticCurveTo(230, -20, 150, 30); ctx.lineTo(-150, 30); ctx.quadraticCurveTo(-230, -20, -200, -170); ctx.closePath();
  const g = ctx.createLinearGradient(-200, 0, 200, 0); g.addColorStop(0, '#4A4C50'); g.addColorStop(0.45, '#9A9CA0'); g.addColorStop(1, '#3A3C40');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = '#2C2E32'; ctx.fillRect(-214, -186, 428, 22);
  ctx.beginPath(); ctx.ellipse(0, -186, 200, 26, 0, 0, 7); ctx.fillStyle = '#6E3A1E'; ctx.fill();
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(-160 + hash(i) * 320, -190 + hash(i * 2) * 14, 10 + hash(i * 3) * 10, 0, 7); ctx.fillStyle = mixHex('#7E4220', '#A35A2C', hash(i * 5)); ctx.fill(); }
  for (let i = 0; i < 22; i++) {
    const age = ((t * 0.28 + i / 22) % 1);
    const px = -120 + hash(i) * 240 + Math.sin(age * 5 + i) * 40, py = -210 - age * 380, r = 40 + age * 90;
    const g2 = ctx.createRadialGradient(px, py, 0, px, py, r);
    g2.addColorStop(0, `rgba(235,232,226,${0.22 * Math.sin(age * Math.PI)})`); g2.addColorStop(1, 'rgba(235,232,226,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}
/* two wrestlers (stylised silhouettes) for Jabbar's Boli Khela */
function wrestlers(ctx, x, y, s, t, col = '#1B1410') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  const sway = Math.sin(t * 1.6) * 8;
  function fig(dir) {
    ctx.save(); ctx.scale(dir, 1); ctx.translate(-70 + sway * dir * 0.5, 0);
    ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(-60, 0); ctx.moveTo(10, -60); ctx.lineTo(30, 0); ctx.stroke(); // legs
    ctx.beginPath(); ctx.ellipse(-4, -120, 46, 64, 0.65, 0, 7); ctx.fill();   // torso leaning in
    ctx.beginPath(); ctx.arc(36, -178, 24, 0, 7); ctx.fill();                  // head
    ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(20, -150); ctx.lineTo(80, -120); ctx.moveTo(10, -120); ctx.lineTo(74, -96); ctx.stroke(); // arms
    ctx.restore();
  }
  fig(1); fig(-1);
  ctx.restore();
}
/* Karnaphuli tunnel cutaway (schematic): river, bed, twin tubes, moving lights */
function tunnelCutaway(ctx, t, prog = 1) {
  const wy = 330, bed = 600;
  // sky band
  sky(ctx, 'day', 1, wy);
  // banks
  ctx.fillStyle = '#4E6B45'; ctx.fillRect(0, wy - 40, 380, 40); ctx.fillRect(W - 380, wy - 40, 380, 40);
  // water
  const g = ctx.createLinearGradient(0, wy, 0, bed); g.addColorStop(0, '#2A6F92'); g.addColorStop(1, '#16405A');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(380, wy - 4); ctx.lineTo(W - 380, wy - 4); ctx.lineTo(W - 470, bed); ctx.lineTo(470, bed); ctx.closePath(); ctx.fill();
  seaSideBand(ctx, wy, t);
  // soil
  const sg = ctx.createLinearGradient(0, wy, 0, H); sg.addColorStop(0, '#6B5236'); sg.addColorStop(1, '#3E2E1E');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, wy); ctx.lineTo(380, wy); ctx.lineTo(470, bed); ctx.lineTo(W - 470, bed); ctx.lineTo(W - 380, wy); ctx.lineTo(W, wy); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 260; i++) ctx.fillRect(hash(i) * W, wy + 20 + hash(i * 2) * (H - wy), 3, 3);
  // twin tubes following a sag profile under the bed
  const ty = x => 480 + 240 * Math.sin(Math.PI * clamp((x - 200) / (W - 400)));
  for (const off of [0, 70]) {
    ctx.beginPath(); for (let x = 160; x <= 160 + (W - 320) * prog; x += 8) { const y = ty(x) + off; if (x === 160) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.strokeStyle = '#C9C3B4'; ctx.lineWidth = 50; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#2B2F36'; ctx.lineWidth = 38; ctx.stroke();
  }
  // car lights
  if (prog >= 1) for (let i = 0; i < 14; i++) {
    const u = ((t * 0.12 + i / 14) % 1); const x = 160 + u * (W - 320);
    ctx.beginPath(); ctx.arc(x, ty(x), 6, 0, 7); ctx.fillStyle = '#FFF2C4'; ctx.fill();
    const u2 = 1 - ((t * 0.12 + (i + 0.5) / 14) % 1); const x2 = 160 + u2 * (W - 320);
    ctx.beginPath(); ctx.arc(x2, ty(x2) + 70, 6, 0, 7); ctx.fillStyle = '#FF6A4D'; ctx.fill();
  }
}
function seaSideBand(ctx, wy, t) {
  ctx.save(); ctx.strokeStyle = 'rgba(200,230,240,0.35)'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) { ctx.beginPath(); for (let x = 380; x <= W - 380; x += 10) { const y = wy + 4 + r * 10 + Math.sin(x * 0.03 + t * 2 + r) * 2; if (x === 380) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
}
/* city lights scattered over the city footprint on a map */
function cityLights(ctx, cam, a, t, n = 420) {
  if (a <= 0) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(hash(i * 1.7)) * 0.11, an = hash(i * 3.9) * 6.283;
    const lon = 91.82 + Math.cos(an) * r * 0.9 + 0.01, lat = 22.34 + Math.sin(an) * r * 1.2;
    // keep lights on land (east of the coast, west of the river mouth bend)
    if (lon < 91.76 || (lat < 22.27 && lon < 91.79)) continue;
    const [x, y] = proj(cam, lon, lat);
    const tw = 0.6 + 0.4 * Math.sin(t * (1 + hash(i) * 2) + i);
    ctx.globalAlpha = a * tw * (0.5 + hash(i * 7) * 0.5);
    ctx.fillStyle = hash(i * 11) > 0.7 ? '#FFE2A8' : '#F6C46A';
    ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i * 13) * 2, 0, 7); ctx.fill();
  }
  ctx.restore();
}
