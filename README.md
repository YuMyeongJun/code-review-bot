# Code Review Bot

Pull Request가 생성되거나 업데이트될 때 AI가 diff를 분석하고 PR 코멘트로 리뷰를 남기는 GitHub Action 봇입니다.

## 기술 스택

- **Node.js 20 + TypeScript** — GitHub Actions 기본 Node 런타임과 `@octokit/rest` 연동이 단순하고 가볍습니다.
- **OpenAI** 또는 **Gemini** — 환경변수로 provider 전환

## 폴더 구조

```text
code-review-bot/
├── .github/
│   └── workflows/
│       └── review-bot.yml   # GitHub Action 워크플로
├── src/
│   ├── index.ts             # 진입점
│   ├── config.ts            # 환경변수 로드
│   ├── github.ts            # PR/diff/comment API
│   ├── diff.ts              # diff 추출 및 포맷
│   ├── ai-review.ts         # AI 리뷰 생성
│   └── types.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 동작 방식

1. PR `opened`, `synchronize` 이벤트 발생
2. GitHub API로 변경 파일 목록과 patch diff 조회
3. OpenAI/Gemini에 diff 전달
4. 버그 가능성, 가독성, 개선 제안을 한국어로 생성
5. PR에 코멘트 작성 (기존 봇 코멘트가 있으면 업데이트)

## GitHub Secrets 설정

Repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

| Secret | 필수 | 설명 |
|--------|------|------|
| `OPENAI_API_KEY` | OpenAI 사용 시 | [OpenAI API Keys](https://platform.openai.com/api-keys) |
| `GEMINI_API_KEY` | Gemini 사용 시 | [Google AI Studio](https://aistudio.google.com/apikey) |

`GITHUB_TOKEN`은 Actions가 자동으로 주입하므로 별도 secret 등록이 필요 없습니다.

### OpenAI 사용 (기본)

`.github/workflows/review-bot.yml`:

```yaml
env:
  AI_PROVIDER: openai
  OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
  OPENAI_MODEL: gpt-4o-mini
```

### Gemini 사용

워크플로의 `env`를 아래처럼 변경하고 `GEMINI_API_KEY` secret을 추가합니다.

```yaml
env:
  AI_PROVIDER: gemini
  GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
  GEMINI_MODEL: gemini-2.0-flash
```

## 로컬 실행

```bash
npm install
cp .env.example .env
# .env 값 입력 후
npm run review
```

로컬 테스트용 GitHub Token은 `repo` 권한이 있는 [Personal Access Token](https://github.com/settings/tokens)이 필요합니다.

## 환경변수

| 변수 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `GITHUB_TOKEN` | O | - | GitHub API 토큰 |
| `REPO` | O | - | `owner/repo` 형식 |
| `PR_NUMBER` | O | - | PR 번호 |
| `AI_PROVIDER` | X | `openai` | `openai` 또는 `gemini` |
| `OPENAI_API_KEY` | OpenAI 시 | - | OpenAI API Key |
| `OPENAI_MODEL` | X | `gpt-4o-mini` | OpenAI 모델명 |
| `GEMINI_API_KEY` | Gemini 시 | - | Gemini API Key |
| `GEMINI_MODEL` | X | `gemini-2.0-flash` | Gemini 모델명 |
| `MAX_DIFF_CHARS` | X | `80000` | AI에 전달할 diff 최대 길이 |

## 권한

워크플로에 아래 권한이 설정되어 있습니다.

- `contents: read` — 저장소 읽기
- `pull-requests: write` — PR 코멘트 작성/수정

## 주의사항

- 대형 PR은 `MAX_DIFF_CHARS` 때문에 diff 일부만 분석됩니다.
- 바이너리/이미지/폰트 등은 자동으로 제외됩니다.
- API 사용량과 비용은 provider/모델/PR 크기에 따라 달라집니다.
