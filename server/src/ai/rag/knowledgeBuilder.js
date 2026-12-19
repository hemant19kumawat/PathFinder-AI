import { Career } from '../../models/Career.js';
import { KnowledgeChunk } from '../../models/KnowledgeChunk.js';

const PORTAL_GUIDES = [
  {
    sourceId: 'guide-nsp-scholarships',
    sourceType: 'scholarship_guide',
    title: 'National Scholarship Portal (NSP) — Financial Aid & Scholarships',
    authority: 'Government of India (National Scholarship Portal)',
    educationStages: ['after_10th', 'after_12th', 'graduation', 'post_graduation', 'skill_based'],
    tags: ['scholarship', 'budget', 'financial aid', 'nsp', 'govt', 'fees'],
    content:
      'Students facing financial constraints can verify central, UGC, AICTE, and state scholarships on the official National Scholarship Portal (scholarships.gov.in). Always verify scheme eligibility, income limits, and deadline notifications directly on the official portal rather than third-party blogs.',
    officialUrls: ['https://scholarships.gov.in', 'https://www.ugc.gov.in'],
  },
  {
    sourceId: 'guide-swayam-nptel-free-learning',
    sourceType: 'portal_guide',
    title: 'SWAYAM & NPTEL — Free Verified Online Courses',
    authority: 'Ministry of Education, IITs & IISc',
    educationStages: ['after_12th', 'graduation', 'post_graduation', 'skill_based'],
    tags: ['free courses', 'online', 'swayam', 'nptel', 'skills', 'low budget'],
    content:
      'SWAYAM (swayam.gov.in) and NPTEL (nptel.ac.in) provide free university-level courses across engineering, computer science, data science, commerce, humanities, and management taught by IIT/IIM/Central University faculty. Learning is free; optional proctored certification exams carry a modest fee.',
    officialUrls: ['https://swayam.gov.in', 'https://nptel.ac.in'],
  },
  {
    sourceId: 'guide-ncs-skill-india',
    sourceType: 'portal_guide',
    title: 'National Career Service (NCS) & Skill India Digital',
    authority: 'Ministry of Labour & Employment / MSDE',
    educationStages: ['after_10th', 'after_12th', 'graduation', 'skill_based'],
    tags: ['jobs', 'vocational', 'skill india', 'ncs', 'apprenticeship', 'after 10th'],
    content:
      'The National Career Service (ncs.gov.in) and Skill India Digital (skillindiadigital.gov.in) are official Government of India portals for verified job listings, vocational courses, NSDC skill certifications, and career centers. Always verify apprenticeship listings via apprenticeshipindia.gov.in.',
    officialUrls: [
      'https://www.ncs.gov.in',
      'https://www.skillindiadigital.gov.in',
      'https://www.apprenticeshipindia.gov.in',
    ],
  },
  {
    sourceId: 'guide-college-accreditation-check',
    sourceType: 'portal_guide',
    title: 'Verifying College & University Recognition (UGC / AICTE / NMC / BCI)',
    authority: 'Statutory Regulators of India',
    educationStages: ['after_10th', 'after_12th', 'graduation', 'post_graduation'],
    tags: ['accreditation', 'ugc', 'aicte', 'college verification', 'admission', 'fraud check'],
    content:
      'Before taking admission or paying fees to any college or university, students should confirm recognition on official statutory portals: UGC (ugc.gov.in) for universities, AICTE (aicte-india.org) for engineering/polytechnic/management institutes, NMC (nmc.org.in) for medical colleges, and BCI (barcouncilofindia.org) for law colleges.',
    officialUrls: [
      'https://www.ugc.gov.in',
      'https://www.aicte-india.org',
      'https://www.nmc.org.in',
      'https://www.barcouncilofindia.org',
    ],
  },
];

function careerToKnowledgeChunk(career) {
  const coursesText = (career.courses || [])
    .map((c) => `${c.name} (${c.level}, ${c.duration}${c.typicalFeesNote ? `; ${c.typicalFeesNote}` : ''})`)
    .join('; ');

  const examsText = (career.entranceExams || [])
    .map((e) => `${e.name} by ${e.conductingBody} (${e.officialUrl}) — ${e.cycleNote}`)
    .join('; ');

  const roadmapText = (career.roadmapSteps || [])
    .map((r) => `Step ${r.stepNumber} [${r.stage}, ${r.duration}]: ${r.title} — ${r.description} (Est. expense: ${r.estimatedExpense})`)
    .join(' | ');

  const officialUrls = [
    ...(career.officialLinks || []).map((l) => l.url),
    ...(career.entranceExams || []).map((e) => e.officialUrl),
  ].filter(Boolean);

  const content = [
    `Career: ${career.title} (Category: ${career.category})`,
    `Summary: ${career.overview}`,
    `Education Stages: ${(career.educationStages || []).join(', ')}. Streams: ${(career.streams || []).join(', ')}.`,
    `Eligibility: ${career.eligibility?.minimumQualification || ''} Subjects: ${career.eligibility?.subjectsRequired || ''}. ${career.eligibility?.notes || ''}`,
    `Courses: ${coursesText}`,
    `Entrance Exams: ${examsText}`,
    `Required Skills: ${(career.requiredSkills || []).join(', ')}`,
    `Job Roles: ${(career.jobRoles || []).join(', ')}`,
    `Salary Range (General Estimate): Entry ${career.salaryRange?.entryLevel}, Mid ${career.salaryRange?.midLevel}, Senior ${career.salaryRange?.seniorLevel}. Note: ${career.salaryRange?.isEstimateNote || ''}`,
    `Future Scope (${career.futureScope?.demandTrend}): ${career.futureScope?.summary || ''}`,
    `Advantages: ${(career.pros || []).join(' | ')}`,
    `Disadvantages / Challenges: ${(career.cons || []).join(' | ')}`,
    `Budget Level: ${career.budgetLevel}. Typical Duration: ${career.estimatedTotalDuration}.`,
    `Roadmap: ${roadmapText}`,
  ].join('\n');

  return {
    sourceId: `career-${career.slug}`,
    sourceType: 'career',
    title: career.title,
    authority: (career.officialLinks || []).map((l) => l.authority).filter(Boolean).join(', ') || 'Verified Career Explorer KB',
    educationStages: career.educationStages || [],
    tags: [...(career.tags || []), ...(career.requiredSkills || []), career.category],
    content,
    officialUrls: [...new Set(officialUrls)],
  };
}

export async function rebuildKnowledgeBase() {
  const careers = await Career.find().lean();
  const docs = [...careers.map(careerToKnowledgeChunk), ...PORTAL_GUIDES];

  for (const doc of docs) {
    await KnowledgeChunk.findOneAndUpdate(
      { sourceId: doc.sourceId },
      { $set: { ...doc, embedding: [], embeddingModel: '' } },
      { upsert: true, new: true }
    );
  }

  return {
    totalChunks: docs.length,
    retrievalMode: 'keyword+context',
  };
}
