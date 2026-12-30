// 'auto' follows the device; 'light' or 'dark' is remembered in this browser.
// index.html applies the same rule before the first paint.
const KEY = 'theme'
const device = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getTheme() {
  try { return localStorage.getItem(KEY) || 'auto' } catch { return 'auto' }
}
export function applyTheme(choice = getTheme()) {
  document.documentElement.dataset.theme = choice === 'dark' || (choice === 'auto' && device().matches) ? 'dark' : 'light'
}
export function setTheme(choice) {
  try { localStorage.setItem(KEY, choice) } catch { /* storage blocked: lasts until reload */ }
  applyTheme(choice)
}
export const watchDevice = () => device().addEventListener('change', () => applyTheme())
