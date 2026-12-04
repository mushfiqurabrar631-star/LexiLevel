/* =====================================================================
   SCENES 01–10 + CREDITS
   Every scene is draw(ctx, t) with global time t.  Timing is locked to
   voiceover phrases via P(scene, phraseIndex) / PE(...).
   ===================================================================== */
'use strict';
const CTG = [91.798, 22.332];          // Chattogram (Natural Earth populated place)
const MOUTH = [91.803, 22.236];        // Karnaphuli mouth at Patenga
const KALURGHAT = [91.886, 22.398];    // Kalurghat (approx.)
const PLACES = {
  dhaka: [90.407, 23.725], mrauku: [93.19, 20.59], sittwe: [92.88, 20.14], kolkata: [88.369, 22.570],
  tangier: [-5.806, 35.776], cairo: [31.24, 30.04], mecca: [39.83, 21.42], delhi: [77.228, 28.672],
  calicut: [75.78, 11.25], male: [73.51, 4.18], siraf: [52.6, 27.6], guwahati: [91.768, 26.162],
};
const SCENE_TITLES = [
  'সাগর, পাহাড় আর নদীর শহর', 'নামের গল্প', 'প্রাচীন বন্দর ও সুলতানি আমল', 'আরাকান, পর্তুগিজ ও মোগল বিজয়',
  'ব্রিটিশ আমল: বন্দর আর রেলপথ', '১৯৩০: মাস্টারদার যুব বিদ্রোহ', 'দ্বিতীয় বিশ্বযুদ্ধ ও দেশভাগ',
  '১৯৭১: কালুরঘাট থেকে বিজয়', 'আজকের চট্টগ্রাম', 'সমাপ্তি'];
function chapter(ctx, n, t, dur = 4.6) { const s = SC(n); chapterCard(ctx, n, SCENE_TITLES[n - 1], t, s.start + 0.5, s.start + 0.5 + dur); }
function mapCues(ctx, cam, t, a, dark = false) { northArrow(ctx, W - 120, 1080 - 330, a, dark); scaleBar(ctx, cam, W - 360, 1080 - 250, a, dark); }

/* ------------------------------------------------------------------ 1 */
const S1 = {
  draw(ctx, t) {
    const s = SC(1);
    const tMap = 4.4;
    // --- opening: side-view sea at pre-dawn, rising camera
    if (t < tMap + 1.6) {
      const rise = sm(t, tMap - 0.4, tMap + 1.6);
      ctx.save(); ctx.translate(0, rise * 380);
      skyMix(ctx, 'night', 'predawn', seg(t, 0, 5), 560);
      stars(ctx, 0.6 * (1 - seg(t, 1, 5)), t, 120, 500);
      seaSide(ctx, 560, t, { c0: '#173A52', c1: '#07121C', glow: { x: 1300, c: '#4A6A8A' } });
      ctx.restore();
    }
    // --- top-down map
    if (t >= tMap) {
      const keys = [
        [tMap, { lon: 88.6, lat: 15.0, z: 38 }],
        [P(1, 1), { lon: 89.6, lat: 18.4, z: 62 }],
        [PE(1, 1) + 0.2, { lon: 91.95, lat: 22.4, z: 300 }],
        [PE(1, 2), { lon: 91.92, lat: 22.36, z: 980 }],
        [P(1, 4), { lon: 91.86, lat: 22.32, z: 1150 }],
        [P(1, 4) + 2.2, { lon: 90.4, lat: 20.6, z: 150 }],
        [P(1, 7), { lon: 90.1, lat: 20.9, z: 135 }],
        [P(1, 7) + 2.0, { lon: 90.35, lat: 23.65, z: 150 }],
        [s.end, { lon: 90.35, lat: 23.65, z: 140 }],
      ];
      const cam = camAt(keys, t);
      const a = sm(t, tMap, tMap + 1.6);
      ctx.save(); ctx.globalAlpha = a;
      drawMap(ctx, cam, {
        style: 'modern', t,
        coastProg: seg(t, tMap + 0.4, P(1, 1)) ,
        hills: sm(t, P(1, 1) + 0.6, PE(1, 1) + 1.4),
        karnaProg: sm(t, P(1, 2) + 0.1, PE(1, 2) - 0.2),
        karnaGlow: win(t, P(1, 2), P(1, 4), 0.5, 1.0),
        highlight: t > P(1, 7) ? ['BGD'] : [], hlAlpha: sm(t, P(1, 7), P(1, 7) + 1.5),
      });
      ctx.restore();
      // labels
      mapLabel(ctx, cam, 89.3, 16.2, 'বঙ্গোপসাগর', 'Bay of Bengal', win(t, P(1, 0) + 0.8, P(1, 1) + 1.4, 0.8, 0.8), { size: 52, font: F.serif, align: 'center', dx: 0, dy: 0 });
      mapLabel(ctx, cam, 92.45, 22.95, 'পার্বত্য চট্টগ্রামের পাহাড়', 'Chittagong Hill Tracts', win(t, P(1, 1) + 1.6, P(1, 3), 0.7, 0.7), { size: 40, dx: 0, dy: 0, align: 'center' });
      mapLabel(ctx, cam, 92.02, 22.47, 'কর্ণফুলী', 'Karnaphuli', win(t, P(1, 2) + 1.4, P(1, 4) + 0.5, 0.6, 0.7), { size: 42, dx: 18, dy: -24 });
      marker(ctx, cam, MOUTH[0], MOUTH[1], win(t, PE(1, 2) - 0.6, P(1, 3) + 0.6, 0.4, 0.6), { t, r: 7 });
      marker(ctx, cam, CTG[0], CTG[1], sm(t, P(1, 3), P(1, 3) + 0.8) * (1 - sm(t, s.end - 2.6, s.end - 1.8)), { t, r: 9 });
      mapLabel(ctx, cam, CTG[0], CTG[1], 'চট্টগ্রাম', 'Chattogram', sm(t, P(1, 3) + 0.4, P(1, 3) + 1.2) * (1 - sm(t, P(1, 8) - 0.5, P(1, 8) + 0.2)), { size: 46, dx: -28, dy: -26, align: 'right' });
      // four eras of ships converging (stylised approaches, not documented tracks)
      const rts = [
        { pts: [[84.2, 17.2], [87.5, 19.0], [90.2, 21.2], CTG], c: COL.gold, l: 'আরব', at: P(1, 4) + 2.2 },
        { pts: [[96.5, 15.0], [93.6, 18.4], [92.0, 21.2], CTG], c: '#7FB7A8', l: 'চীনা', at: P(1, 5) },
        { pts: [[85.0, 14.8], [88.2, 17.6], [90.9, 20.7], CTG], c: '#D0705E', l: 'পর্তুগিজ', at: P(1, 6) },
        { pts: [[89.0, 14.2], [90.0, 17.6], [91.2, 20.9], CTG], c: COL.ivory, l: 'ইংরেজ', at: P(1, 6) + 1.1 },
      ];
      for (const r of rts) {
        const a2 = 1 - sm(t, P(1, 7) + 0.4, P(1, 7) + 1.6);
        const pr = sm(t, r.at - 0.4, r.at + 1.6);
        if (pr <= 0 || a2 <= 0) continue;
        ctx.save(); ctx.globalAlpha = a2;
        route(ctx, cam, r.pts, pr, { color: r.c, dash: [10, 10], w: 3, glow: false });
        const lp = routePoint(cam, r.pts, 0.42);
        txt(ctx, r.l, lp.x + 14, lp.y - 14, { size: 34, weight: 600, align: 'center', color: r.c, alpha: sm(t, r.at, r.at + 0.6), stroke: 5 });
        ctx.restore();
      }
      mapCues(ctx, cam, t, win(t, tMap + 1.5, P(1, 8), 1, 0.6));
      // title card
      const ta = sm(t, P(1, 8) - 0.3, P(1, 8) + 0.8);
      if (ta > 0) {
        ctx.save(); ctx.fillStyle = `rgba(8,14,22,${0.62 * ta})`; ctx.fillRect(0, 0, W, H); ctx.restore();
        const u = smo(t, P(1, 8) - 0.1, P(1, 8) + 1.3);
        ctx.save(); ctx.globalAlpha = 1 - sm(t, s.end - 0.6, s.end + 0.2);
        ctx.fillStyle = COL.gold; ctx.fillRect(W / 2 - 330 * u, 455, 660 * u, 2);
        revealText(ctx, 'চট্টগ্রাম', W / 2, 410, smo(t, P(1, 8), P(1, 8) + 1.4), { size: 150, weight: 700, font: F.serif, align: 'center', color: COL.ivory });
        revealText(ctx, 'সাগর, পাহাড় ও নদীর ইতিহাস', W / 2, 540, smo(t, P(1, 8) + 0.5, P(1, 8) + 1.8), { size: 60, weight: 500, font: F.serif, align: 'center', color: COL.gold });
        ctx.restore();
      }
    }
  }
};

