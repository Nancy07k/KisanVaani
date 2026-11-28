import { analyzeCropImage } from '../services/cropService.js';
import { AppError } from '../middleware/errorMiddleware.js';

const SUPPORTED_LANGUAGES = new Set(['hi', 'bho']);

export async function handleAnalyzeCrop(req, res, next) {
  try {
    const rawLanguage = req.body?.language;
    const language = rawLanguage ? String(rawLanguage).trim() : 'hi';

    if (!SUPPORTED_LANGUAGES.has(language)) {
      throw new AppError(
        400,
        'UNSUPPORTED_LANGUAGE',
        'Unsupported language. Supported values are "hi" (Hindi) and "bho" (Bhojpuri).'
      );
    }

    const cropName = typeof req.body?.cropName === 'string' ? req.body.cropName.trim().slice(0, 80) : '';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : '';

    const result = await analyzeCropImage({
      file: req.file,
      cropName,
      notes,
      language,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
