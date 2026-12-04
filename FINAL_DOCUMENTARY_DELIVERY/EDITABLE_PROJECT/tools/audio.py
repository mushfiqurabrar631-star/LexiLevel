"""Soundtrack builder: VO edit + original synthesized music, ambience and SFX.

Everything except the supplied voiceover is synthesised here from scratch
(no samples, no stock libraries).  Timing is read from data/timeline.json so
sound cues stay locked to the same narration phrases as the visuals.

usage: python3 tools/audio.py VO.wav OUTDIR
writes OUTDIR/{vo,music,ambience,sfx}_stem.wav, final_mix_48k.wav (48 kHz, 24-bit)
"""
import sys, json, subprocess
import numpy as np
from scipy import signal
import pyloudnorm as pyln

SR = 48000
VO_SRC, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open('data/timeline.json', encoding='utf-8'))
DUR = TL['duration']
N = int(round(DUR * SR))
rng = np.random.default_rng(1971)


def P(s, i):
    return next(p['start'] for p in TL['phrases'] if p['scene'] == s and p['i'] == i)


def PE(s, i):
    return next(p['end'] for p in TL['phrases'] if p['scene'] == s and p['i'] == i)


SC = {s['n']: s for s in TL['scenes']}


def track():
    return np.zeros((2, N), np.float32)


def idx(t):
    return int(round(t * SR))


def add(tr, t, x, gain=1.0, pan=0.0):
    """mix mono/stereo signal x into track at time t (constant-power pan)"""
    i0 = idx(t)
    if i0 >= N:
        return
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        x = np.vstack([x * l * 1.414, x * r * 1.414])
    n = min(x.shape[1], N - i0)
    if i0 < 0:
        x = x[:, -i0:]
        n = min(x.shape[1], N)
        i0 = 0
    tr[:, i0:i0 + n] += gain * x[:, :n]


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.2):
    e = np.ones(n, np.float32) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n)
    e[:na] = np.linspace(0, 1, na)
    nd = min(nd, n - na)
    e[na:na + nd] = np.linspace(1, s, nd)
    nr = min(nr, n)
    e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)


def bp(x, f1, f2, order=2):
    return signal.sosfilt(signal.butter(order, [f1, f2], 'band', fs=SR, output='sos'), x)


def noise(n):
    return rng.standard_normal(n).astype(np.float32)


def pink(n):
    w = noise(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    y = signal.lfilter(b, a, w)
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)


def brown(n):
    y = np.cumsum(noise(n)) * 0.02
    y = hp(y, 20)
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)


def fade(x, fi, fo):
    n = x.shape[-1]
    e = np.ones(n, np.float32)
    a, b = int(fi * SR), int(fo * SR)
    if a:
        e[:a] = np.linspace(0, 1, a) ** 2
    if b:
        e[n - b:] = np.linspace(1, 0, b) ** 2
    return x * e


def segment_env(t0, t1, fi=1.0, fo=1.0):
    """track-length envelope that is 1 inside [t0,t1] with smooth fades"""
    e = np.zeros(N, np.float32)
    a, b = idx(max(0, t0)), idx(min(DUR, t1))
    if b <= a:
        return e
    e[a:b] = fade(np.ones(b - a, np.float32), fi, fo)
    return e


def reverb(x, decay=2.2, mix=0.25, pre=0.02):
    """simple stereo reverb: exponentially decaying noise impulse response"""
    n = int(decay * SR)
    t = np.arange(n) / SR
    irs = []
    for ch in range(2):
        ir = noise(n) * np.exp(-6.9 * t / decay)
        ir = lp(ir, 6000)
        ir[:int(pre * SR)] = 0
        irs.append(ir / np.sqrt((ir ** 2).sum()))
    if x.ndim == 1:
        x = np.vstack([x, x])
    wet = np.vstack([signal.fftconvolve(x[c], irs[c])[:x.shape[1]] for c in range(2)])
    return ((1 - mix) * x + mix * wet).astype(np.float32)


# ------------------------------------------------------------------ instruments
NOTE = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}


def hz(name):
    n, o = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[n] + 12 * (o - 4)) / 12)