/* ------------------------------------------------------------------ 2 */
const S2 = {
  draw(ctx, t) {
    const s = SC(2);
    const tMap = PE(2, 3) + 0.2;   // light expands into the parchment map
    const lampX = 1180, lampY = 560;
    const push = sm(t, s.start, tMap);
    const scale = lerp(1, 1.22, push);
    // night hill scene
    if (t < tMap + 1.2) {
      ctx.save();
      ctx.translate(lampX, lampY); ctx.scale(scale, scale); ctx.translate(-lampX, -lampY);
      sky(ctx, 'night');
      stars(ctx, 0.9, t);
      const ox = (t - s.start) * 6;
      hillLayer(ctx, 3, 640, 220, '#16263A', ox * 0.3, { mist: 'rgba(40,60,80,0.35)' });
      hillLayer(ctx, 5, 760, 200, '#101C2B', ox * 0.6, { peak: { x: lampX, h: 120, w: 260 } });
      const hy = hillY(5, 760, 200, lampX, ox * 0.6, { peak: { x: lampX, h: 120, w: 260 } });
      const lit = sm(t, PE(2, 2) - 0.9, PE(2, 2) + 0.2);
      clayLamp(ctx, lampX - 30, hy + 2, 0.9, t, lit);
      hillLayer(ctx, 9, 980, 160, '#0A121D', ox * 1.0);
      // light rings
      const rp = seg(t, P(2, 3), tMap + 1);
      for (let k = 0; k < 4; k++) {
        const u = (rp * 2.2 - k * 0.3); if (u <= 0 || u >= 1.4) continue;
        ctx.beginPath(); ctx.arc(lampX, hy - 40, 60 + u * 700, 0, 7); ctx.strokeStyle = `rgba(255,210,140,${0.35 * (1 - u / 1.4)})`; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
      tagPill(ctx, 'লোককথা · প্রচলিত কাহিনি', W / 2, 150, win(t, P(2, 1), tMap, 0.5, 0.5), { color: COL.terra, size: 28, align: 'center' });
      tagPill(ctx, 'চাটি = মাটির প্রদীপ', lampX + 120, hy - 210 + 60, win(t, P(2, 3), tMap + 0.4, 0.5, 0.4), { size: 30 });
    }
    // parchment map with names
    if (t >= tMap - 0.2) {
      const cam = camAt([[tMap, { lon: 91.85, lat: 22.36, z: 900 }], [s.end, { lon: 91.7, lat: 22.4, z: 520 }]], t);
      const r = smo(t, tMap - 0.2, tMap + 1.6) * 2300;
      ctx.save(); ctx.beginPath(); ctx.arc(lampX, lampY - 40, Math.max(1, r), 0, 7); ctx.clip();
      drawMap(ctx, cam, { style: 'parch', borders: false, hills: 1, t, coastW: 2 });
      marker(ctx, cam, CTG[0], CTG[1], 1, { color: COL.terra, ring: '#3A2E22', t });
      // white-gold flash at the edge of the reveal
      ctx.restore();
      if (r < 2300) { ctx.save(); ctx.beginPath(); ctx.arc(lampX, lampY - 40, r, 0, 7); ctx.strokeStyle = 'rgba(255,225,170,0.8)'; ctx.lineWidth = 30; ctx.stroke(); ctx.restore(); }
      const names = [
        { n: 'চাটিগাঁ', en: 'Chatigaon', d: 'লোককথাভিত্তিক ব্যাখ্যা: ‘চাটি’ থেকে নাম', tag: 'লোককথা', t0: P(2, 4) - 0.2, t1: P(2, 6) },
        { n: 'পোর্তো গ্রান্দে', en: 'Porto Grande', d: 'পর্তুগিজ ব্যবহার, ১৬শ শতক — ‘বড় বন্দর’', tag: 'পর্তুগিজ', t0: P(2, 6), t1: P(2, 8) },
        { n: 'ইসলামাবাদ', en: 'Islamabad', d: 'মোগল প্রশাসনিক নাম, ১৬৬৬-পরবর্তী', tag: 'মোগল', t0: P(2, 8), t1: P(2, 9) },
        { n: 'চিটাগং', en: 'Chittagong', d: 'ইংরেজি রূপ — ঔপনিবেশিক যুগ', tag: 'ইংরেজি', t0: P(2, 9), t1: P(2, 10) },
        { n: 'চট্টগ্রাম · চাটগাঁ', en: 'Chattogram', d: 'লোকমুখে ‘বারো আউলিয়ার দেশ’', tag: 'আজকের নাম', t0: P(2, 10), t1: s.end + 1 },
      ];
      const bx = 220, by = 520;
      for (const nm of names) {
        const a = win(t, nm.t0, nm.t1, 0.55, 0.45);
        if (a <= 0) continue;
        const u = smo(t, nm.t0, nm.t0 + 0.9);
        ctx.save(); ctx.globalAlpha = a;
        rrect(ctx, bx - 50, by - 150, 820, 300, 10); ctx.fillStyle = 'rgba(233,222,195,0.86)'; ctx.fill();
        ctx.strokeStyle = 'rgba(74,58,40,0.5)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
        revealText(ctx, nm.n, bx, by, u, { size: 104, weight: 700, font: F.serif, color: '#3A2A1C', alpha: a });
        txt(ctx, nm.en.toUpperCase(), bx + 4, by + 52, { size: 26, weight: 600, font: F.inter, color: 'rgba(90,64,40,0.85)', ls: 4, alpha: a * smo(t, nm.t0 + 0.4, nm.t0 + 1) });
        txt(ctx, nm.d, bx + 4, by + 104, { size: 32, weight: 500, color: '#4A3828', alpha: a * smo(t, nm.t0 + 0.5, nm.t0 + 1.1) });
        tagPill(ctx, nm.tag, bx + 4, by - 112, a * smo(t, nm.t0 + 0.2, nm.t0 + 0.8), { color: COL.terra, bg: 'rgba(155,73,59,0.15)', textColor: '#6A2E24' });
        // era icon
        ctx.save(); ctx.globalAlpha = a * 0.8;
        if (nm.tag === 'পর্তুগিজ') carrack(ctx, bx + 650, by + 70, 0.22, t, { silhouette: true });
        if (nm.tag === 'মোগল') mughalFort(ctx, bx + 640, by + 70, 0.28, '#4A3828', '#7A5A44');
        if (nm.tag === 'ইংরেজি') steamship(ctx, bx + 640, by + 60, 0.26, t, { silhouette: true, smoke: false });
        if (nm.tag === 'লোককথা') clayLamp(ctx, bx + 660, by + 50, 0.9, t, 1);
        ctx.restore();
      }
      // timeline of names (chips) along the top
      const chips = names.map(n => n.n.split(' · ')[0]);
      const ca = win(t, P(2, 4), s.end + 1, 0.6, 0.6);
      if (ca > 0) {
        let x = 300; const y = 170;
        ctx.save(); ctx.globalAlpha = ca;
        rrect(ctx, 250, y - 52, 1420, 76, 38); ctx.fillStyle = 'rgba(40,30,20,0.55)'; ctx.fill();
        chips.forEach((c, i) => {
          const active = t >= names[i].t0 - 0.1;
          const cur = t >= names[i].t0 - 0.1 && t < names[i].t1 - 0.1;
          const w0 = txt(ctx, c, x, y, { size: 32, weight: cur ? 700 : 500, color: cur ? COL.gold2 : active ? '#E9E1D2' : 'rgba(233,225,210,0.35)' });
          x += w0 + 34;
          if (i < chips.length - 1) { txt(ctx, '→', x - 22, y, { size: 26, color: 'rgba(233,225,210,0.5)', font: F.inter }); x += 22; }
        });
        ctx.restore();
      }
      factNote(ctx, t, P(2, 10) + 0.3, s.end + 0.6, 'নামগুলো সব সময় এক-পর-এক বদলায়নি; কিছু নাম একই সময়ে ভিন্ন ভাষাভাষীদের মধ্যে প্রচলিত ছিল।', { y: 260, maxW: 620 });
    }
    chapter(ctx, 2, t);
  }
};

/* ------------------------------------------------------------------ 3 */
const ARAB_ROUTE = [[52.6, 27.6], [56.4, 26.4], [58.8, 23.9], [63.5, 19.0], [70.5, 15.0], [74.2, 11.6], [75.6, 8.4], [78.5, 6.2], [81.0, 5.6], [84.0, 9.0], [87.5, 15.5], [90.4, 20.6], CTG];
const IBN_ROUTE = [PLACES.tangier, [10.2, 36.8], [20.0, 33.0], [29.9, 31.2], PLACES.cairo, [36.0, 28.0], PLACES.mecca, [47.5, 29.5], [58.0, 33.0], [69.2, 34.5], PLACES.delhi, [74.5, 19.5], PLACES.calicut, [74.5, 6.8], PLACES.male, [80.6, 5.4], [84.5, 10.5], [88.8, 17.5], CTG];
const S3 = {
  harbor(ctx, t, o) {
    // side-view harbour; o.era: 'pre' (stupa) or 'sultan' (mosque)
    skyMix(ctx, 'afternoon', 'sunset', o.dusk || 0, 640);
    sunDisc(ctx, 380, 300, 46, '#F6D49A', 0.5);
    const ox = t * 4;
    hillLayer(ctx, 11, 560, 160, '#6C8A84', ox * 0.15, { alpha: 0.85 });
    hillLayer(ctx, 13, 640, 170, '#3F6455', ox * 0.3, { peak: { x: 1380, h: 90, w: 230 } });
    const hy = hillY(13, 640, 170, 1380, ox * 0.3, { peak: { x: 1380, h: 90, w: 230 } });
    ctx.save(); ctx.globalAlpha = 1 - (o.sultan || 0); stupa(ctx, 1380, hy + 8, 0.75, '#2B3F36'); ctx.restore();
    ctx.save(); ctx.globalAlpha = o.sultan || 0; sultanateMosque(ctx, 1380, hy + 8, 0.55, '#2B3F36'); ctx.restore();
    seaSide(ctx, 640, t, { c0: '#3F7A8C', c1: '#163A50', foam: '#E4F0F2' });
    // shore + jetty + huts
    ctx.fillStyle = '#5C6B4A'; ctx.beginPath(); ctx.moveTo(1240, 640); ctx.lineTo(W, 620); ctx.lineTo(W, 760); ctx.lineTo(1300, 700); ctx.closePath(); ctx.fill();
    thatchHut(ctx, 1600, 660, 0.9); thatchHut(ctx, 1790, 650, 0.75, '#4E3A28');
    woodenJetty(ctx, 1050, 1480, 700, 1);
    cargoBales(ctx, 1290, 684, 8, 0.9);
    const dx = o.shipX ?? 760;
    arabDhow(ctx, dx, 760, 1.05, t, { ph: 0.3 });
  },
  draw(ctx, t) {
    const s = SC(3);
    const t1 = P(3, 1) - 0.2, t2 = P(3, 2) - 0.2, t3 = P(3, 3) - 0.2, t4 = P(3, 4) - 0.2, t5 = P(3, 6) - 0.3;
    // A: map zoom-out (parchment) — also used for route segments
    const mapA = t < t1 + 0.6 || (t >= t2 - 0.6 && t < t3 + 0.6) || t >= t4 - 0.6;
    if (mapA) {
      const keys = [
        [s.start, { lon: 91.6, lat: 22.2, z: 260 }], [t1, { lon: 74, lat: 16, z: 24 }],
        [t2, { lon: 72, lat: 16, z: 24 }], [t3, { lon: 74, lat: 15, z: 26 }],
        [t4, { lon: 44, lat: 20, z: 13.2 }], [P(3, 5) + 1.5, { lon: 46, lat: 20, z: 13.6 }],
        [t5 + 0.4, { lon: 96, lat: 14, z: 40 }], [s.end, { lon: 97, lat: 14, z: 42 }]];
      const cam = camAt(keys, t);
      drawMap(ctx, cam, { style: 'parch', t, borders: false, coastW: 1.8 });
      marker(ctx, cam, CTG[0], CTG[1], 1, { color: COL.terra, ring: '#3A2E22', t });
      mapLabel(ctx, cam, CTG[0], CTG[1], 'চট্টগ্রাম', null, win(t, s.start + 0.4, t1, 0.5, 0.5), { size: 40, color: COL.ink, haloColor: 'rgba(233,222,195,0.8)' });
      mapLabel(ctx, cam, 66, 14, 'আরব সাগর', 'Arabian Sea', win(t, t1 - 1.0, t3, 0.6, 0.6), { size: 34, color: '#2E4A52', halo: false, align: 'center', dx: 0, dy: 0 });
      mapLabel(ctx, cam, 88.5, 14, 'বঙ্গোপসাগর', 'Bay of Bengal', win(t, t1 - 1.0, t3, 0.6, 0.6), { size: 34, color: '#2E4A52', halo: false, align: 'center', dx: 0, dy: 0 });
      // Arab trade route + dhow icon
      const pr = sm(t, t2, t3 - 0.4);
      if (t >= t2 - 0.6 && t < t3 + 0.6) {
        route(ctx, cam, ARAB_ROUTE, pr, { color: '#9B2E22', dash: [3, 9], w: 4, head: false, glow: false });
        if (pr > 0.02) { const p = routePoint(cam, ARAB_ROUTE, pr); arabDhow(ctx, p.x, p.y + 4, 0.13, t, { silhouette: true }); }
        mapLabel(ctx, cam, 52.6, 27.6, 'পারস্য উপসাগর', null, win(t, t2, t3 + 0.6, 0.5, 0.5), { size: 30, color: COL.ink, halo: false, dx: -10, dy: -14, align: 'right' });
        infoCard(ctx, t, t2 + 0.3, t3 + 0.4, { pos: 'tr', date: 'নবম শতক থেকে', lines: ['আরব বণিকদের বাণিজ্যিক যোগাযোগ ও উপস্থিতি'], tag: 'সূত্রের সীমা: ‘বন্দর প্রতিষ্ঠা’ নয়', w: 600 });
        tagPill(ctx, 'বিস্তৃত সামুদ্রিক বাণিজ্যপথ (সরলীকৃত)', 120, 1080 - 230, win(t, t2 + 0.5, t3 + 0.4), { size: 24 });
      }
      // Ibn Battuta itinerary (gold), only main documented stops
      if (t >= t4 - 0.6) {
        const ib = sm(t, t4 + 0.2, P(3, 5) + 0.8);
        const fa = 1 - sm(t, t5, t5 + 1);
        ctx.save(); ctx.globalAlpha = fa;
        route(ctx, cam, IBN_ROUTE, ib, { color: '#B88A2E', w: 3.5, dash: [14, 7] });
        const stops = [[PLACES.tangier, 'তানজিয়ার', 0], [PLACES.cairo, 'কায়রো', 0.18], [PLACES.mecca, 'মক্কা', 0.29], [PLACES.delhi, 'দিল্লি', 0.55], [PLACES.calicut, 'কালিকট', 0.68], [PLACES.male, 'মালদ্বীপ', 0.8], [CTG, 'সাদকাওয়ান (চট্টগ্রাম)', 0.99]];
        for (const [p, l, f] of stops) {
          const a = sm(t, lerp(t4 + 0.2, P(3, 5) + 0.8, f) - 0.1, lerp(t4 + 0.2, P(3, 5) + 0.8, f) + 0.4);
          marker(ctx, cam, p[0], p[1], a, { r: 5, color: '#B88A2E', ring: '#3A2E22' });
          mapLabel(ctx, cam, p[0], p[1], l, null, a, { size: l.length > 10 ? 34 : 28, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)', dx: 12, dy: l.length > 10 ? -18 : -12 });
        }
        ctx.restore();
        infoCard(ctx, t, P(3, 5) - 0.2, t5 + 0.3, { pos: 'tr', date: '৯ জুলাই ১৩৪৬', lines: ['মরক্কোর পর্যটক ইবনে বতুতা চট্টগ্রামে — তাঁর বিবরণে নাম ‘সাদকাওয়ান’ (Sudkawan)'], tag: 'যাত্রাপথ সরলীকৃত: প্রধান বিরতিস্থল', w: 640 });
        // Ming fleets: shown only as a qualified note (fact-check HOLD)
        infoCard(ctx, t, t5 + 0.6, s.end + 0.8, { pos: 'tr', date: 'পনেরো শতকের শুরু', lines: ['মিং চীনের নৌ-দূতাবাস বাংলায় আসে; চট্টগ্রাম ছিল প্রবেশ-বন্দর'], tag: 'চেং হো নিজে চট্টগ্রামে এসেছিলেন কি না — অনিশ্চিত', w: 680 });
        mapLabel(ctx, cam, 99.5, 4.2, 'মালাক্কা প্রণালী', 'Strait of Malacca', win(t, t5 + 0.8, s.end + 1, 0.6, 0.6), { size: 30, color: COL.ink, halo: false, align: 'center', dx: 0, dy: 0 });
      }
      mapCues(ctx, cam, t, 0.8, true);
    }
    // B: harbour vignettes
    const vA = t >= t1 - 0.6 && t < t2 + 0.6, vB = t >= t3 - 0.6 && t < t4 + 0.6;
    if (vA || vB) {
      const a = vA ? win(t, t1 - 0.6, t2 + 0.6, 0.6, 0.6) : win(t, t3 - 0.6, t4 + 0.6, 0.6, 0.6);
      ctx.save(); ctx.globalAlpha = a;
      this.harbor(ctx, t, { sultan: vB ? sm(t, t3 + 0.6, t3 + 2.0) : 0, dusk: vA ? 0.25 : 0, shipX: vA ? lerp(-300, 560, smo(t, t1 - 0.6, t2 + 0.6)) : lerp(560, 860, smo(t, t3 - 0.6, t4)) });
      ctx.restore();
      if (vA) { tagPill(ctx, 'প্রতীকী চিত্রণ: বৌদ্ধ চৈত্য', 1380, 330, a * smo(t, t1 + 0.6, t1 + 1.4), { align: 'center' }); infoCard(ctx, t, t1 + 0.3, t2 + 0.2, { pos: 'tl', y: 260, date: 'ইসলাম-পূর্ব যুগ', lines: ['অঞ্চলে বৌদ্ধ বিহার ও চৈত্যের ঐতিহ্য'], w: 560 }); }
      if (vB) { tagPill(ctx, 'প্রতীকী চিত্রণ: সুলতানি স্থাপত্য', 1380, 330, a * smo(t, t3 + 1.4, t3 + 2.2), { align: 'center' }); infoCard(ctx, t, t3 + 0.3, t4 + 0.2, { pos: 'tl', y: 260, date: 'চৌদ্দ শতক', lines: ['চট্টগ্রাম বাংলার সুলতানদের অধীনে; আরব ও পারস্যের বণিকদের আনাগোনা'], w: 600 }); }
    }
    chapter(ctx, 3, t);
  }
};

/* ------------------------------------------------------------------ 4 */
const S4 = {
  draw(ctx, t) {
    const s = SC(4);
    const tPort = P(4, 3) - 0.3, tArakan = P(4, 5) - 0.3, tPir = P(4, 6) - 0.3, tMughal = P(4, 7) - 0.3, tFort = P(4, 8) - 0.4;
    const isMap = t < tPort + 0.6 || (t >= tArakan - 0.6 && t < tPir + 0.6) || (t >= tMughal - 0.6 && t < tFort + 0.6);
    if (isMap) {
      const cam = camAt([[s.start, { lon: 91.0, lat: 22.3, z: 190 }], [tPort, { lon: 91.3, lat: 22.0, z: 215 }], [tArakan, { lon: 91.6, lat: 21.6, z: 215 }], [tPir, { lon: 91.8, lat: 21.4, z: 235 }], [tMughal, { lon: 91.0, lat: 22.9, z: 260 }], [tFort, { lon: 91.3, lat: 22.7, z: 300 }]], t);
      drawMap(ctx, cam, { style: 'parch', t, borders: false, coastW: 2, hills: 1 });
      const push = Math.sin(t * 0.9) * 0.15;
      const zs = win(t, s.start, tPort + 0.6, 1, 0.6);
      zone(ctx, cam, 89.8 + push, 23.7, 2.4, 1.5, '#3F7A4A', zs * (t > P(4, 1) - 0.2 ? 1 : 0.55));
      zone(ctx, cam, 93.1 - push, 20.9, 1.3, 1.9, COL.purple, zs * (t > P(4, 2) - 0.2 ? 1 : 0.55), { rot: -0.35 });
      zone(ctx, cam, 90.2, 20.7 + push, 2.0, 1.1, '#B5392C', zs * (t > P(4, 2) + 1.2 ? 1 : 0.5), { hatch: true });
      legend(ctx, t, s.start + 1.2, tPort + 0.4, [
        { color: '#3F7A4A', label: 'বাংলার সুলতানি', t: P(4, 1) - 0.2 },
        { color: COL.purple, label: 'আরাকান রাজ্য', t: P(4, 2) - 0.2 },
        { color: '#B5392C', label: 'পর্তুগিজ সামুদ্রিক উপস্থিতি', t: P(4, 2) + 1.2 },
      ], { title: 'প্রভাববলয় (আনুমানিক, ১৬শ শতক)', y: 560, w: 520 });
      // Arakan rule
      const ar = sm(t, tArakan, tArakan + 2.0) * (1 - sm(t, tPir + 0.2, tPir + 0.8));
      zone(ctx, cam, lerp(93.1, 92.4, ar), lerp(20.9, 21.7, ar), lerp(1.3, 1.6, ar), lerp(1.9, 2.4, ar), COL.purple, ar * 0.95, { rot: -0.35 });
      infoCard(ctx, t, tArakan + 0.2, tPir + 0.5, { pos: 'tr', date: 'আনু. ১৫৮১–১৬৬৬', lines: ['চট্টগ্রাম আরাকান রাজ্যের নিয়ন্ত্রণে'], tag: 'সময়সীমা সূত্রভেদে ভিন্ন', w: 560 });
      mapLabel(ctx, cam, ...PLACES.mrauku, 'ম্রাউক-উ', 'Mrauk U · Arakan', win(t, s.start + 1, tPir + 0.6, 0.6, 0.5), { size: 32, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
      marker(ctx, cam, ...PLACES.mrauku, win(t, s.start + 1, tPir + 0.6, 0.6, 0.5), { color: COL.purple, r: 6, ring: '#3A2E22' });
      // Mughal campaign 1665–66
      if (t >= tMughal - 0.6) {
        const mp = sm(t, tMughal + 0.3, tMughal + 4.0);
        route(ctx, cam, [PLACES.dhaka, [90.75, 23.25], [91.2, 22.95], [91.45, 22.8], [91.62, 22.6], CTG], mp, { color: '#2F5D2A', w: 6, arrow: true, glow: true });
        route(ctx, cam, [[90.65, 22.85], [91.05, 22.55], [91.42, 22.42], [91.72, 22.32]], sm(t, tMughal + 1.0, tMughal + 4.2), { color: '#2F5D2A', w: 4, dash: [12, 8], arrow: true });
        marker(ctx, cam, ...PLACES.dhaka, win(t, tMughal, tFort + 0.6), { color: '#2F5D2A', r: 7, ring: '#E3D3B0' });
        mapLabel(ctx, cam, ...PLACES.dhaka, 'ঢাকা', 'Dhaka', win(t, tMughal, tFort + 0.6), { size: 32, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
        mapLabel(ctx, cam, 91.43, 22.86, 'ফেনী নদী', 'Feni River', win(t, tMughal + 1.6, tFort + 0.6), { size: 28, color: '#2E4A52', haloColor: 'rgba(233,222,195,0.85)', dx: -16, dy: -10, align: 'right' });
        zone(ctx, cam, 91.6, 22.6, 0.8, 0.6, '#4E7A3A', sm(t, tMughal + 3.6, tMughal + 5) * 0.9);
        infoCard(ctx, t, tMughal + 0.4, tFort + 0.4, { pos: 'tr', date: '২৬ জানুয়ারি ১৬৬৬', lines: ['মোগল বাহিনী চট্টগ্রামের দুর্গ দখল করে (স্থল ও নৌ-অভিযান, ১৬৬৫–৬৬)'], w: 620 });
        lowerThird(ctx, t, P(4, 7) + 3.6, tFort + 0.2, 'বুজুর্গ উমেদ খান', 'সুবাদার শায়েস্তা খানের পুত্র · অভিযানের সেনাপতি', { y: 760 });
        tagPill(ctx, 'অভিযানের দিক — সরলীকৃত', 120, 640, win(t, tMughal + 1, tMughal + 3.6), { size: 24 });
      }
      marker(ctx, cam, CTG[0], CTG[1], 1, { color: COL.terra, ring: '#3A2E22', t });
      mapLabel(ctx, cam, CTG[0], CTG[1], 'চট্টগ্রাম', null, 1, { size: 38, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
      mapCues(ctx, cam, t, 0.8, true);
    }
    // Portuguese arrival (1537)
    if (t >= tPort - 0.6 && t < tArakan + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, tPort - 0.6, tArakan + 0.6, 0.6, 0.6);
      sky(ctx, 'afternoon', 1, 620);
      hillLayer(ctx, 21, 560, 140, '#6E8C82', t * 2, { alpha: 0.9 });
      hillLayer(ctx, 23, 640, 150, '#47695A', t * 4);
      seaSide(ctx, 620, t, { c0: '#4A7F8E', c1: '#173B4F' });
      // bank with small factory/custom house
      ctx.fillStyle = '#5E6E4C'; ctx.beginPath(); ctx.moveTo(1320, 620); ctx.lineTo(W, 600); ctx.lineTo(W, 740); ctx.lineTo(1360, 690); ctx.closePath(); ctx.fill();
      colonialWarehouse(ctx, 1640, 640, 0.8, '#9A7A5A');
      woodenJetty(ctx, 1200, 1480, 690);
      carrack(ctx, lerp(-200, 860, smo(t, tPort - 0.6, P(4, 4) + 0.5)), 800, 0.78, t);
      ctx.restore();
      tagPill(ctx, 'প্রতীকী: পর্তুগিজ বাণিজ্যকুঠি ও শুল্কঘর', 1640, 420, win(t, tPort + 1, tArakan + 0.4), { align: 'center' });
      infoCard(ctx, t, tPort + 0.3, tArakan + 0.3, { pos: 'tl', y: 100, date: '১৫৩৭', lines: ['সুলতান গিয়াসউদ্দিন মাহমুদ শাহের অনুমতিতে চট্টগ্রামে পর্তুগিজ বাণিজ্যকুঠি ও শুল্কঘর'], tag: 'সংশোধিত তারিখ — ন্যারেশনে ১৫২৮', w: 620 });
    }
    // coastal raids (symbolic)
    if (t >= tPir - 0.6 && t < tMughal + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, tPir - 0.6, tMughal + 0.6, 0.6, 0.6);
      sky(ctx, 'storm', 1, 600);
      hillLayer(ctx, 31, 600, 90, '#1D2A2A', t * 6);
      seaSide(ctx, 600, t, { c0: '#22404E', c1: '#0A1620', storm: 1, foam: '#AFC3CC' });
      for (let i = 0; i < 4; i++) countryBoat(ctx, ((t - tPir) * (260 + i * 40) + i * 420) % (W + 400) - 200, 720 + i * 60, 0.9 + i * 0.15, t, { ph: i });
      ctx.restore();
      tagPill(ctx, 'প্রতীকী চিত্রণ: উপকূলে জলদস্যুতা (১৭শ শতক)', W / 2, 200, win(t, tPir + 0.6, tMughal + 0.2), { align: 'center' });
    }
    // Mughal fort / Islamabad
    if (t >= tFort - 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, tFort - 0.6, s.end + 1, 0.6, 0.6);
      sky(ctx, 'sunset', 1, 760);
      sunDisc(ctx, 1500, 520, 60, '#F5B66A', 0.8);
      hillLayer(ctx, 41, 720, 120, '#4A3A44', t * 3);
      ctx.fillStyle = '#2B2226'; ctx.fillRect(0, 760, W, H - 760);
      mughalFort(ctx, 760, 780, 1.15 + (t - tFort) * 0.01);
      ctx.restore();
      revealText(ctx, 'ইসলামাবাদ', 1340, 420, smo(t, tFort + 0.3, tFort + 1.5), { size: 120, weight: 700, font: F.serif, align: 'center', color: COL.gold2, shadow: 16 });
      tagPill(ctx, 'প্রতীকী: আন্দরকিল্লা-ঐতিহ্যের মোগল দুর্গ', 760, 180, win(t, tFort + 0.8, s.end + 1), { align: 'center' });
      txt(ctx, 'মোগল প্রশাসনে চট্টগ্রামের নাম', 1340, 500, { size: 34, align: 'center', color: COL.ivory, alpha: smo(t, tFort + 0.9, tFort + 1.8) });
    }
    chapter(ctx, 4, t);
  }
};

/* ------------------------------------------------------------------ 5 */
const RAIL_PTS = () => GEO.rails;
const S5 = {
  draw(ctx, t) {
    const s = SC(5);
    const t1 = P(5, 1) - 0.3, t2 = P(5, 2) - 0.3, t3 = P(5, 3) - 0.3, t4 = P(5, 4) - 0.3;
    // 1760 document
    if (t < t1 + 0.6) {
      ctx.save(); ctx.globalAlpha = 1 - sm(t, t1 - 0.4, t1 + 0.6);
      const g = ctx.createRadialGradient(1200, 540, 100, 1200, 540, 1100); g.addColorStop(0, '#2A2A30'); g.addColorStop(1, '#0C0F14');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      sealedDocument(ctx, 1260, 540 + (1 - smo(t, s.start, s.start + 2)) * 60, 0.95 + (t - s.start) * 0.006, sm(t, s.start + 0.2, P(5, 0) + 2.2), seg(t, P(5, 0) + 2.0, P(5, 0) + 2.6), '১৭৬০');
      ctx.restore();
      infoCard(ctx, t, P(5, 0) + 0.2, t1 + 0.3, { pos: 'tl', y: 330, date: '১৭৬০', lines: ['নবাব মীর কাসিম চট্টগ্রাম, বর্ধমান ও মেদিনীপুর ইস্ট ইন্ডিয়া কোম্পানিকে হস্তান্তর করেন'], tag: 'দলিলের চিত্র প্রতীকী', w: 640 });
    }
    // 1857 + railway: map
    const mapOn = (t >= t1 - 0.6 && t < t2 + 0.6) || (t >= t3 - 0.6 && t < t4 + 0.6);
    if (mapOn) {
      const cam = camAt([[t1 - 0.6, { lon: 90.6, lat: 23.4, z: 150 }], [t2, { lon: 90.9, lat: 23.2, z: 165 }], [t3, { lon: 92.6, lat: 24.6, z: 120 }], [t4 + 0.6, { lon: 92.9, lat: 25.0, z: 128 }]], t);
      drawMap(ctx, cam, { style: 'parch', t, coastW: 2, borderAlpha: 0.35, hills: 1 });
      if (t < t2 + 0.6) {
        const pu = (t * 1.2) % 1;
        const [x, y] = proj(cam, ...CTG);
        ctx.save(); ctx.globalAlpha = win(t, t1, t2 + 0.6);
        for (let k = 0; k < 3; k++) { const u = (pu + k / 3) % 1; ctx.beginPath(); ctx.arc(x, y, 20 + u * 140, 0, 7); ctx.strokeStyle = `rgba(178,58,46,${0.7 * (1 - u)})`; ctx.lineWidth = 4; ctx.stroke(); }
        ctx.restore();
        marker(ctx, cam, ...CTG, win(t, t1, t2 + 0.6), { color: COL.red, ring: '#3A2E22', t });
        mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম', null, win(t, t1, t2 + 0.6), { size: 38, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
        infoCard(ctx, t, t1 + 0.3, t2 + 0.3, { pos: 'tr', date: '১৮৫৭', lines: ['সিপাহি বিদ্রোহ — নভেম্বর ১৮৫৭-এ চট্টগ্রামের সিপাহিরাও বিদ্রোহ করে'], w: 600 });
      } else {
        // Assam Bengal Railway along the Natural Earth rail alignment
        const rp = sm(t, t3 + 0.2, t4 - 0.2);
        const rails = RAIL_PTS();
        ctx.save(); ctx.lineCap = 'round';
        for (const r of rails) {
          const local = clamp((rp - r.t) * 6 + 1);
          if (rp < r.t - 0.05) continue;
          ctx.beginPath(); pathLine(ctx, cam, r.pts, clamp(local));
          ctx.strokeStyle = '#3A2E22'; ctx.lineWidth = 7; ctx.stroke();
          ctx.setLineDash([8, 8]); ctx.strokeStyle = '#E9DFC6'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.restore();
        zone(ctx, cam, 91.85, 24.45, 0.5, 0.35, '#3F7A4A', sm(t, t3 + 1.6, t3 + 2.6) * 0.8);
        zone(ctx, cam, 94.6, 26.9, 1.3, 0.55, '#3F7A4A', sm(t, t3 + 2.4, t3 + 3.4) * 0.8, { rot: -0.35 });
        mapLabel(ctx, cam, 94.6, 26.9, 'আসামের চা-বাগান', 'Assam tea estates', sm(t, t3 + 2.6, t3 + 3.4), { size: 32, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)', align: 'center', dx: 0, dy: -40 });
        mapLabel(ctx, cam, 91.85, 24.45, 'সিলেট-কাছাড় অঞ্চল', null, sm(t, t3 + 1.8, t3 + 2.6), { size: 26, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)', dx: -20, dy: 6, align: 'right' });
        marker(ctx, cam, ...CTG, 1, { color: COL.gold, ring: '#3A2E22', t });
        mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম বন্দর', null, 1, { size: 34, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
        infoCard(ctx, t, t3 + 0.3, t4 + 0.4, { pos: 'tr', y: 90, date: '১৮৯৫ থেকে', lines: ['আসাম-বেঙ্গল রেলপথ: প্রথমে চট্টগ্রাম–কুমিল্লা অংশ চালু, পরে আসাম পর্যন্ত বিস্তৃত'], tag: 'রেলপথ: আধুনিক রেল-নকশার ভিত্তিতে', w: 620 });
      }
      mapCues(ctx, cam, t, 0.8, true);
    }
    // 1887: port — sail becomes steam
    if (t >= t2 - 0.6 && t < t3 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t2 - 0.6, t3 + 0.6, 0.6, 0.6);
      sky(ctx, 'afternoon', 1, 640);
      hillLayer(ctx, 51, 580, 130, '#7D9390', t * 2, { alpha: 0.9 });
      seaSide(ctx, 640, t, { c0: '#4A7486', c1: '#18384A' });
      colonialWarehouse(ctx, 1600, 650, 1.0, '#8A6A50');
      ironJetty(ctx, 1150, W, 690);
      steamCrane(ctx, 1320, 676, 0.9, Math.sin(t * 0.5) * 0.08);
      const u = sm(t, t2 + 1.2, t2 + 2.8);
      ctx.globalAlpha = (1 - u) * win(t, t2 - 0.6, t3 + 0.6, 0.6, 0.6); carrack(ctx, 700, 800, 0.62, t);
      ctx.globalAlpha = u * win(t, t2 - 0.6, t3 + 0.6, 0.6, 0.6); steamship(ctx, 700, 800, 0.85, t);
      ctx.restore();
      infoCard(ctx, t, t2 + 0.3, t3 + 0.3, { pos: 'tl', y: 90, date: '১৮৮৭ · ১৮৮৮', lines: ['১৮৮৭: চট্টগ্রাম পোর্ট কমিশনার্স আইন', '২৫ এপ্রিল ১৮৮৮: আইন কার্যকর, বন্দর কমিশনারদের কার্যক্রম শুরু'], tag: 'আধুনিক বন্দর গড়ে ওঠে ধাপে ধাপে', w: 660 });
    }
    // tea & jute by rail to the port
    if (t >= t4 - 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t4 - 0.6, s.end + 1, 0.6, 0.6);
      sky(ctx, 'day', 1, 600);
      const ox = (t - t4) * 60;
      hillLayer(ctx, 61, 520, 150, '#8AA39A', ox * 0.15, { alpha: 0.9 });
      hillLayer(ctx, 63, 620, 160, '#4E7A5C', ox * 0.35);
      teaBushes(ctx, 600, ox * 0.6, '#3E7650');
      ctx.fillStyle = '#6B6248'; ctx.fillRect(0, 740, W, H - 740);
      rails(ctx, 860, 0, W, ox * 1.2);
      train(ctx, lerp(500, 1500, smo(t, t4 - 0.6, s.end)), 860, 0.85, t, { wagons: ['চা', 'পাট', 'চা', 'পাট'] });
      ctx.restore();
      tagPill(ctx, 'প্রতীকী চিত্রণ: চা ও পাট — রেলপথে বন্দরে', W / 2, 160, win(t, t4 + 0.5, s.end + 0.6), { align: 'center' });
    }
    chapter(ctx, 5, t);
  }
};

/* ------------------------------------------------------------------ 6 */
const S6 = {
  draw(ctx, t) {
    const s = SC(6);
    const t2 = P(6, 2) - 0.3, t3 = P(6, 3) - 0.3, t4 = P(6, 4) - 0.3, t7 = P(6, 7) - 0.3, t9 = P(6, 9) - 0.3;
    // night map 18 April 1930
    if (t < t2 + 0.6) {
      const cam = camAt([[s.start, { lon: 91.83, lat: 22.36, z: 2600 }], [t2 + 0.6, { lon: 91.82, lat: 22.35, z: 3200 }]], t);
      ctx.save(); ctx.globalAlpha = 1 - sm(t, t2 - 0.4, t2 + 0.6);
      drawMap(ctx, cam, { style: 'night', t, borders: false, karnaGlow: 0 });
      cityLights(ctx, cam, 0.35, t, 300);
      mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম শহর', 'Chittagong, 1930', 0.9, { size: 36, color: '#C9D3DC' });
      mapLabel(ctx, cam, 91.85, 22.31, 'কর্ণফুলী', null, 0.8, { size: 30, color: '#9FC0D8', dx: 0, dy: 0 });
      ctx.restore();
      infoCard(ctx, t, s.start + 0.6, t2 + 0.3, { pos: 'tr', date: '১৮ এপ্রিল ১৯৩০', lines: ['রাত — চট্টগ্রাম অস্ত্রাগার অভিযান'], w: 560, accent: '#D86A5A' });
      legend(ctx, t, P(6, 1) + 2.2, t2 + 0.4, [
        { color: COL.red, label: 'পুলিশ অস্ত্রাগার', t: P(6, 1) + 3.6 },
        { color: COL.red, label: 'অক্সিলারি বাহিনীর অস্ত্রাগার', t: P(6, 1) + 4.3 },
        { color: COL.red, label: 'টেলিগ্রাফ যোগাযোগ', t: P(6, 2) - 0.2 },
        { color: COL.red, label: 'রেল যোগাযোগ', t: P(6, 2) + 0.8 },
      ], { title: 'একযোগে চার লক্ষ্য (প্রতীকী তালিকা)', y: 540, w: 560 });
      lowerThird(ctx, t, P(6, 1) + 0.2, P(6, 1) + 4.0, 'মাস্টারদা সূর্য সেন', 'বিপ্লবী নেতা · ১৮৯৪–১৯৩৪', { y: 420 });
    }
    // cut wires & rail
    if (t >= t2 - 0.6 && t < t3 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t2 - 0.6, t3 + 0.6, 0.6, 0.6);
      skyMix(ctx, 'night', 'predawn', 0.6); stars(ctx, 0.6, t);
      hillLayer(ctx, 71, 760, 120, '#1A2838', (t - t2) * 20);
      ctx.fillStyle = '#0A1118'; ctx.fillRect(0, 860, W, 220);
      telegraphPoles(ctx, 880, (t - t2) * 40, sm(t, t2 + 0.9, t2 + 1.5), '#5E6E80');
      rails(ctx, 960, 0, W, (t - t2) * 40);
      // displaced rail segment
      const d = sm(t, P(6, 2) + 1.5, P(6, 2) + 2.2);
      ctx.fillStyle = '#7C7F84'; ctx.save(); ctx.translate(1180, 950); ctx.rotate(d * 0.12); ctx.fillRect(0, 0, 260, 5); ctx.restore();
      ctx.restore();
      tagPill(ctx, 'প্রতীকী চিত্রণ: যোগাযোগ বিচ্ছিন্ন', W / 2, 200, win(t, t2 + 0.4, t3 + 0.3), { align: 'center' });
    }
    // provisional government — typographic
    if (t >= t3 - 0.6 && t < t4 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t3 - 0.6, t4 + 0.6, 0.6, 0.6);
      ctx.fillStyle = '#0E1218'; ctx.fillRect(0, 0, W, H);
      if (PAPER) { ctx.globalAlpha *= 0.18; ctx.drawImage(PAPER, 0, 0, W, H); }
      ctx.restore();
      const a = win(t, t3 - 0.2, t4 + 0.6, 0.6, 0.6);
      revealText(ctx, 'অস্থায়ী বিপ্লবী সরকার', W / 2, 470, smo(t, t3 + 0.2, t3 + 1.5), { size: 104, weight: 700, font: F.serif, align: 'center', color: COL.ivory, alpha: a });
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = COL.gold; ctx.fillRect(W / 2 - 280 * smo(t, t3 + 0.6, t3 + 1.6), 520, 560 * smo(t, t3 + 0.6, t3 + 1.6), 2); ctx.restore();
      txt(ctx, 'মাস্টারদার ঘোষণা · এপ্রিল ১৯৩০', W / 2, 590, { size: 38, align: 'center', color: COL.gold, alpha: a * smo(t, t3 + 1, t3 + 1.8) });
    }
    // Jalalabad hill — day passes
    if (t >= t4 - 0.6 && t < t7 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t4 - 0.6, t7 + 0.6, 0.6, 0.6);
      const u = seg(t, t4, t7);
      skyMix(ctx, u < 0.5 ? 'dawn' : 'day', u < 0.5 ? 'day' : 'afternoon', u < 0.5 ? u * 2 : (u - 0.5) * 2, 700);
      sunDisc(ctx, lerp(300, 1500, u), lerp(560, 200, Math.sin(u * Math.PI)), 40, '#F6D9A0', 0.7);
      hillLayer(ctx, 81, 620, 140, '#7F9A8E', t * 3, { alpha: 0.85 });
      const pk = { x: 960, h: 210, w: 300 };
      hillLayer(ctx, 83, 820, 140, '#2F4C3C', t * 5, { peak: pk });
      // restrained light flickers (no figures, no blood)
      const fl = win(t, P(6, 6) + 0.5, t7 - 0.4, 0.5, 0.5);
      for (let i = 0; i < 9; i++) {
        const ph = (t * (1.3 + hash(i) * 1.7) + hash(i * 3) * 10) % 1;
        if (ph > 0.12) continue;
        const x = 760 + hash(i * 5) * 400, y = hillY(83, 820, 140, x, t * 5, { peak: pk }) + 30 + hash(i * 7) * 60;
        ctx.globalAlpha = fl * (1 - ph / 0.12) * 0.8;
        ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = '#FFE9B0'; ctx.fill();
      }
      ctx.globalAlpha = win(t, t4 - 0.6, t7 + 0.6, 0.6, 0.6);
      ctx.fillStyle = '#1D3226'; ctx.fillRect(0, 900, W, 180);
      ctx.restore();
      txt(ctx, 'জালালাবাদ পাহাড়', 960, 420, { size: 54, weight: 700, font: F.serif, align: 'center', color: COL.ivory, alpha: win(t, t4 + 0.4, t7, 0.6, 0.5), stroke: 6 });
      infoCard(ctx, t, P(6, 5) - 0.1, t7 + 0.3, { pos: 'tr', date: '২২ এপ্রিল ১৯৩০', lines: ['জালালাবাদ পাহাড়ে ব্রিটিশ সেনাদের সঙ্গে সংঘর্ষ'], tag: 'শহীদের সংখ্যা সূত্রভেদে ভিন্ন (ন্যারেশনে ১২)', w: 600 });
    }
    // Pahartali European Club 1932
    if (t >= t7 - 0.6 && t < t9 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t7 - 0.6, t9 + 0.6, 0.6, 0.6);
      sky(ctx, 'night'); stars(ctx, 0.5, t, 80);
      ctx.fillStyle = '#0D1520'; ctx.fillRect(0, 760, W, 320);
      clubBuilding(ctx, 960, 760, 1.25, sm(t, t7 + 0.1, t7 + 3.2), '#D9CDB6');
      // the notice board: abstract lines that blur away (text not reconstructed)
      const blur = sm(t, P(6, 8) + 1.0, P(6, 8) + 2.6);
      ctx.globalAlpha *= sm(t, t7 + 2.5, t7 + 3.2);
      ctx.fillStyle = '#C9BBA0'; ctx.fillRect(1060, 610, 150, 90);
      ctx.filter = `blur(${blur * 6}px)`;
      ctx.fillStyle = '#3A2E22'; for (let k = 0; k < 4; k++) ctx.fillRect(1074, 626 + k * 18, 120 - k * 14, 6);
      ctx.filter = 'none';
      ctx.restore();
      infoCard(ctx, t, t7 + 0.3, t9 + 0.3, { pos: 'tl', y: 120, date: 'সেপ্টেম্বর ১৯৩২', lines: ['পাহাড়তলী ইউরোপীয় ক্লাবে আক্রমণ — নেতৃত্বে প্রীতিলতা ওয়াদ্দেদার'], tag: 'তারিখ সূত্রভেদে ২৩/২৪ সেপ্টেম্বর', w: 600 });
      factNote(ctx, t, P(6, 8) + 0.2, t9 + 0.3, 'আক্রমণে হতাহতের ঘটনা ঘটে; প্রীতিলতা অভিযান শেষে আত্মাহুতি দেন। ভবনের রেখাচিত্র প্রতীকী।', { y: 120, maxW: 560 });
    }
    // memorial
    if (t >= t9 - 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t9 - 0.6, s.end + 1, 0.6, 0.6);
      const g = ctx.createRadialGradient(W / 2, 600, 50, W / 2, 600, 1000); g.addColorStop(0, '#221A14'); g.addColorStop(1, '#07090C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const glow = 0.75 + 0.25 * sm(t, P(6, 10), P(6, 10) + 1.5);
      for (const [x, name, yrs, ph] of [[620, 'মাস্টারদা সূর্য সেন', '১৮৯৪ – ১৯৩৪', 0], [1300, 'প্রীতিলতা ওয়াদ্দেদার', '১৯১১ – ১৯৩২', 2]]) {
        rrect(ctx, x - 250, 300, 500, 300, 6); ctx.fillStyle = '#2A231C'; ctx.fill(); ctx.strokeStyle = 'rgba(208,164,92,0.6)'; ctx.lineWidth = 2; ctx.stroke();
        txt(ctx, name, x, 430, { size: 50, weight: 700, font: F.serif, align: 'center', color: COL.ivory });
        txt(ctx, yrs, x, 500, { size: 36, weight: 500, align: 'center', color: COL.gold });
        candle(ctx, x - 140, 780, 1.0, t, glow, ph); candle(ctx, x + 140, 780, 0.85, t, glow, ph + 1);
      }
      ctx.restore();
      infoCard(ctx, t, t9 + 0.3, s.end + 0.4, { pos: 'tr', y: 80, date: '১২ জানুয়ারি ১৯৩৪', lines: ['ব্রিটিশ সরকার সূর্য সেনকে ফাঁসি দেয়'], w: 520 });
      factNote(ctx, t, P(6, 10), s.end + 0.6, 'প্রতিকৃতির বদলে নামফলক — কোনো কল্পিত মুখাবয়ব ব্যবহার করা হয়নি।', { label: 'নির্মাতার নোট', x: 110, y: 80, maxW: 520 });
    }
    chapter(ctx, 6, t);
  }
};

/* ------------------------------------------------------------------ 7 */
const S7 = {
  draw(ctx, t) {
    const s = SC(7);
    const t2 = P(7, 2) - 0.3, t3 = P(7, 3) - 0.3;
    if (t < t2 + 0.6) {
      const cam = camAt([[s.start, { lon: 91.6, lat: 22.6, z: 170 }], [t2, { lon: 92.0, lat: 22.4, z: 230 }]], t);
      ctx.save(); ctx.globalAlpha = 1 - sm(t, t2 - 0.4, t2 + 0.6);
      drawMap(ctx, cam, { style: 'modern', t, hills: 1, borderAlpha: 0.5 });
      // broad Burma front band (soft, not a battle line)
      const fa = sm(t, P(7, 0) + 0.6, P(7, 0) + 2.2);
      for (let k = 0; k <= 12; k++) { const u = k / 12; zone(ctx, cam, lerp(94.0, 92.8, u), lerp(25.0, 20.0, u), 0.55, 0.75, '#C0503A', fa * 0.32); }
      mapLabel(ctx, cam, 94.2, 22.0, 'বার্মা ফ্রন্ট', 'Burma front 1942–45', fa, { size: 40, color: '#F2C9BC', dx: 10, dy: 0 });
      marker(ctx, cam, ...CTG, sm(t, P(7, 0) + 2, P(7, 0) + 3), { t, color: COL.gold });
      mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম — মিত্রবাহিনীর ঘাঁটি ও সরবরাহকেন্দ্র', null, sm(t, P(7, 0) + 2.4, P(7, 0) + 3.4), { size: 32, dx: -26, dy: -24, align: 'right' });
      // aircraft passing (shadows on the map)
      for (let i = 0; i < 3; i++) {
        const u = seg(t, P(7, 0) + 1 + i * 1.6, P(7, 0) + 6 + i * 1.6);
        if (u <= 0 || u >= 1) continue;
        const x = lerp(W + 200, -200, u), y = lerp(200 + i * 120, 700 + i * 60, u);
        aircraft(ctx, x + 60, y + 50, 0.9, Math.PI + 0.45, 'rgba(0,0,0,0.25)');
        aircraft(ctx, x, y, 0.9, Math.PI + 0.45);
      }
      mapCues(ctx, cam, t, 0.8);
      ctx.restore();
      infoCard(ctx, t, P(7, 1) - 0.6, t2 + 0.3, { pos: 'tl', y: 300, date: '১৯৩৯–১৯৪৫', lines: ['দ্বিতীয় বিশ্বযুদ্ধ — বার্মা অভিযানের কাছে চট্টগ্রাম'], w: 560 });
    }
    if (t >= t2 - 0.6 && t < t3 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t2 - 0.6, t3 + 0.6, 0.8, 0.8);
      sky(ctx, 'afternoon', 1, 520);
      cemetery(ctx, t, lerp(-120, 0, smo(t, t2 - 0.6, t3)));
      ctx.restore();
      tagPill(ctx, 'চট্টগ্রাম যুদ্ধ সমাধিক্ষেত্র (কমনওয়েলথ) — প্রতীকী চিত্রণ', W / 2, 150, win(t, t2 + 0.6, t3 + 0.2), { align: 'center', size: 26 });
    }
    if (t >= t3 - 0.6) {
      const cam = camAt([[t3 - 0.6, { lon: 90.3, lat: 23.7, z: 140 }], [s.end, { lon: 90.4, lat: 23.6, z: 150 }]], t);
      ctx.save(); ctx.globalAlpha = win(t, t3 - 0.6, s.end + 1, 0.6, 0.6);
      drawMap(ctx, cam, { style: 'parch', t, borderAlpha: 0.4, coastW: 2 });
      const bp = sm(t, t3 + 0.3, t3 + 3.4);
      ctx.beginPath(); pathLine(ctx, cam, bdOutline(), bp);
      ctx.strokeStyle = '#2A1E14'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); pathRings(ctx, cam, [bdOutline()]); ctx.fillStyle = `rgba(155,73,59,${0.18 * sm(t, t3 + 3, t3 + 4)})`; ctx.fill();
      marker(ctx, cam, ...CTG, sm(t, t3 + 3.2, t3 + 4), { color: COL.terra, ring: '#3A2E22', t });
      mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম — প্রধান সমুদ্রবন্দর', null, sm(t, t3 + 3.6, t3 + 4.4), { size: 32, color: COL.ink, haloColor: 'rgba(233,222,195,0.85)' });
      mapLabel(ctx, cam, 90.2, 24.1, 'পূর্ব বাংলা', 'East Bengal, 1947', sm(t, t3 + 2.6, t3 + 3.6), { size: 44, color: '#3A2A1C', haloColor: 'rgba(233,222,195,0.85)', align: 'center', dx: 0, dy: 0 });
      mapLabel(ctx, cam, 86.3, 23.4, 'ভারত', 'India', sm(t, t3 + 2.6, t3 + 3.6), { size: 34, color: '#5A4A38', halo: false, align: 'center', dx: 0, dy: 0 });
      mapCues(ctx, cam, t, 0.8, true);
      ctx.restore();
      infoCard(ctx, t, t3 + 0.3, s.end + 0.4, { pos: 'tr', date: '১৯৪৭ — দেশভাগ', lines: ['পূর্ব বাংলা পাকিস্তানের অংশ; ১৯৫৫ থেকে নাম ‘পূর্ব পাকিস্তান’'], tag: 'সীমারেখা আধুনিক সীমানা-ভিত্তিক, আনুমানিক', w: 600 });
    }
    chapter(ctx, 7, t);
  }
};

