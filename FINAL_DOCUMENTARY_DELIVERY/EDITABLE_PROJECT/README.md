# Editable project: চট্টগ্রাম: সাগর, পাহাড় ও নদীর ইতিহাস

This is the complete, editable composition behind `Chittagong_History_Documentary_FINAL.mp4`.
The film is a code-based 2D/2.5D composition: every frame is drawn by `src/film.html` on an HTML5 Canvas 2D.
- There are no 3D engines and no binary NLE project.
- The "timeline" is plain text: `data/timeline.json` and `src/timeline.js`.
- The scenes are plain JavaScript: `src/scenes.js`.

## Layout

```
script/              supplied script, Production Bible, Master Prompt, handoff README
src/film.html        composition entry: renderFrame(t), scene dissolves, subtitles, finishing
src/core.js          engine: palette, easing, Web-Mercator map camera, map renderer, cards, labels, subtitles
src/art.js           2D illustration library (ships, ports, hills, sea, sky, trains, flag, crowds ...)
src/scenes.js        the 10 scenes + credits (all timings keyed to narration phrases)
src/geo.js           generated map data (Natural Earth, simplified in 3 LODs)
src/timeline.js      generated timeline (scene in/out, phrase times, subtitle cues, VO edit list)
src/fonts/           OFL fonts used by the composition
data/alignment.json  VO ↔ script phrase alignment
data/timeline.json   same as timeline.js, JSON
tools/align.py       aligns the supplied VO to the script phrases (pause-structure DP)
tools/build_timeline.py  builds the timeline, the VO edit list and the SRT
tools/build_geo.py   builds src/geo.js from Natural Earth GeoJSON
tools/audio.py       VO edit + original synthesized music / ambience / SFX + mix → audio/*.wav
tools/render.js      Playwright/Chromium frame renderer → FFmpeg (segments or PNG stills)
tools/render_all.sh  full rebuild: parallel render → concat → two-pass final encode + mux
audio/               generated stems + final mix (WAV; regenerate with tools/audio.py)
```

## Requirements (all free)

- Node.js with Playwright and Chromium
- FFmpeg
- Python 3 with numpy, scipy, pyloudnorm and shapely

## Rebuild

Run everything from this folder.

**1. Map data (optional; `src/geo.js` is already built).** `<NE_DIR>` holds Natural Earth 10m GeoJSON. Clipped copies are in `../ASSETS/geo/`, and the full files are at github.com/nvkelso/natural-earth-vector.

```bash
python3 tools/build_geo.py <NE_DIR> src/geo.js
```

**2. Alignment and timeline (optional; already built).** Writes `data/`, `src/timeline.js` and the SRT.

```bash
python3 tools/align.py ../ASSETS/voiceover/VO_master_supplied.wav "script/চট্টগ্রামের ইতিহাস — ভিডিও স্ক্রিপ্ট.md" data/alignment.json
```

```bash
python3 tools/build_timeline.py data/alignment.json ../Chittagong_History_Documentary.srt
```

**3. Soundtrack.** Writes `audio/{vo,music,ambience,sfx}_stem.wav` and `audio/final_mix_48k.wav`.

```bash
python3 tools/audio.py ../ASSETS/voiceover/VO_master_supplied.wav audio
```

**4. Video and final MP4.** Writes `../Chittagong_History_Documentary_FINAL.mp4`.

```bash
bash tools/render_all.sh
```

**5. Quick QC stills at given times (seconds):**

```bash
NODE_PATH=$(npm root -g) node tools/render.js --stills 12,40,150 --outdir qc
```

## Editing

- **Change text, dates or cards:** edit `src/scenes.js`. Every `infoCard` / `factNote` / `chapterCard` call is plain text.
- **Change timing:** scene visuals are keyed to narration phrases via `P(scene, i)` (phrase start) and `PE(scene, i)` (phrase end). They follow automatically if the VO alignment changes.
- **Change the palette:** edit `COL` in `src/core.js`. Its values come from the Production Bible: navy #101D2B, gold #D0A45C, ivory #E9E1D2, green #315C49, terracotta #9B493B, ocean #174B68.
- **Interactive preview with sound:** serve this folder with any static server, e.g. `python3 -m http.server`, and open `src/film.html?preview`. After step 3 it plays `audio/final_mix_48k.wav`. Without it, add `&audio=<url of 00_FINAL_MIX_48k24.flac>`.
- **Subtitles:** they are burned in from `TL.cues` and match the SRT file exactly.
