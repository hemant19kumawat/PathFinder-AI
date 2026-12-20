import { env } from '../../config/env.js';
import { logSafeError, redactSecrets } from '../../utils/safeLogger.js';
import { invokeGroqJson, isGroqConfigured } from '../llm.js';

const WEBSITE_INTENTS = new Set([
  'official_website',
  'course_registration',
  'exam_registration',
  'admission_portal',
  'scholarship_portal',
  'result_portal',
]);

const COUNSELING_OVERRIDE_RE =
  /\b(roadmap|step[\s-]?by[\s-]?step|compare|comparison|pros\s+and\s+cons|career\s+options|syllabus|salary|future\s+scope|eligibility\s+and\s+fees|which\s+career|should\s+i\s+choose)\b/i;

const WEBSITE_OR_REG_SIGNAL_RE =
  /\b(official\s*(?:web\s*site|site|portal|url|link)|web\s*site|portal|url|link|register|registration|apply|application|admission|form|bharu|bhare|result|scholarship)\b|(वेबसाइट|पोर्टल|लिंक|फॉर्म|रजिस्ट्रेशन)/i;

const ABBREVIATION_EXPANSIONS = [
  {
    re: /\bca(\s+foundation|\s+intermediate|\s+final|\s+course)?\b/i,
    entity: 'Chartered Accountancy',
    authority: 'Institute of Chartered Accountants of India (ICAI)',
    domainHint: 'icai.org',
    intent: 'course_registration',
    requiredPage: 'student_registration_portal',
    searchQuery: 'ICAI Chartered Accountancy student course registration official self service portal',
  },
  {
    re: /\bneet(\s*ug|\s*pg)?\b/i,
    entity: 'NEET UG',
    authority: 'National Testing Agency (NTA)',
    domainHint: 'nta.nic.in',
    intent: 'exam_registration',
    requiredPage: 'exam_registration_portal',
    searchQuery: 'NTA NEET UG official exam registration portal',
  },
  {
    re: /\bjee(\s*main|\s*mains|\s*advanced)?\b/i,
    entity: 'JEE Main',
    authority: 'National Testing Agency (NTA)',
    domainHint: 'nta.nic.in',
    intent: 'exam_registration',
    requiredPage: 'exam_registration_portal',
    searchQuery: 'NTA JEE Main official application registration portal',
  },
  {
    re: /\bcuet(\s*ug|\s*pg)?\b/i,
    entity: 'CUET',
    authority: 'National Testing Agency (NTA)',
    domainHint: 'nta.nic.in',
    intent: 'exam_registration',
    requiredPage: 'exam_application_portal',
    searchQuery: 'NTA CUET official application registration portal',
  },
  {
    re: /\bnimcet\b/i,
    entity: 'NIMCET',
    authority: 'NIMCET Organizing NIT / NIC',
    domainHint: 'admissions.nic.in',
    intent: 'exam_registration',
    requiredPage: 'exam_registration_portal',
    searchQuery: 'NIMCET official NIT MCA entrance admissions nic portal',
  },
  {
    re: /\bupsc\b/i,
    entity: 'UPSC Examinations',
    authority: 'Union Public Service Commission (UPSC)',
    domainHint: 'upsc.gov.in',
    intent: 'exam_registration',
    requiredPage: 'exam_application_portal',
    searchQuery: 'UPSC official online application OTR portal upsconline',
  },
  {
    re: /\bnsp\b/i,
    entity: 'National Scholarship Portal (NSP)',
    authority: 'Government of India',
    domainHint: 'scholarships.gov.in',
    intent: 'scholarship_portal',
    requiredPage: 'scholarship_portal',
    searchQuery: 'National Scholarship Portal NSP official gov.in',
  },
  {
    re: /\brtu\b/i,
    entity: 'Rajasthan Technical University',
    authority: 'Rajasthan Technical University, Kota',
    domainHint: 'rtu.ac.in',
    intent: 'official_website',
    requiredPage: 'organization_homepage',
    searchQuery: 'Rajasthan Technical University Kota official website',
  },
];

function devLog(event, payload) {
  if (env.nodeEnv !== 'test') {
    console.info(`[SemanticQueryDebug] ${event}:`, redactSecrets(JSON.stringify(payload)));
  }
}

export function isPortalOrWebsiteIntent(intent) {
  return WEBSITE_INTENTS.has(intent);
}

