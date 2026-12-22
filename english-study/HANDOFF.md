# 영어 공부 웹앱 — 맥미니 작업 안내

사이트: https://study.bluezone.synology.me (Synology NAS `/web/study`)

## 구조
- `site/` — 웹앱 (index.html, app.js, style.css, sw.js, data.js, ipa.js, scripts.js, audio-list.txt)
- `data/build.py` — 데이터 → site/data.js, scripts.js, audio-list.txt 생성 (pip: wordfreq)
- `data/build_ipa.py` — 발음기호 → site/ipa.js 생성 (pip: cmudict)
- 맥의 `~/Desktop/Claude/study` — 녹음 스크립트 `make-audio.sh`와 녹음된 음성 `audio/*.m4a`

## 배포 순서
1. 코드 수정 → `python3 data/build.py && python3 data/build_ipa.py`
2. index.html의 `?v=` 숫자와 sw.js의 `CACHE` 이름을 하나씩 올리기
3. 맥에서 NAS 연결: `open 'smb://192.168.0.79/web'` → `/Volumes/web/study`
4. 바뀐 파일을 `~/Desktop/Claude/study`에 복사
5. 새 음성 녹음 (이미 있는 파일은 건너뜀):
   `touch .stamp && caffeinate -i env MALE_VOICE='Reed (영어(미국))' bash make-audio.sh audio-list.txt audio`
6. 새 음성 NAS로: `find audio -newer .stamp -name '*.m4a' -exec cp -n {} /Volumes/web/study/audio/ \;`
7. 바뀐 파일을 `/Volumes/web/study/`에 복사 (index.html은 마지막에)
8. 확인:
   - 빠진 음성 0개: `cut -f1 audio-list.txt | while read k; do [ -s "/Volumes/web/study/audio/$k.m4a" ] || echo "$k"; done | wc -l`
   - 버전: `curl -s https://study.bluezone.synology.me/ | grep -o 'app.js?v=[0-9]*'`

## 아직 NAS에 안 올라간 것 (2026-12-22)
- 발음기호 업데이트 (app.js v40, style v24, data v19, ipa v14, sw study-app-v43)
- 새 음성 약 1,290개 — 맥북에서 녹음 완료, 맥미니로 복사됨
- 맥미니에서 할 일: 위 7–8단계. 6단계는 `cut -f1 audio-list.txt`로 빠진 것만 NAS에 복사

## 규칙
- 예문·대본은 직접 새로 쓴 것만 (책·영상·가사 복사 금지)
- NAS 비밀번호를 파일이나 설정에 넣지 않기
