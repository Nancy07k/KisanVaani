import { Router } from 'express';
import {
  deleteConversation,
  getChatHistory,
  getConversationById,
  handleChat,
} from '../controllers/chatController.js';
import { chatRateLimiter } from '../middleware/errorMiddleware.js';

const router = Router();

router.post('/', chatRateLimiter, handleChat);
router.get('/history', getChatHistory);
router.get('/history/:id', getConversationById);
router.delete('/history/:id', deleteConversation);

export default router;
