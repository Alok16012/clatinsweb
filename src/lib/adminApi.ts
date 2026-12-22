import { adminFetch } from './adminFetch';

/** JSON call to an admin API; throws the server's own message on failure. */
export async function adminApi<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await adminFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not save. Please try again.');
  return data as T;
}
