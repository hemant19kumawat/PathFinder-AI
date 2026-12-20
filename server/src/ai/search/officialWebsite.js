import { env } from '../../config/env.js';
import { OfficialPortal } from '../../models/OfficialPortal.js';
import { logSafeError, redactSecrets } from '../../utils/safeLogger.js';
import { isTavilyConfigured } from './tavilySearch.js';

const OFFICIAL_PORTAL_DOMAINS = ['nic.in', 'gov.in', 'nta.ac.in', 'edu.in', 'res.in'];

const COACHING_AND_TESTPREP_DOMAINS = [
  'aakash.ac.in',
  'allen.ac.in',
  'motion.ac.in',
  'resonance.ac.in',
  'fiitjee.com',
  'vidyamandir.com',
  'narayanagroup.com',
  'srichaitanya.net',
  'careerpoint.ac.in',
  'bansal.ac.in',
  'pw.live',
  'physicswallah.live',
  'unacademy.com',
  'vedantu.com',
  'byjus.com',
  'toppr.com',
  'embibe.com',
  'adda247.com',
  'testbook.com',
  'oliveboard.in',
  'drishtiias.com',
  'visionias.in',
  'vajiramandravi.com',
  'nextias.com',
  'forumias.com',
  'khanglobalstudies.com',
  'careerpower.in',
];

const NON_EDUCATION_SERVICE_DOMAINS = [
  'incometax.gov.in',
  'eportal.incometax.gov.in',
  'gst.gov.in',
  'mca.gov.in',
  'epfindia.gov.in',
  'uidai.gov.in',
  'passportindia.gov.in',
  'parivahan.gov.in',
  'irctc.co.in',
  'tin-nsdl.com',
];

const THIRD_PARTY_AGGREGATOR_DOMAINS = [
  ...COACHING_AND_TESTPREP_DOMAINS,
  'shiksha.com',
  'collegedunia.com',
  'careers360.com',
  'collegedekho.com',
  'collegebatch.com',
  'kollegeapply.com',
  'college49.com',
  'collegesearch.in',
  'getmyuni.com',
  'zollege.in',
  'jagranjosh.com',
  'sarvgyan.com',
  'propelld.com',
  'timesofcollege.com',
  'ctet.co.in',
  'freemock.in',
  'allindiaentranceexam.com',
  'nspscholarship.org',
  'nspscholarships.org',
  'scholarshipportal.net',
  'kpic.co.in',
  'urbanmoney.com',
  'entri.app',
  'prepp.in',
  'aglasem.com',
  'buddy4study.com',
  'examrace.com',
  'freshersnow.com',
  'sarkariresult.com',
  'freejobalert.com',
  'wikipedia.org',
  'wiki2.org',
  'wikiwand.com',
  'wikidata.org',
  'linkedin.com',
  'facebook.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'youtube.com',
  'quora.com',
  'reddit.com',
  'justdial.com',
  'indiamart.com',
  'youth4work.com',
  'superscout.co',
  'ambitionbox.com',
  'glassdoor.com',
  'naukri.com',
  'indeed.com',
  'timesofindia.indiatimes.com',
  'hindustantimes.com',
  'indianexpress.com',
  'ndtv.com',
  'indiatoday.in',
  'news18.com',
  'livehindustan.com',
  'amarujala.com',
  'org.nears.me',
  'nears.me',
  'rocketreach.co',
  'iesonline.co.in',
  'tamtam.ai',
  'tavily.com',
  'geeksforgeeks.org',
];

const COACHING_OR_SPAM_KEYWORDS = [
  'freemock',
  'allindiaentrance',
  'sarkari',
  'freejob',
  'shiksha',
  'examnews',
  'admissionnews',
  'blogspot',
  'wordpress',
  'coaching',
  'testseries',
];

