<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getApiKey, saveApiKey, summarizeWithGemini } from './utils/gemini'

const apiKey = ref('')
const isKeySaved = ref(false)
const showSettings = ref(false)

const loading = ref(false)
const statusText = ref('')
const videoTitle = ref('')
const summary = ref('')
const errorMsg = ref('')

onMounted(async () => {
  const saved = await getApiKey()
  if (saved) {
    apiKey.value = saved
    isKeySaved.value = true
  } else {
    showSettings.value = true
  }
})

async function handleSaveKey() {
  if (!apiKey.value.trim()) return
  await saveApiKey(apiKey.value)
  isKeySaved.value = true
  showSettings.value = false
  errorMsg.value = ''
}

async function handleSummarize() {
  errorMsg.value = ''
  summary.value = ''

  if (!apiKey.value.trim()) {
    showSettings.value = true
    errorMsg.value = '먼저 Gemini API 키를 입력하고 저장해 주세요.'
    return
  }

  loading.value = true
  statusText.value = '현재 유튜브 탭에서 자막을 가져오는 중...'

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.id || !tab.url?.includes('youtube.com/watch')) {
      throw new Error('유튜브 영상 페이지(youtube.com/watch)에서 실행해 주세요.')
    }

    const response = await chrome.tabs.sendMessage(tab.id, { type: 'GET_TRANSCRIPT' })
    if (!response?.success || !response.transcript?.length) {
      throw new Error('이 영상에서 자막을 찾을 수 없습니다. (자막이 없는 영상이거나 페이지를 새로고침해 보세요.)')
    }

    videoTitle.value = response.title
    statusText.value = `자막 ${response.transcript.length}줄 추출 완료! AI가 요약 중...`

    const result = await summarizeWithGemini(apiKey.value, response.title, response.transcript)
    summary.value = result
  } catch (err: any) {
    errorMsg.value = err.message || '요약 중 오류가 발생했습니다.'
  } finally {
    loading.value = false
    statusText.value = ''
  }
}
</script>

<template>
  <div class="container">
    <header class="header">
      <h1>YT Summarizer</h1>
      <button class="icon-btn" @click="showSettings = !showSettings" title="API 키 설정">
        ⚙️
      </button>
    </header>

    <section v-if="showSettings" class="settings-box">
      <label for="api-key">Gemini API Key</label>
      <div class="input-row">
        <input
          id="api-key"
          v-model="apiKey"
          type="password"
          placeholder="AIzaSy..."
        />
        <button class="primary-btn small" @click="handleSaveKey">저장</button>
      </div>
      <p class="hint">키는 브라우저 로컬(chrome.storage)에만 저장됩니다.</p>
    </section>

    <div class="action-area">
      <button class="primary-btn full" :disabled="loading" @click="handleSummarize">
        {{ loading ? '요약 중...' : '현재 영상 요약하기' }}
      </button>
    </div>

    <p v-if="statusText" class="status">{{ statusText }}</p>
    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>

    <main v-if="summary" class="result-box">
      <h2 v-if="videoTitle" class="video-title">{{ videoTitle }}</h2>
      <div class="summary-content">{{ summary }}</div>
    </main>
  </div>
</template>

<style scoped>
.container {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  padding: 16px;
  color: #1f2937;
  background: #ffffff;
  min-height: 100vh;
  box-sizing: border-box;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}
.header h1 {
  font-size: 18px;
  margin: 0;
  color: #dc2626;
}
.icon-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
}
.settings-box {
  background: #f3f4f6;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 12px;
}
.settings-box label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 6px;
}
.input-row {
  display: flex;
  gap: 6px;
}
.input-row input {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
}
.hint {
  font-size: 11px;
  color: #6b7280;
  margin: 6px 0 0;
}
.primary-btn {
  background: #dc2626;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.primary-btn:hover:not(:disabled) {
  background: #b91c1c;
}
.primary-btn:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}
.primary-btn.full {
  width: 100%;
}
.primary-btn.small {
  padding: 6px 12px;
  font-size: 13px;
}
.status {
  font-size: 13px;
  color: #2563eb;
  margin: 12px 0 0;
}
.error {
  font-size: 13px;
  color: #dc2626;
  background: #fef2f2;
  padding: 10px;
  border-radius: 6px;
  margin: 12px 0 0;
}
.result-box {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
}
.video-title {
  font-size: 14px;
  font-weight: 700;
  margin: 0 0 10px;
  color: #111827;
}
.summary-content {
  font-size: 13.5px;
  line-height: 1.6;
  white-space: pre-wrap;
  color: #374151;
}
</style>