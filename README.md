# YT Summarizer

긴 유튜브 영상의 자막(스크립트)을 추출하여 **핵심 3줄 요약**과 **타임스탬프별 주요 내용**을 Chrome 사이드패널에 정리해 주는 확장 프로그램입니다.

## 주요 기능

- **Chrome Side Panel 지원**: 유튜브 영상을 보면서 우측 사이드패널에서 요약 내용을 바로 확인할 수 있습니다.
- **자동 자막 추출**: 현재 재생 중인 유튜브 영상의 스크립트 패널(DOM)에서 타임스탬프와 자막을 자동으로 읽어옵니다. (기존 UI 및 최신 챕터/검색창 포함 UI 모두 대응)
- **Gemini AI 요약**: Google Gemini API(`gemini-3.5-flash-lite`)를 활용해 한국어로 핵심 3줄 요약과 타임스탬프 목차를 생성합니다.
- **로컬 API 키 관리**: 입력한 Gemini API 키는 별도 서버 전송 없이 브라우저 로컬(`chrome.storage.local`)에만 안전하게 저장됩니다.

## 기술 스택

- **Language**: TypeScript
- **Frontend**: Vue 3 (Vite)
- **Extension**: Chrome Extension Manifest V3 (`@crxjs/vite-plugin`)
- **AI API**: Google Gemini API (`gemini-3.5-flash-lite`)

## 프로젝트 구조

```text
yt-summarizer-ext/
├── manifest.json             # Chrome 확장 프로그램 설정 (Manifest V3)
├── vite.config.ts            # Vite + CRXJS 빌드 설정
├── tsconfig.app.json         # TypeScript 설정 (@types/chrome 포함)
└── src/
    ├── App.vue               # 사이드패널 UI 및 요약 실행 로직
    ├── background/
    │   └── index.ts          # 확장 아이콘 클릭 시 사이드패널 열기 설정
    ├── content/
    │   └── index.ts          # 유튜브 페이지 자막(스크립트) 추출
    └── utils/
        └── gemini.ts         # Gemini API 호출 및 API 키 로컬 저장

## 실행 화면

![YT Summarizer 실행 화면](./docs/screenshot.png)
