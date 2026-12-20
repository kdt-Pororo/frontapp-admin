# 🛠️ NESTEP 임신·출산 통합 케어 플랫폼 - 관리자 웹 Frontend

**임신·출산 통합 케어 서비스 NESTEP**의 관리자용 페이지 프론트엔드입니다.
임신 주차 관리, 증상·검진 기록, AI 조산 위험도 예측, 의료진 연동, 병원 지도, 커뮤니티, 베이비샵, 정부 지원 정책 안내까지 제공합니다.

<br>

## ✨ 주요 기능

### 🩺 의료진 관리
| 기능 | 설명 |
|---|---|
| **가입 신청 목록** | 검토 대기 · 승인 · 반려 상태별 목록, 페이지 이동 |
| **신청 상세 · 면허증 조회** | 의료진 기본 정보, 면허증 이미지(임시 링크), 이미지 새로고침 |
| **승인 · 반려** | 반려 사유 입력, 제출 회차 · 검토 이력 확인 |
| **AI 면허증 위조 분석** | 위조 점수 · 판정 단계 · 의심 영역 히트맵 제공 |

### 👥 회원 · 커뮤니티
| 기능 | 설명 |
|---|---|
| **회원 관리 및 알람** | 회원 목록 · 가입일 정렬, 회원 대상 알림 발송 |
| **커뮤니티 신고** | 신고된 게시글 확인 및 처리 |

### 🔐 감사 · 운영
| 기능 | 설명 |
|---|---|
| **진료기록 접근 감사** | 의료진의 진료기록 접근 권한(동의 대기 · 유효 · 만료 · 철회)과 열람 이력 확인, 권한 강제 철회 |
| **병원 디렉터리** | 병원 데이터 조회 · 데이터 출처 확인 |
| **베이비샵** | 상품 · 주문 현황 |
| **관리자 계정** | 관리자 계정 생성 · 역할별 권한 관리 |
| **대시보드** | 주요 현황 요약 |

<br>

## 🧰 기술 스택

| 구분 | 기술 |
|---|---|
| **Language** | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) |
| **Framework** | ![Next.js](https://img.shields.io/badge/Next.js_16_(App_Router)-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black) |
| **Styling** | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) Pretendard 폰트 |
| **Dev Tools** | TypeScript 타입 검사 (`tsc --noEmit`) |

<br>

## 🏗️ 시스템 구조

```
┌──────────────────────────────┐
│        브라우저 (관리자)      │
└──────────────┬───────────────┘
               ▼
     ┌───────────────────┐
     │   Next.js Admin   │
     │  (localhost:3002) │
     └─────────┬─────────┘
               │  REST API (/admin, 관리자 세션)
               ▼
     ┌───────────────────┐
     │  FastAPI Backend  │──── 면허증 위조 판별 서비스 (:8765)
     │  (localhost:10000)│──── AWS S3 (면허증 이미지)
     └───────────────────┘
```

**레이어 구조**: `page.tsx` → `_components` → `api/admin.api.ts`
모든 API 응답 타입은 `types/admin.type.ts`에 정의합니다.

<br>

## 📁 프로젝트 구조

```
frontapp_admin/
├── app/
│   ├── _components/            # 공통 레이아웃 · 대시보드 · 검토 화면 · AI 분석 패널 · 모달
│   │   ├── AdminShell.tsx      #   공통 레이아웃 · 메뉴
│   │   ├── Dashboard.tsx       #   대시보드
│   │   ├── VerificationReview.tsx  # 의료진 신청 검토
│   │   ├── ImageForgeryPanel.tsx   # 면허증 이미지 위조 분석
│   │   ├── LicenseAnalysisPanel.tsx
│   │   ├── CreateAdminModal.tsx    # 관리자 계정 생성
│   │   └── NotifyMembersModal.tsx  # 회원 알림 발송
│   ├── doctors/                # 의료진 가입 신청
│   ├── members/                # 회원 관리 및 알람
│   ├── reports/                # 커뮤니티 신고
│   ├── record-access/          # 진료기록 접근 감사
│   ├── hospitals/              # 병원 디렉터리
│   ├── shop/                   # 베이비샵 상품 · 주문
│   ├── admins/                 # 관리자 계정
│   ├── layout.tsx
│   └── page.tsx                # 대시보드
├── api/admin.api.ts            # 관리자 API 호출
├── types/admin.type.ts         # 타입 정의
└── public/                     # 정적 파일
```

<br>

