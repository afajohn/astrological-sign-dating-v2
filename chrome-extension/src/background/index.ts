// Background service worker for Chrome extension
// Handles extension lifecycle and background tasks

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('AstroDating extension installed');
    // Could open welcome page or onboarding here
  } else if (details.reason === 'update') {
    console.log('AstroDating extension updated');
  }
});

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'PING') {
    sendResponse({ type: 'PONG' });
  }
  return true; // Keep channel open for async response
});

