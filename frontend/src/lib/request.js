/** Calls the backend from the browser through this site's own address. */
export async function request(path, { method = 'GET', data, form, signal } = {}) {
  const response = await fetch(`/api/backend${path}`, {
    method,
    signal,
    headers: { 'X-Requested-With': 'taraju-admin', ...(data !== undefined && { 'Content-Type': 'application/json' }) },
    body: form ?? (data !== undefined ? JSON.stringify(data) : undefined)
  });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(result?.error?.message ?? 'The server could not be reached. Try again in a minute'), { status: response.status, details: result?.error?.details });
  return result;
}

/** Records a view or click without delaying the visitor. */
export function track(event) {
  try {
    const payload = JSON.stringify({ path: location.pathname, referrer: document.referrer || undefined, ...event });
    navigator.sendBeacon('/api/backend/events', new Blob([payload], { type: 'application/json' }));
  } catch {
    // Counting a click must never get in the way of the link itself
  }
}