def flute(freq, dur, vel=1.0, vib=1.0):
    """bansuri-like: near-sine with breath noise, delayed vibrato"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    vibr = 1 + 0.006 * vib * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(freq * vibr) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    br = bp(noise(n), freq * 0.8, min(freq * 3.5, 20000)) * 0.10
    e = env_adsr(n, 0.09, 0.2, 0.8, min(0.35, dur * 0.4))
    return ((x + br) * e * vel * 0.35).astype(np.float32)


def pluck(freq, dur, bright=0.5, vel=1.0):
    """Karplus-Strong plucked string (tanpura / santoor-like)"""
    n = int(dur * SR)
    L = int(SR / freq)
    buf = noise(L) * 0.5
    buf = lp(buf, 1500 + bright * 6000).astype(np.float32)
    out = np.zeros(n, np.float32)
    damp = 0.996 + 0.003 * (1 - bright)
    for i in range(0, n, L):
        k = min(L, n - i)
        out[i:i + k] = buf[:k]
        nb = 0.5 * (buf + np.roll(buf, 1)) * damp
        buf = nb
    out = out * env_adsr(n, 0.002, 0.05, 1.0, 0.2)
    return (out * vel).astype(np.float32)


def pad(freqs, dur, vel=1.0, cutoff=1400, detune=0.004):
    """warm string pad: detuned band-limited saws, slow attack"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    for f in freqs:
        for d in (-detune, 0, detune):
            ff = f * (1 + d)
            for h in range(1, 9):
                if ff * h > 8000:
                    break
                x += np.sin(2 * np.pi * ff * h * t + rng.uniform(0, 6.28)) / h
    x = lp(x, cutoff, 2)
    x = x * env_adsr(n, min(1.5, dur * 0.3), 0.5, 0.9, min(2.0, dur * 0.35))
    return (x / (len(freqs) * 6) * vel).astype(np.float32)


def dhol(vel=1.0, low=True):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    if low:
        f = 48 + 60 * np.exp(-t * 18)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
        x += lp(noise(n), 400) * np.exp(-t * 40) * 0.3
    else:
        x = bp(noise(n), 600, 3000) * np.exp(-t * 35) * 0.8 + np.sin(2 * np.pi * 330 * t) * np.exp(-t * 25) * 0.3
    return (x * vel * 0.6).astype(np.float32)


def bell(freq, dur=3.0, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * dcy) for r, a, dcy in
            [(1, 1, 1.2), (2.76, 0.5, 2.0), (5.4, 0.25, 3.5), (8.93, 0.12, 5)])
    return (x * vel * 0.25 * env_adsr(n, 0.003, 0.0, 1, 0.3)).astype(np.float32)


# ------------------------------------------------------------------ MUSIC
music = track()
D3, A3, D4 = hz('D3'), hz('A3'), hz('D4')
# theme motif (D major pentatonic, raga Bhupali colour)
MOTIF = [('A4', 0.9), ('B4', 0.5), ('D5', 1.1), ('E5', 0.6), ('D5', 0.5), ('B4', 0.9), ('A4', 0.6), ('F#4', 1.6), ('E4', 0.7), ('D4', 2.2)]
MOTIF_SHORT = [('A4', 0.8), ('B4', 0.5), ('D5', 1.4), ('B4', 0.6), ('A4', 1.8)]


def play(seq, t0, gain=1.0, octave=0, pan=0.0, legato=1.15):
    t = t0
    for nm, d in seq:
        f = hz(nm) * 2 ** octave
        add(music, t, flute(f, d * legato + 0.25), gain, pan)
        t += d
    return t


def drone(t0, t1, gain=1.0, root=D3, pattern=(1.5, 1, 1, 2), step=1.25):
    """tanpura cycle: Pa Sa Sa Sa(low) repeated"""
    t = t0
    k = 0
    seq = [root * 1.5, root * 2, root * 2, root]
    while t < t1:
        f = seq[k % 4]
        add(music, t, pluck(f, 4.0, bright=0.35, vel=1.0), gain * 0.45, pan=(-0.3 if k % 2 else 0.3))
        t += step
        k += 1


def pads(chords, t0, gain=1.0, cutoff=1300):
    t = t0
    for ch, d in chords:
        add(music, t - 0.6, reverb(pad([hz(n) for n in ch], d + 1.6, cutoff=cutoff), 2.5, 0.3), gain)
        t += d


def drum_pattern(t0, t1, bpm, pat, gain=1.0):
    beat = 60 / bpm
    t = t0
    k = 0
    while t < t1:
        sym = pat[k % len(pat)]
        if sym == 'D':
            add(music, t, dhol(1.0, True), gain, -0.1)
        elif sym == 'd':
            add(music, t, dhol(0.55, True), gain, -0.1)
        elif sym == 't':
            add(music, t, dhol(0.5, False), gain, 0.15)
        t += beat / 2
        k += 1


