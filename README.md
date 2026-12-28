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
