import { Router } from 'express';
import { handleGetWeather } from '../controllers/weatherController.js';
import { weatherRateLimiter } from '../middleware/errorMiddleware.js';

const router = Router();

router.post('/', weatherRateLimiter, handleGetWeather);

export default router;
