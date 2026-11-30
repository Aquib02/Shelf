import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    shortName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },
    degreeLevel: {
      type: String,
      enum: ['UG', 'PG', 'Diploma', 'Doctorate', 'Certificate', 'Other'],
      default: 'UG',
    },
    durationValue: {
      type: Number,
      default: 4,
      min: 1,
    },
    durationUnit: {
      type: String,
      enum: ['years', 'semesters', 'trimesters', 'months'],
      default: 'years',
    },
    systemType: {
      type: String,
      enum: ['semester', 'annual', 'trimester', 'year_based', 'custom'],
      default: 'semester',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

courseSchema.index({ university: 1, code: 1 }, { unique: true });

export default mongoose.model('Course', courseSchema);
