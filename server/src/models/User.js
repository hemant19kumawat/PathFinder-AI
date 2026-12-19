import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const careerProfileSchema = new mongoose.Schema(
  {
    educationStage: {
      type: String,
      enum: ['after_10th', 'after_12th', 'graduation', 'post_graduation', 'skill_based', 'working_professional', 'other', ''],
      default: '',
    },
    currentQualification: { type: String, trim: true, default: '' },
    interests: { type: [String], default: [] },
    preferredDirection: { type: String, trim: true, default: '' },
    budgetConstraint: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    careerGoals: { type: String, trim: true, default: '' },
    preferredLanguage: {
      type: String,
      enum: ['English', 'Hindi', 'Hinglish'],
      default: 'English',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },
    profile: {
      type: careerProfileSchema,
      default: () => ({}),
    },
    savedCareers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Career',
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    profile: this.profile,
    savedCareers: this.savedCareers,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
