import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('#lib/db', () => ({ db: {} }));
const { callGemini } = await import('./aiClient');

const ok = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text }] } }] }));
const fail = (status: number, body = '{}') => new Response(body, { status });
const opts = { apiKey: 'key', model: 'gemini-flash-lite-latest', systemInstruction: 'sys', parts: [{ text: 'hi' }], tag: 'test' };
const modelOf = (call: unknown[]) => decodeURIComponent(String(call[0]).split('/models/')[1].split(':')[0]);

afterEach(() => vi.unstubAllGlobals());

describe('callGemini', () => {
	it('needs a key', async () => {
		expect(await callGemini({ ...opts, apiKey: '' })).toEqual({ ok: false, error: 'NO_API_KEY', status: 400 });
	});

	it('returns the first non-thought text and falls back to the next model on errors', async () => {
		const fetch = vi.fn().mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok('{"items":[]}'));
		vi.stubGlobal('fetch', fetch);
		expect(await callGemini(opts)).toEqual({ ok: true, text: '{"items":[]}', model: 'gemini-3.5-flash-lite' });
		expect(fetch.mock.calls.map(modelOf)).toEqual(['gemini-flash-lite-latest', 'gemini-3.5-flash-lite']);
	});

	it('retries a model without the thinking option it rejects', async () => {
		const fetch = vi.fn()
			.mockResolvedValueOnce(fail(400, 'thinking_level is not supported'))
			.mockResolvedValueOnce(fail(400, 'thinking_budget is not supported'))
			.mockResolvedValueOnce(ok('done'));
		vi.stubGlobal('fetch', fetch);
		expect(await callGemini(opts)).toEqual({ ok: true, text: 'done', model: 'gemini-flash-lite-latest' });
		expect(JSON.parse(fetch.mock.calls[2][1].body).generationConfig.thinkingConfig).toBeUndefined();
	});

	it('stops at an invalid key and reports timeouts', async () => {
		const invalid = vi.fn().mockResolvedValue(fail(400, '{"error":{"message":"API key not valid"}}'));
		vi.stubGlobal('fetch', invalid);
		expect(await callGemini(opts)).toEqual({ ok: false, error: 'AI_CALL_FAILED', status: 400 });
		expect(invalid).toHaveBeenCalledTimes(1);

		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError')));
		expect(await callGemini(opts)).toEqual({ ok: false, error: 'AI_TIMEOUT', status: 504 });
	});
});
