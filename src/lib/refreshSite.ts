import { revalidatePath } from 'next/cache';

/**
 * Public pages are served from cache. Wrap every admin write that changes
 * public content with this, so a successful save shows on the site at once.
 */
export function refreshesSite<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    const res = await handler(...args);
    if (res.ok) revalidatePath('/', 'layout');
    return res;
  };
}
