import { useState } from 'react';
import {
  AlertCircle,
  CloudRain,
  Compass,
  Droplets,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import { fetchWeather } from '../services/api';

const QUICK_LOCATIONS = ['Varanasi', 'Patna', 'Gorakhpur', 'Lucknow', 'Ludhiana', 'Indore'];

function formatObservedTime(isoLike) {
  if (!isoLike) return '';
  const parsed = new Date(isoLike);
  if (Number.isNaN(parsed.getTime())) return isoLike;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function WeatherCard({ language = 'hi', weatherData, onWeatherLoaded }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(weatherData ? 'data' : 'idle'); // idle | loading | data | location_error | api_error
  const [errorMsg, setErrorMsg] = useState('');

  const isBho = language === 'bho';

  const loadBySearch = async (locationName) => {
    const clean = locationName.trim();
    if (!clean) return;
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await fetchWeather({ location: clean });
      onWeatherLoaded?.(data);
      setStatus('data');
    } catch (err) {
      setStatus('api_error');
      setErrorMsg(err.message || 'मौसम की जानकारी नहीं मिल सकी।');
    }
  };

  const loadByGeolocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('location_error');
      setErrorMsg(
        isBho
          ? 'रउआ के ब्राउज़र में लोकेशन के सुविधा नइखे। कृपया नीचे गांव/शहर के नाम लिखीं।'
          : 'आपके ब्राउज़र में लोकेशन सुविधा उपलब्ध नहीं है। कृपया शहर या जिले का नाम लिखें।'
      );
      return;
    }

    setStatus('loading');
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await fetchWeather({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            locationLabel: isBho ? 'रउआ के मौजूदा स्थान' : 'आपका वर्तमान स्थान',
          });
          onWeatherLoaded?.(data);
          setStatus('data');
        } catch (err) {
          setStatus('api_error');
          setErrorMsg(err.message || 'मौसम सेवा से डेटा नहीं मिल सका।');
        }
      },
      () => {
        setStatus('location_error');
        setErrorMsg(
          isBho
            ? 'लोकेशन अनुमति ना मिलल। कृपया नीचे आपन जिला भा शहर के नाम खोज के देखीं।'
            : 'लोकेशन की अनुमति नहीं मिली। कृपया नीचे अपना जिला या शहर लिखकर मौसम देखें।'
        );
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    loadBySearch(query);
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-6 shadow-sm space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-emerald-950">
          {isBho ? 'ताज़ा मौसम आ खेती सलाह' : 'ताज़ा मौसम और कृषि सलाह'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {isBho
            ? 'असली मौसम जानकारी (Open-Meteo) खातिर आपन शहर/जिला चुनीं भा GPS लोकेशन दीं।'
            : 'वास्तविक मौसम डेटा (Open-Meteo) देखने के लिए अपना शहर/जिला चुनें या वर्तमान लोकेशन का उपयोग करें।'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isBho ? 'जिला भा शहर लिखीं (जइसे: Patna, Varanasi)' : 'जिला या शहर लिखें (जैसे: Varanasi, Patna, Indore)'}
            className="w-full rounded-xl border border-emerald-300 bg-emerald-50/30 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>
        <button
          type="submit"
          disabled={!query.trim() || status === 'loading'}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-400"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>{isBho ? 'खोजीं' : 'देखें'}</span>
        </button>
        <button
          type="button"
          onClick={loadByGeolocation}
          disabled={status === 'loading'}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>{isBho ? 'हमर लोकेशन' : 'मेरा स्थान'}</span>
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">
          {isBho ? 'प्रमुख क्षेत्र:' : 'त्वरित चुनें:'}
        </span>
        {QUICK_LOCATIONS.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => {
              setQuery(city);
              loadBySearch(city);
            }}
            className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
          >
            {city}
          </button>
        ))}
      </div>

      {status === 'loading' && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 py-8 text-sm font-medium text-emerald-900">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-700" aria-hidden="true" />
          <span>{isBho ? 'ताज़ा मौसम डेटा लावल जा रहल बा...' : 'ताज़ा मौसम डेटा प्राप्त किया जा रहा है...'}</span>
        </div>
      )}

      {(status === 'location_error' || status === 'api_error') && errorMsg && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {weatherData && status !== 'loading' && status !== 'api_error' && status !== 'location_error' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-700 to-emerald-800 p-5 text-white shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-emerald-100 text-xs font-medium">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{weatherData.locationName}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-4xl font-bold">
                    {weatherData.current.temperatureC}°C
                  </span>
                  <span className="text-base font-medium text-emerald-100">
                    {(isBho ? weatherData.current.condition?.bho : weatherData.current.condition?.hi) ||
                      weatherData.current.condition?.hi}{' '}
                    ({weatherData.current.condition?.en})
                  </span>
                </div>
              </div>

              <div className="text-right text-xs text-emerald-100">
                <p className="font-semibold">Provider: {weatherData.provider}</p>
                <p>Observed: {formatObservedTime(weatherData.current.observedAt)}</p>
                <p>Timezone: {weatherData.timezone}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white/15 p-3">
                <div className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <Thermometer className="h-3.5 w-3.5" />
                  <span>{isBho ? 'महसूस गरमी' : 'महसूस तापमान'}</span>
                </div>
                <p className="mt-1 text-lg font-bold">{weatherData.current.apparentTemperatureC}°C</p>
              </div>
              <div className="rounded-xl bg-white/15 p-3">
                <div className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <Droplets className="h-3.5 w-3.5" />
                  <span>{isBho ? 'नमी (Humidity)' : 'नमी (Humidity)'}</span>
                </div>
                <p className="mt-1 text-lg font-bold">{weatherData.current.humidity}%</p>
              </div>
              <div className="rounded-xl bg-white/15 p-3">
                <div className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <Wind className="h-3.5 w-3.5" />
                  <span>{isBho ? 'हवा (Wind)' : 'हवा (Wind)'}</span>
                </div>
                <p className="mt-1 text-lg font-bold">{weatherData.current.windSpeedKmh} km/h</p>
              </div>
              <div className="rounded-xl bg-white/15 p-3">
                <div className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <CloudRain className="h-3.5 w-3.5" />
                  <span>{isBho ? 'बरसात (Rain)' : 'वर्षा (Rain)'}</span>
                </div>
                <p className="mt-1 text-lg font-bold">{weatherData.current.precipitationMm} mm</p>
              </div>
            </div>
          </div>

          {Array.isArray(weatherData.advisories) && weatherData.advisories.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <h3 className="text-sm font-bold text-emerald-950">
                {isBho ? 'मौसम आधारित खेती सलाह' : 'मौसम आधारित कृषि सलाह'}
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-emerald-900">
                {weatherData.advisories.map((adv, idx) => (
                  <li key={idx}>• {isBho ? adv.bho : adv.hi}</li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(weatherData.daily) && weatherData.daily.length > 0 && (
            <div>
              <h3 className="mb-2.5 text-sm font-bold text-emerald-950">
                {isBho ? 'आवे वाला 3 दिन के अनुमान' : 'आगामी 3 दिनों का पूर्वानुमान'}
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {weatherData.daily.map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5"
                  >
                    <p className="text-xs font-semibold text-emerald-800">{day.date}</p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {(isBho ? day.condition?.bho : day.condition?.hi) || day.condition?.hi}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {isBho
                        ? `ज्यादा ${day.tempMaxC}°C / कम ${day.tempMinC}°C`
                        : `अधिकतम ${day.tempMaxC}°C / न्यूनतम ${day.tempMinC}°C`}
                    </p>
                    <p className="mt-1 text-xs text-emerald-800 font-medium">
                      {isBho
                        ? `बरसात आसार: ${day.precipitationProbabilityMax ?? 0}% (${day.precipitationSumMm ?? 0} mm)`
                        : `बारिश संभावना: ${day.precipitationProbabilityMax ?? 0}% (${day.precipitationSumMm ?? 0} mm)`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
