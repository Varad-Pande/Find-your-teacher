// Shared API client connecting both Student (:5173) and Faculty (:5174) websites
// In dev, Vite proxies /api -> http://localhost:3001.
// In production, set VITE_API_BASE=https://your-api-domain.com on both websites.

export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export const STUDENT_PORTAL_URL =
  import.meta.env.VITE_STUDENT_URL || 'http://localhost:5173';
export const FACULTY_PORTAL_URL =
  import.meta.env.VITE_FACULTY_URL || 'http://localhost:5174';

async function requestJson(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getTeachers: () => requestJson('/api/teachers/status'),
  updateTeacherStatus: (idOrCode, payload) =>
    requestJson(`/api/teachers/${encodeURIComponent(idOrCode)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getSchedule: () => requestJson('/api/teacher/schedule'),
  createSchedule: (payload) =>
    requestJson('/api/teacher/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteSchedule: (id) =>
    requestJson(`/api/teacher/schedule/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getDoubts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return requestJson(`/api/doubts${qs ? `?${qs}` : ''}`);
  },
  createDoubt: (payload) =>
    requestJson('/api/doubts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateDoubt: (id, payload) =>
    requestJson(`/api/doubts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteDoubt: (id) =>
    requestJson(`/api/doubts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  subscribeLiveEvents: (onEvent) => {
    if (typeof EventSource === 'undefined') return () => {};
    const source = new EventSource(`${API_BASE}/api/events`);
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(parsed);
      } catch {
        // Ignore malformed event payloads
      }
    };
    source.onerror = () => {
      // Browser auto-reconnects EventSource automatically
    };
    return () => source.close();
  },
};
