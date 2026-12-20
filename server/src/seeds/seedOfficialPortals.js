import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { OfficialPortal } from '../models/OfficialPortal.js';

export const officialPortalsSeedData = [
  {
    entityName: 'Chartered Accountancy (CA)',
    slug: 'chartered-accountancy-icai',
    aliases: [
      'ca',
      'ca course',
      'ca foundation',
      'ca intermediate',
      'ca final',
      'chartered accountancy',
      'chartered accountant course',
      'icai',
      'icai ssp',
    ],
    category: 'course_registration',
    authorityName: 'Institute of Chartered Accountants of India (ICAI)',
    authorityAcronym: 'ICAI',
    officialDomain: 'icai.org',
    allowedDomains: ['icai.org', 'eservices.icai.org', 'icaiexam.icai.org', 'boslive.icai.org'],
    linkedCareerSlug: 'chartered-accountancy-ca',
    portals: [
      {
        purpose: 'student_registration_portal',
        label: 'ICAI Self Service Portal (SSP) — Student Course Registration',
        url: 'https://eservices.icai.org/',
      },
      {
        purpose: 'organization_homepage',
        label: 'ICAI Official Website',
        url: 'https://www.icai.org/',
      },
      {
        purpose: 'learning_portal',
        label: 'ICAI Board of Studies Knowledge Portal',
        url: 'https://boslive.icai.org/',
      },
    ],
  },
  {
    entityName: 'NEET UG (National Eligibility cum Entrance Test)',
    slug: 'neet-ug-nta',
    aliases: ['neet', 'neet ug', 'neet medical', 'nta neet'],
    category: 'exam_registration',
    authorityName: 'National Testing Agency (NTA)',
    authorityAcronym: 'NTA',
    officialDomain: 'neet.nta.nic.in',
    allowedDomains: ['neet.nta.nic.in', 'nta.gov.in', 'nta.ac.in', 'mcc.nic.in'],
    linkedCareerSlug: 'medicine-surgery-mbbs',
    portals: [
      {
        purpose: 'exam_registration_portal',
        label: 'Official NEET (UG) Portal',
        url: 'https://neet.nta.nic.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'National Testing Agency (NTA) NEET Page',
        url: 'https://www.nta.gov.in/exams/neet',
      },
    ],
  },
  {
    entityName: 'JEE Main (Joint Entrance Examination)',
    slug: 'jee-main-nta',
    aliases: ['jee', 'jee main', 'jee mains', 'nta jee'],
    category: 'exam_registration',
    authorityName: 'National Testing Agency (NTA)',
    authorityAcronym: 'NTA',
    officialDomain: 'jeemain.nta.nic.in',
    allowedDomains: ['jeemain.nta.nic.in', 'nta.gov.in', 'nta.ac.in'],
    linkedCareerSlug: 'software-engineering-computer-science',
    portals: [
      {
        purpose: 'exam_registration_portal',
        label: 'Official JEE (Main) Portal',
        url: 'https://jeemain.nta.nic.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'NTA JEE Main Overview',
        url: 'https://nta.gov.in/exams/jee',
      },
    ],
  },
  {
    entityName: 'NIMCET (NIT MCA Common Entrance Test)',
    slug: 'nimcet-nit',
    aliases: ['nimcet', 'nit mca entrance', 'nimcet mca'],
    category: 'exam_registration',
    authorityName: 'NIMCET Organizing NIT / NIC',
    authorityAcronym: 'NIMCET',
    officialDomain: 'nimcet.admissions.nic.in',
    allowedDomains: ['nimcet.admissions.nic.in', 'admissions.nic.in'],
    linkedCareerSlug: 'software-engineering-computer-science',
    portals: [
      {
        purpose: 'exam_registration_portal',
        label: 'Official NIMCET Portal',
        url: 'https://nimcet.admissions.nic.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'Official NIMCET Portal',
        url: 'https://nimcet.admissions.nic.in/',
      },
    ],
  },
  {
    entityName: 'CUET (Common University Entrance Test)',
    slug: 'cuet-nta',
    aliases: ['cuet', 'cuet ug', 'cuet pg', 'nta cuet'],
    category: 'exam_registration',
    authorityName: 'National Testing Agency (NTA)',
    authorityAcronym: 'NTA',
    officialDomain: 'cuet.nta.nic.in',
    allowedDomains: ['cuet.nta.nic.in', 'nta.gov.in', 'nta.ac.in', 'exams.nta.ac.in'],
    linkedCareerSlug: 'management-business-administration-mba',
    portals: [
      {
        purpose: 'exam_application_portal',
        label: 'Official CUET (UG) Portal (NTA)',
        url: 'https://cuet.nta.nic.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'NTA CUET Official Page',
        url: 'https://www.nta.gov.in/exams/cuet',
      },
    ],
  },
  {
    entityName: 'UPSC (Union Public Service Commission)',
    slug: 'upsc-online',
    aliases: ['upsc', 'upsc cse', 'ias exam', 'upsc otr', 'union public service commission'],
    category: 'exam_registration',
    authorityName: 'Union Public Service Commission (UPSC)',
    authorityAcronym: 'UPSC',
    officialDomain: 'upsc.gov.in',
    allowedDomains: ['upsc.gov.in', 'upsconline.gov.in', 'upsconline.nic.in'],
    linkedCareerSlug: 'civil-services-upsc',
    portals: [
      {
        purpose: 'exam_application_portal',
        label: 'UPSC Online Application Portal',
        url: 'https://upsconline.gov.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'UPSC Official Website',
        url: 'https://upsc.gov.in/',
      },
    ],
  },
  {
    entityName: 'National Scholarship Portal (NSP)',
    slug: 'national-scholarship-portal',
    aliases: ['nsp', 'nsp scholarship', 'national scholarship portal'],
    category: 'scholarship_portal',
    authorityName: 'Ministry of Electronics & IT / Government of India',
    authorityAcronym: 'NSP',
    officialDomain: 'scholarships.gov.in',
    allowedDomains: ['scholarships.gov.in'],
    linkedCareerSlug: '',
    portals: [
      {
        purpose: 'scholarship_portal',
        label: 'National Scholarship Portal (NSP)',
        url: 'https://scholarships.gov.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'National Scholarship Portal (NSP)',
        url: 'https://scholarships.gov.in/',
      },
    ],
  },
  {
    entityName: 'SWAYAM & NPTEL National Learning Portals',
    slug: 'swayam-nptel',
    aliases: ['swayam', 'nptel', 'swayam portal', 'nptel portal'],
    category: 'skill_portal',
    authorityName: 'Ministry of Education, IITs & IISc',
    authorityAcronym: 'SWAYAM',
    officialDomain: 'swayam.gov.in',
    allowedDomains: ['swayam.gov.in', 'nptel.ac.in'],
    linkedCareerSlug: 'data-science-ai-ml',
    portals: [
      {
        purpose: 'learning_portal',
        label: 'SWAYAM Official Portal',
        url: 'https://swayam.gov.in/',
      },
      {
        purpose: 'organization_homepage',
        label: 'NPTEL Official Portal',
        url: 'https://nptel.ac.in/',
      },
    ],
  },
  {
    entityName: 'Rajasthan Technical University (RTU)',
    slug: 'rajasthan-technical-university',
    aliases: ['rtu', 'rtu kota', 'rajasthan technical university'],
    category: 'university',
    authorityName: 'Rajasthan Technical University, Kota',
    authorityAcronym: 'RTU',
    officialDomain: 'rtu.ac.in',
    allowedDomains: ['rtu.ac.in'],
    linkedCareerSlug: '',
    portals: [
      {
        purpose: 'organization_homepage',
        label: 'Rajasthan Technical University Official Website',
        url: 'https://www.rtu.ac.in/',
      },
    ],
  },
];

export async function seedOfficialPortals() {
  for (const item of officialPortalsSeedData) {
    await OfficialPortal.findOneAndUpdate(
      { slug: item.slug },
      { $set: item },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${officialPortalsSeedData.length} verified official portals into MongoDB.`);
}

if (process.argv[1] && process.argv[1].endsWith('seedOfficialPortals.js')) {
  connectDB()
    .then(() => seedOfficialPortals())
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Official portal seed error:', err);
      process.exit(1);
    });
}
