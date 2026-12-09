# 장주원 웹 개발자 포트폴리오

웹 개발 경력과 프로젝트를 소개하는 정적 사이트입니다. [운영 사이트](https://joowon-jang.github.io/portfolio/)

## 로컬 실행

저장소 루트에서 파이썬 3로 실행합니다.

```sh
python3 -m http.server 8080
```

[로컬 사이트](http://localhost:8080/)

## 수정과 배포

- 콘텐츠는 `js/data.js`에서 관리합니다.
- 콘텐츠·화면·스타일을 수정한 뒤 `node scripts/sync-home.mjs`를 실행합니다. `--check`를 붙이면 파일을 수정하지 않고 확인합니다.
- `main`에 변경 사항을 올리면 깃허브 페이지에서 저장소 루트를 자동 배포합니다.
