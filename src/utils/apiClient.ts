import { auth } from '../firebase';

/**
 * POST to our own /api routes. If someone is signed in, their Firebase ID token
 * is attached so the server can verify who they are (host-key grants and the
 * free-query quota are decided on the server, not from fields in the body).
 */
export async function postApi(path: string, body: unknown, extraHeaders: Record<string, string> = {}): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...extraHeaders };
  const user = auth.currentUser;
  if (user) {
    try {
      headers['Authorization'] = `Bearer ${await user.getIdToken()}`;
    } catch (err) {
      console.warn('Could not get ID token, sending request without it:', err);
    }
  }
  return fetch(path, { method: 'POST', headers, body: JSON.stringify(body) });
}
