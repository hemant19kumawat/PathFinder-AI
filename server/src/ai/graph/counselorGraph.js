import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { env } from '../../config/env.js';
import { logSafeError } from '../../utils/safeLogger.js';
import { classifyGroqError, invokeGroqChat } from '../llm.js';
import {
  buildCounselorSystemPrompt,
  buildOfficialWebsitePrompt,
} from '../prompts/counselorSystemPrompt.js';
import { retrieveRelevantKnowledge } from '../rag/retriever.js';
import {
  searchAndVerifyOfficialPortal,
  validateOfficialReply,
} from '../search/officialWebsite.js';
import {
  analyzeQuerySemantics,
  isPortalOrWebsiteIntent,
} from '../search/queryUnderstanding.js';
import { isTavilyConfigured, searchTavily, shouldUseWebSearch } from '../search/tavilySearch.js';

const CounselorState = Annotation.Root({
  userMessage: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  chatHistory: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  memoryContext: Annotation({ reducer: (_prev, next) => next, default: () => ({}) }),
  intent: Annotation({ reducer: (_prev, next) => next, default: () => 'career_counseling' }),
  semantics: Annotation({ reducer: (_prev, next) => next, default: () => ({}) }),
  isRoadmapRequest: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  needsWebSearch: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  retrievedDocs: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  webResults: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  webSearchUsed: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  officialSearchError: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  sources: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  reply: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  aiAvailable: Annotation({ reducer: (_prev, next) => next, default: () => true }),
  modelUsed: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  errorCode: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  errorMessage: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
});

function inferMemoryUpdates(message, currentMemory = {}) {
  const raw = String(message || '');
  const lower = raw.toLowerCase();
  const updated = { ...(currentMemory || {}) };

  if (/\b(10th|class 10|ssc|matric)\b/.test(lower) && !updated.educationStage) {
    updated.educationStage = 'after_10th';
  } else if (/\b(12th|class 12|hsc|pcm|pcb|intermediate)\b/.test(lower) && !updated.educationStage) {
    updated.educationStage = 'after_12th';
  } else if (/\b(b\.?tech|b\.?sc|b\.?com|b\.?a\b|bca|bba|graduation|graduate|college)\b/.test(lower) && !updated.educationStage) {
    updated.educationStage = 'graduation';
  } else if (/\b(m\.?tech|mba|m\.?sc|post[\s-]?grad|masters|phd)\b/.test(lower) && !updated.educationStage) {
    updated.educationStage = 'post_graduation';
  }

  if (/\b(budget|fees|afford|lakh|cheap|low cost|free|scholarship)\b/.test(lower) && !updated.budgetConstraint) {
    const budgetMatch = raw.match(/(\d+\s*(?:k|thousand|lakh|lakhs|cr)|low\s*budget|free|govt)/i);
    if (budgetMatch) {
      updated.budgetConstraint = budgetMatch[0];
    }
  }

  if (/[\u0900-\u097F]/.test(raw)) {
    updated.preferredLanguage = 'Hindi';
  } else if (
    /\b(kaise|kya|karna|chahiye|batao|mera|meri|mujhe|padhai|naukri|karu|bano|link\s+do|website\s+batao|kaha\s+se\s+bharu|bharu)\b/i.test(
      lower
    )
  ) {
    updated.preferredLanguage = 'Hinglish';
  }

  return updated;
}

function buildFallbackMessage({ errorInfo, retrievedDocs, webResults, isRoadmapRequest }) {
  const combinedSources = [
    ...retrievedDocs.map((doc) => ({
      title: doc.title || 'Verified Career Guide',
      url: doc.officialUrls?.[0] || '',
    })),
    ...webResults.map((w) => ({
      title: w.title || w.url,
      url: w.url,
    })),
  ];

  const sourceList = combinedSources
    .map((src) => `- **${src.title}**${src.url ? ` (${src.url})` : ''}`)
    .join('\n');

  const roadmapNote = isRoadmapRequest
    ? '\n\nOnce Groq AI responds normally, I will generate the full 10-step personalized roadmap for your profile.'
    : '';

  return (
    `${errorInfo.userMessage}\n\n` +
    `Meanwhile, our **verified Career Knowledge Base** retrieved these relevant resources for your question:\n` +
    `${sourceList || '- Explore all verified guides in the Career Explorer module.'}` +
    `${roadmapNote}`
  );
}

