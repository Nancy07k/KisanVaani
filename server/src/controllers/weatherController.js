import { getWeatherForecast } from '../services/weatherService.js';
import { AppError } from '../middleware/errorMiddleware.js';

export async function handleGetWeather(req, res, next) {
  try {
    const { location, latitude, longitude, locationLabel } = req.body || {};

    const hasLocation = typeof location === 'string' && location.trim().length > 0;
    const hasCoords = latitude !== undefined && longitude !== undefined;

    if (!hasLocation && !hasCoords) {
      throw new AppError(
        400,
        'LOCATION_REQUIRED',
        'Please provide a city/village name or grant location coordinates.'
      );
    }

    if (hasLocation && location.trim().length > 100) {
      throw new AppError(400, 'LOCATION_TOO_LONG', 'Location query must be under 100 characters.');
    }

    const weatherData = await getWeatherForecast({
      location: hasLocation ? location.trim() : undefined,
      latitude,
      longitude,
      locationLabel,
    });

    return res.status(200).json({
      success: true,
      data: weatherData,
    });
  } catch (error) {
    return next(error);
  }
}
