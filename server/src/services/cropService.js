import { AppError } from '../middleware/errorMiddleware.js';
import { analyzeCropImageWithAI } from './aiService.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function detectImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateUploadedCropImage(file) {
  if (!file) {
    throw new AppError(400, 'IMAGE_REQUIRED', 'Please select and upload a crop image (JPG, PNG, or WebP).');
  }

  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(400, 'UNSUPPORTED_IMAGE_TYPE', 'Only JPG, PNG, and WebP crop images are supported.');
  }

  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError(400, 'EMPTY_IMAGE_FILE', 'Uploaded image file is empty.');
  }

  if (file.buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError(400, 'FILE_TOO_LARGE', 'Image file is too large. Maximum allowed size is 5 MB.');
  }

  const detectedMime = detectImageSignature(file.buffer);
  if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
    throw new AppError(
      400,
      'INVALID_IMAGE_FILE',
      'Uploaded file content is corrupted or not a valid JPG, PNG, or WebP image.'
    );
  }

  return detectedMime;
}

export async function analyzeCropImage({ file, cropName, notes, language }) {
  const verifiedMimeType = validateUploadedCropImage(file);

  const aiResult = await analyzeCropImageWithAI({
    imageBuffer: file.buffer,
    mimeType: verifiedMimeType,
    cropName,
    notes,
    language,
  });

  return {
    analysis: aiResult.analysis,
    model: aiResult.model,
    language,
    imageMeta: {
      mimeType: verifiedMimeType,
      sizeBytes: file.buffer.length,
    },
    retention: {
      retained: false,
      disclosure: 'Image was processed in memory only and was not stored or retained on the server.',
    },
    disclaimer:
      language === 'bho'
        ? 'ई AI से मिलल संभावित जानकारी ह, पक्का जांच भा इलाज के गारंटी ना ह। दवाई छिटे से पहिले नजदीकी कृषि विज्ञान केंद्र (KVK) भा कृषि विशेषज्ञ से सलाह जरूर लीं।'
        : 'यह AI आधारित संभावित लक्षण विश्लेषण है, पक्का निदान या इलाज की गारंटी नहीं है। किसी भी रासायनिक छिड़काव से पहले अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि विशेषज्ञ से सलाह लें।',
  };
}

export { MAX_IMAGE_BYTES, ALLOWED_MIME_TYPES };
