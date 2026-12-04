# Source & Licence Register: চট্টগ্রাম: সাগর, পাহাড় ও নদীর ইতিহাস

This register lists every external input used in the final film, its source, its licence and how it was used.
Everything not listed here was created from scratch for this production in code: maps styling, all illustrations, motion graphics, music, ambience and SFX.
No stock footage, stock photos, stock music, AI-generated images or archival photographs were used.

## 1. Supplied by the producer

| Item | File in delivery | Use |
|---|---|---|
| Bengali voiceover (24 kHz mono WAV, 275.16 s) | `ASSETS/voiceover/VO_master_supplied.wav` | Narration. Resampled to 48 kHz and edited only at sentence pauses (see PRODUCTION_REPORT §5). |
| Video script (Bengali, Markdown) | `EDITABLE_PROJECT/script/চট্টগ্রামের ইতিহাস — ভিডিও স্ক্রিপ্ট.md` | Narration text, subtitles, scene structure |
| Production Bible 2D/2.5D (DOCX) | `EDITABLE_PROJECT/script/Chittagong_Production_Bible_2D_2.5D_Final.docx` | Visual direction, palette, fact-check register |
| Master Prompt and handoff README | `EDITABLE_PROJECT/script/` | Delivery specification |

## 2. Map data: Natural Earth (public domain)

- **Source:** Natural Earth 1:10m vector data, GeoJSON mirror at https://github.com/nvkelso/natural-earth-vector (`geojson/`). Project site: https://www.naturalearthdata.com/
- **Licence:** Public domain. "All versions of Natural Earth raster + vector map data found on this website are in the public domain." See https://www.naturalearthdata.com/about/terms-of-use/
- **Layers used:**
  - `ne_10m_admin_0_countries`
  - `ne_10m_coastline`
  - `ne_10m_lakes` (Kaptai Lake)
  - `ne_10m_rivers_lake_centerlines` (upper Karnaphuli and regional rivers)
  - `ne_10m_railroads` (Chattogram–Assam corridor)
  - `ne_10m_populated_places_simple` (reference only)
- **Delivered:**
  - `ASSETS/geo/*_SAsia_clip.geojson`: subsets clipped to 60–110°E, 0–35°N.
  - `EDITABLE_PROJECT/src/geo.js`: simplified, multi-LOD data actually used for rendering, built by `tools/build_geo.py`.
- **Modifications:**
  - Geometry simplification at three levels of detail.
  - The lower Karnaphuli course (Kalurghat → mouth at Patenga) was hand-entered from documented reference points, because it is absent from Natural Earth at this scale. It is labelled "simplified" in the project.
  - All boundaries, routes and historical influence zones are schematic and approximate. The credits state this.

## 3. Fonts (SIL Open Font License 1.1)

| Font | Source | Licence file |
|---|---|---|
| Noto Serif Bengali (variable) | https://github.com/google/fonts/tree/main/ofl/notoserifbengali | `OFL-NotoSerifBengali.txt` |
| Hind Siliguri 400/500/600/700 | https://github.com/google/fonts/tree/main/ofl/hindsiliguri | `OFL-Hind.txt` |
| Inter Medium/SemiBold | Debian package `fonts-inter`, from https://github.com/rsms/inter | `Inter-copyright-OFL.txt` |

The OFL permits embedding fonts in rendered video and redistributing the font files together with their licence. The font files are in `ASSETS/fonts/` and `EDITABLE_PROJECT/src/fonts/`.

## 4. Music, ambience and sound effects

All of these are original and synthesised by `EDITABLE_PROJECT/tools/audio.py`, using numpy/scipy DSP:
- Karplus-Strong plucked drone
- Bansuri-like flute motif in D major pentatonic
- Additive pads
- Synthesised dhol
- Noise-based waves, wind, birds, crickets, rail, steam whistle, aircraft, radio static and ship horn

No samples or third-party recordings were used. Copyright in these sounds belongs to the production, with no third-party licence obligations.

## 5. Software (all free / open source)

| Tool | Licence | Use |
|---|---|---|
| Chromium (headless) + Playwright | BSD / Apache-2.0 | Deterministic frame rendering of the HTML5 Canvas 2D composition |
| FFmpeg (libx264, AAC) | LGPL/GPL | Encoding, muxing, QC measurements |
| Python 3, numpy, scipy, pyloudnorm, shapely | BSD / MIT | Alignment, audio synthesis and mix, loudness, geo processing |
| sherpa-onnx + Whisper-small int8 (k2-fsa release) | Apache-2.0 / MIT | Verification-only phonetic check of the VO alignment. Not used to generate content. |
| Node.js | MIT | Render driver and local file server |

## 6. Historical sources (from the Production Bible source register and the script)

These are the references behind on-screen dates, qualifiers and transparency notes. They were not re-fetched during production, because the environment blocks those hosts; the Bible's verified notes were followed.