export function fallbackRuleBasedUnderstanding(message) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();

  if (!text || COUNSELING_OVERRIDE_RE.test(text) || !WEBSITE_OR_REG_SIGNAL_RE.test(text)) {
    return {
      intent: 'career_counseling',
      entity: '',
      abbreviationExpanded: '',
      authority: '',
      authorityDomainHint: '',
      action: 'counseling',
      requiredPage: 'general',
      searchQuery: '',
      isAmbiguous: false,
      clarificationQuestion: '',
    };
  }

  // Detect genuinely underspecified queries with no entity
  const stripped = lower
    .replace(/\b(give|me|the|a|an|official|website|web|site|portal|url|link|register|registration|apply|application|for|exam|course|college|university|school|i|want|to|please|find|tell|show|ki|ka|ke|batao|do|form|kaha|se|bharu)\b/g, ' ')
    .replace(/[?!.,]+/g, ' ')
    .trim();

  if (!stripped) {
    return {
      intent: 'clarification_needed',
      entity: '',
      abbreviationExpanded: '',
      authority: '',
      authorityDomainHint: '',
      action: 'unclear',
      requiredPage: 'general',
      searchQuery: '',
      isAmbiguous: true,
      clarificationQuestion:
        'Could you tell me the exact name of the exam, course, college, or portal you want to register for or visit?',
    };
  }

  for (const abbr of ABBREVIATION_EXPANSIONS) {
    if (abbr.re.test(text)) {
      const wantsReg = /\b(register|registration|apply|application|form|bharu|bhare)\b/i.test(text);
      return {
        intent: wantsReg ? abbr.intent : 'official_website',
        entity: abbr.entity,
        abbreviationExpanded: abbr.entity,
        authority: abbr.authority,
        authorityDomainHint: abbr.domainHint,
        action: wantsReg ? 'registration' : 'lookup',
        requiredPage: wantsReg ? abbr.requiredPage : 'organization_homepage',
        searchQuery: abbr.searchQuery,
        isAmbiguous: false,
        clarificationQuestion: '',
      };
    }
  }

  const wantsReg = /\b(register|registration|apply|application|form|bharu|bhare)\b/i.test(text);
  const wantsAdmission = /\badmission\b/i.test(text);
  return {
    intent: wantsReg ? 'exam_registration' : wantsAdmission ? 'admission_portal' : 'official_website',
    entity: stripped,
    abbreviationExpanded: stripped,
    authority: '',
    authorityDomainHint: '',
    action: wantsReg ? 'registration' : wantsAdmission ? 'admission' : 'lookup',
    requiredPage: wantsReg
      ? 'exam_registration_portal'
      : wantsAdmission
      ? 'admission_portal'
      : 'organization_homepage',
    searchQuery: `${stripped} official ${wantsReg ? 'registration portal' : wantsAdmission ? 'admission website' : 'website'}`,
    isAmbiguous: false,
    clarificationQuestion: '',
  };
}

const SEMANTIC_SYSTEM_PROMPT = `You are PathFinder AI's Semantic Query Analyzer for an Indian educational & career guidance platform.

Analyze the user's message and return ONLY a valid JSON object (no extra text) describing the user's intent, educational entity, abbreviation expansion, conducting authority, action, and required website type.

Context Rules:
- Always interpret abbreviations in an EDUCATION / CAREER / EXAM context (never tax filing or unrelated consumer services):
  * "CA" or "CA Foundation" -> Chartered Accountancy conducted by ICAI (Institute of Chartered Accountants of India), student registration portal is Self Service Portal (SSP), domain hint "icai.org".
  * "CS" (when asking for course/exam registration) -> Company Secretary conducted by ICSI ("icsi.edu"), unless clearly Computer Science.
  * "CMA" -> Cost and Management Accountancy conducted by ICMAI ("icmai.in").
  * "NEET" -> NEET UG conducted by NTA ("nta.nic.in").
  * "JEE" / "JEE Main" -> JEE Main conducted by NTA ("nta.nic.in").
  * "CUET" -> CUET conducted by NTA ("nta.nic.in").
  * "NIMCET" -> NIMCET NIT MCA entrance ("admissions.nic.in").
  * "UPSC" -> Union Public Service Commission ("upsc.gov.in" / "upsconline.gov.in").
  * "RTU" -> Rajasthan Technical University ("rtu.ac.in").
  * "NSP" -> National Scholarship Portal ("scholarships.gov.in").
- Intent values:
  * "course_registration": registering/applying for a professional course (e.g., CA, CA Foundation, CS, CMA, skill courses).
  * "exam_registration": registering/applying/filling form for an entrance or govt exam (e.g., NEET, JEE, NIMCET, CUET, UPSC, GATE, CLAT).
  * "admission_portal": college/university admission website or portal.
  * "official_website": asking for the official website/URL/link of a school, college, university, board, or platform.
  * "scholarship_portal": scholarship registration/portal lookup.
  * "result_portal": exam/board result portal lookup.
  * "clarification_needed": ONLY when the user asks to register or get a website WITHOUT naming an entity (e.g., "give me the official website", "form kaha se bharu") OR uses a genuinely ambiguous short name that could mean completely different colleges (e.g., "MIT official website" without city/country). Do NOT mark well-known Indian exams like CA, NEET, JEE, CUET, NIMCET, UPSC, RTU, JECRC as ambiguous.
  * "career_counseling": asking for career advice, comparisons, roadmaps, eligibility, syllabus, skills, salaries, or general guidance (even if mentioning official links inside a roadmap/comparison).
- Preserve the exact institution type ("College" vs "University" vs "Institute" vs "School") in "entity" — NEVER replace "College" with "University" (e.g., for "JECRC College", keep entity as "JECRC College", NOT "JECRC University").
- Leave "authorityDomainHint" empty ("") for individual private colleges/schools unless you are 100% certain of a statutory body domain (like icai.org, nta.nic.in, upsc.gov.in, scholarships.gov.in).
- Support English, Hindi, and Hinglish queries ("CA course ka form kaha se bharu", "NEET ki website batao", "i want jecrc college website", etc.).

Return exact JSON schema:
{
  "intent": "course_registration | exam_registration | admission_portal | official_website | scholarship_portal | result_portal | clarification_needed | career_counseling",
  "entity": "Full expanded educational/exam/institution name",
  "abbreviationExpanded": "Expanded full form if abbreviated, else entity name",
  "authority": "Responsible conducting organization / university / board (empty if general)",
  "authorityDomainHint": "Expected official domain hint like icai.org, nta.nic.in, upsc.gov.in, rtu.ac.in (or empty if unknown)",
  "action": "registration | admission | lookup | result | counseling | unclear",
  "requiredPage": "student_registration_portal | exam_registration_portal | exam_application_portal | admission_portal | organization_homepage | scholarship_portal | result_portal | general",
  "searchQuery": "Targeted search query combining authority + full entity + required portal type (never generic 2-word abbreviation)",
  "isAmbiguous": false,
  "clarificationQuestion": ""
}`;