function devLog(event, payload) {
  if (env.nodeEnv !== 'test') {
    console.info(`[OfficialWebsiteDebug] ${event}:`, redactSecrets(JSON.stringify(payload)));
  }
}

function getTokensAndAcronym(text) {
  const rawTokens = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const insignificant = new Set(['of', 'and', 'the', 'for', 'in', 'on', 'at', 'govt', 'india']);
  const genericGeoOrType = new Set([
    'india', 'national', 'central', 'state', 'government', 'govt',
    'university', 'college', 'institute', 'school', 'board', 'portal',
    'rajasthan', 'delhi', 'maharashtra', 'gujarat', 'karnataka', 'kerala',
    'punjab', 'haryana', 'bihar', 'uttar', 'pradesh', 'madhya', 'tamil',
    'nadu', 'telangana', 'andhra', 'odisha', 'assam', 'jharkhand', 'west', 'bengal',
  ]);

  const tokens = rawTokens.filter((t) => !insignificant.has(t));
  const distinctiveTokens = tokens.filter((t) => !genericGeoOrType.has(t));
  const acronym = tokens.length >= 2 ? tokens.map((t) => t[0]).join('') : '';

  return { tokens, distinctiveTokens, acronym };
}

function isNationalExamContext(semantics) {
  const intent = semantics?.intent || '';
  const hint = semantics?.authorityDomainHint || '';
  return (
    intent === 'exam_registration' ||
    intent === 'result_portal' ||
    hint.includes('nta.nic.in') ||
    hint.includes('admissions.nic.in') ||
    hint.includes('upsc.gov.in')
  );
}

function checkRejectionReason(hostname, pathLower, titleLower, contentLower, semantics) {
  const entityLower = String(semantics?.entity || '').toLowerCase();
  const authorityLower = String(semantics?.authority || '').toLowerCase();
  const domainHint = String(semantics?.authorityDomainHint || '').toLowerCase();

  // 1. Reject unrelated government civic/tax portals (e.g. incometax.gov.in for CA education)
  for (const serviceDomain of NON_EDUCATION_SERVICE_DOMAINS) {
    const brand = serviceDomain.split('.')[0];
    if (entityLower.includes(brand) || entityLower.includes('income tax') || entityLower.includes('gst')) {
      continue;
    }
    if (hostname === serviceDomain || hostname.endsWith(`.${serviceDomain}`)) {
      return `Rejected non-educational government service portal (${serviceDomain})`;
    }
  }

  // 2. Reject coaching institutes and third-party aggregators
  for (const domain of THIRD_PARTY_AGGREGATOR_DOMAINS) {
    const brand = domain.split('.')[0];
    if (entityLower.includes(brand)) continue;
    if (hostname === domain || hostname.endsWith(`.${domain}`)) {
      const isCoaching = COACHING_AND_TESTPREP_DOMAINS.includes(domain);
      return isCoaching
        ? `Rejected coaching institute domain (${domain})`
        : `Rejected third-party aggregator/media domain (${domain})`;
    }
  }

  const isGovOrNic =
    /\.(gov|nic)\.in$/.test(hostname) ||
    hostname === 'nta.ac.in' ||
    hostname.endsWith('.nta.ac.in') ||
    (domainHint && (hostname === domainHint || hostname.endsWith(`.${domainHint}`)));

  if (!isGovOrNic) {
    for (const kw of COACHING_OR_SPAM_KEYWORDS) {
      if (hostname.includes(kw) && !entityLower.includes(kw)) {
        return `Rejected coaching/spam hostname keyword (${kw})`;
      }
    }

    if (
      /\b(coaching|test series|mock test|crash course|rank predictor|college predictor|step-by-step guide by experts|aesl)\b/i.test(
        `${titleLower} ${contentLower}`
      )
    ) {
      return 'Rejected coaching/test-prep content signals';
    }

    if (/\/(blog|examinfo|news|article|story)\b/i.test(pathLower)) {
      return 'Rejected third-party/institutional news or blog article';
    }
  }

  // 3. Reject unrelated private college/news domains for national exams or named authorities
  if (isNationalExamContext(semantics) && !/\.(gov|nic)\.in$/.test(hostname)) {
    const hintMatches = domainHint && (hostname === domainHint || hostname.endsWith(`.${domainHint}`));
    const authorityMatches =
      authorityLower &&
      getTokensAndAcronym(authorityLower).distinctiveTokens.some((t) => hostname.includes(t));

    if (!hintMatches && !authorityMatches) {
      return `Rejected non-authority domain (${hostname}) for national exam (${semantics?.entity || 'exam'})`;
    }
  }

  return '';
}

