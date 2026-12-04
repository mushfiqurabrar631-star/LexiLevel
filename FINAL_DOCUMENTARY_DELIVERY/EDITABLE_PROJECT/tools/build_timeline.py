"""Build the master edit timeline from the voiceover alignment.

* applies manual corrections verified by listening checks (phonetic ASR)
* opens each scene boundary with a short breathing pad (VO is cut only in
  natural pauses, never mid-word)
* writes src/timeline.js (for the renderer), data/timeline.json (for audio),
  and the SRT subtitle file.

usage: python3 build_timeline.py data/alignment.json OUT_SRT
"""
import json, sys, re

FPS = 25
PRE = 4.0       # ocean ambience + fade-in before narration starts
PAD = 1.6       # breathing room added at each scene boundary
TAIL = 7.0      # final title hold after the last word
CREDITS = 26.0  # closing credits

al = json.load(open(sys.argv[1], encoding='utf-8'))
srt_out = sys.argv[2]
VO_DUR = al['duration']
ph = al['phrases']

# ---- manual corrections (verified with phonetic recognition of each island) ----
for p in ph:
    if p['text'].startswith('পাহাড়ের চা আর বাংলার পাট'):
        p['start'], p['end'] = 141.34, 146.07
    if p['text'].startswith('১৯৩০ সালের ১৮ এপ্রিল রাত'):
        # sentence is NOT spoken in the supplied voiceover; keep for on-screen date only
        p['spoken'] = False
        p['start'], p['end'] = 146.92, 146.92
    if p['text'].startswith('মাস্টারদা সূর্য সেনের নেতৃত্বে'):
        p['start'] = 146.92
for p in ph:
    p.setdefault('spoken', True)

# scene cut points in the source VO: middle of the pause between scenes
cuts = [0.0]
for s in range(1, 10):
    last = max(p['end'] for p in ph if p['scene'] == s and p['spoken'])
    first = min(p['start'] for p in ph if p['scene'] == s + 1 and p['spoken'])
    assert first >= last, (s, last, first)
    cuts.append(round((last + first) / 2, 3))
cuts.append(VO_DUR)


def dst(src, scene):
    return round(src + PRE + (scene - 1) * PAD, 3)


vo_edit = []
for s in range(1, 11):
    a, b = cuts[s - 1], cuts[s]
    vo_edit.append({'scene': s, 'src_start': a, 'src_end': b, 'dst_start': dst(a, s)})

scenes = []
for s in range(1, 11):
    sp = [p for p in ph if p['scene'] == s and p['spoken']]
    start = 0.0 if s == 1 else round(dst(cuts[s - 1], s) - PAD * 0.5, 3)
    scenes.append({'n': s, 'start': start, 'vo_start': dst(sp[0]['start'], s), 'vo_end': dst(sp[-1]['end'], s)})
for i in range(9):
    scenes[i]['end'] = scenes[i + 1]['start']
END_VO = scenes[9]['vo_end']
scenes[9]['end'] = round(END_VO + TAIL, 3)
DURATION = round(scenes[9]['end'] + CREDITS, 3)
DURATION = round(round(DURATION * FPS) / FPS, 3)

phr = []
idx = {}
for p in ph:
    s = p['scene']
    i = idx.get(s, 0)
    idx[s] = i + 1
    phr.append({'scene': s, 'i': i, 'text': p['text'], 'spoken': p['spoken'],
                'start': dst(p['start'], s), 'end': dst(p['end'], s)})


# ---- subtitle cues ----
def plen(t):
    return len(t)


cues = []
buf = None
for p in phr:
    if not p['spoken']:
        continue
    t = p['text']
    if buf and buf['scene'] == p['scene'] and len(buf['text']) + len(t) <= 64 and \
            (len(buf['text']) < 22 or len(t) < 14) and not buf['text'].endswith(('।', '?')) and p['start'] - buf['end'] < 0.7:
        buf['text'] += ' ' + t
        buf['end'] = p['end']
        continue
    if buf:
        cues.append(buf)
    buf = dict(scene=p['scene'], text=t, start=p['start'], end=p['end'])
cues.append(buf)

# split very long cues into two timed halves at a word boundary
out = []
for c in cues:
    if len(c['text']) > 84:
        words = c['text'].split(' ')
        best, bi = 1e9, 1
        acc = 0
        for k in range(1, len(words)):
            acc = len(' '.join(words[:k]))
            score = abs(acc - len(c['text']) / 2) - (8 if words[k - 1].endswith(',') else 0)
            if score < best:
                best, bi = score, k
        a = ' '.join(words[:bi])
        b = ' '.join(words[bi:])
        mid = c['start'] + (c['end'] - c['start']) * len(a) / (len(a) + len(b))
        out.append(dict(scene=c['scene'], text=a, start=c['start'], end=round(mid, 3)))
        out.append(dict(scene=c['scene'], text=b, start=round(mid, 3), end=c['end']))
    else:
        out.append(c)
cues = out
# timing polish: small lead-in, minimum duration, no overlap, linger in pauses
for k, c in enumerate(cues):
    c['start'] = round(max(0, c['start'] - 0.12), 3)
    nxt = cues[k + 1]['start'] - 0.12 if k + 1 < len(cues) else c['end'] + 1.0
    c['end'] = round(min(max(c['end'] + 0.35, c['start'] + 1.3), nxt - 0.04), 3)


NOBREAK = ['চেং হো-র', 'সূর্য সেনের', 'মীর কাসিম', 'জিয়াউর রহমান', 'উমেদ খান', 'শায়েস্তা খানের',
           'ইবনে বতুতা', 'পোর্তো গ্রান্দে', 'ইস্ট ইন্ডিয়া', 'বছর ধরে', 'হয়ে ওঠে', 'প্রবেশ নিষেধ',
           'জাহাজ ডুবিয়ে', 'বারো আউলিয়ার', 'চালু হয়', 'অপারেশন জ্যাকপট', 'বুজুর্গ উমেদ']


def wrap(t, maxc=42):
    if len(t) <= maxc:
        return [t]
    words = t.split(' ')
    best, bi = 1e9, 1
    for k in range(1, len(words)):
        a = ' '.join(words[:k])
        b = ' '.join(words[k:])
        score = max(len(a), len(b))
        if any(n in t and a.endswith(n.split(' ')[0]) and b.startswith(' '.join(n.split(' ')[1:])) for n in NOBREAK):
            score += 40
        if a.endswith(','):
            score -= 6
        if score < best:
            best, bi = score, k
    return [' '.join(words[:bi]), ' '.join(words[bi:])]


for c in cues:
    c['lines'] = wrap(c['text'])


def ts(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


with open(srt_out, 'w', encoding='utf-8') as f:
    for k, c in enumerate(cues, 1):
        f.write(f"{k}\n{ts(c['start'])} --> {ts(c['end'])}\n" + '\n'.join(c['lines']) + '\n\n')

TL = {'fps': FPS, 'width': 1920, 'height': 1080, 'duration': DURATION, 'pre': PRE, 'pad': PAD,
      'vo_duration': VO_DUR, 'end_vo': END_VO, 'credits_start': scenes[9]['end'],
      'scenes': scenes, 'phrases': phr, 'cues': cues, 'vo_edit': vo_edit}
json.dump(TL, open('data/timeline.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('src/timeline.js', 'w', encoding='utf-8').write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('duration', DURATION, 'cues', len(cues), 'max cue len', max(len(c['text']) for c in cues))
for s in scenes:
    print(s)
for c in cues:
    print(f"{c['start']:7.2f} {c['end']:7.2f} {' / '.join(c['lines'])}")
