import { clearSession, getToken } from './auth.js'

const BASE = import.meta.env?.VITE_API_URL ?? ''

export class ApiError extends Error {
  constructor(status, body) {
    super([body?.message, ...(body?.errors ?? [])].filter(Boolean).join(' - ') || 'تعذر الاتصال بالخادم')
    this.status = status
  }
}

async function request(path, { method = 'GET', body, params, signal } = {}) {
  const query = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => v !== '' && v != null),
  ).toString()
  const token = getToken()
  const isForm = body instanceof FormData
  const res = await fetch(`${BASE}/api/${path}${query && `?${query}`}`, {
    method,
    signal,
    headers: {
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  }).catch((e) => {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0) // offline, DNS or CORS failure
  })
  // A full page load also drops cached data and unsaved drafts, which hold national IDs.
  if (res.status === 401 && path !== 'auth/login') {
    clearSession()
    globalThis.location?.replace('/login')
  }
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) throw new ApiError(res.status, json)
  return json
}

// The API caps pageSize at 100, so walk every page.
async function getAll(path, params, signal) {
  const items = []
  for (let pageNumber = 1, more = true; more; pageNumber++) {
    const { data } = await request(path, { params: { ...params, pageNumber, pageSize: 100 }, signal })
    items.push(...data.items)
    more = data.hasNext
  }
  return items
}

export const api = {
  getAll,
  send: (method, path, body) => request(path, { method, body }),
  get: (path, params, signal) => request(path, { params, signal }).then((r) => r.data),
  save: (path, id, body) =>
    request(id ? `${path}/${id}` : path, { method: id ? 'PUT' : 'POST', body }),
  remove: (path, id) => request(`${path}/${id}`, { method: 'DELETE' }),
}
