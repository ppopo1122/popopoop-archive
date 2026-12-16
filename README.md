# 똥겜녀 게임 아카이브

포포가 직접 플레이한 게임의 티어표와 리뷰를 공개하는 GitHub Pages용 정적 사이트입니다. 방송용 `popopoop`과 별도 프로젝트이며 원본 앱이나 회차 파일에 쓰지 않습니다.

## 포함된 기능

- SS~F 티어표, 키보드 포커스/마우스 툴팁
- 게임명·장르·한줄평 검색, 티어·장르·추천 여부 필터
- 최신 플레이순·평점순·티어순·이름순 정렬
- 게임별 상세 리뷰, 항목별 점수, 플레이 시간, Steam 링크
- 게임별 공유 주소, 여러 번 플레이한 게임의 이전 리뷰
- 모바일 화면과 키보드 접근 지원

## 데이터 업데이트

Windows에서 `update-archive.bat`을 실행하거나 다음 명령을 실행합니다. Node.js 22 이상을 권장하며 외부 패키지 설치는 필요하지 않습니다.

```sh
node --test tests/*.test.mjs
node scripts/build.mjs
```

기본 원본 위치는 형제 폴더 `../popopoop/data/sessions`입니다. 다른 위치라면 `node scripts/build.mjs --source="회차 폴더의 절대 경로"`를 사용하세요.

완료된 평가 기록에서 공개 필드만 선택해 `public/archive.json`과 `docs/`를 생성합니다. 채팅 참여자, 연동 설정, 미선정 후보, 원본 회차 파일은 포함하지 않습니다. 최신 회차의 티어 배치를 반영하고 리뷰 본문은 직접 작성한 내용을 그대로 보존합니다. Steam 평가와 가격은 원본에 기록된 시점의 값입니다.

## 미리보기

```sh
node scripts/preview.mjs
```

`http://127.0.0.1:8790`을 엽니다. 방송용 서버의 8787 포트와 별개입니다.

## GitHub Pages

새 저장소 이름은 `popopoop-archive`입니다. 프로젝트를 `main` 브랜치에 올린 뒤 저장소 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 선택합니다. 포함된 워크플로가 공개 데이터 스냅샷을 검사하고 배포합니다. GitHub Actions에서는 로컬 방송 폴더를 읽지 않습니다.

Actions 대신 **Deploy from a branch → main → /docs**를 선택해도 됩니다. 두 방식 중 하나만 사용합니다.

`publish-archive.bat`을 실행하면 테스트, 데이터 업데이트, GitHub 푸시까지 진행합니다. GitHub Pages 배포가 완료되면 사이트가 갱신됩니다. 기존 GitHub 로그인을 이용하며 인증 정보는 파일에 저장하지 않습니다. 방송용 앱의 기존 공유 사이트 업데이트 버튼은 이 새 저장소와 연결되어 있지 않습니다.

메인 오른쪽에는 프로필과 가장 최근의 플레이 게임이 표시됩니다. 프로필 사진은 `public/assets/`에 넣고 `public/profile.json`의 `avatar` 경로를 수정합니다. 기본 이미지는 기존 로고입니다. 새 회차를 가져오면 최근 게임은 자동으로 변경됩니다.

게임별 링크는 `/#game/steam-123`처럼 해시 주소를 사용하므로 GitHub Pages에서도 새로고침과 직접 접근이 가능합니다. 기본적으로 로그인·관리자 편집·방송모드·투표·긴급탈출·댓글 기능이 없는 읽기 전용 사이트입니다.
