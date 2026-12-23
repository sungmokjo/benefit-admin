# benefit-admin

혜택바로 운영자 화면입니다. 사용자 사이트(`yacha`)와 별도 사이트이고, 화면마다 주소가 따로 있습니다.
Vite + React 19(JavaScript) + React Router 7, 일반 CSS를 씁니다.

## 실행

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:5300
npm run lint
npm test                     # Node 내장 테스트 러너 (Node 22 이상)
npm run build                # 빌드 뒤 dist에 예시 모드 표식이 없는지 검사
```

## 환경변수

| 이름 | 설명 |
|---|---|
| `DEV_API_TARGET` | 개발 서버가 `/api`를 전달할 백엔드 주소(`/api/v1` 제외). localhost가 아니면 `https://`. 기본값 없음. 브라우저에 공개되지 않습니다 |
| `VITE_BASE_URL` | 백엔드를 직접 부를 때의 주소(`/api/v1` 제외). 비우면 같은 오리진의 `/api`. 아래 '배포 조건' 참고 |
| `VITE_ADMIN_MOCK` | `true`면 예시 모드(개발 서버에서만) |
| `VITE_KAKAO_CLIENT_ID`, `VITE_NAVER_CLIENT_ID` | 소셜 로그인 클라이언트 ID(공개 값). 비우면 해당 버튼이 '설정되지 않았어요'로 안내. client secret은 백엔드에만 둡니다 |
| `VITE_OAUTH_REDIRECT_URI` | 콜백 주소 덮어쓰기(같은 오리진의 `/oauth/callback`만). 보통 비웁니다 |
| `VITE_SERVICE_URL` | 상단 '서비스 화면 보기' 링크. 비우면 숨김 |

## 로그인

사용자 사이트와 같은 카카오·네이버 로그인을 씁니다. 관리자 전용 로그인은 없고, `members.role`이 `ADMIN`인 계정만 들어올 수 있습니다.

- 가입은 받지 않습니다. 사용자 사이트에서 먼저 가입한 뒤 DB에서 `UPDATE members SET role = 'ADMIN' WHERE id = ?;`로 지정합니다. 바꾼 뒤 다시 로그인하거나 최대 15분 뒤 토큰 재발급 때 반영됩니다.
- 카카오와 네이버는 서로 다른 회원입니다. 지정한 쪽으로 로그인해야 합니다.
- 로그인할 때마다 비밀번호를 다시 묻도록 카카오 `prompt=login`, 네이버 `auth_type=reauthenticate`를 보냅니다. 카카오 문서에 따르면 `prompt=login`은 카카오톡 인앱 브라우저에서 지원되지 않습니다.
- 재인증 강제는 로그인 창에 보내는 **요청일 뿐 서버가 검증하지 않습니다.** 주소에서 값을 빼면 기존 소셜 로그인으로 통과할 수 있으므로 보안 통제로 보지 않습니다.

## 예시 모드

`VITE_ADMIN_MOCK=true`로 `npm run dev`를 실행하면 백엔드 없이 가짜 데이터로 화면을 봅니다. 화면 위에 '예시 모드'가 표시되고, `import.meta.env.DEV`일 때만 동작해 배포 빌드에는 들어가지 않습니다.

화면 위 배너에서 '다음 로그인' 시나리오(운영자, 일반 회원, 가입 안 한 계정, 로그인 취소)를 고른 뒤 카카오·네이버 버튼을 누르면, 로그인 창 없이 콜백으로 돌아옵니다. '세션 만료시키기'를 누른 뒤 다른 화면으로 가면 만료 흐름을 확인합니다. 데이터는 새로고침(로그인 포함)하면 처음으로 돌아갑니다.

## 화면 주소

| 주소 | 화면 |
|---|---|
| `/login`, `/oauth/callback` | 로그인, 로그인 결과 처리 |
| `/inquiries`, `/inquiries/:id` | 1:1 문의 |
| `/privacy-requests`, `/privacy-requests/:id` | 개인정보 처리 정지 요청 |
| `/reference-values`, `/reference-values/:id`, `/reference-values/median-income` | 기준값 |
| `/reference-values/new` | 기준값 등록 |
| `/legal-documents`, `/legal-documents/:type`, `/legal-documents/new` | 약관 문서 |
| `/policies`, `/policies/:id/documents`, `/policies/:id/application-steps` | 서류·신청 절차 |
| `/collection` | 수집 실행 |

`/login`·`/oauth/callback` 밖의 화면은 모두 `ADMIN`만 볼 수 있습니다.

## 덮어쓰기를 막는 규칙

- 서류 저장과 신청 절차 저장은 **전체를 교체**합니다. 저장 폼은 관리자 조회 API의 값으로 채운 뒤에만 보이고, 손대지 않은 판정 규칙 값은 타입까지 그대로 다시 보냅니다.
- 저장 직전에 다시 조회해, 화면을 연 뒤 바뀌었으면 저장을 멈춥니다. 서버에 버전 검사가 없어 거의 동시에 저장하면 나중 저장이 이깁니다.
- 기준값 승인은 금액 표를 보여 주는 상세 화면에서만 하며, 등록한 본인에게는 버튼을 막습니다.

## 약관 문서 등록의 범위

여기서 등록한 문서는 약관 화면에만 반영됩니다. 가입 동의·재동의는 서버의 별도 데이터(`ConsentTerm`)를 쓰므로 바뀌지 않습니다.

## 배포 조건

