import { afterEach, describe, expect, it, vi } from 'vitest';
import { request } from './http';

afterEach(() => vi.unstubAllGlobals());

describe('credentialed API requests', () => {
  it('sends JSON and session cookies', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: 'ok' })));
    vi.stubGlobal('fetch', fetch);
    await expect(request('/auth/login', { method: 'POST', body: '{}' })).resolves.toEqual({ data: 'ok' });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/login'), expect.objectContaining({
      credentials: 'include', headers: expect.any(Headers), method: 'POST',
    }));
    expect(fetch.mock.calls[0][1].headers.get('Content-Type')).toBe('application/json');
  });

  it('normalizes server errors and handles empty responses', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'Check values.', fieldErrors: { title: ['Required'] } } }), { status: 422 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    await expect(request('/complaints')).rejects.toMatchObject({ status: 422, code: 'VALIDATION_ERROR', fieldErrors: { title: ['Required'] } });
    await expect(request('/auth/logout')).resolves.toBeUndefined();
  });
});