## 🔍 면허증 AI 위조 분석

의료진 신청 상세 화면에서 **이미지 위조 분석 실행**을 누르면, 제출된 면허증 이미지의 편집 · 합성 흔적을 AI로 분석합니다.

### 분석 결과 화면
| 항목 | 설명 |
|---|---|
| **판정 배지** | 특이 신호 없음 / 추가 확인 필요 / 위조 의심 높음 |
| **위조 점수 막대** | 점수와 판정 기준선(추가 확인 · 위조 의심 높음)을 함께 표시 |
| **히트맵** | 위조가 의심되는 영역을 원본 이미지 위에 표시 |

### 판정 단계
| 단계 | 표시 | 의미 |
|---|---|---|
| `NO_SIGNAL` | 특이 신호 없음 | 편집 흔적이 두드러지지 않음 (**진본 확인이 아님**) |
| `REVIEW` | 추가 확인 필요 | 일부 영역에서 편집 · 합성 흔적 감지 |
| `HIGH_RISK` | 위조 의심 높음 | 편집 · 합성 흔적이 강하게 감지됨 |

- '특이 신호 없음'은 진본이라는 뜻이 아니므로 승인 색(초록)을 쓰지 않습니다.
- AI 판정과 관리자의 최종 판정은 백엔드에 함께 기록되어 모델 성능 검증에 사용됩니다.

> ⚠️ AI 분석은 **참고용**입니다. 실제 의료진 자격 확인 책임은 검토자에게 있으며, 자동 면허번호 조회는 구현하지 않았습니다.

<br>

## 👤 관리자 역할 · 보안

### 관리자 역할
| 역할 | 이름 |
|---|---|
| `SUPER` | 최고관리자 |
| `REVIEWER` | 검토자 |
| `OPERATOR` | 운영자 |
| `AUDITOR` | 감사자 |

### 보안
- 화면 제어와 별도로 **모든 관리자 API가 백엔드에서 관리자 세션과 역할 권한을 확인**합니다.
- 진료기록 승인 권한은 산모 본인에게만 있으며, 관리자는 기록 **내용을 열람할 수 없고** 접근 권한과 이력만 확인합니다.
- 면허증 이미지는 짧은 시간만 유효한 임시 링크로 불러오며, 만료되면 이미지 새로고침을 누릅니다.
- 관리자 비밀번호는 프론트 환경 변수에 넣지 않습니다.

<br>

## 🗺️ 화면 구성

| 경로 | 설명 |
|---|---|
| `/` | 대시보드 |
| `/doctors` | 의료진 가입 신청 (목록 · 상세 · 승인/반려 · AI 위조 분석) |
| `/members` | 회원 관리 및 알람 |
| `/reports` | 커뮤니티 신고 처리 |
| `/record-access` | 진료기록 접근 감사 |
| `/hospitals` | 병원 디렉터리 |
| `/shop` | 베이비샵 상품 · 주문 |
| `/admins` | 관리자 계정과 권한 |

<br>

## 🚀 시작하기