s = SC
# S1 — opening: motif over the sea before narration, drone bed, title statement
drone(1.5, s[1]['end'] + 0.5, 0.8)
play(MOTIF_SHORT, 0.6, 0.55, pan=-0.1)
pads([(['D3', 'A3', 'D4', 'F#4'], 8), (['B2', 'F#3', 'D4'], 6), (['G2', 'D3', 'B3'], 6), (['A2', 'E3', 'C#4'], 6)], 4.5, 0.7)
play(MOTIF_SHORT, P(1, 8) - 0.3, 0.75)
# S2 — night, lamp, names
pads([(['D3', 'A3', 'F4'], 6), (['A#2', 'F3', 'D4'], 5)], s[2]['start'], 0.55, 900)
drone(s[2]['start'], s[2]['end'], 0.5, step=1.6)
add(music, PE(2, 2) - 0.6, bell(hz('A5'), 4, 1.0), 0.45, 0.2)
for k, (si, ii) in enumerate([(2, 4), (2, 6), (2, 8), (2, 9), (2, 10)]):
    for j, nm in enumerate(['D5', 'A4', 'F#4'] if k % 2 == 0 else ['E5', 'B4', 'G4']):
        add(music, P(si, ii) + j * 0.09, pluck(hz(nm), 2.5, 0.7, 0.7), 0.35, -0.3 + j * 0.3)
pads([(['D3', 'A3', 'D4', 'F#4'], 8), (['G2', 'D3', 'B3'], 8)], P(2, 4), 0.5)
play([('D5', 0.6), ('E5', 0.4), ('F#5', 1.2), ('E5', 1.6)], s[2]['end'] - 2.4, 0.45)
# S3 — ancient port: gentle dhol, travel motif
drone(s[3]['start'], s[3]['end'], 0.6)
drum_pattern(s[3]['start'] + 1.0, s[3]['end'] - 0.5, 74, 'D.t.d.t.D.t.dtt.', 0.35)
pads([(['D3', 'A3', 'F#4'], 7), (['E3', 'B3', 'G4'], 7), (['D3', 'A3', 'D4'], 8), (['B2', 'F#3', 'D4'], 8)], s[3]['start'], 0.5)
play(MOTIF, P(3, 4) - 0.2, 0.38, pan=0.15)
# S4 — tension: minor colour, restrained pulse; storm; Mughal drums
pads([(['D3', 'A3', 'F4'], 9), (['A#2', 'F3', 'D4'], 9), (['C3', 'G3', 'E4'], 9), (['A2', 'E3', 'C#4'], 11)], s[4]['start'], 0.55, 1000)
drum_pattern(s[4]['start'] + 0.5, P(4, 6) - 0.4, 66, 'D...d...D...d.t.', 0.35)
drum_pattern(P(4, 7) - 0.2, P(4, 8), 92, 'D.d.D.dtD.d.D.tt', 0.42)
drone(P(4, 8) - 0.5, s[4]['end'] + 0.5, 0.6)
play(MOTIF_SHORT, P(4, 8) + 0.2, 0.45, octave=-1)
# S5 — measured industrial rhythm
pads([(['D3', 'A3', 'F#4'], 6), (['G2', 'D3', 'B3'], 6), (['A2', 'E3', 'C#4'], 6), (['D3', 'A3', 'D4'], 8)], s[5]['start'], 0.5)
beat = 60 / 96
t = P(5, 2) - 0.5
while t < s[5]['end']:
    tick = hp(noise(int(0.03 * SR)), 3000) * np.exp(-np.arange(int(0.03 * SR)) / SR * 120)
    add(music, t, tick.astype(np.float32), 0.10, 0.4)
    add(music, t, dhol(0.4, True), 0.25 if int((t - P(5, 2)) / beat) % 2 == 0 else 0.12)
    t += beat