/* ------------------------------------------------------------------ 8 */
const S8 = {
  draw(ctx, t) {
    const s = SC(8);
    const t1 = P(8, 1) - 0.3, t2 = P(8, 2) - 0.3, t4 = P(8, 4) - 0.3, t5 = P(8, 5) - 0.3;
    // 1971 title
    if (t < t1 + 0.6) {
      ctx.save(); ctx.globalAlpha = 1 - sm(t, t1 - 0.2, t1 + 0.6);
      ctx.fillStyle = '#0A0F15'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      revealText(ctx, '১৯৭১', W / 2, 610, smo(t, P(8, 0) - 0.3, P(8, 0) + 0.9), { size: 260, weight: 700, font: F.serif, align: 'center', color: COL.ivory, alpha: 1 - sm(t, t1 - 0.2, t1 + 0.6) });
    }
    // Kalurghat: map then transmitter
    if (t >= t1 - 0.6 && t < t4 + 0.6) {
      const mapPhase = t < t1 + 2.4 || t >= t2 - 0.4;
      const keys = [[t1, { lon: 91.87, lat: 22.38, z: 2600 }], [t2 + 0.2, { lon: 91.87, lat: 22.39, z: 2600 }], [P(8, 3), { lon: 90.4, lat: 23.6, z: 140 }], [t4, { lon: 70, lat: 20, z: 14 }]];
      const cam = camAt(keys, t);
      if (mapPhase) {
        ctx.save(); ctx.globalAlpha = win(t, t1 - 0.6, t4 + 0.6, 0.6, 0.6);
        drawMap(ctx, cam, { style: 'night', t, highlight: ['BGD'], hlAlpha: 0.6 });
        cityLights(ctx, cam, 0.25, t, 200);
        marker(ctx, cam, ...KALURGHAT, 1, { color: COL.gold, t });
        mapLabel(ctx, cam, ...KALURGHAT, 'কালুরঘাট', 'Kalurghat', sm(t, t1, t1 + 0.8) * (1 - sm(t, P(8, 3) - 1, P(8, 3))), { size: 40 });
        // broadcast rings
        const [kx, ky] = proj(cam, ...KALURGHAT);
        const ra = sm(t, t2 - 0.2, t2 + 0.6);
        for (let k = 0; k < 6; k++) {
          const u = ((((t - t2) * 0.45 + k / 6) % 1) + 1) % 1;
          if (t < t2 - 0.2) break;
          ctx.beginPath(); ctx.arc(kx, ky, 30 + u * 1300, 0, 7); ctx.strokeStyle = `rgba(208,164,92,${0.55 * ra * (1 - u)})`; ctx.lineWidth = 3; ctx.stroke();
        }
        mapCues(ctx, cam, t, 0.7);
        ctx.restore();
      } else {
        const a = win(t, t1 + 1.8, t2 + 0.2, 0.6, 0.6);
        ctx.save(); ctx.globalAlpha = a;
        sky(ctx, 'dusk', 1, 800);
        hillLayer(ctx, 91, 760, 100, '#1E2230', t * 3);
        ctx.fillStyle = '#121620'; ctx.fillRect(0, 800, W, 280);
        radioMast(ctx, 1100, 820, 1.0, 1, '#0E121A');
        for (let k = 0; k < 4; k++) { const u = ((t * 0.6) + k / 4) % 1; ctx.beginPath(); ctx.arc(1100, 294, 30 + u * 500, -Math.PI * 0.9, -Math.PI * 0.1); ctx.strokeStyle = `rgba(232,194,126,${0.5 * (1 - u)})`; ctx.lineWidth = 3; ctx.stroke(); }
        ctx.restore();
        tagPill(ctx, 'প্রতীকী চিত্রণ: বেতার ট্রান্সমিটার', 1100, 150, a, { align: 'center' });
      }
      infoCard(ctx, t, t1 + 0.3, t2 + 0.2, { pos: 'tl', y: 260, date: '২৬ মার্চ ১৯৭১', lines: ['কালুরঘাট — স্বাধীন বাংলা বেতার কেন্দ্রের সম্প্রচার শুরু'], w: 560 });
      infoCard(ctx, t, t2 + 0.3, t4 + 0.2, { pos: 'tl', y: 260, date: '২৭ মার্চ ১৯৭১', lines: ['কালুরঘাট থেকে মেজর জিয়াউর রহমানের কণ্ঠে স্বাধীনতার ঘোষণা সম্প্রচারিত হয়'], w: 600 });
      factNote(ctx, t, t2 + 1.0, t4 + 0.2, '২৬ মার্চ এম এ হান্নান বঙ্গবন্ধু শেখ মুজিবুর রহমানের স্বাধীনতার ঘোষণা পাঠ করেন। ২৬–২৭ মার্চের সম্প্রচারগুলোর ক্রম ও ভাষ্য সূত্রভেদে ভিন্নভাবে বর্ণিত।', { maxW: 560, y: 260 });
    }
    // Operation Jackpot — explanatory, no tactics
    if (t >= t4 - 0.6 && t < t5 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t4 - 0.6, t5 + 0.6, 0.6, 0.6);
      sky(ctx, ['#0B1626', '#1F3550', '#3C5674'], 1, 520); stars(ctx, 0.5, t, 80, 400);
      sunDisc(ctx, 1500, 190, 34, '#E8E4D4', 0.8);
      hillLayer(ctx, 95, 500, 60, '#16212C', 0);
      const wl = 520;
      const g = ctx.createLinearGradient(0, wl, 0, H); g.addColorStop(0, '#1C4560'); g.addColorStop(1, '#06121C');
      ctx.fillStyle = g; ctx.fillRect(0, wl, W, H - wl);
      ctx.strokeStyle = 'rgba(160,200,220,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 0; x <= W; x += 10) { const y = wl + Math.sin(x * 0.02 + t * 1.5) * 3; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
      // abstract bubble rows (symbolic of the divers)
      const bu = win(t, t4 + 0.2, P(8, 4) + 2.8, 0.5, 0.5);
      for (let i = 0; i < 40; i++) {
        const y = 780 + (i % 4) * 30 - ((t * 40 + i * 13) % 60);
        const x = 200 + (i * 37 % 1400) + (t - t4) * 120 % 200;
        ctx.globalAlpha = bu * 0.7; ctx.beginPath(); ctx.arc(x, y, 3 + (i % 3), 0, 7); ctx.strokeStyle = '#BFE4F4'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.globalAlpha = win(t, t4 - 0.6, t5 + 0.6, 0.6, 0.6);
      const tBang = P(8, 4) + 3.0;
      const flash = Math.max(0, 1 - Math.abs(t - tBang) * 3);
      for (const [x, sc, ph] of [[420, 0.55, 0], [1000, 0.6, 1], [1540, 0.5, 2]]) {
        const sink = sm(t, tBang + 0.2 + ph * 0.3, t5 + 0.4);
        ctx.save(); ctx.translate(x, wl + sink * 140); ctx.rotate(sink * (ph % 2 ? -0.22 : 0.18));
        steamship(ctx, 0, 0, sc, t, { silhouette: true, smoke: false });
        ctx.restore();
        if (flash > 0) { const rg = ctx.createRadialGradient(x, wl, 0, x, wl, 300); rg.addColorStop(0, `rgba(255,220,160,${0.6 * flash})`); rg.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = rg; ctx.fillRect(x - 300, wl - 300, 600, 600); }
      }
      // water above the ships (cover hull bottoms when sinking)
      ctx.globalAlpha = 0.5 * win(t, t4 - 0.6, t5 + 0.6, 0.6, 0.6); ctx.fillStyle = '#123247'; ctx.fillRect(0, wl + 14, W, H - wl);
      ctx.restore();
      infoCard(ctx, t, t4 + 0.3, t5 + 0.3, { pos: 'tr', date: '১৫–১৬ আগস্ট ১৯৭১', lines: ['অপারেশন জ্যাকপট — একাধিক বন্দরে একযোগে নৌ-কমান্ডো অভিযান'], tag: 'চট্টগ্রামের তারিখ সূত্রভেদে ১৫/১৬ আগস্ট', w: 600 });
      tagPill(ctx, 'ব্যাখ্যামূলক চিত্রণ', 120, 300, win(t, t4 + 0.5, t5), {});
    }
    // victory — dawn on the Karnaphuli bank
    if (t >= t5 - 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t5 - 0.6, s.end + 1, 0.6, 0.6);
      skyMix(ctx, 'predawn', 'dawn', seg(t, t5 - 0.6, s.end), 700);
      sunDisc(ctx, 1500, lerp(720, 600, seg(t, t5, s.end)), 50, '#F6C07A', 0.8);
      hillLayer(ctx, 101, 640, 120, '#33404A', t * 2);
      hillLayer(ctx, 103, 760, 150, '#1E2A26', t * 4, { peak: { x: 640, h: 150, w: 240 } });
      seaSide(ctx, 800, t, { c0: '#3B5A6E', c1: '#13283A', glow: { x: 1500, c: '#F0A86A' } });
      const hy = hillY(103, 760, 150, 640, t * 4, { peak: { x: 640, h: 150, w: 240 } });
      flag1971(ctx, 648, hy - 380, 360, t, 1, sm(t, t5 + 0.2, t5 + 2.6));
      ctx.restore();
      infoCard(ctx, t, t5 + 0.6, s.end + 0.4, { pos: 'tr', date: '১৬ ডিসেম্বর ১৯৭১', lines: ['বিজয় — স্বাধীন বাংলাদেশ'], tag: '১৯৭১ সালের মানচিত্রখচিত পতাকা', tagColor: COL.gold, w: 520 });
    }
    chapter(ctx, 8, t);
  }
};

