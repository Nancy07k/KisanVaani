import { AppError } from '../middleware/errorMiddleware.js';

const WMO_WEATHER_MAP = {
  0: { en: 'Clear sky', hi: 'साफ आसमान', bho: 'साफ आसमान' },
  1: { en: 'Mainly clear', hi: 'मुख्य रूप से साफ', bho: 'ज्यादातर साफ' },
  2: { en: 'Partly cloudy', hi: 'आंशिक बादल', bho: 'हल्का बादल' },
  3: { en: 'Overcast', hi: 'घने बादल', bho: 'घना बादल' },
  45: { en: 'Fog', hi: 'कोहरा', bho: 'कुहासा' },
  48: { en: 'Depositing rime fog', hi: 'घना कोहरा', bho: 'घना कुहासा' },
  51: { en: 'Light drizzle', hi: 'हल्की बूंदाबांदी', bho: 'हल्का फुहार' },
  53: { en: 'Moderate drizzle', hi: 'मध्यम बूंदाबांदी', bho: 'मध्यम फुहार' },
  55: { en: 'Dense drizzle', hi: 'तेज बूंदाबांदी', bho: 'तेज फुहार' },
  56: { en: 'Light freezing drizzle', hi: 'हल्की ठंडी बूंदाबांदी', bho: 'ठंडा हल्का फुहार' },
  57: { en: 'Dense freezing drizzle', hi: 'तेज ठंडी बूंदाबांदी', bho: 'तेज ठंडा फुहार' },
  61: { en: 'Slight rain', hi: 'हल्की बारिश', bho: 'हल्का बरसात' },
  63: { en: 'Moderate rain', hi: 'मध्यम बारिश', bho: 'मध्यम बरसात' },
  65: { en: 'Heavy rain', hi: 'तेज बारिश', bho: 'तेज बरसात' },
  66: { en: 'Light freezing rain', hi: 'हल्की ठंडी बारिश', bho: 'हल्का ठंडा बरसात' },
  67: { en: 'Heavy freezing rain', hi: 'तेज ठंडी बारिश', bho: 'तेज ठंडा बरसात' },
  71: { en: 'Slight snow', hi: 'हल्की बर्फबारी', bho: 'हल्का बर्फबारी' },
  73: { en: 'Moderate snow', hi: 'मध्यम बर्फबारी', bho: 'मध्यम बर्फबारी' },
  75: { en: 'Heavy snow', hi: 'तेज बर्फबारी', bho: 'तेज बर्फबारी' },
  77: { en: 'Snow grains', hi: 'बर्फ के कण', bho: 'बर्फ के दाना' },
  80: { en: 'Slight rain showers', hi: 'हल्की बौछारें', bho: 'हल्का झींसी' },
  81: { en: 'Moderate rain showers', hi: 'मध्यम बौछारें', bho: 'मध्यम झींसी' },
  82: { en: 'Violent rain showers', hi: 'तेज बौछारें', bho: 'तेज झींसी' },
  85: { en: 'Slight snow showers', hi: 'हल्की बर्फ बौछार', bho: 'हल्का बर्फ झींसी' },
  86: { en: 'Heavy snow showers', hi: 'तेज बर्फ बौछार', bho: 'तेज बर्फ झींसी' },
  95: { en: 'Thunderstorm', hi: 'आंधी-तूफान व बिजली', bho: 'आँधी-तूफान आ बिजली' },
  96: { en: 'Thunderstorm with hail', hi: 'ओलावृष्टि के साथ तूफान', bho: 'पत्थर-ओला के साथे तूफान' },
  99: { en: 'Heavy thunderstorm with hail', hi: 'तेज ओलावृष्टि व तूफान', bho: 'तेज ओला आ आँधी-तूफान' },
};

function describeWeatherCode(code) {
  return WMO_WEATHER_MAP[code] || { en: 'Variable weather', hi: 'बदलता मौसम', bho: 'बदलत मौसम' };
}

function buildFarmingAdvisory({ current, daily }) {
  const advisories = [];
  const rainProb = daily?.[0]?.precipitationProbabilityMax ?? 0;
  const wind = current.windSpeedKmh ?? 0;
  const temp = current.temperatureC ?? 25;

  if (rainProb >= 60 || (current.precipitationMm ?? 0) > 1) {
    advisories.push({
      hi: 'बारिश की संभावना अधिक है — छिड़काव (स्प्रे) और कटाई का काम मौसम साफ होने तक टालें।',
      bho: 'बरसात के आसार बा — दवाई छिड़काव आ कटनी मौसम साफ होखला पर ही करीं।',
      en: 'High rain chance — delay spraying and harvesting until weather clears.',
    });
  } else if (wind >= 20) {
    advisories.push({
      hi: 'तेज हवा चल रही है — कीटनाशक या खाद का छिड़काव करने से बचें।',
      bho: 'तेज हवा बा — अभी कीटनाशक भा खाद के छिड़काव मत करीं।',
      en: 'Strong winds — avoid pesticide or foliar spraying right now.',
    });
  }

  if (temp >= 38) {
    advisories.push({
      hi: 'अधिक गर्मी है — सिंचाई सुबह या शाम के समय करें ताकि पानी की बचत हो।',
      bho: 'गरमी ज्यादा बा — पटवन सबेरे भा साँझ के करीं जेसे पानी के बचत होखे।',
      en: 'High heat — irrigate during early morning or evening to reduce evaporation.',
    });
  }

  if (advisories.length === 0) {
    advisories.push({
      hi: 'सामान्य खेती कार्यों के लिए मौसम अनुकूल दिख रहा है। स्थानीय सलाह के लिए मौसम अपडेट देखते रहें।',
      bho: 'खेती के काम खातिर मौसम ठीक लउकत बा। आगे के जानकारी खातिर मौसम देखत रहीं।',
      en: 'Conditions appear suitable for routine field work. Continue monitoring local updates.',
    });
  }

  return advisories;
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  let response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError(504, 'WEATHER_TIMEOUT', 'Weather service timed out. Please try again.');
    }
    throw new AppError(502, 'WEATHER_NETWORK_ERROR', 'Unable to reach weather provider. Please check internet connectivity.');
  }

  if (!response.ok) {
    throw new AppError(502, 'WEATHER_UPSTREAM_ERROR', `Weather provider returned status ${response.status}.`);
  }

  return response.json();
}

