"""Align the 10 narration paragraphs of the script to the supplied voiceover.

No reliable Bengali speech recogniser is available offline, so alignment uses the
voiceover's own pause structure: the audio is split into speech "islands" at
pauses, the script is split into phrases at punctuation, and a monotonic
dynamic-programming alignment matches phrase groups to island groups by
expected duration (characters x speaking rate) and by pause strength.

usage: python3 align.py VO.wav script.md out.json
"""
import sys, re, json, subprocess
import numpy as np

wav, script, out = sys.argv[1:4]
SR = 16000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
TOTAL = len(x) / SR
hop, win = 160, 480
n = (len(x) - win) // hop
frames = np.lib.stride_tricks.sliding_window_view(x, win)[::hop][:n]
db = 20 * np.log10(np.sqrt((frames ** 2).mean(1)) + 1e-9)
thr = np.percentile(db, 95) - 32
voiced = db > thr
# islands of speech separated by pauses >= 0.16 s
minsil = int(0.16 * SR / hop)
isl = []
start = None
sil = 0
last = 0
for k, v in enumerate(voiced):
    if v:
        if start is None:
            start = k
        sil = 0
        last = k
    elif start is not None:
        sil += 1
        if sil >= minsil:
            isl.append([start * hop / SR, (last * hop + win) / SR])
            start = None
if start is not None:
    isl.append([start * hop / SR, (last * hop + win) / SR])
isl = [i for i in isl if i[1] - i[0] > 0.08]
M = len(isl)
gap_after = [isl[j + 1][0] - isl[j][1] for j in range(M - 1)] + [3.0]

# ---- script phrases
md = open(script, encoding='utf-8').read()
paras = [l[2:].strip() for l in md.splitlines() if l.startswith('> ')]
assert len(paras) == 10, len(paras)
phr = []  # (scene, text, strength)
for si, p in enumerate(paras):
    parts = re.split(r'(?<=[,।?;:])\s+', p)
    for k, t in enumerate(parts):
        t = t.strip()
        if not t:
            continue
        if k == len(parts) - 1:
            s = 3  # paragraph end
        elif t.endswith(('।', '?')):
            s = 2
        else:
            s = 1
        phr.append((si, t, s))
N = len(phr)
# digits are spoken as long number words (e.g. ১৯৩০ = উনিশশো ত্রিশ): weight them x3
clen = [len(re.sub(r'[\s,।?;:—\-]', '', t)) + 2 * len(re.findall(r'[০-৯0-9]', t)) for _, t, _ in phr]
speech = sum(b - a for a, b in isl)
rate = speech / sum(clen)  # seconds per char (speech only)

INF = 1e18
MAXP, MAXI = 3, 9
D = np.full((N + 1, M + 1), INF)
B = {}
D[0, 0] = 0
for i in range(N + 1):
    for j in range(M + 1):
        if D[i, j] >= INF or (i == N and j == M):
            continue
        for dp in range(1, MAXP + 1):
            if i + dp > N:
                break
            ch = sum(clen[i:i + dp])
            exp = ch * rate
            for dj in range(1, MAXI + 1):
                if j + dj > M:
                    break
                a, b = isl[j][0], isl[j + dj - 1][1]
                inner_gaps = sum(gap_after[j:j + dj - 1])
                dur = b - a - inner_gaps
                c = ((dur - exp) / (0.18 * exp + 0.35)) ** 2
                g = gap_after[j + dj - 1]
                s = phr[i + dp - 1][2]
                # pause strength consistency
                want = {1: 0.25, 2: 0.55, 3: 0.9}[s]
                c += 1.5 * max(0, want - g) / want
                # long internal pauses are unlikely inside a phrase group
                c += sum(max(0, gg - 0.6) for gg in gap_after[j:j + dj - 1]) * 2
                c += 0.4 * (dp - 1)  # prefer one phrase per group
                v = D[i, j] + c
                if v < D[i + dp, j + dj]:
                    D[i + dp, j + dj] = v
                    B[(i + dp, j + dj)] = (i, j)
# backtrack
i, j = N, M
groups = []
while (i, j) != (0, 0):
    pi, pj = B[(i, j)]
    groups.append((pi, i, pj, j))
    i, j = pi, pj
groups.reverse()
res = []
for pi, i2, pj, j2 in groups:
    a, b = isl[pj][0], isl[j2 - 1][1]
    tot = sum(clen[pi:i2])
    # internal pauses available for snapping: (gap_start, gap_end)
    gaps = [(isl[q][1], isl[q + 1][0]) for q in range(pj, j2 - 1)]
    t = a
    acc = 0
    for k in range(pi, i2):
        acc += clen[k]
        if k == i2 - 1:
            e, nxt = b, None
        else:
            prop = a + (b - a) * acc / tot
            # snap to the nearest real pause if one is within 0.9 s
            best = min(gaps, key=lambda g: abs((g[0] + g[1]) / 2 - prop)) if gaps else None
            if best and abs((best[0] + best[1]) / 2 - prop) < 0.9:
                e, nxt = best[0], best[1]
                gaps = [g for g in gaps if g[0] > best[0]]
            else:
                e, nxt = prop, prop
        res.append({'scene': phr[k][0] + 1, 'text': phr[k][1], 'start': round(t, 3), 'end': round(e, 3)})
        t = nxt if nxt is not None else e
scenes = []
for s in range(1, 11):
    ps = [r for r in res if r['scene'] == s]
    scenes.append({'scene': s, 'vo_start': ps[0]['start'], 'vo_end': ps[-1]['end']})
json.dump({'duration': round(TOTAL, 3), 'rate_s_per_char': rate, 'cost': float(D[N, M]),
           'islands': len(isl), 'phrases': res, 'scenes': scenes},
          open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in res:
    print(f"{r['scene']:2d} {r['start']:7.2f}-{r['end']:7.2f} {r['text']}")
for s in scenes:
    print(s)
print('islands', M, 'phrases', N, 'rate', rate, 'cost', D[N, M])
