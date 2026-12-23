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
| `VITE_ADMIN_MOCK` | `true`면 예시 모드(개발 서버에서만) |
| `VITE_SERVICE_URL` | 상단 '서비스 화면 보기' 링크. 비우면 숨김 |

## 예시 모드

`VITE_ADMIN_MOCK=true`로 `npm run dev`를 실행하면 백엔드 없이 가짜 데이터로 화면을 봅니다. 화면 위에 '예시 모드'가 표시되고, `import.meta.env.DEV`일 때만 동작해 배포 빌드에는 들어가지 않습니다.

| 계정 | 확인할 것 |
|---|---|
| `editor@example.com` | 검수 권한 |
| `approver@example.com` | 승인 권한만(첫 화면이 기준값) |
| `admin@example.com` | 검수 + 승인 |
| `manager@example.com` | 볼 수 있는 화면 없음(권한 없음) |
| `new@example.com` | OTP 앱 등록 |
| `setupfail@example.com` | OTP 등록 요청 실패 |
| `blocked@example.com` | 허용되지 않은 네트워크 |

비밀번호는 아무 값(`wrong`이면 실패), 인증번호는 `123456`입니다. 데이터는 새로고침하면 처음으로 돌아갑니다.

## 화면 주소

| 주소 | 화면 | 권한 |
|---|---|---|
| `/login`, `/login/otp`, `/login/otp-setup` | 로그인, 인증번호, OTP 등록 | - |
| `/inquiries`, `/inquiries/:id` | 1:1 문의 | 검수 |
| `/privacy-requests`, `/privacy-requests/:id` | 개인정보 처리 정지 요청 | 검수 |
| `/reference-values`, `/reference-values/:id`, `/reference-values/median-income` | 기준값 | 검수·승인 |
| `/reference-values/new` | 기준값 등록 | 검수 |
| `/legal-documents`, `/legal-documents/:type`, `/legal-documents/new` | 약관 문서 | 검수 |
| `/policies`, `/policies/:id/documents`, `/policies/:id/application-steps` | 서류·신청 절차 | 검수 |
| `/collection` | 수집 실행 | 검수 |

## 막아 둔 작업

서류 저장, 신청 절차 저장, 기준값 승인은 조회 API가 없어 막았습니다(데이터 유실·값 미확인 방지). 서류·절차 입력칸과 승인 버튼이 비활성되고, 실행 함수(`src/api/adminApi.js`)도 요청을 보내지 않습니다. 사유는 `src/config/blockedActions.js`에 있고, 값을 `null`로 바꾸면 켜집니다. 이때 `tests/session.test.js`의 고정 테스트가 실패하므로 함께 고칩니다.

**켜기 전에** 관리자 조회 API를 연결해 저장 폼을 현재 값으로 채우고(서류·절차), 승인 화면에 금액을 보여 줘야 합니다. 상수만 바꾸면 지금의 빈 폼으로 전체를 덮어씁니다.

## 약관 문서 등록의 범위

여기서 등록한 문서는 약관 화면에만 반영됩니다. 가입 동의·재동의는 서버의 별도 데이터(`ConsentTerm`)를 쓰므로 바뀌지 않습니다.

## 배포 조건

- **API와 같은 오리진**에 배포해야 합니다. 서버에 CORS 설정이 없고 요청은 상대 경로 `/api/v1`입니다. 리버스 프록시가 `/api`는 백엔드로, 나머지는 `dist`로 보내야 합니다.
- 모든 화면 주소를 `index.html`로 돌려주는 SPA fallback이 필요합니다.
- HTTPS(Refresh 쿠키의 `Secure`, `navigator.locks`에 필요).
- `Content-Security-Policy`(`default-src 'self'; frame-ancestors 'none'` 등)를 서버 헤더로 설정하는 것을 권장합니다.
- 사용자 사이트와 다른 호스트 이름을 쓰는 것을 권장합니다.

## 토큰과 세션

- Access 토큰과 `mfaToken`은 메모리에만 둡니다(storage·URL·history state에 남기지 않음).
- 새로고침하면 `admin_refresh_token` 쿠키(HttpOnly)로 재발급합니다. 재발급은 탭 안에서 하나로 합치고 `navigator.locks`로 탭 사이 순서를 맞춥니다.
- 401이면 한 번만 재발급해 다시 보냅니다. 주기 갱신은 하지 않습니다(30분 무활동 만료 유지).
- 기다리는 사이 로그인 정보가 바뀌면(로그아웃, 다른 계정) 요청을 다시 보내지 않고 `SESSION_CHANGED`로 알립니다.
- 만료되면 화면을 남긴 채 내용을 가리고 다시 로그인 창을 띄웁니다. 작성 중인 글은 메모리에만 있어, 새로고침하거나 로그인 화면으로 나가면 사라집니다.
- 로그아웃 요청이 실패하면 로그인 상태를 유지하고 알립니다(쿠키가 남아 있기 때문).
- 메뉴·화면 가드는 표시용입니다. 실제 권한 검사는 서버가 합니다.

## 가정 목록 (백엔드 확인 필요)

- 인증 경로·필드명은 `src/api/authPaths.js` 한 곳에 있습니다.
  - `POST /api/v1/admin/auth/login` `{email,password}` → `{mfaToken, otpSetupRequired}`
  - `POST /api/v1/admin/auth/otp/setup` `{mfaToken}` → `{secret, otpauthUri}`
  - `POST /api/v1/admin/auth/otp/verify` `{mfaToken, code}` → `{accessToken}` + 쿠키
  - `POST /api/v1/admin/auth/token/refresh` → `{accessToken}`
  - `POST /api/v1/admin/auth/logout` (Bearer + 쿠키)
- OTP 등록 요청 뒤에도 같은 `mfaToken`으로 OTP 확인을 할 수 있고, 틀린 번호를 넣어도 `mfaToken`이 유지된다고 봅니다.
- Access JWT의 `roles`(배열, `ROLE_` 접두 유무 무관), `sub`, `name`(없으면 '운영자') 클레임.
- `ADMIN` 역할은 검수·승인을 모두 가집니다(서버 `SecurityConfig` 기준).
- 로그인 실패·잠금 문구는 서버 `error.message`를 그대로 보여 줍니다.
- 서류 종류·문서 종류·수집 원천 등은 `src/config/serverEnums.js`에 서버 코드를 옮겨 적었습니다.

## 백엔드 요청 목록

1. 운영자 인증 API(API-096~099, 로그아웃). 현재 `SecurityConfig`는 `/api/v1/admin/**` 전체에 권한을 요구하므로 `/api/v1/admin/auth/**`는 `permitAll`이어야 합니다.
2. 정책 서류 관리자 조회(조건 규칙 포함) - 서류 저장 해제 조건.
3. 신청 절차 관리자 조회(게시 전 초안 포함) - 신청 절차 저장 해제 조건.
4. 기준값 상세 조회(행별 금액) - 승인 해제 조건.
5. 문의·처리 정지 요청 단건 조회(지금은 목록을 훑어 찾습니다).
6. 수집 실행 상태 조회.
7. 서류 마스터 조회 API.
8. 문의 유형 필터, 본문 개인정보 가림, 답변 기한(시안에 있으나 API 없음).
9. 기준값 `createdBy`·`approvedBy`가 사람이 알아볼 수 있는 값인지 확인.
