import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import { isDBConnected } from '../config/db.js';
import { askAgriculturalAI } from '../services/aiService.js';
import { AppError } from '../middleware/errorMiddleware.js';

const SUPPORTED_LANGUAGES = new Set(['hi', 'bho']);
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_LENGTH = 20;

function validateLanguage(language) {
  if (language === undefined || language === null || language === '') {
    return 'hi';
  }
  if (typeof language !== 'string' || !SUPPORTED_LANGUAGES.has(language)) {
    throw new AppError(
      400,
      'UNSUPPORTED_LANGUAGE',
      'Unsupported language. Supported values are "hi" (Hindi) and "bho" (Bhojpuri).'
    );
  }
  return language;
}

function validateWeatherContext(weatherContext) {
  if (!weatherContext || typeof weatherContext !== 'object') {
    return null;
  }

  const { locationName, observedAt, temperatureC, humidity, windSpeedKmh, precipitationMm, conditionLabel } =
    weatherContext;

  if (typeof locationName !== 'string' || !locationName.trim() || !Number.isFinite(Number(temperatureC))) {
    return null;
  }

  return {
    locationName: locationName.trim().slice(0, 120),
    observedAt: typeof observedAt === 'string' ? observedAt.slice(0, 40) : 'recent',
    temperatureC: Number(temperatureC),
    humidity: Number.isFinite(Number(humidity)) ? Number(humidity) : 'N/A',
    windSpeedKmh: Number.isFinite(Number(windSpeedKmh)) ? Number(windSpeedKmh) : 'N/A',
    precipitationMm: Number.isFinite(Number(precipitationMm)) ? Number(precipitationMm) : 0,
    conditionLabel: typeof conditionLabel === 'string' ? conditionLabel.slice(0, 80) : 'Observed',
  };
}

function extractSessionId(req) {
  const raw = req.body?.sessionId ?? req.query?.sessionId ?? req.headers['x-session-id'];
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 100);
}

export async function handleChat(req, res, next) {
  try {
    const { message, language: rawLanguage, conversationId, sessionId, history, weatherContext } = req.body || {};

    if (typeof message !== 'string' || message.trim().length === 0) {
      throw new AppError(400, 'EMPTY_MESSAGE', 'Please enter or speak an agricultural question.');
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      throw new AppError(
        400,
        'MESSAGE_TOO_LONG',
        `Question is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`
      );
    }

    const language = validateLanguage(rawLanguage);

    if (history !== undefined && !Array.isArray(history)) {
      throw new AppError(400, 'INVALID_HISTORY', 'Conversation history must be an array.');
    }

    if (Array.isArray(history) && history.length > MAX_HISTORY_LENGTH) {
      throw new AppError(
        400,
        'HISTORY_TOO_LARGE',
        `Conversation history exceeds maximum allowed size (${MAX_HISTORY_LENGTH} turns).`
      );
    }

    const sanitizedWeather = validateWeatherContext(weatherContext);
    const safeSessionId = extractSessionId(req) || 'default-session';

    let effectiveHistory = Array.isArray(history) ? history : [];
    let existingDoc = null;

    if (isDBConnected() && typeof conversationId === 'string' && mongoose.Types.ObjectId.isValid(conversationId)) {
      existingDoc = await Conversation.findOne({ _id: conversationId, sessionId: safeSessionId });
      if (existingDoc && effectiveHistory.length === 0) {
        effectiveHistory = existingDoc.messages.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        }));
      }
    }

    const aiResult = await askAgriculturalAI({
      message: trimmedMessage,
      language,
      history: effectiveHistory,
      weatherContext: sanitizedWeather,
    });

    let resolvedConversationId =
      typeof conversationId === 'string' && conversationId.trim()
        ? conversationId.trim()
        : `session-${crypto.randomUUID()}`;
    let persisted = false;

    if (isDBConnected()) {
      if (existingDoc) {
        existingDoc.language = language;
        existingDoc.messages.push(
          { role: 'user', content: trimmedMessage, timestamp: new Date() },
          { role: 'assistant', content: aiResult.answer, timestamp: new Date() }
        );
        await existingDoc.save();
        resolvedConversationId = existingDoc._id.toString();
        persisted = true;
      } else {
        const titlePreview = trimmedMessage.length > 60 ? `${trimmedMessage.slice(0, 60)}...` : trimmedMessage;
        const created = await Conversation.create({
          sessionId: safeSessionId,
          language,
          title: titlePreview,
          messages: [
            { role: 'user', content: trimmedMessage, timestamp: new Date() },
            { role: 'assistant', content: aiResult.answer, timestamp: new Date() },
          ],
        });
        resolvedConversationId = created._id.toString();
        persisted = true;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        answer: aiResult.answer,
        language,
        conversationId: resolvedConversationId,
        model: aiResult.model,
        persisted,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getChatHistory(req, res, next) {
  try {
    if (!isDBConnected()) {
      return res.status(200).json({
        success: true,
        data: {
          persistenceAvailable: false,
          conversations: [],
        },
      });
    }

    const sessionId = extractSessionId(req);
    if (!sessionId) {
      return res.status(200).json({
        success: true,
        data: {
          persistenceAvailable: true,
          conversations: [],
        },
      });
    }

    const conversations = await Conversation.find({ sessionId })
      .sort({ updatedAt: -1 })
      .limit(25)
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        persistenceAvailable: true,
        conversations: conversations.map((c) => ({
          id: c._id.toString(),
          sessionId: c.sessionId,
          language: c.language,
          title: c.title,
          messages: c.messages,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getConversationById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError(400, 'INVALID_CONVERSATION_ID', 'Invalid conversation ID format.');
    }

    if (!isDBConnected()) {
      throw new AppError(503, 'DB_UNAVAILABLE', 'Conversation history persistence is not connected.');
    }

    const sessionId = extractSessionId(req);
    if (!sessionId) {
      throw new AppError(400, 'SESSION_ID_REQUIRED', 'Session ID is required to access a conversation.');
    }

    const conversation = await Conversation.findOne({ _id: id, sessionId }).lean();
    if (!conversation) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
    }

    return res.status(200).json({
      success: true,
      data: {
        id: conversation._id.toString(),
        sessionId: conversation.sessionId,
        language: conversation.language,
        title: conversation.title,
        messages: conversation.messages,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteConversation(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError(400, 'INVALID_CONVERSATION_ID', 'Invalid conversation ID format.');
    }

    if (!isDBConnected()) {
      throw new AppError(503, 'DB_UNAVAILABLE', 'Conversation history persistence is not connected.');
    }

    const sessionId = extractSessionId(req);
    if (!sessionId) {
      throw new AppError(400, 'SESSION_ID_REQUIRED', 'Session ID is required to delete a conversation.');
    }

    const deleted = await Conversation.findOneAndDelete({ _id: id, sessionId });
    if (!deleted) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
    }

    return res.status(200).json({
      success: true,
      data: {
        deletedId: id,
      },
    });
  } catch (error) {
    return next(error);
  }
}