/* ------------------------------------------------------------------ 9 */
const TUNNEL = [[91.806, 22.247], [91.838, 22.232]];
const S9 = {
  draw(ctx, t) {
    const s = SC(9);
    const t1 = P(9, 1) - 0.3, t2 = P(9, 2) - 0.3, tc = P(9, 2) + 3.2, t4 = P(9, 4) - 0.3, t5 = P(9, 5) - 0.3, t6 = P(9, 6) - 0.3, t7 = P(9, 6) + 1.9;
    // modern map
    const mapOn = t < t1 + 0.6 || (t >= t2 - 0.6 && t < tc + 0.6);
    if (mapOn) {
      const cam = camAt([[s.start, { lon: 91.85, lat: 22.36, z: 1700 }], [t1, { lon: 91.83, lat: 22.33, z: 2100 }], [t2, { lon: 91.82, lat: 22.27, z: 3200 }], [tc, { lon: 91.822, lat: 22.245, z: 5200 }]], t);
      drawMap(ctx, cam, { style: 'day', t, borders: false });
      if (t < t1 + 0.6) {
        marker(ctx, cam, ...CTG, 1, { t });
        mapLabel(ctx, cam, ...CTG, 'চট্টগ্রাম', 'Chattogram', 1, { size: 46 });
        tagPill(ctx, '‘বাণিজ্যিক রাজধানী’ — প্রচলিত অভিধা, আইনগত উপাধি নয়', W / 2, 190, win(t, P(9, 0) + 0.8, t1 + 0.4), { align: 'center', size: 26 });
      } else {
        const [ax, ay] = proj(cam, ...TUNNEL[0]), [bx, by] = proj(cam, ...TUNNEL[1]);
        const tp = sm(t, t2 + 0.6, t2 + 2.2);
        ctx.save(); ctx.setLineDash([16, 10]); ctx.strokeStyle = COL.gold; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, tp), lerp(ay, by, tp)); ctx.stroke(); ctx.restore();
        mapLabel(ctx, cam, ...TUNNEL[0], 'পতেঙ্গা', 'Patenga', sm(t, t2 + 0.4, t2 + 1), { size: 38, dx: -24, dy: -20, align: 'right' });
        mapLabel(ctx, cam, ...TUNNEL[1], 'আনোয়ারা', 'Anwara', sm(t, t2 + 1.6, t2 + 2.2), { size: 38, dx: 24, dy: 40 });
        mapLabel(ctx, cam, 91.835, 22.262, 'কর্ণফুলী', null, sm(t, t2, t2 + 0.8), { size: 34, color: '#D8F0FA', dx: 0, dy: 0 });
        tagPill(ctx, 'টানেলের অবস্থান আনুমানিক', 120, 1080 - 240, sm(t, t2 + 1, t2 + 2), { size: 22 });
      }
      mapCues(ctx, cam, t, 0.8);
    }
    infoCard(ctx, t, t2 + 0.4, P(9, 4) - 0.3, { pos: 'tr', date: '২৮ অক্টোবর ২০২৩', lines: ['কর্ণফুলী টানেল উদ্বোধন — নদীর তলদেশে সড়ক টানেল', 'মূল টানেলের দৈর্ঘ্য ৩.৩২ কিমি'], tag: 'দৈর্ঘ্য: সংযোগ সড়ক বাদে মূল টানেল', w: 600 });
    // container port
    if (t >= t1 - 0.6 && t < t2 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t1 - 0.6, t2 + 0.6, 0.6, 0.6);
      sky(ctx, 'day', 1, 620);
      hillLayer(ctx, 111, 560, 90, '#8FA7A9', t * 4, { alpha: 0.8 });
      seaSide(ctx, 620, t, { c0: '#3C7A96', c1: '#15405A' });
      ctx.fillStyle = '#7A7D80'; ctx.fillRect(0, 610, 760, 120); ctx.fillStyle = '#5D6064'; ctx.fillRect(0, 724, 760, 14);
      containerStack(ctx, 40, 640, 9, 3, sm(t, t1, t1 + 3.4));
      stsCrane(ctx, 300, 640, 0.8, '#C0442F', 1); stsCrane(ctx, 600, 640, 0.8, '#D0A45C', 1);
      containerShip(ctx, lerp(W + 500, 1300, smo(t, t1 - 0.6, t2 + 0.6)), 790, 0.85, t, { rows: 5 });
      ctx.restore();
    }
    // tunnel cutaway
    if (t >= tc - 0.6 && t < t4 + 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, tc - 0.6, t4 + 0.6, 0.6, 0.6);
      tunnelCutaway(ctx, t, sm(t, tc - 0.4, tc + 1.6));
      ctx.restore();
      txt(ctx, 'পতেঙ্গা', 190, 260, { size: 40, weight: 700, color: '#173040', alpha: win(t, tc, t4 + 0.6) });
      txt(ctx, 'আনোয়ারা', W - 190, 260, { size: 40, weight: 700, color: '#173040', align: 'right', alpha: win(t, tc, t4 + 0.6) });
      tagPill(ctx, 'ব্যাখ্যামূলক কাটঅ্যাওয়ে — মাপ অনুপাতে নয়', W / 2, 150, win(t, tc + 0.4, t4 + 0.4), { align: 'center' });
    }
    // culture montage
    const panel = (a0, a1, fn) => { if (t >= a0 - 0.5 && t < a1 + 0.5) { ctx.save(); ctx.globalAlpha = win(t, a0 - 0.5, a1 + 0.5, 0.5, 0.5); fn(); ctx.restore(); } };
    panel(t4, t5, () => {
      const g = ctx.createRadialGradient(W / 2, 700, 50, W / 2, 700, 1100); g.addColorStop(0, '#5A3A24'); g.addColorStop(1, '#1A120C'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      mezbanPot(ctx, W / 2, 780, 1.25, t);
      tagPill(ctx, 'মেজবান', W / 2, 180, 1, { align: 'center', size: 34 });
    });
    panel(t5, t6, () => {
      sky(ctx, 'afternoon', 1, H);
      ctx.fillStyle = '#B49A6A'; ctx.beginPath(); ctx.ellipse(W / 2, 880, 760, 160, 0, 0, 7); ctx.fill();
      // spectators: three rows of seated/standing figures behind the ring (back half only)
      for (let row = 0; row < 3; row++) {
        const n = 70 - row * 8;
        for (let i = 0; i < n; i++) {
          const an = Math.PI + (i + 0.5) / n * Math.PI;
          const rx = 820 + row * 70, ry = 190 + row * 40;
          const x = W / 2 + Math.cos(an) * rx + (hash(i * 3 + row) - 0.5) * 10, y = 840 + Math.sin(an) * ry - row * 26;
          const sc = 1 + row * 0.12, c = mixHex('#2B2A33', '#6A5248', hash(i * 7 + row * 13));
          ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y + 22 * sc, 16 * sc, 22 * sc, 0, Math.PI, 0); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y - 6 * sc, 10 * sc, 0, 7); ctx.fillStyle = '#2A1E18'; ctx.fill();
        }
      }
      wrestlers(ctx, W / 2, 880, 1.25, t);
      tagPill(ctx, 'জব্বারের বলী খেলা · লালদীঘি ময়দান', W / 2, 180, 1, { align: 'center', size: 32 });
    });
    infoCard(ctx, t, t5 + 0.2, t6, { pos: 'tr', y: 240, date: '১৯০৯ থেকে', lines: ['প্রতি বছর বৈশাখে লালদীঘি ময়দানে'], tag: 'প্রচলিত তথ্য', w: 460 });
    panel(t6, t7, () => {
      ctx.fillStyle = '#10202C'; ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 8) { const y = 540 + Math.sin(x * 0.01 + t * 2 + k) * (30 + k * 10) * Math.sin(x / W * Math.PI); if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.strokeStyle = rgba(COL.gold, 0.12 + k * 0.04); ctx.lineWidth = 2; ctx.stroke(); }
      revealText(ctx, 'চাটগাঁইয়া', W / 2, 470, smo(t, t6, t6 + 0.9), { size: 120, weight: 700, font: F.serif, align: 'center', color: COL.ivory });
      txt(ctx, 'চট্টগ্রামের নিজস্ব ভাষার টান', W / 2, 560, { size: 38, align: 'center', color: COL.gold });
    });
    panel(t7, s.end + 0.6, () => {
      sky(ctx, 'sunset', 1, 640);
      sunDisc(ctx, 960, lerp(520, 600, seg(t, t7, s.end)), 56, '#F7B46A', 1);
      seaSide(ctx, 640, t, { c0: '#5A4A5E', c1: '#1A1A2A', glow: { x: 960, c: '#F2A15C' }, foam: '#F4D2B0' });
      ctx.fillStyle = '#2A2224'; ctx.beginPath(); ctx.moveTo(0, 900); ctx.quadraticCurveTo(600, 840, W, 930); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      tagPill(ctx, 'পতেঙ্গা সৈকত · সূর্যাস্ত', W / 2, 180, 1, { align: 'center', size: 32 });
    });
    chapter(ctx, 9, t);
  }
};

