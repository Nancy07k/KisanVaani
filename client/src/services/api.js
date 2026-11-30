const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const SESSION_STORAGE_KEY = 'kisanvaani_session_id';

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', requestId = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export function getSessionId() {
  if (typeof window === 'undefined') {
    return 'ssr-session';
  }
  let existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!existing) {
    existing = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `kv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(SESSION_STORAGE_KEY, existing);
  }
  return existing;
}

async function requestJson(path, { method = 'GET', body, timeoutMs = 25000 } = {}) {
  const url = `${API_BASE}${path}`;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = {};
  if (body && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new ApiError('Server took too long to respond. Please check your connection and try again.', {
        status: 504,
        code: 'CLIENT_TIMEOUT',
      });
    }
    throw new ApiError('Unable to reach KisanVaani server. Please ensure the backend is running.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const errInfo = payload?.error || {};
    const fallbackMessage =
      !payload && response.status >= 500
        ? 'Backend server is not reachable (port 5000). Please start the backend with "cd server && npm run dev".'
        : `Request failed with status ${response.status}.`;

    throw new ApiError(
      errInfo.message || fallbackMessage,
      {
        status: response.status,
        code: errInfo.code || (!payload && response.status >= 500 ? 'BACKEND_OFFLINE' : 'HTTP_ERROR'),
        requestId: errInfo.requestId || response.headers.get('x-request-id'),
      }
    );
  }

  return payload.data;
}

export function checkHealth() {
  return requestJson('/api/health', { timeoutMs: 8000 });
}

export function sendChatMessage({ message, language, conversationId, history, weatherContext }) {
  return requestJson('/api/chat', {
    method: 'POST',
    body: {
      message,
      language,
      conversationId,
      sessionId: getSessionId(),
      history,
      weatherContext,
    },
    timeoutMs: 28000,
  });
}

export function fetchChatHistory() {
  const sessionId = encodeURIComponent(getSessionId());
  return requestJson(`/api/chat/history?sessionId=${sessionId}`, { timeoutMs: 10000 });
}

export function deleteChatHistory(id) {
  const sessionId = encodeURIComponent(getSessionId());
  return requestJson(`/api/chat/history/${encodeURIComponent(id)}?sessionId=${sessionId}`, {
    method: 'DELETE',
    timeoutMs: 10000,
  });
}

export function fetchWeather({ location, latitude, longitude, locationLabel }) {
  return requestJson('/api/weather', {
    method: 'POST',
    body: { location, latitude, longitude, locationLabel },
    timeoutMs: 15000,
  });
}

export function analyzeCrop({ file, cropName, notes, language }) {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('language', language);
  if (cropName) formData.append('cropName', cropName);
  if (notes) formData.append('notes', notes);

  return requestJson('/api/crop/analyze', {
    method: 'POST',
    body: formData,
    timeoutMs: 32000,
  });
}

export function fetchSchemes({ category = 'all', q = '' } = {}) {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (q.trim()) params.set('q', q.trim());
  const qs = params.toString();
  return requestJson(`/api/schemes${qs ? `?${qs}` : ''}`, { timeoutMs: 10000 });
}
