# Production Report: চট্টগ্রাম: সাগর, পাহাড় ও নদীর ইতিহাস

The finished 10-scene historical documentary, produced in premium 2D with restrained 2.5D, following the final Production Bible and Master Prompt.
No 3D, Blender, paid services, stock media or AI imagery were used.

## 1. Deliverables

All files below exist and were checked on 2026-12-04.

| Path | What it is | Size |
|---|---|---|
| `Chittagong_History_Documentary_FINAL.mp4` | Final film: burned-in Bengali subtitles, opening title, closing credits, full mix | 89.8 MB |
| `Chittagong_History_Documentary.srt` | Bengali subtitles, 75 cues, ≤ 2 lines. Identical timing to the burned-in subtitles. | |
| `EDITABLE_PROJECT/` | The full source composition: scenes, engine, illustration library, timeline, map data, fonts, build tools and README with rebuild steps | |
| `ASSETS/` | Supplied VO (original WAV), OFL fonts, Natural Earth GeoJSON subsets | |
| `AUDIO_STEMS/` | 48 kHz / 24-bit FLAC: `00_FINAL_MIX`, `01_VO`, `02_MUSIC`, `03_AMBIENCE`, `04_SFX`. The stems sum to the final mix. | 142 MB |
| `SOURCES_AND_LICENSES/` | Source & licence register, the fact-check decisions applied, font licences | |

## 2. Technical specification (measured with ffprobe / ffmpeg on the final file)

| Property | Value |
|---|---|
| Runtime | **5:26.32** (326.32 s): 4.0 s pre-roll, 10 scenes, 26 s credits |
| Resolution | **1920 × 1080**, 16:9, square pixels |
| Frame rate | **25 fps** constant (8158 frames) |
| Video | H.264 High profile, level 4.1, yuv420p, two-pass ≈ 2.0 Mb/s, keyframe every 2 s |
| Colour | SDR, **Rec.709** (primaries, transfer and matrix tagged bt709, limited range) |
| Audio | AAC-LC, **48 kHz**, stereo, 192 kb/s. Master mix: 48 kHz / 24-bit PCM. |
| Loudness | **−16.3 LUFS integrated**, LRA 10.6 LU, true peak **−1.6 dBTP** (EBU R128 meter) |
| Container | MP4 with `+faststart` (plays while streaming) |

Bit rate: 2 Mb/s was chosen to keep the MP4 under 100 MB so it can be stored in the git repository. The content is flat 2D graphics, so it compresses well at this rate. The CRF 14 intermediate render can be re-encoded at a higher bit rate with `tools/render_all.sh` (edit `-b:v`).

## 3. Scene structure (times in the final film)

| # | Chapter | In | Out |
|---|---|---|---|
| 1 | সাগর, পাহাড় আর নদীর শহর (opening title) | 0:00.0 | 0:29.3 |
| 2 | নামের গল্প | 0:29.3 | 1:02.8 |
| 3 | প্রাচীন বন্দর ও সুলতানি আমল | 1:02.8 | 1:32.6 |
| 4 | আরাকান, পর্তুগিজ ও মোগল বিজয় | 1:32.6 | 2:11.3 |
| 5 | ব্রিটিশ আমল: বন্দর আর রেলপথ | 2:11.3 | 2:37.7 |
| 6 | ১৯৩০: মাস্টারদার যুব বিদ্রোহ | 2:37.7 | 3:18.1 |
| 7 | দ্বিতীয় বিশ্বযুদ্ধ ও দেশভাগ | 3:18.1 | 3:41.5 |
| 8 | ১৯৭১: কালুরঘাট থেকে বিজয় | 3:41.5 | 4:10.1 |
| 9 | আজকের চট্টগ্রাম | 4:10.1 | 4:37.0 |
| 10 | সমাপ্তি (closing title "বাংলার প্রবেশদ্বার") | 4:37.0 | 5:00.3 |
| Credits | 4 pages: title/credits, production, sources, transparency notes | 5:00.3 | 5:26.3 |