function buildUnverifiedWebsiteReply({ targetEntity, preferredLanguage, searchError }) {
  const entityLabel = targetEntity || 'this institution or exam';
  if (preferredLanguage === 'Hindi') {
    return searchError
      ? `लाइव वेब सर्च उपलब्ध न होने के कारण **${entityLabel}** की आधिकारिक वेबसाइट सत्यापित नहीं की जा सकी। कृपया बाद में पुनः प्रयास करें।`
      : `मैं **${entityLabel}** की आधिकारिक वेबसाइट को विश्वसनीय सर्च परिणामों से सत्यापित नहीं कर सका। कृपया सही नाम लिखकर दोबारा पूछें।`;
  }
  if (preferredLanguage === 'Hinglish') {
    return searchError
      ? `Abhi live web search available nahi hai, isliye **${entityLabel}** ki official website verify nahi ho saki. Kripya thodi der baad try karein.`
      : `Main **${entityLabel}** ki official website trusted search results se verify nahi kar paya. Kripya exact institution ya exam ka naam likhkar dobara poochein.`;
  }
  return searchError
    ? `Live web search is currently unavailable (${searchError}), so I cannot verify the official website for **${entityLabel}** right now instead of guessing a link.`
    : `I could not verify the official website for **${entityLabel}** from trusted search results. Please double-check the exact name of the institution, exam, or portal and try again.`;
}

async function analyzeContextNode(state) {
  const updatedMemory = inferMemoryUpdates(state.userMessage, state.memoryContext);
  const semantics = await analyzeQuerySemantics({
    userMessage: state.userMessage,
    chatHistory: state.chatHistory,
  });

  if (semantics.intent === 'clarification_needed' || semantics.isAmbiguous) {
    return {
      memoryContext: updatedMemory,
      intent: 'clarification_needed',
      semantics,
      isRoadmapRequest: false,
      needsWebSearch: false,
    };
  }

  if (isPortalOrWebsiteIntent(semantics.intent)) {
    return {
      memoryContext: updatedMemory,
      intent: 'official_website',
      semantics,
      isRoadmapRequest: false,
      needsWebSearch: true,
    };
  }

  const isRoadmapRequest = /\b(roadmap|step[\s-]?by[\s-]?step|plan|path|kaise bane|guide me)\b/i.test(
    String(state.userMessage || '').toLowerCase()
  );
  const needsWebSearch = shouldUseWebSearch(state.userMessage);

  return {
    memoryContext: updatedMemory,
    intent: 'career_counseling',
    semantics,
    isRoadmapRequest,
    needsWebSearch,
  };
}

async function retrieveKnowledgeNode(state) {
  if (state.intent === 'clarification_needed') {
    return {
      retrievedDocs: [],
      webResults: [],
      webSearchUsed: false,
      officialSearchError: '',
      sources: [],
    };
  }

  // For official website & registration queries:
  // Check verified MongoDB OfficialPortal registry + Authority-scoped Tavily search.
  // NEVER inject unrelated career RAG docs!
  if (state.intent === 'official_website') {
    const outcome = await searchAndVerifyOfficialPortal({
      userMessage: state.userMessage,
      semantics: state.semantics,
    });
    return {
      retrievedDocs: [],
      webResults: outcome.candidates || [],
      webSearchUsed: Boolean(outcome.searched && outcome.candidates?.length),
      officialSearchError: outcome.error || '',
      sources: [],
    };
  }

  let retrievedDocs = [];
  let webResults = [];
  let webSearchUsed = false;

  try {
    retrievedDocs = await retrieveRelevantKnowledge({
      query: state.userMessage,
      memoryContext: state.memoryContext,
      limit: 3,
    });
  } catch (err) {
    logSafeError('RAGRetrieval', err);
    retrievedDocs = [];
  }

  if (state.needsWebSearch && isTavilyConfigured()) {
    try {
      const searchOutcome = await searchTavily({
        userMessage: state.userMessage,
        memoryContext: state.memoryContext,
        maxResults: 3,
      });
      webResults = searchOutcome.results || [];
      webSearchUsed = Boolean(searchOutcome.used);
    } catch (err) {
      logSafeError('TavilySearchNode', err);
      webResults = [];
      webSearchUsed = false;
    }
  }

  const seenKeys = new Set();
  const sources = [];

  for (const doc of retrievedDocs) {
    const title = doc.title || doc.sourceId || 'Verified Career Source';
    const primaryUrl = doc.officialUrls?.[0] || '';
    const dedupeKey = `${title}|${primaryUrl}`;
    if (!seenKeys.has(dedupeKey)) {
      seenKeys.add(dedupeKey);
      sources.push({
        title,
        url: primaryUrl,
        authority: doc.authority || 'Verified KB',
      });
    }
  }

  for (const item of webResults) {
    const title = item.title || item.url || 'Web Source';
    const dedupeKey = `web|${item.url}`;
    if (!seenKeys.has(dedupeKey)) {
      seenKeys.add(dedupeKey);
      sources.push({
        title,
        url: item.url,
        authority: item.authority || 'Live Web Search (Tavily)',
      });
    }
  }

  return {
    retrievedDocs,
    webResults,
    webSearchUsed,
    officialSearchError: '',
    sources,
  };
}

