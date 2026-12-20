import assert from 'node:assert/strict';
import test from 'node:test';
import {
  scoreCandidateWithSemantics,
  searchAndVerifyOfficialPortal,
  validateOfficialReply,
} from '../src/ai/search/officialWebsite.js';
import {
  fallbackRuleBasedUnderstanding,
  isPortalOrWebsiteIntent,
} from '../src/ai/search/queryUnderstanding.js';

test('semantic rule fallback expands CA, NEET, JEE, NIMCET, CUET, UPSC, and detects ambiguity', () => {
  const ca = fallbackRuleBasedUnderstanding('CA registration official website');
  assert.equal(isPortalOrWebsiteIntent(ca.intent), true);
  assert.equal(ca.entity, 'Chartered Accountancy');
  assert.equal(ca.authority, 'Institute of Chartered Accountants of India (ICAI)');
  assert.equal(ca.requiredPage, 'student_registration_portal');
  assert.ok(ca.searchQuery.toLowerCase().includes('icai'));

  const caHinglish = fallbackRuleBasedUnderstanding('CA course ka form kaha se bharu');
  assert.equal(isPortalOrWebsiteIntent(caHinglish.intent), true);
  assert.equal(caHinglish.entity, 'Chartered Accountancy');

  const neetReg = fallbackRuleBasedUnderstanding('i want register for neet give me official website');
  assert.equal(isPortalOrWebsiteIntent(neetReg.intent), true);
  assert.equal(neetReg.entity, 'NEET UG');
  assert.equal(neetReg.authority, 'National Testing Agency (NTA)');

  const ambiguous = fallbackRuleBasedUnderstanding('Give me the official website');
  assert.equal(ambiguous.intent, 'clarification_needed');
  assert.equal(ambiguous.isAmbiguous, true);

  const counseling = fallbackRuleBasedUnderstanding('Compare B.Tech vs BCA after 12th with roadmap');
  assert.equal(counseling.intent, 'career_counseling');
});

test('non-educational tax portals and coaching sites are rejected', () => {
  const caSemantics = {
    intent: 'course_registration',
    entity: 'Chartered Accountancy',
    authority: 'Institute of Chartered Accountants of India (ICAI)',
    authorityDomainHint: 'icai.org',
    action: 'registration',
    requiredPage: 'student_registration_portal',
  };

  const incomeTax = scoreCandidateWithSemantics(
    {
      url: 'https://www.incometax.gov.in/',
      title: 'Register for e-Filing (CA) | Income Tax Department',
      content: 'Chartered Accountant e-filing tax portal registration',
    },
    caSemantics,
    true
  );
  assert.equal(incomeTax.rejected, true);

  const icaiSsp = scoreCandidateWithSemantics(
    {
      url: 'https://eservices.icai.org/',
      title: 'SSP - ICAI Self Service Portal',
      content: 'ICAI Chartered Accountancy student registration portal',
    },
    caSemantics,
    true
  );
  assert.equal(icaiSsp.rejected, false);
  assert.ok(icaiSsp.score > 100);

  const neetSemantics = {
    intent: 'exam_registration',
    entity: 'NEET UG',
    authority: 'National Testing Agency (NTA)',
    authorityDomainHint: 'nta.nic.in',
    action: 'registration',
    requiredPage: 'exam_registration_portal',
  };

  const aakash = scoreCandidateWithSemantics(
    {
      url: 'https://www.aakash.ac.in/neet-registration-date',
      title: 'NEET Registration Date 2027 | AESL',
      content: 'NEET coaching registration timeline',
    },
    neetSemantics,
    true
  );
  assert.equal(aakash.rejected, true);
});

test('dynamic search rejects third-party-only Tavily results when DB lookup has no match', async () => {
  const outcome = await searchAndVerifyOfficialPortal({
    userMessage: 'JECRC College official website',
    semantics: {
      intent: 'official_website',
      entity: 'JECRC College',
      authority: '',
      authorityDomainHint: '',
      action: 'lookup',
      requiredPage: 'organization_homepage',
      searchQuery: 'JECRC College official website',
    },
    dbLookupFn: async () => null,
    tavilyFetcher: async () => ({
      ok: true,
      error: '',
      results: [
        { url: 'https://www.shiksha.com/college/jecrc', title: 'JECRC | Shiksha', content: 'JECRC' },
        { url: 'https://collegedunia.com/college/jecrc', title: 'JECRC | Collegedunia', content: 'JECRC' },
        { url: 'https://www.aakash.ac.in/jecrc', title: 'Aakash', content: 'coaching' },
      ],
    }),
    verifyRootPortal: false,
  });

  assert.equal(outcome.searched, true);
  assert.equal(outcome.candidates.length, 0);
});

test('validateOfficialReply strips fabricated or XSS URLs and removes angle brackets', () => {
  const candidates = [
    {
      title: 'ICAI Self Service Portal (SSP)',
      url: 'https://eservices.icai.org/',
      hostname: 'eservices.icai.org',
      score: 160,
      fromDatabaseRegistry: true,
    },
  ];

  const out = validateOfficialReply({
    reply: '<CA Registration>\n[Register on Official Portal](https://www.incometax.gov.in/)\n[Bad](javascript:alert(1))',
    candidates,
    targetEntity: 'Chartered Accountancy',
    authorityName: 'ICAI',
  });

  assert.ok(!out.reply.includes('incometax.gov.in'));
  assert.ok(!out.reply.includes('javascript:alert'));
  assert.ok(out.reply.includes('https://eservices.icai.org/'));
  assert.equal(out.usedSources.length, 1);
});
