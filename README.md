# 리버시

끼우고 뒤집는 돌 놀이. 브라우저에서 바로 두고, 한 번 열면 인터넷 없이도 됩니다.

- 동물 상대 열 명, 둘이서, 귀 접어 주기, 시간 제한, 같은 주소로 만나 함께 두기
- 큰 실수를 짚어 주는 코치, 훈수, 자리마다 점수와 이유, 복기 성적표, 내 실수 문제집
- 강의 40강, 문제집, 오늘의 세 문제, 이름난 첫머리 58가지
- 내 기록과 배지, 기록 옮기기, 판 네 가지

## 구성

- `docs/index.html`: 완성본. 엔진, 그림, 글꼴까지 한 파일에 들어 있습니다.
- `engine/othello.c`: 엔진. `engine/build_web.sh`가 clang만으로 WebAssembly를 만듭니다. `engine/weights.h`는 `tools/train.c`가 자가 대국으로 처음부터 학습한 평가 표입니다.
- `web/`: 규칙(`rules.js`), 난이도(`brain.js`), 상대(`chars.js`), 대국 화면(`page.html`, `app.js`), 홈과 기록(`home.js`), 기보(`gibo.js`), 강의(`learn.js`), 함께 두기(`table.js`, `net.js`)
- `course/`: `node course/build_course.js`가 강의 장면을 조건으로 찾고 숫자를 엔진으로 계산합니다.
- `art/`: 판과 돌(`render_art.py`, `disc.c`), 아이콘(`icon.py`), 글꼴 줄이기(`fonts.py`). 화면 글을 고치면 `fonts.py`를 다시 돌립니다.
- `python3 build.py`: 모두 합치기

## 시험

- `gcc -O3 -march=native -w engine/othello.c -o ot && ./ot test && ./ot ffo test/ffo.txt 5`: 수의 개수, 전수 탐색 비교, 종반 문제
- `node test/levels.js 40`: 단계끼리 맞붙여 난이도 확인
- `node test/recs.js 25`: 추천 수를 끝까지 읽은 정답과 비교 (`25 4`는 네 배 느린 기기)
- `python3 test/trust.py 6`: 훈수대로만 두고 복기해 훈수, 코치, 복기가 같은 말을 하는지 확인
- `node tools/verify.js 4000`: 문제집 정답 다시 확인
- `node test/rules.js`: 화면 규칙과 엔진 규칙 대조, `python3 test/monkey.py 1 150 390 844`: 아무거나 누르기, `python3 test/net.py 9001`: 함께 두기 끝까지(먼저 `fake_broker.js`)
- `python3 test/words.py 12`: 설명, 훈수, 복기에 쓴 숫자를 다시 계산해 확인, `python3 test/back.py`: 뒤로 가기와 오프라인
- `python3 test/ui.py`, `grow.py`, `learn.py`, `sizes.py`: 실제 브라우저로 대국, 성장 기능, 강의, 화면 크기 확인

## 팔기 전에

- 함께 두기는 공개 중계 서버를 빌려 씁니다. 많은 사람이 쓰는 서비스라면 자체 서버로 바꾸세요(`web/net.js`의 `BROKERS`, `RELAYS`, `ICE`).
- '오델로(OTHELLO)'는 등록 상표이므로 상품 이름과 설명에 쓰지 않습니다.

## 여러 나라 말

한국어, 영어, 일본어, 중국어(간체)를 지원합니다. 처음에는 기기 언어를 따르고(지원하지 않는 언어면 영어), 첫 화면 아래와 설정에서 바꿀 수 있습니다.

- 원문은 한국어이고 코드에서 tr`…`로 감쌉니다. 사전은 `i18n/en.js`, `ja.js`, `zh.js`입니다.
- 글을 고치면 `node tools/keys.js --check`로 빠진 번역을 찾고, `python3 test/lang.py ja`로 모든 화면과 강의를 끝까지 넘겨 봅니다.
- 제목 글꼴은 일본어 Shippori Mincho B1, 중국어 Noto Serif SC(둘 다 OFL)입니다.