## 4. How it was made (tools, all free / open source)

- **Composition:** HTML5 Canvas 2D (`EDITABLE_PROJECT/src`).
  - A deterministic `renderFrame(t)` draws every frame from code: maps, illustrations, typography, subtitles, grading, vignette and grain.
  - 2.5D is limited to parallax layers, a map camera with push-ins and zoom-outs, and depth haze, as the Bible requires.
- **Rendering:** headless Chromium driven by Playwright 1.63, then FFmpeg 6.1 (libx264, AAC).
  - Four parallel segment renders at CRF 14 are joined losslessly, then a two-pass final encode is muxed with the mix.
- **Maps:**
  - Natural Earth 1:10m (public domain), simplified into 3 levels of detail with shapely 2.2.
  - Web-Mercator camera, with a palette from the Bible.
- **Narration timing:**
  - The supplied VO was aligned to the script phrases by dynamic programming over pause-separated speech islands (`tools/align.py`).
  - The alignment was verified with an offline sherpa-onnx Whisper-small phonetic check (verification only).
  - Every visual beat is keyed to phrase times, so the edit is led by the voiceover.
- **Audio:** Python with numpy 2.5, scipy 1.18 and pyloudnorm.
  - **Original synthesized score:** tanpura-like Karplus-Strong drone, a bansuri-like flute motif in D major pentatonic, string pads and restrained dhol. The mood changes per scene: S5 industrial pulse, S6–S7 solemn, S8 victory swell, S10 theme return, credits reprise.
  - **Per-scene ambience:** sea, wind, storm, night insects, birds, harbour murmur, rumble, city.
  - **Sparse SFX:** transitions, title hits, lamp flame, seal thump, wire snap, steam whistle, rail clatter, aircraft, radio static, container clanks, ship horn, flag flutter.
  - **Mix:** the music ducks under the VO via a sidechain envelope. A gentle VO compressor is followed by a 4× oversampled look-ahead true-peak limiter.
- **Typography:** Noto Serif Bengali (titles), Hind Siliguri (body and subtitles), Inter (English map labels). All are under SIL OFL.

## 5. Narration handling

- The supplied VO (275.16 s) is used **complete and unaltered**:
  - one continuous source, cut only at the 9 scene boundaries, in the middle of natural pauses, with 12 ms micro-fades;
  - 1.6 s breathing gaps between chapters for transitions;
  - resampled from 24 kHz to 48 kHz, with a 70 Hz high-pass and gentle compression.
- **The script sentence "১৯৩০ সালের ১৮ এপ্রিল রাত।" is not in the supplied recording.** Alignment and ASR both found no speech for it. The information is shown as the on-screen date card "১৮ এপ্রিল ১৯৩০", and the sentence is left out of the subtitles so they match what is heard.

## 6. Historical accuracy (Production Bible §04 register)

The narration could not be re-recorded, so all corrections and qualifiers are carried **on screen**. The full table is in `SOURCES_AND_LICENSES/SOURCE_AND_LICENSE_REGISTER.md` §7. Summary:

- **CORRECT:** the Portuguese settlement is shown as **১৫৩৭**, tagged "সংশোধিত তারিখ — ন্যারেশনে ১৫২৮". The credits repeat this.
- **HOLD (Zheng He):** no Ming fleet or ship is depicted. A card states that his visit to Chattogram is uncertain.
  - *Limitation:* the VO sentence mentioning him remains, because cutting it would break the supplied narration. Bible §04 asks for removal; this is the one point where the film qualifies rather than removes. If the producer prefers, the sentence can be cut in `tools/build_timeline.py` (vo_edit list) and the film rebuilt.
