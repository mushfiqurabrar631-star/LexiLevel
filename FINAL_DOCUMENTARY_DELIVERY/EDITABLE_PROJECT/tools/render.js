// Frame renderer: drives src/film.html in headless Chromium (2D canvas only)
// and pipes frames to FFmpeg.
//   node tools/render.js --start 0 --end 10 --out seg.mp4        (video segment)
//   node tools/render.js --stills 12.5,40,88 --outdir qc/        (PNG stills)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav', '.json': 'application/json' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--disable-gpu', '--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/src/film.html`);
  await page.evaluate(() => window.READY);
  const fps = await page.evaluate(() => TL.fps);
  const dur = await page.evaluate(() => TL.duration);

  if (args.stills) {
    fs.mkdirSync(args.outdir, { recursive: true });
    for (const s of args.stills.split(',')) {
      const t = parseFloat(s);
      await page.evaluate(t => renderFrame(t), t);
      await page.screenshot({ path: path.join(args.outdir, `t${t.toFixed(2).padStart(7, '0')}.png`) });
    }
  } else {
    const f0 = Math.round(parseFloat(args.start || 0) * fps);
    const f1 = Math.min(Math.round(parseFloat(args.end || dur) * fps), Math.round(dur * fps));
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(args.crf || 12), '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', args.out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      await page.evaluate(t => renderFrame(t), f / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 250 === 0) console.log(`[${args.out}] frame ${f}/${f1} ${((f - f0) / ((Date.now() - t0) / 1000 + 1e-3)).toFixed(1)} fps`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  if (errors.length) { console.error('PAGE ERRORS:\n' + [...new Set(errors)].join('\n')); process.exitCode = 2; }
  await browser.close(); srv.close();
})();
