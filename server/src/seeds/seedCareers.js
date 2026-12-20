import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Career } from '../models/Career.js';
import { careersSeedData } from './careersData.js';
import { seedOfficialPortals } from './seedOfficialPortals.js';

export async function seedCareers() {
  for (const career of careersSeedData) {
    await Career.findOneAndUpdate(
      { slug: career.slug },
      { $set: career },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${careersSeedData.length} verified careers into MongoDB.`);
  await seedOfficialPortals();
}

// Run directly via `node src/seeds/seedCareers.js`
if (process.argv[1] && process.argv[1].endsWith('seedCareers.js')) {
  connectDB()
    .then(() => seedCareers())
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