export async function analyzeQuerySemantics({ userMessage, chatHistory = [] }) {
  const text = String(userMessage || '').trim();
  const fallback = fallbackRuleBasedUnderstanding(text);

  // Fast skip for clear multi-topic counseling queries when no website/registration signal exists
  if (!text || (COUNSELING_OVERRIDE_RE.test(text) && !/\bofficial\s*(web\s*site|site|portal|link)\b/i.test(text))) {
    devLog('SemanticAnalysis', { query: text, mode: 'fast_counseling', intent: 'career_counseling' });
    return fallback;
  }

  if (!isGroqConfigured()) {
    devLog('SemanticAnalysis', { query: text, mode: 'rule_fallback_no_groq', ...fallback });
    return fallback;
  }

  try {
    const recentContext = (chatHistory || [])
      .slice(-2)
      .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${String(m.content || '').slice(0, 180)}`)
      .join('\n');

    const promptInput = recentContext
      ? `Recent context:\n${recentContext}\n\nCurrent user message: ${text}`
      : `Current user message: ${text}`;

    const parsed = await invokeGroqJson({
      systemPrompt: SEMANTIC_SYSTEM_PROMPT,
      userMessage: promptInput,
      model: env.groqModel,
      maxTokens: 240,
    });

    const normalized = {
      intent: typeof parsed.intent === 'string' ? parsed.intent.trim() : fallback.intent,
      entity: typeof parsed.entity === 'string' ? parsed.entity.trim() : fallback.entity,
      abbreviationExpanded:
        typeof parsed.abbreviationExpanded === 'string'
          ? parsed.abbreviationExpanded.trim()
          : fallback.abbreviationExpanded,
      authority: typeof parsed.authority === 'string' ? parsed.authority.trim() : fallback.authority,
      authorityDomainHint:
        typeof parsed.authorityDomainHint === 'string'
          ? parsed.authorityDomainHint.trim().toLowerCase()
          : fallback.authorityDomainHint,
      action: typeof parsed.action === 'string' ? parsed.action.trim() : fallback.action,
      requiredPage:
        typeof parsed.requiredPage === 'string' ? parsed.requiredPage.trim() : fallback.requiredPage,
      searchQuery:
        typeof parsed.searchQuery === 'string' && parsed.searchQuery.trim()
          ? parsed.searchQuery.trim()
          : fallback.searchQuery,
      isAmbiguous: Boolean(parsed.isAmbiguous),
      clarificationQuestion:
        typeof parsed.clarificationQuestion === 'string'
          ? parsed.clarificationQuestion.trim()
          : '',
    };

    if (COUNSELING_OVERRIDE_RE.test(text) && normalized.intent !== 'career_counseling') {
      normalized.intent = 'career_counseling';
    }

    devLog('SemanticAnalysis', {
      originalQuery: text,
      mode: 'groq_semantic_json',
      ...normalized,
    });

    return normalized;
  } catch (err) {
    logSafeError('SemanticQueryUnderstandingFallback', err);
    devLog('SemanticAnalysis', {
      originalQuery: text,
      mode: 'rule_fallback_after_error',
      ...fallback,
    });
    return fallback;
  }
}