async function generateOfficialWebsiteResponse(state) {
  const preferredLanguage = state.memoryContext?.preferredLanguage || 'English';
  const targetEntity = state.semantics?.entity || '';
  const authorityName = state.semantics?.authority || '';

  if (state.officialSearchError || !state.webResults || state.webResults.length === 0) {
    return {
      reply: buildUnverifiedWebsiteReply({
        targetEntity,
        preferredLanguage,
        searchError: state.officialSearchError,
      }),
      sources: [],
      webSearchUsed: false,
      aiAvailable: true,
      modelUsed: '',
      errorCode: '',
      errorMessage: '',
    };
  }

  try {
    const systemPrompt = buildOfficialWebsitePrompt({
      userMessage: state.userMessage,
      semantics: state.semantics,
      preferredLanguage,
      candidates: state.webResults,
    });

    const result = await invokeGroqChat({
      systemPrompt,
      chatHistory: [],
      userMessage: state.userMessage,
      model: env.groqModel,
    });

    const validated = validateOfficialReply({
      reply: result.content,
      candidates: state.webResults,
      targetEntity,
      authorityName,
    });

    return {
      reply: validated.reply,
      sources: validated.usedSources,
      webSearchUsed: validated.usedSources.length > 0,
      aiAvailable: true,
      modelUsed: result.modelUsed,
      errorCode: '',
      errorMessage: '',
    };
  } catch (err) {
    const errorInfo = classifyGroqError(err);
    logSafeError(`GroqOfficialWebsite:${errorInfo.code}`, err);

    const best = state.webResults[0];
    if (best && (best.fromDatabaseRegistry || best.score >= 55)) {
      const isReg = state.semantics?.action === 'registration';
      const label = isReg ? 'Register on Official Portal' : 'Visit Official Website';
      const authorityLine = authorityName ? `\nAuthority: ${authorityName}` : '';
      return {
        reply: `${targetEntity || best.title} – Official Portal\n[${label}](${best.url})${authorityLine}`,
        sources: [
          {
            title: best.title || best.hostname,
            url: best.url,
            authority: best.authorityLabel || 'Verified Official Website (Tavily)',
          },
        ],
        webSearchUsed: true,
        aiAvailable: false,
        modelUsed: '',
        errorCode: errorInfo.code,
        errorMessage: errorInfo.userMessage,
      };
    }

    return {
      reply: `${errorInfo.userMessage} Therefore, I cannot verify the official website for **${targetEntity}** right now.`,
      sources: [],
      webSearchUsed: false,
      aiAvailable: false,
      modelUsed: '',
      errorCode: errorInfo.code,
      errorMessage: errorInfo.userMessage,
    };
  }
}

async function generateResponseNode(state) {
  if (state.intent === 'clarification_needed') {
    return {
      reply:
        state.semantics?.clarificationQuestion ||
        'Could you clarify which specific exam, course, college, or portal you are asking about?',
      sources: [],
      webSearchUsed: false,
      aiAvailable: true,
      modelUsed: env.groqModel,
      errorCode: '',
      errorMessage: '',
    };
  }

  if (state.intent === 'official_website') {
    return generateOfficialWebsiteResponse(state);
  }

  try {
    const systemPrompt = buildCounselorSystemPrompt({
      memoryContext: state.memoryContext,
      retrievedDocs: state.retrievedDocs,
      webResults: state.webResults,
      isRoadmapRequest: state.isRoadmapRequest,
    });

    const result = await invokeGroqChat({
      systemPrompt,
      chatHistory: (state.chatHistory || []).slice(-6),
      userMessage: state.userMessage,
      model: env.groqModel,
    });

    return {
      reply: result.content,
      aiAvailable: true,
      modelUsed: result.modelUsed,
      errorCode: '',
      errorMessage: '',
    };
  } catch (err) {
    const errorInfo = classifyGroqError(err);
    logSafeError(`GroqCounselor:${errorInfo.code}`, err);
    return {
      reply: buildFallbackMessage({
        errorInfo,
        retrievedDocs: state.retrievedDocs || [],
        webResults: state.webResults || [],
        isRoadmapRequest: state.isRoadmapRequest,
      }),
      aiAvailable: false,
      modelUsed: '',
      errorCode: errorInfo.code,
      errorMessage: errorInfo.userMessage,
    };
  }
}

const workflow = new StateGraph(CounselorState)
  .addNode('analyzeContext', analyzeContextNode)
  .addNode('retrieveKnowledge', retrieveKnowledgeNode)
  .addNode('generateResponse', generateResponseNode)
  .addEdge(START, 'analyzeContext')
  .addEdge('analyzeContext', 'retrieveKnowledge')
  .addEdge('retrieveKnowledge', 'generateResponse')
  .addEdge('generateResponse', END);

export const counselorGraph = workflow.compile();