- 기본은 **API와 같은 오리진** 배포입니다. 리버스 프록시가 `/api`는 백엔드로, 나머지는 `dist`로 보냅니다. Vercel에서는 `vercel.json`이 이 일을 합니다. 백엔드 주소가 바뀌면 거기도 고칩니다.
- `VITE_BASE_URL`로 백엔드를 직접 부르려면 서버가 먼저 바뀌어야 합니다. 지금 서버는 다른 오리진의 쿠키를 허용하지 않아 로그인이 되지 않습니다.
  - `CORS_ALLOWED_ORIGINS`에 운영자 사이트를 넣고 `Access-Control-Allow-Credentials: true`를 보내야 합니다.
  - Refresh 쿠키가 `SameSite=Strict`라, 운영자 사이트와 백엔드의 도메인이 다르면(하위 도메인 아님) 쿠키 설정도 바꿔야 합니다.
  - 사용자 사이트도 같은 백엔드 주소를 직접 부르면 `refresh_token` 쿠키가 하나로 겹쳐 서로의 로그인을 덮어씁니다.
- **사용자 사이트와 다른 호스트 이름**을 써야 합니다. 두 사이트의 `refresh_token` 쿠키 이름·경로가 같아, 같은 호스트면 서로 덮어쓰고 재발급이 겹치면 서버가 모든 로그인을 끊을 수 있습니다.
- `/oauth/callback`을 포함한 모든 화면 주소를 `index.html`로 돌려주는 SPA fallback이 필요합니다. Vercel에서는 `vercel.json`에 있습니다.
- 카카오·네이버 개발자 콘솔에 `<운영자 사이트>/oauth/callback`을 redirect URI로 등록합니다(개발은 `http://localhost:5300/oauth/callback`). 백엔드가 redirect URI를 검사한다면 거기에도 추가합니다.
- HTTPS(Refresh 쿠키의 `Secure`, 탭 사이 잠금 `navigator.locks`에 필요).
- DB에서 운영자 계정의 `role`을 `ADMIN`으로 지정합니다.
- `Content-Security-Policy`(`default-src 'self'; frame-ancestors 'none'` 등)를 서버 헤더로 설정하는 것을 권장합니다.

개발할 때 사용자 사이트(`localhost:5173`)와 운영자 화면(`localhost:5300`)은 쿠키를 함께 씁니다(쿠키는 포트를 구분하지 않음). **브라우저 프로필을 나눠** 사용하세요.

## 토큰과 세션

- Access 토큰(15분)은 메모리에만 둡니다. `refresh_token` 쿠키(HttpOnly, 14일, 사용할 때마다 교체)는 스크립트가 읽지 않습니다.
- 30분 동안 조작이 없으면 화면을 닫고 서버 로그아웃을 보냅니다. 탭끼리 마지막 조작 시각을 함께 보며, 창을 닫았다가 30분 뒤에 열어도 로그아웃합니다. 작성 중인 글은 지우지 않습니다.
- 유휴 만료는 화면 쪽 처리라 서버는 모릅니다. Refresh 토큰은 서버에서 14일 동안 유효합니다.
- 새로고침하거나 401 `TOKEN_EXPIRED`를 받으면 재발급해 한 번만 다시 보냅니다. 그 밖의 401은 재발급하지 않습니다.
- 같은 Refresh 토큰이 두 번 가면 서버가 모든 로그인을 끊으므로, 재발급과 로그인은 `navigator.locks`로 탭 안·탭 사이에서 하나씩 보냅니다.
- 기다리는 사이 로그인 정보가 바뀌면(로그아웃, 다른 계정) 요청을 다시 보내지 않고 `SESSION_CHANGED`로 알립니다.
- 재발급까지 실패하면 화면을 가리고 다시 로그인 창을 띄웁니다. 로그인은 현재 탭에서 이동합니다.
- 작성 중인 글(문의 답변, 처리 정지 안내, 약관 문서, 기준값 등록, 서류, 신청 절차)은 이 탭의 `sessionStorage`에 계정별로 남고, 로그아웃(초안이 있으면 확인 창)·운영자 권한 상실·전송 성공 때 지웁니다.
- 로그아웃 요청이 실패하면 로그인 상태를 유지하고 알립니다(쿠키가 남아 있기 때문).
- 메뉴·화면 가드는 표시용입니다. 실제 권한 검사는 서버가 합니다.

## 가정 목록 (백엔드 확인 필요)

인증 API는 benefit-server develop(7685e7b) 코드를 읽고 맞췄으며 **실서버로는 확인하지 않았습니다**. 경로는 `src/api/authPaths.js`에 있습니다.

- `POST /api/v1/auth/social/{kakao|naver}` `{authorizationCode, redirectUri, state}` → 기존 회원 `{accessToken, role, ...}` + 쿠키, 신규 `{signupRequired: true, ...}`
- `POST /api/v1/auth/token/refresh` → `{accessToken}`, `POST /api/v1/auth/logout` (Bearer)
- `GET /api/v1/me/account` → `{userId, name, role, ...}`
- Access JWT의 `sub`, `role` 클레임.
- 서류 종류·문서 종류·수집 원천 등은 `src/config/serverEnums.js`에 서버 코드를 옮겨 적었습니다.

## 백엔드 요청 목록

1. 처리 정지 요청 단건 조회(지금은 목록을 훑어 찾습니다).
2. 수집 실행 상태 조회.
3. 문의 유형 필터(시안에 있으나 API 없음). 문의 목록의 제목·본문·답변 메일 가림(상세 API만 가립니다).
4. 서류·신청 절차 저장의 버전 검사(동시 수정 덮어쓰기 방지).
5. 기준값 `createdBy`·`approvedBy`가 사람이 알아볼 수 있는 값인지 확인.
