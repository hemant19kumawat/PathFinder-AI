import { env } from '../../config/env.js';
import { logSafeError } from '../../utils/safeLogger.js';

const PLACEHOLDER_TAVILY_KEYS = new Set(['', 'MY_TAVILY_API_KEY', 'YOUR_TAVILY_API_KEY']);

const CURRENT_INFO_PATTERNS = [
  /\b(latest|current|recent|upcoming|today|this year|2025|2026|2027)\b/i,
  /\b(update|updates|notification|notifications|circular|announcement)\b/i,
  /\b(exam date|dates|deadline|last date|schedule|time table|timetable)\b/i,
  /\b(admission|admit card|counselling|counseling|cut[\s-]?off|cutoff|result|registration open|apply online)\b/i,
  /\b(vacancy|vacancies|recruitment|govt job|government job|sarkari|job opening|openings|hiring trend)\b/i,
  /\b(new course|latest course|latest certification|new certification)\b/i,
];

export function isTavilyConfigured() {
  return Boolean(env.tavilyApiKey && !PLACEHOLDER_TAVILY_KEYS.has(env.tavilyApiKey));
}

export function shouldUseWebSearch(message) {
  const text = String(message || '').trim();
  if (!text) return false;
  return CURRENT_INFO_PATTERNS.some((pattern) => pattern.test(text));
}

function buildSearchQuery(userMessage, memoryContext = {}) {
  const stageHint = memoryContext.educationStage
    ? memoryContext.educationStage.replace(/_/g, ' ')
    : '';
  return [userMessage, stageHint, 'India official'].filter(Boolean).join(' ').slice(0, 350);
}

export async function searchTavily({ userMessage, memoryContext = {}, maxResults = 4 }) {
  if (!isTavilyConfigured()) {
    return { used: false, results: [], error: 'Tavily API key not configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.tavilyApiKey}`,
      },
      body: JSON.stringify({
        query: buildSearchQuery(userMessage, memoryContext),
        search_depth: 'basic',
        max_results: maxResults,
        exclude_domains: ['aakash.ac.in', 'allen.ac.in', 'motion.ac.in', 'shiksha.com', 'collegedunia.com'],
        include_answer: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      logSafeError('TavilyHTTP', new Error(`HTTP ${response.status}`));
      return {
        used: false,
        results: [],
        error: `Tavily search unavailable (HTTP ${response.status})`,
      };
    }

    const data = await response.json();
    const rawResults = Array.isArray(data.results) ? data.results : [];

    const results = rawResults
      .filter((item) => item && item.url)
      .slice(0, maxResults)
      .map((item) => ({
        title: item.title || item.url,
        url: item.url,
        content: String(item.content || '').slice(0, 450),
        authority: 'Live Web Search (Tavily)',
      }));

    return {
      used: results.length > 0,
      results,
      error: '',
    };
  } catch (err) {
    logSafeError('TavilyFetch', err);
    return {
      used: false,
      results: [],
      error: err.name === 'AbortError' ? 'Web search timed out' : 'Web search failed',
    };
  } finally {
    clearTimeout(timer);
  }
}
