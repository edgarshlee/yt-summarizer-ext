import type { TranscriptItem } from '../content/index'

const API_KEY_STORAGE = 'yt_summarizer_gemini_api_key'

export async function saveApiKey(apiKey: string): Promise<void> {
  await chrome.storage.local.set({ [API_KEY_STORAGE]: apiKey.trim() })
}

export async function getApiKey(): Promise<string> {
  const result = await chrome.storage.local.get(API_KEY_STORAGE)
  return (result[API_KEY_STORAGE] as string) || ''
}

export async function summarizeWithGemini(
  apiKey: string,
  title: string,
  transcript: TranscriptItem[]
): Promise<string> {
  // 자막이 너무 길면 앞부분 위주로 제한 (토큰 과다 방지)
  const fullText = transcript
    .map((item) => `[${item.time}] ${item.text}`)
    .join('\n')
    .slice(0, 30000)

  const prompt = `당신은 유튜브 영상 요약 전문가입니다. 아래 영상의 제목과 자막을 읽고 한국어로 깔끔하게 요약해 주세요.

영상 제목: ${title}

출력 형식:
### 💡 핵심 3줄 요약
1. ...
2. ...
3. ...

### ⏱ 타임스탬프별 주요 내용
- [00:00] 내용 요약
- [03:15] 내용 요약
(핵심 주제 전환 지점 5~8개 내외로 정리)

자막:
${fullText}`

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  })

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}))
    throw new Error(errData?.error?.message || `API 오류 (${response.status})`)
  }

  const data = await response.json()
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '요약 결과를 가져오지 못했습니다.'
}