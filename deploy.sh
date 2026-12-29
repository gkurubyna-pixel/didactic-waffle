#!/bin/zsh
# 깃헙 페이지와 클라우드플레어에 같은 커밋을 올리고, 두 곳의 모든 파일을 대조한다.
#   ./deploy.sh        올리고 대조      ./deploy.sh check   대조만
set -euo pipefail
cd "${0:A:h}"
CF=https://gusan-campus.pages.dev
GH=https://gkurubyna-pixel.github.io/didactic-waffle/public
if [[ ${1:-} != check ]]; then
  [[ $(git branch --show-current) == main ]] || { echo 'main 가지에서 실행하세요.'; exit 1; }
  python3 build.py
  [[ -z $(git status --porcelain) ]] || { echo '커밋하지 않은 변경이 있습니다. 확인하고 커밋한 뒤 다시 실행하세요.'; exit 1; }
  git push --atomic origin main main:campus-site
  # campus-site는 클라우드플레어 운영 배포에 쓰는 이름이다. 내용은 늘 main과 같다.
  npx --yes wrangler pages deploy public --project-name gusan-campus --branch campus-site --commit-hash "$(git rev-parse HEAD)"
fi
compare(){  # 다른 파일 이름만 출력한다
  export SITE=$1 TICK=$(date +%s)
  (cd public && find . -type f ! -name _headers ! -name '.*' | sed 's|^\./||' | xargs -P 8 -I{} sh -c \
    'curl -fsSL --max-time 30 "$SITE/$1?v=$TICK" 2>/dev/null | cmp -s - "$1" || echo "$1"' _ {})
}
for site in $CF $GH; do
  for try in {1..12}; do
    diff=$(compare $site)
    [[ -z $diff ]] && { echo "일치: $site"; break; }
    [[ $try == 12 || ${1:-} == check ]] && { echo "다름: $site"; echo "$diff"; exit 1; }
    sleep 10
  done
done
