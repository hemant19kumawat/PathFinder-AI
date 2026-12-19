import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    typicalFeesNote: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const examSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fullName: { type: String, trim: true, default: '' },
    conductingBody: { type: String, required: true, trim: true },
    officialUrl: { type: String, required: true, trim: true },
    cycleNote: { type: String, trim: true, default: 'Check the official portal for current cycle dates.' },
  },
  { _id: false }
);

const roadmapStepSchema = new mongoose.Schema(
  {
    stepNumber: { type: Number, required: true },
    stage: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    estimatedExpense: { type: String, trim: true, default: 'Varies by institution' },
  },
  { _id: false }
);

const officialLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    authority: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const careerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortSummary: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    educationStages: {
      type: [String],
      enum: ['after_10th', 'after_12th', 'graduation', 'post_graduation', 'skill_based'],
      required: true,
      index: true,
    },
    streams: { type: [String], default: [], index: true },
    eligibility: {
      minimumQualification: { type: String, required: true, trim: true },
      subjectsRequired: { type: String, trim: true, default: 'Any stream' },
      notes: { type: String, trim: true, default: '' },
    },
    courses: { type: [courseSchema], default: [] },
    entranceExams: { type: [examSchema], default: [] },
    requiredSkills: { type: [String], default: [] },
    jobRoles: { type: [String], default: [] },
    salaryRange: {
      entryLevel: { type: String, required: true, trim: true },
      midLevel: { type: String, required: true, trim: true },
      seniorLevel: { type: String, required: true, trim: true },
      isEstimateNote: {
        type: String,
        default: 'General market estimate; actual compensation varies by employer, city, and skill.',
      },
    },
    futureScope: {
      demandTrend: {
        type: String,
        enum: ['High Growth', 'Steady Demand', 'Competitive / Selective', 'Emerging'],
        default: 'Steady Demand',
      },
      summary: { type: String, required: true, trim: true },
      sectors: { type: [String], default: [] },
    },
    pros: { type: [String], default: [] },
    cons: { type: [String], default: [] },
    roadmapSteps: { type: [roadmapStepSchema], default: [] },
    officialLinks: { type: [officialLinkSchema], default: [] },
    estimatedTotalDuration: { type: String, trim: true, default: '' },
    budgetLevel: {
      type: String,
      enum: ['Low / Govt-Subsidized', 'Moderate', 'High (Private / Specialized)', 'Varies (Govt to Private)'],
      default: 'Varies (Govt to Private)',
    },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

careerSchema.index({
  title: 'text',
  shortSummary: 'text',
  overview: 'text',
  category: 'text',
  requiredSkills: 'text',
  jobRoles: 'text',
  tags: 'text',
});

export const Career = mongoose.model('Career', careerSchema);
