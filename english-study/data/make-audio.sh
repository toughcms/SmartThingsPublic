#!/bin/bash
# 맥에서 실행: site/audio-list.txt 의 문장을 원어민 여성 음성(Samantha)으로 녹음해 audio/<키>.m4a 로 저장합니다.
# 사용법: bash make-audio.sh <audio-list.txt 경로> <저장 폴더>   (남성 음성: MALE_VOICE=Alex)
# 이미 있는 파일은 건너뛰므로 여러 번 실행해도 됩니다.
set -u
LIST="$1"; OUT="$2"; VOICE="${VOICE:-Samantha}"; MALE_VOICE="${MALE_VOICE:-Alex}"
mkdir -p "$OUT"
TMP="$(mktemp -d)"
export OUT VOICE MALE_VOICE TMP
one() {
  key="${1%%$'\t'*}"; text="${1#*$'\t'}"; v="$VOICE"
  # 세 번째 칸이 MALE 이면 남성 음성으로 녹음 (영화·드라마 대본의 남자 인물)
  case "$text" in *$'\t'MALE) text="${text%$'\t'MALE}"; v="$MALE_VOICE";; esac
  [ -s "$OUT/$key.m4a" ] && return 0
  say -v "$v" -r 165 -o "$TMP/$key.aiff" -- "$text" &&
  afconvert -f m4af -d aac -b 32000 -c 1 "$TMP/$key.aiff" "$OUT/$key.m4a" && rm -f "$TMP/$key.aiff"
}
export -f one
tr -d '\r' < "$LIST" | grep -v '^$' | tr '\n' '\0' | xargs -0 -P 8 -I{} bash -c 'one "$1"' _ {}
rmdir "$TMP" 2>/dev/null
echo "done: $(ls "$OUT" | grep -c '\.m4a$') files"
