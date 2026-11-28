import { Router } from 'express';
import { handleGetSchemes } from '../controllers/schemeController.js';

const router = Router();

router.get('/', handleGetSchemes);

export default router;
