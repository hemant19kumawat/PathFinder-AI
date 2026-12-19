import mongoose from 'mongoose';

const knowledgeChunkSchema = new mongoose.Schema(
  {
    sourceId: { type: String, required: true, unique: true, trim: true },
    sourceType: {
      type: String,
      enum: ['career', 'portal_guide', 'scholarship_guide'],
      default: 'career',
    },
    title: { type: String, required: true, trim: true },
    authority: { type: String, trim: true, default: 'Verified Career Knowledge Base' },
    educationStages: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    content: { type: String, required: true },
    officialUrls: { type: [String], default: [] },
    embedding: { type: [Number], default: [] },
    embeddingModel: { type: String, default: '' },
  },
  { timestamps: true }
);

knowledgeChunkSchema.index({ title: 'text', content: 'text', tags: 'text' });

export const KnowledgeChunk = mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
