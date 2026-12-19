import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { env } from '../../config/env.js';
import { classifyGroqError, invokeGroqChat } from '../llm.js';
import { buildCounselorSystemPrompt } from '../prompts/counselorSystemPrompt.js';
import { retrieveRelevantKnowledge } from '../rag/retriever.js';
import { isTavilyConfigured, searchTavily, shouldUseWebSearch } from '../search/tavilySearch.js';

const CounselorState = Annotation.Root({
  userMessage: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  chatHistory: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  memoryContext: Annotation({ reducer: (_prev, next) => next, default: () => ({}) }),
  isRoadmapRequest: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  needsWebSearch: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  retrievedDocs: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  webResults: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  webSearchUsed: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  sources: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  reply: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  aiAvailable: Annotation({ reducer: (_prev, next) => next, default: () => true }),
  modelUsed: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  errorCode: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  errorMessage: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
});

function inferMemoryUpdates(message, currentMemory = {}) {
  const lower = message.toLowerCase();
  const updated = { ...currentMemory };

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
    const budgetMatch = message.match(/(\d+\s*(?:k|thousand|lakh|lakhs|cr)|low\s*budget|free|govt)/i);
    if (budgetMatch) {
      updated.budgetConstraint = budgetMatch[0];
    }
  }

  if (/[\u0900-\u097F]/.test(message)) {
    updated.preferredLanguage = 'Hindi';
  } else if (/\b(kaise|kya|karna|chahiye|batao|mera|meri|mujhe|padhai|naukri|karu|bano)\b/i.test(lower)) {
    updated.preferredLanguage = 'Hinglish';
  }

  const isRoadmapRequest = /\b(roadmap|step[\s-]?by[\s-]?step|plan|path|kaise bane|guide me)\b/i.test(lower);
  const needsWebSearch = shouldUseWebSearch(message);

  return { updatedMemory: updated, isRoadmapRequest, needsWebSearch };
}

function buildFallbackMessage({ errorInfo, retrievedDocs, webResults, isRoadmapRequest }) {
  const combinedSources = [
    ...retrievedDocs.map((doc) => ({
      title: doc.title,
      url: doc.officialUrls?.[0] || '',
    })),
    ...webResults.map((w) => ({
      title: w.title,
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

async function analyzeContextNode(state) {
  const { updatedMemory, isRoadmapRequest, needsWebSearch } = inferMemoryUpdates(
    state.userMessage,
    state.memoryContext
  );
  return {
    memoryContext: updatedMemory,
    isRoadmapRequest,
    needsWebSearch,
  };
}

async function retrieveKnowledgeNode(state) {
  const retrievedDocs = await retrieveRelevantKnowledge({
    query: state.userMessage,
    memoryContext: state.memoryContext,
    limit: 4,
  });

  let webResults = [];
  let webSearchUsed = false;

  if (state.needsWebSearch && isTavilyConfigured()) {
    const searchOutcome = await searchTavily({
      userMessage: state.userMessage,
      memoryContext: state.memoryContext,
      maxResults: 4,
    });
    webResults = searchOutcome.results;
    webSearchUsed = searchOutcome.used;
  }

  const seenKeys = new Set();
  const sources = [];

  for (const doc of retrievedDocs) {
    const primaryUrl = doc.officialUrls?.[0] || '';
    const dedupeKey = `${doc.title}|${primaryUrl}`;
    if (!seenKeys.has(dedupeKey)) {
      seenKeys.add(dedupeKey);
      sources.push({
        title: doc.title,
        url: primaryUrl,
        authority: doc.authority || 'Verified KB',
      });
    }
  }

  for (const item of webResults) {
    const dedupeKey = `web|${item.url}`;
    if (!seenKeys.has(dedupeKey)) {
      seenKeys.add(dedupeKey);
      sources.push({
        title: item.title,
        url: item.url,
        authority: item.authority || 'Live Web Search (Tavily)',
      });
    }
  }

  return { retrievedDocs, webResults, webSearchUsed, sources };
}

async function generateResponseNode(state) {
  const systemPrompt = buildCounselorSystemPrompt({
    memoryContext: state.memoryContext,
    retrievedDocs: state.retrievedDocs,
    webResults: state.webResults,
    isRoadmapRequest: state.isRoadmapRequest,
  });

  try {
    const result = await invokeGroqChat({
      systemPrompt,
      chatHistory: (state.chatHistory || []).slice(-10),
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
    console.warn(`Groq counselor fallback [${errorInfo.code}]: ${errorInfo.userMessage}`);
    return {
      reply: buildFallbackMessage({
        errorInfo,
        retrievedDocs: state.retrievedDocs,
        webResults: state.webResults,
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