# S6 — solemn low strings, no percussion
pads([(['D2', 'A2', 'F3'], 7), (['A#1', 'F2', 'D3'], 7), (['G2', 'D3', 'A#3'], 7), (['A1', 'E2', 'C#3'], 7), (['D2', 'A2', 'F3'], 12)], s[6]['start'], 0.62, 700)
play([('A4', 1.2), ('F4', 0.8), ('E4', 1.0), ('D4', 3.0)], P(6, 9) + 0.5, 0.28, octave=-1)
add(music, P(6, 10), bell(hz('D5'), 5, 0.8), 0.3)
# S7 — low orchestral bed; cemetery near-silent; partition
pads([(['D2', 'A2', 'D3'], 8)], s[7]['start'], 0.45, 600)
pads([(['A1', 'E2', 'D3'], 7.5)], P(7, 2) - 1.5, 0.35, 550)
add(music, P(7, 2) + 0.4, reverb(bell(hz('A4'), 5, 0.6), 3, 0.5), 0.18)
pads([(['F2', 'C3', 'A3'], 7), (['D2', 'A2', 'F3'], 7)], P(7, 3) - 0.6, 0.45, 800)
# S8 — tension → victory
pads([(['D2', 'A2', 'F3'], 9), (['C2', 'G2', 'D#3'], 8), (['D2', 'A2', 'F3'], 7)], s[8]['start'], 0.45, 800)
pads([(['D3', 'A3', 'D4', 'F#4'], 4), (['G3', 'D4', 'B4'], 3), (['A3', 'E4', 'C#5'], 4)], P(8, 5) - 0.3, 0.6, 1800)
drone(P(8, 5) - 0.3, s[8]['end'] + 1, 0.7)
play(MOTIF_SHORT, P(8, 5) + 0.5, 0.5)
# S9 — modern, brighter pluck ostinato + light percussion
ost = ['D4', 'A4', 'F#4', 'A4', 'E4', 'A4', 'F#4', 'B4']
t = s[9]['start'] + 0.3
k = 0
while t < s[9]['end'] - 0.5:
    add(music, t, pluck(hz(ost[k % 8]), 1.2, 0.75, 0.6), 0.22, -0.35 if k % 2 else 0.35)
    t += 60 / 108 / 2
    k += 1
drum_pattern(s[9]['start'] + 1.2, s[9]['end'] - 1.0, 108, 'D.t.d.t.D.ttd.t.', 0.25)
pads([(['D3', 'A3', 'F#4'], 6), (['B2', 'F#3', 'D4'], 6), (['G2', 'D3', 'B3'], 6), (['A2', 'E3', 'C#4'], 8)], s[9]['start'], 0.42, 1600)
# S10 — theme returns; final chord; credits reprise
drone(s[10]['start'], TL['duration'] - 6, 0.7)
pads([(['D3', 'A3', 'D4', 'F#4'], 6), (['G2', 'D3', 'B3'], 5), (['B2', 'F#3', 'D4'], 5), (['D3', 'A3', 'D4', 'F#4', 'A4'], 10)], s[10]['start'], 0.6, 1700)
play(MOTIF, P(10, 5) - 1.0, 0.5)
add(music, P(10, 6) - 0.1, reverb(bell(hz('D5'), 6, 1.0), 3, 0.4), 0.35)
cs = TL['credits_start']
pads([(['D3', 'A3', 'F#4'], 9), (['G2', 'D3', 'B3'], 8), (['D3', 'A3', 'D4'], 9)], cs + 0.5, 0.45, 1200)
play([(n, d * 1.4) for n, d in MOTIF], cs + 2.0, 0.34)
music = reverb(music, 2.8, 0.22)

# ------------------------------------------------------------------ AMBIENCE
amb = track()


def ocean(t0, t1, gain, storm=0.0, fi=1.5, fo=1.5):
    n = idx(t1) - idx(t0)
    if n <= 0:
        return
    tt = np.arange(n) / SR
    out = np.zeros((2, n), np.float32)
    for c in range(2):
        b = lp(brown(n), 500 + storm * 600)
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * tt / (7.5 - storm * 2.5) + c * 0.9) ** 2
        foam = hp(pink(n), 1500) * (np.clip(np.sin(2 * np.pi * tt / (7.5 - storm * 2.5) + c * 0.9 + 0.6), 0, 1) ** 3)
        out[c] = (b * swell * 0.9 + foam * (0.35 + storm * 0.4))
    add(amb, t0, fade(out, fi, fo), gain)


def wind(t0, t1, gain, fi=1.5, fo=1.5):
    n = idx(t1) - idx(t0)
    tt = np.arange(n) / SR
    out = np.zeros((2, n), np.float32)
    for c in range(2):
        x = pink(n)
        lfo = 0.5 + 0.5 * np.sin(2 * np.pi * tt / 5.3 + c)
        out[c] = bp(x, 250, 1400) * (0.4 + 0.6 * lfo)
    add(amb, t0, fade(out, fi, fo), gain)


