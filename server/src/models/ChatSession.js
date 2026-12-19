import mongoose from 'mongoose';

const sourceRefSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    url: { type: String, default: '' },
    authority: { type: String, default: '' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    sources: { type: [sourceRefSchema], default: [] },
    aiAvailable: { type: Boolean, default: true },
    webSearchUsed: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const memoryContextSchema = new mongoose.Schema(
  {
    educationStage: { type: String, default: '' },
    currentQualification: { type: String, default: '' },
    interests: { type: [String], default: [] },
    preferredDirection: { type: String, default: '' },
    budgetConstraint: { type: String, default: '' },
    location: { type: String, default: '' },
    careerGoals: { type: String, default: '' },
    preferredLanguage: { type: String, default: 'English' },
  },
  { _id: false }
);

const chatSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    guestSessionToken: {
      type: String,
      index: true,
      default: null,
    },
    title: {
      type: String,
      trim: true,
      default: 'New Counseling Session',
    },
    memoryContext: {
      type: memoryContextSchema,
      default: () => ({}),
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const ChatSession = mongoose.model('ChatSession', chatSessionSchema);