- **QUALIFY**, each with a source-attributed tag:
  - 9th-century Arab traders (contact, not founding)
  - 1887 Act / 25 April 1888 port commissioners
  - Jalalabad martyr count ("সূত্রভেদে ভিন্ন, ন্যারেশনে ১২")
  - Pahartali club, September 1932 (23/24 discrepancy)
  - Kalurghat broadcasts on 26 and 27 March (separate cards plus a note on multiple broadcasts and speakers)
  - Operation Jackpot, 15/16 August, shown without operational detail
  - Boli khela 1909 ("প্রচলিত তথ্য")
  - "বাণিজ্যিক রাজধানী" as a customary epithet, not a legal title
- **Folklore:** the name legend (Chatigaon, the lamp) carries a "লোককথা" label. A fact note says the names overlapped in use rather than replacing one another.
- **No archival imagery:** every image is an original symbolic illustration. Captions say "প্রতীকী চিত্রণ" where an image could be mistaken for a depiction of a real object. No faces of real people are invented: the Surya Sen memorial uses a name plaque and candles. A credits page states that all images are symbolic and that maps are simplified.

## 7. QC results

| Check | Result |
|---|---|
| Container/stream probe | PASS: 1920×1080, 25/1 fps, 8158 frames, 326.32 s, H.264 High yuv420p bt709, AAC 48 kHz stereo |
| Full decode (`ffmpeg -v error -f null`) | PASS: no decode errors |
| Black-frame scan (blackdetect ≥ 0.3 s) | 4 runs, all intentional: 0–0.92 s opening fade-in; 221.9–222.5 s deliberate black beat before the "১৯৭১" chapter opener; 300.0–301.0 s fade from the closing title to the credits; 325.5–326.3 s final fade-out. No unintended black. |
| Loudness (EBU R128) | PASS: −16.3 LUFS, true peak −1.6 dBTP (target −16 ± 1 LU, TP ≤ −1.5) |
| A/V duration | PASS: audio and video both 326.32 s |
| Render integrity | One renderer exception was found during the full render: a negative ring radius in the S8 broadcast animation just before the rings start. It was fixed in `src/scenes.js`, the missing range was re-rendered, and the frame count was verified as complete (8158). |
| Visual review | All scenes and credits were reviewed as full-resolution stills during production, and 11 frames were spot-checked from the encoded MP4. Text is legible, nothing overlaps cards or subtitles, and the palette is consistent. |
| Subtitles | 75 cues, ≤ 2 lines, ≤ ~42 characters per line, names kept unbroken. Burned-in text is generated from the same cue list as the SRT. |
| Licences | All external inputs are public domain (Natural Earth) or OFL (fonts). Music and SFX are original. See the register. |

## 8. Known limitations

1. **1080p, not 4K.** Within this environment's resources, 1080p25 was the safe choice to complete the film; the Master Prompt allows this. The composition is resolution-independent code and could be re-rendered larger by changing `W`/`H`.
2. **Alignment is automatic.** It is based on pause structure plus phrase-length weighting and spot-verified with ASR. A few subtitle cues may lead or lag speech by roughly 0.1–0.3 s at phrase boundaries.
3. **Zheng He sentence** is still in the VO, qualified on screen (see §6).
4. **Missing VO sentence** (18 April 1930) appears only as an on-screen card (see §5).
5. **Historical sources** come from the Bible's verified register. This environment's network blocks Wikipedia, Banglapedia and similar hosts, so no independent re-verification was done during production.
6. **Maps are schematic:**
   - Natural Earth 1:10m coastlines are modern.
   - Historical zones, routes and the lower Karnaphuli course are simplified and approximate.
   - Labels say so on screen and in the credits.
7. **Synthesized music** is original and licence-free, but it is synthesized rather than performed by live instruments.
8. **Video bit rate** is about 2 Mb/s so that the file stays under 100 MB for the repository. A higher-bit-rate master can be produced with `EDITABLE_PROJECT/tools/render_all.sh`.