### 1. 사전 준비
- [Node.js](https://nodejs.org/) 20 이상
- 실행 중인 [backapp](https://github.com/kdt-Pororo/backapp) 서버 (기본 `http://localhost:10000`)
- AI 위조 분석을 사용하려면 backapp에 위조 판별 서비스 설정 필요 (`FORGERY_API_KEY` 등)

### 2. 저장소 클론
```bash
git clone https://github.com/kdt-Pororo/frontapp-admin.git
cd frontapp-admin
```

### 3. 패키지 설치
```bash
npm install
```

### 4. 환경 변수 설정
백엔드 주소를 바꾸려면 `.env.example`을 복사해 `.env.local`을 만들고 값을 채웁니다.
```bash
cp .env.example .env.local
```

| 구분 | 주요 변수 |
|---|---|
| Backend | `NEXT_PUBLIC_BACKEND_URL` (기본 `http://localhost:10000`) |

> 🔒 관리자 로그인 정보는 백엔드의 `.admin-local-credentials.txt`에서 확인합니다. 이 파일과 `.env`는 절대 커밋하지 마세요.

### 5. 개발 서버 실행
```bash
npm run dev
```

접속: http://localhost:3002
backapp의 `ADMIN_FRONTEND_URL`이 이 주소와 같아야 합니다.

### 6. (선택) 프로덕션 빌드
```bash
npm run build
npm run start
```

<br>

## 🧪 테스트

```bash
npm run typecheck
```

TypeScript 타입 검사로 API 응답 타입과 화면 코드의 일치 여부를 확인합니다.

<br>

## 📚 관련 문서

| 문서 | 내용 |
|---|---|
| [backapp README](https://github.com/kdt-Pororo/backapp#readme) | 관리자 API · 면허증 위조 판별 AI |
| [DOCTOR_VERIFICATION.md](https://github.com/kdt-Pororo/backapp/blob/main/DOCTOR_VERIFICATION.md) | 의료진 가입 · 면허 검토 |
| [DOCTOR_RECORD_ACCESS.md](https://github.com/kdt-Pororo/backapp/blob/main/DOCTOR_RECORD_ACCESS.md) | 의료진 산모 조회 · 검진 기록 열람 |

<br>

## 🔗 관련 저장소

| 저장소 | 설명 |
|---|---|
| [backapp](https://github.com/kdt-Pororo/backapp) | FastAPI 백엔드 · AI 모델 |
| [frontapp](https://github.com/kdt-Pororo/frontapp) | 산모 · 보호자 웹 |
| [frontapp-doctor](https://github.com/kdt-Pororo/frontapp-doctor) | 의료진 웹 |
| [frontapp-admin](https://github.com/kdt-Pororo/frontapp-admin) | 관리자 웹 (현재 저장소) |
| [mobileapp](https://github.com/kdt-Pororo/mobileapp) | 산모 · 보호자 모바일 앱 |

<br>

## 👥 Team

| 이름 | 역할 | GitHub |
|---|---|---|
| **오승현** | **백엔드** — 회원 · 소셜 로그인(OAuth/JWT), 임신 정보 · 홈 화면, 캘린더, 산전 검진 기록, 임신 종료 처리, 산모 건강 위험도 예측 모델<br>**산모 웹** — 임신 등록 · 상세 화면, 온보딩, 마이페이지, 커뮤니티 화면, 베이비샵 상세 · 주문 화면<br>**의료진 웹** — 산모 관리 종료 처리, 예측 결과 안내 · 산모 메뉴 개선<br>**모바일** — 로그인 · 회원, 마이페이지, 임신 정보, 캘린더, 커뮤니티 화면, 앱 공통 레이아웃  | [@shoh03](https://github.com/shoh03) |
| **오준승** | **백엔드** — 병원 지도, 의료진 가입 · 로그인, 산모 연결 요청, 검진 기록 작성 · 열람 · 수정 이력, 방문 일정 · 알림, 조산 예측 모델, 위험도 예측 연동<br>**산모 웹** — 임신 상세 화면, 병원 찾기(지도), 마이페이지, 의료진 연결 화면<br>**의료진 웹** — 의료진 웹 전반 (온보딩 · 면허 제출, 대시보드, 산모 연결 · 상세, 검진 기록 작성 · 정정, 위험도, 방문 일정, 공유 기록 열람)<br>**관리자 웹** — 관리자 앱 초기 구성, 의료진 신청 검토 화면, 진료기록 접근 감사 화면<br>**모바일** — 병원 찾기(지도), 알림, 마이페이지 | [@jin05103-prog](https://github.com/jin05103-prog) |
| **박지호** | **백엔드** — 커뮤니티(게시글 · 댓글 · 신고), 관리자 페이지 · 계정, 면허증 위조 판별 AI 및 해당 AI 연동<br>**산모 웹** — 커뮤니티 (피드 · 게시글 · 댓글)<br>**관리자 웹** — 관리자 화면 전반 (레이아웃 · 대시보드 · 회원 · 신고 · 병원 · 베이비샵), 의료진 검토 · AI 위조 분석 화면<br>**모바일** — 커뮤니티 (게시글 · 작성 · 수정) | [@Bucheo](https://github.com/Bucheo) |
| **이시우** | **백엔드** — 메인 페이지, 증상 기록<br>**산모 웹** — 메인 페이지, 증상 기록 화면<br>**모바일** — 증상 기록, 하단 내비게이션 | [@2-si-u](https://github.com/2-si-u) |  
| **이예나** | **백엔드** — 베이비샵, 정부 지원 정책 수집<br>**산모 웹** — 베이비샵, 임신 가이드 · 지원 정책 화면<br>**모바일** — 베이비샵, 임신 가이드 · 지원 정책 | [@LEE0202020](https://github.com/LEE0202020) |

---

<p align="center">© 2026 kdt-Pororo. All rights reserved.</p>
