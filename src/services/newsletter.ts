import { skip, ApiError } from '../lib/skipApi';

export type NewsletterSubscribeResult =
  | { ok: true; duplicate: boolean }
  | { ok: false; message: string };

/** Email should already be normalized (trim + lowercase). The API treats a repeat signup as success. */
export async function subscribeToNewsletter(email: string, source: string): Promise<NewsletterSubscribeResult> {
  try {
    await skip.post('/newsletter', { email, source: source || 'unknown' }, false);
    return { ok: true, duplicate: false };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : 'Could not subscribe. Please try again.' };
  }
}
