import mongoose from 'mongoose';

const portalEntrySchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: [
        'organization_homepage',
        'student_registration_portal',
        'exam_registration_portal',
        'exam_application_portal',
        'admission_portal',
        'scholarship_portal',
        'result_portal',
        'learning_portal',
      ],
      required: true,
    },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const officialPortalSchema = new mongoose.Schema(
  {
    entityName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    aliases: { type: [String], default: [], index: true },
    category: {
      type: String,
      enum: [
        'course_registration',
        'exam_registration',
        'university',
        'scholarship_portal',
        'skill_portal',
        'government_portal',
        'education_board',
      ],
      required: true,
    },
    authorityName: { type: String, required: true, trim: true },
    authorityAcronym: { type: String, trim: true, default: '' },
    officialDomain: { type: String, required: true, trim: true, lowercase: true },
    allowedDomains: { type: [String], default: [] },
    portals: { type: [portalEntrySchema], default: [] },
    linkedCareerSlug: { type: String, trim: true, default: '' },
    verified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

officialPortalSchema.index({
  entityName: 'text',
  aliases: 'text',
  authorityName: 'text',
  authorityAcronym: 'text',
});

export const OfficialPortal = mongoose.model('OfficialPortal', officialPortalSchema);