1. Banglapedia, *Chittagong Port*: https://en.banglapedia.org/index.php?lang=en&title=Chittagong_Port. Supports the 1760 cession, the 1887 Act and the 1888 Port Commissioners.
2. Banglapedia, *Ibn Battuta*: https://en.banglapedia.org/index.php/Ibn_Battuta. Supports the arrival at Sudkawan on 9 July 1346.
3. R. M. Eaton, *The Rise of Islam and the Bengal Frontier, 1204–1760* (UC Press): https://publishing.cdlib.org/ucpressebooks/view?docId=ft067n99v9. Supports the Mughal capture on 26 January 1666.
4. *Portuguese Settlements in Eastern Bengal: Chittagong, 1537*: https://bibliotecaparticular.casafernandopessoa.pt/9-13/2/9-13_master/9-13_PDF/9-13_0001_1-186_t24-C-R0150.pdf
5. Chittagong Port Authority, *History and Development of Chittagong Port* (PDF, CPA / Ministry object storage; full link in the Production Bible §10).
6. Government of India, *Dictionary of Martyrs*, Vol. 4: https://www.culture.gov.in/files/inline-documents/Martyrs_Vol_4_06_03_2019_6.pdf
7. Banglapedia, *Datta, Kalpana*: https://en.banglapedia.org/index.php?title=Datta%2C_Kalpana
8. Indian Navy, *The Naval Journey of India*, Book 2: https://indiannavy.gov.in/sites/default/themes/indiannavy/images/pdf/The%20Naval%20Journey%20of%20India_Book%202_7%20in%20x%209.5%20in.pdf
9. Muktijuddho.org, Kalurghat broadcast account: https://muktijuddho.org/en/history/09-ponchishe-march-er-raat/8/
10. The Daily Star, Swadhin Bangla Betar Kendra: https://www.thedailystar.net/node/2066373
11. BSS, Karnaphuli Tunnel inauguration: https://www.bssnews.net/news-flash/155182
12. SMEC, Karnaphuli River Tunnel: https://www.smec.com/bd/project/the-karnaphuli-river-tunnel/
13. Tourism Directory of Bangladesh, *Naming History* (secondary source): https://www.thebangladesh.net/chittagong-naming-history.html
14. Banglapedia, *Laldighi* (Jabbar's Boli Khela): https://en.banglapedia.org/index.php/Laldighi
15. Wikipedia:
    - *History of Chittagong*: https://en.wikipedia.org/wiki/History_of_Chittagong
    - *Chittagong armoury raid*: https://en.wikipedia.org/wiki/Chittagong_armoury_raid
    - *Karnaphuli Tunnel*: https://en.wikipedia.org/wiki/Karnaphuli_Tunnel

## 7. How the Bible's fact-check register was applied

The supplied narration could not be re-recorded, so corrections were applied in the on-screen text, cards and notes. The narration was left as recorded.

| Claim (script / VO) | Bible status | What the film does |
|---|---|---|
| Arab traders in the 9th century | QUALIFY | Card "নবম শতক থেকে — আরব বণিকদের বাণিজ্যিক যোগাযোগ ও উপস্থিতি" (contact and presence, not founding of the port) |
| Ibn Battuta, 1346 | CONFIRMED | Card "৯ জুলাই ১৩৪৬" (Sudkawan named), with the tag "যাত্রাপথ সরলীকৃত…" on the itinerary |
| Zheng He's fleet anchored at Chattogram | HOLD | No Ming ship or fleet is depicted. Card states "চেং হো নিজে চট্টগ্রামে এসেছিলেন কি না — অনিশ্চিত". The VO sentence remains, because removing it would break the narration flow; this is flagged in the report. |
| Portuguese 1528 | CORRECT | Card shows **১৫৩৭** with the tag "সংশোধিত তারিখ — ন্যারেশনে ১৫২৮". The credits repeat the correction. |
| Mughal conquest 1666 | CONFIRMED | Card "২৬ জানুয়ারি ১৬৬৬" |
| 1760 cession | CONFIRMED | Document/seal sequence dated 1760 |
| Modern port 1887 | QUALIFY | Card "১৮৮৭ · ১৮৮৮" with "২৫ এপ্রিল ১৮৮৮: আইন কার্যকর, বন্দর কমিশনারদের কার্যক্রম শুরু" |
| 12 martyrs at Jalalabad | QUALIFY | Card "শহীদের সংখ্যা সূত্রভেদে ভিন্ন (ন্যারেশনে ১২)" |
| Pahartali club, 1932 | DATE QUALIFY | Card "সেপ্টেম্বর ১৯৩২" with the tag "তারিখ সূত্রভেদে ২৩/২৪ সেপ্টেম্বর" |
| Surya Sen executed 12 Jan 1934 | CONFIRMED | Card "১২ জানুয়ারি ১৯৩৪". Memorial is shown with candles only, with no portrait. |
| Kalurghat declaration 26/27 March | QUALIFY | Separate cards for 26 and 27 March, plus a fact note on the multiple broadcasts and speakers |
| Operation Jackpot | DATE QUALIFY | Card "১৫–১৬ আগস্ট ১৯৭১" with the tag "চট্টগ্রামের তারিখ সূত্রভেদে ১৫/১৬ আগস্ট". Illustrated without approach routes or operational detail. |
| Tunnel 3.32 km, 2023 | CONFIRMED | Card "২৮ অক্টোবর ২০২৩ … ৩.৩২ কিমি" |
| Boli khela 1909 | QUALIFY | Card "১৯০৯ থেকে" with the tag "প্রচলিত তথ্য" |
| "Commercial capital" | Epithet | On-screen: "‘বাণিজ্যিক রাজধানী’ — প্রচলিত অভিধা, আইনগত উপাধি নয়" |
| Names, lamp/legend | Folklore | "লোককথা · প্রচলিত কাহিনি" label. Fact note: "নামগুলো সব সময় এক-পর-এক বদলায়নি; কিছু নাম একই সময়ে ভিন্ন ভাষাভাষীদের মধ্যে প্রচলিত ছিল।" |

## 8. Image transparency

Every picture in the film is an original 2D vector illustration or map drawn in code. None is presented or captioned as archival. The credits include a transparency page stating that all illustrations are symbolic reconstructions.
