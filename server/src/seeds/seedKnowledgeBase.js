import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { rebuildKnowledgeBase } from '../ai/rag/knowledgeBuilder.js';

if (process.argv[1] && process.argv[1].endsWith('seedKnowledgeBase.js')) {
  connectDB()
    .then(() => rebuildKnowledgeBase())
    .then((result) => {
      console.log('Knowledge base indexed:', result);
      return mongoose.disconnect();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Knowledge base seed failed:', err);
      process.exit(1);
    });
}