export async function geocodeLocation(locationQuery, timeoutMs) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', locationQuery.trim());
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const data = await fetchJsonWithTimeout(url.toString(), timeoutMs);
  const results = Array.isArray(data?.results) ? data.results : [];

  if (results.length === 0) {
    throw new AppError(
      404,
      'LOCATION_NOT_FOUND',
      `Could not find location "${locationQuery.trim()}". Try entering a nearby district, town, or city in India.`
    );
  }

  const preferred = results.find((item) => item.country_code === 'IN') || results[0];
  const labelParts = [preferred.name, preferred.admin1, preferred.country].filter(Boolean);

  return {
    latitude: preferred.latitude,
    longitude: preferred.longitude,
    locationName: labelParts.join(', '),
  };
}

export async function getWeatherForecast({ location, latitude, longitude, locationLabel }) {
  const timeoutMs = Math.max(3000, Number(process.env.WEATHER_TIMEOUT_MS) || 10000);

  let resolvedLat = latitude;
  let resolvedLon = longitude;
  let resolvedName = locationLabel?.trim() || '';

  if (typeof location === 'string' && location.trim().length > 0) {
    const geo = await geocodeLocation(location, timeoutMs);
    resolvedLat = geo.latitude;
    resolvedLon = geo.longitude;
    resolvedName = geo.locationName;
  } else {
    resolvedLat = Number(resolvedLat);
    resolvedLon = Number(resolvedLon);
    if (
      !Number.isFinite(resolvedLat) ||
      !Number.isFinite(resolvedLon) ||
      resolvedLat < -90 ||
      resolvedLat > 90 ||
      resolvedLon < -180 ||
      resolvedLon > 180
    ) {
      throw new AppError(400, 'INVALID_COORDINATES', 'Provide a valid location name or latitude/longitude coordinates.');
    }
    if (!resolvedName) {
      resolvedName = `Lat ${resolvedLat.toFixed(2)}, Lon ${resolvedLon.toFixed(2)}`;
    }
  }

  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', String(resolvedLat));
  forecastUrl.searchParams.set('longitude', String(resolvedLon));
  forecastUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m'
  );
  forecastUrl.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max'
  );
  forecastUrl.searchParams.set('timezone', 'auto');
  forecastUrl.searchParams.set('forecast_days', '3');

  const raw = await fetchJsonWithTimeout(forecastUrl.toString(), timeoutMs);

  if (!raw?.current) {
    throw new AppError(502, 'WEATHER_INVALID_DATA', 'Weather provider returned incomplete forecast data.');
  }

  const currentDesc = describeWeatherCode(raw.current.weather_code);
  const current = {
    temperatureC: raw.current.temperature_2m,
    apparentTemperatureC: raw.current.apparent_temperature,
    humidity: raw.current.relative_humidity_2m,
    precipitationMm: raw.current.precipitation,
    windSpeedKmh: raw.current.wind_speed_10m,
    weatherCode: raw.current.weather_code,
    condition: currentDesc,
    observedAt: raw.current.time,
  };

  const dailyTimes = raw.daily?.time || [];
  const daily = dailyTimes.map((date, idx) => ({
    date,
    weatherCode: raw.daily.weather_code?.[idx],
    condition: describeWeatherCode(raw.daily.weather_code?.[idx]),
    tempMaxC: raw.daily.temperature_2m_max?.[idx],
    tempMinC: raw.daily.temperature_2m_min?.[idx],
    precipitationSumMm: raw.daily.precipitation_sum?.[idx],
    precipitationProbabilityMax: raw.daily.precipitation_probability_max?.[idx],
  }));

  return {
    provider: 'Open-Meteo',
    locationName: resolvedName,
    coordinates: {
      latitude: raw.latitude ?? resolvedLat,
      longitude: raw.longitude ?? resolvedLon,
    },
    timezone: raw.timezone || 'UTC',
    units: {
      temperature: '°C',
      humidity: '%',
      windSpeed: 'km/h',
      precipitation: 'mm',
    },
    fetchedAt: new Date().toISOString(),
    current,
    daily,
    advisories: buildFarmingAdvisory({ current, daily }),
  };
}
