#!/usr/bin/env python3
"""src/의 소스로 public/(홈페이지)과 방마다의 소스 묶음(zip)을 만든다.  실행: python3 build.py"""
import base64, html, json, pathlib, shutil, sys, zipfile
여기 = pathlib.Path(__file__).resolve().parent
S, P = 여기 / 'src', 여기 / 'public'
sys.path.insert(0, str(S)); sys.dont_write_bytecode = True
from rooms import 방
읽기 = lambda p: (S / p).read_text(encoding='utf-8')
목록 = json.loads(읽기('rooms/catalog.json'))
공통 = ['js/three.min.js', 'js/room-tools.js', 'js/motion.js', 'js/student.js']
끝 = ['js/engine.js']
def 안전(t): return t.replace('</', '<\\/')          # <script> 안에서도 깨지지 않게
def 자료(id, 함께):
    """방 자료를 js로 싼다. 서버 없이 파일을 더블클릭해도 열리게 하려는 것."""
    r = ['// 방 자료: data = [장면 마디, 충돌 상자, 옮길 수 있는 물건, 방 기능 자료]. 단위는 m.',
         'window.GusanRoom={', 'id:' + json.dumps(id) + ',',
         'rooms:' + json.dumps({k: 목록[k] for k in 함께}, ensure_ascii=False) + ',']
    그림 = S / f'rooms/{id}.png'
    if 그림.exists(): r.append('texture:"data:image/png;base64,' + base64.b64encode(그림.read_bytes()).decode() + '",')
    if id == 'broadcast_room': r.append('studio:' + 안전(json.dumps(읽기('broadcast_pc.html'), ensure_ascii=False)) + ',')
    return '\n'.join(r + ['data:' + 읽기(f'rooms/{id}.json').strip(), '}', ''])
def 쪽(id, 앞, 묶음):
    _, 기능, 활동, _ = 방[id]
    js = 공통 + [f'data/{id}.js'] + [f'features/{f}.js' for f in 기능] + ['activities/core.js'] + [f'activities/{a}.js' for a in 활동] + 끝
    t = 읽기('room.html')
    for a, b in {'이름': html.escape(목록[id]['name']), '앞': 앞, '홈숨김': ' hidden' if 묶음 else '',
                 '스크립트': '\n'.join(f'<script src="{앞}{f}"></script>' for f in js)}.items(): t = t.replace('{{' + a + '}}', b)
    return t, js
def 크기(m):      # 복도가 붙은 방은 복도를 뺀 크기
    w, d = m.get('room', (m['width'], m['depth']))
    return f"{w:g} × {d:g}" + (f" × {m['height']:g}" if 'height' in m else '') + ' m' + (f" · {m['unitsNote'] + ' ' if 'unitsNote' in m else ''}{m['units']:g}칸" if 'units' in m else '')
def 설명(id, js):
    m = 목록[id]; _, 기능, 활동, 소개 = 방[id]
    표 = {'js/three.min.js': '3D 라이브러리(three.js, MIT)', 'js/room-tools.js': '방 기능 버튼 틀', 'js/student.js': '학생 캐릭터(교복·체육복)', 'js/motion.js': '걷기·달리기 동작 계산',
         'js/engine.js': '이동·충돌·카메라 공통 엔진', f'data/{id}.js': '방 자료: 가구 위치·크기·색', 'activities/core.js': '체험 활동 공통 틀'}
    return '\r\n'.join([f"구산고 가상 캠퍼스 · {m['name']}", '', 'index.html을 더블클릭하면 열립니다. 크롬이나 엣지를 쓰세요. 인터넷이 없어도 됩니다.', '',
        f'크기(가로 × 세로 × 높이): {크기(m)}', f'할 수 있는 것: {소개}', '', '[파일]'] +
        [f"{f}  -  {표.get(f, '이 방의 장비와 가구 동작' if f.startswith('features') else '이 방의 체험 활동(Z 키)')}" for f in js] +
        ['', '[고치기]', f'- 가구 위치, 크기, 색: data/{id}.js  (한 줄이 물건 한 묶음, 상자 하나는 [x, y, z, 가로, 세로, 높이, 색, 모양])',
         '- 캐릭터 옷 색: js/student.js 맨 위', '', '[조작]', 'WASD 이동, 마우스 끌기 시선, E 집기/놓기, Z 체험 활동, 1~4 시점, R 처음으로', '',
         '만든이 · 2026학년도 구산고 창체동아리 · CORE', 'three.js는 MIT 라이선스입니다(js/THREE-LICENSE.txt).', ''])
