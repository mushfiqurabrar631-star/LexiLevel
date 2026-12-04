#!/usr/bin/env bash
# Full rebuild of the final MP4 from the editable project.
#   bash tools/render_all.sh [WORKDIR]       (run from EDITABLE_PROJECT/)
# 1) renders 4 video segments in parallel (high-quality intermediates)
# 2) concatenates them losslessly
# 3) final encode: 1920x1080p25 H.264 High, yuv420p, Rec.709 tags, AAC-LC 48 kHz, +faststart
set -euo pipefail
cd "$(dirname "$0")/.."
WORK=${1:-render_tmp}
mkdir -p "$WORK"
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
DUR=$(python3 -c "import json;print(json.load(open('data/timeline.json'))['duration'])")
B=$(python3 -c "d=$DUR;print(' '.join(str(round(d*k/4*25)/25) for k in range(5)))")
read -r b0 b1 b2 b3 b4 <<<"$B"
i=0; pids=()
for pair in "$b0 $b1" "$b1 $b2" "$b2 $b3" "$b3 $b4"; do
  set -- $pair
  node tools/render.js --start "$1" --end "$2" --out "$WORK/seg$i.mp4" --crf 14 > "$WORK/log$i.txt" 2>&1 & pids+=($!)
  i=$((i+1))
done
for p in "${pids[@]}"; do wait "$p" || echo "segment $p exited $? (see $WORK/log*.txt)"; done
printf "file 'seg%d.mp4'\n" 0 1 2 3 > "$WORK/list.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$WORK/list.txt" -c copy "$WORK/video_master.mp4"
[ -f audio/final_mix_48k.wav ] || python3 tools/audio.py ../ASSETS/voiceover/VO_master_supplied.wav audio
# two-pass ~2.0 Mb/s video (keeps the file < 100 MB for git hosting) + AAC 192k
VOPTS=(-c:v libx264 -preset slow -profile:v high -level 4.1 -pix_fmt yuv420p -b:v 2000k -maxrate 4000k -bufsize 8000k
       -x264-params "keyint=50:min-keyint=25" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
ffmpeg -y -v error -i "$WORK/video_master.mp4" -map 0:v:0 "${VOPTS[@]}" -pass 1 -passlogfile "$WORK/x264" -an -f null /dev/null
ffmpeg -y -v error -i "$WORK/video_master.mp4" -i audio/final_mix_48k.wav -map 0:v:0 -map 1:a:0 \
  "${VOPTS[@]}" -pass 2 -passlogfile "$WORK/x264" \
  -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart -metadata title="চট্টগ্রাম: সাগর, পাহাড় ও নদীর ইতিহাস" -metadata:s:a:0 language=ben \
  -shortest ../Chittagong_History_Documentary_FINAL.mp4
echo "done: ../Chittagong_History_Documentary_FINAL.mp4"
