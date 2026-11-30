import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';

const { generateContentMock, GoogleGenAIMock } = vi.hoisted(() => {
  const generateContentMock = vi.fn();
  const GoogleGenAIMock = vi.fn().mockImplementation(() => ({
    models: {
      generateContent: generateContentMock,
    },
  }));
  return { generateContentMock, GoogleGenAIMock };
});

vi.mock('@google/genai', () => ({
  GoogleGenAI: GoogleGenAIMock,
}));

import app from '../src/app.js';
import { validateUploadedCropImage } from '../src/services/cropService.js';

describe('KisanVaani Backend API', () => {
  const originalEnv = { ...process.env };
  let fetchSpy = null;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    generateContentMock.mockReset();
    GoogleGenAIMock.mockImplementation(() => ({
      models: {
        generateContent: generateContentMock,
      },
    }));
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    if (fetchSpy) {
      fetchSpy.mockRestore();
      fetchSpy = null;
    }
  });

  it('GET /api/health returns service status and capabilities', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('KisanVaani API');
    expect(res.body.data.aiConfigured).toBe(false);
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('POST /api/chat rejects empty message, too-long message, unsupported language, and oversized history', async () => {
    const emptyRes = await request(app).post('/api/chat').send({ message: '   ', language: 'hi' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('EMPTY_MESSAGE');

    const longRes = await request(app)
      .post('/api/chat')
      .send({ message: 'अ'.repeat(2005), language: 'hi' });
    expect(longRes.status).toBe(400);
    expect(longRes.body.error.code).toBe('MESSAGE_TOO_LONG');

    const langRes = await request(app).post('/api/chat').send({ message: 'गेहूं में खाद', language: 'fr' });
    expect(langRes.status).toBe(400);
    expect(langRes.body.error.code).toBe('UNSUPPORTED_LANGUAGE');

    const historyRes = await request(app)
      .post('/api/chat')
      .send({
        message: 'गेहूं की सिंचाई कब करें?',
        language: 'hi',
        history: Array.from({ length: 21 }, () => ({ role: 'user', content: 'test' })),
      });
    expect(historyRes.status).toBe(400);
    expect(historyRes.body.error.code).toBe('HISTORY_TOO_LARGE');
  });

  it('POST /api/chat returns 503 AI_NOT_CONFIGURED instead of fake data when GEMINI_API_KEY is missing', async () => {
    const res = await request(app).post('/api/chat').send({
      message: 'धान की फसल में पीलापन आ रहा है, क्या करें?',
      language: 'hi',
    });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('POST /api/chat calls Gemini with bounded history and returns normalized answer', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    generateContentMock.mockResolvedValueOnce({
      text: 'गेहूं में पहली सिंचाई बुवाई के 20-25 दिन बाद (ताज जड़ अवस्था) करें।',
    });

    const res = await request(app)
      .post('/api/chat')
      .send({
        message: 'पहला पानी कब दें?',
        language: 'hi',
        history: [{ role: 'user', content: 'मैंने गेहूं बोया है' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.answer).toContain('ताज जड़ अवस्था');
    expect(res.body.data.language).toBe('hi');
    expect(res.body.data.conversationId).toMatch(/^session-/);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });

  it('POST /api/chat falls back to next model on 503 and sanitizes non-alternating history', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    generateContentMock
      .mockRejectedValueOnce({ status: 503, message: 'high demand' })
      .mockResolvedValueOnce({ text: 'धान में यूरिया संतुलित मात्रा में दें।' });

    const res = await request(app)
      .post('/api/chat')
      .send({
        message: 'यूरिया कितना डालें?',
        language: 'hi',
        history: [
          { role: 'assistant', content: 'leading model should be dropped' },
          { role: 'user', content: 'धान की फसल है' },
          { role: 'user', content: '25 दिन की है' },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.model).toBe('gemini-3.5-flash-lite');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    const sentContents = generateContentMock.mock.calls[1][0].contents;
    expect(sentContents).toHaveLength(1);
    expect(sentContents[0].role).toBe('user');
  });

  it('GET /api/chat/history returns graceful stateless mode when DB is not connected', async () => {
    const res = await request(app).get('/api/chat/history');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.persistenceAvailable).toBe(false);
    expect(res.body.data.conversations).toEqual([]);
  });

  it('DELETE /api/chat/history/:id validates conversation id format', async () => {
    const res = await request(app).delete('/api/chat/history/not-an-object-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CONVERSATION_ID');
  });

  it('GET /api/schemes returns curated official schemes and supports filtering', async () => {
    const allRes = await request(app).get('/api/schemes');
    expect(allRes.status).toBe(200);
    expect(allRes.body.success).toBe(true);
    expect(allRes.body.data.schemes.length).toBeGreaterThanOrEqual(5);
    expect(allRes.body.data.schemes[0].officialUrl).toMatch(/^https:\/\//);

    const filteredRes = await request(app).get('/api/schemes?q=PM-KISAN');
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.schemes.some((s) => s.id === 'pm-kisan')).toBe(true);
  });

  it('POST /api/weather validates missing input and bad coordinates', async () => {
    const missingRes = await request(app).post('/api/weather').send({});
    expect(missingRes.status).toBe(400);
    expect(missingRes.body.error.code).toBe('LOCATION_REQUIRED');

    const badCoords = await request(app).post('/api/weather').send({ latitude: 999, longitude: 77 });
    expect(badCoords.status).toBe(400);
    expect(badCoords.body.error.code).toBe('INVALID_COORDINATES');
  });

  it('POST /api/weather fetches and normalizes Open-Meteo data cleanly', async () => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            { name: 'Varanasi', admin1: 'Uttar Pradesh', country: 'India', country_code: 'IN', latitude: 25.3176, longitude: 82.9739 },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          latitude: 25.32,
          longitude: 82.97,
          timezone: 'Asia/Kolkata',
          current: {
            time: '2026-11-28T11:00',
            temperature_2m: 24.5,
            apparent_temperature: 24.0,
            relative_humidity_2m: 58,
            precipitation: 0,
            weather_code: 1,
            wind_speed_10m: 8.2,
          },
          daily: {
            time: ['2026-11-28'],
            weather_code: [1],
            temperature_2m_max: [27.0],
            temperature_2m_min: [13.5],
            precipitation_sum: [0],
            precipitation_probability_max: [5],
          },
        }),
      });

    const res = await request(app).post('/api/weather').send({ location: 'Varanasi' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.provider).toBe('Open-Meteo');
    expect(res.body.data.locationName).toContain('Varanasi');
    expect(res.body.data.current.temperatureC).toBe(24.5);
  });

  it('POST /api/weather returns 404 for unknown location and 504 on timeout', async () => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [] }),
    });

    const notFoundRes = await request(app).post('/api/weather').send({ location: 'NoSuchVillageXYZ' });
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('LOCATION_NOT_FOUND');

    const timeoutErr = new Error('timed out');
    timeoutErr.name = 'TimeoutError';
    fetchSpy.mockRejectedValueOnce(timeoutErr);

    const timeoutRes = await request(app).post('/api/weather').send({ latitude: 25.3, longitude: 82.9 });
    expect(timeoutRes.status).toBe(504);
    expect(timeoutRes.body.error.code).toBe('WEATHER_TIMEOUT');
  });

  it('POST /api/crop/analyze rejects missing file, unsupported MIME, and spoofed/corrupt image content', async () => {
    const noFileRes = await request(app).post('/api/crop/analyze').field('language', 'hi');
    expect(noFileRes.status).toBe(400);
    expect(noFileRes.body.error.code).toBe('IMAGE_REQUIRED');

    const badMimeRes = await request(app)
      .post('/api/crop/analyze')
      .attach('image', Buffer.from('not an image'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(badMimeRes.status).toBe(400);
    expect(badMimeRes.body.error.code).toBe('UNSUPPORTED_IMAGE_TYPE');

    const spoofedPngRes = await request(app)
      .post('/api/crop/analyze')
      .attach('image', Buffer.from('fake-png-content-123456'), { filename: 'leaf.png', contentType: 'image/png' });
    expect(spoofedPngRes.status).toBe(400);
    expect(spoofedPngRes.body.error.code).toBe('INVALID_IMAGE_FILE');
  });

  it('POST /api/crop/analyze processes valid PNG with Gemini and returns retention disclosure', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    generateContentMock.mockResolvedValueOnce({
      text: 'पत्तियों पर हल्के धब्बे दिख रहे हैं। यह संभावित लक्षण हैं; पक्की जांच के लिए KVK से संपर्क करें।',
    });

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const res = await request(app)
      .post('/api/crop/analyze')
      .field('language', 'hi')
      .field('cropName', 'धान')
      .attach('image', validPng, { filename: 'leaf.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.retention.retained).toBe(false);
    expect(res.body.data.analysis).toContain('KVK');
  });

  it('validateUploadedCropImage accepts valid PNG and JPEG magic bytes', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(validateUploadedCropImage({ mimetype: 'image/png', buffer: pngHeader })).toBe('image/png');

    const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    expect(validateUploadedCropImage({ mimetype: 'image/jpeg', buffer: jpegHeader })).toBe('image/jpeg');
  });
});
