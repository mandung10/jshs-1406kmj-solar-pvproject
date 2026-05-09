# ☀️ SolarCast — 태양광 발전량 예측 분석 플랫폼

공공데이터포털 태양광발전량예측정보 API를 활용한 시각화 플랫폼입니다.

## 기능
- 날짜/지역별 발전량 예측 데이터 조회
- 시간대별 발전량 차트 시각화
- 지역별 랭킹
- CSV 다운로드
- API 연결 실패 시 예측 모델 기반 Mock 데이터 자동 폴백

## API 키 설정
`index.html`의 `SERVICE_KEY` 변수에 data.go.kr에서 발급받은 키를 입력하세요.

## 배포 (Netlify)
1. GitHub에 이 레포 업로드
2. netlify.com → Add new site → GitHub 연동
3. Publish directory: `.`
4. Deploy

## data.go.kr 도메인 등록 (실데이터 사용 시 필수)
1. data.go.kr 로그인
2. 마이페이지 → 오픈API → 개발계정 → 태양광 API
3. 활용정보 탭 → 서비스 URL에 `https://your-site.netlify.app` 추가
4. 저장 후 수 분 내 적용

## 참고
- [태양광발전량예측정보 API](https://www.data.go.kr/data/15125094/openapi.do)
