#!/usr/bin/env bash
# =============================================================================
#  Encrypt the demo video into AES-128 HLS (1080p / 720p / 480p)
#
#  Usage:  scripts/encrypt-demo-video.sh <source-video.mp4>
#
#  Output (git-ignored, never commit it):
#    video-build/demo/v1/master.m3u8
#    video-build/demo/v1/{1080p,720p,480p}/index.m3u8 + seg_###.ts  (encrypted)
#    video-build/demo/v1/poster.jpg
#    video-build/key.hex        AES-128 key (reused on re-runs)
#    video-build/secrets.env    VIDEO_KEY_HEX + VIDEO_TOKEN_SECRET for the SERVER .env
#
#  Upload video-build/demo/ to Hostinger public_html/demo/ (once).
#  Put the two lines from video-build/secrets.env into public_html/.env ONLY.
# =============================================================================
set -euo pipefail

SRC="${1:-}"
if [[ -z "$SRC" || ! -f "$SRC" ]]; then
  echo "Usage: $0 <source-video.mp4>" >&2
  exit 1
fi
command -v ffmpeg >/dev/null || { echo "ffmpeg not found (brew install ffmpeg)" >&2; exit 1; }
command -v openssl >/dev/null || { echo "openssl not found" >&2; exit 1; }

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/video-build"
OUT="$BUILD/demo/v1"

mkdir -p "$BUILD"
rm -rf "$OUT"
mkdir -p "$OUT/1080p" "$OUT/720p" "$OUT/480p"

# --- Key + token secret (reused if they already exist) ------------------------
[[ -f "$BUILD/key.hex" ]] || openssl rand -hex 16 > "$BUILD/key.hex"
KEY_HEX="$(tr -d '\n' < "$BUILD/key.hex")"
echo -n "$KEY_HEX" | xxd -r -p > "$BUILD/enc.key"

if [[ -f "$BUILD/secrets.env" ]] && grep -q '^VIDEO_TOKEN_SECRET=' "$BUILD/secrets.env"; then
  TOKEN_SECRET="$(sed -n 's/^VIDEO_TOKEN_SECRET=//p' "$BUILD/secrets.env")"
else
  TOKEN_SECRET="$(openssl rand -hex 32)"
fi
printf 'VIDEO_KEY_HEX=%s\nVIDEO_TOKEN_SECRET=%s\n' "$KEY_HEX" "$TOKEN_SECRET" > "$BUILD/secrets.env"
chmod 600 "$BUILD/key.hex" "$BUILD/enc.key" "$BUILD/secrets.env"

# Key info file: line 1 = key URI written into playlists (video.php replaces it),
# line 2 = local key file, line 3 = IV.
printf 'KEY_URI\n%s\n%s\n' "$BUILD/enc.key" "$(openssl rand -hex 16)" > "$BUILD/keyinfo"

# --- Encode + encrypt -----------------------------------------------------------
echo "Encoding $SRC -> $OUT (this takes a few minutes)..."
ffmpeg -hide_banner -loglevel warning -stats -y \
  -hwaccel videotoolbox -i "$SRC" \
  -filter_complex "[0:v]split=3[a][b][c];[a]scale=-2:1080[v1080];[b]scale=-2:720[v720];[c]scale=-2:480[v480]" \
  -map "[v1080]" -map "[v720]" -map "[v480]" -map 0:a:0 -map 0:a:0 -map 0:a:0 \
  -c:v libx264 -preset fast -profile:v high -pix_fmt yuv420p \
  -g 60 -keyint_min 60 -sc_threshold 0 \
  -b:v:0 5000k -maxrate:v:0 5350k -bufsize:v:0 7500k \
  -b:v:1 2800k -maxrate:v:1 3000k -bufsize:v:1 4200k \
  -b:v:2 1200k -maxrate:v:2 1300k -bufsize:v:2 1800k \
  -c:a aac -b:a 128k -ac 2 \
  -f hls -hls_time 6 -hls_playlist_type vod -hls_flags independent_segments \
  -hls_key_info_file "$BUILD/keyinfo" \
  -hls_segment_filename "$OUT/%v/seg_%03d.ts" \
  -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0,name:1080p v:1,a:1,name:720p v:2,a:2,name:480p" \
  "$OUT/%v/index.m3u8"

# ffmpeg writes master.m3u8 next to the variant folders' parent or inside one of
# them depending on version; normalise it to $OUT/master.m3u8.
if [[ ! -f "$OUT/master.m3u8" ]]; then
  FOUND="$(find "$OUT" -name master.m3u8 | head -1)"
  [[ -n "$FOUND" ]] && mv "$FOUND" "$OUT/master.m3u8"
fi

# --- Poster ---------------------------------------------------------------------
ffmpeg -hide_banner -loglevel error -y -ss 5 -i "$SRC" -frames:v 1 \
  -vf "scale=1280:-2" -q:v 3 "$OUT/poster.jpg"

rm -f "$BUILD/keyinfo"

echo
echo "Done. Output: $OUT ($(du -sh "$OUT" | cut -f1))"
echo "Add these two lines to the SERVER .env (public_html/.env) only:"
echo "  (stored in $BUILD/secrets.env — never commit them)"
