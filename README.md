# 구산고 3D 교실

구산고등학교 특별실 14곳과 학교 전경의 3D 소스를 나누는 홈페이지.

[3D 교실 둘러보기](https://gkurubyna-pixel.github.io/didactic-waffle/public/) · [학교 전경과 운동장 보기](https://gkurubyna-pixel.github.io/didactic-waffle/public/exterior.html)

## 받기

초록색 **Code** 단추 → **Download ZIP**을 누르고, 압축을 푼 뒤 `public/index.html`을 더블클릭한다. 인터넷이 없어도 열린다.
방 하나만 필요하면 [`public/download/`](public/download)에서 그 방의 zip을 받는다.

## 고치기


- `src/` 고치는 곳. `src/js/exterior.js`는 학교 전경, `src/rooms/`는 방 자료, `src/js/student.js`는 캐릭터
- `python3 build.py` 를 실행하면 `public/`(홈페이지와 방별 묶음 zip)이 새로 만들어진다
- `public/index.html`을 더블클릭하면 바로 보인다
- 공개는 클라우드플레어 페이지에 `public/` 폴더만 올린다: `npx wrangler pages deploy public --project-name <이름>`

three.js는 MIT 라이선스, 주변 지도는 © OpenStreetMap contributors (ODbL)를 따른다.
