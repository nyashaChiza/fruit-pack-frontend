// lib/errors.ts
// FastAPI returns validation errors as an array of {loc, msg, type} objects
// under `detail`, not a plain string — screens that did
// `err?.response?.data?.detail || 'fallback'` directly were passing that
// array straight into a Toast/Alert, which just renders unhelpfully. This
// normalizes any backend/network error into a readable string.
export function getErrorMessage(err: any, fallback = 'Something went wrong. Please try again.'): string {
  const detail = err?.response?.data?.detail;

  if (typeof detail === 'string') return detail;

  if (Array.isArray(detail)) {
    const messages = detail
      .map((d: any) => d?.msg)
      .filter(Boolean);
    if (messages.length) return messages.join('\n');
  }

  if (err?.message === 'Network Error') {
    return 'Could not reach the server. Check your connection and try again.';
  }

  return fallback;
}
