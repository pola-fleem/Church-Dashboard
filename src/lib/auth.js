// The session is kept for one day, or less if the token itself expires sooner.
const DAY = 24 * 60 * 60 * 1000

export function saveSession({ token, expiresAt }) {
  const until = Math.min(Date.parse(expiresAt) || Infinity, Date.now() + DAY)
  localStorage.setItem('token', token)
  localStorage.setItem('expiresAt', String(until))
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('expiresAt')
}

// A full page load drops cached data and unsaved drafts, which hold national IDs.
export function logout() {
  clearSession()
  // with the session cleared first, the draft screens do not show their "unsaved changes" warning
  window.location.replace('/login')
}

export function getToken() {
  const token = localStorage.getItem('token')
  if (token && Number(localStorage.getItem('expiresAt')) > Date.now()) return token
  if (token) clearSession()
  return null
}
