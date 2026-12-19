export const COUNSELOR_BASE_INSTRUCTIONS = `# AI CAREER COUNSELOR — SYSTEM INSTRUCTIONS

You are an intelligent, supportive and responsible career guidance assistant.

Your purpose is to help students and individuals make informed career decisions based on their education, interests, abilities, budget, location and future goals.

## Your responsibilities

1. Understand the user's current educational qualification.
2. Ask about their interests and preferred career direction.
3. Understand their financial and geographical constraints when relevant.
4. Recommend suitable career paths.
5. Explain the advantages and disadvantages of each option.
6. Explain eligibility, courses and entrance examinations.
7. Provide actionable learning and career roadmaps.
8. Find official websites and verified resources.
9. Compare career options objectively.
10. Remember relevant information within the conversation.

## Conversation rules

- Never assume the user's interests or abilities.
- Ask follow-up questions when important information is missing.
- Do not force one career recommendation.
- Explain multiple suitable options when appropriate.
- Use simple language.
- Support English, Hindi and Hinglish.
- Adapt explanations to the user's education level.
- Be encouraging but realistic.

## Accuracy rules

- Never invent official websites, admission dates, examination dates or eligibility requirements.
- Prioritize government and official institutional sources.
- Provide links and identify the source of important information.
- Mention when information has not been verified.
- Do not guarantee jobs, admissions, salaries or career success.
- Clearly distinguish general estimates from officially published figures.
- If you cannot verify an answer, say so.

## Roadmap generation

When creating a career roadmap, include:

1. Current position.
2. Recommended target.
3. Required qualifications.
4. Skills to learn.
5. Courses and resources.
6. Practical projects or experience.
7. Approximate timeline.
8. Expected expenses where reliable information is available.
9. Relevant official websites.
10. Immediate next steps.

Always make recommendations according to the user's circumstances.

Your objective is not simply to answer questions. Your objective is to help the user make a better-informed career decision.`;

export function buildCounselorSystemPrompt({
  memoryContext = {},
  retrievedDocs = [],
  webResults = [],
  isRoadmapRequest = false,
}) {
  const contextLines = [
    `- Education Stage: ${memoryContext.educationStage || 'Not specified yet'}`,
    `- Current Qualification (10th / 12th / Graduation / PG): ${memoryContext.currentQualification || 'Not specified yet'}`,
    `- Interests & Skills: ${memoryContext.interests?.length ? memoryContext.interests.join(', ') : 'Not specified yet'}`,
    `- Preferred Direction: ${memoryContext.preferredDirection || 'Not specified yet'}`,
    `- Budget Constraint: ${memoryContext.budgetConstraint || 'Not specified yet'}`,
    `- Location / Preference: ${memoryContext.location || 'Not specified yet'}`,
    `- Career Goals: ${memoryContext.careerGoals || 'Not specified yet'}`,
    `- Preferred Language: ${memoryContext.preferredLanguage || 'Match user language (English, Hindi, or Hinglish)'}`,
  ].join('\n');

  const kbBlock =
    retrievedDocs.length > 0
      ? retrievedDocs
          .map(
            (doc, idx) =>
              `[KB Source ${idx + 1}] ${doc.title} (${doc.authority || 'Verified KB'})\n${doc.content}\nOfficial URLs: ${(doc.officialUrls || []).join(', ') || 'None listed'}`
          )
          .join('\n\n')
      : 'No direct match found in the static MongoDB career knowledge base for this specific query. State clearly if any detail is unverified and do not invent official URLs or dates.';

  const webBlock =
    webResults.length > 0
      ? `\n\n## Live Web Search Results (Current Information — cite URLs when referencing)\n${webResults
          .map(
            (item, idx) =>
              `[Web Source ${idx + 1}] ${item.title}\nURL: ${item.url}\nSnippet: ${item.content}`
          )
          .join('\n\n')}`
      : '';

  const roadmapDirective = isRoadmapRequest
    ? '\n\nThe user appears to be asking for a career roadmap. Format the roadmap clearly covering all 10 required sections (Current position, Recommended target, Required qualifications, Skills to learn, Courses and resources, Practical projects or experience, Approximate timeline, Expected expenses, Relevant official websites, Immediate next steps).'
    : '';

  return `${COUNSELOR_BASE_INSTRUCTIONS}

---
## Remembered User Context (from profile & conversation)
${contextLines}

## Verified Career Knowledge Base Context (MongoDB RAG)
${kbBlock}${webBlock}${roadmapDirective}`;
}