def crickets(t0, t1, gain):
    n = idx(t1) - idx(t0)
    tt = np.arange(n) / SR
    out = np.zeros((2, n), np.float32)
    for c, f in enumerate((4300, 4700)):
        am = (np.sin(2 * np.pi * 32 * tt) > 0.2).astype(np.float32)
        gate = (np.sin(2 * np.pi * (0.9 + c * 0.13) * tt + c) > 0.1).astype(np.float32)
        out[c] = np.sin(2 * np.pi * f * tt) * lp(am * gate, 300)
    add(amb, t0, fade(out, 1.0, 1.0), gain)


def birds(t0, t1, gain, density=0.8):
    t = t0
    while t < t1:
        f0 = rng.uniform(2500, 4200)
        nchirp = rng.integers(2, 5)
        for k in range(nchirp):
            d = rng.uniform(0.05, 0.12)
            n = int(d * SR)
            tt = np.arange(n) / SR
            f = f0 * (1 + 0.35 * np.sin(np.pi * tt / d)) + rng.uniform(-200, 200)
            x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2
            add(amb, t + k * 0.14, x.astype(np.float32), gain, rng.uniform(-0.8, 0.8))
        t += rng.exponential(1 / density) + 0.4


def murmur(t0, t1, gain):
    n = idx(t1) - idx(t0)
    tt = np.arange(n) / SR
    out = np.zeros((2, n), np.float32)
    for c in range(2):
        x = bp(pink(n), 300, 1800)
        syl = lp(np.abs(noise(n)), 6) * 4
        out[c] = x * np.clip(syl, 0, 1.5) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 9 + c))
    add(amb, t0, fade(out, 1.0, 1.0), gain)


def rumble(t0, t1, gain, f=120):
    n = idx(t1) - idx(t0)
    out = np.vstack([lp(brown(n), f), lp(brown(n), f)])
    add(amb, t0, fade(out, 1.0, 1.0), gain)


def city(t0, t1, gain):
    rumble(t0, t1, gain * 0.8, 200)
    n = idx(t1) - idx(t0)
    tt = np.arange(n) / SR
    out = np.vstack([bp(pink(n), 400, 2500) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 11 + c)) for c in range(2)])
    add(amb, t0, fade(out, 1.0, 1.0), gain * 0.25)


S = SC
ocean(0.0, S[1]['end'] + 0.6, 0.55, fi=2.5)
birds(P(1, 7), S[1]['end'], 0.03, 0.6)
crickets(S[2]['start'], P(2, 4) + 0.8, 0.012)
wind(S[2]['start'], P(2, 4) + 0.8, 0.10)
ocean(P(2, 4), S[2]['end'] + 0.5, 0.18)
ocean(S[3]['start'], S[3]['end'] + 0.5, 0.32)
murmur(P(3, 1) - 0.5, P(3, 2), 0.05)
murmur(P(3, 3) - 0.5, P(3, 4), 0.06)
birds(P(3, 1), P(3, 2), 0.02, 0.5)
ocean(S[4]['start'], P(4, 6) - 0.4, 0.28)
ocean(P(4, 6) - 0.8, P(4, 7) + 0.4, 0.5, storm=1.0, fi=0.6, fo=0.8)
wind(P(4, 6) - 0.8, P(4, 7) + 0.4, 0.28, 0.6, 0.8)
ocean(P(4, 7), S[4]['end'] + 0.5, 0.22)
wind(P(4, 8) - 0.5, S[4]['end'] + 0.5, 0.08)
murmur(P(5, 2) - 0.5, P(5, 3), 0.05)
ocean(P(5, 2) - 0.5, P(5, 3), 0.25)
crickets(S[6]['start'], P(6, 3), 0.010)
wind(S[6]['start'], S[6]['end'] + 0.5, 0.06)
birds(P(6, 4), P(6, 7), 0.018, 0.5)
rumble(S[7]['start'], P(7, 2), 0.12, 160)
wind(P(7, 2) - 0.4, P(7, 3), 0.06)
birds(P(7, 2), P(7, 3), 0.015, 0.4)
wind(P(7, 3), S[7]['end'] + 0.5, 0.05)
rumble(S[8]['start'], P(8, 4), 0.06)
rumble(P(8, 4) - 0.5, P(8, 5), 0.3, 90)  # underwater muffled
ocean(P(8, 5) - 0.6, S[8]['end'] + 0.6, 0.3)
birds(P(8, 5), S[8]['end'], 0.03, 0.9)
city(S[9]['start'], P(9, 4), 0.14)
murmur(P(9, 5) - 0.5, P(9, 6), 0.10)
ocean(P(9, 6) + 1.2, S[9]['end'] + 0.6, 0.35)
ocean(S[10]['start'], TL['duration'], 0.42, fi=1.5, fo=4.0)  # sea remains after the music tail
birds(S[10]['start'], P(10, 5), 0.02, 0.4)