export function scoreCandidateWithSemantics(item, semantics, fromOfficialSearch = false) {
  let parsed;
  try {
    parsed = new URL(item.url);
  } catch {
    return { rejected: true, reason: 'Invalid URL syntax', url: item?.url };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { rejected: true, reason: `Unsupported protocol (${parsed.protocol})`, url: item.url };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const titleLower = String(item.title || '').toLowerCase();
  const contentLower = String(item.content || '').toLowerCase();
  const pathLower = parsed.pathname.toLowerCase();

  const rejectReason = checkRejectionReason(
    hostname,
    pathLower,
    titleLower,
    contentLower,
    semantics
  );
  if (rejectReason) {
    return { rejected: true, reason: rejectReason, hostname, title: item.title, url: parsed.href };
  }

  if (/\.(pdf|txt|xml|json)$/i.test(pathLower)) {
    return {
      rejected: true,
      reason: 'Rejected PDF/data file URL instead of web portal',
      hostname,
      title: item.title,
      url: parsed.href,
    };
  }

  if (/terms|privacy|disclaimer|policy|hyperlink|sitemap/i.test(pathLower)) {
    return {
      rejected: true,
      reason: 'Rejected legal/policy subpage',
      hostname,
      title: item.title,
      url: parsed.href,
    };
  }

  const entityText = semantics?.entity || '';
  const entityLower = entityText.toLowerCase();
  const authorityLower = String(semantics?.authority || '').toLowerCase();
  const domainHint = String(semantics?.authorityDomainHint || '').toLowerCase();
  const { tokens, distinctiveTokens, acronym } = getTokensAndAcronym(entityText);
  const { distinctiveTokens: authTokens, acronym: authAcronym } = getTokensAndAcronym(authorityLower);

  let score = fromOfficialSearch ? 10 : 0;
  let hostMatchesEntity = false;
  let matchesAuthority = false;

  if (parsed.protocol === 'https:') score += 4;

  // Domain suffix authority base
  if (
    /\.(gov|nic)\.in$/.test(hostname) ||
    hostname.endsWith('admissions.nic.in') ||
    hostname.endsWith('nta.ac.in') ||
    hostname === 'nta.ac.in'
  ) {
    score += 48;
  } else if (/\.(ac|edu|res)\.in$/.test(hostname)) {
    score += 40;
  } else if (/\.(edu|gov)$/.test(hostname)) {
    score += 34;
  } else if (/\.org(\.in)?$/.test(hostname)) {
    score += 12;
  }

  // Authority domain & token match
  if (domainHint && (hostname === domainHint || hostname.endsWith(`.${domainHint}`))) {
    score += 55;
    matchesAuthority = true;
  }
  for (const aTok of authTokens) {
    if (hostname.includes(aTok)) {
      score += 24;
      matchesAuthority = true;
    }
    if (titleLower.includes(aTok)) score += 6;
  }
  if (authAcronym && authAcronym.length >= 2 && hostname.includes(authAcronym)) {
    score += 28;
    matchesAuthority = true;
  }

  // Entity match
  let titleOrContentMatched = false;
  if (entityLower.length >= 4 && titleLower.includes(entityLower)) {
    score += 34;
    titleOrContentMatched = true;
  }

  const hostTokensToCheck = distinctiveTokens.length > 0 ? distinctiveTokens : tokens;
  for (const token of hostTokensToCheck) {
    if (hostname.includes(token)) {
      score += 26;
      hostMatchesEntity = true;
    }
  }
  for (const token of tokens) {
    if (titleLower.includes(token)) {
      score += 8;
      titleOrContentMatched = true;
    }
    if (contentLower.includes(token)) {
      score += 2;
      titleOrContentMatched = true;
    }
  }
  if (acronym && acronym.length >= 2 && hostname.includes(acronym)) {
    score += 34;
    hostMatchesEntity = true;
  }

  if (!hostMatchesEntity && !matchesAuthority && !titleOrContentMatched) {
    return {
      rejected: true,
      reason: `Unrelated domain (${hostname}) — no match to "${entityText}" or authority`,
      hostname,
      title: item.title,
      url: parsed.href,
    };
  }

  const hasOfficialTld = /\.(gov|nic|ac|edu|res)\.in$|\.(edu|gov)$/.test(hostname);
  if (!hasOfficialTld && !hostMatchesEntity && !matchesAuthority) {
    return {
      rejected: true,
      reason: `Rejected non-official domain (${hostname}) without entity/authority match in host`,
      hostname,
      title: item.title,
      url: parsed.href,
    };
  }

  // Purpose-specific portal prioritization (registration/application vs homepage)
  if (semantics?.action === 'registration' || /registration|application/.test(semantics?.requiredPage || '')) {
    if (/^(eservices|upsconline|admissions|apply|register)/.test(hostname) || /\b(ssp|self service|registration|apply|application|otr|join)\b/i.test(`${titleLower} ${pathLower}`)) {
      score += 26;
    }
  } else if (semantics?.action === 'admission' || semantics?.requiredPage === 'admission_portal') {
    if (/\b(admission|admissions)\b/i.test(`${hostname} ${titleLower} ${pathLower}`)) {
      score += 18;
    }
  }

  // Clean root preference
  const hasQuery = Boolean(parsed.search);
  if (
    !hasQuery &&
    (pathLower === '' ||
      pathLower === '/' ||
      /^\/(home|homepage|index\.(html?|php|aspx))?$/i.test(pathLower))
  ) {
    score += 22;
  } else if (hasQuery) {
    score -= 14;
  } else if (/\/(uploads|news|article|blog|202\d)/i.test(pathLower)) {
    score -= 22;
  } else if (pathLower.split('/').filter(Boolean).length <= 1) {
    score += 6;
  }

  // College vs University disambiguation
  if (/\bcollege\b/.test(entityLower) && !/\buniversity\b/.test(entityLower)) {
    const mentionsCollegeOrFoundation = /\bcollege\b|\bfoundation\b/.test(`${titleLower} ${contentLower} ${hostname}`);
    const isSeparateUniversity = hostname.includes('university') || /\buniversity\b/.test(titleLower);
    if (mentionsCollegeOrFoundation && !isSeparateUniversity) score += 45;
    if (isSeparateUniversity) score -= 22;
  } else if (/\buniversity\b/.test(entityLower)) {
    if (hostname.includes('university') || /\buniversity\b/.test(titleLower)) score += 20;
  }

  if (/\bofficial\b|\bhome\b|\bportal\b/.test(titleLower)) {
    score += 8;
  }

  return {
    rejected: false,
    title: String(item.title || hostname).trim(),
    url: parsed.href,
    origin: parsed.origin,
    hostname,
    content: String(item.content || '').slice(0, 350),
    score,
    hasOfficialTld,
    matchesAuthority,
    hostMatchesEntity,
    reason: `Selected (${hostname}, score=${score}, authorityMatch=${matchesAuthority}, hostMatch=${hostMatchesEntity})`,
  };
}

export async function findVerifiedPortalInDb(semantics) {
  try {
    const entity = String(semantics?.entity || '').trim();
    const abbr = String(semantics?.abbreviationExpanded || '').trim();
    const authority = String(semantics?.authority || '').trim();
    const domainHint = String(semantics?.authorityDomainHint || '').trim().toLowerCase();

    const candidates = await OfficialPortal.find({ verified: true }).lean();
    if (!candidates.length) return null;

    const needles = [entity, abbr, authority]
      .map((s) => s.toLowerCase().trim())
      .filter(Boolean);

    let bestDoc = null;
    let bestScore = 0;

    for (const doc of candidates) {
      let score = 0;
      const docName = doc.entityName.toLowerCase();
      const docAcronym = (doc.authorityAcronym || '').toLowerCase();
      const docAliases = (doc.aliases || []).map((a) => a.toLowerCase());

      for (const n of needles) {
        if (docAliases.includes(n) || docName === n || docAcronym === n) {
          score += 50;
        } else if (docAliases.some((a) => n.includes(a) || a.includes(n)) && n.length >= 2) {
          score += 25;
        } else if (docName.includes(n) && n.length >= 3) {
          score += 20;
        }
      }

      if (domainHint && (doc.officialDomain === domainHint || (doc.allowedDomains || []).includes(domainHint))) {
        score += 40;
      }

      if (score > bestScore) {
        bestScore = score;
        bestDoc = doc;
      }
    }

    if (!bestDoc || bestScore < 40) {
      return null;
    }

    // Choose the best purpose-specific portal URL from the DB record
    const desiredPurpose = semantics?.requiredPage || 'organization_homepage';
    const portals = bestDoc.portals || [];
    const matchedPortal =
      portals.find((p) => p.purpose === desiredPurpose) ||
      (semantics?.action === 'registration'
        ? portals.find((p) => /registration|application/.test(p.purpose))
        : null) ||
      portals.find((p) => p.purpose === 'organization_homepage') ||
      portals[0];

    if (!matchedPortal) return null;

    return {
      portalDoc: bestDoc,
      selectedPortal: matchedPortal,
      allPortals: portals,
    };
  } catch (err) {
    logSafeError('OfficialPortalDBLookup', err);
    return null;
  }
}

async function defaultTavilyFetcher(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.tavilyApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      logSafeError('TavilyOfficialHTTP', new Error(`HTTP ${response.status}`));
      return { ok: false, results: [], error: `Live search returned HTTP ${response.status}.` };
    }

    const data = await response.json();
    return {
      ok: true,
      results: Array.isArray(data.results) ? data.results : [],
      error: '',
    };
  } catch (err) {
    logSafeError('TavilyOfficialFetch', err);
    return {
      ok: false,
      results: [],
      error: err.name === 'AbortError' ? 'Live search timed out.' : 'Live search failed.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function checkOfficialRootReachable(origin) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${origin}/`, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (res.ok || (res.status >= 300 && res.status < 400)) {
      return `${origin}/`;
    }
    return '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

export async function searchAndVerifyOfficialPortal({
  userMessage,
  semantics,
  tavilyFetcher = defaultTavilyFetcher,
  dbLookupFn = findVerifiedPortalInDb,
  verifyRootPortal = true,
}) {
  const dbMatch = await dbLookupFn(semantics);
  const queriesUsed = [];

  if (dbMatch) {
    devLog('DatabasePortalMatch', {
      originalQuery: userMessage,
      entity: dbMatch.portalDoc.entityName,
      authority: dbMatch.portalDoc.authorityName,
      selectedPortalUrl: dbMatch.selectedPortal.url,
      purpose: dbMatch.selectedPortal.purpose,
    });

    const dbHost = new URL(dbMatch.selectedPortal.url).hostname.replace(/^www\./, '');
    const dbCandidate = {
      title: dbMatch.selectedPortal.label,
      url: dbMatch.selectedPortal.url,
      hostname: dbHost,
      content: `Verified official portal for ${dbMatch.portalDoc.entityName} managed by ${dbMatch.portalDoc.authorityName}.`,
      score: 160,
      hasOfficialTld: true,
      matchesAuthority: true,
      hostMatchesEntity: true,
      fromDatabaseRegistry: true,
      authorityLabel: `Verified Official Portal (MongoDB + ${dbMatch.portalDoc.authorityAcronym || dbMatch.portalDoc.authorityName})`,
    };

    // Also run domain-scoped Tavily confirmation when available so live evidence & notices are checked
    let liveSupporting = [];
    if (isTavilyConfigured() && tavilyFetcher === defaultTavilyFetcher) {
      const scopedQuery = semantics.searchQuery || `${dbMatch.portalDoc.entityName} ${semantics.action}`;
      queriesUsed.push(scopedQuery);
      const scopedRes = await tavilyFetcher({
        query: scopedQuery.slice(0, 300),
        include_domains: dbMatch.portalDoc.allowedDomains?.length
          ? dbMatch.portalDoc.allowedDomains
          : [dbMatch.portalDoc.officialDomain],
        search_depth: 'basic',
        max_results: 4,
        include_answer: false,
      });

      if (scopedRes.ok && scopedRes.results.length > 0) {
        liveSupporting = scopedRes.results
          .map((item) => scoreCandidateWithSemantics(item, semantics, true))
          .filter((e) => e && !e.rejected && e.score >= 30);
      }
    }

    const combined = [dbCandidate];
    const seenHosts = new Set([dbCandidate.hostname]);
    for (const sup of liveSupporting) {
      if (!seenHosts.has(sup.hostname) && sup.url !== dbCandidate.url) {
        seenHosts.add(sup.hostname);
        combined.push(sup);
      }
    }

    return {
      searched: true,
      fromDatabase: true,
      candidates: combined.slice(0, 3),
      queriesUsed,
      error: '',
    };
  }

  // Dynamic live Tavily path when not in MongoDB OfficialPortal registry
  if (!isTavilyConfigured() && tavilyFetcher === defaultTavilyFetcher) {
    return {
      searched: false,
      fromDatabase: false,
      candidates: [],
      queriesUsed: [],
      error: 'Live web search (TAVILY_API_KEY) is not configured.',
    };
  }

  const entity = String(semantics?.entity || userMessage).trim();
  const authority = String(semantics?.authority || '').trim();
  const domainHint = String(semantics?.authorityDomainHint || '').trim();
  const { acronym } = getTokensAndAcronym(entity);
  const acronymHint =
    !isNationalExamContext(semantics) && acronym && acronym.length >= 2 && acronym.length <= 5
      ? acronym.toUpperCase()
      : '';

  const track1Domains = isNationalExamContext(semantics)
    ? [...new Set([...OFFICIAL_PORTAL_DOMAINS, ...(domainHint ? [domainHint] : [])])]
    : ['ac.in', 'edu.in', 'res.in', 'gov.in', 'nic.in', ...(domainHint ? [domainHint] : [])];

  const track1Query = (
    semantics?.searchQuery ||
    [entity, acronymHint, authority || 'official', semantics?.action === 'registration' ? 'registration portal' : 'website']
      .filter(Boolean)
      .join(' ')
  ).slice(0, 300);

  const track2Query = [entity, acronymHint, authority, 'official website']
    .filter(Boolean)
    .join(' ')
    .slice(0, 300);

  queriesUsed.push(track1Query, track2Query);

  devLog('TavilySearchDispatch', {
    originalQuery: userMessage,
    intent: semantics?.intent,
    expandedEntity: entity,
    authority: authority || 'Auto-detect',
    requiredPage: semantics?.requiredPage,
    track1Query,
    track2Query,
  });

  const [officialTrack, generalTrack] = await Promise.all([
    tavilyFetcher({
      query: track1Query,
      include_domains: track1Domains,
      exclude_domains: COACHING_AND_TESTPREP_DOMAINS,
      search_depth: 'advanced',
      max_results: 6,
      include_answer: false,
    }),
    tavilyFetcher({
      query: track2Query,
      exclude_domains: [...THIRD_PARTY_AGGREGATOR_DOMAINS, ...NON_EDUCATION_SERVICE_DOMAINS],
      search_depth: 'advanced',
      max_results: 6,
      include_answer: false,
    }),
  ]);

  if (!officialTrack.ok && !generalTrack.ok) {
    return {
      searched: false,
      fromDatabase: false,
      candidates: [],
      queriesUsed,
      error: officialTrack.error || generalTrack.error || 'Live search failed.',
    };
  }

  let rawEvaluations = [
    ...officialTrack.results.map((item) => scoreCandidateWithSemantics(item, semantics, true)),
    ...generalTrack.results.map((item) => scoreCandidateWithSemantics(item, semantics, false)),
  ];

  let accepted = rawEvaluations.filter((e) => e && !e.rejected && e.score >= 30);

  // Refined retry if initial search returned no valid official candidates
  if (accepted.length === 0) {
    const refinedQuery = `${entity} ${authority} official homepage`.replace(/\s+/g, ' ').trim().slice(0, 300);
    queriesUsed.push(refinedQuery);
    devLog('RefinedRetryQuery', { refinedQuery });

    const refinedTrack = await tavilyFetcher({
      query: refinedQuery,
      exclude_domains: [...THIRD_PARTY_AGGREGATOR_DOMAINS, ...NON_EDUCATION_SERVICE_DOMAINS],
      search_depth: 'advanced',
      max_results: 6,
      include_answer: false,
    });

    if (refinedTrack.ok) {
      const refinedEvals = refinedTrack.results.map((item) =>
        scoreCandidateWithSemantics(item, semantics, false)
      );
      rawEvaluations = [...rawEvaluations, ...refinedEvals];
      accepted = rawEvaluations.filter((e) => e && !e.rejected && e.score >= 30);
    }
  }

  devLog(
    'CandidateEvaluations',
    rawEvaluations.map((e) => ({
      domain: e.hostname || 'unknown',
      title: String(e.title || '').slice(0, 80),
      status: e.rejected ? 'REJECTED' : 'ACCEPTED',
      score: e.score ?? -100,
      reason: e.reason,
    }))
  );

  accepted.sort((a, b) => b.score - a.score);

  const seenHosts = new Set();
  const candidates = [];
  for (const entry of accepted) {
    if (seenHosts.has(entry.hostname)) continue;
    seenHosts.add(entry.hostname);

    let finalUrl = entry.url;
    let alternateVerifiedUrl = '';
    const parsed = new URL(entry.url);
    const isSubpage =
      Boolean(parsed.search) || (parsed.pathname !== '/' && parsed.pathname !== '');

    if (verifyRootPortal && isSubpage && entry.hasOfficialTld) {
      const rootUrl = await checkOfficialRootReachable(entry.origin);
      if (rootUrl) {
        alternateVerifiedUrl = entry.url;
        finalUrl = rootUrl;
      }
    }

    candidates.push({
      ...entry,
      url: finalUrl,
      alternateVerifiedUrl,
      authorityLabel: 'Verified Official Website (Tavily)',
    });

    if (candidates.length >= 4) break;
  }

  devLog('SelectedOfficialCandidates', {
    selectedDomain: candidates[0]?.hostname || 'NONE',
    candidates: candidates.map((c) => ({ domain: c.hostname, url: c.url, score: c.score })),
  });

  return {
    searched: true,
    fromDatabase: false,
    candidates,
    queriesUsed,
    error: '',
  };
}

function normalizeUrlForMatch(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    const pathname = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ''}${pathname}${parsed.search}`;
  } catch {
    return '';
  }
}

export function validateOfficialReply({ reply, candidates = [], targetEntity = '', authorityName = '' }) {
  const allowedByNormalized = new Map();
  const allowedByOrigin = new Map();

  for (const c of candidates) {
    for (const candidateUrl of [c.url, c.alternateVerifiedUrl].filter(Boolean)) {
      const norm = normalizeUrlForMatch(candidateUrl);
      if (norm) allowedByNormalized.set(norm, c);
    }
    try {
      const origin = new URL(c.url).origin.toLowerCase();
      if (!allowedByOrigin.has(origin)) {
        allowedByOrigin.set(origin, c);
      }
    } catch {
      // ignore
    }
  }

  const usedCandidates = [];
  const usedUrls = new Set();

  const resolveCandidate = (rawUrl) => {
    const norm = normalizeUrlForMatch(rawUrl);
    if (!norm) return null;
    if (allowedByNormalized.has(norm)) return allowedByNormalized.get(norm);
    try {
      const parsed = new URL(rawUrl);
      const originMatch = allowedByOrigin.get(parsed.origin.toLowerCase());
      if (originMatch) {
        const normPath = parsed.pathname.replace(/\/+$/, '');
        if (!normPath) return originMatch;
      }
    } catch {
      return null;
    }
    return null;
  };

  let sanitized = String(reply || '');
  const sawAnyUrlInReply = /\[[^\]]+\]\([^)]+\)|https?:\/\/\S+/i.test(sanitized);

  sanitized = sanitized.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_full, label, rawUrl) => {
    const matched = resolveCandidate(rawUrl);
    if (!matched) {
      return '';
    }
    if (!usedUrls.has(matched.url)) {
      usedUrls.add(matched.url);
      usedCandidates.push(matched);
    }
    return `[${label.trim()}](${matched.url})`;
  });

  sanitized = sanitized.replace(/(^|[\s>])(https?:\/\/[^\s)<>]+)/g, (full, prefix, rawUrl) => {
    const cleanUrl = rawUrl.replace(/[.,;!?]+$/, '');
    const matched = resolveCandidate(cleanUrl);
    if (!matched) {
      return prefix;
    }
    if (!usedUrls.has(matched.url)) {
      usedUrls.add(matched.url);
      usedCandidates.push(matched);
    }
    return `${prefix}[Visit Official Website](${matched.url})`;
  });

  // Strip accidental literal angle brackets around headings like <CA Registration>
  sanitized = sanitized.replace(/^<([^>\n]+)>/gm, '$1').replace(/\n{3,}/g, '\n\n').trim();

  if (usedCandidates.length === 0) {
    const best = candidates[0];
    if (best && (best.fromDatabaseRegistry || (best.score >= 55 && sawAnyUrlInReply) || (best.score >= 60 && !sanitized))) {
      usedCandidates.push(best);
      const authSuffix = authorityName ? `\nAuthority: ${authorityName}` : '';
      sanitized = `${targetEntity || best.title} – Official Portal\n[Visit Official Website](${best.url})${authSuffix}`;
    } else {
      devLog('FinalOfficialResponse', { finalUrls: [], verified: false });
      return {
        reply:
          sanitized && !sawAnyUrlInReply
            ? sanitized
            : `I could not verify the official website for **${targetEntity || 'this query'}** from trusted search results. Please verify the exact institution, exam, or portal name and try again.`,
        usedSources: [],
      };
    }
  }

  const usedSources = usedCandidates.map((c) => ({
    title: c.title || c.hostname,
    url: c.url,
    authority: c.authorityLabel || 'Verified Official Website (Tavily)',
  }));

  devLog('FinalOfficialResponse', {
    finalUrls: usedSources.map((s) => s.url),
    verified: true,
  });

  return {
    reply: sanitized,
    usedSources,
  };
}