def 묶기(이름, 파일):
    with zipfile.ZipFile(P / 'download' / f'{이름}.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for k, v in sorted(파일.items()):
            i = zipfile.ZipInfo(f'{이름}/{k}', (2026, 12, 28, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
            z.writestr(i, v if isinstance(v, bytes) else v.encode('utf-8'))
def 만들기():
    if P.exists(): shutil.rmtree(P)
    (P / 'download').mkdir(parents=True); (P / 'room').mkdir(); (P / 'data').mkdir()
    for d in ('js', 'features', 'activities', 'img', 'font'): shutil.copytree(S / d, P / d, ignore=shutil.ignore_patterns('.*'))
    for f in ('room.css', 'site.css', 'site.js'): shutil.copy(S / f, P / f)
    라이선스 = 읽기('js/THREE-LICENSE.txt'); 전체 = {}; 카드 = []
    for id in 방:
        짝 = {'classroom': 'clinic', 'clinic': 'classroom'}.get(id)
        t, js = 쪽(id, '../', False); (P / 'room' / f'{id}.html').write_text(t, encoding='utf-8')
        (P / 'data' / f'{id}.js').write_text(자료(id, [id] + ([짝] if 짝 else [])), encoding='utf-8')
        t, js = 쪽(id, '', True)
        묶음 = {f: (자료(id, [id]) if f.startswith('data/') else 읽기(f)) for f in js}
        묶음 |= {'index.html': t, 'room.css': 읽기('room.css'), 'README.txt': '\ufeff' + 설명(id, js), 'js/THREE-LICENSE.txt': 라이선스}
        묶기(id, 묶음); 전체 |= {f'{id}/{k}': v for k, v in 묶음.items()}
        m = 목록[id]; kb = (P / 'download' / f'{id}.zip').stat().st_size / 1024
        카드.append(f'''<article class="card" data-type="{방[id][0]}"><a class="art" href="room/{id}.html"><img src="img/{id}.jpg" alt="{m['name']} 가상 공간 화면" loading="lazy" width="640" height="360"></a>
<div class="card-copy"><h3 class="card-top">{m['name']}</h3><p class="card-desc">{방[id][3]}</p><p class="size">{크기(m)}</p>
<div class="acts"><a href="room/{id}.html">둘러보기</a><a class="get" href="download/{id}.zip" download>소스 받기 <small>{kb:.0f}KB</small></a></div></div></article>''')
    전경 = {'index.html': 읽기('exterior.html').replace('{{앞}}', '').replace('{{홈숨김}}', ' hidden'), 'js/exterior.js': 읽기('js/exterior.js'), 'js/exterior-map.js': 읽기('js/exterior-map.js'), 'js/three.min.js': 읽기('js/three.min.js'), 'js/THREE-LICENSE.txt': 라이선스,
        'README.txt': '\ufeff' + '\r\n'.join(['구산고 가상 캠퍼스 · 학교 전경', '', 'index.html을 더블클릭하면 열립니다. 끌어서 돌리고 휠로 확대합니다.', '', '벽·지붕 색과 층 높이는 js/exterior.js 맨 위 [색] 표에서, 건물 위치와 크기는 [건물] 표에서 고칩니다.', '평면은 드론 수직 사진에서 잰 값이고, 층 구성은 2026학년도 배치도를 따랐습니다.', '', '만든이 · 2026학년도 구산고 창체동아리 · CORE', 'three.js는 MIT 라이선스입니다.', '주변 도로와 건물(js/exterior-map.js): (c) OpenStreetMap contributors, ODbL 1.0  https://www.openstreetmap.org/copyright', ''])}
    묶기('exterior', 전경); 전체 |= {f'exterior/{k}': v for k, v in 전경.items()}
    (P / 'exterior.html').write_text(읽기('exterior.html').replace('{{앞}}', '').replace('{{홈숨김}}', ''), encoding='utf-8')
    학생페이지 = 읽기('student.html')
    (P / 'student.html').write_text(학생페이지.replace('{{돌아가기}}', '<a href="index.html#spaces">← 공간 목록</a>'), encoding='utf-8')
    학생 = {f'js/{k}': 읽기(f'js/{k}') for k in ('student.js', 'motion.js', 'three.min.js', 'THREE-LICENSE.txt')}
    학생['index.html'] = 학생페이지.replace('{{돌아가기}}', '')
    학생['README.txt'] = """구산고 가상 캠퍼스 · 교복과 학생 모습
압축을 풀고 index.html을 열어 주세요. 인터넷 없이도 실행됩니다.
화면을 좌우로 끌면 학생이 회전합니다. 아래 버튼으로 옷과 머리, 체형을 바꾸고 걸어 볼 수 있습니다.
js/student.js에서 교복과 체육복 색상, 머리와 체형을 설정합니다.
js/motion.js는 걷기와 달리기 동작을 계산합니다.
three.js는 MIT 라이선스입니다(js/THREE-LICENSE.txt).
만든이 · 2026학년도 구산고 창체동아리 · CORE
"""
    묶기('student', 학생)
    전체 |= {f'student/{k}': v for k, v in 학생.items()}
    묶기('gusan-3d-all', 전체)
    크 = lambda n: f"{(P / 'download' / (n + '.zip')).stat().st_size / 1048576:.1f}MB"
    카드.insert(0, f'''<article class="card" data-type="전경"><a class="art" href="exterior.html"><img src="img/exterior.jpg" alt="학교 전경 화면" width="640" height="360"></a>
<div class="card-copy"><h3 class="card-top">학교 전경</h3><p class="card-desc">하늘에서 학교 한 바퀴 돌아보기</p><p class="size">건물 5개 동, 운동장, 주변 마을</p>
<div class="acts"><a href="exterior.html">둘러보기</a><a class="get" href="download/exterior.zip" download>소스 받기 <small>{(P / 'download/exterior.zip').stat().st_size / 1024:.0f}KB</small></a></div></div></article>''')
    t = 읽기('index.html').replace('{{학생크기}}', f"{(P / 'download/student.zip').stat().st_size / 1024:.0f}KB").replace('{{카드}}', '\n'.join(카드)).replace('{{수}}', str(len(방))).replace('{{카드수}}', str(len(카드))).replace('{{전체크기}}', 크('gusan-3d-all'))
    (P / 'index.html').write_text(t, encoding='utf-8')
    # 클라우드플레어 페이지 설정: 응답 머리글과 없는 주소 화면
    (P / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: SAMEORIGIN\n', encoding='utf-8')
    (P / '404.html').write_text('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>없는 주소</title><body style="font:600 18px system-ui;text-align:center;padding:20vh 20px"><p>없는 주소입니다.</p><a href="/">처음으로</a></body></html>', encoding='utf-8')
    print('만듦:', len(방), '개 방, 전체 묶음', 크('gusan-3d-all'))
if __name__ == '__main__': 만들기()
