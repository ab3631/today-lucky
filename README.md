# today-lucky

GitHub Actions를 수동 실행하면 Gemini API로 오늘의 운세를 만들고, 1~45 중 중복 없는 로또 번호 6개를 추첨해 GitHub Issue로 등록합니다.

## 설정

저장소의 **Settings → Secrets and variables → Actions**에서 등록하세요.

### Repository secrets
- `GEMINI_API_KEY`: Google AI Studio에서 발급한 Gemini API 키

### Repository variables
- `GEMINI_MODEL`: 사용할 Gemini 모델 ID (예: `gemini-2.5-flash`)
- `GEMINI_PROMPT`: 운세 생성에 추가로 전달할 프롬프트

API 키는 반드시 Secret에 저장하고 코드에 직접 입력하지 마세요.

## 실행

1. **Actions** 탭에서 **오늘의 운세와 로또 번호** 워크플로 선택
2. **Run workflow** 클릭
3. 실행이 끝나면 **Issues** 탭에서 결과 확인

날짜는 한국 시간(Asia/Seoul)을 기준으로 합니다. 로또 번호는 매 실행마다 무작위로 새로 추첨합니다.

## 권한

워크플로에 Issue 생성을 위한 `issues: write` 권한이 선언되어 있습니다. 저장소의 **Settings → Actions → General → Workflow permissions**에서 해당 권한 사용이 허용되어 있는지 확인하세요. `GITHUB_TOKEN`은 Actions가 자동 제공하므로 별도 등록할 필요가 없습니다.

## 파일 구성

- `.github/workflows/today-lucky.yml`: 수동 실행 워크플로
- `scripts/generate.js`: Gemini 호출, 번호 추첨, Issue 생성
