export interface TranscriptItem {
  time: string
  text: string
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function extractTranscriptFromPageText(): TranscriptItem[] {
  // 1순위: 기존 yt-dlp/유튜브 기본 태그
  const oldSegments = document.querySelectorAll('ytd-transcript-segment-renderer')
  if (oldSegments.length > 0) {
    return Array.from(oldSegments)
      .map((seg) => ({
        time: seg.querySelector('.segment-timestamp')?.textContent?.trim() || '00:00',
        text: seg.querySelector('.segment-text')?.textContent?.trim() || '',
      }))
      .filter((item) => item.text.length > 0)
  }

  // 2순위: 화면 전체 텍스트에서 '스크립트' 섹션의 타임스탬프 + 텍스트 추출
  const allText = document.body.innerText || ''
  const markerIdx = allText.indexOf('스크립트 검색')
  const englishMarkerIdx = allText.indexOf('Search in video')
  const startIdx = markerIdx !== -1 ? markerIdx : englishMarkerIdx

  if (startIdx === -1) return []

  const sectionText = allText.slice(startIdx, startIdx + 50000)
  const lines = sectionText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const items: TranscriptItem[] = []
  let currentTime = ''
  const timeRegex = /^\d{1,2}:\d{2}(:\d{2})?$/

  for (const line of lines) {
    if (
      line === '스크립트 검색' ||
      line === 'Search in video' ||
      line === '스크립트' ||
      line.startsWith('챕터 ') ||
      line.startsWith('Chapter ')
    ) {
      continue
    }

    if (timeRegex.test(line)) {
      currentTime = line
    } else if (currentTime) {
      items.push({ time: currentTime, text: line })
      currentTime = ''
    }
  }

  return items
}

async function fetchTranscriptFromDOM(): Promise<TranscriptItem[]> {
  try {
    // 1. 이미 스크립트 패널이 열려 있다면 바로 추출
    let items = extractTranscriptFromPageText()
    if (items.length > 0) return items

    // 2. 안 열려 있다면 '...더보기' → '스크립트 표시' 클릭
    const expandBtn = document.querySelector('#expand') as HTMLElement | null
    if (expandBtn) {
      expandBtn.click()
      await sleep(300)
    }

    const transcriptBtn = Array.from(document.querySelectorAll('button')).find(
      (btn) =>
        btn.textContent?.includes('스크립트 표시') ||
        btn.textContent?.includes('Show transcript')
    ) as HTMLElement | undefined

    if (transcriptBtn) {
      transcriptBtn.click()
      for (let i = 0; i < 15; i++) {
        await sleep(200)
        items = extractTranscriptFromPageText()
        if (items.length > 0) return items
      }
    }

    return []
  } catch (err) {
    console.error('DOM 자막 추출 실패:', err)
    return []
  }
}

// 사이드패널에서 자막 요청 시 응답
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'GET_TRANSCRIPT') {
    fetchTranscriptFromDOM().then((transcript) => {
      const title = document.title.replace(' - YouTube', '').trim()
      sendResponse({
        success: transcript.length > 0,
        title,
        transcript,
      })
    })
    return true
  }
})