# 지구를 잇다 – 세계 기후 위기 지도 (1차 버전)

## 구성
- React + Vite
- Leaflet + GeoJSON 세계 국가 지도
- Netlify Functions
- Neon PostgreSQL

## 로컬 실행
1. Node.js LTS 설치
2. 프로젝트 폴더에서 `npm install`
3. `npm run dev`
4. 브라우저에서 Vite가 안내하는 주소 열기

현재 DB 연결 전에도 지도와 예시 기록을 볼 수 있는 미리보기 화면이 포함되어 있습니다.

## Neon 연결
1. Neon에서 새 PostgreSQL 프로젝트 생성
2. SQL Editor에서 `db/schema.sql` 실행
3. Neon 연결 문자열 복사
4. Netlify 사이트의 Environment variables에 아래 값 등록
   - `DATABASE_URL`
   - `CLASS_JOIN_CODE`
   - `ADMIN_PASSWORD`
5. GitHub 저장소에 코드를 올리고 Netlify에서 해당 저장소를 연결
6. 배포 후 기록 등록과 관리자 기능 확인

## 참고
- GeoJSON 경계 데이터는 공개 GitHub 데이터셋에서 가져옵니다.
- 지도 배경은 OpenStreetMap 타일을 사용합니다.
- 1차 버전은 학급 코드와 관리자 비밀번호 기반의 초기 프로토타입입니다.
- 실제 학생 정보를 운영하기 전에는 학생별 인증, 관리자 세션, 요청 제한, 파일 업로드 검증, 개인정보 최소 수집 등 보안 강화를 진행해야 합니다.
- 현재 이미지 업로드 UI는 다음 개발 단계에서 연결합니다.


## Netlify secrets scanning
`netlify.toml` excludes `node_modules/**` from secrets scanning because the reported match was inside the bundled esbuild executable. Scanning of the rest of the repository and build output remains enabled. Do not put real secrets in source files.


## 수정 사항 (v2)
- Netlify secrets scanning의 false-positive 경로를 `node_modules/**`로 한정해 제외했습니다. 나머지 저장소/빌드 출력 검사는 계속 활성화됩니다.
- `netlify.toml`의 TOML 테이블 순서를 바로잡았습니다. `[build]` 설정과 `[build.environment]` 설정이 서로 섞이지 않습니다.
- 국가 경계 GeoJSON URL을 저장소의 현재 기본 브랜치 `main`으로 수정했습니다.
- 지도 데이터가 실제 GeoJSON FeatureCollection인지 확인한 뒤 렌더링합니다.
- Neon 연결 후 조사 기록이 0건이어도 데모 기록이 남지 않도록 수정했습니다.

세계 경계 데이터 스키마와 속성(`name`, `ISO3166-1-Alpha-3`)은 datasets/geo-countries 저장소 문서에 맞춰 사용합니다.


## v3 업데이트 적용 안내
- 기후 위기 유형의 '기타'를 선택하면 유형을 직접 입력할 수 있습니다.
- 공개된 조사 기록에 학급 참여 코드로 새로운 해결 방안 댓글을 남길 수 있습니다.
- 해결 방법과 참고 자료 주소는 선택 항목이며, 문제 사례만 작성해도 제출할 수 있습니다. 피해 내용도 선택 입력입니다.
- 기존 Neon 데이터베이스를 사용하는 경우 Neon SQL Editor에서 `db/schema.sql` 전체를 다시 실행해 주세요. 기존 기록은 유지하면서 기타 유형 필드와 댓글 테이블이 추가됩니다.
- 이후 GitHub 저장소에 변경 파일을 반영하고 Netlify 재배포를 진행하면 됩니다.


## v5 지도 중심 화면 및 AI 조언
- 첫 화면을 세계지도 중심으로 재구성했습니다. 국가를 선택하기 전에는 지도 영역을 넓게 사용하고, 국가를 클릭하면 오른쪽에 국가 기록 패널이 나타납니다.
- 국가 패널에서 기존 승인 기록을 확인하거나 새 조사 기록을 작성할 수 있습니다.
- 조사 기록 작성 화면에서 문제 사례를 입력하면 Gemini 기반 해결 방법 힌트를 요청할 수 있습니다.
- AI API 키는 브라우저에 노출하지 않고 Netlify Function에서만 사용합니다.
- Netlify 환경 변수에 `GEMINI_API_KEY`를 추가해야 AI 조언이 작동합니다. Google AI Studio에서 발급한 Gemini API 키를 등록하세요.
- API 호출은 `gemini-3.8-flash` 모델의 `generateContent` REST 엔드포인트를 사용합니다.
- AI 답변은 참고용이며, 학생이 자료를 확인하고 자기 말로 정리하도록 안내합니다.


