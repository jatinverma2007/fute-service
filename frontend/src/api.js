// Thin fetch wrapper. The token lives in sessionStorage; no secret ever reaches the browser bundle.
const TOKEN_KEY = 'pcd_token'

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

async function request(method, path, body, isForm = false) {
  const headers = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(`/api${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError(0, 'NETWORK', 'The server could not be reached. Check your connection and try again.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') onUnauthorized()
    throw new ApiError(res.status, data.code || 'ERROR', data.detail || `Request failed (${res.status}).`)
  }
  return data
}

export const api = {
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  me: () => request('GET', '/auth/me'),
  dashboard: () => request('GET', '/dashboard'),
  org: () => request('GET', '/org'),
  updateOrg: (body) => request('PATCH', '/org/settings', body),
  projects: () => request('GET', '/projects'),
  project: (id) => request('GET', `/projects/${id}`),
  versions: (id) => request('GET', `/projects/${id}/versions`),
  version: (id) => request('GET', `/versions/${id}`),
  upload: (id, file) => { const f = new FormData(); f.append('file', file); return request('POST', `/projects/${id}/versions`, f, true) },
  compare: (id, base, target) => request('POST', `/projects/${id}/comparisons`, { base_version_id: base, target_version_id: target }),
  comparisons: (id) => request('GET', `/projects/${id}/comparisons`),
  comparison: (id) => request('GET', `/comparisons/${id}`),
  retry: (id) => request('POST', `/comparisons/${id}/retry`),
  changes: (params = {}) => request('GET', `/changes?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null))}`),
  change: (id) => request('GET', `/changes/${id}`),
  decide: (id, decision, comment) => request('POST', `/changes/${id}/decision`, { decision, comment }),
  feed: () => request('GET', '/feed/approved'),
  notifications: () => request('GET', '/notifications'),
  readNotification: (id) => request('POST', `/notifications/${id}/read`),
  readAll: () => request('POST', '/notifications/read-all'),
}