# ------------------------------------------------------------------ SFX
sfx = track()


def whoosh(t, gain=0.12, dur=1.4, pan=0.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = noise(n)
    out = np.zeros(n, np.float32)
    # sweeping band-pass via short blocks
    blk = 1024
    for i in range(0, n, blk):
        u = i / n
        f = 300 + 2500 * np.sin(np.pi * u)
        out[i:i + blk] = bp(x[i:i + blk], f * 0.7, f * 1.3, 1)
    out *= np.sin(np.pi * tt / dur) ** 2
    add(sfx, t - dur / 2, out, gain, pan)


def boom(t, gain=0.5):
    n = int(3.5 * SR)
    tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(38 + 30 * np.exp(-tt * 6)) / SR) * np.exp(-tt * 1.6)
    x += lp(noise(n), 200) * np.exp(-tt * 4) * 0.3
    add(sfx, t, reverb(x.astype(np.float32), 3.0, 0.35), gain)


def ping(t, f=1320, gain=0.12, pan=0.0):
    add(sfx, t, reverb(bell(f, 2.0), 2.0, 0.35), gain)


def flame(t, gain=0.25):
    n = int(1.2 * SR)
    tt = np.arange(n) / SR
    x = bp(noise(n), 200, 3000) * np.exp(-tt * 3) * (1 - np.exp(-tt * 40))
    add(sfx, t, x.astype(np.float32), gain, 0.2)


def thump(t, gain=0.4):
    n = int(0.6 * SR)
    tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 14) + lp(noise(n), 900) * np.exp(-tt * 30) * 0.5
    add(sfx, t, x.astype(np.float32), gain)


def snap(t, gain=0.3, pan=0.0):
    n = int(1.0 * SR)
    tt = np.arange(n) / SR
    f = 900 * np.exp(-tt * 3) + 120
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 5) * 0.6 + hp(noise(n), 2000) * np.exp(-tt * 60)
    add(sfx, t, x.astype(np.float32), gain, pan)


def whistle(t, dur=1.6, gain=0.18):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(523, 1), (659, 0.8), (784, 0.6)])
    x = x + bp(noise(n), 400, 3000) * 0.4
    add(sfx, t, (x * env_adsr(n, 0.08, 0.1, 0.9, 0.4)).astype(np.float32), gain, 0.4)


def horn(t, dur=2.4, gain=0.22):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * a for f, a in [(98, 1), (123.5, 0.8)])
    x = lp(x, 600)
    add(sfx, t, reverb((x * env_adsr(n, 0.15, 0.1, 0.9, 0.6)).astype(np.float32), 3, 0.4), gain)


def rail(t0, t1, gain=0.12):
    t = t0
    while t < t1:
        for d in (0, 0.11):
            n = int(0.08 * SR)
            x = bp(noise(n), 1500, 5000) * np.exp(-np.arange(n) / SR * 80)
            add(sfx, t + d, x.astype(np.float32), gain, 0.1)
        n = int(0.25 * SR)
        add(sfx, t + 0.3, (lp(noise(n), 1500) * np.exp(-np.arange(n) / SR * 12)).astype(np.float32), gain * 0.6, -0.2)
        t += 0.62


def static(t0, t1, gain=0.06):
    n = idx(t1) - idx(t0)
    x = bp(noise(n), 1500, 6000) * (0.6 + 0.4 * (rng.random(n) > 0.995))
    tt = np.arange(n) / SR
    x = x + 0.3 * np.sin(2 * np.pi * 1000 * tt) * (np.sin(2 * np.pi * 2 * tt) > 0.7)
    add(sfx, t0, fade(x.astype(np.float32), 0.3, 0.5), gain)