/* ------------------------------------------------------------------ 10 */
const S10 = {
  draw(ctx, t) {
    const s = SC(10);
    const t3 = P(10, 3) - 0.3, t5 = P(10, 5) - 0.3, tT = P(10, 6) - 0.2;
    if (t < t5 + 0.6) {
      const cam = camAt([[s.start, { lon: 91.84, lat: 22.34, z: 1400 }], [t3, { lon: 91.9, lat: 22.4, z: 700 }], [t5 + 0.6, { lon: 91.6, lat: 22.2, z: 330 }]], t);
      ctx.save(); ctx.globalAlpha = 1 - sm(t, t5 - 0.4, t5 + 0.6);
      drawMap(ctx, cam, { style: 'dusk', t, borders: false, hills: 1, karnaGlow: sm(t, t3, t3 + 2) });
      cityLights(ctx, cam, 0.9, t);
      // old parchment map returns and aligns with the modern map
      const pa = win(t, t3, t5 + 0.4, 1.2, 1.0) * 0.6;
      if (pa > 0) {
        const wx = lerp(0, W, sm(t, t3, t3 + 3));
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, wx, H); ctx.clip(); ctx.globalAlpha = pa;
        drawMap(ctx, cam, { style: 'parch', borders: false, hills: 1, t, grat: false });
        ctx.restore();
        ctx.fillStyle = rgba(COL.gold, 0.8 * pa); ctx.fillRect(wx - 1, 0, 2, H);
      }
      marker(ctx, cam, ...CTG, 1, { t });
      // former names float up and dissolve
      const names = ['চাটিগাঁ', 'পোর্তো গ্রান্দে', 'ইসলামাবাদ', 'চিটাগং'];
      const [cx, cy] = proj(cam, ...CTG);
      names.forEach((n, i) => {
        const a0 = P(10, 0) + i * 0.7;
        const u = seg(t, a0, a0 + 3.2);
        if (u <= 0 || u >= 1) return;
        txt(ctx, n, cx + (i - 1.5) * 220, cy - 80 - u * 200, { size: 52, weight: 600, font: F.serif, align: 'center', color: COL.ivory, alpha: Math.sin(u * Math.PI) * 0.9, stroke: 5 });
      });
      ctx.restore();
      // ships of the ages
      const sa = win(t, P(10, 2) - 0.2, t3 + 1.6, 0.6, 0.8);
      if (sa > 0) {
        ctx.save(); ctx.globalAlpha = sa;
        const fns = [(x) => arabDhow(ctx, x, 800, 0.32, t, { silhouette: true }), (x) => carrack(ctx, x, 800, 0.25, t, { silhouette: true }), (x) => steamship(ctx, x, 800, 0.3, t, { silhouette: true, smoke: false }), (x) => containerShip(ctx, x, 800, 0.2, t)];
        fns.forEach((f, i) => { ctx.save(); ctx.globalAlpha = sa * sm(t, P(10, 2) + i * 0.35, P(10, 2) + i * 0.35 + 0.5); f(460 + i * 340); ctx.restore(); });
        ctx.restore();
      }
    }
    if (t >= t5 - 0.6) {
      ctx.save(); ctx.globalAlpha = win(t, t5 - 0.6, s.end + 2, 0.6, 0.1);
      const u = seg(t, t5, s.end);
      skyMix(ctx, 'sunset', 'dusk', u, 660);
      sunDisc(ctx, 820, lerp(560, 690, u), 58, '#F6B06A', 1 - u * 0.5);
      hillLayer(ctx, 121, 640, 60, '#3A2A36', t * 2, { alpha: 0.8 });
      ctx.save(); ctx.beginPath(); ctx.rect(1250, 0, W - 1250, H); ctx.clip();
      hillLayer(ctx, 123, 700, 260, '#20171F', t * 3, { peak: { x: 1700, h: 140, w: 300 } }); ctx.restore();
      seaSide(ctx, 660, t, { c0: '#4E3E54', c1: '#14121E', glow: { x: 820, c: '#F2A15C' }, foam: '#F4D2B0' });
      ctx.restore();
      const ta = smo(t, tT, tT + 1.6) * (1 - sm(t, s.end - 1.4, s.end - 0.2));
      if (ta > 0) {
        ctx.save(); ctx.fillStyle = `rgba(8,10,16,${0.35 * ta})`; ctx.fillRect(0, 0, W, H); ctx.restore();
        revealText(ctx, 'চট্টগ্রাম', W / 2, 430, smo(t, tT, tT + 1.4), { size: 150, weight: 700, font: F.serif, align: 'center', color: COL.ivory, alpha: ta });
        ctx.save(); ctx.globalAlpha = ta; ctx.fillStyle = COL.gold; const lw = 600 * smo(t, tT + 0.3, tT + 1.5); ctx.fillRect(W / 2 - lw / 2, 470, lw, 2); ctx.restore();
        revealText(ctx, 'বাংলার প্রবেশদ্বার', W / 2, 560, smo(t, tT + 0.7, tT + 2.0), { size: 64, weight: 500, font: F.serif, align: 'center', color: COL.gold2, alpha: ta });
      }
      // fade to black at the very end of the scene
      const fb = sm(t, s.end - 1.0, s.end);
      if (fb > 0) { ctx.fillStyle = `rgba(0,0,0,${fb})`; ctx.fillRect(0, 0, W, H); }
    }
    chapter(ctx, 10, t, 3.4);
  }
};

