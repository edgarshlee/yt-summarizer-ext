// 확장 아이콘 클릭 시 현재 탭에 사이드패널 열기
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('SidePanel Error:', error))

// 확장 프로그램 설치 시 기본 로그
chrome.runtime.onInstalled.addListener(() => {
  console.log('YT Summarizer 확장 프로그램이 설치되었습니다.')
})