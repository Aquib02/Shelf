import mongoose from 'mongoose';

const academicStructureSchema = new mongoose.Schema(
  {
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      unique: true,
      index: true,
    },
    systemType: {
      type: String,
      enum: ['semester', 'annual', 'trimester', 'year_based', 'custom'],
      default: 'semester',
    },
    usesFaculties: {
      type: Boolean,
      default: false,
    },
    usesBranches: {
      type: Boolean,
      default: true,
    },
    periodLabel: {
      type: String,
      trim: true,
      default: 'Semester',
    },
    levels: {
      type: [String],
      default: ['course', 'branch', 'period', 'subject'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('AcademicStructure', academicStructureSchema);
