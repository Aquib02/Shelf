import mongoose from 'mongoose';

const academicPeriodSchema = new mongoose.Schema(
  {
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    periodNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    periodType: {
      type: String,
      enum: ['semester', 'annual', 'trimester', 'year', 'custom'],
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

academicPeriodSchema.index({ university: 1, course: 1, periodNumber: 1, periodType: 1 }, { unique: true });

export default mongoose.model('AcademicPeriod', academicPeriodSchema);
