import crypto from 'crypto';
import { counselorGraph } from '../ai/graph/counselorGraph.js';
import { checkGroqStatus } from '../ai/llm.js';
import { rebuildKnowledgeBase } from '../ai/rag/knowledgeBuilder.js';
import { isTavilyConfigured } from '../ai/search/tavilySearch.js';
import { ChatSession } from '../models/ChatSession.js';
import { KnowledgeChunk } from '../models/KnowledgeChunk.js';

function getOwnerFilter(req) {
  if (req.user) {
    return { user: req.user._id };
  }
  const guestToken = req.headers['x-guest-session'];
  if (guestToken && typeof guestToken === 'string' && guestToken.trim()) {
    return { guestSessionToken: guestToken.trim(), user: null };
  }
  return null;
}

function mergeProfileIntoMemory(userProfile = {}, sessionMemory = {}) {
  return {
    educationStage: sessionMemory.educationStage || userProfile.educationStage || '',
    currentQualification: sessionMemory.currentQualification || userProfile.currentQualification || '',
    interests:
      sessionMemory.interests?.length > 0
        ? sessionMemory.interests
        : userProfile.interests || [],
    preferredDirection: sessionMemory.preferredDirection || userProfile.preferredDirection || '',
    budgetConstraint: sessionMemory.budgetConstraint || userProfile.budgetConstraint || '',
    location: sessionMemory.location || userProfile.location || '',
    careerGoals: sessionMemory.careerGoals || userProfile.careerGoals || '',
    preferredLanguage: sessionMemory.preferredLanguage || userProfile.preferredLanguage || 'English',
  };
}

export async function getCounselorStatus(_req, res, next) {
  try {
    const [groq, chunkCount] = await Promise.all([
      checkGroqStatus(),
      KnowledgeChunk.countDocuments(),
    ]);

    res.json({
      ai: groq,
      webSearch: {
        provider: 'tavily',
        configured: isTavilyConfigured(),
      },
      knowledgeBase: {
        totalChunks: chunkCount,
        retrievalMode: 'keyword+context',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSessions(req, res, next) {
  try {
    const ownerFilter = getOwnerFilter(req);
    if (!ownerFilter) {
      return res.json({ sessions: [] });
    }

    const sessions = await ChatSession.find(ownerFilter)
      .sort({ updatedAt: -1 })
      .limit(20)
      .select('title updatedAt createdAt memoryContext')
      .lean();

    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

export async function getSessionById(req, res, next) {
  try {
    const ownerFilter = getOwnerFilter(req);
    if (!ownerFilter) {
      return res.status(401).json({ message: 'Session access requires authentication or guest token.' });
    }

    const session = await ChatSession.findOne({
      _id: req.params.id,
      ...ownerFilter,
    }).lean();

    if (!session) {
      return res.status(404).json({ message: 'Counseling session not found.' });
    }

    res.json({ session });
  } catch (err) {
    next(err);
  }
}

export async function deleteSession(req, res, next) {
  try {
    const ownerFilter = getOwnerFilter(req);
    if (!ownerFilter) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    const deleted = await ChatSession.findOneAndDelete({
      _id: req.params.id,
      ...ownerFilter,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Counseling session not found.' });
    }

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function chatWithCounselor(req, res, next) {
  try {
    const { message, sessionId, contextOverrides } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Please enter a message for the AI Career Counselor.' });
    }

    const trimmedMessage = message.trim();
    let guestToken = req.user ? null : req.headers['x-guest-session'] || null;
    if (!req.user && !guestToken) {
      guestToken = crypto.randomUUID();
    }

    let session = null;
    if (sessionId) {
      const ownerFilter = req.user ? { user: req.user._id } : { guestSessionToken: guestToken, user: null };
      session = await ChatSession.findOne({ _id: sessionId, ...ownerFilter });
    }

    if (!session) {
      session = new ChatSession({
        user: req.user ? req.user._id : null,
        guestSessionToken: guestToken,
        title: trimmedMessage.slice(0, 60) + (trimmedMessage.length > 60 ? '...' : ''),
        memoryContext: req.user ? mergeProfileIntoMemory(req.user.profile, {}) : {},
        messages: [],
      });
    }

    const mergedMemory = {
      ...mergeProfileIntoMemory(req.user?.profile, session.memoryContext),
      ...(contextOverrides && typeof contextOverrides === 'object' ? contextOverrides : {}),
    };

    const result = await counselorGraph.invoke({
      userMessage: trimmedMessage,
      chatHistory: session.messages.map((m) => ({ role: m.role, content: m.content })),
      memoryContext: mergedMemory,
    });

    session.memoryContext = result.memoryContext || mergedMemory;
    session.messages.push({
      role: 'user',
      content: trimmedMessage,
      sources: [],
      aiAvailable: true,
    });
    session.messages.push({
      role: 'assistant',
      content: result.reply,
      sources: result.sources || [],
      aiAvailable: result.aiAvailable,
      webSearchUsed: Boolean(result.webSearchUsed),
    });

    await session.save();

    res.json({
      sessionId: session._id,
      guestSessionToken: guestToken,
      title: session.title,
      reply: result.reply,
      sources: result.sources || [],
      memoryContext: session.memoryContext,
      aiAvailable: result.aiAvailable,
      modelUsed: result.modelUsed,
      webSearchUsed: Boolean(result.webSearchUsed),
      errorCode: result.errorCode || '',
      errorMessage: result.errorMessage || '',
    });
  } catch (err) {
    next(err);
  }
}

export async function reindexKnowledge(_req, res, next) {
  try {
    const summary = await rebuildKnowledgeBase();
    res.json({ message: 'Knowledge base reindexed.', summary });
  } catch (err) {
    next(err);
  }
}
