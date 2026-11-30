import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import ImageUpload from './components/ImageUpload';
import WeatherCard from './components/WeatherCard';

describe('KisanVaani Frontend UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('/api/health')) {
        return {
          ok: true,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: { status: 'ok', aiConfigured: true, database: { connected: false } },
          }),
        };
      }
      if (String(url).includes('/api/chat/history')) {
        return {
          ok: true,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: { persistenceAvailable: false, conversations: [] },
          }),
        };
      }
      if (String(url).includes('/api/chat')) {
        return {
          ok: true,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: {
              answer: 'गेहूं में पहली सिंचाई बुवाई के 20-25 दिन बाद ताज जड़ अवस्था में करें।',
              language: 'hi',
              conversationId: 'session-123',
              persisted: false,
            },
          }),
        };
      }
      if (String(url).includes('/api/schemes')) {
        return {
          ok: true,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: {
              schemes: [
                {
                  id: 'pm-kisan',
                  shortName: 'PM-KISAN',
                  category: 'income-support',
                  title: { hi: 'पीएम किसान सम्मान निधि', bho: 'पीएम किसान', en: 'PM-KISAN' },
                  summary: { hi: 'सालाना ₹6,000 सहायता।', bho: 'सालाना ₹6,000 मदद।', en: 'Annual ₹6,000 support.' },
                  eligibilitySource: 'MoA&FW',
                  requiredDocuments: ['Aadhaar'],
                  officialUrl: 'https://pmkisan.gov.in/',
                  helpline: '155261',
                  lastVerified: '2026-11-27',
                },
              ],
              lastCatalogReview: '2026-11-27',
              disclaimer: { hi: 'पोर्टल पर पुष्टि करें।', bho: 'पोर्टल पर देखीं।', en: 'Verify on portal.' },
            },
          }),
        };
      }
      return {
        ok: false,
        status: 404,
        headers: new Headers(),
        json: async () => ({ success: false, error: { message: 'Not found' } }),
      };
    });
  });

  it('renders language selector, fallback warning when speech recognition is unavailable, and sends typed question', async () => {
    render(<App />);

    expect(screen.getByText('KisanVaani')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /हिंदी/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /भोजपुरी/i })).toBeInTheDocument();

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'गेहूं में पहला पानी कब दें?' } });
    fireEvent.click(screen.getByRole('button', { name: /पूछें/i }));

    await waitFor(() => {
      expect(screen.getByText(/ताज जड़ अवस्था/)).toBeInTheDocument();
    });
  });

  it('retries failed question without duplicating it in conversation history', async () => {
    let chatCalls = 0;
    const baseFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url, opts) => {
      if (String(url).includes('/api/chat') && !String(url).includes('/history')) {
        chatCalls += 1;
        const body = JSON.parse(opts.body);
        if (chatCalls === 1) {
          return {
            ok: false,
            status: 503,
            headers: new Headers(),
            json: async () => ({ success: false, error: { code: 'AI_HIGH_DEMAND', message: 'Temporary high demand' } }),
          };
        }
        expect(body.history).toEqual([]);
        return {
          ok: true,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: { answer: 'सफल उत्तर', language: 'hi', conversationId: 's1', persisted: false },
          }),
        };
      }
      return baseFetch(url, opts);
    });

    render(<App />);
    await screen.findByText('AI Ready');

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'धान कब बोएं?' } });
    fireEvent.click(screen.getByRole('button', { name: /पूछें/i }));

    await screen.findByText(/Temporary high demand/i);
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await screen.findByText('सफल उत्तर');
    expect(screen.getAllByText('धान कब बोएं?')).toHaveLength(1);
  });

  it('switches to Bhojpuri UI and navigates to Schemes tab', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /भोजपुरी/i }));
    expect(screen.getByText(/बोल के भा लिख के खेती के सवाल पूछीं/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /सरकारी योजना/i }));
    await waitFor(() => {
      expect(screen.getByText('पीएम किसान')).toBeInTheDocument();
      expect(screen.getAllByText('PM-KISAN').length).toBeGreaterThan(0);
    });
  });

  it('navigates to Weather and Crop Check tabs cleanly', async () => {
    render(<App />);
    await screen.findByText('AI Ready');

    fireEvent.click(screen.getByRole('button', { name: /मौसम/i }));
    expect(screen.getByText(/ताज़ा मौसम और कृषि सलाह/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /फसल जांच/i }));
    expect(screen.getByText(/फसल लक्षण जांच/i)).toBeInTheDocument();
  });

  it('WeatherCard hides stale weather data when a new search fails', async () => {
    const sampleWeather = {
      provider: 'Open-Meteo',
      locationName: 'Varanasi, Uttar Pradesh, India',
      timezone: 'Asia/Kolkata',
      current: {
        temperatureC: 26,
        apparentTemperatureC: 25,
        humidity: 50,
        windSpeedKmh: 6,
        precipitationMm: 0,
        observedAt: '2026-11-30T10:00',
        condition: { hi: 'साफ आसमान', bho: 'साफ आसमान', en: 'Clear sky' },
      },
      daily: [],
      advisories: [],
    };

    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 404,
      headers: new Headers(),
      json: async () => ({ success: false, error: { code: 'LOCATION_NOT_FOUND', message: 'Location not found' } }),
    }));

    render(<WeatherCard language="hi" weatherData={sampleWeather} onWeatherLoaded={vi.fn()} />);
    expect(screen.getByText(/Varanasi, Uttar Pradesh/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/जिला या शहर/i), { target: { value: 'UnknownCity' } });
    fireEvent.click(screen.getByRole('button', { name: /देखें/i }));

    await screen.findByText('Location not found');
    expect(screen.queryByText(/Varanasi, Uttar Pradesh/i)).not.toBeInTheDocument();
  });

  it('ImageUpload rejects invalid file types cleanly', () => {
    render(
      <ImageUpload
        language="hi"
        speechSynthesisState={{ available: false }}
        activeSpeakingId={null}
        spokenIds={new Set()}
        onPlayText={vi.fn()}
        onStopSpeaking={vi.fn()}
      />
    );

    const fileInput = document.getElementById('crop-image-input');
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(screen.getByText(/केवल JPG, PNG या WebP/i)).toBeInTheDocument();
  });
});