## v6 추가 기능
- 전체 통계는 교사용 관리자 인증 후 교사용 화면에서만 표시됩니다.
- 학생은 최초 접속 시 학급 참여 코드를 입력합니다. `/api/verify-class-code`로 코드를 확인한 뒤 해당 브라우저의 localStorage에 저장하며, 이후 같은 브라우저에서는 다시 묻지 않습니다. 코드가 변경되거나 유효하지 않으면 다시 입력해야 합니다.
- 조사 기록 작성과 댓글 등록 시 저장된 참여 코드를 자동으로 요청 헤더에 포함합니다.
- 댓글 작성 중에도 원본 국가/기후 위기 기록과 학생의 추가 질문을 바탕으로 Gemini 해결 방안 힌트를 요청할 수 있습니다. 답변은 댓글에 반영하거나 수정할 수 있습니다.
- 태블릿 세로 화면에서는 지도와 국가 패널을 위아래로 배치하고, 가로 화면에서는 지도와 패널을 나란히 배치하도록 반응형 CSS를 보강했습니다.
- Netlify 환경 변수: `CLASS_JOIN_CODE`, `ADMIN_PASSWORD`, `DATABASE_URL`, `GEMINI_API_KEY`.


## v7 수정 사항
- Gemini 모델을 `gemini-3.5-flash-lite`로 고정했습니다. 서버 함수의 모델 ID를 상수 URL로 지정해 브라우저에서 모델 버전을 바꿀 수 없습니다.
- AI 버튼은 입력 전에도 활성 상태로 보이며, 내용이 비어 있으면 무엇을 먼저 입력해야 하는지 안내합니다. 로딩 중에만 비활성화됩니다.
- Gemini 오류 응답을 가능한 한 그대로 화면에 전달하도록 서버 오류 처리를 보강했습니다.
- 지도 타일을 CARTO Light No Labels로 변경해 타일에 섞여 나오던 영어/중국어 지명을 제거했습니다. 국가 경계 클릭 시 기존 한국어 국가명이 툴팁과 선택 패널에 표시됩니다.
- 학생/교사 화면의 본문, 안내, 댓글, 버튼, 입력창의 글자 크기와 대비를 전반적으로 높였습니다.
- CARTO 타일 사용 시 OpenStreetMap 및 CARTO attribution을 표시합니다.


## v8 수정 사항
- CARTO API 키가 필요한 타일 대신 이전 OpenStreetMap 표준 타일로 되돌렸습니다. CARTO의 "API KEY REQUIRED" 워터마크는 더 이상 표시되지 않습니다.
- 댓글 영역의 AI 힌트는 댓글 본문 입력과 무관하게 실행됩니다. 학생 이름만 입력하면 해당 승인 게시글의 국가, 기후 유형, 문제, 피해 내용을 서버가 DB에서 직접 읽어 AI에 전달합니다.
- AI는 국가·지역사회 해결책 2가지, 개인·학생 실천 2가지, 추가 생각 질문 1가지를 제안합니다.
- AI 호출은 학급 참여 코드가 확인된 상태에서만 허용합니다.
- 한국 시간 기준 학생 이름별 하루 3회로 제한하며 Neon의 `climate_ai_usage` 테이블에서 서버가 원자적으로 횟수를 관리합니다. 같은 이름을 입력하면 같은 학생의 사용량으로 계산됩니다.
- 기존 DB를 사용하는 경우 `db/migration_v8_ai_daily_limit.sql`을 Neon SQL Editor에서 한 번 실행해야 합니다.
- Gemini 모델은 현재 공식 문서에 정식 제공으로 안내된 `gemini-3.5-flash-lite`를 유지합니다. 해당 모델의 GenerateContent 요청에서 호환성을 위해 temperature 등의 레거시 샘플링 설정은 제외했습니다.


## v9 수정 사항
- 댓글의 AI 힌트는 댓글 입력란이 비어 있어도 원본 게시글을 바탕으로 요청할 수 있습니다.
- 댓글 AI 요청에 학급 참여 코드 헤더와 댓글 작성자 이름을 전달합니다.
- 조사 기록 작성 화면의 AI 요청에도 학급 참여 코드와 학생 이름을 전달합니다.
- AI 사용량 제한은 기존과 같이 한국 시간 기준 학생 이름별 하루 3회입니다.