/* ------------------------------------------------------------------ credits */
const CREDIT_PAGES = [
  { title: 'চট্টগ্রাম', sub: 'সাগর, পাহাড় ও নদীর ইতিহাস', lines: ['একটি 2D/2.5D মানচিত্রভিত্তিক ঐতিহাসিক ডকুমেন্টারি', '', 'স্ক্রিপ্ট ও পরিকল্পনা — Story Teller', 'ন্যারেশন — সরবরাহকৃত বাংলা ভয়েসওভার'] },
  { title: 'নির্মাণ', lines: ['মানচিত্র, 2D চিত্রণ, মোশন গ্রাফিক্স, সংগীত ও সাউন্ড ডিজাইন —', 'কোডভিত্তিক মূল নির্মাণ (Claude Code-সহায়িত)', '', 'মানচিত্র-উপাত্ত — Natural Earth 1:10m (পাবলিক ডোমেইন)', 'ফন্ট — Noto Serif Bengali, Hind Siliguri, Inter (SIL Open Font License)', 'সংগীত ও শব্দ — মূল সংশ্লেষিত (কোনো স্টক উপাদান নয়)'] },
  { title: 'তথ্যসূত্র', small: true, lines: ['বাংলাপিডিয়া — Chittagong Port; Ibn Battuta; Kalpana Datta; Laldighi', 'R. M. Eaton, The Rise of Islam and the Bengal Frontier, 1204–1760 (UC Press)', 'Portuguese Settlements in Eastern Bengal — Chittagong, 1537', 'Chittagong Port Authority — History and Development of Chittagong Port', 'Government of India — Dictionary of Martyrs, Vol. 4', 'Indian Navy — The Naval Journey of India, Book 2', 'Muktijuddho.org — কালুরঘাট সম্প্রচারের বিবরণ · The Daily Star', 'BSS / Bangladesh Bridge Authority — কর্ণফুলী টানেল · SMEC', 'Wikipedia — History of Chittagong; Chittagong armoury raid; Karnaphuli Tunnel'] },
  { title: 'স্বচ্ছতা-নোট', lines: ['সব চিত্রণ প্রতীকী বা পুনর্নির্মিত — কোনোটিই আর্কাইভ আলোকচিত্র নয়।', 'বিতর্কিত বা সূত্রভেদে ভিন্ন তথ্য পর্দায় চিহ্নিত করা হয়েছে।', 'ন্যারেশনের ১৫২৮ সাল পর্দায় সংশোধিত (১৫৩৭)।', 'মানচিত্রের সীমানা ও পথ সরলীকৃত ও আনুমানিক।'] },
];
const CREDITS = {
  draw(ctx, t) {
    const t0 = TL.credits_start, dur = TL.duration - t0;
    ctx.fillStyle = '#0A0F15'; ctx.fillRect(0, 0, W, H);
    const n = CREDIT_PAGES.length, pd = (dur - 1.2) / n;
    CREDIT_PAGES.forEach((pg, i) => {
      const a0 = t0 + 0.6 + i * pd, a1 = a0 + pd;
      const a = win(t, a0, a1, 0.7, 0.7);
      if (a <= 0) return;
      let y = pg.sub ? 380 : 300;
      txt(ctx, pg.title, W / 2, y, { size: pg.sub ? 110 : 64, weight: 700, font: F.serif, align: 'center', color: pg.sub ? COL.ivory : COL.gold, alpha: a });
      if (pg.sub) { y += 90; txt(ctx, pg.sub, W / 2, y, { size: 50, font: F.serif, align: 'center', color: COL.gold, alpha: a }); }
      y += pg.sub ? 110 : 100;
      for (const l of pg.lines) { txt(ctx, l, W / 2, y, { size: pg.small ? 30 : 36, align: 'center', color: '#D9D0BF', alpha: a }); y += pg.small ? 50 : 60; }
    });
  }
};
const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10];
