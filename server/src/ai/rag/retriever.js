import { KnowledgeChunk } from '../../models/KnowledgeChunk.js';

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function keywordScore(queryTokens, doc, educationStage) {
  const titleText = doc.title.toLowerCase();
  const tagText = (doc.tags || []).join(' ').toLowerCase();
  const bodyText = doc.content.toLowerCase();

  let score = 0;
  for (const token of queryTokens) {
    if (titleText.includes(token)) score += 5;
    if (tagText.includes(token)) score += 3;
    if (bodyText.includes(token)) score += 1;
  }

  if (educationStage && (doc.educationStages || []).includes(educationStage)) {
    score += 3;
  }

  return score;
}

export async function retrieveRelevantKnowledge({ query, memoryContext = {}, limit = 4 }) {
  const chunks = await KnowledgeChunk.find().lean();
  if (chunks.length === 0) {
    return [];
  }

  const enrichedQuery = [
    query,
    memoryContext.currentQualification || '',
    memoryContext.educationStage || '',
    (memoryContext.interests || []).join(' '),
    memoryContext.preferredDirection || '',
    memoryContext.budgetConstraint || '',
    memoryContext.careerGoals || '',
  ]
    .filter(Boolean)
    .join(' ');

  const queryTokens = [...new Set(tokenize(enrichedQuery))];
  const scored = chunks
    .map((doc) => ({
      doc,
      score: keywordScore(queryTokens, doc, memoryContext.educationStage),
    }))
    .sort((a, b) => b.score - a.score);

  const positive = scored.filter((item) => item.score > 0).slice(0, limit);
  if (positive.length > 0) {
    return positive.map((item) => item.doc);
  }

  return scored.slice(0, Math.min(2, limit)).map((item) => item.doc);
}
