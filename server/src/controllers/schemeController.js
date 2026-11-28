import { getCuratedSchemes } from '../services/schemeService.js';

export function handleGetSchemes(req, res) {
  const { category, q } = req.query;
  const result = getCuratedSchemes({
    category: typeof category === 'string' ? category : undefined,
    q: typeof q === 'string' ? q : undefined,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
}