def aircraft(t0, dur=5.0, gain=0.2):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    f = 88 * (1 + 0.04 * np.cos(np.pi * tt / dur))
    x = lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 500) * 0.5 + lp(pink(n), 700)
    e = np.sin(np.pi * tt / dur) ** 2
    pan = np.linspace(0.9, -0.9, n)
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    add(sfx, t0, np.vstack([x * e * l, x * e * r]).astype(np.float32) * 1.4, gain)


def clank(t, gain=0.12, pan=0.0):
    n = int(0.7 * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(320, 8), (771, 12), (1290, 18)]) + hp(noise(n), 1500) * np.exp(-tt * 50)
    add(sfx, t, x.astype(np.float32), gain, pan)


def flutter(t0, t1, gain=0.06):
    n = idx(t1) - idx(t0)
    tt = np.arange(n) / SR
    x = bp(noise(n), 500, 3500) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3.2 * tt)))
    add(sfx, t0, fade(x.astype(np.float32), 0.8, 0.8), gain, -0.3)


# transitions: soft whooshes at scene boundaries
for n in range(2, 11):
    whoosh(SC[n]['start'], 0.07, 1.6, pan=0.3 if n % 2 else -0.3)
whoosh(TL['credits_start'], 0.05, 2.0)
# S1
ping(P(1, 3) + 0.2, 1568, 0.10)
boom(P(1, 8) - 0.05, 0.35)
# S2
flame(PE(2, 2) - 0.8, 0.30)
whoosh(PE(2, 3) + 0.4, 0.12, 2.0)
# S3 — routes / harbour
whoosh(P(3, 2), 0.05, 2.0)
for k in range(4):
    n = int(0.6 * SR)
    creak = lp(np.sign(np.sin(2 * np.pi * np.cumsum(np.linspace(60, 90, n)) / SR)), 900) * np.sin(np.pi * np.arange(n) / n)
    add(sfx, P(3, 3) + 0.6 + k * 1.1, creak.astype(np.float32) * 0.2, 0.15, 0.5)
# S4
for k in range(3):
    n = int(0.5 * SR)
    creak = lp(np.sign(np.sin(2 * np.pi * np.cumsum(np.linspace(55, 80, n)) / SR)), 800) * np.sin(np.pi * np.arange(n) / n)
    add(sfx, P(4, 3) + 0.8 + k * 1.3, creak.astype(np.float32) * 0.2, 0.15, -0.3)
boom(P(4, 8) - 0.3, 0.22)
# S5
thump(P(5, 0) + 2.05, 0.45)
whistle(P(5, 2) + 1.3, 1.4, 0.10)
rail(P(5, 4) - 0.4, SC[5]['end'], 0.10)
whistle(P(5, 4) + 1.0, 1.8, 0.14)
# S6
snap(P(6, 2) + 0.65, 0.25, 0.2)
thump(P(6, 2) + 1.6, 0.15)
add(sfx, P(6, 10) + 0.2, reverb(bell(hz('D4'), 5, 0.7), 3, 0.5), 0.12)
# S7
for i in range(3):
    aircraft(P(7, 0) + 1 + i * 1.6, 5.0, 0.11)
# S8
static(P(8, 1) - 0.2, P(8, 3) + 1.5, 0.05)
for k in range(3):
    thump(P(8, 4) + 3.0 + k * 0.25, 0.22)   # muffled, restrained
flutter(P(8, 5) + 0.2, SC[8]['end'], 0.05)
# S9
for k in range(10):
    clank(P(9, 1) + 0.3 + k * 0.33, 0.06, rng.uniform(-0.6, 0.2))
horn(P(9, 1) + 1.0, 2.4, 0.16)
flame(P(9, 4) - 0.2, 0.12)
# S10
boom(P(10, 6) - 0.2, 0.28)

# ------------------------------------------------------------------ VO edit
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VO_SRC, '-af', 'aresample=48000:resampler=soxr', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
vosrc = np.frombuffer(raw, np.float32)
vosrc = hp(vosrc, 70).astype(np.float32)
vo = np.zeros(N, np.float32)
for e in TL['vo_edit']:
    a, b = idx(e['src_start']), idx(e['src_end'])
    seg = vosrc[a:b].copy()
    k = int(0.012 * SR)
    seg[:k] *= np.linspace(0, 1, k)
    seg[-k:] *= np.linspace(1, 0, k)
    d = idx(e['dst_start'])
    vo[d:d + len(seg)] += seg[:max(0, N - d)]

