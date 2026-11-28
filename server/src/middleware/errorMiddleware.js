import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import multer from 'multer';

export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export function attachRequestId(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = String(requestId);
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message,
          requestId: req.requestId,
        },
      });
    },
  });
}

export const chatRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many questions sent in a short time. Please wait a minute and try again.',
});

export const cropRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'Too many crop image requests. Please wait a minute and try again.',
});

export const weatherRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 45,
  message: 'Too many weather requests. Please wait a minute and try again.',
});

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
      requestId: req.requestId,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  const requestId = req.requestId;

  if (err instanceof multer.MulterError) {
    const isTooLarge = err.code === 'LIMIT_FILE_SIZE';
    return res.status(400).json({
      success: false,
      error: {
        code: isTooLarge ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR',
        message: isTooLarge
          ? 'Image file is too large. Maximum allowed size is 5 MB.'
          : 'Invalid file upload request.',
        requestId,
      },
    });
  }

  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
        requestId,
      },
    });
  }

  if (err instanceof AppError || err?.isOperational) {
    return res.status(err.statusCode || 400).json({
      success: false,
      error: {
        code: err.code || 'REQUEST_ERROR',
        message: err.message,
        requestId,
      },
    });
  }

  console.error(`[Error] requestId=${requestId}`, err?.message || err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred. Please try again shortly.',
      requestId,
    },
  });
}