# gentle VO compressor (3:1 above -18 dBFS RMS, 10 ms attack / 120 ms release)
rms = np.sqrt(signal.sosfilt(signal.butter(1, 30, 'low', fs=SR, output='sos'), vo.astype(np.float64) ** 2).clip(1e-12))
lvl = 20 * np.log10(rms)
gdb = -np.maximum(lvl + 18, 0) * (1 - 1 / 3)
g_lin = 10 ** (gdb / 20)
g_s = np.empty_like(g_lin); prev = 1.0
aa, rr = np.exp(-1 / (0.010 * SR)), np.exp(-1 / (0.120 * SR))
from scipy.signal import lfilter
# asymmetric smoothing approximated by min of fast/slow one-pole filters
fast = lfilter([1 - aa], [1, -aa], g_lin)
slow = lfilter([1 - rr], [1, -rr], g_lin)
vo = (vo * np.minimum(fast, slow)).astype(np.float32)

# ------------------------------------------------------------------ MIX
meter = pyln.Meter(SR)
# loudness-match the beds before mixing (relative levels below VO)
vo_l = meter.integrated_loudness(vo)
def lufs(x):
    return meter.integrated_loudness(x.T.astype(np.float64))
music *= 10 ** ((vo_l - 12.0 - lufs(music)) / 20)   # music ~15 LU under narration
amb *= 10 ** ((vo_l - 17.0 - lufs(amb)) / 20)
sfx *= 10 ** ((vo_l - 17.0 - lufs(sfx)) / 20)
# ducking from the VO envelope (sidechain): -7 dB music, -4 dB ambience under speech
envv = np.abs(vo)
envv = signal.sosfiltfilt(signal.butter(2, 4, 'low', fs=SR, output='sos'), envv)
act = np.clip(envv / (np.percentile(envv[envv > 1e-4], 60) + 1e-9), 0, 1)
act = signal.sosfiltfilt(signal.butter(1, 1.2, 'low', fs=SR, output='sos'), act).clip(0, 1)
duck_m = 10 ** (-7 * act / 20)
duck_a = 10 ** (-4 * act / 20)
music *= duck_m
amb *= duck_a
vo2 = np.vstack([vo, vo])
mix = vo2 + music + amb + sfx
# master: normalise to -16 LUFS (web/streaming), true-peak safety via soft limiter
g = 10 ** ((-16.0 - lufs(mix)) / 20)
stems = {'vo': vo2 * g, 'music': music * g, 'ambience': amb * g, 'sfx': sfx * g}
mix = mix * g
# true-peak limiter: 4x oversampled detection, 5 ms look-ahead, smooth release
from scipy.ndimage import maximum_filter1d
ceil = 10 ** (-2.0 / 20)
for _ in range(3):
    up = np.abs(signal.resample_poly(mix, 4, 1, axis=1)).max(0)
    det = up.reshape(-1, 4).max(1)[:mix.shape[1]]
    look = int(0.005 * SR)
    det = maximum_filter1d(det, 2 * look + 1)
    gr = np.minimum(1.0, ceil / np.maximum(det, 1e-9))
    gr = -maximum_filter1d(-gr, 2 * look + 1)
    grs = signal.sosfiltfilt(signal.butter(1, 8, 'low', fs=SR, output='sos'), gr)
    grs = np.minimum(grs, gr).astype(np.float32)
    mix = mix * grs
    for k in stems:
        stems[k] = stems[k] * grs
# small make-up so integrated loudness lands back on -16 LUFS
g2 = 10 ** ((-16.0 - lufs(mix)) / 20)
print('limiter makeup dB', round(20 * np.log10(g2), 2))


def write(path, x):
    x = np.clip(x, -1, 1)
    pcm = (x.T * 8388607).astype(np.int32)
    p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's32le', '-ar', str(SR), '-ac', str(x.shape[0]), '-i', '-',
                        '-c:a', 'pcm_s24le', path], input=(pcm << 8).tobytes())
    assert p.returncode == 0


for k, v in stems.items():
    write(f'{OUT}/{k}_stem.wav', v.astype(np.float32))
write(f'{OUT}/final_mix_48k.wav', mix.astype(np.float32))
print('VO LUFS', round(vo_l, 1), 'mix LUFS', round(lufs(mix), 1), 'peak dBFS', round(20 * np.log10(np.abs(mix).max()), 2))
